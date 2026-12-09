import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  Ban,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  FilePenLine,
  FileText,
  GitCompareArrows,
  History,
  MessageSquare,
  PenLine,
  Send,
  Trash2,
} from 'lucide-react';
import { ApiError, approvalsApi, archivesApi, contractsApi, metaApi, performancesApi, reviewsApi, signsApi } from '@/api';
import type { ContractVersion, FileRef, TimelineNode, UserRef, WorkflowMatchResult } from '@/api/types';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { PageBody, PageHeader, KeyValue } from '@/components/layout/Page';
import { Card, SectionCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, PlanStatusBadge, StatusBadge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { FileUploader } from '@/components/ui/FileUploader';
import { Select, Textarea } from '@/components/ui/FormControls';
import { AsyncBoundary, DetailSkeleton, EmptyState, ErrorState, ForbiddenState, TableSkeleton } from '@/components/feedback/States';
import { evaluateAction } from '@/domain/capabilities';
import type { ActionId } from '@/domain/capabilities';
import { STAGE_LABELS } from '@/domain/contractStatus';
import { composeContractBody } from '@/domain/contractBody';
import { formatDate, formatDateTime } from '@/domain/format';
import { hasPermission } from '@/domain/access';
import { formatMoney, toRatioPercent } from '@/domain/money';
import { qk } from '@/lib/queryKeys';
import { cn } from '@/lib/utils';
import Decimal from 'decimal.js';

const DETAIL_TABS = [
  { key: 'body', label: '正文' },
  { key: 'form', label: '表单' },
  { key: 'attachments', label: '附件' },
  { key: 'review', label: '评审' },
  { key: 'approval', label: '审批' },
  { key: 'sign', label: '签署' },
  { key: 'archive', label: '归档' },
  { key: 'performance', label: '履约' },
  { key: 'comments', label: '留言' },
  { key: 'versions', label: '历史版本' },
];

const TIMELINE_ICON: Record<TimelineNode['status'], typeof CheckCircle2> = {
  DONE: CheckCircle2,
  CURRENT: Clock3,
  PENDING: Clock3,
  EXCEPTION: Ban,
};

function WorkflowMatchPanel({ loading, error, match }: { loading: boolean; error: unknown; match?: WorkflowMatchResult }) {
  if (loading) return <p className="text-sm text-ink-secondary" role="status">正在校验流程配置…</p>;
  if (error) return <p className="text-sm text-danger" role="alert">流程匹配校验失败：{error instanceof Error ? error.message : '未知错误'}</p>;
  if (!match) return null;
  return (
    <div className={cn('rounded-control border px-3 py-2 text-sm', match.allowed ? 'border-success bg-success-bg text-success' : 'border-danger bg-danger-bg text-danger')} role="status">
      {match.allowed ? (
        <p>流程唯一匹配：<span className="font-medium">{match.matched[0].name}</span>（{match.matched[0].code} v{match.matched[0].version}）</p>
      ) : (
        <>
          <p className="font-medium">{match.message}</p>
          {match.matched.length > 0 ? (
            <ul className="mt-1 list-disc pl-5 text-xs">
              {match.matched.map((item) => <li key={item.id}>{item.name}（{item.code} v{item.version}）{item.conditions.length ? ` · ${item.conditions.join('；')}` : ''}</li>)}
            </ul>
          ) : null}
        </>
      )}
    </div>
  );
}

export function ContractDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { me } = useAuth();
  const { success, error: toastError } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') ?? 'body';
  const [pending, setPending] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewerIds, setReviewerIds] = useState<string[]>(['u-lin']);
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [signOpen, setSignOpen] = useState(false);
  const [handlerId, setHandlerId] = useState('u-he');
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archiveFiles, setArchiveFiles] = useState<FileRef[]>([]);
  const [archiveRemark, setArchiveRemark] = useState('');
  const [confirm, setConfirm] = useState<{ kind: ActionId; title: string; description: string; reasonRequired: boolean; confirmLabel: string } | null>(null);
  const [showDeleted, setShowDeleted] = useState(false);
  const [comment, setComment] = useState('');
  const [commentScope, setCommentScope] = useState<'INTERNAL' | 'EXTERNAL'>('INTERNAL');
  const [versionView, setVersionView] = useState<ContractVersion | null>(null);

  const contractQuery = useQuery({ queryKey: qk.contract(id), queryFn: () => contractsApi.detail(id), enabled: Boolean(id) });
  const typesQuery = useQuery({ queryKey: ['meta', 'performance-types'], queryFn: () => metaApi.performanceTypes(), staleTime: 60000 });
  const usersQuery = useQuery({ queryKey: ['meta', 'users'], queryFn: () => metaApi.users(), staleTime: 60000 });
  const contract = contractQuery.data;

  const versionsQuery = useQuery({ queryKey: qk.contractVersions(id), queryFn: () => contractsApi.versions(id), enabled: activeTab === 'versions' || activeTab === 'review' || activeTab === 'approval' });
  const commentsQuery = useQuery({
    queryKey: ['contract', id, 'comments', commentScope],
    queryFn: () => contractsApi.comments(id, commentScope),
    enabled: activeTab === 'comments',
  });
  const reviewMatchQuery = useQuery({ queryKey: ['contract', id, 'workflow-match', 'REVIEW'], queryFn: () => contractsApi.workflowMatch(id, 'REVIEW'), enabled: reviewOpen, retry: false });
  const approvalMatchQuery = useQuery({ queryKey: ['contract', id, 'workflow-match', 'APPROVAL'], queryFn: () => contractsApi.workflowMatch(id, 'APPROVAL'), enabled: approvalOpen, retry: false });
  const reviewsQuery = useQuery({ queryKey: ['contract', id, 'reviews'], queryFn: () => reviewsApi.rounds(id), enabled: activeTab === 'review' });
  const approvalsQuery = useQuery({ queryKey: ['contract', id, 'approvals'], queryFn: () => approvalsApi.list(id), enabled: activeTab === 'approval' });
  const signsQuery = useQuery({ queryKey: ['contract', id, 'signs'], queryFn: () => signsApi.list(id), enabled: activeTab === 'sign' });
  const archivesQuery = useQuery({ queryKey: ['contract', id, 'archives'], queryFn: () => archivesApi.list(id), enabled: activeTab === 'archive' });
  const performanceQuery = useQuery({ queryKey: ['contract', id, 'performance'], queryFn: () => performancesApi.detail(id), enabled: activeTab === 'performance', retry: false });

  useEffect(() => {
    if (!DETAIL_TABS.some((tab) => tab.key === activeTab)) {
      setSearchParams((prev) => { const next = new URLSearchParams(prev); next.set('tab', 'body'); return next; }, { replace: true });
    }
  }, [activeTab, setSearchParams]);

  const action = (actionId: ActionId) => evaluateAction(actionId, { me: me ?? { userId: '', name: '', roleKeys: [], permissions: [], dataScope: 'NONE', orgs: [], primaryOrgId: null, isAdmin: false }, contract });
  const show = (actionId: ActionId) => {
    const state = action(actionId);
    return state.visible && (state.enabled || state.reasonCode === 'NODE' || state.reasonCode === 'DATA_SCOPE');
  };

  const refreshAll = async () => {
    await queryClient.invalidateQueries({ queryKey: ['contract', id] });
    await queryClient.invalidateQueries({ queryKey: ['contracts'] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    await queryClient.invalidateQueries({ queryKey: ['taskCounts'] });
  };

  const run = async (key: string, fn: () => Promise<unknown>, message: string) => {
    setPending(key);
    try {
      await fn();
      await refreshAll();
      success(message);
    } catch (cause) {
      toastError(cause instanceof Error ? cause.message : '操作失败');
    } finally {
      setPending('');
    }
  };

  const doConfirm = async (reason: string) => {
    if (!confirm || !contract) return;
    try {
      if (confirm.kind === 'cancelContract') {
        await contractsApi.cancel(contract.id, reason);
        success('合同已作废');
        navigate('/contracts');
      } else if (confirm.kind === 'deleteContract') {
        await contractsApi.remove(contract.id, reason);
        success('合同已删除（软删除）');
        navigate('/contracts');
      } else if (confirm.kind === 'createReedit') {
        const updated = await contractsApi.createReedit(contract.id);
        success(`已创建 v${updated.currentVersionNo} 重提版本`);
        navigate(`/contracts/${contract.id}/draft`);
      }
      setConfirm(null);
    } catch (cause) {
      toastError(cause instanceof Error ? cause.message : '操作失败');
    }
  };

  const startReview = async () => {
    if (!contract) return;
    if (reviewerIds.length === 0) {
      toastError('请至少选择一位评审人');
      return;
    }
    if (reviewMatchQuery.data && !reviewMatchQuery.data.allowed) {
      toastError(reviewMatchQuery.data.message ?? '流程匹配失败，无法发起评审');
      return;
    }
    try {
      await reviewsApi.start(contract.id, reviewerIds);
      await refreshAll();
      setReviewOpen(false);
      success('评审已发起');
      navigate(`/contracts/${contract.id}/review`);
    } catch (cause) {
      toastError(cause instanceof Error ? cause.message : '操作失败');
    }
  };

  const startApproval = async () => {
    if (!contract) return;
    if (approvalMatchQuery.data && !approvalMatchQuery.data.allowed) {
      toastError(approvalMatchQuery.data.message ?? '流程匹配失败，无法发起审批');
      return;
    }
    await run('approval', () => approvalsApi.start(contract.id), contract.status === 'DRAFT' ? '已按配置直接发起审批' : '审批已发起');
    setApprovalOpen(false);
    navigate(`/contracts/${contract.id}/approval`);
  };

  const startSign = async () => {
    if (!contract) return;
    await run('sign', () => signsApi.start(contract.id, handlerId), '线下签署已发起');
    setSignOpen(false);
  };

  const startArchive = async () => {
    if (!contract) return;
    const active = archiveFiles.filter((file) => file.status === 'ACTIVE');
    if (active.length === 0) {
      toastError('请上传至少一个归档文件');
      return;
    }
    await run('archive', () => archivesApi.start(contract.id, active, archiveRemark), '线上归档已发起');
    setArchiveOpen(false);
    setArchiveFiles([]);
    setArchiveRemark('');
  };

  const startPerformance = async () => {
    if (!contract) return;
    const types = typesQuery.data ?? [];
    const type = types.find((item) => item.defaultType) ?? types[0];
    if (!type) {
      toastError('没有可用的履约类型');
      return;
    }
    await run('performance', () => performancesApi.start(contract.id, type.id), '履约已发起');
  };

  const addAttachment = async (next: FileRef[]) => {
    if (!contract) return;
    const existing = new Set(contract.attachments.map((file) => file.id));
    const added = next.filter((file) => !existing.has(file.id));
    for (const file of added) {
      await contractsApi.attachFile(contract.id, file, 'ATTACHMENT');
    }
    await refreshAll();
  };

  const uploadMain = async (next: FileRef[]) => {
    if (!contract || next.length === 0) return;
    await contractsApi.attachFile(contract.id, next[next.length - 1], 'MAIN');
    await refreshAll();
  };

  const deleteAttachment = async (file: FileRef) => {
    if (!contract) return;
    await contractsApi.deleteFile(contract.id, file.id);
    await refreshAll();
    success('附件已删除（软删除）');
  };

  const addComment = async () => {
    if (!contract || !comment.trim()) return;
    await contractsApi.addComment(contract.id, comment.trim(), commentScope);
    setComment('');
    await commentsQuery.refetch();
    success(commentScope === 'EXTERNAL' ? '外部留言已发送' : '内部留言已发送');
  };

  if (contractQuery.isLoading) return <><PageHeader title="合同详情" /><DetailSkeleton /></>;
  if (contractQuery.error) {
    if (contractQuery.error instanceof ApiError && (contractQuery.error.code === 'ERR-4030' || contractQuery.error.code === 'ERR-4031')) {
      return <><PageHeader title="合同详情" /><ForbiddenState onBack={() => navigate(-1)} /></>;
    }
    return <><PageHeader title="合同详情" /><ErrorState error={contractQuery.error} onRetry={() => { void contractQuery.refetch(); }} /></>;
  }
  if (!contract) return null;

  const editable = contract.status === 'DRAFT' && contract.createdBy.id === me?.userId;
  const approvalState = action('startApproval');
  const showApprovalEntry = approvalState.visible && (approvalState.enabled || approvalState.reasonCode === 'CONDITION');
  const isReeditDraft = contract.status === 'DRAFT' && contract.currentVersionNo > 1;
  const approvalEntryLabel = isReeditDraft ? '重新发起审批' : contract.status === 'DRAFT' ? '按配置直接审批' : '发起审批';
  const ratio = contract.plans.reduce((sum, plan) => sum.plus(new Decimal(plan.ratio || 0)), new Decimal(0));

  const actionButtons = (
    <>
      {show('editDraft') ? <Link to={`/contracts/${contract.id}/draft`}><Button variant="secondary" icon={<FilePenLine className="h-4 w-4" aria-hidden="true" />} disabled={!action('editDraft').enabled} disabledReason={action('editDraft').reason}>编辑草稿</Button></Link> : null}
      {show('startReview') ? <Button onClick={() => setReviewOpen(true)} disabled={!action('startReview').enabled} disabledReason={action('startReview').reason} icon={<Send className="h-4 w-4" aria-hidden="true" />}>发起评审</Button> : null}
      {showApprovalEntry ? <Button onClick={() => setApprovalOpen(true)} loading={pending === 'approval'} disabled={!approvalState.enabled} disabledReason={approvalState.reason} icon={<Send className="h-4 w-4" aria-hidden="true" />}>{approvalEntryLabel}</Button> : null}
      {action('createReedit').visible && contract.reapprovalRequired ? <Button onClick={() => setConfirm({ kind: 'createReedit', title: '创建重提版本', description: '将生成 vN+1 草稿版本，原版本保持只读。是否继续？', reasonRequired: false, confirmLabel: '创建重提版本' })} disabled={!action('createReedit').enabled} disabledReason={action('createReedit').reason} icon={<History className="h-4 w-4" aria-hidden="true" />}>创建重提版本</Button> : null}
      {show('startSign') ? <Button onClick={() => setSignOpen(true)} disabled={!action('startSign').enabled} disabledReason={action('startSign').reason} icon={<PenLine className="h-4 w-4" aria-hidden="true" />}>发起线下签署</Button> : null}
      {show('reissueSign') ? <Button onClick={() => setSignOpen(true)} disabled={!action('reissueSign').enabled} disabledReason={action('reissueSign').reason} icon={<PenLine className="h-4 w-4" aria-hidden="true" />}>重新发起签署</Button> : null}
      {show('startArchive') ? <Button onClick={() => setArchiveOpen(true)} disabled={!action('startArchive').enabled} disabledReason={action('startArchive').reason} icon={<Archive className="h-4 w-4" aria-hidden="true" />}>发起线上归档</Button> : null}
      {show('archiveApprove') ? <Link to={`/contracts/${contract.id}/archive`}><Button icon={<Archive className="h-4 w-4" aria-hidden="true" />}>办理归档</Button></Link> : null}
      {show('startPerformance') ? <Button onClick={() => { void startPerformance(); }} loading={pending === 'performance'} disabled={!action('startPerformance').enabled} disabledReason={action('startPerformance').reason} icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}>发起履约</Button> : null}
      {show('recordPerformance') ? <Link to={`/contracts/${contract.id}/performance`}><Button icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}>办理履约</Button></Link> : null}
      {show('compareContract') ? <Link to={`/contracts/${contract.id}/compare`}><Button variant="secondary" icon={<GitCompareArrows className="h-4 w-4" aria-hidden="true" />}>合同比对</Button></Link> : null}
      {contract.status === 'REVIEWING' && hasPermission(me, 'review:read') ? <Link to={`/contracts/${contract.id}/review`}><Button icon={<MessageSquare className="h-4 w-4" aria-hidden="true" />}>办理评审</Button></Link> : null}
      {contract.status === 'APPROVING' && hasPermission(me, 'approval:read') ? <Link to={`/contracts/${contract.id}/approval`}><Button icon={<Send className="h-4 w-4" aria-hidden="true" />}>办理审批</Button></Link> : null}
      {(contract.status === 'PENDING_SIGN' || contract.status === 'SIGNING') && hasPermission(me, 'sign:read') ? <Link to={`/contracts/${contract.id}/sign`}><Button icon={<PenLine className="h-4 w-4" aria-hidden="true" />}>办理签署</Button></Link> : null}
      {contract.status === 'ARCHIVING' && hasPermission(me, 'archive:read') ? <Link to={`/contracts/${contract.id}/archive`}><Button icon={<Archive className="h-4 w-4" aria-hidden="true" />}>办理归档</Button></Link> : null}
      {contract.status === 'PERFORMING' && hasPermission(me, 'performance:read') ? <Link to={`/contracts/${contract.id}/performance`}><Button icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}>办理履约</Button></Link> : null}
      {show('cancelContract') || show('deleteContract') ? (
        <div className="flex gap-1">
          {show('cancelContract') ? <Button variant="ghost" onClick={() => setConfirm({ kind: 'cancelContract', title: '作废合同', description: '作废后合同不再出现在默认列表中，且不可恢复。请填写作废原因。', reasonRequired: true, confirmLabel: '作废' })} disabled={!action('cancelContract').enabled} disabledReason={action('cancelContract').reason} icon={<Ban className="h-4 w-4" aria-hidden="true" />}>作废</Button> : null}
          {show('deleteContract') ? <Button variant="ghost" onClick={() => setConfirm({ kind: 'deleteContract', title: '删除合同', description: '删除为软删除：默认列表不再显示，审计记录保留。请填写删除原因。', reasonRequired: true, confirmLabel: '删除' })} disabled={!action('deleteContract').enabled} disabledReason={action('deleteContract').reason} icon={<Trash2 className="h-4 w-4" aria-hidden="true" />}>删除</Button> : null}
        </div>
      ) : null}
    </>
  );

  return (
    <>
      <PageHeader
        title={contract.name}
        breadcrumb={[{ label: '工作台', to: '/workbench' }, { label: '我的合同', to: '/contracts' }, { label: contract.contractNo }]}
        description={`${contract.contractNo} · ${contract.typeName} · 相对方：${contract.counterparty}`}
        meta={(
          <>
            <StatusBadge status={contract.status} reapprovalRequired={contract.reapprovalRequired} />
            <span>版本 v{contract.currentVersionNo}</span>
            <span>经办人：{contract.handler.name}</span>
            <span>更新：{formatDateTime(contract.updatedAt)}</span>
          </>
        )}
        actions={<div className="flex flex-wrap gap-2">{actionButtons}</div>}
      />
      <PageBody>
        {contract.deleted ? <div className="rounded-control border border-danger bg-danger-bg px-3 py-2 text-sm text-danger">该合同已软删除，仅审计可见。</div> : null}
        {contract.reapprovalRequired ? (
          <div className="flex flex-wrap items-center gap-2 rounded-control border border-warning bg-warning-bg px-3 py-2 text-sm text-warning" role="status">
            <History className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              {contract.status === 'REVIEW_COMPLETED'
                ? '审批被拒绝或撤回：旧版本只读，必须先创建 vN+1 重提版本，才能重新发起审批。'
                : '当前为审批拒绝/撤回后生成的重提草稿（vN+1）；修改完成后可直接重新发起审批，旧版本保持只读。'}
            </span>
            {contract.status === 'REVIEW_COMPLETED' ? <Button size="sm" onClick={() => setConfirm({ kind: 'createReedit', title: '创建重提版本', description: '将生成 vN+1 草稿版本，原版本保持只读。是否继续？', reasonRequired: false, confirmLabel: '创建重提版本' })} disabled={!action('createReedit').enabled} disabledReason={action('createReedit').reason}>创建重提版本</Button> : null}
          </div>
        ) : null}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
          <KeyValue label="合同金额">¥{formatMoney(contract.amount)}</KeyValue>
          <KeyValue label="组织">{contract.orgName}</KeyValue>
          <KeyValue label="起草人">{contract.createdBy.name}</KeyValue>
          <KeyValue label="当前版本">v{contract.currentVersionNo}</KeyValue>
          <KeyValue label="履约计划">{contract.plans.length} 条 / 比例 {toRatioPercent(ratio.toFixed(4))}</KeyValue>
          <KeyValue label="主合同">{contract.mainFile?.name ?? '未上传'}</KeyValue>
        </div>

        <SectionCard title="阶段时间线" description="节点状态由 mock API 返回，页面不自行拼接业务事件">
          <ol className="grid grid-cols-1 gap-3 md:grid-cols-6" aria-label="合同阶段时间线">
            {contract.timeline.map((node) => {
              const Icon = TIMELINE_ICON[node.status];
              return (
                <li key={node.key} className={cn('rounded-control border px-3 py-2', node.status === 'CURRENT' ? 'border-brand-700 bg-info-bg' : node.status === 'EXCEPTION' ? 'border-danger bg-danger-bg' : 'border-line bg-surface')}>
                  <div className="flex items-center gap-1.5">
                    <Icon className={cn('h-4 w-4', node.status === 'DONE' ? 'text-success' : node.status === 'CURRENT' ? 'text-brand-700' : node.status === 'EXCEPTION' ? 'text-danger' : 'text-ink-muted')} aria-hidden="true" />
                    <span className="text-sm font-medium text-ink">{STAGE_LABELS[node.stage]}</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">{node.title}</p>
                  <p className="text-[11px] text-ink-secondary">{node.status === 'DONE' ? '已完成' : node.status === 'CURRENT' ? '进行中' : node.status === 'EXCEPTION' ? '异常' : '未开始'}</p>
                  {node.at ? <p className="text-[11px] text-ink-secondary">{formatDateTime(node.at)}</p> : null}
                  {node.detail ? <p className="mt-0.5 line-clamp-2 text-[11px] text-ink-secondary">{node.detail}</p> : null}
                </li>
              );
            })}
          </ol>
        </SectionCard>

        <Card>
          <div className="px-3 pt-2">
            <Tabs label="合同详情标签页" panelId="contract-detail" value={activeTab} onChange={(key) => setSearchParams((prev) => { const next = new URLSearchParams(prev); next.set('tab', key); return next; })} items={DETAIL_TABS} />
          </div>
          <div id={`contract-detail-${activeTab}`} role="tabpanel" aria-labelledby={`tab-${activeTab}`} tabIndex={0} className="p-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700 md:p-4">
            {activeTab === 'body' ? (
              <div className="space-y-4">
                {contract.mainFile ? (
                  <div className="flex flex-wrap items-center gap-3 rounded-control border border-line bg-subtle px-4 py-3">
                    <FileText className="h-8 w-8 text-brand-700" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{contract.mainFile.name}</p>
                      <p className="text-xs text-ink-secondary">{contract.mainFile.ext.toUpperCase()} · {contract.mainFile.uploadedBy.name} · {formatDateTime(contract.mainFile.uploadedAt)}</p>
                    </div>
                    <Button variant="secondary" size="sm" onClick={() => success('演示环境不提供真实文件下载')} icon={<Download className="h-4 w-4" aria-hidden="true" />}>下载</Button>
                  </div>
                ) : (
                  <EmptyState title="未上传主合同" description="起草阶段可上传 Word / PDF 主合同。" />
                )}
                {editable ? <FileUploader label="上传 / 替换主合同" files={contract.mainFile ? [contract.mainFile] : []} onChange={(files) => { void uploadMain(files); }} multiple={false} /> : null}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-ink">合同正文（演示）</h3>
                    <span className="text-xs text-ink-secondary">纯文本演示正文，不渲染 HTML</span>
                  </div>
                  <article aria-label="合同正文" className="max-h-[520px] overflow-auto whitespace-pre-wrap rounded-control border border-line bg-subtle p-4 text-sm leading-7 text-ink">
                    {contract.body
                      ?? composeContractBody({
                        formData: contract.formData as unknown as Record<string, unknown>,
                        typeName: contract.typeName,
                        orgName: contract.orgName,
                        mainFileName: contract.mainFile?.name,
                        plans: contract.plans,
                      })}
                  </article>
                  <p className="text-xs text-ink-secondary">演示环境不解析 Word/PDF 文件内容；以上正文由表单字段与模板摘要生成，仅用于页面交互展示。</p>
                </div>
              </div>
            ) : null}

            {activeTab === 'form' ? (
              <div className="space-y-4">
                {contract.formSchema.sections.map((section) => (
                  <section key={section.key} aria-labelledby={`form-${section.key}`}>
                    <h3 id={`form-${section.key}`} className="text-sm font-semibold text-ink">{section.title}</h3>
                    <dl className="mt-2 grid gap-3 md:grid-cols-2">
                      {section.fields.filter((field) => !field.hidden).map((field) => {
                        const value = contract.formData[field.key];
                        let display = String(value ?? '—');
                        if (field.type === 'MONEY') display = `¥${formatMoney(String(value ?? ''))}`;
                        else if (field.type === 'PERCENT') display = toRatioPercent(String(value ?? ''));
                        else if (field.type === 'SWITCH') display = value ? '是' : '否';
                        else if (field.type === 'SELECT') display = field.options?.find((option) => option.value === String(value))?.label ?? display;
                        return (
                          <div key={field.key} className="rounded-control border border-line px-3 py-2">
                            <dt className="text-xs text-ink-secondary">{field.label}</dt>
                            <dd className="mt-0.5 break-words text-sm text-ink">{display}</dd>
                          </div>
                        );
                      })}
                    </dl>
                  </section>
                ))}
              </div>
            ) : null}

            {activeTab === 'attachments' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-ink-secondary">共 {contract.attachments.length} 个附件（含已删除）</p>
                  <label className="flex items-center gap-1.5 text-xs text-ink-secondary">
                    <input type="checkbox" checked={showDeleted} onChange={(event) => setShowDeleted(event.target.checked)} className="h-3.5 w-3.5" />显示已删除
                  </label>
                </div>
                <FileUploader label="附件" files={contract.attachments} onChange={(next) => { void addAttachment(next); }} onDelete={(file) => { void deleteAttachment(file); }} disabled={!editable} hint="删除为软删除；已删除附件不可预览或下载" />
                {!showDeleted ? null : <p className="text-xs text-ink-secondary">已删除附件显示“已删除”徽标，下载与预览按钮禁用。</p>}
              </div>
            ) : null}

            {activeTab === 'review' ? (
              <AsyncBoundary loading={reviewsQuery.isLoading} error={reviewsQuery.error} onRetry={() => { void reviewsQuery.refetch(); }} empty={(reviewsQuery.data?.length ?? 0) === 0} emptyState={<EmptyState title="尚未进入评审" description="合同处于起草阶段，发起评审后可在此查看轮次与意见。" action={contract.status === 'DRAFT' ? <Button onClick={() => setReviewOpen(true)}>发起评审</Button> : undefined} />} skeleton={<TableSkeleton rows={3} columns={4} />}>
                <div className="space-y-3">
                  {(reviewsQuery.data ?? []).map((round) => (
                    <div key={round.id} className="rounded-control border border-line p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-ink">第 {round.roundNo} 轮评审 <Badge tone={round.status === 'ACTIVE' ? 'info' : round.status === 'FINALIZED' ? 'warning' : 'success'}>{round.status === 'ACTIVE' ? '进行中' : round.status === 'FINALIZED' ? '已定稿' : round.status === 'COMPLETED' ? '已完成' : round.status}</Badge></p>
                        <Link to={`/contracts/${contract.id}/review`} className="text-sm text-brand-700 hover:underline">进入评审页</Link>
                      </div>
                      <p className="mt-1 text-xs text-ink-secondary">参与人：{round.participants.map((p) => `${p.user.name}（${p.status === 'SUBMITTED' ? '已提交' : '待提交'}）`).join('、')} · 意见 {round.opinions.length} 条</p>
                    </div>
                  ))}
                </div>
              </AsyncBoundary>
            ) : null}

            {activeTab === 'approval' ? (
              <AsyncBoundary loading={approvalsQuery.isLoading} error={approvalsQuery.error} onRetry={() => { void approvalsQuery.refetch(); }} empty={(approvalsQuery.data?.length ?? 0) === 0} emptyState={<EmptyState title="尚未进入审批" description="评审完成后可发起审批。" />} skeleton={<TableSkeleton rows={3} columns={4} />}>
                <div className="space-y-3">
                  {(approvalsQuery.data ?? []).map((instance) => (
                    <div key={instance.id} className="rounded-control border border-line p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-ink">{instance.bizNo} <Badge tone={instance.status === 'RUNNING' ? 'warning' : instance.status === 'APPROVED' ? 'success' : 'danger'}>{instance.status === 'RUNNING' ? '审批中' : instance.status === 'APPROVED' ? '已通过' : instance.status === 'REJECTED' ? '已拒绝' : instance.status === 'WITHDRAWN' ? '已撤回' : instance.status}</Badge></p>
                        <Link to={`/contracts/${contract.id}/approval`} className="text-sm text-brand-700 hover:underline">进入审批页</Link>
                      </div>
                      <p className="mt-1 text-xs text-ink-secondary">版本 v{instance.versionNo} · 发起人 {instance.startedBy.name} · 节点 {instance.nodes.map((node) => node.name).join(' → ')}</p>
                      {instance.rejectReason ? <p className="mt-1 text-xs text-danger">拒绝原因：{instance.rejectReason}</p> : null}
                    </div>
                  ))}
                </div>
              </AsyncBoundary>
            ) : null}

            {activeTab === 'sign' ? (
              <AsyncBoundary loading={signsQuery.isLoading} error={signsQuery.error} onRetry={() => { void signsQuery.refetch(); }} empty={(signsQuery.data?.length ?? 0) === 0} emptyState={<EmptyState title="尚未进入签署" description="审批通过后可发起线下签署。" />} skeleton={<TableSkeleton rows={3} columns={4} />}>
                <div className="space-y-3">
                  {(signsQuery.data ?? []).map((instance) => (
                    <div key={instance.id} className="rounded-control border border-line p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-ink">第 {instance.roundNo} 轮签署 <Badge tone={instance.status === 'COMPLETED' ? 'success' : instance.status === 'REJECTED' ? 'danger' : instance.status === 'WITHDRAWN' ? 'neutral' : 'warning'}>{instance.status === 'PENDING' ? '待办理' : instance.status === 'SIGNING' ? '办理中' : instance.status === 'COMPLETED' ? '已完成' : instance.status === 'REJECTED' ? '已拒绝' : '已撤回'}</Badge></p>
                        <Link to={`/contracts/${contract.id}/sign`} className="text-sm text-brand-700 hover:underline">进入签署页</Link>
                      </div>
                      <p className="mt-1 text-xs text-ink-secondary">签署方式：线下 · 发起人 {instance.startedBy.name} · {formatDateTime(instance.startedAt)}</p>
                      {instance.seal ? <p className="mt-1 text-xs text-ink-secondary">用印：{formatDate(instance.seal.sealDate)} · {instance.seal.copies} 份 · {instance.seal.handler.name}</p> : null}
                    </div>
                  ))}
                </div>
              </AsyncBoundary>
            ) : null}

            {activeTab === 'archive' ? (
              <AsyncBoundary loading={archivesQuery.isLoading} error={archivesQuery.error} onRetry={() => { void archivesQuery.refetch(); }} empty={(archivesQuery.data?.length ?? 0) === 0} emptyState={<EmptyState title="尚未进入归档" description="签署完成后可发起线上归档。" />} skeleton={<TableSkeleton rows={3} columns={4} />}>
                <div className="space-y-3">
                  {(archivesQuery.data ?? []).map((instance) => (
                    <div key={instance.id} className="rounded-control border border-line p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-ink">归档实例 <Badge tone={instance.status === 'COMPLETED' ? 'success' : instance.status === 'PROCESSING' ? 'warning' : instance.status === 'FAILED' ? 'danger' : 'neutral'}>{instance.status === 'PROCESSING' ? '审核中' : instance.status === 'COMPLETED' ? '已完成' : instance.status === 'FAILED' ? '失败' : instance.status === 'WITHDRAWN' ? '已撤回' : instance.status}</Badge></p>
                        <Link to={`/contracts/${contract.id}/archive`} className="text-sm text-brand-700 hover:underline">进入归档页</Link>
                      </div>
                      <p className="mt-1 text-xs text-ink-secondary">{instance.files.length} 个文件 · 发起人 {instance.startedBy.name} · 重试 {instance.retryCount} 次</p>
                    </div>
                  ))}
                </div>
              </AsyncBoundary>
            ) : null}

            {activeTab === 'performance' ? (
              <AsyncBoundary loading={performanceQuery.isLoading} error={performanceQuery.error && !(performanceQuery.error instanceof ApiError && performanceQuery.error.code === 'ERR-4040') ? performanceQuery.error : null} onRetry={() => { void performanceQuery.refetch(); }} empty={!performanceQuery.data} emptyState={<EmptyState title="尚未进入履约" description="归档完成后可发起履约。" />} skeleton={<TableSkeleton rows={3} columns={4} />}>
                {performanceQuery.data ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm text-ink">履约类型：{performanceQuery.data.performanceTypeName} · 状态：{performanceQuery.data.status === 'ACTIVE' ? '进行中' : '已完成'}</p>
                      <Link to={`/contracts/${contract.id}/performance`} className="text-sm text-brand-700 hover:underline">进入履约页</Link>
                    </div>
                    <div className="table-wrap">
                      <table className="table-base min-w-[640px]">
                        <caption>履约计划摘要</caption>
                        <thead><tr><th scope="col">计划</th><th scope="col" className="text-right">金额</th><th scope="col" className="text-right">累计完成</th><th scope="col">状态</th></tr></thead>
                        <tbody>
                          {performanceQuery.data.plans.map((plan) => (
                            <tr key={plan.id}>
                              <td>{plan.name}</td>
                              <td className="text-right tabular">¥{formatMoney(plan.amount)}</td>
                              <td className="text-right tabular">¥{formatMoney(plan.cumulativeAmount)}（{toRatioPercent(plan.cumulativeRatio)}）</td>
                              <td><PlanStatusBadge status={plan.overdue && plan.status !== 'COMPLETED' ? 'OVERDUE' : plan.status} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : null}
              </AsyncBoundary>
            ) : null}

            {activeTab === 'comments' ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="留言可见范围">
                  <Button size="sm" variant={commentScope === 'INTERNAL' ? 'primary' : 'secondary'} aria-pressed={commentScope === 'INTERNAL'} onClick={() => setCommentScope('INTERNAL')}>内部留言</Button>
                  <Button size="sm" variant={commentScope === 'EXTERNAL' ? 'primary' : 'secondary'} aria-pressed={commentScope === 'EXTERNAL'} onClick={() => setCommentScope('EXTERNAL')}>外部留言</Button>
                  <span className="text-xs text-ink-secondary">{commentScope === 'INTERNAL' ? '仅内部可见' : '外部评审来源，单独隔离展示'}</span>
                </div>
                <form onSubmit={(event) => { event.preventDefault(); void addComment(); }} className="space-y-2">
                  <Textarea label={commentScope === 'INTERNAL' ? '发表内部留言' : '发表外部留言'} value={comment} onChange={(event) => setComment(event.target.value)} maxLength={1000} placeholder={commentScope === 'INTERNAL' ? '输入内部留言，外部视图不会加载内部留言' : '输入对外可见的留言'} />
                  <div className="flex justify-end"><Button type="submit" disabled={!comment.trim()} icon={<MessageSquare className="h-4 w-4" aria-hidden="true" />}>发送留言</Button></div>
                </form>
                <AsyncBoundary loading={commentsQuery.isLoading} error={commentsQuery.error} onRetry={() => { void commentsQuery.refetch(); }} empty={(commentsQuery.data?.length ?? 0) === 0} emptyState={<EmptyState title={commentScope === 'INTERNAL' ? '暂无内部留言' : '暂无外部留言'} description="内部与外部留言按可见范围隔离展示。" />} skeleton={<TableSkeleton rows={3} columns={2} />}>
                  <ul className="space-y-3">
                    {(commentsQuery.data ?? []).filter((item) => item.scope === commentScope).map((item) => (
                      <li key={item.id} className={cn('rounded-control border px-3 py-2', item.scope === 'EXTERNAL' ? 'border-warning bg-warning-bg' : 'border-line')}>
                        <p className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
                          <span className="font-medium text-ink">{item.user.name}</span>
                          <Badge tone={item.scope === 'EXTERNAL' ? 'warning' : 'info'}>{item.scope === 'EXTERNAL' ? '外部评审' : '内部'}</Badge>
                          <span>{formatDateTime(item.createdAt)}</span>
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-sm text-ink">{item.content}</p>
                      </li>
                    ))}
                  </ul>
                </AsyncBoundary>
              </div>
            ) : null}

            {activeTab === 'versions' ? (
              <AsyncBoundary loading={versionsQuery.isLoading} error={versionsQuery.error} onRetry={() => { void versionsQuery.refetch(); }} empty={(versionsQuery.data?.length ?? 0) === 0} skeleton={<TableSkeleton rows={3} columns={5} />}>
                <div className="table-wrap">
                  <table className="table-base min-w-[760px]">
                    <caption>合同历史版本</caption>
                    <thead><tr><th scope="col">版本</th><th scope="col">来源</th><th scope="col">状态</th><th scope="col">创建人</th><th scope="col">创建时间</th><th scope="col" className="text-right">操作</th></tr></thead>
                    <tbody>
                      {(versionsQuery.data ?? []).map((version) => (
                        <tr key={version.id}>
                          <td className="font-medium">v{version.versionNo}</td>
                          <td>{version.origin === 'DRAFT' ? '起草' : version.origin === 'REVIEW' ? '评审' : version.origin === 'REEDIT' ? '审批重提' : '变更'}</td>
                          <td><Badge tone={version.status === 'DRAFT' ? 'warning' : 'neutral'}>{version.status === 'DRAFT' ? '草稿' : version.status === 'SUBMITTED' ? '已提交' : '只读'}</Badge></td>
                          <td>{version.createdBy.name}</td>
                          <td className="text-xs text-ink-secondary">{formatDateTime(version.createdAt)}</td>
                          <td className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button size="sm" variant="ghost" onClick={() => setVersionView(version)} icon={<Eye className="h-4 w-4" aria-hidden="true" />}>查看</Button>
                              <Button size="sm" variant="ghost" onClick={() => success('演示环境不提供真实文件下载；历史版本仅展示只读元数据')} icon={<Download className="h-4 w-4" aria-hidden="true" />}>下载</Button>
                              <Button size="sm" variant="ghost" onClick={() => navigate(`/contracts/${contract.id}/compare?targetVersionNo=${version.versionNo}`)} icon={<GitCompareArrows className="h-4 w-4" aria-hidden="true" />}>比对</Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-xs text-ink-secondary">历史版本只读：可查看、下载（演示降级）与带版本参数的比对，不提供旧版本编辑入口。</p>
              </AsyncBoundary>
            ) : null}
          </div>
        </Card>
      </PageBody>

      <Modal open={reviewOpen} onClose={() => setReviewOpen(false)} title="发起评审" description="提交前校验流程唯一匹配；无匹配或多匹配会阻断并列出候选。" footer={<><Button variant="secondary" onClick={() => setReviewOpen(false)}>取消</Button><Button onClick={() => { void startReview(); }} loading={pending === 'review'} disabled={reviewMatchQuery.data ? !reviewMatchQuery.data.allowed : false}>确认发起</Button></>}>
        <div className="space-y-3">
          <WorkflowMatchPanel loading={reviewMatchQuery.isLoading} error={reviewMatchQuery.error} match={reviewMatchQuery.data} />
          <fieldset>
          <legend className="field-label">评审人</legend>
          <div className="space-y-2">
            {(usersQuery.data ?? []).filter((user: UserRef) => user.id !== me?.userId).map((user) => (
              <label key={user.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={reviewerIds.includes(user.id)} onChange={(event) => setReviewerIds((prev) => event.target.checked ? [...prev, user.id] : prev.filter((item) => item !== user.id))} className="h-4 w-4" />
                {user.name}{user.title ? <span className="text-xs text-ink-secondary"> · {user.title}</span> : null}
              </label>
            ))}
          </div>
          </fieldset>
        </div>
      </Modal>

      <Modal open={approvalOpen} onClose={() => setApprovalOpen(false)} title={approvalEntryLabel} description="审批节点与处理人来自唯一匹配的已发布流程，不使用默认值。" footer={<><Button variant="secondary" onClick={() => setApprovalOpen(false)}>取消</Button><Button onClick={() => { void startApproval(); }} loading={pending === 'approval'} disabled={approvalMatchQuery.data ? !approvalMatchQuery.data.allowed : false}>确认发起</Button></>}>
        <div className="space-y-3">
          <WorkflowMatchPanel loading={approvalMatchQuery.isLoading} error={approvalMatchQuery.error} match={approvalMatchQuery.data} />
          {approvalMatchQuery.data?.allowed ? (
            <p className="rounded-control border border-line bg-subtle px-3 py-2 text-xs text-ink-secondary">
              审批完成后合同进入“审批通过”；本操作不会增加合同版本号。{contract.reapprovalRequired ? '当前为待重提状态，请先创建重提版本。' : ''}
            </p>
          ) : null}
        </div>
      </Modal>

      <Modal open={signOpen} onClose={() => setSignOpen(false)} title="发起线下签署" description="一期仅支持线下签署；电子签为二期能力，不提供入口。" footer={<><Button variant="secondary" onClick={() => setSignOpen(false)}>取消</Button><Button onClick={() => { void startSign(); }} loading={pending === 'sign'}>确认发起</Button></>}>
        <div className="space-y-3">
          <Select label="签署负责人" required value={handlerId} onChange={(event) => setHandlerId(event.target.value)} options={(usersQuery.data ?? []).map((user) => ({ value: user.id, label: `${user.name}${user.title ? ` · ${user.title}` : ''}` }))} />
          <div className="flex items-center gap-2 rounded-control border border-line bg-subtle px-3 py-2 text-sm text-ink-secondary">
            <PenLine className="h-4 w-4" aria-hidden="true" />电子签（二期未开放）
            <Badge tone="neutral" className="ml-auto">禁用</Badge>
          </div>
        </div>
      </Modal>

      <Modal open={archiveOpen} onClose={() => setArchiveOpen(false)} title="发起线上归档" description="上传 Word / PDF 归档文件；提交后生成归档审核待办。" footer={<><Button variant="secondary" onClick={() => setArchiveOpen(false)}>取消</Button><Button onClick={() => { void startArchive(); }} loading={pending === 'archive'}>提交归档</Button></>}>
        <div className="space-y-3">
          <FileUploader label="归档文件" files={archiveFiles} onChange={setArchiveFiles} multiple required />
          <Textarea label="归档备注" value={archiveRemark} onChange={(event) => setArchiveRemark(event.target.value)} maxLength={300} />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title={confirm?.title ?? ''}
        description={confirm?.description ?? ''}
        confirmLabel={confirm?.confirmLabel}
        reasonRequired={confirm?.reasonRequired}
        reasonLabel={confirm?.kind === 'cancelContract' ? '作废原因' : '删除原因'}
        onConfirm={(reason) => { void doConfirm(reason); }}
      />

      <Modal open={Boolean(versionView)} onClose={() => setVersionView(null)} title={versionView ? `历史版本 v${versionView.versionNo}` : '历史版本'} description="历史版本只读，不提供编辑入口；演示环境不解析真实正文。" footer={<Button variant="secondary" onClick={() => setVersionView(null)}>关闭</Button>}>
        {versionView ? (
          <div className="space-y-3 text-sm">
            <div className="grid gap-2 sm:grid-cols-2">
              <KeyValue label="版本">v{versionView.versionNo}</KeyValue>
              <KeyValue label="来源">{versionView.origin === 'DRAFT' ? '起草' : versionView.origin === 'REVIEW' ? '评审' : versionView.origin === 'REEDIT' ? '审批重提' : '变更'}</KeyValue>
              <KeyValue label="状态">{versionView.status === 'DRAFT' ? '草稿' : versionView.status === 'SUBMITTED' ? '已提交' : '只读'}</KeyValue>
              <KeyValue label="创建人">{versionView.createdBy.name}</KeyValue>
              <KeyValue label="创建时间">{formatDateTime(versionView.createdAt)}</KeyValue>
              <KeyValue label="说明">{versionView.note ?? '—'}</KeyValue>
            </div>
            <div className="rounded-control border border-dashed border-line-strong bg-subtle p-4 text-sm text-ink-secondary">
              只读快照：{contract.contractNo} · {contract.name} · 版本 v{versionView.versionNo}。演示环境不展示旧版本正文内容，避免将 mock 数据误认为真实文件。
            </div>
            <p className="text-xs text-ink-secondary">下载与比对分别走演示降级提示和带版本参数的合同比对页。</p>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
