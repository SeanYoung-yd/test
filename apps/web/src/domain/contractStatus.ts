import type { ContractStatus, StageTab } from '@/api/types';

export interface StatusMeta {
  label: string;
  tab: StageTab | 'none';
  tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  description: string;
}

export const STATUS_META: Record<ContractStatus, StatusMeta> = {
  DRAFT: { label: '起草中', tab: 'draft', tone: 'neutral', description: '草稿可编辑，可发起评审或按配置直接审批' },
  REVIEWING: { label: '评审中', tab: 'review', tone: 'info', description: '评审轮次进行中' },
  REVIEW_COMPLETED: { label: '评审完成', tab: 'approval', tone: 'info', description: '评审已完成，可发起审批' },
  APPROVING: { label: '审批中', tab: 'approval', tone: 'warning', description: '审批节点处理中' },
  APPROVAL_COMPLETED: { label: '审批通过', tab: 'sign', tone: 'success', description: '可发起线下签署' },
  PENDING_SIGN: { label: '待签署', tab: 'sign', tone: 'warning', description: '签署实例待办理' },
  SIGNING: { label: '签署中', tab: 'sign', tone: 'info', description: '用印登记办理中' },
  SIGN_COMPLETED: { label: '签署完成', tab: 'archive', tone: 'success', description: '可发起线上归档' },
  ARCHIVING: { label: '归档中', tab: 'archive', tone: 'warning', description: '归档审核处理中' },
  ARCHIVED: { label: '已归档', tab: 'performance', tone: 'success', description: '可发起履约' },
  PERFORMING: { label: '履约中', tab: 'performance', tone: 'info', description: '履约计划执行中' },
  PERFORMANCE_COMPLETED: { label: '履约完成', tab: 'performance', tone: 'success', description: '履约结束，只读' },
  SUSPENDED: { label: '已中止', tab: 'all', tone: 'warning', description: '合同已中止，只读' },
  TERMINATED: { label: '已终止', tab: 'all', tone: 'danger', description: '合同已终止，只读' },
  RESCINDED: { label: '已解除', tab: 'all', tone: 'danger', description: '合同已解除，只读' },
  CANCELLED: { label: '已作废', tab: 'none', tone: 'neutral', description: '已作废，默认不可见' },
};

export const TAB_STATUSES: Record<StageTab, ContractStatus[]> = {
  all: [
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
    'SUSPENDED',
    'TERMINATED',
    'RESCINDED',
  ],
  draft: ['DRAFT'],
  review: ['REVIEWING'],
  approval: ['REVIEW_COMPLETED', 'APPROVING'],
  sign: ['APPROVAL_COMPLETED', 'PENDING_SIGN', 'SIGNING'],
  archive: ['SIGN_COMPLETED', 'ARCHIVING'],
  performance: ['ARCHIVED', 'PERFORMING', 'PERFORMANCE_COMPLETED'],
};

export const TAB_LABELS: Record<StageTab, string> = {
  all: '全部',
  draft: '起草',
  review: '评审',
  approval: '审批',
  sign: '签署',
  archive: '归档',
  performance: '履约',
};

export function statusToTab(status: ContractStatus): StageTab | 'none' {
  return STATUS_META[status].tab;
}

export function defaultStageRoute(id: string, status: ContractStatus): string {
  switch (status) {
    case 'DRAFT':
      return `/contracts/${id}/draft`;
    case 'REVIEWING':
      return `/contracts/${id}/review`;
    case 'APPROVING':
      return `/contracts/${id}/approval`;
    case 'PENDING_SIGN':
    case 'SIGNING':
      return `/contracts/${id}/sign`;
    case 'ARCHIVING':
      return `/contracts/${id}/archive`;
    case 'PERFORMING':
      return `/contracts/${id}/performance`;
    default:
      return `/contracts/${id}`;
  }
}

export const TASK_TYPE_LABELS: Record<string, string> = {
  REVIEW: '评审',
  APPROVAL: '审批',
  SIGN: '签署',
  ARCHIVE: '归档',
  PERFORMANCE: '履约',
  ALL: '全部',
};

export const TASK_STATUS_LABELS: Record<string, string> = {
  PENDING: '待处理',
  DONE: '已完成',
  BLOCKED: '已阻塞',
  CANCELLED: '已取消',
  TRANSFERRED: '已转交',
  ALL: '全部',
};

export const STAGE_LABELS = {
  draft: '起草',
  review: '评审',
  approval: '审批',
  sign: '签署',
  archive: '归档',
  performance: '履约',
} as const;
