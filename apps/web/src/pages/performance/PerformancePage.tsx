import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, Flag, GitCompareArrows, ListChecks } from 'lucide-react';
import Decimal from 'decimal.js';
import { ApiError, contractsApi, metaApi, performancesApi } from '@/api';
import type { PerformanceCase, PerformancePlan } from '@/api/types';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { PageBody, PageHeader } from '@/components/layout/Page';
import { Card, SectionCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, PlanStatusBadge, StatusBadge } from '@/components/ui/Badge';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { AmountInput, Input, Select, Textarea } from '@/components/ui/FormControls';
import { FileUploader } from '@/components/ui/FileUploader';
import { AsyncBoundary, DetailSkeleton, EmptyState, ErrorState } from '@/components/feedback/States';
import { calcAmounts, formatMoney, sumMoney, toRatioPercent } from '@/domain/money';
import { formatDate, formatDateTime } from '@/domain/format';
import { hasPermission } from '@/domain/access';
import { describeErrorText } from '@/domain/apiError';
import { qk } from '@/lib/queryKeys';
import type { FileRef } from '@/api/types';

interface RecordForm {
  actualAmount: string;
  completedDate: string;
  handlerId: string;
  remark: string;
  reason: string;
}

const EMPTY_RECORD: RecordForm = { actualAmount: '', completedDate: '2026-12-08', handlerId: 'u-wu', remark: '', reason: '' };

export function PerformancePage() {
  const { id = '' } = useParams();
  const queryClient = useQueryClient();
  const { me } = useAuth();
  const { success, error } = useToast();
  const [recordPlan, setRecordPlan] = useState<PerformancePlan | null>(null);
  const [recordForm, setRecordForm] = useState<RecordForm>(EMPTY_RECORD);
  const [recordErrors, setRecordErrors] = useState<Record<string, string>>({});
  const [recordFile, setRecordFile] = useState<FileRef[]>([]);
  const [recordsPlan, setRecordsPlan] = useState<PerformancePlan | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [completeTarget, setCompleteTarget] = useState<PerformancePlan | null>(null);
  const [batchOpen, setBatchOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [finishNote, setFinishNote] = useState('');
  const [startOpen, setStartOpen] = useState(false);
  const [performanceTypeId, setPerformanceTypeId] = useState('pt-1');
  const [pending, setPending] = useState(false);

  const contractQuery = useQuery({ queryKey: qk.contract(id), queryFn: () => contractsApi.detail(id), enabled: Boolean(id) });
  const performanceQuery = useQuery({ queryKey: qk.performance(id), queryFn: () => performancesApi.detail(id), enabled: Boolean(id), retry: false });
  const typesQuery = useQuery({ queryKey: ['meta', 'performance-types'], queryFn: () => metaApi.performanceTypes(), staleTime: 60000 });
  const usersQuery = useQuery({ queryKey: ['meta', 'users'], queryFn: () => metaApi.users(), staleTime: 60000 });
  const recordsQuery = useQuery({
    queryKey: ['performance', id, 'records', recordsPlan?.id],
    queryFn: () => performancesApi.records(recordsPlan?.id ?? ''),
    enabled: Boolean(recordsPlan),
  });

  const contract = contractQuery.data;
  const performanceCase: PerformanceCase | undefined = performanceQuery.data;

  const allPlans = performanceCase?.plans ?? [];
  const total = sumMoney(allPlans.map((plan) => plan.amount));
  const cumulative = sumMoney(allPlans.map((plan) => plan.cumulativeAmount));
  const totals = {
    total,
    cumulative,
    remaining: new Decimal(total).minus(cumulative).toFixed(2),
    ratio: new Decimal(total).gt(0) ? new Decimal(cumulative).div(total).toDecimalPlaces(4, Decimal.ROUND_HALF_UP).toFixed(4) : '0.0000',
    overdue: allPlans.filter((plan) => plan.overdue && plan.status !== 'COMPLETED').length,
  };

  const selectedPlans = (performanceCase?.plans ?? []).filter((plan) => selected.includes(plan.id));
  const recordAmounts = recordPlan ? calcAmounts(recordPlan.amount, recordPlan.taxRate) : { netAmount: '0.00', taxAmount: '0.00' };
  const newCumulative = recordPlan ? new Decimal(recordPlan.cumulativeAmount).plus(recordForm.actualAmount || 0) : new Decimal(0);
  const projectedRatio = recordPlan ? newCumulative.div(recordPlan.amount || 1).toDecimalPlaces(4, Decimal.ROUND_HALF_UP) : new Decimal(0);
  const partialReasonRequired = Boolean(recordPlan?.allowPartial && projectedRatio.lt(1) && projectedRatio.gt(0));

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: qk.performance(id) });
    await queryClient.invalidateQueries({ queryKey: ['contract', id] });
    await queryClient.invalidateQueries({ queryKey: ['contracts'] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    await queryClient.invalidateQueries({ queryKey: ['taskCounts'] });
  };

  const run = async (fn: () => Promise<unknown>, message: string): Promise<boolean> => {
    setPending(true);
    try {
      await fn();
      await invalidate();
      success(message);
      return true;
    } catch (cause) {
      error(describeErrorText(cause));
      return false;
    } finally {
      setPending(false);
    }
  };

  const openRecord = (plan: PerformancePlan) => {
    setRecordPlan(plan);
    setRecordForm({ ...EMPTY_RECORD, handlerId: me?.userId ?? 'u-wu' });
    setRecordErrors({});
    setRecordFile([]);
  };

  const submitRecord = async () => {
    if (!recordPlan) return;
    const errors: Record<string, string> = {};
    if (!/^\d+(\.\d{1,2})?$/.test(recordForm.actualAmount) || new Decimal(recordForm.actualAmount).lte(0)) errors.actualAmount = '请输入大于 0 的实际金额';
    if (!recordForm.completedDate) errors.completedDate = '请选择完成日期';
    if (!recordForm.handlerId) errors.handlerId = '请选择完成人';
    if (partialReasonRequired && recordForm.reason.trim().length < 2) errors.reason = '部分完成必须填写理由';
    if (Object.keys(errors).length > 0) {
      setRecordErrors(errors);
      return;
    }
    const ok = await run(
      () => performancesApi.record(recordPlan.id, {
        actualAmount: recordForm.actualAmount,
        declaredRatio: projectedRatio.toFixed(4),
        completedDate: recordForm.completedDate,
        handlerId: recordForm.handlerId,
        remark: recordForm.remark || undefined,
        reason: recordForm.reason || undefined,
        version: 1,
      }),
      '履约完成登记已提交',
    );
    if (ok) setRecordPlan(null);
  };

  const start = async () => {
    if (!contract) return;
    const ok = await run(() => performancesApi.start(contract.id, performanceTypeId), '履约已发起');
    if (ok) setStartOpen(false);
  };

  const complete = async () => {
    if (!completeTarget) return;
    const ok = await run(() => performancesApi.complete(completeTarget.id, '手动完成剩余金额'), '计划已标记完成');
    if (ok) setCompleteTarget(null);
  };

  const batchComplete = async () => {
    if (selectedPlans.length === 0) {
      error('请选择要完成的计划');
      return;
    }
    setPending(true);
    try {
      const result = await performancesApi.batchComplete(selectedPlans.map((plan) => plan.id), '批量完成');
      await invalidate();
      setBatchOpen(false);
      setSelected([]);
      if (result.failed.length > 0) {
        error(`批量完成：成功 ${result.success.length} 条，失败 ${result.failed.length} 条（${result.failed.map((item) => item.message).join('；')}）`);
      } else {
        success(`批量完成成功 ${result.success.length} 条`);
      }
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '批量完成失败');
    } finally {
      setPending(false);
    }
  };

  const finish = async () => {
    if (!contract) return;
    if (finishNote.trim().length < 2) {
      error('请填写结束说明');
      return;
    }
    const ok = await run(() => performancesApi.finish(contract.id, finishNote.trim()), '履约已结束');
    if (ok) setFinishOpen(false);
  };

  if (contractQuery.isLoading) return <><PageHeader title="履约详情" /><DetailSkeleton /></>;
  if (contractQuery.error) return <><PageHeader title="履约详情" /><ErrorState error={contractQuery.error} onRetry={() => { void contractQuery.refetch(); }} /></>;
  if (!contract) return null;

  const canFinish = contract.status === 'PERFORMING' && contract.createdBy.id === me?.userId && hasPermission(me, 'performance:finish');
  const canHandle = hasPermission(me, 'performance:handle') && contract.status === 'PERFORMING';

  return (
    <>
      <PageHeader
        title={`${contract.name} · 履约`}
        breadcrumb={[{ label: '工作台', to: '/workbench' }, { label: '我的合同', to: '/contracts' }, { label: contract.contractNo, to: `/contracts/${contract.id}` }, { label: '履约' }]}
        description={performanceCase ? `${performanceCase.performanceTypeName} · 开始于 ${formatDateTime(performanceCase.startedAt)}` : '尚未发起履约'}
        meta={<><StatusBadge status={contract.status} reapprovalRequired={contract.reapprovalRequired} />{performanceCase ? <Badge tone={performanceCase.status === 'ACTIVE' ? 'info' : 'success'}>{performanceCase.status === 'ACTIVE' ? '履约中' : '已完成'}</Badge> : null}</>}
        actions={<><Link to={`/contracts/${contract.id}/compare`}><Button variant="secondary" icon={<GitCompareArrows className="h-4 w-4" aria-hidden="true" />}>合同比对</Button></Link><Link to={`/contracts/${contract.id}`}><Button variant="ghost">合同详情</Button></Link></>}
      />
      <PageBody>
        <AsyncBoundary
          loading={performanceQuery.isLoading}
          error={performanceQuery.error && !(performanceQuery.error instanceof ApiError && performanceQuery.error.code === 'ERR-4040') ? performanceQuery.error : null}
          onRetry={() => { void performanceQuery.refetch(); }}
          empty={!performanceCase}
          emptyState={<EmptyState title="尚未发起履约" description="合同归档后可发起履约；请确保已维护履约计划。" icon={<Activity className="h-6 w-6" />} action={contract.status === 'ARCHIVED' && hasPermission(me, 'performance:start') ? <Button onClick={() => setStartOpen(true)}>发起履约</Button> : undefined} />}
          skeleton={<DetailSkeleton />}
        >
          {performanceCase ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Card className="card-pad"><p className="text-xs text-ink-secondary">计划总额</p><p className="mt-1 text-xl font-semibold tabular text-ink">¥{formatMoney(totals.total)}</p></Card>
                <Card className="card-pad"><p className="text-xs text-ink-secondary">累计完成</p><p className="mt-1 text-xl font-semibold tabular text-success">¥{formatMoney(totals.cumulative)}</p></Card>
                <Card className="card-pad"><p className="text-xs text-ink-secondary">剩余金额</p><p className="mt-1 text-xl font-semibold tabular text-ink">¥{formatMoney(totals.remaining)}</p></Card>
                <Card className="card-pad"><p className="text-xs text-ink-secondary">超期计划</p><p className="mt-1 text-xl font-semibold tabular text-danger">{totals.overdue} 条</p></Card>
              </div>
              <Card className="card-pad">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-ink">整体完成进度</h2>
                  <span className="text-sm tabular text-ink">{toRatioPercent(totals.ratio)}</span>
                </div>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-subtle" role="progressbar" aria-valuenow={Number(totals.ratio) * 100} aria-valuemin={0} aria-valuemax={100} aria-label="履约完成进度">
                  <div className="h-full rounded-full bg-brand-700 transition-all duration-200" style={{ width: `${Math.min(100, Number(totals.ratio) * 100)}%` }} />
                </div>
                <p className="mt-2 text-xs text-ink-secondary">付款审批为二期能力，当前一期登记直接生效；不生成付款审批任务。</p>
              </Card>

              <SectionCard
                title="履约计划"
                description="金额含税，不含税与税额按税率计算；累计完成不得超过计划金额"
                actions={(
                  <>
                    {canHandle ? <Button size="sm" variant="secondary" onClick={() => setBatchOpen(true)} disabled={selected.length === 0} disabledReason={selected.length === 0 ? '请先勾选计划' : undefined} icon={<ListChecks className="h-4 w-4" aria-hidden="true" />}>批量完成（{selected.length}）</Button> : null}
                    {canFinish ? <Button size="sm" onClick={() => setFinishOpen(true)} icon={<Flag className="h-4 w-4" aria-hidden="true" />}>结束履约</Button> : null}
                  </>
                )}
              >
                <div className="table-wrap">
                  <table className="table-base min-w-[1020px]">
                    <caption>履约计划列表</caption>
                    <thead>
                      <tr>
                        <th scope="col" className="w-8">
                          <input type="checkbox" aria-label="全选计划" checked={selected.length === performanceCase.plans.length && performanceCase.plans.length > 0} onChange={(event) => setSelected(event.target.checked ? performanceCase.plans.map((plan) => plan.id) : [])} />
                        </th>
                        <th scope="col">计划名称</th>
                        <th scope="col" className="text-right">含税金额</th>
                        <th scope="col" className="text-right">税率</th>
                        <th scope="col" className="text-right">不含税 / 税额</th>
                        <th scope="col" className="text-right">累计完成</th>
                        <th scope="col" className="text-right">累计比例</th>
                        <th scope="col">状态</th>
                        <th scope="col">到期日</th>
                        <th scope="col">负责人</th>
                        <th scope="col" className="text-right">操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {performanceCase.plans.map((plan) => (
                        <tr key={plan.id}>
                          <td><input type="checkbox" aria-label={`选择 ${plan.name}`} disabled={plan.status === 'COMPLETED'} checked={selected.includes(plan.id)} onChange={(event) => setSelected((prev) => event.target.checked ? [...prev, plan.id] : prev.filter((item) => item !== plan.id))} /></td>
                          <td className="font-medium text-ink">{plan.name}<span className="ml-1 text-xs text-ink-secondary">{plan.allowPartial ? '可部分' : '需全量'}</span></td>
                          <td className="text-right tabular">¥{formatMoney(plan.amount)}</td>
                          <td className="text-right tabular">{toRatioPercent(plan.taxRate)}</td>
                          <td className="text-right tabular text-xs">{formatMoney(plan.netAmount)} / {formatMoney(plan.taxAmount)}</td>
                          <td className="text-right tabular">¥{formatMoney(plan.cumulativeAmount)}</td>
                          <td className="text-right tabular">{toRatioPercent(plan.cumulativeRatio)}</td>
                          <td>
                            <div className="flex flex-col gap-1">
                              <PlanStatusBadge status={plan.overdue && plan.status !== 'COMPLETED' ? 'OVERDUE' : plan.status} />
                              {plan.overdue && plan.status !== 'COMPLETED' ? <span className="text-[11px] text-danger">到期 {formatDate(plan.dueDate)}</span> : null}
                            </div>
                          </td>
                          <td className="text-xs text-ink-secondary">{formatDate(plan.dueDate)}</td>
                          <td>{plan.owner.name}</td>
                          <td className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button size="sm" variant="ghost" onClick={() => setRecordsPlan(plan)}>记录</Button>
                              {canHandle && plan.status !== 'COMPLETED' ? <Button size="sm" variant="secondary" onClick={() => openRecord(plan)}>登记</Button> : null}
                              {canHandle && plan.status !== 'COMPLETED' ? <Button size="sm" variant="ghost" onClick={() => setCompleteTarget(plan)}>完成</Button> : null}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </SectionCard>

              {performanceCase.finishNote ? (
                <Card className="card-pad">
                  <h2 className="text-sm font-semibold text-ink">结束说明</h2>
                  <p className="mt-1 text-sm text-ink-secondary">{performanceCase.finishNote}</p>
                  <p className="text-xs text-ink-secondary">完成时间：{formatDateTime(performanceCase.finishedAt)}</p>
                </Card>
              ) : null}
            </div>
          ) : null}
        </AsyncBoundary>
      </PageBody>

      <Modal open={Boolean(recordPlan)} onClose={() => setRecordPlan(null)} title="完成登记" description={recordPlan ? `${recordPlan.name} · 计划金额 ¥${formatMoney(recordPlan.amount)}` : ''} footer={<><Button variant="secondary" onClick={() => setRecordPlan(null)}>取消</Button><Button onClick={() => { void submitRecord(); }} loading={pending}>提交登记</Button></>}>
        {recordPlan ? (
          <div className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              <AmountInput label="实际金额" required suffix="元" value={recordForm.actualAmount} onChange={(value) => { setRecordForm((prev) => ({ ...prev, actualAmount: value })); setRecordErrors((prev) => ({ ...prev, actualAmount: '', reason: '' })); }} error={recordErrors.actualAmount} />
              <Input label="申报比例（自动计算）" value={toRatioPercent(projectedRatio.toFixed(4))} readOnly disabled />
              <Input label="完成日期" type="date" required value={recordForm.completedDate} onChange={(event) => setRecordForm((prev) => ({ ...prev, completedDate: event.target.value }))} error={recordErrors.completedDate} />
              <Select label="完成人" required value={recordForm.handlerId} onChange={(event) => setRecordForm((prev) => ({ ...prev, handlerId: event.target.value }))} options={(usersQuery.data ?? []).map((user) => ({ value: user.id, label: user.name }))} error={recordErrors.handlerId} />
              <Input label="差价（只读）" value={`¥${new Decimal(recordPlan.amount).minus(newCumulative).toFixed(2)}`} readOnly disabled />
              <Input label="计划不含税 / 税额" value={`${formatMoney(recordAmounts.netAmount)} / ${formatMoney(recordAmounts.taxAmount)}`} readOnly disabled />
              <Textarea label="备注" value={recordForm.remark} onChange={(event) => setRecordForm((prev) => ({ ...prev, remark: event.target.value }))} containerClassName="md:col-span-2" maxLength={300} />
              {partialReasonRequired ? <Textarea label="部分完成理由" required value={recordForm.reason} onChange={(event) => { setRecordForm((prev) => ({ ...prev, reason: event.target.value })); setRecordErrors((prev) => ({ ...prev, reason: '' })); }} error={recordErrors.reason} containerClassName="md:col-span-2" hint="允许部分完成且本次累计不足 100% 时必须填写" /> : null}
              {recordPlan.allowPartial === false && projectedRatio.lt(1) ? <p className="rounded-control border border-danger bg-danger-bg px-3 py-2 text-sm text-danger md:col-span-2">该履约类型未开启部分完成：本次登记必须累计达到 100%，系统不会自动截断。</p> : null}
              <div className="md:col-span-2"><FileUploader label="附件（可选）" files={recordFile} onChange={setRecordFile} multiple={false} hint="仅 Word/PDF，演示环境仅登记元数据" /></div>
            </div>
            <p className="text-xs text-ink-secondary">提交后累计金额更新；累计达到 100% 自动完成，超额将被阻断。</p>
          </div>
        ) : null}
      </Modal>

      <Modal open={Boolean(recordsPlan)} onClose={() => setRecordsPlan(null)} title={`完成记录 · ${recordsPlan?.name ?? ''}`} footer={<Button variant="secondary" onClick={() => setRecordsPlan(null)}>关闭</Button>}>
        <AsyncBoundary loading={recordsQuery.isLoading} error={recordsQuery.error} onRetry={() => { void recordsQuery.refetch(); }} empty={(recordsQuery.data?.length ?? 0) === 0} emptyState={<EmptyState title="暂无完成记录" description="完成登记后记录会保留并可用于审计。" />}>
          <ul className="space-y-2">
            {(recordsQuery.data ?? []).map((record) => (
              <li key={record.id} className="rounded-control border border-line px-3 py-2 text-sm">
                <p className="flex flex-wrap items-center gap-2"><span className="font-medium text-ink">¥{formatMoney(record.actualAmount)}</span><Badge tone={record.type === 'MANUAL_COMPLETE' ? 'warning' : 'info'}>{record.type === 'MANUAL_COMPLETE' ? '手动完成' : record.type === 'REVERSE' ? '冲正' : '正常登记'}</Badge><span className="text-xs text-ink-secondary">{formatDate(record.completedDate)} · {record.handler.name}</span></p>
                {record.reason ? <p className="mt-1 text-xs text-ink-secondary">理由：{record.reason}</p> : null}
                {record.remark ? <p className="text-xs text-ink-secondary">备注：{record.remark}</p> : null}
              </li>
            ))}
          </ul>
        </AsyncBoundary>
      </Modal>

      <ConfirmDialog open={Boolean(completeTarget)} onClose={() => setCompleteTarget(null)} title="单项完成" description={`将计划「${completeTarget?.name ?? ''}」的剩余金额登记为手动完成，是否继续？`} confirmLabel="确认完成" tone="primary" onConfirm={() => { void complete(); }} />

      <ConfirmDialog open={batchOpen} onClose={() => setBatchOpen(false)} title="批量完成" description={`将选中的 ${selected.length} 条未完成计划标记为完成；已完成的计划会被跳过并说明。`} confirmLabel="批量完成" tone="primary" onConfirm={() => { void batchComplete(); }} />

      <Modal open={finishOpen} onClose={() => setFinishOpen(false)} title="结束履约" description="仅起草人可结束；存在未完成计划或结束说明为空时将被阻断。" footer={<><Button variant="secondary" onClick={() => setFinishOpen(false)}>取消</Button><Button onClick={() => { void finish(); }} loading={pending} icon={<Flag className="h-4 w-4" aria-hidden="true" />}>确认结束</Button></>}>
        <Textarea label="结束说明" required value={finishNote} onChange={(event) => setFinishNote(event.target.value)} rows={4} hint="说明履约完成情况与遗留事项，至少 2 个字符" />
        {(performanceCase?.plans.filter((plan) => plan.status !== 'COMPLETED').length ?? 0) > 0 ? <p className="mt-2 rounded-control border border-warning bg-warning-bg px-3 py-2 text-sm text-warning">仍有未完成计划：{performanceCase?.plans.filter((plan) => plan.status !== 'COMPLETED').map((plan) => plan.name).join('、')}。系统不允许强行结束。</p> : null}
      </Modal>

      <Modal open={startOpen} onClose={() => setStartOpen(false)} title="发起履约" description="选择履约类型；一期不生成付款审批任务。" footer={<><Button variant="secondary" onClick={() => setStartOpen(false)}>取消</Button><Button onClick={() => { void start(); }} loading={pending}>确认发起</Button></>}>
        <Select label="履约类型" required value={performanceTypeId} onChange={(event) => setPerformanceTypeId(event.target.value)} options={(typesQuery.data ?? []).map((type) => ({ value: type.id, label: `${type.name}${type.defaultType ? '（默认）' : ''}` }))} />
        <p className="mt-3 text-xs text-ink-secondary">履约计划来自合同起草阶段；发起后将按计划生成待办。</p>
      </Modal>
    </>
  );
}
