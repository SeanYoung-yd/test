import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, FileSignature, GitCompareArrows, PenLine, RotateCcw, Stamp, X } from 'lucide-react';
import { contractsApi, metaApi, signsApi } from '@/api';
import type { FileRef, SealRegistration, SignInstance } from '@/api/types';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { PageBody, PageHeader, KeyValue } from '@/components/layout/Page';
import { Card, SectionCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { FileUploader } from '@/components/ui/FileUploader';
import { Input, Select, Textarea } from '@/components/ui/FormControls';
import { AsyncBoundary, DetailSkeleton, EmptyState, ErrorState } from '@/components/feedback/States';
import { formatDate, formatDateTime } from '@/domain/format';
import { hasPermission } from '@/domain/access';
import { describeErrorText } from '@/domain/apiError';
import { qk } from '@/lib/queryKeys';

const SEAL_LABELS = { CONTRACT_SEAL: '合同章', LEGAL_SEAL: '法人章', FINANCE_SEAL: '财务章' } as const;

export function SignPage() {
  const { id = '' } = useParams();
  const [searchParams] = useSearchParams();
  const taskId = searchParams.get('task');
  const queryClient = useQueryClient();
  const { me } = useAuth();
  const { success, error } = useToast();
  const [startOpen, setStartOpen] = useState(false);
  const [handlerId, setHandlerId] = useState('u-he');
  const [sealOpen, setSealOpen] = useState(false);
  const [seal, setSeal] = useState<SealRegistration>({ sealDate: '2026-12-08', sealType: 'CONTRACT_SEAL', copies: 2, handler: { id: 'u-he', name: '何静', orgId: 'org-admin' } });
  const [sealFile, setSealFile] = useState<FileRef[]>([]);
  const [sealError, setSealError] = useState<Record<string, string>>({});
  const [actionModal, setActionModal] = useState<'reject' | 'return' | 'withdraw' | null>(null);
  const [reason, setReason] = useState('');
  const [targetNodeKey, setTargetNodeKey] = useState('');
  const [actionError, setActionError] = useState('');
  const [pending, setPending] = useState(false);

  const contractQuery = useQuery({ queryKey: qk.contract(id), queryFn: () => contractsApi.detail(id), enabled: Boolean(id) });
  const signsQuery = useQuery({ queryKey: qk.signs(id), queryFn: () => signsApi.list(id), enabled: Boolean(id) });
  const usersQuery = useQuery({ queryKey: ['meta', 'users'], queryFn: () => metaApi.users(), staleTime: 60000 });

  const contract = contractQuery.data;
  const instance: SignInstance | null = useMemo(() => {
    const list = signsQuery.data ?? [];
    return list.find((item) => item.status === 'PENDING' || item.status === 'SIGNING') ?? [...list].sort((a, b) => b.roundNo - a.roundNo)[0] ?? null;
  }, [signsQuery.data]);
  const activeNode = instance?.nodes.find((node) => node.status === 'ACTIVE');
  const currentTask = instance?.tasks.find((task) => task.id === taskId)
    ?? instance?.tasks.find((task) => task.assignee.id === me?.userId && task.status === 'PENDING')
    ?? instance?.tasks.find((task) => task.status === 'PENDING');
  const isAssignee = Boolean(currentTask && currentTask.assignee.id === me?.userId && currentTask.status === 'PENDING');
  const canHandle = Boolean(isAssignee && instance && (instance.status === 'PENDING' || instance.status === 'SIGNING'));

  useEffect(() => {
    if (activeNode?.assignee) {
      setSeal((prev) => ({ ...prev, handler: activeNode.assignee as typeof prev.handler }));
    }
    if (activeNode && instance) {
      const targets = instance.nodes.filter((node) => node.seq < activeNode.seq);
      if (targets.length > 0) setTargetNodeKey(targets[targets.length - 1].key);
    }
  }, [activeNode, instance]);

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: qk.signs(id) });
    await queryClient.invalidateQueries({ queryKey: ['contract', id] });
    await queryClient.invalidateQueries({ queryKey: ['contracts'] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    await queryClient.invalidateQueries({ queryKey: ['taskCounts'] });
  };

  const run = async (_key: string, fn: () => Promise<unknown>, message: string) => {
    setPending(true);
    setActionError('');
    try {
      await fn();
      await invalidate();
      success(message);
      return true;
    } catch (cause) {
      const text = describeErrorText(cause);
      setActionError(text);
      error(text);
      return false;
    } finally {
      setPending(false);
    }
  };

  const start = async () => {
    if (!contract) return;
    const ok = await run('start', () => signsApi.start(contract.id, handlerId), '线下签署已发起');
    if (ok) setStartOpen(false);
  };

  const startHandle = async () => {
    if (!instance) return;
    await run('handle', () => signsApi.handleStart(instance.id), '已开始办理签署');
  };

  const submitSeal = async () => {
    if (!instance) return;
    const errors: Record<string, string> = {};
    if (!seal.sealDate) errors.sealDate = '请选择用印日期';
    if (!Number.isInteger(Number(seal.copies)) || Number(seal.copies) < 1 || Number(seal.copies) > 99) errors.copies = '份数须为 1–99 的整数';
    if (Object.keys(errors).length > 0) {
      setSealError(errors);
      return;
    }
    const ok = await run('seal', () => signsApi.seal(instance.id, { ...seal, file: sealFile[0] }), '用印登记已确认，请进行签署确认');
    if (ok) {
      setSealOpen(false);
      setSealFile([]);
    }
  };

  const confirmSign = async () => {
    if (!instance) return;
    await run('confirm', () => signsApi.confirm(instance.id), '签署确认完成，合同进入签署完成');
  };

  const submitAction = async () => {
    if (!instance || !currentTask) return;
    if (reason.trim().length < 5) {
      error('原因至少填写 5 个字符');
      return;
    }
    if (actionModal === 'reject') {
      const ok = await run('reject', () => signsApi.reject(instance.id, currentTask.id, reason.trim()), '已拒绝签署，合同回到待签署');
      if (ok) setActionModal(null);
    } else if (actionModal === 'return') {
      if (!targetNodeKey) {
        error('请选择签署阶段内的前序节点');
        return;
      }
      const ok = await run('return', () => signsApi.returnTo(instance.id, currentTask.id, targetNodeKey, reason.trim()), '已退回签署阶段内前序节点');
      if (ok) setActionModal(null);
    } else if (actionModal === 'withdraw') {
      const ok = await run('withdraw', () => signsApi.withdraw(instance.id, reason.trim()), '签署已撤回');
      if (ok) setActionModal(null);
    }
  };

  if (contractQuery.isLoading) return <><PageHeader title="签署详情" /><DetailSkeleton /></>;
  if (contractQuery.error) return <><PageHeader title="签署详情" /><ErrorState error={contractQuery.error} onRetry={() => { void contractQuery.refetch(); }} /></>;
  if (!contract) return null;

  const canWithdraw = Boolean(instance && (instance.status === 'PENDING' || instance.status === 'SIGNING') && hasPermission(me, 'sign:withdraw') && (instance.startedBy.id === me?.userId || hasPermission(me, 'sign:withdraw:proxy')));

  return (
    <>
      <PageHeader
        title={`${contract.name} · 签署`}
        breadcrumb={[{ label: '工作台', to: '/workbench' }, { label: '我的合同', to: '/contracts' }, { label: contract.contractNo, to: `/contracts/${contract.id}` }, { label: '签署' }]}
        description={instance ? `第 ${instance.roundNo} 轮 · 线下签署 · 申请人 ${instance.startedBy.name}` : '尚未发起签署'}
        meta={<><StatusBadge status={contract.status} reapprovalRequired={contract.reapprovalRequired} />{instance ? <Badge tone={instance.status === 'COMPLETED' ? 'success' : instance.status === 'REJECTED' ? 'danger' : instance.status === 'WITHDRAWN' ? 'neutral' : 'warning'}>{instance.status === 'PENDING' ? '待办理' : instance.status === 'SIGNING' ? '办理中' : instance.status === 'COMPLETED' ? '已完成' : instance.status === 'REJECTED' ? '已拒绝' : '已撤回'}</Badge> : null}</>}
        actions={<><Link to={`/contracts/${contract.id}/compare`}><Button variant="secondary" icon={<GitCompareArrows className="h-4 w-4" aria-hidden="true" />}>合同比对</Button></Link><Link to={`/contracts/${contract.id}`}><Button variant="ghost">合同详情</Button></Link></>}
      />
      <PageBody>
        <AsyncBoundary loading={signsQuery.isLoading} error={signsQuery.error} onRetry={() => { void signsQuery.refetch(); }} empty={!instance} emptyState={<EmptyState title="尚未发起签署" description="审批通过后可发起线下签署；一期不提供电子签入口。" action={contract.status === 'APPROVAL_COMPLETED' ? <Button onClick={() => setStartOpen(true)}>发起线下签署</Button> : undefined} />} skeleton={<DetailSkeleton />}>
          {instance ? (
            <div className="grid gap-4 xl:grid-cols-12">
              <div className="space-y-4 xl:col-span-8">
                <Card className="card-pad">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <KeyValue label="签署轮次">第 {instance.roundNo} 轮</KeyValue>
                    <KeyValue label="签署方式">线下签署</KeyValue>
                    <KeyValue label="申请人">{instance.startedBy.name}</KeyValue>
                    <KeyValue label="发起时间">{formatDateTime(instance.startedAt)}</KeyValue>
                  </div>
                  {instance.rejectReason ? <p className="mt-3 rounded-control border border-danger bg-danger-bg px-3 py-2 text-sm text-danger">拒绝原因：{instance.rejectReason}</p> : null}
                  {instance.withdrawReason ? <p className="mt-3 rounded-control border border-line bg-subtle px-3 py-2 text-sm text-ink-secondary">撤回原因：{instance.withdrawReason}{instance.withdrawActor ? ` · 操作人 ${instance.withdrawActor.name}` : ''}</p> : null}
                </Card>

                <SectionCard title="签署进程" description="阶段内退回只允许前序节点，不出现评审/审批节点">
                  <ol className="space-y-3">
                    {instance.nodes.map((node, index) => (
                      <li key={node.key} className="flex gap-3">
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${node.status === 'COMPLETED' ? 'bg-success-bg text-success' : node.status === 'ACTIVE' ? 'bg-info-bg text-brand-700' : 'bg-neutral-bg text-ink-secondary'}`}>{index + 1}</span>
                        <div className="min-w-0 flex-1 rounded-control border border-line px-3 py-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-medium text-ink">{node.name}</p>
                            <Badge tone={node.status === 'COMPLETED' ? 'success' : node.status === 'ACTIVE' ? 'info' : 'neutral'}>{node.status === 'COMPLETED' ? '已完成' : node.status === 'ACTIVE' ? '进行中' : node.status === 'RETURNED' ? '已退回' : '等待'}</Badge>
                          </div>
                          <p className="mt-1 text-xs text-ink-secondary">处理人：{node.assignee?.name ?? '—'} · {node.enteredAt ? formatDateTime(node.enteredAt) : '尚未进入'}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </SectionCard>

                <SectionCard title="用印登记" description="用印日期、印章类型、份数、经办人与备注">
                  {instance.seal ? (
                    <dl className="grid gap-2 md:grid-cols-2">
                      <KeyValue label="用印日期">{formatDate(instance.seal.sealDate)}</KeyValue>
                      <KeyValue label="印章类型">{SEAL_LABELS[instance.seal.sealType]}</KeyValue>
                      <KeyValue label="份数">{instance.seal.copies} 份</KeyValue>
                      <KeyValue label="经办人">{instance.seal.handler.name}</KeyValue>
                      <KeyValue label="备注" className="md:col-span-2">{instance.seal.remark ?? '—'}</KeyValue>
                    </dl>
                  ) : <p className="text-sm text-ink-secondary">尚未完成用印登记。签署阶段当前处理人可填写并确认。</p>}
                </SectionCard>

                <SectionCard title="签署实例记录" description="历史实例只读；拒绝/撤回后重提会生成新轮次并关联旧实例">
                  <ul className="space-y-2">
                    {(signsQuery.data ?? []).map((item) => (
                      <li key={item.id} className="rounded-control border border-line px-3 py-2 text-sm">
                        <p className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-ink">第 {item.roundNo} 轮</span>
                          <Badge tone={item.status === 'COMPLETED' ? 'success' : item.status === 'REJECTED' ? 'danger' : item.status === 'WITHDRAWN' ? 'neutral' : 'warning'}>{item.status === 'PENDING' ? '待办理' : item.status === 'SIGNING' ? '办理中' : item.status === 'COMPLETED' ? '已完成' : item.status === 'REJECTED' ? '已拒绝' : '已撤回'}</Badge>
                          <span className="text-xs text-ink-secondary">{formatDateTime(item.startedAt)} · {item.startedBy.name}</span>
                          {item.id === instance.id ? <Badge tone="info">当前</Badge> : null}
                        </p>
                        {item.rejectReason ? <p className="mt-1 text-xs text-danger">拒绝原因：{item.rejectReason}</p> : null}
                        {item.withdrawReason ? <p className="mt-1 text-xs text-ink-secondary">撤回原因：{item.withdrawReason}</p> : null}
                      </li>
                    ))}
                  </ul>
                </SectionCard>
              </div>

              <aside className="space-y-4 xl:col-span-4" aria-label="签署操作">
                <Card className="card-pad">
                  <h2 className="text-sm font-semibold text-ink">操作</h2>
                  {actionError ? <p className="mt-3 rounded-control border border-danger bg-danger-bg px-3 py-2 text-xs text-danger" role="alert">{actionError}</p> : null}
                  <div className="mt-3 space-y-2">
                    {instance.status === 'PENDING' && canHandle ? <Button block onClick={() => { void startHandle(); }} loading={pending} icon={<PenLine className="h-4 w-4" aria-hidden="true" />}>开始办理</Button> : null}
                    {instance.status === 'SIGNING' && canHandle && activeNode?.name === '用印登记' ? <Button block onClick={() => setSealOpen(true)} icon={<Stamp className="h-4 w-4" aria-hidden="true" />}>用印登记确认</Button> : null}
                    {instance.status === 'SIGNING' && canHandle && activeNode?.name === '签署确认' ? <Button block onClick={() => { void confirmSign(); }} loading={pending} icon={<Stamp className="h-4 w-4" aria-hidden="true" />}>签署确认（完成签署）</Button> : null}
                    {(instance.status === 'PENDING' || instance.status === 'SIGNING') && canHandle ? (
                      <>
                        <Button block variant="danger" onClick={() => setActionModal('reject')} icon={<X className="h-4 w-4" aria-hidden="true" />}>拒绝签署</Button>
                        <Button block variant="secondary" onClick={() => setActionModal('return')} disabled={!(instance.allowedReturnTargets.length > 0)} disabledReason={instance.allowedReturnTargets.length === 0 ? '当前无可退回的签署阶段内前序节点' : undefined} icon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}>节点退回</Button>
                      </>
                    ) : null}
                    {canWithdraw ? <Button block variant="ghost" onClick={() => { setReason(''); setActionModal('withdraw'); }}>撤回签署（含代撤）</Button> : null}
                    {contract.status === 'APPROVAL_COMPLETED' ? <Button block onClick={() => setStartOpen(true)} icon={<FileSignature className="h-4 w-4" aria-hidden="true" />}>发起线下签署</Button> : null}
                    {contract.status === 'PENDING_SIGN' && instance && (instance.status === 'REJECTED' || instance.status === 'WITHDRAWN') ? <Button block onClick={() => setStartOpen(true)}>重新发起签署</Button> : null}
                    <div className="flex items-center gap-2 rounded-control border border-line bg-subtle px-3 py-2 text-xs text-ink-secondary">
                      <Archive className="h-4 w-4" aria-hidden="true" />电子签（二期未开放）
                      <Badge tone="neutral" className="ml-auto">禁用</Badge>
                    </div>
                  </div>
                </Card>
                <SectionCard title="用印与签署确认说明">
                  <p className="text-sm text-ink-secondary">一期仅支持线下签署。用印登记只提交一次，保存用印信息后流转到“签署确认”；由当前处理人执行签署确认后才进入“签署完成”。</p>
                  <p className="mt-2 text-sm text-ink-secondary">拒绝、撤回、阶段内退回均必须填写原因；退回目标只能是签署阶段内前序节点。</p>
                  <p className="mt-2 text-xs text-ink-secondary">当前节点：{activeNode?.name ?? '无'} · 当前任务：{currentTask?.id ?? '无'} · 处理人：{currentTask?.assignee.name ?? '—'}</p>
                </SectionCard>
              </aside>
            </div>
          ) : null}
        </AsyncBoundary>
      </PageBody>

      <Modal open={startOpen} onClose={() => setStartOpen(false)} title={contract.status === 'PENDING_SIGN' ? '重新发起签署' : '发起线下签署'} description="一期仅支持线下签署；电子签二期未开放。" footer={<><Button variant="secondary" onClick={() => setStartOpen(false)}>取消</Button><Button onClick={() => { void start(); }} loading={pending}>确认发起</Button></>}>
        <div className="space-y-3">
          <Select label="签署负责人" required value={handlerId} onChange={(event) => setHandlerId(event.target.value)} options={(usersQuery.data ?? []).map((user) => ({ value: user.id, label: `${user.name}${user.title ? ` · ${user.title}` : ''}` }))} />
          <div className="flex items-center gap-2 rounded-control border border-line bg-subtle px-3 py-2 text-sm text-ink-secondary"><PenLine className="h-4 w-4" aria-hidden="true" />电子签（二期未开放）<Badge tone="neutral" className="ml-auto">禁用</Badge></div>
        </div>
      </Modal>

      <Modal open={sealOpen} onClose={() => setSealOpen(false)} title="用印登记" description="用印信息只提交一次；确认后流转到“签署确认”节点，不再重复填写用印表单。" footer={<><Button variant="secondary" onClick={() => setSealOpen(false)}>取消</Button><Button onClick={() => { void submitSeal(); }} loading={pending}>确认用印</Button></>}>
        <div className="grid gap-3 md:grid-cols-2">
          <Input label="用印日期" type="date" required value={seal.sealDate} onChange={(event) => setSeal((prev) => ({ ...prev, sealDate: event.target.value }))} error={sealError.sealDate} />
          <Select label="印章类型" required value={seal.sealType} onChange={(event) => setSeal((prev) => ({ ...prev, sealType: event.target.value as SealRegistration['sealType'] }))} options={[{ value: 'CONTRACT_SEAL', label: '合同章' }, { value: 'LEGAL_SEAL', label: '法人章' }, { value: 'FINANCE_SEAL', label: '财务章' }]} />
          <Input label="份数" type="number" required min={1} max={99} value={String(seal.copies)} onChange={(event) => setSeal((prev) => ({ ...prev, copies: Number(event.target.value) }))} error={sealError.copies} />
          <Input label="经办人" value={seal.handler.name} readOnly disabled />
          <Textarea label="备注" value={seal.remark ?? ''} onChange={(event) => setSeal((prev) => ({ ...prev, remark: event.target.value }))} containerClassName="md:col-span-2" maxLength={300} />
          <div className="md:col-span-2"><FileUploader label="签署文件（可选）" files={sealFile} onChange={setSealFile} multiple={false} /></div>
        </div>
      </Modal>

      <Modal
        open={actionModal !== null}
        onClose={() => setActionModal(null)}
        title={actionModal === 'reject' ? '拒绝签署' : actionModal === 'return' ? '签署阶段内退回' : '撤回签署'}
        description={actionModal === 'return' ? '仅可退回签署阶段内前序节点，不出现评审/审批节点。' : undefined}
        footer={<><Button variant="secondary" onClick={() => setActionModal(null)}>取消</Button><Button variant={actionModal === 'reject' ? 'danger' : 'primary'} onClick={() => { void submitAction(); }} loading={pending}>确认</Button></>}
      >
        <div className="space-y-3">
          {actionModal === 'return' ? (
            <Select label="退回目标节点" required value={targetNodeKey} onChange={(event) => setTargetNodeKey(event.target.value)} options={(instance?.allowedReturnTargets ?? instance?.nodes.filter((node) => node.seq < (activeNode?.seq ?? 0)).map((node) => ({ key: node.key, name: node.name })) ?? []).map((target) => ({ value: target.key, label: target.name }))} />
          ) : null}
          <Textarea label={actionModal === 'reject' ? '拒绝原因' : actionModal === 'return' ? '退回原因' : '撤回原因'} required value={reason} onChange={(event) => setReason(event.target.value)} rows={3} maxLength={500} hint="至少 5 个字符" />
        </div>
      </Modal>
    </>
  );
}
