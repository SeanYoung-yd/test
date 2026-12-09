import type {
  AdminMember,
  AdminOrg,
  AdminRole,
  ApprovalInstance,
  ApprovalNode,
  ArchiveInstance,
  ArchiveNode,
  CommentItem,
  CompareResult,
  ContractDetail,
  ContractFilters,
  ContractSummary,
  ContractVersion,
  DashboardSummary,
  DemoConfig,
  DemoRoleKey,
  DemoSession,
  FileRef,
  FormDefinition,
  FormValues,
  LibraryItem,
  Me,
  MessageItem,
  PageResult,
  PerformanceCase,
  PerformancePlan,
  PerformancePlanDraft,
  ReviewOpinion,
  ReviewRound,
  SignInstance,
  SignNode,
  StageTab,
  TaskItem,
  TaskType,
  UserRef,
  WorkflowCondition,
  WorkflowDefinition,
  WorkflowMatchResult,
  WorkflowNode,
} from '@/api/types';
import { ApiError, errorMessage } from '@/domain/apiError';
import { calcAmounts } from '@/domain/money';
import { TAB_STATUSES } from '@/domain/contractStatus';
import { ROLE_DEFINITIONS } from '@/domain/permissions';
import Decimal from 'decimal.js';
import { DEMO_PASSWORD, SEED_VERSION } from './db';
import type { DemoUser } from './db';
import {
  clearSession,
  demoNow,
  findUser,
  getConfig,
  getDb,
  nextId,
  persistDb,
  readSession,
  resetDb,
  setConfig,
  userById,
  writeSession,
} from './store';

export interface MockRequest {
  method: string;
  path: string;
  query?: Record<string, string | undefined>;
  body?: unknown;
  signal?: AbortSignal;
}

export interface MockResponse<T> {
  code: 'OK';
  message: string;
  data: T;
  traceId: string;
}

interface SessionContext {
  session: DemoSession;
  me: Me;
  user: DemoUser;
}

type Body = Record<string, unknown>;

function asBody(value: unknown): Body {
  if (!value || typeof value !== 'object') return {};
  return value as Body;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

function traceId(): string {
  return `mock-${Date.now().toString(36)}-${Math.floor(Math.random() * 10000).toString(36)}`;
}

function fail(code: string, httpStatus = 400, details?: ApiError['details']): never {
  throw new ApiError(code, errorMessage(code), httpStatus, traceId(), details);
}

function ok<T>(data: T): MockResponse<T> {
  return { code: 'OK', message: '', data, traceId: traceId() };
}

function delayFor(config: DemoConfig): number {
  if (config.delayMode === 'NONE') return 0;
  if (config.delayMode === 'SLOW') return 1500;
  return config.delayMs || 300;
}

function meFor(user: DemoUser, roleKey: DemoRoleKey): Me {
  const role = ROLE_DEFINITIONS[roleKey];
  return {
    userId: user.id,
    name: user.name,
    roleKeys: [roleKey],
    permissions: role.permissions,
    dataScope: role.dataScope,
    orgs: user.orgIds.map((id) => ({
      id,
      name: getDb().orgs.find((o) => o.id === id)?.name ?? id,
      isPrimary: id === user.primaryOrgId,
    })),
    primaryOrgId: user.primaryOrgId,
    isAdmin: roleKey === 'admin',
  };
}


function hasPermission(me: Me, permission: string): boolean {
  return me.permissions.includes(permission);
}

function requirePermission(me: Me, permission: string): void {
  if (!hasPermission(me, permission)) fail('ERR-4030', 403, [{ reason: '当前角色无此操作权限' }]);
}

function canReadContract(me: Me, contract: ContractDetail): boolean {
  if (me.isAdmin) return false;
  if (contract.deleted) return false;
  if (me.dataScope === 'NONE') return false;
  if (me.dataScope === 'SELF') {
    return contract.createdBy.id === me.userId
      || contract.handler.id === me.userId
      || contract.participants.some((p) => p.user.id === me.userId && p.active);
  }
  return contract.participants.some((p) => p.user.id === me.userId && p.active);
}

function accessibleContracts(me: Me): ContractDetail[] {
  return getDb().contracts.filter((c) => canReadContract(me, c));
}

function getContract(id: string): ContractDetail {
  const contract = getDb().contracts.find((c) => c.id === id);
  if (!contract) fail('ERR-4040', 404);
  return contract;
}

function readContractForMe(me: Me, id: string): ContractDetail {
  const contract = getContract(id);
  if (!canReadContract(me, contract)) fail('ERR-4030', 403);
  return contract;
}

function touch(contract: ContractDetail): void {
  contract.updatedAt = demoNow();
  contract.lockVersion += 1;
}

function markTimeline(contract: ContractDetail, stage: ContractDetail['timeline'][number]['stage'], status: 'DONE' | 'CURRENT' | 'EXCEPTION', detail?: string): void {
  const node = contract.timeline.find((t) => t.stage === stage);
  if (node) {
    node.status = status;
    node.at = demoNow();
    node.detail = detail ?? node.detail;
    node.actor = { id: 'current', name: '当前操作人', orgId: null };
  }
}



function addAudit(action: string, actor: string, detail: string): void {
  getDb().audit.unshift({ id: nextId('audit'), action, at: demoNow(), actor, detail });
  if (getDb().audit.length > 200) getDb().audit.length = 200;
}

function contractTask(
  type: TaskType,
  contract: ContractDetail,
  nodeName: string,
  assignee: UserRef,
  instanceId: string,
  status: TaskItem['status'] = 'PENDING',
  id?: string,
): TaskItem {
  const taskId = id ?? nextId('task');
  const route = type === 'REVIEW' ? 'review' : type === 'APPROVAL' ? 'approval' : type === 'SIGN' ? 'sign' : type === 'ARCHIVE' ? 'archive' : 'performance';
  const task: TaskItem = {
    id: taskId,
    type,
    title: `${contract.name} · ${nodeName}`,
    contractId: contract.id,
    contractNo: contract.contractNo,
    contractName: contract.name,
    nodeName,
    assignee,
    status,
    arrivedAt: demoNow(),
    priority: 'NORMAL',
    jumpUrl: `/contracts/${contract.id}/${route}?task=${taskId}`,
    instanceId,
  };
  getDb().tasks.unshift(task);
  return task;
}

function closeInstanceTasks(instanceId: string, status: TaskItem['status'] = 'DONE'): void {
  getDb().tasks.forEach((task) => {
    if (task.instanceId === instanceId && task.status === 'PENDING') task.status = status;
  });
}

function pageOf<T>(items: T[], query: Record<string, string | undefined>): PageResult<T> {
  const page = Math.max(1, Number(query.page ?? '1') || 1);
  const size = [10, 20, 50].includes(Number(query.size)) ? Number(query.size) : 10;
  const start = (page - 1) * size;
  return { items: items.slice(start, start + size), page, size, total: items.length };
}

function matchesKeyword(keyword: string | undefined, values: Array<string | undefined>): boolean {
  if (!keyword) return true;
  const needle = keyword.trim().toLowerCase();
  return values.some((v) => (v ?? '').toLowerCase().includes(needle));
}

function sortContracts(items: ContractDetail[], sort: string | undefined): ContractDetail[] {
  if (!sort) return items;
  const [field, direction] = sort.split(',');
  const dir = direction === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => {
    if (field === 'amount') return new Decimal(a.amount).comparedTo(new Decimal(b.amount)) * dir;
    if (field === 'contractNo') return a.contractNo.localeCompare(b.contractNo) * dir;
    if (field === 'updatedAt') return a.updatedAt.localeCompare(b.updatedAt) * dir;
    return 0;
  });
}

// ---------- 流程匹配（D-005） ----------

const ROLE_KEY_BY_ID: Record<string, string> = {
  'role-1': 'drafter',
  'role-2': 'reviewer',
  'role-3': 'approver',
  'role-4': 'signer',
  'role-5': 'archivist',
  'role-6': 'performer',
};

function conditionActual(contract: ContractDetail, field: string): string {
  if (field === 'amount') return contract.amount;
  if (field === 'typeId') return contract.typeId;
  if (field === 'orgId') return contract.orgId;
  if (field === 'category') return contract.category;
  const value = contract.formData[field];
  return value === null || value === undefined ? '' : String(value);
}

function conditionMatches(contract: ContractDetail, condition: WorkflowCondition): boolean {
  const actual = conditionActual(contract, condition.field);
  const expected = condition.value;
  switch (condition.operator) {
    case 'EQ':
      return actual === expected;
    case 'NE':
      return actual !== expected;
    case 'IN':
      return expected.split(',').map((item) => item.trim()).includes(actual);
    case 'GT':
      try {
        return new Decimal(actual || '0').gt(new Decimal(expected));
      } catch {
        return false;
      }
    case 'LT':
      try {
        return new Decimal(actual || '0').lt(new Decimal(expected));
      } catch {
        return false;
      }
    default:
      return false;
  }
}

function conditionText(condition: WorkflowCondition): string {
  const fieldLabel: Record<string, string> = { amount: '合同金额', typeId: '合同类型', orgId: '组织', category: '合同分类' };
  const operatorLabel: Record<WorkflowCondition['operator'], string> = { EQ: '等于', NE: '不等于', IN: '属于', GT: '大于', LT: '小于' };
  const displayValue = (value: string): string => {
    if (condition.field === 'typeId') {
      return value.split(',').map((id) => getDb().contractTypes.find((type) => type.id === id.trim())?.name ?? id.trim()).join('、');
    }
    if (condition.field === 'orgId') {
      return getDb().adminOrgs.find((org) => org.id === value)?.name ?? value;
    }
    return value;
  };
  return `${fieldLabel[condition.field] ?? condition.field} ${operatorLabel[condition.operator]} ${displayValue(condition.value)}`;
}

/**
 * 仅匹配“合同主流程”（bizType=CONTRACT）中对应阶段已启用的已发布流程。
 * 评审/审批等子流程（bizType=REVIEW/APPROVAL）由合同主流程编排，不单独参与合同发起匹配。
 */
function matchingWorkflows(contract: ContractDetail, stage: 'REVIEW' | 'APPROVAL'): WorkflowDefinition[] {
  return getDb().workflows.filter((workflow) => (
    workflow.status === 'PUBLISHED'
    && workflow.bizType === 'CONTRACT'
    && workflow.stages.some((item) => item.stageType === stage && item.enabled)
    && workflow.conditions.every((condition) => conditionMatches(contract, condition))
  ));
}

function workflowMatch(contract: ContractDetail, stage: 'REVIEW' | 'APPROVAL'): WorkflowMatchResult {
  const matched = matchingWorkflows(contract, stage);
  const candidates = matched.map((workflow) => ({
    id: workflow.id,
    name: workflow.name,
    code: workflow.code,
    version: workflow.version,
    conditions: workflow.conditions.map(conditionText),
  }));
  if (matched.length === 1) return { stage, matched: candidates, allowed: true };
  if (matched.length === 0) {
    return {
      stage,
      matched: [],
      allowed: false,
      code: 'ERR-4220',
      message: stage === 'REVIEW'
        ? '未找到已发布且匹配当前合同类型/组织的评审流程，请联系管理员检查流程配置。'
        : '未找到已发布且匹配当前合同类型/组织的审批流程，请联系管理员检查流程配置。',
    };
  }
  return {
    stage,
    matched: candidates,
    allowed: false,
    code: 'ERR-4223',
    message: `匹配到 ${matched.length} 条流程，无法确定唯一流程，请管理员收敛流程条件。`,
  };
}

function matchFailureDetails(match: WorkflowMatchResult): Array<{ reason: string }> {
  const details = match.matched.map((item) => ({ reason: `候选流程：${item.name}（${item.code} v${item.version}）${item.conditions.length ? ` · ${item.conditions.join('；')}` : ''}` }));
  if (match.message) details.unshift({ reason: match.message });
  return details;
}

function resolveWorkflowAssignees(node: WorkflowNode, contract: ContractDetail): UserRef[] {
  const active = (user: DemoUser | undefined): user is DemoUser => Boolean(user && user.status === 'ACTIVE');
  if (node.assigneeStrategy === 'CONTRACT_HANDLER') return [contract.handler];
  if (node.assigneeStrategy === 'FIXED_USER') {
    return node.assigneeIds.map((id) => userById(id)).filter(active).map((user) => ({ id: user.id, name: user.name, orgId: user.orgId, title: user.title }));
  }
  if (node.assigneeStrategy === 'ROLE') {
    const roleKeys = node.assigneeIds.map((id) => ROLE_KEY_BY_ID[id]).filter((key): key is DemoUser['roleKeys'][number] => Boolean(key));
    return getDb().users.filter((user) => user.status === 'ACTIVE' && user.roleKeys.some((key) => roleKeys.includes(key))).map((user) => ({ id: user.id, name: user.name, orgId: user.orgId, title: user.title }));
  }
  return getDb().users.filter((user) => user.status === 'ACTIVE' && user.orgIds.includes(contract.orgId)).slice(0, 1).map((user) => ({ id: user.id, name: user.name, orgId: user.orgId, title: user.title }));
}

function hasEnabledStage(workflow: WorkflowDefinition, stage: 'REVIEW' | 'APPROVAL'): boolean {
  return workflow.stages.some((item) => item.stageType === stage && item.enabled);
}

/**
 * DRAFT 免评审直接审批：
 * 1) 唯一匹配审批流程未启用评审阶段（配置允许直接审批）；
 * 2) 或当前 DRAFT 是审批拒绝/撤回后生成的 vN+1 重提版本（D-004 要求重提后直接回到审批）。
 */
function directApprovalAllowed(contract: ContractDetail): boolean {
  const matched = matchingWorkflows(contract, 'APPROVAL');
  if (matched.length !== 1) return false;
  if (!hasEnabledStage(matched[0], 'REVIEW')) return true;
  const versions = getDb().versions.filter((version) => version.contractId === contract.id);
  const latest = [...versions].sort((a, b) => b.versionNo - a.versionNo)[0];
  return Boolean(latest && latest.origin === 'REEDIT' && latest.status === 'DRAFT' && latest.versionNo === contract.currentVersionNo);
}

function hasActiveInstance(contractId: string): boolean {
  const db = getDb();
  return db.reviewRounds.some((r) => r.contractId === contractId && (r.status === 'ACTIVE' || r.status === 'FINALIZED'))
    || db.approvals.some((a) => a.contractId === contractId && a.status === 'RUNNING')
    || db.signs.some((s) => s.contractId === contractId && (s.status === 'PENDING' || s.status === 'SIGNING'))
    || db.archives.some((a) => a.contractId === contractId && a.status === 'PROCESSING')
    || db.performances.some((p) => p.contractId === contractId && p.status === 'ACTIVE');
}

function toSummary(contract: ContractDetail): ContractSummary {
  const {
    id, contractNo, name, typeId, typeName, category, counterparty, handler, status, stage,
    amount, currency, updatedAt, createdAt, reapprovalRequired, deleted,
  } = contract;
  return {
    id, contractNo, name, typeId, typeName, category, counterparty, handler, status, stage,
    amount, currency, updatedAt, createdAt, reapprovalRequired, deleted,
  };
}

function buildTabCounts(contracts: ContractDetail[]): Record<StageTab, number> {
  const counts: Record<StageTab, number> = { all: 0, draft: 0, review: 0, approval: 0, sign: 0, archive: 0, performance: 0 };
  const visible = contracts.filter((c) => !c.deleted && c.status !== 'CANCELLED');
  counts.all = visible.length;
  (Object.keys(TAB_STATUSES) as StageTab[]).forEach((tab) => {
    if (tab === 'all') return;
    counts[tab] = visible.filter((c) => TAB_STATUSES[tab].includes(c.status)).length;
  });
  return counts;
}

function contractList(me: Me, query: Record<string, string | undefined>): PageResult<ContractSummary> & { tabCounts: Record<StageTab, number> } {
  const accessible = accessibleContracts(me);
  const tab = (query.tab ?? 'all') as StageTab;
  const statuses = TAB_STATUSES[tab] ?? TAB_STATUSES.all;
  let items = accessible.filter((c) => !c.deleted && c.status !== 'CANCELLED' && statuses.includes(c.status));
  if (query.status) items = items.filter((c) => c.status === query.status);
  if (query.typeId) items = items.filter((c) => c.typeId === query.typeId);
  if (query.handlerId) items = items.filter((c) => c.handler.id === query.handlerId);
  if (query.dateFrom) items = items.filter((c) => c.updatedAt.slice(0, 10) >= query.dateFrom!);
  if (query.dateTo) items = items.filter((c) => c.updatedAt.slice(0, 10) <= query.dateTo!);
  items = items.filter((c) => matchesKeyword(query.keyword, [c.contractNo, c.name, c.counterparty]));
  const sorted = sortContracts(items, query.sort);
  const page = pageOf(sorted, query);
  return { ...page, items: page.items.map(toSummary), tabCounts: buildTabCounts(accessible) };
}

function dashboard(me: Me): DashboardSummary {
  const contracts = accessibleContracts(me).filter((c) => !c.deleted && c.status !== 'CANCELLED');
  const todos = getDb().tasks.filter((t) => t.assignee.id === me.userId && t.status === 'PENDING');
  const chart = (['draft', 'review', 'approval', 'sign', 'archive', 'performance'] as StageTab[]).map((stage) => ({
    stage: ({ draft: '起草', review: '评审', approval: '审批', sign: '签署', archive: '归档', performance: '履约' } as Record<string, string>)[stage] ?? stage,
    count: contracts.filter((c) => c.stage === stage).length,
  }));
  if (me.isAdmin) {
    return {
      kpis: { pending: 0, myContracts: 0, reviewing: 0, pendingSign: 0, pendingArchive: 0, performing: 0 },
      recentContracts: [],
      todos: [],
      quickActions: [],
      adminStats: {
        members: getDb().members.length,
        orgs: getDb().adminOrgs.length,
        workflows: getDb().workflows.length,
        pendingTodos: getDb().tasks.filter((t) => t.status === 'PENDING').length,
      },
      chart: [],
      contractAccess: false,
    };
  }
  return {
    kpis: {
      pending: todos.length,
      myContracts: contracts.length,
      reviewing: contracts.filter((c) => c.status === 'REVIEWING').length,
      pendingSign: contracts.filter((c) => c.status === 'PENDING_SIGN' || c.status === 'SIGNING').length,
      pendingArchive: contracts.filter((c) => c.status === 'ARCHIVING' || c.status === 'SIGN_COMPLETED').length,
      performing: contracts.filter((c) => c.status === 'PERFORMING').length,
    },
    recentContracts: [...contracts].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 8).map(toSummary),
    todos: todos.slice(0, 5),
    quickActions: [
      { key: 'new', label: '新建合同', to: '/contracts/new', enabled: hasPermission(me, 'contract:create'), reason: hasPermission(me, 'contract:create') ? undefined : '当前角色无起草权限' },
      { key: 'tasks', label: '任务中心', to: '/tasks', enabled: true },
      { key: 'messages', label: '消息中心', to: '/messages', enabled: true },
      { key: 'templates', label: '模板库', to: '/library/templates', enabled: true },
    ],
    chart,
    contractAccess: true,
  };
}

// ---------- 合同 ----------

function createContract(me: Me, raw: unknown): ContractDetail {
  requirePermission(me, 'contract:create');
  const body = asBody(raw);
  const typeId = typeof body.typeId === 'string' ? body.typeId : '';
  const type = getDb().contractTypes.find((t) => t.id === typeId && t.enabled);
  if (!type) fail('ERR-4220', 422, [{ field: 'typeId', reason: '请选择有效的合同类型' }]);
  const orgId = typeof body.orgId === 'string' ? body.orgId : '';
  const org = getDb().orgs.find((o) => o.id === orgId);
  if (!org) fail('ERR-4220', 422, [{ field: 'orgId', reason: '请选择组织' }]);
  const formData = (body.formData && typeof body.formData === 'object' ? body.formData : {}) as FormValues;
  const name = typeof formData.contractName === 'string' && formData.contractName ? formData.contractName : '未命名合同';
  const counterparty = typeof formData.counterparty === 'string' ? formData.counterparty : '';
  const amount = typeof formData.amount === 'string' ? formData.amount : '0.00';
  const seq = getDb().contracts.length + 1;
  const id = nextId('ct');
  const now = demoNow();
  const mainFile = (body.mainFile ?? null) as FileRef | null;
  const attachments = Array.isArray(body.attachments) ? (body.attachments as FileRef[]) : [];
  const plans = Array.isArray(body.plans) ? (body.plans as PerformancePlanDraft[]) : [];
  const contract: ContractDetail = {
    id,
    contractNo: `CT-2026-${String(seq).padStart(4, '0')}`,
    name,
    typeId,
    typeName: type.name,
    category: 'NORMAL',
    counterparty,
    handler: { id: me.userId, name: me.name, orgId: me.primaryOrgId },
    status: 'DRAFT',
    stage: 'draft',
    amount,
    currency: 'CNY',
    updatedAt: now,
    createdAt: now,
    reapprovalRequired: false,
    deleted: false,
    orgId,
    orgName: org.name,
    createdBy: { id: me.userId, name: me.name, orgId: me.primaryOrgId },
    currentVersionId: id,
    currentVersionNo: 1,
    changedVersionNo: 0,
    participants: [{ user: { id: me.userId, name: me.name, orgId: me.primaryOrgId }, role: 'DRAFTER', active: true }],
    mainFile,
    attachments,
    formSchema: getDb().contracts[0].formSchema,
    formData,
    body: typeof body.body === 'string' ? body.body : undefined,
    plans,
    permissions: me.permissions,
    timeline: [
      { key: 'draft', stage: 'draft', title: '合同起草', status: 'CURRENT', at: now, actor: { id: me.userId, name: me.name, orgId: me.primaryOrgId }, detail: '草稿已创建' },
      { key: 'review', stage: 'review', title: '合同评审', status: 'PENDING' },
      { key: 'approval', stage: 'approval', title: '合同审批', status: 'PENDING' },
      { key: 'sign', stage: 'sign', title: '线下签署', status: 'PENDING' },
      { key: 'archive', stage: 'archive', title: '线上归档', status: 'PENDING' },
      { key: 'performance', stage: 'performance', title: '合同履约', status: 'PENDING' },
    ],
    lockVersion: 1,
  };
  getDb().contracts.unshift(contract);
  getDb().versions.unshift({ id: nextId('v'), contractId: id, versionNo: 1, origin: 'DRAFT', status: 'DRAFT', createdAt: now, createdBy: contract.createdBy, note: '初始版本' });
  addAudit('CONTRACT_CREATE', me.name, `创建合同 ${contract.contractNo}`);
  persistDb();
  return contract;
}

function updateContract(me: Me, id: string, raw: unknown): ContractDetail {
  const body = asBody(raw);
  const contract = readContractForMe(me, id);
  requirePermission(me, 'contract:update');
  if (contract.status !== 'DRAFT') fail('ERR-4094', 409, [{ reason: '仅起草中的合同可编辑' }]);
  if (contract.createdBy.id !== me.userId) fail('ERR-4030', 403);
  const version = Number(body.version ?? contract.lockVersion);
  if (version !== contract.lockVersion) fail('ERR-4093', 409);
  if (typeof body.typeId === 'string' && body.typeId !== contract.typeId) {
    const type = getDb().contractTypes.find((item) => item.id === body.typeId && item.enabled);
    if (!type) fail('ERR-4220', 422, [{ field: 'typeId', reason: '请选择有效的合同类型' }]);
    contract.typeId = type.id;
    contract.typeName = type.name;
  }
  if (typeof body.orgId === 'string' && body.orgId !== contract.orgId) {
    const org = getDb().orgs.find((item) => item.id === body.orgId);
    if (!org) fail('ERR-4220', 422, [{ field: 'orgId', reason: '请选择有效组织' }]);
    contract.orgId = org.id;
    contract.orgName = org.name;
  }
  if (body.formData && typeof body.formData === 'object') {
    contract.formData = { ...contract.formData, ...(body.formData as FormValues) };
    const name = contract.formData.contractName;
    if (typeof name === 'string' && name) contract.name = name;
    const counterparty = contract.formData.counterparty;
    if (typeof counterparty === 'string') contract.counterparty = counterparty;
    const amount = contract.formData.amount;
    if (typeof amount === 'string') contract.amount = amount;
  }
  if (typeof body.body === 'string') contract.body = body.body;
  if (body.mainFile) contract.mainFile = body.mainFile as FileRef;
  if (Array.isArray(body.attachments)) contract.attachments = body.attachments as FileRef[];
  if (Array.isArray(body.plans)) contract.plans = body.plans as PerformancePlanDraft[];
  touch(contract);
  addAudit('CONTRACT_SAVE', me.name, `保存合同 ${contract.contractNo}`);
  persistDb();
  return contract;
}

function compareContract(me: Me, id: string, requestedTarget?: number): CompareResult {
  const contract = readContractForMe(me, id);
  requirePermission(me, 'contract:compare');
  const versions = getDb().versions.filter((v) => v.contractId === id);
  const base = contract.currentVersionNo;
  const target = requestedTarget && versions.some((version) => version.versionNo === requestedTarget)
    ? requestedTarget
    : Math.max(1, base - 1);
  if (versions.length < 2) {
    return {
      contractId: id,
      baseVersionNo: base,
      targetVersionNo: target,
      available: false,
      message: '当前合同仅有一个版本，暂无可比对的历史版本。',
      blocks: [],
    };
  }
  return {
    contractId: id,
    baseVersionNo: base,
    targetVersionNo: target,
    available: true,
    blocks: [
      { id: 'b1', type: 'UNCHANGED', title: '合同主体', baseText: contract.counterparty, targetText: contract.counterparty },
      { id: 'b2', type: 'CHANGED', title: '合同金额', baseText: contract.amount, targetText: new Decimal(contract.amount).minus(1000).toFixed(2) },
      { id: 'b3', type: 'ADDED', title: '数据安全条款', targetText: '新增数据处理与安全责任约定（演示差异）。' },
      { id: 'b4', type: 'REMOVED', title: '自动续约条款', baseText: '原自动续约条款已删除（演示差异）。' },
    ],
  };
}

// ---------- 评审 ----------

function startReview(me: Me, contractId: string, raw: unknown): ReviewRound {
  requirePermission(me, 'review:start');
  const contract = readContractForMe(me, contractId);
  if (contract.status !== 'DRAFT') fail('ERR-4094', 409, [{ reason: '仅起草中的合同可发起评审' }]);
  if (!contract.mainFile) fail('ERR-4220', 422, [{ reason: '请先上传主合同文件' }]);
  const match = workflowMatch(contract, 'REVIEW');
  if (!match.allowed) fail(match.code ?? 'ERR-4220', 422, matchFailureDetails(match));
  const active = getDb().reviewRounds.find((r) => r.contractId === contractId && (r.status === 'ACTIVE' || r.status === 'FINALIZED'));
  if (active) fail('ERR-4092', 409);
  const body = asBody(raw);
  const reviewerIds = asStringArray(body.reviewerIds);
  if (reviewerIds.length === 0) fail('ERR-4220', 422, [{ field: 'reviewerIds', reason: '请至少选择一位评审人' }]);
  const reviewers = reviewerIds.map((uid) => userById(uid)).filter((u): u is DemoUser => Boolean(u));
  if (reviewers.length === 0) fail('ERR-4222', 422);
  const roundId = nextId('rr');
  const participants = reviewers.map((u) => ({ user: { id: u.id, name: u.name, orgId: u.orgId }, status: 'PENDING' as const }));
  reviewers.forEach((reviewer) => {
    contract.participants.push({ user: { id: reviewer.id, name: reviewer.name, orgId: reviewer.orgId }, role: 'REVIEWER', active: true });
    contractTask('REVIEW', contract, '评审意见提交', { id: reviewer.id, name: reviewer.name, orgId: reviewer.orgId }, roundId);
  });
  const round: ReviewRound = {
    id: roundId,
    contractId,
    roundNo: getDb().reviewRounds.filter((r) => r.contractId === contractId).length + 1,
    status: 'ACTIVE',
    versionId: contract.currentVersionId,
    versionNo: contract.currentVersionNo,
    startedAt: demoNow(),
    finalizeMode: 'ALL_SUBMITTED',
    participants,
    canFinalize: reviewers.length === 0,
    pendingParticipants: participants.map((p) => p.user),
    tasks: getDb().tasks.filter((t) => t.instanceId === roundId),
    opinions: [],
    history: [{ key: `${roundId}-start`, stage: 'review', title: '发起评审', status: 'DONE', at: demoNow(), actor: { id: me.userId, name: me.name, orgId: me.primaryOrgId }, detail: '提交合同进入评审' }],
  };
  getDb().reviewRounds.unshift(round);
  contract.status = 'REVIEWING';
  contract.stage = 'review';
  touch(contract);
  markTimeline(contract, 'draft', 'DONE', '合同已提交评审');
  markTimeline(contract, 'review', 'CURRENT', '评审进行中');
  addAudit('REVIEW_START', me.name, `${contract.contractNo} 发起评审`);
  persistDb();
  return round;
}

function reviewRoundForMe(me: Me, roundId: string): { round: ReviewRound; contract: ContractDetail } {
  const round = getDb().reviewRounds.find((r) => r.id === roundId);
  if (!round) fail('ERR-4040', 404);
  const contract = getContract(round.contractId);
  if (!canReadContract(me, contract)) fail('ERR-4030', 403);
  return { round, contract };
}

function submitOpinion(me: Me, roundId: string, raw: unknown, opinionId?: string): ReviewOpinion {
  requirePermission(me, 'review:opinion');
  const { round } = reviewRoundForMe(me, roundId);
  if (round.status !== 'ACTIVE') fail('ERR-4221', 422, [{ reason: '本轮评审已定稿，意见只读' }]);
  const participant = round.participants.find((p) => p.user.id === me.userId);
  if (!participant) fail('ERR-4030', 403, [{ reason: '你不在本轮评审参与人中' }]);
  const body = asBody(raw);
  const conclusion = body.conclusion;
  if (conclusion !== 'PASS' && conclusion !== 'CONDITIONAL_PASS' && conclusion !== 'REJECT') {
    fail('ERR-4001', 400, [{ field: 'conclusion', reason: '请选择评审结论' }]);
  }
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  if (content.length < 5) fail('ERR-4001', 400, [{ field: 'content', reason: '意见至少填写 5 个字符' }]);
  if (content.length > 2000) fail('ERR-4001', 400, [{ field: 'content', reason: '意见不能超过 2000 个字符' }]);
  let opinion: ReviewOpinion | undefined;
  if (opinionId) {
    opinion = getDb().opinions.find((o) => o.id === opinionId && o.roundId === roundId);
    if (!opinion) fail('ERR-4040', 404);
    if (opinion.user.id !== me.userId) fail('ERR-4030', 403);
    opinion.history.push({ version: opinion.history.length + 1, content: opinion.content, conclusion: opinion.conclusion, at: opinion.updatedAt ?? opinion.submittedAt, actor: opinion.user });
    opinion.content = content;
    opinion.conclusion = conclusion;
    opinion.status = 'UPDATED';
    opinion.updatedAt = demoNow();
  } else {
    const existing = getDb().opinions.find((o) => o.roundId === roundId && o.user.id === me.userId);
    if (existing) {
      existing.history.push({ version: existing.history.length + 1, content: existing.content, conclusion: existing.conclusion, at: existing.updatedAt ?? existing.submittedAt, actor: existing.user });
      existing.content = content;
      existing.conclusion = conclusion;
      existing.status = 'UPDATED';
      existing.updatedAt = demoNow();
      opinion = existing;
    } else {
      opinion = {
        id: nextId('op'),
        roundId,
        user: { id: me.userId, name: me.name, orgId: me.primaryOrgId },
        conclusion,
        content,
        status: 'SUBMITTED',
        submittedAt: demoNow(),
        history: [],
      };
      getDb().opinions.push(opinion);
    }
  }
  participant.status = 'SUBMITTED';
  participant.submittedAt = opinion.submittedAt;
  participant.opinionId = opinion.id;
  round.opinions = getDb().opinions.filter((o) => o.roundId === roundId);
  round.pendingParticipants = round.participants.filter((p) => p.status === 'PENDING').map((p) => p.user);
  round.canFinalize = round.pendingParticipants.length === 0;
  getDb().tasks.filter((t) => t.instanceId === roundId && t.assignee.id === me.userId && t.status === 'PENDING').forEach((t) => { t.status = 'DONE'; });
  round.tasks = getDb().tasks.filter((t) => t.instanceId === roundId);
  addAudit('REVIEW_OPINION', me.name, `${round.contractId} 提交评审意见`);
  persistDb();
  return opinion;
}

function finalizeReview(me: Me, roundId: string): ReviewRound {
  requirePermission(me, 'review:finalize');
  const { round } = reviewRoundForMe(me, roundId);
  if (round.status !== 'ACTIVE') fail('ERR-4221', 422, [{ reason: '本轮评审不可定稿' }]);
  if (round.pendingParticipants.length > 0 && round.finalizeMode === 'ALL_SUBMITTED') {
    fail('ERR-4220', 422, round.pendingParticipants.map((u) => ({ reason: `${u.name} 尚未提交意见` })));
  }
  round.status = 'FINALIZED';
  round.finalizedAt = demoNow();
  round.canFinalize = false;
  round.history.push({ key: `${roundId}-final`, stage: 'review', title: '本轮定稿', status: 'DONE', at: demoNow(), actor: { id: me.userId, name: me.name, orgId: me.primaryOrgId }, detail: '评审已定稿' });
  getDb().tasks.filter((t) => t.instanceId === roundId && t.status === 'PENDING').forEach((t) => { t.status = 'DONE'; });
  addAudit('REVIEW_FINALIZE', me.name, `${round.contractId} 评审定稿`);
  persistDb();
  return round;
}

function nextReviewRound(me: Me, roundId: string, raw: unknown): ReviewRound {
  requirePermission(me, 'review:manage');
  const { round, contract } = reviewRoundForMe(me, roundId);
  if (round.status !== 'FINALIZED') fail('ERR-4220', 422, [{ reason: '仅已定稿轮次可发起新轮次' }]);
  const body = asBody(raw);
  const reviewerIds = asStringArray(body.reviewerIds);
  if (reviewerIds.length === 0) fail('ERR-4220', 422, [{ field: 'reviewerIds', reason: '请至少选择一位评审人' }]);
  round.status = 'CLOSED';
  const roundIdNew = nextId('rr');
  const reviewers = reviewerIds.map((uid) => userById(uid)).filter((u): u is DemoUser => Boolean(u));
  const participants = reviewers.map((u) => ({ user: { id: u.id, name: u.name, orgId: u.orgId }, status: 'PENDING' as const }));
  reviewers.forEach((reviewer) => contractTask('REVIEW', contract, '评审意见提交', { id: reviewer.id, name: reviewer.name, orgId: reviewer.orgId }, roundIdNew));
  const newRound: ReviewRound = {
    id: roundIdNew,
    contractId: contract.id,
    roundNo: round.roundNo + 1,
    status: 'ACTIVE',
    versionId: contract.currentVersionId,
    versionNo: contract.currentVersionNo + 1,
    startedAt: demoNow(),
    finalizeMode: 'ALL_SUBMITTED',
    participants,
    canFinalize: false,
    pendingParticipants: participants.map((p) => p.user),
    tasks: getDb().tasks.filter((t) => t.instanceId === roundIdNew),
    opinions: [],
    history: [{ key: `${roundIdNew}-start`, stage: 'review', title: '发起新轮次', status: 'DONE', at: demoNow(), actor: { id: me.userId, name: me.name, orgId: me.primaryOrgId }, detail: '上一轮已定稿，发起新轮次' }],
  };
  getDb().reviewRounds.unshift(newRound);
  contract.currentVersionNo += 1;
  const reviewVersion: ContractVersion = { id: nextId('v'), contractId: contract.id, versionNo: contract.currentVersionNo, origin: 'REVIEW', status: 'SUBMITTED', createdAt: demoNow(), createdBy: { id: me.userId, name: me.name, orgId: me.primaryOrgId }, note: '评审新轮次' };
  contract.currentVersionId = reviewVersion.id;
  getDb().versions.push(reviewVersion);
  touch(contract);
  addAudit('REVIEW_NEXT_ROUND', me.name, `${contract.contractNo} 发起第 ${newRound.roundNo} 轮评审`);
  persistDb();
  return newRound;
}

function completeReview(me: Me, roundId: string): ContractDetail {
  requirePermission(me, 'review:complete');
  const { round, contract } = reviewRoundForMe(me, roundId);
  if (round.status !== 'FINALIZED') fail('ERR-4220', 422, [{ reason: '需先完成定稿' }]);
  round.status = 'COMPLETED';
  round.completedAt = demoNow();
  contract.status = 'REVIEW_COMPLETED';
  contract.stage = 'approval';
  contract.reapprovalRequired = false;
  contract.reapprovalSourceInstanceId = undefined;
  touch(contract);
  markTimeline(contract, 'review', 'DONE', '评审已完成');
  markTimeline(contract, 'approval', 'CURRENT', '待发起审批');
  getDb().tasks.filter((t) => t.instanceId === roundId && t.status === 'PENDING').forEach((t) => { t.status = 'DONE'; });
  addAudit('REVIEW_COMPLETE', me.name, `${contract.contractNo} 完成评审`);
  persistDb();
  return contract;
}

// ---------- 审批 ----------

function currentApprovalFor(contractId: string): ApprovalInstance | undefined {
  return getDb().approvals.find((a) => a.contractId === contractId && a.status === 'RUNNING');
}

function getApproval(id: string): ApprovalInstance {
  const instance = getDb().approvals.find((a) => a.id === id);
  if (!instance) fail('ERR-4040', 404);
  return instance;
}

function approvalForMe(me: Me, id: string): { instance: ApprovalInstance; contract: ContractDetail } {
  const instance = getApproval(id);
  const contract = getContract(instance.contractId);
  if (!canReadContract(me, contract)) fail('ERR-4030', 403);
  return { instance, contract };
}

function startApproval(me: Me, contractId: string, raw: unknown): ApprovalInstance {
  requirePermission(me, 'approval:start');
  const contract = readContractForMe(me, contractId);
  if (contract.status !== 'REVIEW_COMPLETED' && contract.status !== 'DRAFT') {
    fail('ERR-4094', 409, [{ reason: '仅起草中（配置允许直接审批）或评审完成的合同可发起审批' }]);
  }
  if (contract.status === 'REVIEW_COMPLETED' && contract.reapprovalRequired) {
    fail('ERR-4235', 422, [{ reason: '审批被拒绝或撤回后，须先创建 vN+1 重提版本，不能直接重提旧版本' }]);
  }
  const match = workflowMatch(contract, 'APPROVAL');
  if (!match.allowed) fail(match.code ?? 'ERR-4220', 422, matchFailureDetails(match));
  if (contract.status === 'DRAFT') {
    if (!directApprovalAllowed(contract)) {
      fail('ERR-4094', 409, [{ reason: '当前合同需先完成评审后才能发起审批（匹配流程启用了评审阶段）' }]);
    }
  }
  if (currentApprovalFor(contractId)) fail('ERR-4092', 409);
  const workflow = getDb().workflows.find((item) => item.id === match.matched[0].id);
  if (!workflow) fail('ERR-4220', 422, [{ reason: '匹配流程已失效，请刷新后重试' }]);
  const stage = workflow.stages.find((item) => item.stageType === 'APPROVAL' && item.enabled);
  if (!stage || stage.nodes.length === 0) fail('ERR-4220', 422, [{ reason: `流程「${workflow.name}」未配置审批节点` }]);
  const nodes: ApprovalNode[] = [...stage.nodes].sort((a, b) => a.order - b.order).map((node, index) => {
    const assignees = resolveWorkflowAssignees(node, contract);
    if (assignees.length === 0) fail('ERR-4220', 422, [{ reason: `流程节点「${node.name}」未配置可用处理人` }]);
    const returnTargets = node.returnMode === 'SELECTABLE'
      ? node.returnTargetKeys
        .map((key) => stage.nodes.find((item) => item.key === key))
        .filter((item): item is WorkflowNode => Boolean(item))
        .map((item) => ({ key: item.key, name: item.name }))
      : [];
    return {
      key: node.key || `node-${index + 1}`,
      seq: index + 1,
      name: node.name,
      status: index === 0 ? 'ACTIVE' : 'WAITING',
      multiMode: node.multiMode,
      assignees,
      enteredAt: index === 0 ? demoNow() : undefined,
      returnTargets,
    };
  });
  const body = asBody(raw);
  void body;
  const instanceId = nextId('apv');
  const first = nodes[0];
  const instance: ApprovalInstance = {
    id: instanceId,
    contractId,
    bizNo: `APV-2026-${String(getDb().approvals.length + 1).padStart(4, '0')}`,
    status: 'RUNNING',
    versionId: contract.currentVersionId,
    versionNo: contract.currentVersionNo,
    reapproval: getDb().versions.filter((v) => v.contractId === contractId).length > 1,
    startedBy: { id: me.userId, name: me.name, orgId: me.primaryOrgId },
    startedAt: demoNow(),
    currentNodeKey: first.key,
    nodes,
    tasks: [],
    canWithdraw: true,
    workflowId: workflow.id,
    workflowName: workflow.name,
  };
  first.assignees.forEach((u) => contractTask('APPROVAL', contract, first.name, u, instanceId));
  instance.tasks = getDb().tasks.filter((t) => t.instanceId === instanceId);
  getDb().approvals.unshift(instance);
  contract.status = 'APPROVING';
  contract.stage = 'approval';
  contract.reapprovalRequired = false;
  contract.reapprovalSourceInstanceId = undefined;
  touch(contract);
  if (contract.currentVersionNo === 1 && !getDb().reviewRounds.some((r) => r.contractId === contractId)) {
    markTimeline(contract, 'review', 'DONE', '免评审：按流程配置直接审批');
  } else {
    markTimeline(contract, 'review', 'DONE', '评审已完成');
  }
  markTimeline(contract, 'approval', 'CURRENT', `审批进行中（流程：${workflow.name}）`);
  addAudit('APPROVAL_START', me.name, `${contract.contractNo} 发起审批（流程 ${workflow.code}）`);
  persistDb();
  return instance;
}

function approvalTaskAction(me: Me, instanceId: string, taskId: string, action: 'approve' | 'reject' | 'return' | 'transfer' | 'add-sign' | 'cc', raw: unknown): ApprovalInstance {
  const { instance, contract } = approvalForMe(me, instanceId);
  const body = asBody(raw);
  const task = getDb().tasks.find((t) => t.id === taskId && t.instanceId === instanceId);
  if (!task) fail('ERR-4040', 404);
  if (action === 'approve' || action === 'reject' || action === 'return') {
    requirePermission(me, action === 'approve' ? 'approval:handle' : action === 'reject' ? 'approval:handle' : 'approval:return');
    if (task.status !== 'PENDING') fail('ERR-4091', 409);
    if (task.assignee.id !== me.userId) fail('ERR-4030', 403, [{ reason: '你不是当前任务处理人' }]);
  }
  if (instance.status !== 'RUNNING') fail('ERR-4094', 409);
  const node = instance.nodes.find((n) => n.key === instance.currentNodeKey);
  if (!node) fail('ERR-4094', 409);
  if (action === 'approve') {
    task.status = 'DONE';
    const remaining = instance.tasks.filter((t) => t.nodeName === node.name && t.status === 'PENDING');
    if (remaining.length > 0 && node.multiMode === 'ALL') {
      addAudit('APPROVAL_APPROVE', me.name, `${contract.contractNo} ${node.name} 会签通过`);
      persistDb();
      return instance;
    }
    node.status = 'COMPLETED';
    node.result = 'APPROVED';
    node.finishedAt = demoNow();
    node.comments = typeof body.comment === 'string' ? body.comment : undefined;
    const next = instance.nodes.find((n) => n.seq === node.seq + 1);
    if (next) {
      next.status = 'ACTIVE';
      next.enteredAt = demoNow();
      instance.currentNodeKey = next.key;
      next.assignees.forEach((u) => contractTask('APPROVAL', contract, next.name, u, instance.id));
    } else {
      instance.status = 'APPROVED';
      instance.currentNodeKey = undefined;
      instance.finishedAt = demoNow();
      instance.canWithdraw = false;
      contract.status = 'APPROVAL_COMPLETED';
      contract.stage = 'sign';
      markTimeline(contract, 'approval', 'DONE', '审批通过');
      markTimeline(contract, 'sign', 'CURRENT', '待发起签署');
    }
    instance.tasks = getDb().tasks.filter((t) => t.instanceId === instance.id);
    touch(contract);
    addAudit('APPROVAL_APPROVE', me.name, `${contract.contractNo} 审批通过`);
    persistDb();
    return instance;
  }
  if (action === 'reject') {
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
    if (reason.length < 5) fail('ERR-4001', 400, [{ field: 'reason', reason: '拒绝原因至少填写 5 个字符' }]);
    task.status = 'DONE';
    node.status = 'COMPLETED';
    node.result = 'REJECTED';
    node.finishedAt = demoNow();
    instance.status = 'REJECTED';
    instance.rejectReason = reason;
    instance.finishedAt = demoNow();
    instance.canWithdraw = false;
    contract.status = 'REVIEW_COMPLETED';
    contract.reapprovalRequired = true;
    contract.reapprovalSourceInstanceId = instance.id;
    markTimeline(contract, 'approval', 'EXCEPTION', `审批拒绝：${reason}`);
    closeInstanceTasks(instance.id, 'DONE');
    touch(contract);
    addAudit('APPROVAL_REJECT', me.name, `${contract.contractNo} 审批拒绝`);
    persistDb();
    return instance;
  }
  if (action === 'return') {
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
    const targetKey = typeof body.targetNodeKey === 'string' ? body.targetNodeKey : '';
    if (reason.length < 5) fail('ERR-4001', 400, [{ field: 'reason', reason: '退回原因至少填写 5 个字符' }]);
    const target = instance.nodes.find((n) => n.key === targetKey);
    if (!target || target.seq >= node.seq) fail('ERR-4220', 422, [{ field: 'targetNodeKey', reason: '仅可退回到前序节点' }]);
    task.status = 'DONE';
    node.status = 'WAITING';
    target.status = 'ACTIVE';
    target.enteredAt = demoNow();
    instance.currentNodeKey = target.key;
    target.assignees.forEach((u) => contractTask('APPROVAL', contract, target.name, u, instance.id));
    instance.tasks = getDb().tasks.filter((t) => t.instanceId === instance.id);
    addAudit('APPROVAL_RETURN', me.name, `${contract.contractNo} 退回至 ${target.name}`);
    persistDb();
    return instance;
  }
  if (action === 'transfer') {
    requirePermission(me, 'approval:transfer');
    if (task.status !== 'PENDING') fail('ERR-4091', 409);
    if (task.assignee.id !== me.userId) fail('ERR-4030', 403, [{ reason: '你不是当前任务处理人' }]);
    const targetId = typeof body.targetUserId === 'string' ? body.targetUserId : '';
    const targetUser = userById(targetId);
    if (!targetUser || targetUser.status !== 'ACTIVE') fail('ERR-4222', 422);
    task.status = 'TRANSFERRED';
    contractTask('APPROVAL', contract, task.nodeName, { id: targetUser.id, name: targetUser.name, orgId: targetUser.orgId }, instance.id);
    instance.tasks = getDb().tasks.filter((t) => t.instanceId === instance.id);
    addAudit('APPROVAL_TRANSFER', me.name, `${contract.contractNo} 转交给 ${targetUser.name}`);
    persistDb();
    return instance;
  }
  if (action === 'add-sign') {
    requirePermission(me, 'approval:add-sign');
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
    const position = body.position === 'BEFORE' ? 'BEFORE' : 'AFTER';
    const userIds = asStringArray(body.userIds);
    if (reason.length < 2) fail('ERR-4001', 400, [{ field: 'reason', reason: '请填写加签说明' }]);
    const users = userIds.map((id) => userById(id)).filter((u): u is DemoUser => Boolean(u));
    if (users.length === 0) fail('ERR-4222', 422);
    const key = nextId('node');
    const seq = position === 'BEFORE' ? node.seq + 0.5 : node.seq + 0.6;
    instance.nodes.push({
      key,
      seq,
      name: position === 'BEFORE' ? `${node.name}（前加签）` : `${node.name}（后加签）`,
      status: 'ACTIVE',
      multiMode: body.multiMode === 'ANY' ? 'ANY' : 'ALL',
      assignees: users.map((u) => ({ id: u.id, name: u.name, orgId: u.orgId })),
      enteredAt: demoNow(),
      returnTargets: [],
    });
    instance.nodes.sort((a, b) => a.seq - b.seq);
    instance.currentNodeKey = key;
    if (position === 'BEFORE') {
      node.status = 'WAITING';
    } else {
      node.status = 'COMPLETED';
      node.result = 'APPROVED';
      node.finishedAt = demoNow();
    }
    users.forEach((u) => contractTask('APPROVAL', contract, position === 'BEFORE' ? '前加签审批' : '后加签审批', { id: u.id, name: u.name, orgId: u.orgId }, instance.id));
    instance.tasks = getDb().tasks.filter((t) => t.instanceId === instance.id);
    addAudit('APPROVAL_ADD_SIGN', me.name, `${contract.contractNo} ${position === 'BEFORE' ? '前' : '后'}加签`);
    persistDb();
    return instance;
  }
  requirePermission(me, 'approval:cc');
  const users = asStringArray(body.userIds).map((id) => userById(id)).filter((u): u is DemoUser => Boolean(u));
  users.forEach((u) => {
    const message: MessageItem = {
      id: nextId('msg'),
      title: '审批抄送',
      summary: `${contract.contractNo} ${contract.name} 已抄送给您。`,
      type: 'SYSTEM',
      read: false,
      createdAt: demoNow(),
      jumpUrl: `/contracts/${contract.id}/approval`,
      targetExists: true,
    };
    getDb().messages.unshift(message);
    void u;
  });
  addAudit('APPROVAL_CC', me.name, `${contract.contractNo} 抄送 ${users.length} 人`);
  persistDb();
  return instance;
}

function withdrawApproval(me: Me, instanceId: string, raw: unknown): ApprovalInstance {
  requirePermission(me, 'approval:withdraw');
  const { instance, contract } = approvalForMe(me, instanceId);
  if (instance.status !== 'RUNNING') fail('ERR-4094', 409);
  if (instance.startedBy.id !== me.userId && contract.createdBy.id !== me.userId) {
    fail('ERR-4030', 403, [{ reason: '仅发起人或合同经办人可撤回' }]);
  }
  const body = asBody(raw);
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (reason.length < 5) fail('ERR-4001', 400, [{ field: 'reason', reason: '撤回原因至少填写 5 个字符' }]);
  instance.status = 'WITHDRAWN';
  instance.withdrawReason = reason;
  instance.finishedAt = demoNow();
  instance.canWithdraw = false;
  contract.status = 'REVIEW_COMPLETED';
  contract.stage = 'approval';
  // D-004 / CT-14：撤回与拒绝同口径，旧版本不得原地重提，必须先创建 vN+1。
  contract.reapprovalRequired = true;
  contract.reapprovalSourceInstanceId = instance.id;
  markTimeline(contract, 'approval', 'EXCEPTION', `审批撤回：${reason}`);
  closeInstanceTasks(instance.id, 'CANCELLED');
  touch(contract);
  addAudit('APPROVAL_WITHDRAW', me.name, `${contract.contractNo} 撤回审批`);
  persistDb();
  return instance;
}

// ---------- 签署 ----------

function currentSignFor(contractId: string): SignInstance | undefined {
  return getDb().signs.find((s) => s.contractId === contractId && (s.status === 'PENDING' || s.status === 'SIGNING'));
}

function getSign(id: string): SignInstance {
  const instance = getDb().signs.find((s) => s.id === id);
  if (!instance) fail('ERR-4040', 404);
  return instance;
}

function signForMe(me: Me, id: string): { instance: SignInstance; contract: ContractDetail } {
  const instance = getSign(id);
  const contract = getContract(instance.contractId);
  if (!canReadContract(me, contract)) fail('ERR-4030', 403);
  return { instance, contract };
}

function startSign(me: Me, contractId: string, raw: unknown): SignInstance {
  requirePermission(me, 'sign:start');
  const contract = readContractForMe(me, contractId);
  const body = asBody(raw);
  if (body.signMode === 'ELECTRONIC') fail('ERR-5090', 403, [{ reason: '一期仅支持线下签署，电子签二期未开放' }]);
  const existing = currentSignFor(contractId);
  if (existing) fail('ERR-4092', 409);
  const history = getDb().signs.filter((s) => s.contractId === contractId);
  const last = history[history.length - 1];
  const isReissue = contract.status === 'PENDING_SIGN';
  if (contract.status !== 'APPROVAL_COMPLETED' && !isReissue) {
    fail('ERR-4094', 409, [{ reason: '仅审批通过的合同可发起签署' }]);
  }
  if (isReissue && last && last.status !== 'REJECTED' && last.status !== 'WITHDRAWN') {
    fail('ERR-4220', 422, [{ reason: '当前签署实例不允许重提' }]);
  }
  const handlerId = typeof body.handlerId === 'string' ? body.handlerId : 'u-he';
  const handler = userById(handlerId);
  if (!handler || handler.status !== 'ACTIVE') fail('ERR-4222', 422);
  const instanceId = nextId('sign');
  const nodes: SignNode[] = [
    { key: 'sign-node-1', seq: 1, name: '用印登记', status: 'ACTIVE', assignee: { id: handler.id, name: handler.name, orgId: handler.orgId }, enteredAt: demoNow() },
    { key: 'sign-node-2', seq: 2, name: '签署确认', status: 'WAITING', assignee: { id: handler.id, name: handler.name, orgId: handler.orgId } },
  ];
  const instance: SignInstance = {
    id: instanceId,
    contractId,
    roundNo: history.length + 1,
    previousInstanceId: isReissue ? last?.id : undefined,
    status: 'PENDING',
    signMode: 'OFFLINE',
    startedBy: { id: me.userId, name: me.name, orgId: me.primaryOrgId },
    startedAt: demoNow(),
    nodes,
    tasks: [],
    allowedReturnTargets: [],
  };
  contractTask('SIGN', contract, '用印登记', nodes[0].assignee!, instanceId);
  instance.tasks = getDb().tasks.filter((t) => t.instanceId === instanceId);
  getDb().signs.unshift(instance);
  contract.status = 'PENDING_SIGN';
  contract.stage = 'sign';
  touch(contract);
  markTimeline(contract, 'approval', 'DONE', '审批通过');
  markTimeline(contract, 'sign', 'CURRENT', '待办理签署');
  addAudit('SIGN_START', me.name, `${contract.contractNo} 发起线下签署（第 ${instance.roundNo} 轮）`);
  persistDb();
  return instance;
}

function signTaskAction(me: Me, instanceId: string, taskId: string, action: 'reject' | 'return', raw: unknown): SignInstance {
  const { instance, contract } = signForMe(me, instanceId);
  requirePermission(me, action === 'reject' ? 'sign:handle' : 'sign:return');
  const body = asBody(raw);
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (reason.length < 5) fail('ERR-4001', 400, [{ field: 'reason', reason: '原因至少填写 5 个字符' }]);
  const task = getDb().tasks.find((t) => t.id === taskId && t.instanceId === instanceId);
  if (!task || task.status !== 'PENDING') fail('ERR-4091', 409);
  if (task.assignee.id !== me.userId) fail('ERR-4030', 403);
  if (action === 'reject') {
    task.status = 'DONE';
    instance.status = 'REJECTED';
    instance.rejectReason = reason;
    instance.finishedAt = demoNow();
    contract.status = 'PENDING_SIGN';
    markTimeline(contract, 'sign', 'EXCEPTION', `签署拒绝：${reason}`);
    closeInstanceTasks(instanceId, 'DONE');
    touch(contract);
    addAudit('SIGN_REJECT', me.name, `${contract.contractNo} 拒绝签署`);
    persistDb();
    return instance;
  }
  const targetKey = typeof body.targetNodeKey === 'string' ? body.targetNodeKey : '';
  const target = instance.nodes.find((n) => n.key === targetKey && instance.allowedReturnTargets.some((r) => r.key === targetKey));
  if (!target) fail('ERR-4236', 422, [{ field: 'targetNodeKey', reason: '仅可退回签署阶段内前序节点' }]);
  const current = instance.nodes.find((n) => n.key === task.instanceId || n.name === task.nodeName) ?? instance.nodes.find((n) => n.status === 'ACTIVE');
  task.status = 'DONE';
  if (current) {
    current.status = 'WAITING';
    current.finishedAt = demoNow();
  }
  target.status = 'ACTIVE';
  target.enteredAt = demoNow();
  if (target.assignee) contractTask('SIGN', contract, target.name, target.assignee, instanceId);
  instance.tasks = getDb().tasks.filter((t) => t.instanceId === instanceId);
  instance.allowedReturnTargets = target.seq > 1 ? instance.nodes.filter((n) => n.seq < target.seq).map((n) => ({ key: n.key, name: n.name })) : [];
  addAudit('SIGN_RETURN', me.name, `${contract.contractNo} 退回至 ${target.name}`);
  persistDb();
  return instance;
}

// ---------- 归档 ----------

function currentArchiveFor(contractId: string): ArchiveInstance | undefined {
  return getDb().archives.find((a) => a.contractId === contractId && a.status === 'PROCESSING');
}

function getArchive(id: string): ArchiveInstance {
  const instance = getDb().archives.find((a) => a.id === id);
  if (!instance) fail('ERR-4040', 404);
  return instance;
}

function archiveForMe(me: Me, id: string): { instance: ArchiveInstance; contract: ContractDetail } {
  const instance = getArchive(id);
  const contract = getContract(instance.contractId);
  if (!canReadContract(me, contract)) fail('ERR-4030', 403);
  return { instance, contract };
}

function startArchive(me: Me, contractId: string, raw: unknown): ArchiveInstance {
  requirePermission(me, 'archive:start');
  const contract = readContractForMe(me, contractId);
  if (contract.status !== 'SIGN_COMPLETED') fail('ERR-4094', 409, [{ reason: '仅签署完成的合同可发起归档' }]);
  if (currentArchiveFor(contractId)) fail('ERR-4092', 409);
  const body = asBody(raw);
  const files = Array.isArray(body.files) ? (body.files as FileRef[]) : [];
  if (files.length === 0) fail('ERR-4220', 422, [{ field: 'files', reason: '请上传至少一个归档文件' }]);
  if (files.some((f) => !['doc', 'docx', 'pdf'].includes(f.ext))) fail('ERR-4150', 415);
  const instanceId = nextId('arc');
  const nodes: ArchiveNode[] = [{
    key: 'arc-node-1',
    seq: 1,
    name: '归档审核',
    status: 'ACTIVE',
    multiMode: 'ALL',
    assignees: [{ id: 'u-zhao', name: '赵敏', orgId: 'org-admin' }],
    enteredAt: demoNow(),
  }];
  const instance: ArchiveInstance = {
    id: instanceId,
    contractId,
    status: 'PROCESSING',
    startedBy: { id: me.userId, name: me.name, orgId: me.primaryOrgId },
    startedAt: demoNow(),
    files,
    remark: typeof body.remark === 'string' ? body.remark : undefined,
    retryCount: 0,
    nodes,
    tasks: [],
    allowedReturnTargets: [],
  };
  nodes[0].assignees.forEach((u) => contractTask('ARCHIVE', contract, '归档审核', u, instanceId));
  instance.tasks = getDb().tasks.filter((t) => t.instanceId === instanceId);
  getDb().archives.unshift(instance);
  contract.status = 'ARCHIVING';
  contract.stage = 'archive';
  touch(contract);
  markTimeline(contract, 'sign', 'DONE', '签署完成');
  markTimeline(contract, 'archive', 'CURRENT', '归档审核中');
  addAudit('ARCHIVE_START', me.name, `${contract.contractNo} 发起线上归档`);
  persistDb();
  return instance;
}

function archiveTaskAction(me: Me, instanceId: string, taskId: string, action: 'approve' | 'return' | 'transfer' | 'add-sign' | 'cc', raw: unknown): ArchiveInstance {
  const { instance, contract } = archiveForMe(me, instanceId);
  const body = asBody(raw);
  if (instance.status !== 'PROCESSING') fail('ERR-4094', 409);
  const task = getDb().tasks.find((t) => t.id === taskId && t.instanceId === instanceId);
  if (!task || task.status !== 'PENDING') fail('ERR-4091', 409);
  if (task.assignee.id !== me.userId) fail('ERR-4030', 403);
  if (action === 'approve') {
    requirePermission(me, 'archive:handle');
    task.status = 'DONE';
    const node = instance.nodes.find((n) => n.name === task.nodeName);
    if (node) {
      node.status = 'COMPLETED';
      node.finishedAt = demoNow();
    }
    const next = instance.nodes.find((n) => n.status === 'WAITING');
    if (next) {
      next.status = 'ACTIVE';
      next.enteredAt = demoNow();
      next.assignees.forEach((u) => contractTask('ARCHIVE', contract, next.name, u, instance.id));
    } else {
      instance.status = 'COMPLETED';
      instance.finishedAt = demoNow();
      instance.files = instance.files.map((f) => ({ ...f, immutable: true }));
      contract.status = 'ARCHIVED';
      contract.stage = 'performance';
      markTimeline(contract, 'archive', 'DONE', '归档完成');
      markTimeline(contract, 'performance', 'CURRENT', '待发起履约');
    }
    instance.tasks = getDb().tasks.filter((t) => t.instanceId === instance.id);
    touch(contract);
    addAudit('ARCHIVE_APPROVE', me.name, `${contract.contractNo} 归档通过`);
    persistDb();
    return instance;
  }
  if (action === 'return') {
    requirePermission(me, 'archive:return');
    const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
    if (reason.length < 5) fail('ERR-4001', 400, [{ field: 'reason', reason: '退回原因至少填写 5 个字符' }]);
    const targetKey = typeof body.targetNodeKey === 'string' ? body.targetNodeKey : '';
    const target = instance.nodes.find((n) => n.key === targetKey);
    if (!target) fail('ERR-4220', 422, [{ reason: '请选择允许的退回节点' }]);
    task.status = 'DONE';
    target.status = 'ACTIVE';
    target.enteredAt = demoNow();
    target.assignees.forEach((u) => contractTask('ARCHIVE', contract, target.name, u, instance.id));
    instance.tasks = getDb().tasks.filter((t) => t.instanceId === instance.id);
    addAudit('ARCHIVE_RETURN', me.name, `${contract.contractNo} 归档退回`);
    persistDb();
    return instance;
  }
  if (action === 'transfer') {
    requirePermission(me, 'archive:transfer');
    const targetId = typeof body.targetUserId === 'string' ? body.targetUserId : '';
    const targetUser = userById(targetId);
    if (!targetUser) fail('ERR-4222', 422);
    task.status = 'TRANSFERRED';
    contractTask('ARCHIVE', contract, task.nodeName, { id: targetUser.id, name: targetUser.name, orgId: targetUser.orgId }, instance.id);
    instance.tasks = getDb().tasks.filter((t) => t.instanceId === instance.id);
    persistDb();
    return instance;
  }
  if (action === 'add-sign') {
    requirePermission(me, 'archive:add-sign');
    const users = asStringArray(body.userIds).map((id) => userById(id)).filter((u): u is DemoUser => Boolean(u));
    if (users.length === 0) fail('ERR-4222', 422);
    const position = body.position === 'BEFORE' ? 'BEFORE' : 'AFTER';
    const node: ArchiveNode = {
      key: nextId('arc-node'),
      seq: instance.nodes.length + (position === 'BEFORE' ? 0.5 : 1),
      name: position === 'BEFORE' ? '前加签审核' : '后加签审核',
      status: 'ACTIVE',
      multiMode: body.multiMode === 'ANY' ? 'ANY' : 'ALL',
      assignees: users.map((u) => ({ id: u.id, name: u.name, orgId: u.orgId })),
      addSignPosition: position,
      enteredAt: demoNow(),
    };
    instance.nodes.push(node);
    instance.nodes.sort((a, b) => a.seq - b.seq);
    task.status = 'BLOCKED';
    users.forEach((u) => contractTask('ARCHIVE', contract, node.name, { id: u.id, name: u.name, orgId: u.orgId }, instance.id));
    instance.tasks = getDb().tasks.filter((t) => t.instanceId === instance.id);
    persistDb();
    return instance;
  }
  requirePermission(me, 'archive:cc');
  const users = asStringArray(body.userIds);
  users.forEach(() => {
    getDb().messages.unshift({
      id: nextId('msg'),
      title: '归档抄送',
      summary: `${contract.contractNo} 归档审批已抄送给您。`,
      type: 'SYSTEM',
      read: false,
      createdAt: demoNow(),
      jumpUrl: `/contracts/${contract.id}/archive`,
      targetExists: true,
    });
  });
  persistDb();
  return instance;
}

// ---------- 履约 ----------

function performanceFor(contractId: string): PerformanceCase {
  const found = getDb().performances.find((p) => p.contractId === contractId);
  if (!found) fail('ERR-4040', 404, [{ reason: '该合同尚未发起履约' }]);
  return found;
}

function recomputePlan(plan: PerformancePlan): void {
  plan.cumulativeRatio = new Decimal(plan.cumulativeAmount).div(plan.amount || 1).toDecimalPlaces(4, Decimal.ROUND_HALF_UP).toFixed(4);
  if (new Decimal(plan.cumulativeRatio).gte(1)) plan.status = 'COMPLETED';
  else if (new Decimal(plan.cumulativeAmount).gt(0)) plan.status = 'PARTIAL';
  else plan.status = 'PENDING';
}

function startPerformance(me: Me, contractId: string, raw: unknown): PerformanceCase {
  requirePermission(me, 'performance:start');
  const contract = readContractForMe(me, contractId);
  if (contract.status !== 'ARCHIVED') fail('ERR-4094', 409, [{ reason: '仅已归档合同可发起履约' }]);
  if (getDb().performances.some((p) => p.contractId === contractId)) fail('ERR-4092', 409);
  const body = asBody(raw);
  const typeId = typeof body.performanceTypeId === 'string' ? body.performanceTypeId : 'pt-1';
  const type = getDb().performanceTypes.find((t) => t.id === typeId);
  if (!type) fail('ERR-4220', 422);
  if (contract.plans.length === 0) fail('ERR-4220', 422, [{ reason: '请先在合同中添加履约计划' }]);
  const caseId = nextId('pc');
  const plans = contract.plans.map((draft) => {
    const amounts = calcAmounts(draft.amount, draft.taxRate);
    return {
      id: nextId('plan'),
      caseId,
      name: draft.name,
      amount: draft.amount,
      taxRate: draft.taxRate,
      netAmount: amounts.netAmount,
      taxAmount: amounts.taxAmount,
      ratio: draft.ratio,
      cumulativeAmount: '0.00',
      cumulativeRatio: '0.0000',
      status: 'PENDING' as const,
      dueDate: draft.dueDate,
      owner: userById(draft.ownerId) ? { id: draft.ownerId, name: userById(draft.ownerId)!.name, orgId: userById(draft.ownerId)!.orgId } : { id: 'u-wu', name: '吴桐', orgId: 'org-north' },
      allowPartial: draft.allowPartial,
      overdue: draft.dueDate < '2026-12-08',
    };
  });
  const performanceCase: PerformanceCase = {
    id: caseId,
    contractId,
    status: 'ACTIVE',
    performanceTypeId: type.id,
    performanceTypeName: type.name,
    allowPartial: type.allowPartial,
    paymentApprovalEnabled: false,
    reminderIntervalDays: type.reminderIntervalDays,
    startedAt: demoNow(),
    plans,
    records: [],
  };
  getDb().performances.unshift(performanceCase);
  plans.forEach((plan) => contractTask('PERFORMANCE', contract, '履约登记', plan.owner, caseId));
  contract.status = 'PERFORMING';
  contract.stage = 'performance';
  touch(contract);
  markTimeline(contract, 'archive', 'DONE', '归档完成');
  markTimeline(contract, 'performance', 'CURRENT', '履约进行中');
  addAudit('PERFORMANCE_START', me.name, `${contract.contractNo} 发起履约`);
  persistDb();
  return performanceCase;
}

function recordPerformance(me: Me, planId: string, raw: unknown): PerformancePlan {
  requirePermission(me, 'performance:handle');
  const plan = getDb().performances.flatMap((p) => p.plans).find((p) => p.id === planId);
  if (!plan) fail('ERR-4040', 404);
  const performanceCase = getDb().performances.find((p) => p.id === plan.caseId)!;
  const contract = getContract(performanceCase.contractId);
  if (!canReadContract(me, contract)) fail('ERR-4030', 403);
  if (performanceCase.status !== 'ACTIVE') fail('ERR-4094', 409);
  const body = asBody(raw);
  const planAmount = new Decimal(plan.amount);
  const actualAmount = new Decimal(typeof body.actualAmount === 'string' ? body.actualAmount : '0');
  if (actualAmount.lte(0)) fail('ERR-4001', 400, [{ field: 'actualAmount', reason: '实际金额必须大于 0' }]);
  const newCumulative = new Decimal(plan.cumulativeAmount).plus(actualAmount);
  if (newCumulative.gt(planAmount)) fail('ERR-4223', 422, [{ field: 'actualAmount', reason: '累计完成金额不能超过计划金额' }]);
  const newRatio = newCumulative.div(planAmount || 1).toDecimalPlaces(4, Decimal.ROUND_HALF_UP);
  const isFull = newRatio.gte(1);
  const reason = typeof body.reason === 'string' ? body.reason.trim() : '';
  if (!isFull && !plan.allowPartial) {
    fail('ERR-4232', 422, [{ field: 'declaredRatio', reason: '该履约类型未开启部分完成，请按 100% 完成登记' }]);
  }
  if (!isFull && plan.allowPartial && reason.length < 2) {
    fail('ERR-4230', 422, [{ field: 'reason', reason: '部分完成必须填写理由' }]);
  }
  plan.cumulativeAmount = newCumulative.toFixed(2);
  plan.cumulativeRatio = newRatio.toFixed(4);
  recomputePlan(plan);
  const handlerId = typeof body.handlerId === 'string' ? body.handlerId : me.userId;
  const handler = userById(handlerId) ?? userById(me.userId)!;
  const record: PerformanceCase['records'][number] = {
    id: nextId('rec'),
    planId,
    type: 'NORMAL',
    actualAmount: actualAmount.toFixed(2),
    declaredRatio: newRatio.toFixed(4),
    completedDate: typeof body.completedDate === 'string' ? body.completedDate : '2026-12-08',
    handler: { id: handler.id, name: handler.name, orgId: handler.orgId },
    remark: typeof body.remark === 'string' ? body.remark : undefined,
    reason: reason || undefined,
    createdAt: demoNow(),
  };
  performanceCase.records.push(record);
  const allDone = performanceCase.plans.every((p) => p.status === 'COMPLETED');
  if (allDone) {
    getDb().tasks.filter((t) => t.instanceId === performanceCase.id && t.status === 'PENDING').forEach((t) => { t.status = 'DONE'; });
  }
  addAudit('PERFORMANCE_RECORD', me.name, `${contract.contractNo} 登记履约 ${plan.name}`);
  persistDb();
  return plan;
}

function completePlan(me: Me, planId: string, raw: unknown): PerformancePlan {
  requirePermission(me, 'performance:complete');
  const plan = getDb().performances.flatMap((p) => p.plans).find((p) => p.id === planId);
  if (!plan) fail('ERR-4040', 404);
  const performanceCase = getDb().performances.find((p) => p.id === plan.caseId)!;
  const contract = getContract(performanceCase.contractId);
  if (!canReadContract(me, contract)) fail('ERR-4030', 403);
  const remaining = new Decimal(plan.amount).minus(plan.cumulativeAmount);
  if (remaining.gt(0)) {
    const body = asBody(raw);
    performanceCase.records.push({
      id: nextId('rec'),
      planId,
      type: 'MANUAL_COMPLETE',
      actualAmount: remaining.toFixed(2),
      declaredRatio: '1.0000',
      completedDate: '2026-12-08',
      handler: { id: me.userId, name: me.name, orgId: me.primaryOrgId },
      reason: typeof body.reason === 'string' ? body.reason : '手动完成剩余金额',
      createdAt: demoNow(),
    });
    plan.cumulativeAmount = plan.amount;
    plan.cumulativeRatio = '1.0000';
    plan.status = 'COMPLETED';
  }
  addAudit('PERFORMANCE_COMPLETE', me.name, `${contract.contractNo} 单项完成 ${plan.name}`);
  persistDb();
  return plan;
}

function finishPerformance(me: Me, contractId: string, raw: unknown): PerformanceCase {
  requirePermission(me, 'performance:finish');
  const contract = readContractForMe(me, contractId);
  if (contract.createdBy.id !== me.userId) fail('ERR-4030', 403, [{ reason: '仅起草人可结束履约' }]);
  if (contract.status !== 'PERFORMING') fail('ERR-4094', 409);
  const performanceCase = performanceFor(contractId);
  const unfinished = performanceCase.plans.filter((p) => p.status !== 'COMPLETED');
  if (unfinished.length > 0) {
    fail('ERR-4233', 422, unfinished.map((p) => ({ reason: `计划「${p.name}」尚未完成` })));
  }
  const body = asBody(raw);
  const note = typeof body.note === 'string' ? body.note.trim() : '';
  if (note.length < 2) fail('ERR-4001', 400, [{ field: 'note', reason: '请填写结束说明' }]);
  performanceCase.status = 'COMPLETED';
  performanceCase.finishedAt = demoNow();
  performanceCase.finishNote = note;
  contract.status = 'PERFORMANCE_COMPLETED';
  touch(contract);
  markTimeline(contract, 'performance', 'DONE', `履约结束：${note}`);
  closeInstanceTasks(performanceCase.id, 'DONE');
  addAudit('PERFORMANCE_FINISH', me.name, `${contract.contractNo} 结束履约`);
  persistDb();
  return performanceCase;
}

// ---------- 库 ----------

function resourceKind(resource: string): 'template' | 'clause' | 'sample' {
  if (resource === 'templates') return 'template';
  if (resource === 'clauses') return 'clause';
  if (resource === 'samples') return 'sample';
  fail('ERR-4040', 404);
}

function libraryList(resource: string, query: Record<string, string | undefined>): PageResult<LibraryItem> {
  const kind = resourceKind(resource);
  let items = getDb().library.filter((l) => l.kind === kind);
  if (query.categoryId) items = items.filter((l) => l.categoryId === query.categoryId);
  if (query.status) items = items.filter((l) => l.status === query.status);
  items = items.filter((l) => matchesKeyword(query.keyword, [l.name, l.code, l.description]));
  return pageOf(items, query);
}

function createLibraryItem(me: Me, resource: string, raw: unknown): LibraryItem {
  const kind = resourceKind(resource);
  requirePermission(me, kind === 'template' ? 'template:manage' : kind === 'clause' ? 'clause:manage' : 'sample:manage');
  const body = asBody(raw);
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (name.length < 2) fail('ERR-4001', 400, [{ field: 'name', reason: '请输入名称' }]);
  if (getDb().library.some((l) => l.kind === kind && l.name === name)) fail('ERR-4090', 409, [{ field: 'name', reason: '名称已存在' }]);
  const categoryId = typeof body.categoryId === 'string' ? body.categoryId : '';
  const category = getDb().categories.find((c) => c.id === categoryId);
  if (!category) fail('ERR-4001', 400, [{ field: 'categoryId', reason: '请选择分类' }]);
  const item: LibraryItem = {
    id: nextId(kind),
    kind,
    name,
    code: typeof body.code === 'string' && body.code ? body.code : `${kind.toUpperCase()}-${String(getDb().library.length + 1).padStart(3, '0')}`,
    categoryId,
    categoryName: category.name,
    status: body.status === 'DISABLED' ? 'DISABLED' : body.status === 'DRAFT' ? 'DRAFT' : 'ENABLED',
    version: 1,
    updatedAt: demoNow(),
    usageCount: 0,
    tags: asStringArray(body.tags),
    description: typeof body.description === 'string' ? body.description : undefined,
    body: typeof body.body === 'string' ? body.body : undefined,
    mainFile: body.mainFile as FileRef | undefined,
    publisher: typeof body.publisher === 'string' ? body.publisher : undefined,
    publishedAt: typeof body.publishedAt === 'string' ? body.publishedAt : undefined,
    authorizedOrgIds: asStringArray(body.authorizedOrgIds),
    fieldBindings: asStringArray(body.fieldBindings),
  };
  getDb().library.unshift(item);
  persistDb();
  return item;
}

function updateLibraryItem(me: Me, resource: string, id: string, raw: unknown): LibraryItem {
  const kind = resourceKind(resource);
  requirePermission(me, kind === 'template' ? 'template:manage' : kind === 'clause' ? 'clause:manage' : 'sample:manage');
  const item = getDb().library.find((l) => l.id === id && l.kind === kind);
  if (!item) fail('ERR-4040', 404);
  const body = asBody(raw);
  if (typeof body.name === 'string') item.name = body.name.trim();
  if (typeof body.description === 'string') item.description = body.description;
  if (typeof body.body === 'string') item.body = body.body;
  if (typeof body.categoryId === 'string') {
    const category = getDb().categories.find((c) => c.id === body.categoryId);
    if (category) {
      item.categoryId = category.id;
      item.categoryName = category.name;
    }
  }
  if (typeof body.status === 'string' && ['ENABLED', 'DISABLED', 'DRAFT'].includes(body.status)) item.status = body.status as LibraryItem['status'];
  if (Array.isArray(body.tags)) item.tags = asStringArray(body.tags);
  if (body.mainFile) item.mainFile = body.mainFile as FileRef;
  if (typeof body.publisher === 'string') item.publisher = body.publisher;
  if (typeof body.publishedAt === 'string') item.publishedAt = body.publishedAt;
  item.updatedAt = demoNow();
  item.version += 1;
  persistDb();
  return item;
}

// ---------- 管理后台 ----------


function adminManagePermission(resource: string): string {
  const map: Record<string, string> = {
    members: 'member',
    roles: 'role',
    orgs: 'org',
    counterparties: 'counterparty',
    'contract-types': 'type',
    'performance-types': 'type',
    fields: 'form',
    forms: 'form',
    workflows: 'workflow',
  };
  return `admin:${map[resource] ?? resource}:manage`;
}

function requireAdmin(me: Me, permission: string): void {
  if (!hasPermission(me, permission)) fail('ERR-4030', 403);
}

function adminList(resource: string, query: Record<string, string | undefined>): PageResult<unknown> | unknown[] {
  const db = getDb();
  if (resource === 'orgs') return db.adminOrgs;
  if (resource === 'permissions') return buildPermissionTree();
  if (resource === 'performance-types') return db.performanceTypes;
  if (resource === 'contract-types') return db.contractTypes;
  if (resource === 'workflows') {
    let items = db.workflows;
    if (query.bizType) items = items.filter((w) => w.bizType === query.bizType);
    if (query.status) items = items.filter((w) => w.status === query.status);
    items = items.filter((w) => matchesKeyword(query.keyword, [w.name, w.code]));
    return pageOf(items, query);
  }
  const map: Record<string, unknown[]> = {
    members: db.members,
    roles: db.roles,
    counterparties: db.counterparties,
    fields: db.fields,
    forms: db.forms,
    'contract-types': db.contractTypes,
  };
  let items = map[resource];
  if (!items) fail('ERR-4040', 404);
  if (query.status) items = items.filter((item) => (item as { status?: string }).status === query.status);
  items = items.filter((item) => {
    const record = item as { name?: string; username?: string; code?: string; email?: string };
    return matchesKeyword(query.keyword, [record.name, record.username, record.code, record.email]);
  });
  return pageOf(items, query);
}

interface PermissionTreeNode {
  key: string;
  label: string;
  children?: PermissionTreeNode[];
}

function buildPermissionTree(): PermissionTreeNode[] {
  return [
    { key: 'contract', label: '合同', children: ['create', 'read', 'update', 'delete', 'cancel', 'compare'].map((p) => ({ key: `contract:${p}`, label: p })) },
    { key: 'review', label: '评审', children: ['start', 'read', 'opinion', 'finalize', 'complete', 'manage', 'remind', 'comment'].map((p) => ({ key: `review:${p}`, label: p })) },
    { key: 'approval', label: '审批', children: ['start', 'read', 'handle', 'transfer', 'add-sign', 'return', 'withdraw', 'cc', 'remind', 'comment'].map((p) => ({ key: `approval:${p}`, label: p })) },
    { key: 'sign', label: '签署', children: ['start', 'read', 'handle', 'return', 'withdraw', 'remind', 'comment'].map((p) => ({ key: `sign:${p}`, label: p })) },
    { key: 'archive', label: '归档', children: ['start', 'read', 'handle', 'add-sign', 'cc', 'transfer', 'return', 'withdraw', 'remind'].map((p) => ({ key: `archive:${p}`, label: p })) },
    { key: 'performance', label: '履约', children: ['start', 'read', 'handle', 'complete', 'finish', 'remind'].map((p) => ({ key: `performance:${p}`, label: p })) },
    { key: 'template', label: '模板库', children: ['read', 'manage', 'publish'].map((p) => ({ key: `template:${p}`, label: p })) },
    { key: 'clause', label: '条款库', children: ['read', 'manage'].map((p) => ({ key: `clause:${p}`, label: p })) },
    { key: 'sample', label: '范本库', children: ['read', 'manage'].map((p) => ({ key: `sample:${p}`, label: p })) },
  ];
}

function adminCreate(me: Me, resource: string, raw: unknown): unknown {
  requireAdmin(me, adminManagePermission(resource));
  const body = asBody(raw);
  if (resource === 'members') {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length < 2) fail('ERR-4001', 400, [{ field: 'name', reason: '请输入姓名' }]);
    if (typeof body.username === 'string' && getDb().members.some((m) => m.username === body.username)) fail('ERR-4090', 409, [{ field: 'username', reason: '登录名已存在' }]);
    const orgIds = asStringArray(body.orgIds);
    const primaryOrgId = typeof body.primaryOrgId === 'string' ? body.primaryOrgId : (orgIds[0] ?? null);
    if (primaryOrgId && !orgIds.includes(primaryOrgId)) {
      fail('ERR-4220', 422, [{ field: 'primaryOrgId', reason: '主组织必须是组织归属中的一项' }]);
    }
    const member: AdminMember = {
      id: nextId('m'),
      name,
      username: typeof body.username === 'string' ? body.username : `demo${getDb().members.length + 1}`,
      email: typeof body.email === 'string' ? body.email : '',
      phone: typeof body.phone === 'string' ? body.phone : '',
      orgIds,
      primaryOrgId,
      roleNames: asStringArray(body.roleNames),
      status: 'ACTIVE',
      pendingTodoCount: 0,
    };
    getDb().members.unshift(member);
    persistDb();
    return member;
  }
  if (resource === 'orgs') {
    const org: AdminOrg = {
      id: nextId('org'),
      name: typeof body.name === 'string' ? body.name : '新组织',
      code: typeof body.code === 'string' ? body.code : `ORG-${getDb().adminOrgs.length + 1}`,
      parentId: typeof body.parentId === 'string' ? body.parentId : null,
      status: 'ACTIVE',
      memberCount: 0,
      childCount: 0,
    };
    getDb().adminOrgs.push(org);
    persistDb();
    return org;
  }
  if (resource === 'roles') {
    const role: AdminRole = {
      id: nextId('role'),
      name: typeof body.name === 'string' ? body.name : '新角色',
      code: typeof body.code === 'string' ? body.code : `ROLE-${getDb().roles.length + 1}`,
      description: typeof body.description === 'string' ? body.description : '',
      status: 'ACTIVE',
      permissions: asStringArray(body.permissions),
      memberCount: 0,
    };
    getDb().roles.push(role);
    persistDb();
    return role;
  }
  if (resource === 'counterparties') {
    const cp = {
      id: nextId('cp'),
      name: typeof body.name === 'string' ? body.name : '新相对方',
      type: body.type === 'INTERNAL' ? 'INTERNAL' as const : 'EXTERNAL' as const,
      creditCode: typeof body.creditCode === 'string' ? body.creditCode : '',
      contact: typeof body.contact === 'string' ? body.contact : '',
      phone: typeof body.phone === 'string' ? body.phone : '',
      email: typeof body.email === 'string' ? body.email : '',
      riskLevel: body.riskLevel === 'HIGH' ? 'HIGH' as const : body.riskLevel === 'MEDIUM' ? 'MEDIUM' as const : 'LOW' as const,
      riskNote: typeof body.riskNote === 'string' ? body.riskNote : undefined,
    };
    getDb().counterparties.push(cp);
    persistDb();
    return cp;
  }
  if (resource === 'contract-types') {
    const type = {
      id: nextId('type'),
      name: typeof body.name === 'string' ? body.name : '新合同类型',
      code: typeof body.code === 'string' ? body.code : `CTYPE-${getDb().contractTypes.length + 1}`,
      parentId: typeof body.parentId === 'string' ? body.parentId : null,
      enabled: true,
      reviewChecklist: asStringArray(body.reviewChecklist),
    };
    getDb().contractTypes.push(type);
    persistDb();
    return type;
  }
  if (resource === 'performance-types') {
    const type = {
      id: nextId('pt'),
      name: typeof body.name === 'string' ? body.name : '新履约类型',
      code: typeof body.code === 'string' ? body.code : `PT-${getDb().performanceTypes.length + 1}`,
      parentId: null,
      allowedContractTypeIds: asStringArray(body.allowedContractTypeIds),
      defaultType: false,
      allowPartial: Boolean(body.allowPartial),
      paymentApprovalEnabled: false,
      reminderIntervalDays: Number(body.reminderIntervalDays ?? 3),
    };
    getDb().performanceTypes.push(type);
    persistDb();
    return type;
  }
  if (resource === 'fields') {
    const field = {
      id: nextId('field'),
      key: typeof body.code === 'string' ? body.code.toLowerCase() : `field_${getDb().fields.length + 1}`,
      code: typeof body.code === 'string' ? body.code : `FIELD_${getDb().fields.length + 1}`,
      label: typeof body.name === 'string' ? body.name : '新字段',
      type: body.type === 'NUMBER' ? 'NUMBER' as const : 'TEXT' as const,
      required: Boolean(body.required),
      readonly: false,
      status: 'ACTIVE' as const,
      referenced: false,
      precision: 2 as const,
      maxLength: 100,
    };
    getDb().fields.push(field);
    persistDb();
    return field;
  }
  if (resource === 'forms') {
    const form = {
      id: nextId('form'),
      name: typeof body.name === 'string' ? body.name : '新表单',
      category: typeof body.category === 'string' ? body.category : '通用',
      status: body.status === 'PUBLISHED' ? 'PUBLISHED' as const : 'DRAFT' as const,
      version: 1,
      fields: Array.isArray(body.fields) ? body.fields as FormDefinition['fields'] : [],
    };
    getDb().forms.push(form);
    persistDb();
    return form;
  }
  if (resource === 'workflows') {
    const workflow: WorkflowDefinition = {
      id: nextId('wf'),
      name: typeof body.name === 'string' ? body.name : '新流程',
      code: typeof body.code === 'string' ? body.code : `WF-${getDb().workflows.length + 1}`,
      bizType: 'CONTRACT',
      status: 'DRAFT',
      version: 1,
      updatedAt: demoNow(),
      stages: [],
      conditions: [],
    };
    getDb().workflows.push(workflow);
    persistDb();
    return workflow;
  }
  fail('ERR-4040', 404);
}

function adminUpdate(me: Me, resource: string, id: string, raw: unknown): unknown {
  requireAdmin(me, adminManagePermission(resource));
  const body = asBody(raw);
  if (resource === 'members') {
    const item = getDb().members.find((m) => m.id === id);
    if (!item) fail('ERR-4040', 404);
    if (typeof body.name === 'string') item.name = body.name;
    if (typeof body.email === 'string') item.email = body.email;
    if (typeof body.phone === 'string') item.phone = body.phone;
    if (Array.isArray(body.orgIds)) {
      item.orgIds = asStringArray(body.orgIds);
      if (item.primaryOrgId && !item.orgIds.includes(item.primaryOrgId)) item.primaryOrgId = item.orgIds[0] ?? null;
    }
    if (body.primaryOrgId !== undefined) {
      const nextPrimary = typeof body.primaryOrgId === 'string' ? body.primaryOrgId : null;
      if (nextPrimary && !item.orgIds.includes(nextPrimary)) {
        fail('ERR-4220', 422, [{ field: 'primaryOrgId', reason: '主组织必须是组织归属中的一项' }]);
      }
      item.primaryOrgId = nextPrimary;
    }
    if (Array.isArray(body.roleNames)) item.roleNames = asStringArray(body.roleNames);
    if (body.status === 'DISABLED' && item.status === 'ACTIVE' && item.pendingTodoCount > 0) {
      fail('ERR-4220', 422, [{ reason: `该成员有 ${item.pendingTodoCount} 条未完成待办，请通过停用并转交待办处理` }]);
    }
    if (body.status === 'ACTIVE' || body.status === 'DISABLED') item.status = body.status;
    persistDb();
    return item;
  }
  if (resource === 'orgs') {
    const item = getDb().adminOrgs.find((o) => o.id === id);
    if (!item) fail('ERR-4040', 404);
    if (body.parentId === id) fail('ERR-4227', 422, [{ field: 'parentId', reason: '父级不能是自身' }]);
    if (typeof body.parentId === 'string') {
      let cursor: string | null = body.parentId;
      let guard = 0;
      while (cursor && guard < 50) {
        if (cursor === id) fail('ERR-4227', 422, [{ field: 'parentId', reason: '父级不能是自身或子级' }]);
        cursor = getDb().adminOrgs.find((org) => org.id === cursor)?.parentId ?? null;
        guard += 1;
      }
    }
    if (typeof body.name === 'string') item.name = body.name;
    if (typeof body.code === 'string') item.code = body.code;
    if (body.parentId === null || typeof body.parentId === 'string') item.parentId = body.parentId as string | null;
    if (body.status === 'ACTIVE' || body.status === 'DISABLED') item.status = body.status;
    persistDb();
    return item;
  }
  if (resource === 'roles') {
    const item = getDb().roles.find((r) => r.id === id);
    if (!item) fail('ERR-4040', 404);
    if (typeof body.name === 'string') item.name = body.name;
    if (typeof body.description === 'string') item.description = body.description;
    if (Array.isArray(body.permissions)) item.permissions = asStringArray(body.permissions);
    if (body.status === 'ACTIVE' || body.status === 'DISABLED') item.status = body.status;
    persistDb();
    return item;
  }
  if (resource === 'counterparties') {
    const item = getDb().counterparties.find((c) => c.id === id);
    if (!item) fail('ERR-4040', 404);
    if (typeof body.name === 'string') item.name = body.name;
    if (body.type === 'INTERNAL' || body.type === 'EXTERNAL') item.type = body.type;
    if (typeof body.contact === 'string') item.contact = body.contact;
    if (typeof body.phone === 'string') item.phone = body.phone;
    if (typeof body.email === 'string') item.email = body.email;
    if (body.riskLevel === 'LOW' || body.riskLevel === 'MEDIUM' || body.riskLevel === 'HIGH') item.riskLevel = body.riskLevel;
    persistDb();
    return item;
  }
  if (resource === 'contract-types') {
    const item = getDb().contractTypes.find((t) => t.id === id);
    if (!item) fail('ERR-4040', 404);
    if (typeof body.name === 'string') item.name = body.name;
    if (typeof body.parentId === 'string' && body.parentId === id) fail('ERR-4227', 422);
    if (body.enabled !== undefined) item.enabled = Boolean(body.enabled);
    persistDb();
    return item;
  }
  if (resource === 'performance-types') {
    const item = getDb().performanceTypes.find((t) => t.id === id);
    if (!item) fail('ERR-4040', 404);
    if (typeof body.name === 'string') item.name = body.name;
    if (body.allowPartial !== undefined) item.allowPartial = Boolean(body.allowPartial);
    if (body.reminderIntervalDays !== undefined) item.reminderIntervalDays = Number(body.reminderIntervalDays);
    persistDb();
    return item;
  }
  if (resource === 'fields') {
    const item = getDb().fields.find((f) => f.id === id);
    if (!item) fail('ERR-4040', 404);
    if (typeof body.name === 'string') item.label = body.name;
    if (body.required !== undefined) item.required = Boolean(body.required);
    if (body.status === 'ACTIVE' || body.status === 'DISABLED') item.status = body.status;
    persistDb();
    return item;
  }
  if (resource === 'forms') {
    const item = getDb().forms.find((f) => f.id === id);
    if (!item) fail('ERR-4040', 404);
    if (typeof body.name === 'string') item.name = body.name;
    if (typeof body.category === 'string') item.category = body.category;
    if (body.status === 'DRAFT' || body.status === 'PUBLISHED' || body.status === 'DISABLED') item.status = body.status;
    if (Array.isArray(body.fields)) item.fields = body.fields as FormDefinition['fields'];
    if (body.publish === true) item.status = 'PUBLISHED';
    item.version += 1;
    persistDb();
    return item;
  }
  if (resource === 'workflows') {
    const item = getDb().workflows.find((w) => w.id === id);
    if (!item) fail('ERR-4040', 404);
    if (typeof body.name === 'string') item.name = body.name;
    if (Array.isArray(body.stages)) item.stages = body.stages as WorkflowDefinition['stages'];
    if (body.publish === true) item.status = 'PUBLISHED';
    if (body.disable === true) item.status = 'DISABLED';
    item.version += 1;
    item.updatedAt = demoNow();
    persistDb();
    return item;
  }
  fail('ERR-4040', 404);
}

function adminDelete(me: Me, resource: string, id: string): { ok: true } {
  requireAdmin(me, adminManagePermission(resource));
  if (resource === 'orgs') {
    const item = getDb().adminOrgs.find((o) => o.id === id);
    if (!item) fail('ERR-4040', 404);
    if (item.childCount > 0 || item.memberCount > 0) fail('ERR-4226', 422, [{ reason: '组织下存在成员或子组织，无法删除，请改为停用' }]);
    getDb().adminOrgs = getDb().adminOrgs.filter((o) => o.id !== id);
  } else if (resource === 'fields') {
    const item = getDb().fields.find((f) => f.id === id);
    if (!item) fail('ERR-4040', 404);
    if (item.referenced) fail('ERR-4226', 422, [{ reason: '字段已被表单引用，无法删除' }]);
    getDb().fields = getDb().fields.filter((f) => f.id !== id);
  } else if (resource === 'counterparties') {
    getDb().counterparties = getDb().counterparties.filter((c) => c.id !== id);
  } else {
    fail('ERR-4226', 422, [{ reason: '该资源不支持删除或已被引用' }]);
  }
  persistDb();
  return { ok: true };
}

function disableAdminMember(me: Me, id: string, raw: unknown): AdminMember {
  requireAdmin(me, 'admin:member:manage');
  const member = getDb().members.find((m) => m.id === id);
  if (!member) fail('ERR-4040', 404);
  if (member.status === 'DISABLED') return member;
  const body = asBody(raw);
  const markPending = body.markPending === true;
  const transferToUserId = typeof body.transferToUserId === 'string' ? body.transferToUserId : '';
  const pending = member.pendingTodoCount;
  if (pending > 0) {
    if (markPending) {
      member.pendingTransfer = true;
      member.transferToUserId = null;
    } else {
      const target = getDb().members.find((m) => m.id === transferToUserId && m.status === 'ACTIVE');
      if (!target || target.id === member.id) {
        fail('ERR-4220', 422, [{ field: 'transferToUserId', reason: `该成员有 ${pending} 条未完成待办，请选择转交人或标记待转交` }]);
      }
      member.pendingTransfer = false;
      member.transferToUserId = target.id;
      member.pendingTodoCount = 0;
      target.pendingTodoCount += pending;
      getDb().messages.unshift({
        id: nextId('msg'),
        title: '待办转交（演示）',
        summary: `${member.name} 的 ${pending} 条未完成待办已转交给您。`,
        type: 'TODO',
        read: false,
        createdAt: demoNow(),
        jumpUrl: '/tasks',
        targetExists: true,
      });
    }
  }
  member.status = 'DISABLED';
  addAudit('MEMBER_DISABLE', me.name, `${member.name} 停用${pending > 0 ? `（${pending} 条待办${markPending ? '标记待转交' : '已转交'}）` : ''}`);
  persistDb();
  return member;
}

// ---------- 主分发 ----------

function dispatch(ctx: SessionContext | null, method: string, path: string, query: Record<string, string | undefined>, body: unknown): unknown {
  const db = getDb();
  const parts = path.split('/').filter(Boolean);

  if (path === '/auth/login' && method === 'POST') {
    const payload = asBody(body);
    const username = typeof payload.username === 'string' ? payload.username : '';
    const password = typeof payload.password === 'string' ? payload.password : '';
    const user = findUser(username);
    if (!user || password !== DEMO_PASSWORD) fail('ERR-4010', 401, [{ field: 'password', reason: '用户名或密码错误（演示口令 demo1234）' }]);
    const roleKey = user.roleKeys[0];
    const session: DemoSession = { userId: user.id, roleKey, loginAt: demoNow() };
    writeSession(session);
    return { session, me: meFor(user, roleKey) };
  }

  if (!ctx) fail('ERR-4010', 401);
  const { me } = ctx;

  if (path === '/auth/logout' && method === 'POST') {
    clearSession();
    return { ok: true };
  }
  if (path === '/auth/me' && method === 'GET') return me;
  if (path === '/auth/demo-role' && method === 'POST') {
    const payload = asBody(body);
    const roleKey = payload.roleKey;
    if (typeof roleKey !== 'string' || !(roleKey in ROLE_DEFINITIONS)) fail('ERR-4001', 400);
    const target = ROLE_DEFINITIONS[roleKey as DemoRoleKey];
    const targetUser = userById(target.userId);
    if (!targetUser) fail('ERR-4001', 400);
    const session: DemoSession = { userId: targetUser.id, roleKey: roleKey as DemoRoleKey, loginAt: demoNow() };
    writeSession(session);
    return meFor(targetUser, roleKey as DemoRoleKey);
  }

  if (path === '/demo/reset' && method === 'POST') {
    resetDb();
    return { ok: true, seedVersion: SEED_VERSION };
  }
  if (path === '/demo/config' && method === 'POST') {
    const payload = asBody(body);
    return setConfig({
      delayMode: payload.delayMode === 'NONE' || payload.delayMode === 'SLOW' ? payload.delayMode : payload.delayMode === 'NORMAL' ? 'NORMAL' : getConfig().delayMode,
      delayMs: typeof payload.delayMs === 'number' ? payload.delayMs : getConfig().delayMs,
      fault: typeof payload.fault === 'string' ? payload.fault as DemoConfig['fault'] : getConfig().fault,
      offline: typeof payload.offline === 'boolean' ? payload.offline : getConfig().offline,
    });
  }
  if (path === '/demo/state' && method === 'GET') return getConfig();

  if (path === '/workbench/summary' && method === 'GET') return dashboard(me);

  if (path === '/meta/users' && method === 'GET') {
    return db.users.filter((u) => u.status === 'ACTIVE').map((u) => ({ id: u.id, name: u.name, orgId: u.orgId, title: u.title }));
  }
  if (path === '/meta/orgs' && method === 'GET') return db.orgs;
  if (path === '/meta/contract-types' && method === 'GET') return db.contractTypes.filter((t) => t.enabled);
  if (path === '/meta/performance-types' && method === 'GET') return db.performanceTypes;

  if (path === '/contracts' && method === 'GET') return contractList(me, query);
  if (path === '/contracts' && method === 'POST') return createContract(me, body);

  if (parts[0] === 'contracts' && parts.length >= 2) {
    const contractId = parts[1];
    if (parts.length === 2 && method === 'GET') {
      const contract = readContractForMe(me, contractId);
      contract.permissions = me.permissions;
      contract.directApprovalAllowed = contract.status === 'DRAFT' ? directApprovalAllowed(contract) : false;
      return contract;
    }
    if (parts.length === 2 && method === 'PATCH') return updateContract(me, contractId, body);
    if (parts.length === 2 && method === 'DELETE') {
      const contract = readContractForMe(me, contractId);
      requirePermission(me, 'contract:delete');
      const reason = typeof asBody(body).reason === 'string' ? String(asBody(body).reason).trim() : '';
      if (reason.length < 5) fail('ERR-4001', 400, [{ field: 'reason', reason: '删除原因至少填写 5 个字符' }]);
      if (contract.status !== 'DRAFT') fail('ERR-4094', 409, [{ reason: '仅起草中的合同可删除' }]);
      if (contract.createdBy.id !== me.userId) fail('ERR-4030', 403, [{ reason: '仅合同经办人可删除草稿' }]);
      if (hasActiveInstance(contractId)) fail('ERR-4220', 422, [{ reason: '合同存在进行中的流程实例，不能删除' }]);
      contract.deleted = true;
      touch(contract);
      addAudit('CONTRACT_DELETE', me.name, `${contract.contractNo} 软删除：${reason}`);
      persistDb();
      return { ok: true };
    }
    if (parts[2] === 'cancel' && method === 'POST') {
      const contract = readContractForMe(me, contractId);
      requirePermission(me, 'contract:cancel');
      const reason = typeof asBody(body).reason === 'string' ? String(asBody(body).reason).trim() : '';
      if (reason.length < 5) fail('ERR-4001', 400, [{ field: 'reason', reason: '作废原因至少填写 5 个字符' }]);
      if (contract.status !== 'DRAFT') fail('ERR-4094', 409, [{ reason: '仅起草中的合同可作废' }]);
      if (contract.createdBy.id !== me.userId) fail('ERR-4030', 403, [{ reason: '仅合同经办人可作废草稿' }]);
      if (hasActiveInstance(contractId)) fail('ERR-4220', 422, [{ reason: '合同存在进行中的流程实例，不能作废' }]);
      contract.status = 'CANCELLED';
      touch(contract);
      markTimeline(contract, 'draft', 'EXCEPTION', `合同已作废：${reason}`);
      addAudit('CONTRACT_CANCEL', me.name, `${contract.contractNo} 作废：${reason}`);
      persistDb();
      return { ok: true };
    }
    if (parts[2] === 'permissions' && method === 'GET') {
      const contract = readContractForMe(me, contractId);
      return { actions: [], permissions: me.permissions, status: contract.status };
    }
    if (parts[2] === 'versions' && method === 'GET') return db.versions.filter((v) => v.contractId === contractId);
    if (parts[2] === 'versions' && parts.length === 3 && method === 'POST') {
      const contract = readContractForMe(me, contractId);
      requirePermission(me, 'contract:update');
      if (contract.status !== 'REVIEW_COMPLETED' || !contract.reapprovalRequired) fail('ERR-4235', 422);
      contract.currentVersionNo += 1;
      // 与 design CT-39 对齐：编辑期间保持 reapprovalRequired=true，直到重提审批成功启动（CT-04）再清除。
      contract.status = 'DRAFT';
      contract.stage = 'draft';
      contract.changedVersionNo = 0;
      const reeditVersion: ContractVersion = {
        id: nextId('v'),
        contractId,
        versionNo: contract.currentVersionNo,
        origin: 'REEDIT',
        status: 'DRAFT',
        createdAt: demoNow(),
        createdBy: { id: me.userId, name: me.name, orgId: me.primaryOrgId },
        note: '审批重提版本',
      };
      contract.currentVersionId = reeditVersion.id;
      db.versions.push(reeditVersion);
      touch(contract);
      markTimeline(contract, 'approval', 'EXCEPTION', '审批拒绝/撤回后创建重提版本');
      persistDb();
      return contract;
    }
    if (parts[2] === 'timeline' && method === 'GET') {
      const contract = readContractForMe(me, contractId);
      return contract.timeline;
    }
    if (parts[2] === 'compare' && method === 'GET') {
      const target = query.targetVersionNo ? Number(query.targetVersionNo) : undefined;
      return compareContract(me, contractId, Number.isFinite(target) ? target : undefined);
    }
    if (parts[2] === 'workflow-match' && method === 'GET') {
      const contract = readContractForMe(me, contractId);
      return workflowMatch(contract, query.stage === 'APPROVAL' ? 'APPROVAL' : 'REVIEW');
    }
    if (parts[2] === 'form' && method === 'GET') {
      const contract = readContractForMe(me, contractId);
      return { schema: contract.formSchema, data: contract.formData, readonly: contract.status !== 'DRAFT' };
    }
    if (parts[2] === 'form' && method === 'PUT') {
      const payload = asBody(body);
      return updateContract(me, contractId, { formData: payload.data, version: payload.version });
    }
    if (parts[2] === 'files' && parts.length === 3 && method === 'POST') {
      const payload = asBody(body);
      return updateContract(me, contractId, { [payload.role === 'MAIN' ? 'mainFile' : 'attachments']: payload.role === 'MAIN' ? payload.file : [payload.file], version: contractVersion(contractId) });
    }
    if (parts[2] === 'files' && parts.length === 4 && method === 'DELETE') {
      const contract = readContractForMe(me, contractId);
      requirePermission(me, 'contract:update');
      const fileId = parts[3];
      const file = [...(contract.mainFile ? [contract.mainFile] : []), ...contract.attachments].find((f) => f.id === fileId);
      if (!file) fail('ERR-4040', 404);
      file.status = 'DELETED';
      touch(contract);
      persistDb();
      return contract;
    }
    if (parts[2] === 'comments' && method === 'GET') {
      readContractForMe(me, contractId);
      const scope = query.scope === 'EXTERNAL' ? 'EXTERNAL' : query.scope === 'INTERNAL' ? 'INTERNAL' : undefined;
      return db.comments.filter((c) => c.contractId === contractId && (!scope || c.scope === scope));
    }
    if (parts[2] === 'comments' && method === 'POST') {
      readContractForMe(me, contractId);
      const payload = asBody(body);
      const content = typeof payload.content === 'string' ? payload.content.trim() : '';
      if (!content) fail('ERR-4001', 400, [{ field: 'content', reason: '请输入留言内容' }]);
      const comment: CommentItem = { id: nextId('cmt'), contractId, scope: payload.scope === 'EXTERNAL' ? 'EXTERNAL' : 'INTERNAL', content, user: { id: me.userId, name: me.name, orgId: me.primaryOrgId }, createdAt: demoNow() };
      db.comments.unshift(comment);
      persistDb();
      return comment;
    }
    if (parts[2] === 'reviews' && parts.length === 3 && method === 'GET') {
      readContractForMe(me, contractId);
      return db.reviewRounds.filter((r) => r.contractId === contractId);
    }
    if (parts[2] === 'reviews' && parts[3] === 'current' && method === 'GET') {
      readContractForMe(me, contractId);
      return db.reviewRounds.find((r) => r.contractId === contractId && (r.status === 'ACTIVE' || r.status === 'FINALIZED')) ?? null;
    }
    if (parts[2] === 'reviews' && parts.length === 3 && method === 'POST') return startReview(me, contractId, body);
    if (parts[2] === 'approvals' && parts.length === 3 && method === 'GET') {
      readContractForMe(me, contractId);
      return db.approvals.filter((a) => a.contractId === contractId);
    }
    if (parts[2] === 'approvals' && parts[3] === 'current' && method === 'GET') {
      readContractForMe(me, contractId);
      return currentApprovalFor(contractId) ?? null;
    }
    if (parts[2] === 'approvals' && parts.length === 3 && method === 'POST') return startApproval(me, contractId, body);
    if (parts[2] === 'signs' && parts.length === 3 && method === 'GET') {
      readContractForMe(me, contractId);
      return db.signs.filter((s) => s.contractId === contractId);
    }
    if (parts[2] === 'signs' && parts[3] === 'current' && method === 'GET') {
      readContractForMe(me, contractId);
      return currentSignFor(contractId) ?? null;
    }
    if (parts[2] === 'signs' && parts.length === 3 && method === 'POST') return startSign(me, contractId, body);
    if (parts[2] === 'archives' && parts.length === 3 && method === 'GET') {
      readContractForMe(me, contractId);
      return db.archives.filter((a) => a.contractId === contractId);
    }
    if (parts[2] === 'archives' && parts[3] === 'current' && method === 'GET') {
      readContractForMe(me, contractId);
      return currentArchiveFor(contractId) ?? null;
    }
    if (parts[2] === 'archives' && parts.length === 3 && method === 'POST') return startArchive(me, contractId, body);
    if (parts[2] === 'performance' && parts.length === 3 && method === 'GET') return performanceFor(contractId);
    if (parts[2] === 'performance' && parts[3] === 'start' && method === 'POST') return startPerformance(me, contractId, body);
    if (parts[2] === 'performance' && parts[3] === 'finish' && method === 'POST') return finishPerformance(me, contractId, body);
    if (parts[2] === 'performance' && parts[3] === 'plans' && method === 'POST') {
      const performanceCase = performanceFor(contractId);
      const payload = asBody(body);
      const amounts = calcAmounts(String(payload.amount ?? '0'), String(payload.taxRate ?? '0'));
      const plan: PerformancePlan = {
        id: nextId('plan'),
        caseId: performanceCase.id,
        name: String(payload.name ?? '新计划'),
        amount: String(payload.amount ?? '0.00'),
        taxRate: String(payload.taxRate ?? '0'),
        netAmount: amounts.netAmount,
        taxAmount: amounts.taxAmount,
        ratio: String(payload.ratio ?? '0'),
        cumulativeAmount: '0.00',
        cumulativeRatio: '0.0000',
        status: 'PENDING',
        dueDate: String(payload.dueDate ?? '2026-12-31'),
        owner: { id: me.userId, name: me.name, orgId: me.primaryOrgId },
        allowPartial: Boolean(payload.allowPartial),
        overdue: false,
      };
      performanceCase.plans.push(plan);
      persistDb();
      return plan;
    }
  }

  if (parts[0] === 'files' && parts[1] === 'presign-upload' && method === 'POST') {
    const payload = asBody(body);
    const ext = String(payload.ext ?? '').toLowerCase();
    if (!['doc', 'docx', 'pdf'].includes(ext)) fail('ERR-4150', 415);
    if (Number(payload.size ?? 0) > 20 * 1024 * 1024) fail('ERR-4130', 413);
    return { fileId: nextId('upload'), uploadUrl: 'mock://upload' };
  }
  if (parts[0] === 'files' && parts[1] === 'complete-upload' && method === 'POST') {
    const payload = asBody(body);
    const name = typeof payload.name === 'string' ? payload.name : '未命名文件';
    const ext = (name.split('.').pop() ?? 'pdf').toLowerCase();
    if (!['doc', 'docx', 'pdf'].includes(ext)) fail('ERR-4150', 415);
    const file: FileRef = {
      id: String(payload.fileId ?? nextId('f')),
      name,
      ext: ext as FileRef['ext'],
      size: Number(payload.size ?? 0),
      status: 'ACTIVE',
      uploadedBy: { id: me.userId, name: me.name, orgId: me.primaryOrgId },
      uploadedAt: demoNow(),
    };
    db.files.push(file);
    persistDb();
    return file;
  }

  if (parts[0] === 'reviews' && parts[1]) {
    const roundId = parts[1];
    if (parts.length === 2 && method === 'GET') return reviewRoundForMe(me, roundId).round;
    if (parts[2] === 'process' && method === 'GET') return reviewRoundForMe(me, roundId).round;
    if (parts[2] === 'opinions' && method === 'GET') return db.opinions.filter((o) => o.roundId === roundId);
    if (parts[2] === 'opinions' && parts.length === 3 && method === 'POST') return submitOpinion(me, roundId, body);
    if (parts[2] === 'opinions' && parts.length === 4 && method === 'PUT') return submitOpinion(me, roundId, body, parts[3]);
    if (parts[2] === 'finalize' && method === 'POST') return finalizeReview(me, roundId);
    if (parts[2] === 'next-round' && method === 'POST') return nextReviewRound(me, roundId, body);
    if (parts[2] === 'complete' && method === 'POST') return completeReview(me, roundId);
    if (parts[2] === 'remind' && method === 'POST') {
      reviewRoundForMe(me, roundId);
      return { ok: true };
    }
    if (parts[2] === 'comments' && method === 'GET') {
      const { round } = reviewRoundForMe(me, roundId);
      const scope = query.scope === 'EXTERNAL' ? 'EXTERNAL' : query.scope === 'INTERNAL' ? 'INTERNAL' : undefined;
      return db.comments.filter((c) => c.contractId === round.contractId && (!scope || c.scope === scope));
    }
    if (parts[2] === 'comments' && method === 'POST') {
      const { round } = reviewRoundForMe(me, roundId);
      const payload = asBody(body);
      const content = typeof payload.content === 'string' ? payload.content.trim() : '';
      if (!content) fail('ERR-4001', 400, [{ field: 'content', reason: '请输入留言内容' }]);
      const comment: CommentItem = { id: nextId('cmt'), contractId: round.contractId, scope: payload.scope === 'EXTERNAL' ? 'EXTERNAL' : 'INTERNAL', content, user: { id: me.userId, name: me.name, orgId: me.primaryOrgId }, createdAt: demoNow() };
      db.comments.unshift(comment);
      persistDb();
      return comment;
    }
  }

  if (parts[0] === 'approvals' && parts[1]) {
    const instanceId = parts[1];
    if (parts.length === 2 && method === 'GET') return approvalForMe(me, instanceId).instance;
    if (parts[2] === 'withdraw' && method === 'POST') return withdrawApproval(me, instanceId, body);
    if (parts[2] === 'process' && method === 'GET') {
      const { instance } = approvalForMe(me, instanceId);
      return { instance, versions: db.versions.filter((v) => v.contractId === instance.contractId), timeline: getContract(instance.contractId).timeline };
    }
    if (parts[2] === 'comments' && method === 'GET') {
      const { instance } = approvalForMe(me, instanceId);
      return db.comments.filter((c) => c.contractId === instance.contractId);
    }
    if (parts[2] === 'comments' && method === 'POST') {
      const { instance } = approvalForMe(me, instanceId);
      const payload = asBody(body);
      const content = typeof payload.content === 'string' ? payload.content.trim() : '';
      if (!content) fail('ERR-4001', 400);
      const comment: CommentItem = { id: nextId('cmt'), contractId: instance.contractId, scope: 'INTERNAL', content, user: { id: me.userId, name: me.name, orgId: me.primaryOrgId }, createdAt: demoNow() };
      db.comments.unshift(comment);
      persistDb();
      return comment;
    }
    if (parts[2] === 'tasks' && parts[4]) {
      const taskId = parts[3];
      const action = parts[4];
      if (['approve', 'reject', 'return', 'transfer', 'add-sign', 'cc'].includes(action) && method === 'POST') {
        return approvalTaskAction(me, instanceId, taskId, action as 'approve' | 'reject' | 'return' | 'transfer' | 'add-sign' | 'cc', body);
      }
    }
  }

  if (parts[0] === 'signs' && parts[1]) {
    const instanceId = parts[1];
    if (parts.length === 2 && method === 'GET') return signForMe(me, instanceId).instance;
    if (parts[2] === 'process' && method === 'GET') {
      const { instance } = signForMe(me, instanceId);
      return { instance, history: db.signs.filter((s) => s.contractId === instance.contractId) };
    }
    if (parts[2] === 'start' && method === 'POST') {
      const { instance, contract } = signForMe(me, instanceId);
      requirePermission(me, 'sign:handle');
      if (instance.status !== 'PENDING') fail('ERR-4094', 409);
      const task = db.tasks.find((t) => t.instanceId === instance.id && t.status === 'PENDING');
      if (!task || task.assignee.id !== me.userId) fail('ERR-4030', 403, [{ reason: '你不是当前节点处理人' }]);
      instance.status = 'SIGNING';
      contract.status = 'SIGNING';
      touch(contract);
      persistDb();
      return instance;
    }
    if (parts[2] === 'seal-registration' && method === 'POST') {
      const { instance, contract } = signForMe(me, instanceId);
      requirePermission(me, 'sign:handle');
      if (instance.status !== 'SIGNING') fail('ERR-4094', 409);
      const activeNode = instance.nodes.find((n) => n.status === 'ACTIVE');
      if (!activeNode) fail('ERR-4094', 409, [{ reason: '签署实例没有进行中的节点' }]);
      if (activeNode.name !== '用印登记') {
        fail('ERR-4094', 409, [{ reason: '用印登记已提交，请使用“签署确认”完成签署，不能重复提交用印表单' }]);
      }
      const task = db.tasks.find((t) => t.instanceId === instance.id && t.status === 'PENDING' && t.nodeName === activeNode.name);
      if (!task || task.assignee.id !== me.userId) fail('ERR-4030', 403, [{ reason: '你不是当前节点处理人' }]);
      const payload = asBody(body);
      const sealDate = typeof payload.sealDate === 'string' ? payload.sealDate : '';
      if (!sealDate) fail('ERR-4001', 400, [{ field: 'sealDate', reason: '请选择用印日期' }]);
      const copies = Number(payload.copies ?? 0);
      if (!Number.isInteger(copies) || copies < 1 || copies > 99) fail('ERR-4001', 400, [{ field: 'copies', reason: '份数须为 1–99 的整数' }]);
      task.status = 'DONE';
      activeNode.status = 'COMPLETED';
      activeNode.finishedAt = demoNow();
      const next = instance.nodes.find((n) => n.status === 'WAITING');
      if (next) {
        next.status = 'ACTIVE';
        next.enteredAt = demoNow();
        instance.allowedReturnTargets = instance.nodes
          .filter((node) => node.seq < next.seq)
          .map((node) => ({ key: node.key, name: node.name }));
        if (next.assignee) contractTask('SIGN', contract, next.name, next.assignee, instance.id);
      } else {
        instance.status = 'COMPLETED';
        instance.finishedAt = demoNow();
        contract.status = 'SIGN_COMPLETED';
        contract.stage = 'archive';
        markTimeline(contract, 'sign', 'DONE', '签署完成');
        markTimeline(contract, 'archive', 'CURRENT', '待发起归档');
      }
      instance.seal = {
        sealDate,
        sealType: payload.sealType === 'LEGAL_SEAL' ? 'LEGAL_SEAL' : payload.sealType === 'FINANCE_SEAL' ? 'FINANCE_SEAL' : 'CONTRACT_SEAL',
        copies,
        handler: { id: me.userId, name: me.name, orgId: me.primaryOrgId },
        remark: typeof payload.remark === 'string' ? payload.remark : undefined,
        file: payload.file as FileRef | undefined,
      };
      instance.tasks = db.tasks.filter((t) => t.instanceId === instance.id);
      touch(contract);
      addAudit('SIGN_SEAL', me.name, `${contract.contractNo} 用印登记确认（仅记录一次）`);
      persistDb();
      return instance;
    }
    if (parts[2] === 'confirm' && method === 'POST') {
      const { instance, contract } = signForMe(me, instanceId);
      requirePermission(me, 'sign:handle');
      if (instance.status !== 'SIGNING') fail('ERR-4094', 409);
      if (!instance.seal) fail('ERR-4220', 422, [{ reason: '请先完成用印登记，再进行签署确认' }]);
      const activeNode = instance.nodes.find((n) => n.status === 'ACTIVE');
      if (!activeNode || activeNode.name !== '签署确认') fail('ERR-4094', 409, [{ reason: '当前节点不是签署确认' }]);
      const task = db.tasks.find((t) => t.instanceId === instance.id && t.status === 'PENDING' && t.nodeName === activeNode.name);
      if (!task || task.assignee.id !== me.userId) fail('ERR-4030', 403, [{ reason: '你不是当前节点处理人' }]);
      task.status = 'DONE';
      activeNode.status = 'COMPLETED';
      activeNode.finishedAt = demoNow();
      instance.allowedReturnTargets = [];
      instance.status = 'COMPLETED';
      instance.finishedAt = demoNow();
      contract.status = 'SIGN_COMPLETED';
      contract.stage = 'archive';
      markTimeline(contract, 'sign', 'DONE', '签署完成（用印登记 + 签署确认）');
      markTimeline(contract, 'archive', 'CURRENT', '待发起归档');
      instance.tasks = db.tasks.filter((t) => t.instanceId === instance.id);
      touch(contract);
      addAudit('SIGN_CONFIRM', me.name, `${contract.contractNo} 签署确认，签署完成`);
      persistDb();
      return instance;
    }
    if (parts[2] === 'withdraw' && method === 'POST') {
      const { instance, contract } = signForMe(me, instanceId);
      requirePermission(me, 'sign:withdraw');
      if (instance.status !== 'PENDING' && instance.status !== 'SIGNING') fail('ERR-4094', 409);
      const payload = asBody(body);
      const reason = typeof payload.reason === 'string' ? payload.reason.trim() : '';
      if (reason.length < 5) fail('ERR-4001', 400, [{ field: 'reason', reason: '撤回原因至少填写 5 个字符' }]);
      const proxy = typeof payload.onBehalfOfUserId === 'string' ? payload.onBehalfOfUserId : '';
      if (instance.startedBy.id !== me.userId && !proxy && !hasPermission(me, 'sign:withdraw:proxy')) {
        fail('ERR-4030', 403, [{ reason: '仅签署申请人或代撤权限人可撤回' }]);
      }
      if (proxy && !hasPermission(me, 'sign:withdraw:proxy')) fail('ERR-4030', 403);
      instance.status = 'WITHDRAWN';
      instance.withdrawReason = reason;
      instance.withdrawActor = { id: me.userId, name: me.name, orgId: me.primaryOrgId };
      if (proxy) {
        const onBehalf = userById(proxy);
        if (onBehalf) instance.withdrawOnBehalfOf = { id: onBehalf.id, name: onBehalf.name, orgId: onBehalf.orgId };
      }
      instance.finishedAt = demoNow();
      contract.status = 'PENDING_SIGN';
      markTimeline(contract, 'sign', 'EXCEPTION', `签署撤回：${reason}`);
      closeInstanceTasks(instance.id, 'CANCELLED');
      touch(contract);
      persistDb();
      return instance;
    }
    if (parts[2] === 'esign-submit' || parts[2] === 'esign-order') fail('ERR-5090', 403);
    if (parts[2] === 'comments' && method === 'GET') {
      const { instance } = signForMe(me, instanceId);
      return db.comments.filter((c) => c.contractId === instance.contractId);
    }
    if (parts[2] === 'comments' && method === 'POST') {
      const { instance } = signForMe(me, instanceId);
      const payload = asBody(body);
      const content = typeof payload.content === 'string' ? payload.content.trim() : '';
      if (!content) fail('ERR-4001', 400);
      const comment: CommentItem = { id: nextId('cmt'), contractId: instance.contractId, scope: 'INTERNAL', content, user: { id: me.userId, name: me.name, orgId: me.primaryOrgId }, createdAt: demoNow() };
      db.comments.unshift(comment);
      persistDb();
      return comment;
    }
    if (parts[2] === 'tasks' && parts[4] && (parts[4] === 'reject' || parts[4] === 'return') && method === 'POST') {
      return signTaskAction(me, instanceId, parts[3], parts[4], body);
    }
  }

  if (parts[0] === 'archives' && parts[1]) {
    const instanceId = parts[1];
    if (parts.length === 2 && method === 'GET') return archiveForMe(me, instanceId).instance;
    if (parts[2] === 'process' && method === 'GET') {
      const { instance } = archiveForMe(me, instanceId);
      return { instance, timeline: getContract(instance.contractId).timeline };
    }
    if (parts[2] === 'files' && method === 'GET') return archiveForMe(me, instanceId).instance.files;
    if (parts[2] === 'withdraw' && method === 'POST') {
      const { instance, contract } = archiveForMe(me, instanceId);
      requirePermission(me, 'archive:withdraw');
      if (instance.status !== 'PROCESSING') fail('ERR-4094', 409);
      const payload = asBody(body);
      const reason = typeof payload.reason === 'string' ? payload.reason.trim() : '';
      if (reason.length < 5) fail('ERR-4001', 400, [{ field: 'reason', reason: '撤回原因至少填写 5 个字符' }]);
      instance.status = 'WITHDRAWN';
      instance.finishedAt = demoNow();
      contract.status = 'SIGN_COMPLETED';
      markTimeline(contract, 'archive', 'EXCEPTION', `归档撤回：${reason}`);
      closeInstanceTasks(instance.id, 'CANCELLED');
      touch(contract);
      persistDb();
      return instance;
    }
    if (parts[2] === 'retry' && method === 'POST') {
      const { instance, contract } = archiveForMe(me, instanceId);
      requirePermission(me, 'archive:start');
      if (contract.status !== 'SIGN_COMPLETED') fail('ERR-4094', 409);
      const retry = startArchive(me, contract.id, { files: instance.files, remark: '失败重试' });
      retry.retryCount = instance.retryCount + 1;
      persistDb();
      return retry;
    }
    if (parts[2] === 'tasks' && parts[4] && ['approve', 'return', 'transfer', 'add-sign', 'cc'].includes(parts[4]) && method === 'POST') {
      return archiveTaskAction(me, instanceId, parts[3], parts[4] as 'approve' | 'return' | 'transfer' | 'add-sign' | 'cc', body);
    }
  }

  if (parts[0] === 'performance' && parts[1] === 'types' && method === 'GET') return db.performanceTypes;
  if (parts[0] === 'performance' && parts[1] === 'plans') {
    if (parts[2] === 'batch-complete' && method === 'POST') {
      const payload = asBody(body);
      const ids = asStringArray(payload.planIds);
      const success: string[] = [];
      const failed: Array<{ planId: string; code: string; message: string }> = [];
      ids.forEach((planId) => {
        try {
          completePlan(me, planId, { reason: payload.reason });
          success.push(planId);
        } catch (error) {
          if (error instanceof ApiError) failed.push({ planId, code: error.code, message: error.message });
          else failed.push({ planId, code: 'ERR-5000', message: '未知错误' });
        }
      });
      return { success, failed };
    }
    if (parts[2]) {
      const planId = parts[2];
      const plan = db.performances.flatMap((p) => p.plans).find((p) => p.id === planId);
      if (!plan) fail('ERR-4040', 404);
      if (parts[3] === 'records' && method === 'POST') return recordPerformance(me, planId, body);
      if (parts[3] === 'records' && method === 'GET') return db.performances.find((p) => p.id === plan.caseId)?.records.filter((r) => r.planId === planId) ?? [];
      if (parts[3] === 'complete' && method === 'POST') return completePlan(me, planId, body);
      if (parts[3] === 'remind' && method === 'POST') return { ok: true };
      if (parts.length === 3 && method === 'PUT') {
        const payload = asBody(body);
        if (typeof payload.name === 'string') plan.name = payload.name;
        if (typeof payload.amount === 'string') {
          const amounts = calcAmounts(payload.amount, plan.taxRate);
          plan.amount = payload.amount;
          plan.netAmount = amounts.netAmount;
          plan.taxAmount = amounts.taxAmount;
        }
        persistDb();
        return plan;
      }
      if (parts.length === 3 && method === 'DELETE') {
        const performanceCase = db.performances.find((p) => p.id === plan.caseId);
        if (performanceCase && performanceCase.records.some((r) => r.planId === planId)) fail('ERR-4226', 422);
        if (performanceCase) performanceCase.plans = performanceCase.plans.filter((p) => p.id !== planId);
        persistDb();
        return { ok: true };
      }
    }
  }

  if (parts[0] === 'templates' || parts[0] === 'clauses' || parts[0] === 'samples') {
    const resource = parts[0];
    if (parts.length === 1 && method === 'GET') return libraryList(resource, query);
    if (parts.length === 1 && method === 'POST') return createLibraryItem(me, resource, body);
    if (parts[1] === 'import' && method === 'POST') return { total: 3, success: 2, failed: 1 };
    if (parts[1] === 'export' && method === 'GET') return { fileName: `${resource}-export.csv`, downloadUrl: 'mock://export' };
    if (parts[1]) {
      const item = db.library.find((l) => l.id === parts[1]);
      if (!item) fail('ERR-4040', 404);
      if (parts.length === 2 && method === 'GET') return item;
      if (parts.length === 2 && method === 'PUT') return updateLibraryItem(me, resource, parts[1], body);
      if (parts.length === 2 && method === 'DELETE') {
        requirePermission(me, resource === 'templates' ? 'template:manage' : resource === 'clauses' ? 'clause:manage' : 'sample:manage');
        if (item.usageCount > 0) fail('ERR-4226', 422, [{ reason: '该项目已被合同或流程引用，无法删除' }]);
        db.library = db.library.filter((l) => l.id !== item.id);
        persistDb();
        return { ok: true };
      }
      if (parts[2] === 'status' && method === 'POST') {
        const payload = asBody(body);
        if (payload.status === 'ENABLED' || payload.status === 'DISABLED') item.status = payload.status;
        item.updatedAt = demoNow();
        persistDb();
        return item;
      }
      if (parts[2] === 'preview' && method === 'GET') {
        return {
          kind: item.kind,
          title: item.name,
          sections: [
            { title: '基本信息', content: `编码 ${item.code} · 分类 ${item.categoryName} · 版本 v${item.version}` },
            { title: '内容摘要', content: item.body ?? item.description ?? '暂无内容' },
          ],
          file: item.mainFile,
        };
      }
    }
  }

  if (parts[0] === 'template-categories' || parts[0] === 'clause-categories' || parts[0] === 'sample-categories') {
    const kind = parts[0].startsWith('template') ? 'template' : parts[0].startsWith('clause') ? 'clause' : 'sample';
    return db.categories.filter((c) => c.kind === kind);
  }

  if (parts[0] === 'todos') {
    if (parts[1] === 'counts' && method === 'GET') {
      const mine = db.tasks.filter((t) => t.assignee.id === me.userId && t.status === 'PENDING');
      const byType = {
        REVIEW: mine.filter((t) => t.type === 'REVIEW').length,
        APPROVAL: mine.filter((t) => t.type === 'APPROVAL').length,
        SIGN: mine.filter((t) => t.type === 'SIGN').length,
        ARCHIVE: mine.filter((t) => t.type === 'ARCHIVE').length,
        PERFORMANCE: mine.filter((t) => t.type === 'PERFORMANCE').length,
      };
      return { total: mine.length, pending: mine.length, byType };
    }
    if (parts.length === 1 && method === 'GET') {
      let items = db.tasks.filter((t) => t.assignee.id === me.userId);
      if (query.type && query.type !== 'ALL') items = items.filter((t) => t.type === query.type);
      if (query.status && query.status !== 'ALL') items = items.filter((t) => t.status === query.status);
      if (query.contract && query.contract !== 'ALL') items = items.filter((t) => t.contractId === query.contract);
      if (query.arrivedFrom) items = items.filter((t) => t.arrivedAt.slice(0, 10) >= query.arrivedFrom!);
      if (query.arrivedTo) items = items.filter((t) => t.arrivedAt.slice(0, 10) <= query.arrivedTo!);
      items = items.filter((t) => matchesKeyword(query.keyword, [t.contractNo, t.contractName, t.title]));
      return pageOf(items, query);
    }
    if (parts[1]) {
      const task = db.tasks.find((t) => t.id === parts[1] && t.assignee.id === me.userId);
      if (!task) fail('ERR-4040', 404);
      return task;
    }
  }

  if (parts[0] === 'messages') {
    if (parts[1] === 'unread-count' && method === 'GET') return { count: db.messages.filter((m) => !m.read).length };
    if (parts[1] === 'read-all' && method === 'POST') {
      let count = 0;
      db.messages.forEach((m) => { if (!m.read) { m.read = true; count += 1; } });
      persistDb();
      return { count };
    }
    if (parts.length === 1 && method === 'GET') {
      let items = db.messages;
      if (query.status === 'UNREAD') items = items.filter((m) => !m.read);
      if (query.status === 'READ') items = items.filter((m) => m.read);
      if (query.type) items = items.filter((m) => m.type === query.type);
      return pageOf(items, query);
    }
    if (parts[1] && parts[2] === 'read' && method === 'POST') {
      const message = db.messages.find((m) => m.id === parts[1]);
      if (!message) fail('ERR-4040', 404);
      message.read = true;
      persistDb();
      return message;
    }
    if (parts[1] && method === 'GET') {
      const message = db.messages.find((m) => m.id === parts[1]);
      if (!message) fail('ERR-4040', 404);
      return message;
    }
  }

  if (parts[0] === 'admin' && parts[1]) {
    const resource = parts[1];
    const permissionMap: Record<string, string> = {
      members: 'admin:member:read',
      orgs: 'admin:org:read',
      roles: 'admin:role:read',
      counterparties: 'admin:counterparty:read',
      'contract-types': 'admin:type:read',
      'performance-types': 'admin:type:read',
      fields: 'admin:form:read',
      forms: 'admin:form:read',
      workflows: 'admin:workflow:read',
      permissions: 'admin:role:read',
    };
    const readPermission = permissionMap[resource];
    if (!readPermission) fail('ERR-4040', 404);
    requireAdmin(me, readPermission);
    if (resource === 'orgs') {
      if (parts[2] === 'tree' && method === 'GET') return db.adminOrgs;
      if (parts.length === 2 && method === 'POST') return adminCreate(me, 'orgs', body);
      if (parts[2] && parts.length === 3 && method === 'PUT') return adminUpdate(me, 'orgs', parts[2], body);
      if (parts[2] && parts.length === 3 && method === 'DELETE') return adminDelete(me, 'orgs', parts[2]);
    }
    if (resource === 'members' && parts[2] && parts[3] === 'disable' && method === 'POST') {
      return disableAdminMember(me, parts[2], body);
    }
    if (resource === 'workflows' && parts[2] && parts[2] !== '') {
      const workflow = db.workflows.find((w) => w.id === parts[2]);
      if (!workflow) fail('ERR-4040', 404);
      if (parts.length === 3 && method === 'GET') return workflow;
      if (parts[3] === 'copy' && method === 'POST') {
        const copy: WorkflowDefinition = { ...workflow, id: nextId('wf'), name: `${workflow.name}（副本）`, code: `${workflow.code}-COPY`, status: 'DRAFT', version: 1, updatedAt: demoNow() };
        db.workflows.push(copy);
        persistDb();
        return copy;
      }
      if (parts[3] === 'validate' && method === 'POST') {
        const errors: string[] = [];
        if (workflow.stages.length === 0) errors.push('流程至少包含一个阶段');
        workflow.stages.forEach((stage) => {
          if (stage.enabled && stage.nodes.length === 0) errors.push(`阶段「${stage.name}」没有节点`);
          stage.nodes.forEach((node) => {
            if (node.assigneeStrategy === 'FIXED_USER' && node.assigneeIds.length === 0) errors.push(`节点「${node.name}」未配置处理人`);
            if (node.returnMode === 'SELECTABLE' && node.returnTargetKeys.length === 0) errors.push(`节点「${node.name}」选择退回但未配置目标`);
          });
        });
        return { valid: errors.length === 0, errors };
      }
      if (parts[3] === 'publish' && method === 'POST') {
        workflow.status = 'PUBLISHED';
        workflow.version += 1;
        workflow.updatedAt = demoNow();
        persistDb();
        return workflow;
      }
      if (parts[3] === 'disable' && method === 'POST') {
        workflow.status = 'DISABLED';
        workflow.updatedAt = demoNow();
        persistDb();
        return workflow;
      }
      if (parts.length === 3 && method === 'PUT') return adminUpdate(me, 'workflows', parts[2], body);
    }
    if (resource === 'forms' && parts[2] && parts[3] === 'publish' && method === 'POST') {
      return adminUpdate(me, 'forms', parts[2], { publish: true });
    }
    if (resource === 'counterparties' && parts[2] && parts[3] === 'sync' && method === 'POST') {
      const cp = db.counterparties.find((c) => c.id === parts[2]);
      if (!cp) fail('ERR-4040', 404);
      return { filled: { contact: cp.contact, phone: cp.phone, email: cp.email }, source: 'mock 企业信息库' };
    }
    if (resource === 'contract-types' && parts[2] && parts[3] === 'enable' && method === 'POST') {
      const item = db.contractTypes.find((t) => t.id === parts[2]);
      if (!item) fail('ERR-4040', 404);
      item.enabled = Boolean(asBody(body).enabled);
      persistDb();
      return item;
    }
    if (parts.length === 2 && method === 'GET') return adminList(resource, query);
    if (parts.length === 2 && method === 'POST') return adminCreate(me, resource, body);
    if (parts.length === 3 && method === 'PUT') return adminUpdate(me, resource, parts[2], body);
    if (parts.length === 3 && method === 'DELETE') return adminDelete(me, resource, parts[2]);
  }

  fail('ERR-4040', 404);
}

function contractVersion(contractId: string): number {
  return getContract(contractId).lockVersion;
}

export async function handleMockRequest(req: MockRequest): Promise<MockResponse<unknown>> {
  const config = getConfig();
  const infraPath = req.path.startsWith('/auth/') || req.path.startsWith('/demo/');
  if (config.offline && !infraPath) fail('ERR-OFFLINE', 0);
  const delay = delayFor(config);
  if (delay > 0) {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, delay);
      req.signal?.addEventListener('abort', () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      }, { once: true });
    });
  }
  if (config.fault !== 'NONE' && !infraPath) {
    const statusMap: Record<string, number> = { 'ERR-5000': 500, 'ERR-4030': 403, 'ERR-4093': 409, 'ERR-4040': 404, 'ERR-4091': 409 };
    fail(config.fault, statusMap[config.fault] ?? 500);
  }
  const session = readSession();
  let context: SessionContext | null = null;
  if (session) {
    const user = userById(session.userId);
    if (user) context = { session, me: meFor(user, session.roleKey), user };
  }
  const data = dispatch(context, req.method.toUpperCase(), req.path, req.query ?? {}, req.body);
  return ok(data);
}

export type { ContractFilters };
