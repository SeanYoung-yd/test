import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, FileText, GitCompareArrows, MessageSquare, RotateCcw, Send, UserPlus, Users, X } from 'lucide-react';
import { approvalsApi, contractsApi, metaApi } from '@/api';
import type { ApprovalInstance } from '@/api/types';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { PageBody, PageHeader, KeyValue } from '@/components/layout/Page';
import { Card, SectionCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Checkbox, Input, Select, Textarea } from '@/components/ui/FormControls';
import { AsyncBoundary, DetailSkeleton, EmptyState, ErrorState, TableSkeleton } from '@/components/feedback/States';
import { formatDateTime } from '@/domain/format';
import { formatMoney } from '@/domain/money';
import { hasPermission } from '@/domain/access';
import { evaluateAction } from '@/domain/capabilities';
import { qk } from '@/lib/queryKeys';

type ModalType = 'approve' | 'reject' | 'return' | 'transfer' | 'addSign' | 'cc' | 'withdraw' | null;

const NODE_STATUS_LABEL: Record<string, string> = {
  WAITING: '等待',
  ACTIVE: '进行中',
  COMPLETED: '已完成',
  SKIPPED: '已跳过',
  RETURNED: '已退回',
  CANCELLED: '已取消',
};

export function ApprovalPage() {
  const { id = '' } = useParams();
  const [searchParams] = useSearchParams();
  const taskId = searchParams.get('task');
  const queryClient = useQueryClient();
  const { me } = useAuth();
  const { success, error } = useToast();
  const [modal, setModal] = useState<ModalType>(null);
  const [reason, setReason] = useState('');
  const [comment, setComment] = useState('');
  const [targetNodeKey, setTargetNodeKey] = useState('');
  const [targetUserId, setTargetUserId] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [position, setPosition] = useState<'BEFORE' | 'AFTER'>('AFTER');
  const [multiMode, setMultiMode] = useState<'ALL' | 'ANY'>('ALL');
  const [pending, setPending] = useState(false);
  const [commentText, setCommentText] = useState('');

  const contractQuery = useQuery({ queryKey: qk.contract(id), queryFn: () => contractsApi.detail(id), enabled: Boolean(id) });
  const approvalsQuery = useQuery({ queryKey: qk.approvals(id), queryFn: () => approvalsApi.list(id), enabled: Boolean(id) });
  const usersQuery = useQuery({ queryKey: ['meta', 'users'], queryFn: () => metaApi.users(), staleTime: 60000 });
  const commentsQuery = useQuery({ queryKey: ['approvals', id, 'comments'], queryFn: () => approvalsApi.comments(firstInstanceId(approvalsQuery.data)), enabled: (approvalsQuery.data?.length ?? 0) > 0 });

  const contract = contractQuery.data;
  const instance = useMemo(() => {
    const list = approvalsQuery.data ?? [];
    return list.find((item) => item.status === 'RUNNING') ?? list[0] ?? null;
  }, [approvalsQuery.data]);

  const currentTask = useMemo(() => {
    if (!instance) return undefined;
    return instance.tasks.find((task) => task.id === taskId)
      ?? instance.tasks.find((task) => task.assignee.id === me?.userId && task.status === 'PENDING');
  }, [instance, taskId, me?.userId]);

  const currentNode = instance?.nodes.find((node) => node.key === instance.currentNodeKey);
  const canHandle = Boolean(instance?.status === 'RUNNING' && currentTask?.status === 'PENDING' && currentTask.assignee.id === me?.userId);
  const canWithdraw = Boolean(instance?.status === 'RUNNING' && hasPermission(me, 'approval:withdraw') && (instance.startedBy.id === me?.userId || contract?.createdBy.id === me?.userId));

  useEffect(() => {
    if (currentNode?.returnTargets?.length) setTargetNodeKey(currentNode.returnTargets[0].key);
    if (!targetUserId && usersQuery.data?.length) setTargetUserId(usersQuery.data[0].id);
  }, [currentNode, usersQuery.data, targetUserId]);

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: qk.approvals(id) });
    await queryClient.invalidateQueries({ queryKey: ['contract', id] });
    await queryClient.invalidateQueries({ queryKey: ['contracts'] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    await queryClient.invalidateQueries({ queryKey: ['taskCounts'] });
  };

  const closeModal = () => { setModal(null); setReason(''); setComment(''); setSelectedUserIds([]); };

  const execute = async () => {
    if (!instance) return;
    setPending(true);
    try {
      if (modal === 'approve') {
        if (!currentTask) throw new Error('当前任务不存在或已处理');
        await approvalsApi.approve(instance.id, currentTask.id, comment || undefined);
        success('审批已通过');
      } else if (modal === 'reject') {
        if (!currentTask) throw new Error('当前任务不存在或已处理');
        if (reason.trim().length < 5) throw new Error('拒绝原因至少填写 5 个字符');
        await approvalsApi.reject(instance.id, currentTask.id, reason.trim());
        success('审批已拒绝，合同回到待重提状态');
      } else if (modal === 'return') {
        if (!currentTask) throw new Error('当前任务不存在或已处理');
        if (reason.trim().length < 5) throw new Error('退回原因至少填写 5 个字符');
        await approvalsApi.returnTo(instance.id, currentTask.id, targetNodeKey, reason.trim());
        success('审批已退回至前序节点');
      } else if (modal === 'transfer') {
        if (!currentTask) throw new Error('当前任务不存在或已处理');
        await approvalsApi.transfer(instance.id, currentTask.id, targetUserId, reason.trim() || '转交处理');
        success('任务已转交');
      } else if (modal === 'addSign') {
        if (!currentTask) throw new Error('当前任务不存在或已处理');
        if (selectedUserIds.length === 0) throw new Error('请选择加签人');
        if (reason.trim().length < 2) throw new Error('请填写加签说明');
        await approvalsApi.addSign(instance.id, currentTask.id, { position, userIds: selectedUserIds, multiMode, reason: reason.trim() });
        success('加签已提交');
      } else if (modal === 'cc') {
        if (!currentTask) throw new Error('当前任务不存在或已处理');
        if (selectedUserIds.length === 0) throw new Error('请选择抄送人');
        await approvalsApi.cc(instance.id, currentTask.id, selectedUserIds);
        success('抄送已发送，不生成审批任务');
      } else if (modal === 'withdraw') {
        if (reason.trim().length < 5) throw new Error('撤回原因至少填写 5 个字符');
        await approvalsApi.withdraw(instance.id, reason.trim());
        success('审批已撤回');
      }
      await invalidate();
      closeModal();
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '操作失败');
    } finally {
      setPending(false);
    }
  };

  const addComment = async () => {
    if (!instance || !commentText.trim()) return;
    try {
      await approvalsApi.addComment(instance.id, commentText.trim());
      setCommentText('');
      await commentsQuery.refetch();
      success('留言已发送');
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '留言失败');
    }
  };

  if (contractQuery.isLoading) return <><PageHeader title="审批详情" /><DetailSkeleton /></>;
  if (contractQuery.error) return <><PageHeader title="审批详情" /><ErrorState error={contractQuery.error} onRetry={() => { void contractQuery.refetch(); }} /></>;
  if (!contract) return null;

  return (
    <>
      <PageHeader
        title={`${contract.name} · 审批`}
        breadcrumb={[{ label: '工作台', to: '/workbench' }, { label: '我的合同', to: '/contracts' }, { label: contract.contractNo, to: `/contracts/${contract.id}` }, { label: '审批' }]}
        description={instance ? `${instance.bizNo} · 版本 v${instance.versionNo} · 发起人 ${instance.startedBy.name}` : '尚无审批实例'}
        meta={<><StatusBadge status={contract.status} reapprovalRequired={contract.reapprovalRequired} />{instance ? <Badge tone={instance.status === 'RUNNING' ? 'warning' : instance.status === 'APPROVED' ? 'success' : 'danger'}>{instance.status === 'RUNNING' ? '审批中' : instance.status === 'APPROVED' ? '已通过' : instance.status === 'REJECTED' ? '已拒绝' : instance.status === 'WITHDRAWN' ? '已撤回' : instance.status}</Badge> : null}</>}
        actions={<><Link to={`/contracts/${contract.id}/compare`}><Button variant="secondary" icon={<GitCompareArrows className="h-4 w-4" aria-hidden="true" />}>合同比对</Button></Link><Link to={`/contracts/${contract.id}`}><Button variant="ghost">合同详情</Button></Link></>}
      />
      <PageBody>
        <AsyncBoundary loading={approvalsQuery.isLoading} error={approvalsQuery.error} onRetry={() => { void approvalsQuery.refetch(); }} empty={!instance} emptyState={<EmptyState title="尚无审批实例" description="评审完成后可由起草人发起审批。" />} skeleton={<DetailSkeleton />}>
          {instance ? (
            <div className="grid gap-4 xl:grid-cols-12">
              <div className="space-y-4 xl:col-span-8">
                <Card className="card-pad">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <KeyValue label="审批单号">{instance.bizNo}</KeyValue>
                    <KeyValue label="版本">v{instance.versionNo}{instance.reapproval ? '（重提）' : ''}</KeyValue>
                    <KeyValue label="发起人">{instance.startedBy.name}</KeyValue>
                    <KeyValue label="发起时间">{formatDateTime(instance.startedAt)}</KeyValue>
                  </div>
                  {instance.rejectReason ? <p className="mt-3 rounded-control border border-danger bg-danger-bg px-3 py-2 text-sm text-danger">拒绝原因：{instance.rejectReason}</p> : null}
                  {instance.withdrawReason ? <p className="mt-3 rounded-control border border-line bg-subtle px-3 py-2 text-sm text-ink-secondary">撤回原因：{instance.withdrawReason}</p> : null}
                </Card>

                <SectionCard title="审批进程" description="节点状态、处理人与意见由 mock API 返回">
                  <ol className="space-y-3">
                    {instance.nodes.map((node, index) => (
                      <li key={node.key} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${node.status === 'COMPLETED' ? 'bg-success-bg text-success' : node.status === 'ACTIVE' ? 'bg-info-bg text-brand-700' : 'bg-neutral-bg text-ink-secondary'}`}>{index + 1}</span>
                          {index < instance.nodes.length - 1 ? <span className="mt-1 h-full w-px flex-1 bg-line" aria-hidden="true" /> : null}
                        </div>
                        <div className="min-w-0 flex-1 rounded-control border border-line px-3 py-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-medium text-ink">{node.name}</p>
                            <Badge tone={node.status === 'COMPLETED' ? 'success' : node.status === 'ACTIVE' ? 'info' : 'neutral'}>{NODE_STATUS_LABEL[node.status]}</Badge>
                            <Badge tone="neutral">{node.multiMode === 'ALL' ? '会签' : '或签'}</Badge>
                          </div>
                          <p className="mt-1 text-xs text-ink-secondary">处理人：{node.assignees.map((user) => user.name).join('、')} · {node.enteredAt ? formatDateTime(node.enteredAt) : '尚未进入'}</p>
                          {node.comments ? <p className="mt-1 text-xs text-ink-secondary">意见：{node.comments}</p> : null}
                          {node.status === 'COMPLETED' && node.result ? <p className="text-xs text-success">结果：{node.result === 'APPROVED' ? '通过' : node.result === 'REJECTED' ? '拒绝' : node.result === 'RETURNED' ? '退回' : node.result}</p> : null}
                        </div>
                      </li>
                    ))}
                  </ol>
                </SectionCard>

                <SectionCard title="审批实例记录" description="历史实例只读；拒绝/撤回后按规则创建重提版本">
                  <ul className="space-y-2">
                    {(approvalsQuery.data ?? []).map((item) => (
                      <li key={item.id} className="rounded-control border border-line px-3 py-2 text-sm">
                        <p className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-ink">{item.bizNo}</span>
                          <Badge tone={item.status === 'APPROVED' ? 'success' : item.status === 'RUNNING' ? 'warning' : item.status === 'REJECTED' ? 'danger' : 'neutral'}>{item.status === 'RUNNING' ? '审批中' : item.status === 'APPROVED' ? '已通过' : item.status === 'REJECTED' ? '已拒绝' : item.status === 'WITHDRAWN' ? '已撤回' : item.status}</Badge>
                          <span className="text-xs text-ink-secondary">v{item.versionNo} · {formatDateTime(item.startedAt)}</span>
                          {item.id === instance.id ? <Badge tone="info">当前</Badge> : null}
                        </p>
                        {item.rejectReason ? <p className="mt-1 text-xs text-danger">拒绝原因：{item.rejectReason}</p> : null}
                        {item.withdrawReason ? <p className="mt-1 text-xs text-ink-secondary">撤回原因：{item.withdrawReason}</p> : null}
                      </li>
                    ))}
                  </ul>
                </SectionCard>

                <SectionCard title="合同摘要" description="审批阶段正文与表单只读">
                  <div className="flex flex-wrap items-center gap-2 rounded-control border border-line bg-subtle px-3 py-2 text-sm">
                    <FileText className="h-4 w-4 text-brand-700" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{contract.mainFile?.name ?? '未上传主合同'}</span>
                    <Badge tone="neutral">只读</Badge>
                  </div>
                  <dl className="mt-3 grid gap-2 md:grid-cols-2">
                    <KeyValue label="合同金额">¥{contract.formData.amount ? formatMoney(String(contract.formData.amount)) : '—'}</KeyValue>
                    <KeyValue label="相对方">{contract.counterparty}</KeyValue>
                    <KeyValue label="签订日期">{String(contract.formData.signDate ?? '—')}</KeyValue>
                    <KeyValue label="需要法务审查">{contract.formData.legalReview ? '是' : '否'}</KeyValue>
                  </dl>
                </SectionCard>

                <SectionCard title="留言" description="审批参与人内部留言">
                  <form onSubmit={(event) => { event.preventDefault(); void addComment(); }} className="space-y-2">
                    <Textarea label="新增留言" value={commentText} onChange={(event) => setCommentText(event.target.value)} rows={3} maxLength={1000} />
                    <div className="flex justify-end"><Button type="submit" size="sm" disabled={!commentText.trim()} icon={<MessageSquare className="h-4 w-4" aria-hidden="true" />}>发送留言</Button></div>
                  </form>
                  <AsyncBoundary loading={commentsQuery.isLoading} error={commentsQuery.error} onRetry={() => { void commentsQuery.refetch(); }} empty={(commentsQuery.data?.length ?? 0) === 0} emptyState={<EmptyState title="暂无留言" />} skeleton={<TableSkeleton rows={2} columns={2} />}>
                    <ul className="mt-3 space-y-2">
                      {(commentsQuery.data ?? []).map((item) => (
                        <li key={item.id} className="rounded-control border border-line px-3 py-2">
                          <p className="text-xs text-ink-secondary"><span className="font-medium text-ink">{item.user.name}</span> · {formatDateTime(item.createdAt)}</p>
                          <p className="mt-1 whitespace-pre-wrap text-sm text-ink">{item.content}</p>
                        </li>
                      ))}
                    </ul>
                  </AsyncBoundary>
                </SectionCard>
              </div>

              <aside className="space-y-4 xl:col-span-4" aria-label="审批操作">
                <Card className="card-pad">
                  <h2 className="text-sm font-semibold text-ink">当前节点</h2>
                  {instance.status === 'RUNNING' && currentNode ? (
                    <>
                      <p className="mt-1 text-sm text-ink">{currentNode.name} · {currentNode.multiMode === 'ALL' ? '会签' : '或签'}</p>
                      <p className="text-xs text-ink-secondary">处理人：{currentNode.assignees.map((user) => user.name).join('、')}</p>
                      <p className="mt-1 text-xs text-ink-secondary">{canHandle ? '你是当前处理人，可执行审批操作。' : '你不是当前任务处理人或任务已处理，操作不可用。'}</p>
                    </>
                  ) : <p className="mt-1 text-sm text-ink-secondary">实例已结束，只读。</p>}
                  <div className="mt-3 space-y-2">
                    {canHandle ? (
                      <>
                        <Button block onClick={() => setModal('approve')} icon={<Check className="h-4 w-4" aria-hidden="true" />}>通过</Button>
                        <div className="grid grid-cols-2 gap-2">
                          <Button variant="danger" onClick={() => setModal('reject')} icon={<X className="h-4 w-4" aria-hidden="true" />}>拒绝</Button>
                          <Button variant="secondary" onClick={() => setModal('return')} disabled={!currentNode?.returnTargets?.length} disabledReason={!currentNode?.returnTargets?.length ? '当前首节点无可退回的前序节点' : undefined} icon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}>退回</Button>
                          <Button variant="secondary" onClick={() => setModal('transfer')} icon={<Send className="h-4 w-4" aria-hidden="true" />}>转交</Button>
                          <Button variant="secondary" onClick={() => setModal('addSign')} icon={<UserPlus className="h-4 w-4" aria-hidden="true" />}>加签</Button>
                          <Button variant="secondary" onClick={() => setModal('cc')} icon={<Users className="h-4 w-4" aria-hidden="true" />}>抄送</Button>
                        </div>
                      </>
                    ) : null}
                    {canWithdraw ? <Button block variant="ghost" onClick={() => setModal('withdraw')}>撤回审批</Button> : null}
                    {contract.reapprovalRequired && evaluateAction('createReedit', { me: me!, contract }).visible ? <Link to={`/contracts/${contract.id}/draft`}><Button block variant="secondary">处理重提版本</Button></Link> : null}
                  </div>
                </Card>

                <SectionCard title="参与人">
                  <ul className="space-y-2 text-sm">
                    {Array.from(new Map(instance.nodes.flatMap((node) => node.assignees).map((user) => [user.id, user])).values()).map((user) => (
                      <li key={user.id} className="flex items-center justify-between"><span>{user.name}</span><Badge tone="neutral">{user.title ?? '处理人'}</Badge></li>
                    ))}
                  </ul>
                </SectionCard>
              </aside>
            </div>
          ) : null}
        </AsyncBoundary>
      </PageBody>

      <Modal
        open={modal !== null}
        onClose={closeModal}
        title={modal === 'approve' ? '通过审批' : modal === 'reject' ? '拒绝审批' : modal === 'return' ? '退回审批' : modal === 'transfer' ? '转交任务' : modal === 'addSign' ? '审批加签' : modal === 'cc' ? '抄送' : '撤回审批'}
        footer={<><Button variant="secondary" onClick={closeModal} disabled={pending}>取消</Button><Button variant={modal === 'reject' ? 'danger' : 'primary'} onClick={() => { void execute(); }} loading={pending}>确认</Button></>}
      >
        <div className="space-y-3">
          {modal === 'approve' ? <Textarea label="审批意见（可选）" value={comment} onChange={(event) => setComment(event.target.value)} rows={3} maxLength={1000} /> : null}
          {modal === 'reject' || modal === 'withdraw' || modal === 'return' ? <Textarea label={modal === 'reject' ? '拒绝原因' : modal === 'withdraw' ? '撤回原因' : '退回原因'} required value={reason} onChange={(event) => setReason(event.target.value)} rows={3} maxLength={500} hint="至少 5 个字符" /> : null}
          {modal === 'return' ? <Select label="退回目标节点" required value={targetNodeKey} onChange={(event) => setTargetNodeKey(event.target.value)} options={(currentNode?.returnTargets ?? []).map((target) => ({ value: target.key, label: target.name }))} hint="仅可选择运行时的前序节点" /> : null}
          {modal === 'transfer' ? (
            <>
              <Select label="转交对象" required value={targetUserId} onChange={(event) => setTargetUserId(event.target.value)} options={(usersQuery.data ?? []).filter((user) => user.id !== me?.userId).map((user) => ({ value: user.id, label: `${user.name}${user.title ? ` · ${user.title}` : ''}` }))} />
              <Input label="转交说明" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={200} />
            </>
          ) : null}
          {modal === 'addSign' ? (
            <>
              <Select label="加签位置" value={position} onChange={(event) => setPosition(event.target.value as 'BEFORE' | 'AFTER')} options={[{ value: 'AFTER', label: '后加签' }, { value: 'BEFORE', label: '前加签' }]} />
              <Select label="会签 / 或签" value={multiMode} onChange={(event) => setMultiMode(event.target.value as 'ALL' | 'ANY')} options={[{ value: 'ALL', label: '会签（全部通过）' }, { value: 'ANY', label: '或签（一人通过）' }]} />
              <fieldset>
                <legend className="field-label">加签人</legend>
                <div className="space-y-2">
                  {(usersQuery.data ?? []).filter((user) => user.id !== me?.userId).map((user) => (
                    <Checkbox key={user.id} label={user.name} checked={selectedUserIds.includes(user.id)} onChange={(event) => setSelectedUserIds((prev) => event.target.checked ? [...prev, user.id] : prev.filter((id) => id !== user.id))} />
                  ))}
                </div>
              </fieldset>
              <Input label="加签说明" required value={reason} onChange={(event) => setReason(event.target.value)} maxLength={200} />
            </>
          ) : null}
          {modal === 'cc' ? (
            <fieldset>
              <legend className="field-label">抄送人</legend>
              <div className="space-y-2">
                {(usersQuery.data ?? []).filter((user) => user.id !== me?.userId).map((user) => (
                  <Checkbox key={user.id} label={user.name} checked={selectedUserIds.includes(user.id)} onChange={(event) => setSelectedUserIds((prev) => event.target.checked ? [...prev, user.id] : prev.filter((id) => id !== user.id))} />
                ))}
              </div>
              <p className="field-hint">抄送仅发送消息，不生成审批任务。</p>
            </fieldset>
          ) : null}
        </div>
      </Modal>
    </>
  );
}

function firstInstanceId(list: ApprovalInstance[] | undefined): string {
  return list?.[0]?.id ?? '';
}
