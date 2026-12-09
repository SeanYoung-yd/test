import type { ContractDetail, ContractStatus, Me } from '@/api/types';
import { hasPermission } from '@/domain/access';

export type ActionId =
  | 'editDraft'
  | 'saveDraft'
  | 'startReview'
  | 'startApproval'
  | 'createReedit'
  | 'startSign'
  | 'reissueSign'
  | 'startSignHandle'
  | 'confirmSeal'
  | 'rejectSign'
  | 'returnSign'
  | 'withdrawSign'
  | 'submitOpinion'
  | 'updateOpinion'
  | 'finalizeReview'
  | 'nextReviewRound'
  | 'completeReview'
  | 'remindReview'
  | 'approveTask'
  | 'rejectApproval'
  | 'returnApproval'
  | 'transferApproval'
  | 'addSignApproval'
  | 'ccApproval'
  | 'withdrawApproval'
  | 'startArchive'
  | 'archiveApprove'
  | 'archiveAddSign'
  | 'archiveTransfer'
  | 'archiveReturn'
  | 'archiveWithdraw'
  | 'startPerformance'
  | 'recordPerformance'
  | 'completePlan'
  | 'batchComplete'
  | 'finishPerformance'
  | 'cancelContract'
  | 'deleteContract'
  | 'compareContract'
  | 'esign'
  | 'change';

export interface ActionDef {
  label: string;
  permission: string;
  statuses?: ContractStatus[];
  phase2?: boolean;
  ownerOnly?: boolean;
  reason?: string;
}

export const ACTION_DEFS: Record<ActionId, ActionDef> = {
  editDraft: { label: '编辑草稿', permission: 'contract:update', statuses: ['DRAFT'], ownerOnly: true },
  saveDraft: { label: '保存草稿', permission: 'contract:update', statuses: ['DRAFT'], ownerOnly: true },
  startReview: { label: '发起评审', permission: 'review:start', statuses: ['DRAFT'], ownerOnly: true },
  startApproval: { label: '发起审批', permission: 'approval:start', statuses: ['DRAFT', 'REVIEW_COMPLETED'], ownerOnly: true },
  createReedit: { label: '创建重提版本', permission: 'contract:update', statuses: ['REVIEW_COMPLETED'], ownerOnly: true, reason: '仅审批拒绝/撤回后的合同可创建重提版本' },
  startSign: { label: '发起线下签署', permission: 'sign:start', statuses: ['APPROVAL_COMPLETED'] },
  reissueSign: { label: '重新发起签署', permission: 'sign:start', statuses: ['PENDING_SIGN'] },
  startSignHandle: { label: '开始办理', permission: 'sign:handle', statuses: ['PENDING_SIGN'] },
  confirmSeal: { label: '确认用印', permission: 'sign:handle', statuses: ['SIGNING'] },
  rejectSign: { label: '拒绝签署', permission: 'sign:handle', statuses: ['PENDING_SIGN', 'SIGNING'] },
  returnSign: { label: '节点退回', permission: 'sign:return', statuses: ['SIGNING'] },
  withdrawSign: { label: '撤回签署', permission: 'sign:withdraw', statuses: ['PENDING_SIGN', 'SIGNING'] },
  submitOpinion: { label: '提交意见', permission: 'review:opinion', statuses: ['REVIEWING'] },
  updateOpinion: { label: '更新意见', permission: 'review:opinion', statuses: ['REVIEWING'] },
  finalizeReview: { label: '定稿', permission: 'review:finalize', statuses: ['REVIEWING'] },
  nextReviewRound: { label: '发起新轮次', permission: 'review:manage', statuses: ['REVIEWING'] },
  completeReview: { label: '完成评审', permission: 'review:complete', statuses: ['REVIEWING'] },
  remindReview: { label: '催办', permission: 'review:remind', statuses: ['REVIEWING'] },
  approveTask: { label: '通过', permission: 'approval:handle', statuses: ['APPROVING'] },
  rejectApproval: { label: '拒绝', permission: 'approval:handle', statuses: ['APPROVING'] },
  returnApproval: { label: '退回', permission: 'approval:return', statuses: ['APPROVING'] },
  transferApproval: { label: '转交', permission: 'approval:transfer', statuses: ['APPROVING'] },
  addSignApproval: { label: '加签', permission: 'approval:add-sign', statuses: ['APPROVING'] },
  ccApproval: { label: '抄送', permission: 'approval:cc', statuses: ['APPROVING'] },
  withdrawApproval: { label: '撤回', permission: 'approval:withdraw', statuses: ['APPROVING'] },
  startArchive: { label: '发起线上归档', permission: 'archive:start', statuses: ['SIGN_COMPLETED'] },
  archiveApprove: { label: '归档通过', permission: 'archive:handle', statuses: ['ARCHIVING'] },
  archiveAddSign: { label: '归档加签', permission: 'archive:add-sign', statuses: ['ARCHIVING'] },
  archiveTransfer: { label: '归档转交', permission: 'archive:transfer', statuses: ['ARCHIVING'] },
  archiveReturn: { label: '归档退回', permission: 'archive:return', statuses: ['ARCHIVING'] },
  archiveWithdraw: { label: '归档撤回', permission: 'archive:withdraw', statuses: ['ARCHIVING'] },
  startPerformance: { label: '发起履约', permission: 'performance:start', statuses: ['ARCHIVED'], ownerOnly: true },
  recordPerformance: { label: '完成登记', permission: 'performance:handle', statuses: ['PERFORMING'] },
  completePlan: { label: '单项完成', permission: 'performance:complete', statuses: ['PERFORMING'] },
  batchComplete: { label: '批量完成', permission: 'performance:complete', statuses: ['PERFORMING'] },
  finishPerformance: { label: '结束履约', permission: 'performance:finish', statuses: ['PERFORMING'], ownerOnly: true, reason: '仅起草人可结束履约' },
  cancelContract: { label: '作废合同', permission: 'contract:cancel', statuses: ['DRAFT'] },
  deleteContract: { label: '删除合同', permission: 'contract:delete', statuses: ['DRAFT'] },
  compareContract: { label: '合同比对', permission: 'contract:compare' },
  esign: { label: '电子签', permission: 'sign:start', phase2: true },
  change: { label: '发起变更', permission: 'contract:update', phase2: true },
};

export type ActionReasonCode = 'STATUS' | 'PERMISSION' | 'NODE' | 'DATA_SCOPE' | 'PHASE2' | 'CONDITION' | 'PENDING';

export interface ActionState {
  visible: boolean;
  enabled: boolean;
  reasonCode?: ActionReasonCode;
  reason?: string;
}

export const REASON_TEXT: Record<ActionReasonCode, string> = {
  STATUS: '当前合同状态不支持该操作',
  PERMISSION: '当前角色无此操作权限',
  NODE: '你不是当前节点处理人',
  DATA_SCOPE: '你不在该合同的数据范围内',
  PHASE2: '二期未开放',
  CONDITION: '前置条件未满足，请检查合同文件、参与人与流程配置',
  PENDING: '正在处理中，请稍候',
};

export interface AccessContext {
  me: Me;
  contract?: Pick<ContractDetail, 'status' | 'createdBy' | 'participants'> & {
    reapprovalRequired?: boolean;
    directApprovalAllowed?: boolean;
  };
}

function enabled(): ActionState {
  return { visible: true, enabled: true };
}

function hidden(reasonCode: ActionReasonCode): ActionState {
  return { visible: false, enabled: false, reasonCode, reason: REASON_TEXT[reasonCode] };
}

function disabled(reasonCode: ActionReasonCode, reason?: string): ActionState {
  return { visible: true, enabled: false, reasonCode, reason: reason ?? REASON_TEXT[reasonCode] };
}

export function evaluateAction(action: ActionId, ctx: AccessContext): ActionState {
  const def = ACTION_DEFS[action];
  if (def.phase2) return hidden('PHASE2');
  if (!hasPermission(ctx.me, def.permission)) return hidden('PERMISSION');
  if (!ctx.contract) return disabled('CONDITION');
  if (def.statuses && !def.statuses.includes(ctx.contract.status)) return disabled('STATUS');
  if (action === 'startApproval' && ctx.contract.status === 'REVIEW_COMPLETED' && ctx.contract.reapprovalRequired) {
    return disabled('CONDITION', '审批被拒绝或撤回后，须先创建 vN+1 重提版本，不能直接重提旧版本');
  }
  if (action === 'startApproval' && ctx.contract.status === 'DRAFT' && !ctx.contract.directApprovalAllowed) {
    return disabled('CONDITION', '当前合同类型/组织未配置免评审直接审批流程，请先发起评审');
  }
  if (action === 'createReedit' && !ctx.contract.reapprovalRequired) {
    return disabled('CONDITION', '仅审批拒绝或撤回后的合同可创建重提版本');
  }
  if (def.ownerOnly && ctx.contract.createdBy.id !== ctx.me.userId) {
    return disabled('DATA_SCOPE', '仅合同经办人可执行该操作');
  }
  return enabled();
}
