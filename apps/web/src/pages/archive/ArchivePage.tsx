import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, Check, FileText, GitCompareArrows, RefreshCw, RotateCcw, Send, UserPlus, Users } from 'lucide-react';
import { archivesApi, contractsApi, metaApi } from '@/api';
import type { ArchiveInstance, FileRef } from '@/api/types';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { PageBody, PageHeader, KeyValue } from '@/components/layout/Page';
import { Card, SectionCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { FileUploader } from '@/components/ui/FileUploader';
import { Checkbox, Input, Select, Textarea } from '@/components/ui/FormControls';
import { AsyncBoundary, DetailSkeleton, EmptyState, ErrorState } from '@/components/feedback/States';
import { formatDateTime } from '@/domain/format';
import { hasPermission } from '@/domain/access';
import { qk } from '@/lib/queryKeys';

type ModalType = 'start' | 'return' | 'transfer' | 'addSign' | 'cc' | 'withdraw' | null;

const ARCHIVE_STATUS: Record<ArchiveInstance['status'], { label: string; tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger' }> = {
  PENDING: { label: '待处理', tone: 'neutral' },
  PROCESSING: { label: '审核中', tone: 'warning' },
  COMPLETED: { label: '已完成', tone: 'success' },
  WITHDRAWN: { label: '已撤回', tone: 'neutral' },
  FAILED: { label: '失败', tone: 'danger' },
};

export function ArchivePage() {
  const { id = '' } = useParams();
  const [searchParams] = useSearchParams();
  const taskId = searchParams.get('task');
  const queryClient = useQueryClient();
  const { me } = useAuth();
  const { success, error } = useToast();
  const [modal, setModal] = useState<ModalType>(null);
  const [archiveFiles, setArchiveFiles] = useState<FileRef[]>([]);
  const [remark, setRemark] = useState('');
  const [reason, setReason] = useState('');
  const [targetNodeKey, setTargetNodeKey] = useState('');
  const [targetUserId, setTargetUserId] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [position, setPosition] = useState<'BEFORE' | 'AFTER'>('AFTER');
  const [multiMode, setMultiMode] = useState<'ALL' | 'ANY'>('ALL');
  const [pending, setPending] = useState(false);

  const contractQuery = useQuery({ queryKey: qk.contract(id), queryFn: () => contractsApi.detail(id), enabled: Boolean(id) });
  const archivesQuery = useQuery({ queryKey: qk.archives(id), queryFn: () => archivesApi.list(id), enabled: Boolean(id) });
  const usersQuery = useQuery({ queryKey: ['meta', 'users'], queryFn: () => metaApi.users(), staleTime: 60000 });
  const contract = contractQuery.data;
  const instance = useMemo(() => {
    const list = archivesQuery.data ?? [];
    return list.find((item) => item.status === 'PROCESSING') ?? list[0] ?? null;
  }, [archivesQuery.data]);
  const currentTask = instance?.tasks.find((task) => task.id === taskId)
    ?? instance?.tasks.find((task) => task.assignee.id === me?.userId && task.status === 'PENDING')
    ?? instance?.tasks.find((task) => task.status === 'PENDING');
  const canHandle = Boolean(instance?.status === 'PROCESSING' && currentTask?.status === 'PENDING' && currentTask.assignee.id === me?.userId);
  const canStart = contract?.status === 'SIGN_COMPLETED' && hasPermission(me, 'archive:start');

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: qk.archives(id) });
    await queryClient.invalidateQueries({ queryKey: ['contract', id] });
    await queryClient.invalidateQueries({ queryKey: ['contracts'] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    await queryClient.invalidateQueries({ queryKey: ['taskCounts'] });
  };

  const run = async (fn: () => Promise<unknown>, message: string) => {
    setPending(true);
    try {
      await fn();
      await invalidate();
      success(message);
      return true;
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '操作失败');
      return false;
    } finally {
      setPending(false);
    }
  };

  const start = async () => {
    if (!contract) return;
    const files = archiveFiles.filter((file) => file.status === 'ACTIVE');
    if (files.length === 0) {
      error('请上传至少一个归档文件');
      return;
    }
    const ok = await run(() => archivesApi.start(contract.id, files, remark), '线上归档已发起');
    if (ok) { setModal(null); setArchiveFiles([]); setRemark(''); }
  };

  const approve = async () => {
    if (!instance || !currentTask) return;
    await run(() => archivesApi.approve(instance.id, currentTask.id), '归档审核已通过');
  };

  const retry = async () => {
    if (!instance) return;
    await run(() => archivesApi.retry(instance.id), '已重新发起归档');
  };

  const submitAction = async () => {
    if (!instance || !currentTask) return;
    if ((modal === 'return' || modal === 'withdraw') && reason.trim().length < 5) {
      error('原因至少填写 5 个字符');
      return;
    }
    let ok = false;
    if (modal === 'return') {
      ok = await run(() => archivesApi.returnTo(instance.id, currentTask.id, targetNodeKey, reason.trim()), '归档已退回');
    } else if (modal === 'transfer') {
      if (!targetUserId) { error('请选择转交对象'); return; }
      ok = await run(() => archivesApi.transfer(instance.id, currentTask.id, targetUserId, reason.trim() || '转交处理'), '归档任务已转交');
    } else if (modal === 'addSign') {
      if (selectedUserIds.length === 0) { error('请选择加签人'); return; }
      if (reason.trim().length < 2) { error('请填写加签说明'); return; }
      ok = await run(() => archivesApi.addSign(instance.id, currentTask.id, { position, userIds: selectedUserIds, multiMode, reason: reason.trim() }), '归档加签已提交');
    } else if (modal === 'cc') {
      if (selectedUserIds.length === 0) { error('请选择抄送人'); return; }
      ok = await run(() => archivesApi.cc(instance.id, currentTask.id, selectedUserIds), '抄送已发送');
    } else if (modal === 'withdraw') {
      ok = await run(() => archivesApi.withdraw(instance.id, reason.trim()), '归档已撤回');
    }
    if (ok) setModal(null);
  };

  if (contractQuery.isLoading) return <><PageHeader title="归档详情" /><DetailSkeleton /></>;
  if (contractQuery.error) return <><PageHeader title="归档详情" /><ErrorState error={contractQuery.error} onRetry={() => { void contractQuery.refetch(); }} /></>;
  if (!contract) return null;

  return (
    <>
      <PageHeader
        title={`${contract.name} · 归档`}
        breadcrumb={[{ label: '工作台', to: '/workbench' }, { label: '我的合同', to: '/contracts' }, { label: contract.contractNo, to: `/contracts/${contract.id}` }, { label: '归档' }]}
        description={instance ? `发起人 ${instance.startedBy.name} · ${formatDateTime(instance.startedAt)}` : '尚未发起归档'}
        meta={<><StatusBadge status={contract.status} reapprovalRequired={contract.reapprovalRequired} />{instance ? <Badge tone={ARCHIVE_STATUS[instance.status].tone}>{ARCHIVE_STATUS[instance.status].label}</Badge> : null}</>}
        actions={<><Link to={`/contracts/${contract.id}/compare`}><Button variant="secondary" icon={<GitCompareArrows className="h-4 w-4" aria-hidden="true" />}>合同比对</Button></Link><Link to={`/contracts/${contract.id}`}><Button variant="ghost">合同详情</Button></Link></>}
      />
      <PageBody>
        <AsyncBoundary loading={archivesQuery.isLoading} error={archivesQuery.error} onRetry={() => { void archivesQuery.refetch(); }} empty={!instance} emptyState={<EmptyState title="尚未发起归档" description="签署完成后可发起线上归档；电子归档回传为二期能力。" action={canStart ? <Button onClick={() => setModal('start')}>发起线上归档</Button> : undefined} />} skeleton={<DetailSkeleton />}>
          {instance ? (
            <div className="grid gap-4 xl:grid-cols-12">
              <div className="space-y-4 xl:col-span-8">
                <Card className="card-pad">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <KeyValue label="归档状态">{ARCHIVE_STATUS[instance.status].label}</KeyValue>
                    <KeyValue label="发起人">{instance.startedBy.name}</KeyValue>
                    <KeyValue label="发起时间">{formatDateTime(instance.startedAt)}</KeyValue>
                    <KeyValue label="失败重试次数">{instance.retryCount}</KeyValue>
                  </div>
                  {instance.failureReason ? <p className="mt-3 rounded-control border border-danger bg-danger-bg px-3 py-2 text-sm text-danger">失败原因：{instance.failureReason}</p> : null}
                  {instance.remark ? <p className="mt-2 text-sm text-ink-secondary">备注：{instance.remark}</p> : null}
                </Card>

                <SectionCard title="归档文件" description="归档完成后文件标记为不可变，不可删除或替换">
                  <ul className="divide-y divide-line rounded-control border border-line">
                    {instance.files.map((file) => (
                      <li key={file.id} className="flex flex-wrap items-center gap-2 px-3 py-2.5">
                        <FileText className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm text-ink">{file.name} {file.immutable ? <Badge tone="info">不可变</Badge> : null} {file.status === 'DELETED' ? <Badge tone="danger">已删除</Badge> : null}</p>
                          <p className="text-xs text-ink-secondary">{file.ext.toUpperCase()} · {file.uploadedBy.name} · {formatDateTime(file.uploadedAt)}</p>
                        </div>
                        <Button size="sm" variant="ghost" disabled={file.status === 'DELETED'} onClick={() => success('演示环境不提供真实文件下载')}>下载</Button>
                      </li>
                    ))}
                  </ul>
                </SectionCard>

                <SectionCard title="归档进程" description="加签、会签/或签、转交、退回与撤回均在进程留痕">
                  <ol className="space-y-3">
                    {instance.nodes.map((node, index) => (
                      <li key={node.key} className="flex gap-3">
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${node.status === 'COMPLETED' ? 'bg-success-bg text-success' : node.status === 'ACTIVE' ? 'bg-info-bg text-brand-700' : 'bg-neutral-bg text-ink-secondary'}`}>{index + 1}</span>
                        <div className="min-w-0 flex-1 rounded-control border border-line px-3 py-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-medium text-ink">{node.name}</p>
                            <Badge tone={node.status === 'COMPLETED' ? 'success' : node.status === 'ACTIVE' ? 'info' : 'neutral'}>{node.status === 'COMPLETED' ? '已完成' : node.status === 'ACTIVE' ? '进行中' : node.status === 'RETURNED' ? '已退回' : '等待'}</Badge>
                            <Badge tone="neutral">{node.multiMode === 'ALL' ? '会签' : '或签'}</Badge>
                            {node.addSignPosition ? <Badge tone="warning">{node.addSignPosition === 'BEFORE' ? '前加签' : '后加签'}</Badge> : null}
                          </div>
                          <p className="mt-1 text-xs text-ink-secondary">处理人：{node.assignees.map((user) => user.name).join('、')} · {node.enteredAt ? formatDateTime(node.enteredAt) : '尚未进入'}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </SectionCard>

                <SectionCard title="归档实例记录" description="历史实例只读；失败重试与撤回会保留记录">
                  <ul className="space-y-2">
                    {(archivesQuery.data ?? []).map((item) => (
                      <li key={item.id} className="rounded-control border border-line px-3 py-2 text-sm">
                        <p className="flex flex-wrap items-center gap-2">
                          <Badge tone={ARCHIVE_STATUS[item.status].tone}>{ARCHIVE_STATUS[item.status].label}</Badge>
                          <span className="text-xs text-ink-secondary">{formatDateTime(item.startedAt)} · {item.startedBy.name}</span>
                          {item.id === instance.id ? <Badge tone="info">当前</Badge> : null}
                        </p>
                        {item.failureReason ? <p className="mt-1 text-xs text-danger">失败原因：{item.failureReason}</p> : null}
                      </li>
                    ))}
                  </ul>
                </SectionCard>
              </div>

              <aside className="space-y-4 xl:col-span-4" aria-label="归档操作">
                <Card className="card-pad">
                  <h2 className="text-sm font-semibold text-ink">操作</h2>
                  <div className="mt-3 space-y-2">
                    {canStart ? <Button block onClick={() => setModal('start')} icon={<Archive className="h-4 w-4" aria-hidden="true" />}>发起线上归档</Button> : null}
                    {instance.status === 'FAILED' && contract.status === 'SIGN_COMPLETED' && hasPermission(me, 'archive:start') ? <Button block onClick={() => { void retry(); }} loading={pending} icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>失败重试</Button> : null}
                    {canHandle ? (
                      <>
                        <Button block onClick={() => { void approve(); }} loading={pending} icon={<Check className="h-4 w-4" aria-hidden="true" />}>归档通过</Button>
                        <div className="grid grid-cols-2 gap-2">
                          <Button variant="secondary" onClick={() => setModal('addSign')} icon={<UserPlus className="h-4 w-4" aria-hidden="true" />}>加签</Button>
                          <Button variant="secondary" onClick={() => setModal('cc')} icon={<Users className="h-4 w-4" aria-hidden="true" />}>抄送</Button>
                          <Button variant="secondary" onClick={() => setModal('transfer')} icon={<Send className="h-4 w-4" aria-hidden="true" />}>转交</Button>
                          <Button variant="secondary" onClick={() => setModal('return')} disabled={!(instance.allowedReturnTargets.length > 0)} disabledReason={instance.allowedReturnTargets.length === 0 ? '当前无可退回的前序节点' : undefined} icon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}>退回</Button>
                        </div>
                      </>
                    ) : null}
                    {instance.status === 'PROCESSING' && hasPermission(me, 'archive:withdraw') ? <Button block variant="ghost" onClick={() => { setReason(''); setModal('withdraw'); }}>撤回归档</Button> : null}
                  </div>
                  <p className="mt-3 text-xs text-ink-secondary">当前任务：{currentTask?.id ?? '无'} · {currentTask?.assignee.name ?? '—'}</p>
                </Card>
                <SectionCard title="说明">
                  <p className="text-sm text-ink-secondary">发起归档必须上传 Word/PDF；归档审核通过后合同进入“已归档”，可发起履约。电子归档/自动回传为二期能力，不提供入口。</p>
                </SectionCard>
              </aside>
            </div>
          ) : null}
        </AsyncBoundary>
      </PageBody>

      <Modal open={modal === 'start'} onClose={() => setModal(null)} title="发起线上归档" description="上传归档文件，提交后生成归档审核待办。" footer={<><Button variant="secondary" onClick={() => setModal(null)}>取消</Button><Button onClick={() => { void start(); }} loading={pending}>提交归档</Button></>}>
        <div className="space-y-3">
          <FileUploader label="归档文件" files={archiveFiles} onChange={setArchiveFiles} multiple required />
          <Textarea label="归档备注" value={remark} onChange={(event) => setRemark(event.target.value)} maxLength={300} />
        </div>
      </Modal>

      <Modal
        open={modal !== null && modal !== 'start'}
        onClose={() => setModal(null)}
        title={modal === 'return' ? '归档退回' : modal === 'transfer' ? '归档转交' : modal === 'addSign' ? '归档加签' : modal === 'cc' ? '归档抄送' : '撤回归档'}
        footer={<><Button variant="secondary" onClick={() => setModal(null)}>取消</Button><Button variant={modal === 'withdraw' ? 'danger' : 'primary'} onClick={() => { void submitAction(); }} loading={pending}>确认</Button></>}
      >
        <div className="space-y-3">
          {modal === 'return' ? <Select label="退回目标节点" required value={targetNodeKey} onChange={(event) => setTargetNodeKey(event.target.value)} options={(instance?.allowedReturnTargets ?? []).map((target) => ({ value: target.key, label: target.name }))} /> : null}
          {modal === 'transfer' ? (
            <>
              <Select label="转交对象" required value={targetUserId} onChange={(event) => setTargetUserId(event.target.value)} options={(usersQuery.data ?? []).filter((user) => user.id !== me?.userId).map((user) => ({ value: user.id, label: user.name }))} />
              <Input label="转交说明" value={reason} onChange={(event) => setReason(event.target.value)} />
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
                    <Checkbox key={user.id} label={user.name} checked={selectedUserIds.includes(user.id)} onChange={(event) => setSelectedUserIds((prev) => event.target.checked ? [...prev, user.id] : prev.filter((uid) => uid !== user.id))} />
                  ))}
                </div>
              </fieldset>
              <Input label="加签说明" required value={reason} onChange={(event) => setReason(event.target.value)} />
            </>
          ) : null}
          {modal === 'cc' ? (
            <fieldset>
              <legend className="field-label">抄送人</legend>
              <div className="space-y-2">
                {(usersQuery.data ?? []).filter((user) => user.id !== me?.userId).map((user) => (
                  <Checkbox key={user.id} label={user.name} checked={selectedUserIds.includes(user.id)} onChange={(event) => setSelectedUserIds((prev) => event.target.checked ? [...prev, user.id] : prev.filter((uid) => uid !== user.id))} />
                ))}
              </div>
            </fieldset>
          ) : null}
          {modal === 'return' || modal === 'withdraw' ? <Textarea label={modal === 'return' ? '退回原因' : '撤回原因'} required value={reason} onChange={(event) => setReason(event.target.value)} rows={3} hint="至少 5 个字符" /> : null}
        </div>
      </Modal>
    </>
  );
}
