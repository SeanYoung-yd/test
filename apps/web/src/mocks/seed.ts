import type {
  AdminMember,
  AdminOrg,
  AdminRole,
  ApprovalInstance,
  ArchiveInstance,
  Category,
  CommentItem,
  ContractDetail,
  ContractStatus,
  ContractType,
  ContractVersion,
  Counterparty,
  FieldDefRecord,
  FileRef,
  FormDefinition,
  FormSchema,
  FormValues,
  LibraryItem,
  MessageItem,
  PerformanceCase,
  PerformancePlan,
  PerformancePlanDraft,
  PerformanceType,
  ReviewOpinion,
  ReviewRound,
  SignInstance,
  TaskItem,
  TaskStatus,
  UserRef,
  WorkflowDefinition,
} from '@/api/types';
import type { DemoUser, MockDb } from './db';
import { SEED_VERSION } from '@/domain/constants';
import { calcAmounts } from '@/domain/money';
import { composeContractBody } from '@/domain/contractBody';

const AT = '2026-12-08T09:00:00+08:00';

const orgs = [
  { id: 'org-north', name: '华北事业部' },
  { id: 'org-legal', name: '集团法务' },
  { id: 'org-admin', name: '集团行政' },
  { id: 'org-east', name: '华东事业部' },
  { id: 'org-group', name: '集团总部' },
  { id: 'org-finance', name: '集团财务' },
];

function user(
  id: string,
  name: string,
  title: string,
  orgIds: string[],
  primaryOrgId: string | null,
  roleKeys: DemoUser['roleKeys'],
  username = id,
): DemoUser {
  return {
    id,
    name,
    title,
    orgId: primaryOrgId,
    orgIds,
    primaryOrgId,
    username,
    email: `${username}@example.com`,
    phone: '138-0000-0000',
    roleKeys,
    status: 'ACTIVE',
  };
}

const users: DemoUser[] = [
  user('u-chen', '陈晓', '合同经办人', ['org-north', 'org-legal'], 'org-north', ['drafter'], 'chenxiao'),
  user('u-lin', '林岚', '高级法务', ['org-north'], 'org-north', ['reviewer'], 'linlan'),
  user('u-zhou', '周正', '法务总监', ['org-legal'], 'org-legal', ['approver'], 'zhouzheng'),
  user('u-he', '何静', '用印管理员', ['org-admin'], 'org-admin', ['signer'], 'hejing'),
  user('u-zhao', '赵敏', '档案管理员', ['org-admin'], 'org-admin', ['archivist'], 'zhaomin'),
  user('u-wu', '吴桐', '履约负责人', ['org-north'], 'org-north', ['performer'], 'wutong'),
  user('u-admin', '系统管理员', '管理员', [], null, ['admin'], 'admin'),
  user('u-gu', '顾言', '合同经办人', ['org-east'], 'org-east', ['drafter'], 'guyan'),
  user('u-noor', '苏禾', '合同经办人', [], null, ['drafter'], 'suhe'),
  user('u-fa', '许墨', '法务顾问', ['org-legal'], 'org-legal', ['approver'], 'xumo'),
  user('u-qi', '沈青', '财务经理', ['org-finance'], 'org-finance', ['signer'], 'shenqing'),
];

const userMap = new Map(users.map((u) => [u.id, u]));

function ref(id: string): UserRef {
  const found = userMap.get(id);
  if (!found) throw new Error(`seed user not found: ${id}`);
  return { id: found.id, name: found.name, orgId: found.orgId, title: found.title };
}

const chen = ref('u-chen');
const lin = ref('u-lin');
const zhou = ref('u-zhou');
const he = ref('u-he');
const zhao = ref('u-zhao');
const wu = ref('u-wu');
const adminUser = ref('u-admin');

const formSchema: FormSchema = {
  id: 'form-contract-v1',
  version: 1,
  sections: [
    {
      key: 'basic',
      title: '合同基本信息',
      description: '带 * 的字段为必填项',
      fields: [
        { key: 'contractName', label: '合同名称', type: 'TEXT', required: true, maxLength: 100 },
        { key: 'counterparty', label: '相对方名称', type: 'TEXT', required: true, maxLength: 100 },
        { key: 'amount', label: '合同金额（元）', type: 'MONEY', required: true, help: '含税金额，保留两位小数' },
        { key: 'taxRate', label: '税率', type: 'PERCENT', required: true, help: '例如 0.1300 表示 13%' },
        { key: 'signDate', label: '签订日期', type: 'DATE', required: true },
        { key: 'term', label: '合同期限', type: 'SELECT', required: true, options: [
          { value: 'ONE_YEAR', label: '一年' },
          { value: 'TWO_YEARS', label: '两年' },
          { value: 'THREE_YEARS', label: '三年' },
          { value: 'LONG_TERM', label: '长期' },
        ] },
        { key: 'legalReview', label: '需要法务审查', type: 'SWITCH' },
        { key: 'description', label: '合同说明', type: 'TEXTAREA', maxLength: 500 },
      ],
    },
    {
      key: 'counterparty',
      title: '相对方与联系人',
      fields: [
        { key: 'counterpartyContact', label: '相对方联系人', type: 'TEXT', maxLength: 50 },
        { key: 'counterpartyPhone', label: '联系电话', type: 'TEXT', maxLength: 30 },
        { key: 'paymentTerms', label: '付款方式', type: 'SELECT', options: [
          { value: 'LUMP_SUM', label: '一次性付款' },
          { value: 'INSTALLMENT', label: '分期付款' },
          { value: 'MILESTONE', label: '按里程碑付款' },
        ] },
      ],
    },
  ],
};

function formData(name: string, counterparty: string, amount: string, taxRate = '0.0600'): FormValues {
  return {
    contractName: name,
    counterparty,
    amount,
    taxRate,
    signDate: '2026-12-01',
    term: 'ONE_YEAR',
    legalReview: true,
    description: '本演示合同数据为虚构内容，仅用于前端交互演示。',
    counterpartyContact: '王示例',
    counterpartyPhone: '139-0000-0000',
    paymentTerms: 'INSTALLMENT',
  };
}

const contractNames: Array<{ id: string; no: string; name: string; type: string; counterparty: string; amount: string; status: ContractStatus; reapproval?: boolean; deleted?: boolean }> = [
  { id: 'ct-0001', no: 'CT-2026-0001', name: '华北数据中心设备采购合同', type: '采购合同', counterparty: '北京示例科技有限公司', amount: '60000.00', status: 'DRAFT' },
  { id: 'ct-0002', no: 'CT-2026-0002', name: '华北办公园区物业服务合同', type: '服务合同', counterparty: '天津示例物业服务有限公司', amount: '320000.00', status: 'DRAFT' },
  { id: 'ct-0003', no: 'CT-2026-0003', name: '集团法务咨询服务合同', type: '服务合同', counterparty: '上海示例咨询有限公司', amount: '150000.00', status: 'REVIEWING' },
  { id: 'ct-0004', no: 'CT-2026-0004', name: '年度信息安全审计服务合同', type: '服务合同', counterparty: '深圳示例安全技术有限公司', amount: '88000.00', status: 'REVIEWING' },
  { id: 'ct-0005', no: 'CT-2026-0005', name: '华东仓储物流服务合同', type: '服务合同', counterparty: '杭州示例物流有限公司', amount: '260000.00', status: 'REVIEW_COMPLETED' },
  { id: 'ct-0006', no: 'CT-2026-0006', name: '总部大楼消防改造工程合同', type: '工程合同', counterparty: '北京示例建设工程有限公司', amount: '760000.00', status: 'REVIEW_COMPLETED', reapproval: true },
  { id: 'ct-0007', no: 'CT-2026-0007', name: '集团差旅服务平台采购合同', type: '采购合同', counterparty: '上海示例商旅有限公司', amount: '180000.00', status: 'APPROVING' },
  { id: 'ct-0008', no: 'CT-2026-0008', name: '数据合规评估服务合同', type: '服务合同', counterparty: '北京示例数据科技有限公司', amount: '420000.00', status: 'APPROVING' },
  { id: 'ct-0009', no: 'CT-2026-0009', name: '华北区域广告投放合同', type: '销售合同', counterparty: '北京示例传媒有限公司', amount: '350000.00', status: 'APPROVAL_COMPLETED' },
  { id: 'ct-0010', no: 'CT-2026-0010', name: '集团云资源采购合同', type: '采购合同', counterparty: '深圳示例云计算有限公司', amount: '920000.00', status: 'APPROVAL_COMPLETED' },
  { id: 'ct-0011', no: 'CT-2026-0011', name: '集团办公设备租赁合同', type: '租赁合同', counterparty: '北京示例租赁有限公司', amount: '120000.00', status: 'PENDING_SIGN' },
  { id: 'ct-0012', no: 'CT-2026-0012', name: '年度法律顾问服务合同', type: '服务合同', counterparty: '上海示例律师事务所', amount: '200000.00', status: 'SIGNING' },
  { id: 'ct-0013', no: 'CT-2026-0013', name: '员工补充医疗保险合同', type: '服务合同', counterparty: '北京示例保险经纪有限公司', amount: '480000.00', status: 'SIGN_COMPLETED' },
  { id: 'ct-0014', no: 'CT-2026-0014', name: '集团档案数字化服务合同', type: '服务合同', counterparty: '天津示例档案科技有限公司', amount: '156000.00', status: 'ARCHIVING' },
  { id: 'ct-0015', no: 'CT-2026-0015', name: '华北展厅设计施工合同', type: '工程合同', counterparty: '北京示例展览有限公司', amount: '680000.00', status: 'ARCHIVED' },
  { id: 'ct-0016', no: 'CT-2026-0016', name: '集团年度培训服务合同', type: '服务合同', counterparty: '上海示例教育科技有限公司', amount: '80000.00', status: 'PERFORMING' },
  { id: 'ct-0017', no: 'CT-2026-0017', name: '办公用品框架采购合同', type: '采购合同', counterparty: '北京示例办公用品有限公司', amount: '45000.00', status: 'PERFORMING' },
  { id: 'ct-0018', no: 'CT-2026-0018', name: '华北园区绿化养护合同', type: '服务合同', counterparty: '天津示例园林有限公司', amount: '96000.00', status: 'PERFORMANCE_COMPLETED' },
  { id: 'ct-0019', no: 'CT-2026-0019', name: '海外市场调研服务合同', type: '服务合同', counterparty: '上海示例市场研究有限公司', amount: '210000.00', status: 'SUSPENDED' },
  { id: 'ct-0020', no: 'CT-2026-0020', name: '临时IT运维外包合同', type: '服务合同', counterparty: '北京示例信息技术有限公司', amount: '132000.00', status: 'TERMINATED' },
  { id: 'ct-0021', no: 'CT-2026-0021', name: '区域代理销售合同', type: '销售合同', counterparty: '广州示例贸易有限公司', amount: '530000.00', status: 'RESCINDED' },
  { id: 'ct-0022', no: 'CT-2026-0022', name: '已作废的印刷服务合同', type: '服务合同', counterparty: '北京示例印刷有限公司', amount: '30000.00', status: 'CANCELLED' },
  { id: 'ct-0023', no: 'CT-2026-0023', name: '已删除的临时采购合同', type: '采购合同', counterparty: '天津示例商贸有限公司', amount: '12000.00', status: 'DRAFT', deleted: true },
  { id: 'ct-0024', no: 'CT-2026-0024', name: '华东区域渠道合作协议', type: '销售合同', counterparty: '杭州示例渠道有限公司', amount: '770000.00', status: 'REVIEWING' },
  { id: 'ct-0025', no: 'CT-2026-0025', name: '集团品牌升级设计合同', type: '服务合同', counterparty: '上海示例设计有限公司', amount: '240000.00', status: 'REVIEW_COMPLETED', reapproval: true },
  { id: 'ct-0026', no: 'CT-2026-0026', name: '年度会议场地服务合同', type: '服务合同', counterparty: '北京示例会务有限公司', amount: '180000.00', status: 'PENDING_SIGN' },
  { id: 'ct-0027', no: 'CT-2026-0027', name: '集团官网运维服务合同', type: '服务合同', counterparty: '深圳示例网络有限公司', amount: '260000.00', status: 'SIGN_COMPLETED' },
  { id: 'ct-0028', no: 'CT-2026-0028', name: '华北区域保洁服务合同', type: '服务合同', counterparty: '北京示例清洁服务有限公司', amount: '144000.00', status: 'ARCHIVED' },
  // 流程匹配验证数据：保密协议同时命中通用流程与专用流程（多匹配 ERR-4223）；劳动合同为免评审直接审批。
  { id: 'ct-0029', no: 'CT-2026-0029', name: '数据保密协议（多流程匹配验证）', type: '保密协议', counterparty: '北京示例数据服务有限公司', amount: '50000.00', status: 'REVIEW_COMPLETED' },
  { id: 'ct-0030', no: 'CT-2026-0030', name: '劳动合同（免评审直接审批验证）', type: '劳动合同', counterparty: '陈晓', amount: '40000.00', status: 'DRAFT' },
];


const TYPE_IDS: Record<string, string> = {
  采购合同: 'type-1',
  服务合同: 'type-2',
  销售合同: 'type-3',
  租赁合同: 'type-4',
  工程合同: 'type-5',
  保密协议: 'type-6',
  劳动合同: 'type-7',
  框架协议: 'type-8',
};

function typeIdFor(name: string): string {
  return TYPE_IDS[name] ?? 'type-1';
}

function stageOf(status: ContractStatus): ContractDetail['stage'] {
  switch (status) {
    case 'DRAFT':
      return 'draft';
    case 'REVIEWING':
      return 'review';
    case 'REVIEW_COMPLETED':
    case 'APPROVING':
      return 'approval';
    case 'APPROVAL_COMPLETED':
    case 'PENDING_SIGN':
    case 'SIGNING':
      return 'sign';
    case 'SIGN_COMPLETED':
    case 'ARCHIVING':
      return 'archive';
    case 'ARCHIVED':
    case 'PERFORMING':
    case 'PERFORMANCE_COMPLETED':
      return 'performance';
    default:
      return 'draft';
  }
}

function fileAt(id: string, name: string, ext: 'doc' | 'docx' | 'pdf', size: number, deleted = false, immutable = false): FileRef {
  return {
    id,
    name,
    ext,
    size,
    status: deleted ? 'DELETED' : 'ACTIVE',
    uploadedBy: chen,
    uploadedAt: '2026-12-02T10:20:00+08:00',
    immutable,
  };
}

const files: FileRef[] = [];

function mainFileFor(index: number): FileRef {
  const ext = index % 3 === 0 ? 'pdf' : 'docx';
  const file = fileAt(`f-main-${index}`, `合同正文-${String(index).padStart(4, '0')}.${ext}`, ext, 680000 + index * 1024);
  files.push(file);
  return file;
}

function attachmentFor(index: number, seq: number, deleted = false): FileRef {
  const ext = seq % 2 === 0 ? 'pdf' : 'docx';
  const file = fileAt(`f-att-${index}-${seq}`, `附件${seq}-${seq === 1 ? '技术方案' : '报价单'}.${ext}`, ext, 320000 + index * 128, deleted);
  files.push(file);
  return file;
}

const plansByContract: Record<string, PerformancePlanDraft[]> = {
  'ct-0001': [
    { id: 'p-0001-1', name: '首付款', amount: '10000.00', taxRate: '0.1300', ratio: '0.1667', dueDate: '2026-12-31', ownerId: 'u-wu', allowPartial: true },
    { id: 'p-0001-2', name: '验收款', amount: '50000.00', taxRate: '0.0600', ratio: '0.8333', dueDate: '2027-03-31', ownerId: 'u-wu', allowPartial: true },
  ],
  'ct-0016': [
    { id: 'p-0016-1', name: '第一期培训款', amount: '30000.00', taxRate: '0.0600', ratio: '0.3750', dueDate: '2026-10-31', ownerId: 'u-wu', allowPartial: true },
    { id: 'p-0016-2', name: '第二期培训款', amount: '30000.00', taxRate: '0.0600', ratio: '0.3750', dueDate: '2026-11-30', ownerId: 'u-wu', allowPartial: true },
    { id: 'p-0016-3', name: '尾款', amount: '20000.00', taxRate: '0.0600', ratio: '0.2500', dueDate: '2026-12-31', ownerId: 'u-wu', allowPartial: true },
  ],
  'ct-0017': [
    { id: 'p-0017-1', name: '季度结算款', amount: '22500.00', taxRate: '0.1300', ratio: '0.5000', dueDate: '2026-11-30', ownerId: 'u-wu', allowPartial: false },
    { id: 'p-0017-2', name: '年度结算款', amount: '22500.00', taxRate: '0.1300', ratio: '0.5000', dueDate: '2027-01-31', ownerId: 'u-wu', allowPartial: false },
  ],
  'ct-0018': [
    { id: 'p-0018-1', name: '绿化养护一期', amount: '48000.00', taxRate: '0.0600', ratio: '0.5000', dueDate: '2026-09-30', ownerId: 'u-wu', allowPartial: true },
    { id: 'p-0018-2', name: '绿化养护二期', amount: '48000.00', taxRate: '0.0600', ratio: '0.5000', dueDate: '2026-12-01', ownerId: 'u-wu', allowPartial: true },
  ],
  'ct-0028': [
    { id: 'p-0028-1', name: '保洁服务费', amount: '144000.00', taxRate: '0.0600', ratio: '1.0000', dueDate: '2027-06-30', ownerId: 'u-wu', allowPartial: true },
  ],
};

function buildContracts(): ContractDetail[] {
  return contractNames.map((item, index) => {
    const main = mainFileFor(index + 1);
    const attachments = [attachmentFor(index + 1, 1), attachmentFor(index + 1, 2, index === 22)];
    const data = formData(item.name, item.counterparty, item.amount, index === 0 ? '0.1300' : '0.0600');
    const plans = plansByContract[item.id] ?? [];
    const body = composeContractBody({
      formData: data as unknown as Record<string, unknown>,
      typeName: item.type,
      orgName: '华北事业部',
      mainFileName: main.name,
      plans,
    });
    return {
      id: item.id,
      contractNo: item.no,
      name: item.name,
      typeId: typeIdFor(item.type),
      typeName: item.type,
      category: 'NORMAL',
      counterparty: item.counterparty,
      handler: chen,
      status: item.status,
      stage: stageOf(item.status),
      amount: item.amount,
      currency: 'CNY',
      updatedAt: `2026-12-${String(Math.min(28, index + 1)).padStart(2, '0')}T15:30:00+08:00`,
      createdAt: `2026-11-${String(Math.max(1, 28 - index)).padStart(2, '0')}T09:20:00+08:00`,
      reapprovalRequired: item.reapproval ?? false,
      deleted: item.deleted ?? false,
      orgId: 'org-north',
      orgName: '华北事业部',
      createdBy: chen,
      currentVersionId: `v-${item.id}-${item.id === 'ct-0004' ? 2 : 1}`,
      currentVersionNo: item.id === 'ct-0004' ? 2 : 1,
      changedVersionNo: 0,
      participants: [
        { user: chen, role: 'DRAFTER', active: true },
        { user: lin, role: 'REVIEWER', active: true },
        { user: zhou, role: 'APPROVER', active: true },
        { user: he, role: 'SIGNER', active: true },
        { user: zhao, role: 'ARCHIVIST', active: true },
        { user: wu, role: 'PERFORMER', active: true },
      ],
      mainFile: main,
      attachments,
      formSchema,
      formData: data,
      body,
      plans,
      permissions: [],
      timeline: buildTimeline(item.status, index + 1),
      lockVersion: 1,
    };
  });
}

function timelineNode(
  key: string,
  stage: 'draft' | 'review' | 'approval' | 'sign' | 'archive' | 'performance',
  title: string,
  status: 'DONE' | 'CURRENT' | 'PENDING' | 'EXCEPTION',
  at?: string,
  detail?: string,
): ContractDetail['timeline'][number] {
  return { key, stage, title, status, at, actor: status === 'PENDING' ? undefined : chen, detail };
}

function buildTimeline(status: ContractStatus, day: number): ContractDetail['timeline'] {
  const at = (d: number) => `2026-12-${String(Math.min(28, d)).padStart(2, '0')}T10:00:00+08:00`;
  const nodes = [
    timelineNode('draft', 'draft', '合同起草', 'DONE', at(day), '草稿已创建'),
    timelineNode('review', 'review', '合同评审', 'PENDING'),
    timelineNode('approval', 'approval', '合同审批', 'PENDING'),
    timelineNode('sign', 'sign', '线下签署', 'PENDING'),
    timelineNode('archive', 'archive', '线上归档', 'PENDING'),
    timelineNode('performance', 'performance', '合同履约', 'PENDING'),
  ];
  const order: ContractStatus[] = [
    'DRAFT',
    'REVIEWING',
    'REVIEW_COMPLETED',
    'APPROVING',
    'APPROVAL_COMPLETED',
    'PENDING_SIGN',
    'SIGNING',
    'SIGN_COMPLETED',
    'ARCHIVING',
    'ARCHIVED',
    'PERFORMING',
    'PERFORMANCE_COMPLETED',
  ];
  const rank = order.indexOf(status);
  if (rank < 0) {
    nodes[0] = timelineNode('draft', 'draft', '合同起草', 'DONE', at(day), '草稿已创建');
    nodes[1] = timelineNode('review', 'review', '合同评审', 'EXCEPTION', at(day + 1), status === 'CANCELLED' ? '合同已作废' : '合同已中止或终止');
    return nodes;
  }
  const currentStage: Record<number, number> = {
    0: 0,
    1: 1,
    2: 1,
    3: 2,
    4: 2,
    5: 3,
    6: 3,
    7: 3,
    8: 4,
    9: 4,
    10: 5,
    11: 5,
  };
  const current = currentStage[rank] ?? 0;
  for (let i = 0; i <= 5; i += 1) {
    if (i < current) {
      nodes[i] = { ...nodes[i], status: 'DONE', at: at(day + i), actor: i === 0 ? chen : lin, detail: '已完成' };
    } else if (i === current) {
      const done = rank >= 7 && i === 3 ? true : rank === 2 || rank === 4 || rank === 9 || rank === 11;
      nodes[i] = {
        ...nodes[i],
        status: done ? 'DONE' : 'CURRENT',
        at: at(day + i),
        actor: i === 0 ? chen : i === 1 ? lin : i === 2 ? zhou : i === 3 ? he : i === 4 ? zhao : wu,
        detail: done ? '已完成' : '当前阶段进行中',
      };
    }
  }
  return nodes;
}

function buildVersions(contracts: ContractDetail[]): ContractVersion[] {
  return contracts.flatMap((contract) => {
    const base: ContractVersion = {
      id: `v-${contract.id}-1`,
      contractId: contract.id,
      versionNo: 1,
      origin: 'DRAFT',
      status: contract.status === 'DRAFT' ? 'DRAFT' : 'IMMUTABLE',
      createdAt: contract.createdAt,
      createdBy: chen,
      note: '初始版本',
    };
    if (contract.id === 'ct-0004') {
      return [
        { ...base, status: 'IMMUTABLE' },
        {
          id: `v-${contract.id}-2`,
          contractId: contract.id,
          versionNo: 2,
          origin: 'REVIEW',
          status: 'SUBMITTED',
          createdAt: '2026-12-07T16:20:00+08:00',
          createdBy: chen,
          note: '评审轮次生成的版本',
        },
      ];
    }
    return [base];
  });
}

const reviewRounds: ReviewRound[] = [];
const opinions: ReviewOpinion[] = [];
const reviewTasks: TaskItem[] = [];

function addReviewTask(contract: ContractDetail, roundId: string, assignee: UserRef, status: TaskStatus, nodeName: string, id: string): TaskItem {
  const task: TaskItem = {
    id,
    type: 'REVIEW',
    title: `${contract.name} · ${nodeName}`,
    contractId: contract.id,
    contractNo: contract.contractNo,
    contractName: contract.name,
    nodeName,
    assignee,
    status,
    arrivedAt: '2026-12-08T08:30:00+08:00',
    priority: 'HIGH',
    jumpUrl: `/contracts/${contract.id}/review?task=${id}`,
    instanceId: roundId,
  };
  reviewTasks.push(task);
  return task;
}

function buildReviews(contracts: ContractDetail[]): void {
  const byId = new Map(contracts.map((c) => [c.id, c]));
  const round = (contractId: string, status: ReviewRound['status'], submitted: string[], opts: { roundNo?: number; finalized?: boolean } = {}): ReviewRound => {
    const contract = byId.get(contractId);
    if (!contract) throw new Error('contract missing');
    const roundId = `rr-${contractId}-${opts.roundNo ?? 1}`;
    const participants = [
      { user: chen, status: submitted.includes('u-chen') ? 'SUBMITTED' as const : 'PENDING' as const, submittedAt: submitted.includes('u-chen') ? '2026-12-08T09:10:00+08:00' : undefined },
      { user: lin, status: submitted.includes('u-lin') ? 'SUBMITTED' as const : 'PENDING' as const, submittedAt: submitted.includes('u-lin') ? '2026-12-08T09:40:00+08:00' : undefined },
    ];
    const tasks = participants.map((p, i) => addReviewTask(contract, roundId, p.user, p.status === 'SUBMITTED' ? 'DONE' : 'PENDING', '评审意见提交', `task-review-${contractId}-${opts.roundNo ?? 1}-${i + 1}`));
    const result: ReviewRound = {
      id: roundId,
      contractId,
      roundNo: opts.roundNo ?? 1,
      status,
      versionId: `v-${contractId}-1`,
      versionNo: 1,
      startedAt: '2026-12-05T10:00:00+08:00',
      finalizedAt: opts.finalized ? '2026-12-08T10:00:00+08:00' : undefined,
      completedAt: status === 'COMPLETED' ? '2026-12-08T11:00:00+08:00' : undefined,
      finalizeMode: 'ALL_SUBMITTED',
      participants,
      canFinalize: status === 'ACTIVE' && participants.every((p) => p.status === 'SUBMITTED'),
      pendingParticipants: participants.filter((p) => p.status === 'PENDING').map((p) => p.user),
      tasks,
      opinions: [],
      history: [
        { key: `${roundId}-start`, stage: 'review', title: '发起评审', status: 'DONE', at: '2026-12-05T10:00:00+08:00', actor: chen, detail: '提交合同进入评审' },
        ...(opts.finalized ? [{ key: `${roundId}-final`, stage: 'review' as const, title: '本轮定稿', status: 'DONE' as const, at: '2026-12-08T10:00:00+08:00', actor: lin, detail: '已定稿' }] : []),
      ],
    };
    reviewRounds.push(result);
    return result;
  };

  const r3 = round('ct-0003', 'ACTIVE', ['u-chen']);
  const o3: ReviewOpinion = {
    id: 'op-0003-1',
    roundId: r3.id,
    user: chen,
    conclusion: 'PASS',
    content: '合同商务条款无异议，请法务重点复核数据安全条款。',
    status: 'SUBMITTED',
    submittedAt: '2026-12-08T09:10:00+08:00',
    history: [],
  };
  opinions.push(o3);
  r3.opinions.push(o3);
  r3.tasks[0].status = 'DONE';

  const r4 = round('ct-0004', 'FINALIZED', ['u-chen', 'u-lin'], { finalized: true });
  const o4: ReviewOpinion = {
    id: 'op-0004-1',
    roundId: r4.id,
    user: lin,
    conclusion: 'CONDITIONAL_PASS',
    content: '建议补充审计范围说明后再进入审批。',
    status: 'UPDATED',
    submittedAt: '2026-12-07T15:00:00+08:00',
    updatedAt: '2026-12-08T09:40:00+08:00',
    history: [{ version: 1, content: '建议补充审计范围说明。', conclusion: 'CONDITIONAL_PASS', at: '2026-12-07T15:00:00+08:00', actor: lin }],
  };
  opinions.push(o4);
  r4.opinions.push(o4);

  round('ct-0005', 'COMPLETED', ['u-chen', 'u-lin'], { finalized: true });
  round('ct-0006', 'COMPLETED', ['u-chen', 'u-lin'], { finalized: true });
  round('ct-0007', 'COMPLETED', ['u-chen', 'u-lin'], { finalized: true });
  round('ct-0008', 'COMPLETED', ['u-chen', 'u-lin'], { finalized: true });
  round('ct-0009', 'COMPLETED', ['u-chen', 'u-lin'], { finalized: true });
  round('ct-0010', 'COMPLETED', ['u-chen', 'u-lin'], { finalized: true });
  round('ct-0011', 'COMPLETED', ['u-chen', 'u-lin'], { finalized: true });
  round('ct-0012', 'COMPLETED', ['u-chen', 'u-lin'], { finalized: true });
  round('ct-0013', 'COMPLETED', ['u-chen', 'u-lin'], { finalized: true });
  round('ct-0014', 'COMPLETED', ['u-chen', 'u-lin'], { finalized: true });
  round('ct-0015', 'COMPLETED', ['u-chen', 'u-lin'], { finalized: true });
  round('ct-0024', 'ACTIVE', ['u-chen']);
  const r24 = reviewRounds[reviewRounds.length - 1];
  r24.pendingParticipants = [lin];
  round('ct-0025', 'COMPLETED', ['u-chen', 'u-lin'], { finalized: true });
  round('ct-0016', 'COMPLETED', ['u-chen', 'u-lin'], { finalized: true });
  round('ct-0017', 'COMPLETED', ['u-chen', 'u-lin'], { finalized: true });
  round('ct-0018', 'COMPLETED', ['u-chen', 'u-lin'], { finalized: true });
}

const approvalTasks: TaskItem[] = [];
const approvals: ApprovalInstance[] = [];

function buildApprovals(contracts: ContractDetail[]): void {
  const byId = new Map(contracts.map((c) => [c.id, c]));
  let seq = 1;
  const make = (
    contractId: string,
    status: ApprovalInstance['status'],
    nodeSpecs: Array<{ name: string; assignees: UserRef[]; mode?: 'ALL' | 'ANY'; active?: boolean; done?: boolean }>,
    opts: { bizNo?: string; rejectReason?: string; withdrawReason?: string; reapproval?: boolean } = {},
  ): ApprovalInstance => {
    const contract = byId.get(contractId);
    if (!contract) throw new Error('contract missing');
    const id = `apv-${contractId}`;
    const nodes = nodeSpecs.map((spec, index) => ({
      key: `apv-node-${index + 1}`,
      seq: index + 1,
      name: spec.name,
      status: spec.active ? ('ACTIVE' as const) : spec.done ? ('COMPLETED' as const) : ('WAITING' as const),
      multiMode: spec.mode ?? ('ALL' as const),
      assignees: spec.assignees,
      enteredAt: spec.active || spec.done ? '2026-12-08T08:30:00+08:00' : undefined,
      finishedAt: spec.done ? '2026-12-08T09:00:00+08:00' : undefined,
      result: spec.done ? ('APPROVED' as const) : undefined,
      returnTargets: index > 0 ? [{ key: 'apv-node-1', name: nodeSpecs[0].name }] : [],
    }));
    const activeNode = nodes.find((n) => n.status === 'ACTIVE');
    const tasks = activeNode
      ? activeNode.assignees.map((assignee, i) => {
          const task: TaskItem = {
            id: `task-approval-${contractId}-${i + 1}`,
            type: 'APPROVAL',
            title: `${contract.name} · ${activeNode.name}`,
            contractId,
            contractNo: contract.contractNo,
            contractName: contract.name,
            nodeName: activeNode.name,
            assignee,
            status: status === 'RUNNING' ? 'PENDING' : status === 'REJECTED' ? 'DONE' : 'CANCELLED',
            arrivedAt: '2026-12-08T08:30:00+08:00',
            priority: 'HIGH',
            jumpUrl: `/contracts/${contractId}/approval?task=task-approval-${contractId}-${i + 1}`,
            instanceId: id,
          };
          approvalTasks.push(task);
          return task;
        })
      : [];
    const instance: ApprovalInstance = {
      id,
      contractId,
      bizNo: opts.bizNo ?? `APV-2026-${String(seq++).padStart(4, '0')}`,
      status,
      versionId: `v-${contractId}-1`,
      versionNo: 1,
      reapproval: opts.reapproval ?? false,
      startedBy: chen,
      startedAt: '2026-12-08T08:30:00+08:00',
      finishedAt: status === 'APPROVED' || status === 'REJECTED' || status === 'WITHDRAWN' ? '2026-12-08T09:30:00+08:00' : undefined,
      currentNodeKey: activeNode?.key,
      nodes,
      tasks,
      canWithdraw: status === 'RUNNING',
      withdrawReason: opts.withdrawReason,
      rejectReason: opts.rejectReason,
    };
    approvals.push(instance);
    return instance;
  };

  make('ct-0007', 'RUNNING', [{ name: '法务审批', assignees: [zhou], active: true }]);
  make('ct-0008', 'RUNNING', [{ name: '法务会签', assignees: [zhou, ref('u-fa')], mode: 'ALL', active: true }]);
  make('ct-0009', 'APPROVED', [{ name: '法务审批', assignees: [zhou], done: true }]);
  make('ct-0010', 'APPROVED', [
    { name: '部门审批', assignees: [zhou], done: true },
    { name: '法务审批', assignees: [zhou], done: true },
  ]);
  make('ct-0006', 'REJECTED', [{ name: '法务审批', assignees: [zhou], done: true }], { rejectReason: '合同金额与预算不一致，请修订后重提。' });
  make('ct-0025', 'REJECTED', [{ name: '法务审批', assignees: [zhou], done: true }], { rejectReason: '品牌设计范围需要补充交付清单。', reapproval: true });
  make('ct-0011', 'APPROVED', [
    { name: '法务审批', assignees: [zhou], done: true },
    { name: '财务审批', assignees: [ref('u-qi')], done: true },
  ]);
  make('ct-0012', 'APPROVED', [{ name: '法务审批', assignees: [zhou], done: true }]);
  make('ct-0013', 'APPROVED', [{ name: '法务审批', assignees: [zhou], done: true }]);
  make('ct-0014', 'APPROVED', [{ name: '法务审批', assignees: [zhou], done: true }]);
  make('ct-0015', 'APPROVED', [{ name: '法务审批', assignees: [zhou], done: true }]);
  make('ct-0005', 'WITHDRAWN', [{ name: '法务审批', assignees: [zhou], done: true }], { withdrawReason: '经办人调整审批范围后重新发起。' });
  make('ct-0016', 'APPROVED', [{ name: '法务审批', assignees: [zhou], done: true }]);
  make('ct-0017', 'APPROVED', [{ name: '法务审批', assignees: [zhou], done: true }]);
  make('ct-0018', 'APPROVED', [{ name: '法务审批', assignees: [zhou], done: true }]);
  make('ct-0026', 'APPROVED', [{ name: '法务审批', assignees: [zhou], done: true }]);
  make('ct-0027', 'APPROVED', [{ name: '法务审批', assignees: [zhou], done: true }]);
  make('ct-0028', 'APPROVED', [{ name: '法务审批', assignees: [zhou], done: true }]);
  // 未激活的审批任务不进入待办；清理已完成实例的任务状态
  approvalTasks.forEach((task) => {
    if (task.status === 'PENDING') {
      const instance = approvals.find((a) => a.id === task.instanceId);
      if (instance && instance.status !== 'RUNNING') task.status = 'DONE';
    }
  });
  adminUser.title = '管理员';
}

const signTasks: TaskItem[] = [];
const signs: SignInstance[] = [];

function buildSigns(contracts: ContractDetail[]): void {
  const byId = new Map(contracts.map((c) => [c.id, c]));
  let seq = 1;
  const make = (
    contractId: string,
    status: SignInstance['status'],
    nodeNames: string[],
    opts: { activeIndex?: number; completed?: number; rejectReason?: string; withdrawReason?: string; previous?: string } = {},
  ): SignInstance => {
    const contract = byId.get(contractId);
    if (!contract) throw new Error('contract missing');
    const existing = signs.filter((s) => s.contractId === contractId).length;
    const id = `sign-${contractId}-${existing + 1}`;
    const activeIndex = opts.activeIndex ?? 0;
    const completed = opts.completed ?? 0;
    const nodes = nodeNames.map((name, index) => ({
      key: `sign-node-${index + 1}`,
      seq: index + 1,
      name,
      status: index < completed ? ('COMPLETED' as const) : index === activeIndex && status !== 'COMPLETED' ? ('ACTIVE' as const) : ('WAITING' as const),
      assignee: he,
      enteredAt: index <= activeIndex ? '2026-12-08T09:00:00+08:00' : undefined,
      finishedAt: index < completed ? '2026-12-08T09:30:00+08:00' : undefined,
    }));
    const activeNode = nodes.find((n) => n.status === 'ACTIVE');
    const task: TaskItem | null = activeNode
      ? (() => {
          const t: TaskItem = {
            id: `task-sign-${contractId}-${seq}`,
            type: 'SIGN',
            title: `${contract.name} · ${activeNode.name}`,
            contractId,
            contractNo: contract.contractNo,
            contractName: contract.name,
            nodeName: activeNode.name,
            assignee: he,
            status: status === 'PENDING' || status === 'SIGNING' ? 'PENDING' : 'DONE',
            arrivedAt: '2026-12-08T09:00:00+08:00',
            priority: 'HIGH',
            jumpUrl: `/contracts/${contractId}/sign?task=task-sign-${contractId}-${seq}`,
            instanceId: id,
          };
          signTasks.push(t);
          return t;
        })()
      : null;
    const instance: SignInstance = {
      id,
      contractId,
      roundNo: opts.previous ? 2 : 1,
      previousInstanceId: opts.previous,
      status,
      signMode: 'OFFLINE',
      startedBy: chen,
      startedAt: '2026-12-08T09:00:00+08:00',
      finishedAt: status === 'COMPLETED' ? '2026-12-08T10:00:00+08:00' : undefined,
      rejectReason: opts.rejectReason,
      withdrawReason: opts.withdrawReason,
      // 已进入“签署确认”的实例必须带用印登记，否则 confirm 会因缺少 seal 被阻断。
      seal: completed >= 1 && status !== 'REJECTED' && status !== 'WITHDRAWN' ? {
        sealDate: '2026-12-08',
        sealType: 'CONTRACT_SEAL',
        copies: 2,
        handler: he,
        remark: '双方各执一份',
      } : undefined,
      nodes,
      tasks: task ? [task] : [],
      allowedReturnTargets: activeIndex > 0 ? nodes.slice(0, activeIndex).map((n) => ({ key: n.key, name: n.name })) : [],
    };
    signs.push(instance);
    seq += 1;
    return instance;
  };

  make('ct-0011', 'WITHDRAWN', ['签署确认'], { activeIndex: 1, withdrawReason: '签署负责人临时变更，撤回后重新发起。' });
  // 重新发起实例从“用印登记”开始，避免 PENDING 直接落在“签署确认”而无 seal 可确认。
  make('ct-0011', 'PENDING', ['用印登记', '签署确认'], { activeIndex: 0, previous: 'sign-ct-0011-1' });
  make('ct-0012', 'SIGNING', ['用印登记', '签署确认'], { activeIndex: 1, completed: 1 });
  make('ct-0013', 'COMPLETED', ['用印登记', '签署确认'], { activeIndex: 2, completed: 2 });
  make('ct-0026', 'REJECTED', ['签署确认'], { activeIndex: 1, rejectReason: '用印材料不齐，请补充授权委托书。' });
  make('ct-0026', 'PENDING', ['用印登记', '签署确认'], { activeIndex: 0, previous: 'sign-ct-0026-1' });
  make('ct-0014', 'COMPLETED', ['用印登记', '签署确认'], { completed: 2 });
  make('ct-0015', 'COMPLETED', ['用印登记', '签署确认'], { completed: 2 });
  make('ct-0016', 'COMPLETED', ['用印登记', '签署确认'], { completed: 2 });
  make('ct-0017', 'COMPLETED', ['用印登记', '签署确认'], { completed: 2 });
  make('ct-0018', 'COMPLETED', ['用印登记', '签署确认'], { completed: 2 });
  make('ct-0027', 'COMPLETED', ['用印登记', '签署确认'], { completed: 2 });
  make('ct-0028', 'COMPLETED', ['用印登记', '签署确认'], { completed: 2 });
  signs.forEach((sign) => {
    sign.tasks.forEach((task) => {
      if (sign.status !== 'PENDING' && sign.status !== 'SIGNING') task.status = 'DONE';
    });
  });
}

const archiveTasks: TaskItem[] = [];
const archives: ArchiveInstance[] = [];

function archiveFile(id: string, name: string, ext: 'doc' | 'docx' | 'pdf', immutable = false): FileRef {
  const file = fileAt(id, name, ext, 1240000, false, immutable);
  file.uploadedBy = zhao;
  files.push(file);
  return file;
}

function buildArchives(contracts: ContractDetail[]): void {
  const byId = new Map(contracts.map((c) => [c.id, c]));
  let seq = 1;
  const make = (
    contractId: string,
    status: ArchiveInstance['status'],
    opts: { active?: boolean; completed?: boolean; failureReason?: string; withdrawReason?: string } = {},
  ): ArchiveInstance => {
    const contract = byId.get(contractId);
    if (!contract) throw new Error('contract missing');
    const id = `arc-${contractId}`;
    const nodes = [
      {
        key: 'arc-node-1',
        seq: 1,
        name: '归档审核',
        status: opts.completed ? ('COMPLETED' as const) : status === 'PROCESSING' ? ('ACTIVE' as const) : ('WAITING' as const),
        multiMode: 'ALL' as const,
        assignees: [zhao],
        enteredAt: '2026-12-08T09:20:00+08:00',
        finishedAt: opts.completed ? '2026-12-08T10:00:00+08:00' : undefined,
      },
    ];
    const task: TaskItem | null = status === 'PROCESSING'
      ? (() => {
          const t: TaskItem = {
            id: `task-archive-${contractId}-${seq}`,
            type: 'ARCHIVE',
            title: `${contract.name} · 归档审核`,
            contractId,
            contractNo: contract.contractNo,
            contractName: contract.name,
            nodeName: '归档审核',
            assignee: zhao,
            status: 'PENDING',
            arrivedAt: '2026-12-08T09:20:00+08:00',
            priority: 'NORMAL',
            jumpUrl: `/contracts/${contractId}/archive?task=task-archive-${contractId}-${seq}`,
            instanceId: id,
          };
          archiveTasks.push(t);
          return t;
        })()
      : null;
    const instance: ArchiveInstance = {
      id,
      contractId,
      status,
      startedBy: chen,
      startedAt: '2026-12-08T09:20:00+08:00',
      finishedAt: status === 'COMPLETED' ? '2026-12-08T10:00:00+08:00' : undefined,
      files: [archiveFile(`f-arc-${contractId}-1`, `归档件-${contract.contractNo}.pdf`, 'pdf', status === 'COMPLETED'), archiveFile(`f-arc-${contractId}-2`, `签署页-${contract.contractNo}.docx`, 'docx', status === 'COMPLETED')],
      remark: status === 'FAILED' ? '归档文件校验失败，请重新上传。' : '按档案管理规范归档。',
      retryCount: status === 'FAILED' ? 1 : 0,
      failureReason: opts.failureReason,
      nodes,
      tasks: task ? [task] : [],
      allowedReturnTargets: [],
    };
    archives.push(instance);
    seq += 1;
    return instance;
  };

  make('ct-0014', 'PROCESSING', { active: true });
  make('ct-0015', 'COMPLETED', { completed: true });
  make('ct-0027', 'FAILED', { failureReason: '文件哈希校验不一致，请重新上传归档文件。' });
  make('ct-0013', 'WITHDRAWN', { withdrawReason: '归档范围调整，撤回后重新提交。' });
  make('ct-0016', 'COMPLETED', { completed: true });
  make('ct-0017', 'COMPLETED', { completed: true });
  make('ct-0018', 'COMPLETED', { completed: true });
  make('ct-0028', 'COMPLETED', { completed: true });
}

const performances: PerformanceCase[] = [];

function planFromDraft(draft: PerformancePlanDraft, caseId: string, overrides: Partial<PerformancePlan> = {}): PerformancePlan {
  const computed = calcAmounts(draft.amount, draft.taxRate);
  const netAmount = overrides.netAmount ?? computed.netAmount;
  const taxAmount = overrides.taxAmount ?? computed.taxAmount;
  return {
    id: draft.id ?? `plan-${Math.random().toString(36).slice(2, 8)}`,
    caseId,
    name: draft.name,
    amount: draft.amount,
    taxRate: draft.taxRate,
    netAmount,
    taxAmount,
    ratio: draft.ratio,
    cumulativeAmount: '0.00',
    cumulativeRatio: '0.0000',
    status: 'PENDING',
    dueDate: draft.dueDate,
    owner: ref(draft.ownerId),
    allowPartial: draft.allowPartial,
    overdue: false,
    ...overrides,
  };
}

function buildPerformances(contracts: ContractDetail[]): void {
  const byId = new Map(contracts.map((c) => [c.id, c]));
  const make = (
    contractId: string,
    status: PerformanceCase['status'],
    overrides: Record<string, Partial<PerformancePlan>> = {},
    finishNote?: string,
  ): PerformanceCase => {
    const contract = byId.get(contractId);
    if (!contract) throw new Error('contract missing');
    const caseId = `pc-${contractId}`;
    const plans = (plansByContract[contractId] ?? []).map((draft) => planFromDraft(draft, caseId, overrides[draft.id ?? ''] ?? {}));
    const records = plans.flatMap((plan) => {
      if (Number(plan.cumulativeAmount) <= 0) return [];
      return [{
        id: `rec-${plan.id}`,
        planId: plan.id,
        type: 'NORMAL' as const,
        actualAmount: plan.cumulativeAmount,
        declaredRatio: plan.cumulativeRatio,
        completedDate: '2026-12-05',
        handler: wu,
        remark: '按合同约定完成阶段验收。',
        reason: plan.status === 'PARTIAL' ? '客户验收周期延长，本期仅完成部分工作量。' : undefined,
        createdAt: '2026-12-05T16:00:00+08:00',
      }];
    });
    const performanceCase: PerformanceCase = {
      id: caseId,
      contractId,
      status,
      performanceTypeId: 'pt-1',
      performanceTypeName: '分期履约',
      allowPartial: true,
      paymentApprovalEnabled: false,
      reminderIntervalDays: 3,
      startedAt: '2026-11-01T09:00:00+08:00',
      finishedAt: status === 'COMPLETED' ? '2026-12-06T17:00:00+08:00' : undefined,
      finishNote,
      plans,
      records,
    };
    performances.push(performanceCase);
    return performanceCase;
  };

  make('ct-0016', 'ACTIVE', {
    'p-0016-1': { cumulativeAmount: '12000.00', cumulativeRatio: '0.4000', status: 'PARTIAL' },
    'p-0016-2': { cumulativeAmount: '0.00', cumulativeRatio: '0.0000', status: 'PENDING', overdue: true },
    'p-0016-3': { cumulativeAmount: '0.00', cumulativeRatio: '0.0000', status: 'PENDING' },
  });
  make('ct-0017', 'ACTIVE', {
    'p-0017-1': { cumulativeAmount: '22500.00', cumulativeRatio: '1.0000', status: 'COMPLETED' },
    'p-0017-2': { cumulativeAmount: '22500.00', cumulativeRatio: '1.0000', status: 'COMPLETED' },
  });
  make('ct-0018', 'COMPLETED', {
    'p-0018-1': { cumulativeAmount: '48000.00', cumulativeRatio: '1.0000', status: 'COMPLETED' },
    'p-0018-2': { cumulativeAmount: '48000.00', cumulativeRatio: '1.0000', status: 'COMPLETED' },
  }, '全部履约计划已完成，双方确认无遗留事项。');
  make('ct-0028', 'ACTIVE');
}

function buildMessages(): MessageItem[] {
  const raw: Array<[string, string, MessageItem['type'], string, boolean]> = [
    ['评审任务待处理', 'CT-2026-0003 集团法务咨询服务合同已进入评审，请提交意见。', 'TODO', '/contracts/ct-0003/review?task=task-review-ct-0003-1-2', false],
    ['审批任务待处理', 'CT-2026-0007 集团差旅服务平台采购合同待法务审批。', 'TODO', '/contracts/ct-0007/approval?task=task-approval-ct-0007-1', false],
    ['用印任务待办理', 'CT-2026-0011 集团办公设备租赁合同已发起线下签署。', 'TODO', '/contracts/ct-0011/sign?task=task-sign-ct-0011-1', false],
    ['归档任务待处理', 'CT-2026-0014 集团档案数字化服务合同归档审核中。', 'TODO', '/contracts/ct-0014/archive?task=task-archive-ct-0014-1', false],
    ['履约计划待处理', 'CT-2026-0016 集团年度培训服务合同存在履约计划待登记。', 'TODO', '/contracts/ct-0016/performance', false],
    ['审批已通过', 'CT-2026-0009 华北区域广告投放合同审批通过，可发起签署。', 'RESULT', '/contracts/ct-0009', true],
    ['评审已定稿', 'CT-2026-0004 年度信息安全审计服务合同本轮评审已定稿。', 'RESULT', '/contracts/ct-0004/review', false],
    ['签署已拒绝', 'CT-2026-0026 年度会议场地服务合同签署被拒绝，请查看原因。', 'RESULT', '/contracts/ct-0026/sign', false],
    ['归档失败', 'CT-2026-0027 集团官网运维服务合同归档失败，请重试。', 'RESULT', '/contracts/ct-0027/archive', false],
    ['履约即将到期', 'CT-2026-0016 第二期培训款计划已超期，请及时处理。', 'REMIND', '/contracts/ct-0016/performance', false],
    ['评审催办', '林岚提醒您尽快提交 CT-2026-0003 的评审意见。', 'REMIND', '/contracts/ct-0003/review', true],
    ['系统维护通知', '演示环境将于今晚进行数据重置，仅供演示使用。', 'SYSTEM', '/workbench', true],
    ['合同类型配置更新', '管理员更新了采购合同的审查清单。', 'SYSTEM', '/admin/contract-types', true],
    ['模板库更新', '年度服务合同模板已发布新版本。', 'SYSTEM', '/library/templates', true],
    ['角色权限说明', '演示环境角色切换不等同于真实鉴权。', 'SYSTEM', '/workbench', true],
    ['历史任务已关闭', 'CT-2026-0005 的审批任务已撤回。', 'RESULT', '/contracts/ct-0005/approval', true],
    ['履约记录已登记', 'CT-2026-0016 第一期培训款完成部分登记。', 'RESULT', '/contracts/ct-0016/performance', true],
    ['归档已完成', 'CT-2026-0015 华北展厅设计施工合同已归档。', 'RESULT', '/contracts/ct-0015/archive', true],
  ];
  return raw.map((item, index) => {
    const [title, summary, type, jumpUrl, read] = item;
    return {
      id: `msg-${String(index + 1).padStart(2, '0')}`,
      title,
      summary,
      type,
      read,
      createdAt: `2026-12-${String(8 - (index % 5)).padStart(2, '0')}T${String(9 + (index % 8)).padStart(2, '0')}:00:00+08:00`,
      jumpUrl,
      targetExists: index !== 11 && index !== 12,
    };
  });
}

function buildComments(contracts: ContractDetail[]): CommentItem[] {
  const target = contracts.slice(0, 10);
  return target.flatMap((contract, index) => [
    {
      id: `cmt-${contract.id}-1`,
      contractId: contract.id,
      scope: 'INTERNAL',
      content: '内部评审记录：合同条款与预算已核对。',
      user: lin,
      createdAt: `2026-12-0${(index % 8) + 1}T11:00:00+08:00`,
    },
    {
      id: `cmt-${contract.id}-2`,
      contractId: contract.id,
      scope: 'EXTERNAL',
      content: '外部评审意见：请补充交付验收标准。',
      user: { id: 'u-ext-1', name: '外部评审人（演示）', orgId: null },
      createdAt: `2026-12-0${(index % 8) + 1}T14:00:00+08:00`,
    },
  ]);
}

function buildLibrary(): { library: LibraryItem[]; categories: Category[] } {
  const categories: Category[] = [
    { id: 'tc-1', kind: 'template', name: '采购类模板', parentId: null, count: 5 },
    { id: 'tc-2', kind: 'template', name: '服务类模板', parentId: null, count: 4 },
    { id: 'tc-3', kind: 'template', name: '工程类模板', parentId: null, count: 3 },
    { id: 'cc-1', kind: 'clause', name: '通用条款', parentId: null, count: 8 },
    { id: 'cc-2', kind: 'clause', name: '付款条款', parentId: null, count: 6 },
    { id: 'cc-3', kind: 'clause', name: '保密与合规', parentId: null, count: 4 },
    { id: 'sc-1', kind: 'sample', name: '行业范本', parentId: null, count: 5 },
    { id: 'sc-2', kind: 'sample', name: '监管范本', parentId: null, count: 5 },
  ];
  const library: LibraryItem[] = [];
  const templateNames = ['标准设备采购合同模板', 'IT服务采购合同模板', '物业服务合同模板', '工程总包合同模板', '保密协议模板', '劳动合同模板', '咨询服务合同模板', '租赁合同模板', '广告投放合同模板', '数据处理协议模板', '框架采购协议模板（停用）', '旧版采购合同模板（草稿）'];
  templateNames.forEach((name, i) => {
    library.push({
      id: `tpl-${i + 1}`,
      kind: 'template',
      name,
      code: `TPL-${String(i + 1).padStart(3, '0')}`,
      categoryId: i < 5 ? 'tc-1' : i < 9 ? 'tc-2' : 'tc-3',
      categoryName: i < 5 ? '采购类模板' : i < 9 ? '服务类模板' : '工程类模板',
      status: i === 10 ? 'DISABLED' : i === 11 ? 'DRAFT' : 'ENABLED',
      version: i + 1,
      updatedAt: `2026-12-${String(8 - (i % 7)).padStart(2, '0')}T10:00:00+08:00`,
      usageCount: 40 - i * 2,
      tags: ['标准', i < 5 ? '采购' : '服务'],
      description: '演示模板，仅用于前端交互展示，不包含真实合同文本。',
      body: '本模板约定双方在合同履行中的权利与义务。',
      mainFile: mainFileFor(100 + i),
      authorizedOrgIds: i === 8 ? ['org-east'] : ['org-north', 'org-legal', 'org-admin'],
      fieldBindings: ['contractName', 'counterparty', 'amount', 'taxRate'],
    });
  });
  const clauseNames = ['不可抗力条款', '保密义务条款', '付款与结算条款', '违约责任条款', '争议解决条款', '知识产权归属条款', '数据安全条款', '验收标准条款', '合同解除条款', '通知与送达条款', '税费承担条款', '转委托限制条款', '廉洁合规条款', '保险条款', '质保条款', '分包管理条款', '不可转让条款', '审计配合条款'];
  clauseNames.forEach((name, i) => {
    library.push({
      id: `cl-${i + 1}`,
      kind: 'clause',
      name,
      code: `CLA-${String(i + 1).padStart(3, '0')}`,
      categoryId: i < 8 ? 'cc-1' : i < 14 ? 'cc-2' : 'cc-3',
      categoryName: i < 8 ? '通用条款' : i < 14 ? '付款条款' : '保密与合规',
      status: i === 16 || i === 17 ? 'DISABLED' : 'ENABLED',
      version: 1 + (i % 3),
      updatedAt: `2026-12-${String(8 - (i % 7)).padStart(2, '0')}T10:00:00+08:00`,
      usageCount: 60 - i * 2,
      tags: ['条款'],
      body: `${name}：本条款为演示文本，用于展示条款库的检索与引用能力，不构成法律意见。`,
    });
  });
  const sampleNames = ['房屋租赁合同示范文本', '建设工程施工合同示范文本', '技术服务合同示范文本', '货物买卖合同示范文本', '劳动合同示范文本', '保密协议示范文本', '股权转让协议示范文本', '委托代理合同示范文本', '仓储保管合同示范文本', '承揽合同示范文本'];
  sampleNames.forEach((name, i) => {
    library.push({
      id: `sa-${i + 1}`,
      kind: 'sample',
      name,
      code: `SAM-${String(i + 1).padStart(3, '0')}`,
      categoryId: i < 5 ? 'sc-1' : 'sc-2',
      categoryName: i < 5 ? '行业范本' : '监管范本',
      status: i === 9 ? 'DISABLED' : 'ENABLED',
      version: 1,
      updatedAt: `2026-12-${String(8 - (i % 7)).padStart(2, '0')}T10:00:00+08:00`,
      usageCount: 15 + i,
      tags: ['范本'],
      publisher: i < 5 ? '示例行业协会' : '示例监管部门',
      publishedAt: `2025-${String((i % 12) + 1).padStart(2, '0')}-15`,
      mainFile: mainFileFor(200 + i),
    });
  });
  return { library, categories };
}

function buildAdmin(): {
  members: AdminMember[];
  adminOrgs: AdminOrg[];
  roles: AdminRole[];
  counterparties: Counterparty[];
  contractTypes: ContractType[];
  performanceTypes: PerformanceType[];
  fields: FieldDefRecord[];
  forms: FormDefinition[];
  workflows: WorkflowDefinition[];
} {
  const surnames = ['张', '李', '王', '刘', '陈', '杨', '黄', '赵', '吴', '周'];
  const given = ['伟', '芳', '娜', '敏', '静', '强', '磊', '洋', '艳', '勇'];
  const roleNames = [['合同起草人'], ['内部评审人'], ['审批人'], ['用印管理员'], ['归档处理人'], ['履约负责人'], ['系统管理员'], ['模板管理员']];
  const members: AdminMember[] = Array.from({ length: 40 }, (_, i) => ({
    id: `m-${String(i + 1).padStart(3, '0')}`,
    name: `${surnames[i % 10]}${given[(i + 3) % 10]}`,
    username: `demo${String(i + 1).padStart(3, '0')}`,
    email: `demo${String(i + 1).padStart(3, '0')}@example.com`,
    phone: `138-0000-${String(1000 + i).slice(-4)}`,
    orgIds: [orgs[i % 4].id],
    primaryOrgId: orgs[i % 4].id,
    roleNames: roleNames[i % 8],
    status: i === 13 || i === 27 ? 'DISABLED' : 'ACTIVE',
    pendingTodoCount: i % 4,
  }));

  const adminOrgs: AdminOrg[] = [
    { id: 'org-group', name: '集团总部', code: 'GROUP', parentId: null, status: 'ACTIVE', memberCount: 120, childCount: 3 },
    { id: 'org-north', name: '华北事业部', code: 'NORTH', parentId: 'org-group', status: 'ACTIVE', memberCount: 45, childCount: 1 },
    { id: 'org-east', name: '华东事业部', code: 'EAST', parentId: 'org-group', status: 'ACTIVE', memberCount: 32, childCount: 0 },
    { id: 'org-legal', name: '集团法务', code: 'LEGAL', parentId: 'org-group', status: 'ACTIVE', memberCount: 12, childCount: 0 },
    { id: 'org-admin', name: '集团行政', code: 'ADMIN', parentId: 'org-group', status: 'ACTIVE', memberCount: 18, childCount: 1 },
    { id: 'org-finance', name: '集团财务', code: 'FINANCE', parentId: 'org-group', status: 'DISABLED', memberCount: 9, childCount: 0 },
  ];

  const roles: AdminRole[] = [
    { id: 'role-1', name: '合同起草人', code: 'DRAFTER', description: '创建并维护本人合同', status: 'ACTIVE', permissions: ['contract:create', 'contract:read', 'contract:update', 'review:start', 'approval:start', 'sign:start', 'archive:start', 'performance:start'], memberCount: 16 },
    { id: 'role-2', name: '内部评审人', code: 'REVIEWER', description: '处理评审任务并提交意见', status: 'ACTIVE', permissions: ['contract:read', 'review:read', 'review:opinion', 'review:comment'], memberCount: 8 },
    { id: 'role-3', name: '审批人', code: 'APPROVER', description: '处理审批节点', status: 'ACTIVE', permissions: ['contract:read', 'approval:read', 'approval:handle', 'approval:return', 'approval:transfer', 'approval:add-sign'], memberCount: 6 },
    { id: 'role-4', name: '用印管理员', code: 'SIGNER', description: '办理线下签署与用印登记', status: 'ACTIVE', permissions: ['contract:read', 'sign:read', 'sign:handle', 'sign:return'], memberCount: 3 },
    { id: 'role-5', name: '归档处理人', code: 'ARCHIVIST', description: '办理线上归档审核', status: 'ACTIVE', permissions: ['contract:read', 'archive:read', 'archive:handle', 'archive:return', 'archive:add-sign'], memberCount: 4 },
    { id: 'role-6', name: '履约负责人', code: 'PERFORMER', description: '登记履约完成情况', status: 'ACTIVE', permissions: ['contract:read', 'performance:read', 'performance:handle', 'performance:complete'], memberCount: 7 },
    { id: 'role-7', name: '系统管理员', code: 'ADMIN', description: '维护基础配置', status: 'ACTIVE', permissions: ['admin:member:manage', 'admin:org:manage', 'admin:role:manage', 'admin:type:manage', 'admin:form:manage', 'admin:workflow:manage'], memberCount: 2 },
    { id: 'role-8', name: '模板管理员', code: 'LIBRARY_ADMIN', description: '维护模板/条款/范本', status: 'DISABLED', permissions: ['template:manage', 'clause:manage', 'sample:manage'], memberCount: 1 },
  ];

  const counterparties: Counterparty[] = Array.from({ length: 12 }, (_, i) => ({
    id: `cp-${i + 1}`,
    name: i < 2 ? `集团内部示例${i + 1}部` : `示例合作方${String(i + 1).padStart(2, '0')}有限公司`,
    type: i < 2 ? 'INTERNAL' : 'EXTERNAL',
    creditCode: `91110000MA${String(100000 + i).slice(-6)}X`,
    contact: `${surnames[(i + 2) % 10]}${given[i % 10]}`,
    phone: `139-0000-${String(2000 + i).slice(-4)}`,
    email: `partner${i + 1}@example.com`,
    riskLevel: i % 5 === 0 ? 'HIGH' : i % 3 === 0 ? 'MEDIUM' : 'LOW',
    riskNote: i % 5 === 0 ? '存在历史履约纠纷记录（演示）。' : undefined,
  }));

  const contractTypeNames = ['采购合同', '服务合同', '销售合同', '租赁合同', '工程合同', '保密协议', '劳动合同', '框架协议'];
  const contractTypes: ContractType[] = contractTypeNames.map((name, i) => ({
    id: `type-${i + 1}`,
    name,
    code: `CTYPE-${String(i + 1).padStart(2, '0')}`,
    parentId: i === 6 ? 'type-2' : null,
    enabled: i !== 7,
    reviewChecklist: i < 3 ? ['主体资格', '金额与税率', '付款节点', '违约责任'] : ['主体资格', '核心条款'],
  }));

  const performanceTypes: PerformanceType[] = [
    { id: 'pt-1', name: '分期履约', code: 'PT-01', parentId: null, allowedContractTypeIds: ['type-1', 'type-2'], defaultType: true, allowPartial: true, paymentApprovalEnabled: false, reminderIntervalDays: 3 },
    { id: 'pt-2', name: '一次性履约', code: 'PT-02', parentId: null, allowedContractTypeIds: ['type-1'], defaultType: false, allowPartial: false, paymentApprovalEnabled: false, reminderIntervalDays: 3 },
    { id: 'pt-3', name: '框架履约', code: 'PT-03', parentId: null, allowedContractTypeIds: ['type-2', 'type-3'], defaultType: false, allowPartial: true, paymentApprovalEnabled: false, reminderIntervalDays: 5 },
    { id: 'pt-4', name: '工程节点履约', code: 'PT-04', parentId: null, allowedContractTypeIds: ['type-5'], defaultType: false, allowPartial: true, paymentApprovalEnabled: false, reminderIntervalDays: 7 },
    { id: 'pt-5', name: '历史履约类型（停用）', code: 'PT-05', parentId: null, allowedContractTypeIds: [], defaultType: false, allowPartial: false, paymentApprovalEnabled: false, reminderIntervalDays: 3 },
  ];

  const fieldTypes: FieldDefRecord['type'][] = ['TEXT', 'TEXTAREA', 'NUMBER', 'MONEY', 'PERCENT', 'DATE', 'SELECT', 'MULTI_SELECT', 'FILE', 'USER', 'ORG', 'SWITCH'];
  const fields: FieldDefRecord[] = Array.from({ length: 24 }, (_, i) => ({
    id: `field-${i + 1}`,
    key: `field_${i + 1}`,
    code: `FIELD_${String(i + 1).padStart(3, '0')}`,
    label: `演示字段${i + 1}`,
    type: fieldTypes[i % fieldTypes.length],
    required: i % 3 === 0,
    readonly: false,
    status: i === 22 ? 'DISABLED' : 'ACTIVE',
    referenced: i < 10,
    precision: 2,
    maxLength: 100,
    options: i % fieldTypes.length === 6 ? [{ value: 'A', label: '选项 A' }, { value: 'B', label: '选项 B' }] : undefined,
    format: i % fieldTypes.length === 3 ? 'NUMBER' : undefined,
  }));

  const forms: FormDefinition[] = Array.from({ length: 6 }, (_, i) => ({
    id: `form-${i + 1}`,
    name: ['标准合同表单', '采购合同表单', '服务合同表单', '工程合同表单', '保密协议表单', '旧版合同表单'][i],
    category: i < 2 ? '通用' : '业务',
    status: i === 5 ? 'DISABLED' : i === 4 ? 'DRAFT' : 'PUBLISHED',
    version: 1 + (i % 2),
    fields: fields.slice(i, i + 6).map((field, j) => ({
      fieldId: field.id,
      required: j < 3,
      readonly: j === 5,
      group: j < 3 ? '基本信息' : '扩展信息',
      order: j + 1,
    })),
  }));

  const workflows: WorkflowDefinition[] = [
    {
      id: 'wf-1', name: '标准合同主流程', code: 'WF-CONTRACT-01', bizType: 'CONTRACT', status: 'PUBLISHED', version: 3, updatedAt: '2026-12-06T10:00:00+08:00',
      stages: [
        { key: 'review', name: '合同评审', stageType: 'REVIEW', enabled: true, nodes: [
          { key: 'review-1', name: '法务评审', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-lin'], multiMode: 'ALL', returnMode: 'DISABLED', returnTargetKeys: [], withdrawMode: 'FIRST_NODE_ONLY' },
        ] },
        { key: 'approval', name: '合同审批', stageType: 'APPROVAL', enabled: true, nodes: [
          { key: 'approval-1', name: '法务审批', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-zhou'], multiMode: 'ALL', returnMode: 'DISABLED', returnTargetKeys: [], withdrawMode: 'ALLOWED' },
          { key: 'approval-2', name: '财务审批', order: 2, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-zhou'], multiMode: 'ANY', returnMode: 'PREV_ONLY', returnTargetKeys: ['approval-1'], withdrawMode: 'DISABLED' },
        ] },
        { key: 'sign', name: '线下签署', stageType: 'SIGN', enabled: true, nodes: [
          { key: 'sign-1', name: '用印登记', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-he'], multiMode: 'ALL', returnMode: 'DISABLED', returnTargetKeys: [], withdrawMode: 'ALLOWED' },
        ] },
        { key: 'archive', name: '线上归档', stageType: 'ARCHIVE', enabled: true, nodes: [
          { key: 'archive-1', name: '归档审核', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-zhao'], multiMode: 'ALL', returnMode: 'PREV_ONLY', returnTargetKeys: [], withdrawMode: 'ALLOWED' },
        ] },
        { key: 'performance', name: '合同履约', stageType: 'PERFORMANCE', enabled: true, nodes: [
          { key: 'performance-1', name: '履约登记', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-wu'], multiMode: 'ALL', returnMode: 'DISABLED', returnTargetKeys: [], withdrawMode: 'DISABLED' },
        ] },
      ],
      conditions: [
        { field: 'typeId', operator: 'EQ', value: 'type-5' },
        { field: 'orgId', operator: 'EQ', value: 'org-north' },
      ],
    },
    {
      id: 'wf-7', name: '通用合同主流程', code: 'WF-CONTRACT-07', bizType: 'CONTRACT', status: 'PUBLISHED', version: 2, updatedAt: '2026-12-06T11:00:00+08:00',
      stages: [
        { key: 'review', name: '合同评审', stageType: 'REVIEW', enabled: true, nodes: [
          { key: 'review-1', name: '法务评审', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-lin'], multiMode: 'ALL', returnMode: 'DISABLED', returnTargetKeys: [], withdrawMode: 'FIRST_NODE_ONLY' },
        ] },
        { key: 'approval', name: '合同审批', stageType: 'APPROVAL', enabled: true, nodes: [
          { key: 'approval-1', name: '法务审批', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-zhou'], multiMode: 'ALL', returnMode: 'DISABLED', returnTargetKeys: [], withdrawMode: 'ALLOWED' },
        ] },
        { key: 'sign', name: '线下签署', stageType: 'SIGN', enabled: true, nodes: [
          { key: 'sign-1', name: '用印登记', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-he'], multiMode: 'ALL', returnMode: 'DISABLED', returnTargetKeys: [], withdrawMode: 'ALLOWED' },
        ] },
        { key: 'archive', name: '线上归档', stageType: 'ARCHIVE', enabled: true, nodes: [
          { key: 'archive-1', name: '归档审核', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-zhao'], multiMode: 'ALL', returnMode: 'PREV_ONLY', returnTargetKeys: [], withdrawMode: 'ALLOWED' },
        ] },
        { key: 'performance', name: '合同履约', stageType: 'PERFORMANCE', enabled: true, nodes: [
          { key: 'performance-1', name: '履约登记', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-wu'], multiMode: 'ALL', returnMode: 'DISABLED', returnTargetKeys: [], withdrawMode: 'DISABLED' },
        ] },
      ],
      conditions: [
        { field: 'typeId', operator: 'IN', value: 'type-1,type-2,type-3,type-4,type-6,type-8' },
        { field: 'orgId', operator: 'EQ', value: 'org-north' },
      ],
    },
    {
      id: 'wf-8', name: '保密协议专用审批流程', code: 'WF-CONTRACT-08', bizType: 'CONTRACT', status: 'PUBLISHED', version: 1, updatedAt: '2026-12-06T12:00:00+08:00',
      stages: [
        { key: 'approval', name: '保密协议审批', stageType: 'APPROVAL', enabled: true, nodes: [
          { key: 'approval-1', name: '保密审批', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-fa'], multiMode: 'ALL', returnMode: 'DISABLED', returnTargetKeys: [], withdrawMode: 'ALLOWED' },
        ] },
      ],
      conditions: [
        { field: 'typeId', operator: 'EQ', value: 'type-6' },
        { field: 'orgId', operator: 'EQ', value: 'org-north' },
      ],
    },
    {
      id: 'wf-9', name: '劳动合同免评审直接审批流程', code: 'WF-CONTRACT-09', bizType: 'CONTRACT', status: 'PUBLISHED', version: 1, updatedAt: '2026-12-06T13:00:00+08:00',
      stages: [
        { key: 'review', name: '合同评审', stageType: 'REVIEW', enabled: false, nodes: [] },
        { key: 'approval', name: '合同审批', stageType: 'APPROVAL', enabled: true, nodes: [
          { key: 'approval-1', name: '法务审批', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-zhou'], multiMode: 'ALL', returnMode: 'DISABLED', returnTargetKeys: [], withdrawMode: 'ALLOWED' },
        ] },
        { key: 'sign', name: '线下签署', stageType: 'SIGN', enabled: true, nodes: [
          { key: 'sign-1', name: '用印登记', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-he'], multiMode: 'ALL', returnMode: 'DISABLED', returnTargetKeys: [], withdrawMode: 'ALLOWED' },
        ] },
        { key: 'archive', name: '线上归档', stageType: 'ARCHIVE', enabled: true, nodes: [
          { key: 'archive-1', name: '归档审核', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-zhao'], multiMode: 'ALL', returnMode: 'PREV_ONLY', returnTargetKeys: [], withdrawMode: 'ALLOWED' },
        ] },
        { key: 'performance', name: '合同履约', stageType: 'PERFORMANCE', enabled: true, nodes: [
          { key: 'performance-1', name: '履约登记', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-wu'], multiMode: 'ALL', returnMode: 'DISABLED', returnTargetKeys: [], withdrawMode: 'DISABLED' },
        ] },
      ],
      conditions: [
        { field: 'typeId', operator: 'EQ', value: 'type-7' },
        { field: 'orgId', operator: 'EQ', value: 'org-north' },
      ],
    },
    // 与 wf-7 在“保密协议 + 华北事业部”上重叠，用于演示评审发起的多流程匹配拦截（ERR-4223）。
    { id: 'wf-10', name: '保密协议专项评审流程（多匹配演示）', code: 'WF-CONTRACT-10', bizType: 'CONTRACT', status: 'PUBLISHED', version: 1, updatedAt: '2026-12-08T09:00:00+08:00', stages: [{ key: 'review', name: '专项评审', stageType: 'REVIEW', enabled: true, nodes: [{ key: 'review-1', name: '保密协议法务评审', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-lin'], multiMode: 'ALL', returnMode: 'DISABLED', returnTargetKeys: [], withdrawMode: 'FIRST_NODE_ONLY' }] }], conditions: [{ field: 'typeId', operator: 'EQ', value: 'type-6' }, { field: 'orgId', operator: 'EQ', value: 'org-north' }] },
    { id: 'wf-2', name: '简易审批流程', code: 'WF-APPROVAL-02', bizType: 'APPROVAL', status: 'PUBLISHED', version: 1, updatedAt: '2026-12-05T10:00:00+08:00', stages: [{ key: 'approval', name: '合同审批', stageType: 'APPROVAL', enabled: true, nodes: [{ key: 'n1', name: '法务审批', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-zhou'], multiMode: 'ALL', returnMode: 'DISABLED', returnTargetKeys: [], withdrawMode: 'ALLOWED' }] }], conditions: [] },
    { id: 'wf-3', name: '线下签署流程', code: 'WF-SIGN-03', bizType: 'SIGN', status: 'PUBLISHED', version: 2, updatedAt: '2026-12-04T10:00:00+08:00', stages: [{ key: 'sign', name: '线下签署', stageType: 'SIGN', enabled: true, nodes: [{ key: 'n1', name: '用印登记', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-he'], multiMode: 'ALL', returnMode: 'DISABLED', returnTargetKeys: [], withdrawMode: 'ALLOWED' }] }], conditions: [] },
    { id: 'wf-4', name: '归档审核流程', code: 'WF-ARCHIVE-04', bizType: 'ARCHIVE', status: 'DRAFT', version: 1, updatedAt: '2026-12-03T10:00:00+08:00', stages: [{ key: 'archive', name: '线上归档', stageType: 'ARCHIVE', enabled: true, nodes: [{ key: 'n1', name: '归档审核', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: [], multiMode: 'ALL', returnMode: 'PREV_ONLY', returnTargetKeys: [], withdrawMode: 'ALLOWED' }] }], conditions: [] },
    { id: 'wf-5', name: '多节点会签审批', code: 'WF-APPROVAL-05', bizType: 'APPROVAL', status: 'PUBLISHED', version: 4, updatedAt: '2026-12-02T10:00:00+08:00', stages: [{ key: 'approval', name: '合同审批', stageType: 'APPROVAL', enabled: true, nodes: [{ key: 'n1', name: '法务会签', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: ['u-zhou', 'u-fa'], multiMode: 'ALL', returnMode: 'DISABLED', returnTargetKeys: [], withdrawMode: 'ALLOWED' }, { key: 'n2', name: '财务审批', order: 2, type: 'USER_TASK', assigneeStrategy: 'ROLE', assigneeIds: ['role-3'], multiMode: 'ANY', returnMode: 'SELECTABLE', returnTargetKeys: ['n1'], withdrawMode: 'FIRST_NODE_ONLY' }] }], conditions: [{ field: 'amount', operator: 'GT', value: '500000' }] },
    { id: 'wf-6', name: '停用的草稿流程', code: 'WF-CONTRACT-06', bizType: 'CONTRACT', status: 'DISABLED', version: 1, updatedAt: '2026-11-30T10:00:00+08:00', stages: [{ key: 'approval', name: '合同审批', stageType: 'APPROVAL', enabled: true, nodes: [{ key: 'n1', name: '法务审批', order: 1, type: 'USER_TASK', assigneeStrategy: 'FIXED_USER', assigneeIds: [], multiMode: 'ALL', returnMode: 'DISABLED', returnTargetKeys: [], withdrawMode: 'DISABLED' }] }], conditions: [] },
  ];

  return { members, adminOrgs, roles, counterparties, contractTypes, performanceTypes, fields, forms, workflows };
}

function buildTasks(): TaskItem[] {
  const tasks = [...reviewTasks, ...approvalTasks, ...signTasks, ...archiveTasks];
  const performanceTasks: TaskItem[] = [
    {
      id: 'task-performance-ct-0016',
      type: 'PERFORMANCE',
      title: '集团年度培训服务合同 · 履约登记',
      contractId: 'ct-0016',
      contractNo: 'CT-2026-0016',
      contractName: '集团年度培训服务合同',
      nodeName: '履约登记',
      assignee: wu,
      status: 'PENDING',
      arrivedAt: '2026-12-08T08:00:00+08:00',
      priority: 'NORMAL',
      jumpUrl: '/contracts/ct-0016/performance',
      instanceId: 'pc-ct-0016',
    },
    {
      id: 'task-performance-ct-0017',
      type: 'PERFORMANCE',
      title: '办公用品框架采购合同 · 履约核对',
      contractId: 'ct-0017',
      contractNo: 'CT-2026-0017',
      contractName: '办公用品框架采购合同',
      nodeName: '履约核对',
      assignee: wu,
      status: 'PENDING',
      arrivedAt: '2026-12-07T08:00:00+08:00',
      priority: 'HIGH',
      jumpUrl: '/contracts/ct-0017/performance',
      instanceId: 'pc-ct-0017',
    },
    {
      id: 'task-performance-ct-0018',
      type: 'PERFORMANCE',
      title: '华北园区绿化养护合同 · 履约完成',
      contractId: 'ct-0018',
      contractNo: 'CT-2026-0018',
      contractName: '华北园区绿化养护合同',
      nodeName: '履约完成',
      assignee: wu,
      status: 'DONE',
      arrivedAt: '2026-11-20T08:00:00+08:00',
      priority: 'LOW',
      jumpUrl: '/contracts/ct-0018/performance',
      instanceId: 'pc-ct-0018',
    },
  ];
  return [...tasks, ...performanceTasks];
}

export function createSeedDb(): MockDb {
  files.length = 0;
  reviewRounds.length = 0;
  opinions.length = 0;
  reviewTasks.length = 0;
  approvalTasks.length = 0;
  approvals.length = 0;
  signTasks.length = 0;
  signs.length = 0;
  archiveTasks.length = 0;
  archives.length = 0;
  performances.length = 0;

  const contracts = buildContracts();
  const versions = buildVersions(contracts);
  buildReviews(contracts);
  buildApprovals(contracts);
  buildSigns(contracts);
  buildArchives(contracts);
  buildPerformances(contracts);
  const { library, categories } = buildLibrary();
  const admin = buildAdmin();
  const tasks = buildTasks();
  const messages = buildMessages();
  const comments = buildComments(contracts);

  return {
    seedVersion: SEED_VERSION,
    users,
    orgs,
    contracts,
    versions,
    reviewRounds,
    opinions,
    approvals,
    signs,
    archives,
    performances,
    library,
    categories,
    ...admin,
    tasks,
    messages,
    comments,
    files: [...files],
    audit: [
      { id: 'audit-1', action: 'SEED_LOAD', at: AT, actor: 'system', detail: '加载演示种子数据' },
    ],
  };
}
