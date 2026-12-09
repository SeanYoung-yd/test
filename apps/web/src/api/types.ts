// 数据契约：与 design §6 对齐。金额/比例/税率一律使用字符串，页面不做浮点业务运算。
export type Id = string;
export type DateString = string;
export type DateTimeString = string;
export type DecimalString = string;

export type ContractStatus =
  | 'DRAFT'
  | 'REVIEWING'
  | 'REVIEW_COMPLETED'
  | 'APPROVING'
  | 'APPROVAL_COMPLETED'
  | 'PENDING_SIGN'
  | 'SIGNING'
  | 'SIGN_COMPLETED'
  | 'ARCHIVING'
  | 'ARCHIVED'
  | 'PERFORMING'
  | 'PERFORMANCE_COMPLETED'
  | 'SUSPENDED'
  | 'TERMINATED'
  | 'RESCINDED'
  | 'CANCELLED';

export type StageTab = 'all' | 'draft' | 'review' | 'approval' | 'sign' | 'archive' | 'performance';
export type TaskType = 'REVIEW' | 'APPROVAL' | 'SIGN' | 'ARCHIVE' | 'PERFORMANCE';
export type TaskStatus = 'PENDING' | 'DONE' | 'BLOCKED' | 'CANCELLED' | 'TRANSFERRED';
export type DemoRoleKey = 'drafter' | 'reviewer' | 'approver' | 'signer' | 'archivist' | 'performer' | 'admin';
export type DataScope = 'SELF' | 'PARTICIPANT' | 'ORG' | 'NONE';
export type LibraryKind = 'template' | 'clause' | 'sample';

export interface OrgRef {
  id: Id;
  name: string;
}

export interface UserRef {
  id: Id;
  name: string;
  orgId: Id | null;
  title?: string;
}

export interface FileRef {
  id: Id;
  name: string;
  ext: 'doc' | 'docx' | 'pdf';
  size: number;
  status: 'ACTIVE' | 'DELETED';
  uploadedBy: UserRef;
  uploadedAt: DateTimeString;
  immutable?: boolean;
}

export interface Me {
  userId: Id;
  name: string;
  roleKeys: DemoRoleKey[];
  permissions: string[];
  dataScope: DataScope;
  orgs: Array<OrgRef & { isPrimary: boolean }>;
  primaryOrgId: Id | null;
  isAdmin: boolean;
}

export interface DemoSession {
  userId: Id;
  roleKey: DemoRoleKey;
  loginAt: DateTimeString;
}

export interface LoginResponse {
  session: DemoSession;
  me: Me;
  redirect?: string;
}

export interface FieldOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export type FieldType =
  | 'TEXT'
  | 'TEXTAREA'
  | 'NUMBER'
  | 'MONEY'
  | 'PERCENT'
  | 'DATE'
  | 'SELECT'
  | 'MULTI_SELECT'
  | 'FILE'
  | 'USER'
  | 'ORG'
  | 'SWITCH';

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  readonly?: boolean;
  hidden?: boolean;
  placeholder?: string;
  help?: string;
  options?: FieldOption[];
  min?: DecimalString;
  max?: DecimalString;
  scale?: 0 | 1 | 2;
  maxLength?: number;
}

export interface FormSection {
  key: string;
  title: string;
  description?: string;
  fields: FieldDef[];
}

export interface FormSchema {
  id: Id;
  version: number;
  sections: FormSection[];
}

export type FormValue = string | number | boolean | null;
export type FormValues = Record<string, FormValue>;

export interface ContractSummary {
  id: Id;
  contractNo: string;
  name: string;
  typeId: Id;
  typeName: string;
  category: 'NORMAL' | 'CHANGE';
  counterparty: string;
  handler: UserRef;
  status: ContractStatus;
  stage: Exclude<StageTab, 'all'>;
  amount: DecimalString;
  currency: 'CNY';
  updatedAt: DateTimeString;
  createdAt: DateTimeString;
  reapprovalRequired: boolean;
  deleted: boolean;
}

export interface ContractParticipant {
  user: UserRef;
  role: 'DRAFTER' | 'REVIEWER' | 'APPROVER' | 'SIGNER' | 'ARCHIVIST' | 'PERFORMER';
  active: boolean;
}

export interface TimelineNode {
  key: string;
  stage: 'draft' | 'review' | 'approval' | 'sign' | 'archive' | 'performance';
  title: string;
  status: 'DONE' | 'CURRENT' | 'PENDING' | 'EXCEPTION';
  at?: DateTimeString;
  actor?: UserRef;
  detail?: string;
}

export interface ContractDetail extends ContractSummary {
  orgId: Id;
  orgName: string;
  createdBy: UserRef;
  currentVersionId: Id;
  currentVersionNo: number;
  changedVersionNo: number;
  participants: ContractParticipant[];
  mainFile: FileRef | null;
  attachments: FileRef[];
  formSchema: FormSchema;
  formData: FormValues;
  /** 合同正文纯文本（演示用；不解析 Word/PDF 文件）。 */
  body?: string;
  plans: PerformancePlanDraft[];
  permissions: string[];
  timeline: TimelineNode[];
  lockVersion: number;
  /** 配置允许从 DRAFT 直接发起审批（评审阶段未启用或评审免审）。 */
  directApprovalAllowed?: boolean;
  /** 审批拒绝/撤回的来源实例；重提版本创建与提交期间用于追溯。 */
  reapprovalSourceInstanceId?: Id;
}

export interface PerformancePlanDraft {
  id?: Id;
  name: string;
  amount: DecimalString;
  taxRate: DecimalString;
  ratio: DecimalString;
  dueDate: DateString;
  ownerId: Id;
  allowPartial: boolean;
}

export interface ContractVersion {
  id: Id;
  contractId: Id;
  versionNo: number;
  origin: 'DRAFT' | 'REVIEW' | 'REEDIT' | 'CHANGE';
  status: 'DRAFT' | 'SUBMITTED' | 'IMMUTABLE';
  createdAt: DateTimeString;
  createdBy: UserRef;
  note?: string;
}

export type ReviewRoundStatus = 'ACTIVE' | 'FINALIZED' | 'CLOSED' | 'COMPLETED' | 'CANCELLED';
export type ReviewParticipantStatus = 'PENDING' | 'SUBMITTED' | 'REMOVED';
export type ReviewConclusion = 'PASS' | 'CONDITIONAL_PASS' | 'REJECT';

export interface ReviewParticipant {
  user: UserRef;
  status: ReviewParticipantStatus;
  submittedAt?: DateTimeString;
  opinionId?: Id;
}

export interface ReviewOpinion {
  id: Id;
  roundId: Id;
  user: UserRef;
  conclusion: ReviewConclusion;
  content: string;
  status: 'SUBMITTED' | 'UPDATED';
  submittedAt: DateTimeString;
  updatedAt?: DateTimeString;
  history: Array<{
    version: number;
    content: string;
    conclusion: ReviewConclusion;
    at: DateTimeString;
    actor: UserRef;
  }>;
}

export interface ReviewRound {
  id: Id;
  contractId: Id;
  roundNo: number;
  status: ReviewRoundStatus;
  versionId: Id;
  versionNo: number;
  startedAt: DateTimeString;
  finalizedAt?: DateTimeString;
  completedAt?: DateTimeString;
  finalizeMode: 'ALL_SUBMITTED' | 'ANYTIME';
  participants: ReviewParticipant[];
  canFinalize: boolean;
  pendingParticipants: UserRef[];
  tasks: TaskItem[];
  opinions: ReviewOpinion[];
  history: TimelineNode[];
}

export type ApprovalInstanceStatus = 'RUNNING' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN' | 'TERMINATED';
export type ApprovalNodeStatus = 'WAITING' | 'ACTIVE' | 'COMPLETED' | 'SKIPPED' | 'RETURNED' | 'CANCELLED';

export interface ApprovalNode {
  key: string;
  seq: number;
  name: string;
  status: ApprovalNodeStatus;
  multiMode: 'ALL' | 'ANY';
  assignees: UserRef[];
  enteredAt?: DateTimeString;
  finishedAt?: DateTimeString;
  result?: 'APPROVED' | 'REJECTED' | 'RETURNED' | 'SKIPPED';
  returnTargets?: Array<{ key: string; name: string }>;
  comments?: string;
}

export interface ApprovalInstance {
  id: Id;
  contractId: Id;
  bizNo: string;
  status: ApprovalInstanceStatus;
  versionId: Id;
  versionNo: number;
  reapproval: boolean;
  startedBy: UserRef;
  startedAt: DateTimeString;
  finishedAt?: DateTimeString;
  currentNodeKey?: string;
  nodes: ApprovalNode[];
  tasks: TaskItem[];
  canWithdraw: boolean;
  withdrawReason?: string;
  rejectReason?: string;
  workflowId?: Id;
  workflowName?: string;
}

export type SignNodeStatus = 'WAITING' | 'ACTIVE' | 'COMPLETED' | 'RETURNED' | 'CANCELLED';

export interface SignNode {
  key: string;
  seq: number;
  name: string;
  status: SignNodeStatus;
  assignee?: UserRef;
  enteredAt?: DateTimeString;
  finishedAt?: DateTimeString;
}

export interface SealRegistration {
  sealDate: DateString;
  sealType: 'CONTRACT_SEAL' | 'LEGAL_SEAL' | 'FINANCE_SEAL';
  copies: number;
  handler: UserRef;
  remark?: string;
  file?: FileRef;
}

export interface SignInstance {
  id: Id;
  contractId: Id;
  roundNo: number;
  previousInstanceId?: Id;
  status: 'PENDING' | 'SIGNING' | 'COMPLETED' | 'REJECTED' | 'WITHDRAWN';
  signMode: 'OFFLINE' | 'ELECTRONIC';
  startedBy: UserRef;
  startedAt: DateTimeString;
  finishedAt?: DateTimeString;
  rejectReason?: string;
  withdrawReason?: string;
  withdrawActor?: UserRef;
  withdrawOnBehalfOf?: UserRef;
  seal?: SealRegistration;
  nodes: SignNode[];
  tasks: TaskItem[];
  allowedReturnTargets: Array<{ key: string; name: string }>;
}

export interface ArchiveNode {
  key: string;
  seq: number;
  name: string;
  status: 'WAITING' | 'ACTIVE' | 'COMPLETED' | 'RETURNED' | 'CANCELLED';
  multiMode: 'ALL' | 'ANY';
  assignees: UserRef[];
  addSignPosition?: 'BEFORE' | 'AFTER';
  enteredAt?: DateTimeString;
  finishedAt?: DateTimeString;
}

export interface ArchiveInstance {
  id: Id;
  contractId: Id;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'WITHDRAWN' | 'FAILED';
  startedBy: UserRef;
  startedAt: DateTimeString;
  finishedAt?: DateTimeString;
  files: FileRef[];
  remark?: string;
  retryCount: number;
  failureReason?: string;
  nodes: ArchiveNode[];
  tasks: TaskItem[];
  allowedReturnTargets: Array<{ key: string; name: string }>;
}

export type PerformancePlanStatus = 'PENDING' | 'PARTIAL' | 'COMPLETED';

export interface PerformanceRecord {
  id: Id;
  planId: Id;
  type: 'NORMAL' | 'MANUAL_COMPLETE' | 'REVERSE';
  actualAmount: DecimalString;
  declaredRatio: DecimalString;
  completedDate: DateString;
  handler: UserRef;
  remark?: string;
  reason?: string;
  createdAt: DateTimeString;
}

export interface PerformancePlan {
  id: Id;
  caseId: Id;
  name: string;
  amount: DecimalString;
  taxRate: DecimalString;
  netAmount: DecimalString;
  taxAmount: DecimalString;
  ratio: DecimalString;
  cumulativeAmount: DecimalString;
  cumulativeRatio: DecimalString;
  status: PerformancePlanStatus;
  dueDate: DateString;
  owner: UserRef;
  allowPartial: boolean;
  overdue: boolean;
}

export interface PerformanceCase {
  id: Id;
  contractId: Id;
  status: 'ACTIVE' | 'COMPLETED' | 'SUSPENDED' | 'CLOSED';
  performanceTypeId: Id;
  performanceTypeName: string;
  allowPartial: boolean;
  paymentApprovalEnabled: boolean;
  reminderIntervalDays: number;
  startedAt: DateTimeString;
  finishedAt?: DateTimeString;
  finishNote?: string;
  plans: PerformancePlan[];
  records: PerformanceRecord[];
}

export interface TaskItem {
  id: Id;
  type: TaskType;
  title: string;
  contractId: Id;
  contractNo: string;
  contractName: string;
  nodeName: string;
  assignee: UserRef;
  status: TaskStatus;
  arrivedAt: DateTimeString;
  priority: 'HIGH' | 'NORMAL' | 'LOW';
  jumpUrl: string;
  instanceId: Id;
}

export interface TodoCounts {
  total: number;
  pending: number;
  byType: Record<TaskType, number>;
}

export interface MessageItem {
  id: Id;
  title: string;
  summary: string;
  type: 'TODO' | 'RESULT' | 'REMIND' | 'SYSTEM';
  read: boolean;
  createdAt: DateTimeString;
  jumpUrl: string;
  targetExists: boolean;
}

export interface LibraryItem {
  id: Id;
  kind: LibraryKind;
  name: string;
  code: string;
  categoryId: Id;
  categoryName: string;
  status: 'ENABLED' | 'DISABLED' | 'DRAFT';
  version: number;
  updatedAt: DateTimeString;
  usageCount: number;
  tags: string[];
  description?: string;
  body?: string;
  mainFile?: FileRef;
  publisher?: string;
  publishedAt?: DateString;
  authorizedOrgIds?: Id[];
  fieldBindings?: string[];
}

export interface Category {
  id: Id;
  kind: LibraryKind;
  name: string;
  parentId: Id | null;
  count: number;
}

export interface AdminMember {
  id: Id;
  name: string;
  username: string;
  email: string;
  phone: string;
  orgIds: Id[];
  primaryOrgId: Id | null;
  roleNames: string[];
  status: 'ACTIVE' | 'DISABLED';
  pendingTodoCount: number;
  pendingTransfer?: boolean;
  transferToUserId?: Id | null;
}

export interface AdminOrg {
  id: Id;
  name: string;
  code: string;
  parentId: Id | null;
  status: 'ACTIVE' | 'DISABLED';
  memberCount: number;
  childCount: number;
}

export interface AdminRole {
  id: Id;
  name: string;
  code: string;
  description: string;
  status: 'ACTIVE' | 'DISABLED';
  permissions: string[];
  memberCount: number;
}

export interface Counterparty {
  id: Id;
  name: string;
  type: 'INTERNAL' | 'EXTERNAL';
  creditCode: string;
  contact: string;
  phone: string;
  email: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  riskNote?: string;
}

export interface ContractType {
  id: Id;
  name: string;
  code: string;
  parentId: Id | null;
  enabled: boolean;
  reviewChecklist: string[];
}

export interface PerformanceType {
  id: Id;
  name: string;
  code: string;
  parentId: Id | null;
  allowedContractTypeIds: Id[];
  defaultType: boolean;
  allowPartial: boolean;
  paymentApprovalEnabled: boolean;
  reminderIntervalDays: number;
}

export interface FieldDefRecord extends FieldDef {
  id: Id;
  code: string;
  format?: 'NUMBER' | 'PERCENT' | 'PERMILLE';
  precision?: 0 | 1 | 2;
  status: 'ACTIVE' | 'DISABLED';
  referenced: boolean;
}

export interface FormDefinition {
  id: Id;
  name: string;
  category: string;
  status: 'DRAFT' | 'PUBLISHED' | 'DISABLED';
  version: number;
  fields: Array<{ fieldId: Id; required: boolean; readonly: boolean; group: string; order: number }>;
}

export interface WorkflowNode {
  key: string;
  name: string;
  order: number;
  type: 'USER_TASK' | 'END';
  assigneeStrategy: 'FIXED_USER' | 'ROLE' | 'ORG_LEADER' | 'CONTRACT_HANDLER';
  assigneeIds: Id[];
  multiMode: 'ALL' | 'ANY';
  returnMode: 'DISABLED' | 'PREV_ONLY' | 'SELECTABLE' | 'FIXED';
  returnTargetKeys: string[];
  withdrawMode: 'ALLOWED' | 'DISABLED' | 'FIRST_NODE_ONLY';
}

export interface WorkflowStage {
  key: string;
  name: string;
  stageType: 'REVIEW' | 'APPROVAL' | 'SIGN' | 'ARCHIVE' | 'PERFORMANCE';
  enabled: boolean;
  nodes: WorkflowNode[];
}

export interface WorkflowCondition {
  field: string;
  operator: 'EQ' | 'NE' | 'IN' | 'GT' | 'LT';
  value: string;
}

export interface WorkflowDefinition {
  id: Id;
  name: string;
  code: string;
  bizType: 'CONTRACT' | 'REVIEW' | 'APPROVAL' | 'SIGN' | 'ARCHIVE';
  status: 'DRAFT' | 'PUBLISHED' | 'DISABLED';
  version: number;
  updatedAt: DateTimeString;
  stages: WorkflowStage[];
  conditions: WorkflowCondition[];
}

export interface CommentItem {
  id: Id;
  contractId: Id;
  scope: 'INTERNAL' | 'EXTERNAL';
  content: string;
  user: UserRef;
  createdAt: DateTimeString;
}

export interface CompareBlock {
  id: string;
  type: 'UNCHANGED' | 'ADDED' | 'REMOVED' | 'CHANGED';
  title: string;
  baseText?: string;
  targetText?: string;
}

export interface CompareResult {
  contractId: Id;
  baseVersionNo: number;
  targetVersionNo: number;
  available: boolean;
  message?: string;
  blocks: CompareBlock[];
}

export interface WorkflowMatchCandidate {
  id: Id;
  name: string;
  code: string;
  version: number;
  conditions: string[];
}

export interface WorkflowMatchResult {
  stage: 'REVIEW' | 'APPROVAL';
  matched: WorkflowMatchCandidate[];
  allowed: boolean;
  code?: 'ERR-4220' | 'ERR-4223';
  message?: string;
}

export interface DashboardSummary {
  kpis: {
    pending: number;
    myContracts: number;
    reviewing: number;
    pendingSign: number;
    pendingArchive: number;
    performing: number;
  };
  recentContracts: ContractSummary[];
  todos: TaskItem[];
  quickActions: Array<{ key: string; label: string; to: string; enabled: boolean; reason?: string }>;
  adminStats?: {
    members: number;
    orgs: number;
    workflows: number;
    pendingTodos: number;
  };
  chart?: Array<{ stage: string; count: number }>;
  contractAccess: boolean;
}

export interface PageResult<T> {
  items: T[];
  page: number;
  size: number;
  total: number;
  tabCounts?: Record<StageTab, number>;
}

export interface ContractFilters {
  tab?: StageTab;
  status?: string;
  typeId?: string;
  dateFrom?: string;
  dateTo?: string;
  handlerId?: string;
  keyword?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export interface TaskFilters {
  type?: TaskType | 'ALL';
  status?: TaskStatus | 'ALL';
  contract?: string;
  arrivedFrom?: string;
  arrivedTo?: string;
  keyword?: string;
  page?: number;
  size?: number;
}

export interface DemoConfig {
  delayMode: 'NONE' | 'NORMAL' | 'SLOW';
  delayMs: number;
  fault: 'NONE' | 'ERR-5000' | 'ERR-4030' | 'ERR-4093' | 'ERR-4040' | 'ERR-4091';
  offline: boolean;
  seedVersion: string;
  mockMode: boolean;
}
