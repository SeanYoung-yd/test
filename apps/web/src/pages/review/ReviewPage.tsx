import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCheck, FileText, GitCompareArrows, MessageSquare, RefreshCw, Send, Users } from 'lucide-react';
import { reviewsApi, contractsApi, metaApi } from '@/api';
import type { ReviewConclusion, ReviewOpinion } from '@/api/types';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { PageBody, PageHeader, KeyValue } from '@/components/layout/Page';
import { Card, SectionCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { Select, Textarea, Checkbox } from '@/components/ui/FormControls';
import { Modal } from '@/components/ui/Modal';
import { AsyncBoundary, DetailSkeleton, EmptyState, ErrorState, TableSkeleton } from '@/components/feedback/States';
import { formatDateTime } from '@/domain/format';
import { formatMoney } from '@/domain/money';
import { hasPermission } from '@/domain/access';
import { qk } from '@/lib/queryKeys';

const CONCLUSION_LABEL: Record<ReviewConclusion, string> = {
  PASS: '通过',
  CONDITIONAL_PASS: '有条件通过',
  REJECT: '不通过',
};

export function ReviewPage() {
  const { id = '' } = useParams();
  const [searchParams] = useSearchParams();
  const taskId = searchParams.get('task');
  const queryClient = useQueryClient();
  const { me } = useAuth();
  const { success, error } = useToast();
  const [conclusion, setConclusion] = useState<ReviewConclusion>('PASS');
  const [content, setContent] = useState('');
  const [pending, setPending] = useState('');
  const [formError, setFormError] = useState('');
  const [nextOpen, setNextOpen] = useState(false);
  const [nextReviewers, setNextReviewers] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [commentScope, setCommentScope] = useState<'INTERNAL' | 'EXTERNAL'>('INTERNAL');

  const contractQuery = useQuery({ queryKey: qk.contract(id), queryFn: () => contractsApi.detail(id), enabled: Boolean(id) });
  const roundsQuery = useQuery({ queryKey: qk.review(id), queryFn: () => reviewsApi.rounds(id), enabled: Boolean(id) });
  const commentsQuery = useQuery({
    queryKey: ['contract', id, 'comments', commentScope],
    queryFn: () => contractsApi.comments(id, commentScope),
    enabled: Boolean(id),
  });
  const usersQuery = useQuery({ queryKey: ['meta', 'users'], queryFn: () => metaApi.users(), staleTime: 60000 });

  const round = useMemo(() => {
    const list = [...(roundsQuery.data ?? [])].sort((a, b) => b.roundNo - a.roundNo);
    return list.find((item) => item.status === 'ACTIVE' || item.status === 'FINALIZED') ?? list[0] ?? null;
  }, [roundsQuery.data]);

  const myOpinion: ReviewOpinion | undefined = round?.opinions.find((opinion) => opinion.user.id === me?.userId);
  const myParticipant = round?.participants.find((participant) => participant.user.id === me?.userId);
  const canEditOpinion = Boolean(round && round.status === 'ACTIVE' && myParticipant);
  const currentTask = round?.tasks.find((task) => task.id === taskId) ?? round?.tasks.find((task) => task.assignee.id === me?.userId && task.status === 'PENDING');
  const isCurrentAssignee = Boolean(currentTask && currentTask.assignee.id === me?.userId && currentTask.status === 'PENDING');

  useEffect(() => {
    if (myOpinion) {
      setConclusion(myOpinion.conclusion);
      setContent(myOpinion.content);
    }
  }, [myOpinion]);

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: qk.review(id) });
    await queryClient.invalidateQueries({ queryKey: ['contract', id] });
    await queryClient.invalidateQueries({ queryKey: ['contracts'] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    await queryClient.invalidateQueries({ queryKey: ['taskCounts'] });
  };

  const submit = async () => {
    if (!round) return;
    if (content.trim().length < 5) {
      setFormError('意见至少填写 5 个字符');
      return;
    }
    if (!isCurrentAssignee && !myOpinion) {
      setFormError('你不是本轮当前处理人，无法提交意见');
      return;
    }
    setPending('opinion');
    setFormError('');
    try {
      if (myOpinion) await reviewsApi.updateOpinion(round.id, myOpinion.id, conclusion, content.trim());
      else await reviewsApi.submitOpinion(round.id, conclusion, content.trim());
      await invalidate();
      success(myOpinion ? '评审意见已更新' : '评审意见已提交');
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : '提交失败');
    } finally {
      setPending('');
    }
  };

  const finalize = async () => {
    if (!round) return;
    setPending('finalize');
    try {
      await reviewsApi.finalize(round.id);
      await invalidate();
      success('本轮评审已定稿');
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '定稿失败');
    } finally {
      setPending('');
    }
  };

  const complete = async () => {
    if (!round) return;
    setPending('complete');
    try {
      await reviewsApi.complete(round.id);
      await invalidate();
      success('评审已完成，合同进入待发起审批');
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '完成评审失败');
    } finally {
      setPending('');
    }
  };

  const remind = async () => {
    if (!round) return;
    setPending('remind');
    try {
      await reviewsApi.remind(round.id, round.pendingParticipants.map((user) => user.id));
      success('已向未完成评审人发送催办');
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '催办失败');
    } finally {
      setPending('');
    }
  };

  const nextRound = async () => {
    if (!round) return;
    if (nextReviewers.length === 0) {
      error('请选择至少一位评审人');
      return;
    }
    setPending('next');
    try {
      await reviewsApi.nextRound(round.id, nextReviewers);
      await invalidate();
      setNextOpen(false);
      success('已发起新轮次');
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '发起新轮次失败');
    } finally {
      setPending('');
    }
  };

  const addComment = async () => {
    if (!round || !comment.trim()) return;
    try {
      await reviewsApi.addComment(round.id, comment.trim(), commentScope);
      setComment('');
      await commentsQuery.refetch();
      success('留言已发送');
    } catch (cause) {
      error(cause instanceof Error ? cause.message : '留言失败');
    }
  };

  if (contractQuery.isLoading) return <><PageHeader title="评审详情" /><DetailSkeleton /></>;
  if (contractQuery.error) return <><PageHeader title="评审详情" /><ErrorState error={contractQuery.error} onRetry={() => { void contractQuery.refetch(); }} /></>;
  const contract = contractQuery.data;
  if (!contract) return null;

  return (
    <>
      <PageHeader
        title={`${contract.name} · 评审`}
        breadcrumb={[{ label: '工作台', to: '/workbench' }, { label: '我的合同', to: '/contracts' }, { label: contract.contractNo, to: `/contracts/${contract.id}` }, { label: '评审' }]}
        description={`${contract.contractNo} · 第 ${round?.roundNo ?? '—'} 轮 · 版本 v${round?.versionNo ?? contract.currentVersionNo}`}
        meta={<><StatusBadge status={contract.status} reapprovalRequired={contract.reapprovalRequired} />{round ? <Badge tone={round.status === 'ACTIVE' ? 'info' : round.status === 'FINALIZED' ? 'warning' : 'success'}>{round.status === 'ACTIVE' ? '评审中' : round.status === 'FINALIZED' ? '已定稿' : '已完成'}</Badge> : null}{taskId ? <span className="text-xs text-ink-secondary">任务：{taskId}</span> : null}</>}
        actions={<><Link to={`/contracts/${contract.id}/compare`}><Button variant="secondary" icon={<GitCompareArrows className="h-4 w-4" aria-hidden="true" />}>合同比对</Button></Link><Link to={`/contracts/${contract.id}`}><Button variant="ghost">合同详情</Button></Link></>}
      />
      <PageBody>
        <AsyncBoundary loading={roundsQuery.isLoading} error={roundsQuery.error} onRetry={() => { void roundsQuery.refetch(); }} empty={!round} emptyState={<EmptyState title="尚无评审轮次" description="合同起草完成后可发起评审。" icon={<Users className="h-6 w-6" />} />} skeleton={<DetailSkeleton />}>
          {round ? (
            <div className="grid gap-4 xl:grid-cols-12">
              <div className="space-y-4 xl:col-span-8">
                <SectionCard title="合同正文与表单" description="评审阶段正文与表单只读；如需修改请联系起草人">
                  <div className="flex flex-wrap items-center gap-2 rounded-control border border-line bg-subtle px-3 py-2 text-sm">
                    <FileText className="h-4 w-4 text-brand-700" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{contract.mainFile?.name ?? '未上传主合同'}</span>
                    <Badge tone="neutral">只读</Badge>
                  </div>
                  <dl className="mt-3 grid gap-2 md:grid-cols-2">
                    <KeyValue label="合同金额">¥{contract.formData.amount ? formatMoney(String(contract.formData.amount)) : '—'}</KeyValue>
                    <KeyValue label="相对方">{String(contract.formData.counterparty ?? contract.counterparty)}</KeyValue>
                    <KeyValue label="签订日期">{String(contract.formData.signDate ?? '—')}</KeyValue>
                    <KeyValue label="需要法务审查">{contract.formData.legalReview ? '是' : '否'}</KeyValue>
                  </dl>
                </SectionCard>

                <SectionCard title="评审意见" description={round.status === 'ACTIVE' ? '提交后可更新意见，历史版本保留' : '本轮已定稿，意见只读'}>
                  {myOpinion ? <p className="mb-3 text-xs text-ink-secondary">上次提交：{formatDateTime(myOpinion.updatedAt ?? myOpinion.submittedAt)} · 状态：{myOpinion.status === 'UPDATED' ? '已更新' : '已提交'}</p> : null}
                  <fieldset disabled={!canEditOpinion} className="space-y-3">
                    <Select label="评审结论" required value={conclusion} onChange={(event) => setConclusion(event.target.value as ReviewConclusion)} options={[{ value: 'PASS', label: '通过' }, { value: 'CONDITIONAL_PASS', label: '有条件通过' }, { value: 'REJECT', label: '不通过' }]} />
                    <Textarea label="评审意见" required value={content} onChange={(event) => { setContent(event.target.value); setFormError(''); }} maxLength={2000} rows={5} error={formError} hint={`${content.length}/2000，至少 5 个字符`} />
                    <div className="flex flex-wrap justify-end gap-2">
                      {round.status === 'ACTIVE' ? <Button onClick={() => { void submit(); }} loading={pending === 'opinion'} disabled={!canEditOpinion} disabledReason={!canEditOpinion ? '你不是本轮评审参与人或轮次已定稿' : undefined} icon={<MessageSquare className="h-4 w-4" aria-hidden="true" />}>{myOpinion ? '更新意见' : '提交意见'}</Button> : null}
                    </div>
                  </fieldset>
                  {myOpinion?.history.length ? (
                    <details className="mt-3 rounded-control border border-line px-3 py-2 text-sm">
                      <summary className="cursor-pointer text-ink-secondary">历史意见（{myOpinion.history.length} 条）</summary>
                      <ul className="mt-2 space-y-2">
                        {myOpinion.history.map((item) => (
                          <li key={`${item.version}-${item.at}`} className="border-t border-line pt-2 text-xs text-ink-secondary">
                            v{item.version} · {CONCLUSION_LABEL[item.conclusion]} · {formatDateTime(item.at)}
                            <p className="mt-0.5 text-sm text-ink">{item.content}</p>
                          </li>
                        ))}
                      </ul>
                    </details>
                  ) : null}
                </SectionCard>

                <SectionCard title="意见列表" description={`共 ${round.opinions.length} 条评审意见`}>
                  <ul className="space-y-3">
                    {round.participants.map((participant) => {
                      const opinion = round.opinions.find((item) => item.user.id === participant.user.id);
                      return (
                        <li key={participant.user.id} className="rounded-control border border-line px-3 py-2">
                          <p className="flex flex-wrap items-center gap-2 text-sm">
                            <span className="font-medium text-ink">{participant.user.name}</span>
                            <Badge tone={participant.status === 'SUBMITTED' ? 'success' : 'warning'}>{participant.status === 'SUBMITTED' ? '已提交' : '待提交'}</Badge>
                            {opinion ? <span className="text-xs text-ink-secondary">{CONCLUSION_LABEL[opinion.conclusion]} · {formatDateTime(opinion.updatedAt ?? opinion.submittedAt)}</span> : null}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap text-sm text-ink-secondary">{opinion?.content ?? '尚未提交意见'}</p>
                        </li>
                      );
                    })}
                  </ul>
                </SectionCard>

                <SectionCard title="留言" description="内部视图仅显示内部留言；外部视图仅显示外部评审留言，避免内部信息混入外部视图">
                  <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="留言可见范围">
                    <Button size="sm" variant={commentScope === 'INTERNAL' ? 'primary' : 'secondary'} aria-pressed={commentScope === 'INTERNAL'} onClick={() => setCommentScope('INTERNAL')}>内部留言</Button>
                    <Button size="sm" variant={commentScope === 'EXTERNAL' ? 'primary' : 'secondary'} aria-pressed={commentScope === 'EXTERNAL'} onClick={() => setCommentScope('EXTERNAL')}>外部可见</Button>
                    <span className="text-xs text-ink-secondary">当前视图：{commentScope === 'INTERNAL' ? '仅内部留言' : '仅外部评审留言'}</span>
                  </div>
                  <form onSubmit={(event) => { event.preventDefault(); void addComment(); }} className="space-y-2">
                    <Textarea label="新增留言" value={comment} onChange={(event) => setComment(event.target.value)} rows={3} maxLength={1000} />
                    <div className="flex justify-end"><Button type="submit" size="sm" disabled={!comment.trim()}>发送留言</Button></div>
                  </form>
                  <AsyncBoundary loading={commentsQuery.isLoading} error={commentsQuery.error} onRetry={() => { void commentsQuery.refetch(); }} empty={(commentsQuery.data?.length ?? 0) === 0} emptyState={<EmptyState title={commentScope === 'INTERNAL' ? '暂无内部留言' : '暂无外部评审留言'} description={commentScope === 'INTERNAL' ? '内部讨论仅内部可见。' : '外部评审人提交的留言会显示在这里。'} />} skeleton={<TableSkeleton rows={3} columns={2} />}>
                    <ul className="mt-3 space-y-2">
                      {(commentsQuery.data ?? []).filter((item) => item.scope === commentScope).map((item) => (
                        <li key={item.id} className="rounded-control border border-line px-3 py-2">
                          <p className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
                            <span className="font-medium text-ink">{item.user.name}</span>
                            <Badge tone={item.scope === 'EXTERNAL' ? 'warning' : 'info'}>{item.scope === 'EXTERNAL' ? '外部' : '内部'}</Badge>
                            {formatDateTime(item.createdAt)}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap text-sm text-ink">{item.content}</p>
                        </li>
                      ))}
                    </ul>
                  </AsyncBoundary>
                </SectionCard>
              </div>

              <aside className="space-y-4 xl:col-span-4" aria-label="评审操作与进程">
                <Card className="card-pad">
                  <h2 className="text-sm font-semibold text-ink">本轮信息</h2>
                  <dl className="mt-3 space-y-2 text-sm">
                    <div className="flex justify-between gap-2"><dt className="text-ink-secondary">轮次</dt><dd>第 {round.roundNo} 轮</dd></div>
                    <div className="flex justify-between gap-2"><dt className="text-ink-secondary">版本</dt><dd>v{round.versionNo}</dd></div>
                    <div className="flex justify-between gap-2"><dt className="text-ink-secondary">定稿策略</dt><dd>{round.finalizeMode === 'ALL_SUBMITTED' ? '全员提交' : '随时定稿'}</dd></div>
                    <div className="flex justify-between gap-2"><dt className="text-ink-secondary">开始时间</dt><dd className="text-right">{formatDateTime(round.startedAt)}</dd></div>
                    <div className="flex justify-between gap-2"><dt className="text-ink-secondary">定稿时间</dt><dd className="text-right">{formatDateTime(round.finalizedAt)}</dd></div>
                  </dl>
                  <div className="mt-4 space-y-2">
                    {round.status === 'ACTIVE' && hasPermission(me, 'review:finalize') ? (
                      <Button block onClick={() => { void finalize(); }} loading={pending === 'finalize'} disabled={round.pendingParticipants.length > 0} disabledReason={round.pendingParticipants.length > 0 ? `尚未提交：${round.pendingParticipants.map((u) => u.name).join('、')}` : undefined} icon={<CheckCheck className="h-4 w-4" aria-hidden="true" />}>定稿</Button>
                    ) : null}
                    {round.status === 'FINALIZED' && hasPermission(me, 'review:complete') ? <Button block onClick={() => { void complete(); }} loading={pending === 'complete'} icon={<Send className="h-4 w-4" aria-hidden="true" />}>完成评审</Button> : null}
                    {round.status === 'FINALIZED' && hasPermission(me, 'review:manage') ? <Button block variant="secondary" onClick={() => { setNextReviewers((usersQuery.data ?? []).filter((u) => u.id !== me?.userId).slice(0, 1).map((u) => u.id)); setNextOpen(true); }} icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>发起新轮次</Button> : null}
                    {round.status === 'ACTIVE' && round.pendingParticipants.length > 0 && hasPermission(me, 'review:remind') ? <Button block variant="secondary" onClick={() => { void remind(); }} loading={pending === 'remind'}>催办未完成人</Button> : null}
                    <Link to={`/contracts/${contract.id}/approval`} className="block"><Button block variant="ghost">查看审批</Button></Link>
                  </div>
                </Card>

                <SectionCard title="参与人与进程">
                  <ul className="space-y-2">
                    {round.participants.map((participant) => (
                      <li key={participant.user.id} className="flex items-center justify-between gap-2 text-sm">
                        <span>{participant.user.name}</span>
                        <Badge tone={participant.status === 'SUBMITTED' ? 'success' : 'warning'}>{participant.status === 'SUBMITTED' ? '已提交' : '待提交'}</Badge>
                      </li>
                    ))}
                  </ul>
                  <ol className="mt-3 space-y-2 border-t border-line pt-3">
                    {round.history.map((node) => (
                      <li key={node.key} className="text-xs text-ink-secondary">
                        <span className="font-medium text-ink">{node.title}</span> · {formatDateTime(node.at)} · {node.actor?.name}
                        {node.detail ? <p>{node.detail}</p> : null}
                      </li>
                    ))}
                  </ol>
                </SectionCard>
              </aside>
            </div>
          ) : null}
        </AsyncBoundary>
      </PageBody>

      <Modal open={nextOpen} onClose={() => setNextOpen(false)} title="发起新轮次" description="新轮次将增加版本号，旧轮次变为只读。" footer={<><Button variant="secondary" onClick={() => setNextOpen(false)}>取消</Button><Button onClick={() => { void nextRound(); }} loading={pending === 'next'}>确认发起</Button></>}>
        <fieldset>
          <legend className="field-label">评审人</legend>
          <div className="space-y-2">
            {(usersQuery.data ?? []).filter((user) => user.id !== me?.userId).map((user) => (
              <Checkbox key={user.id} label={user.name} checked={nextReviewers.includes(user.id)} onChange={(event) => setNextReviewers((prev) => event.target.checked ? [...prev, user.id] : prev.filter((item) => item !== user.id))} />
            ))}
          </div>
        </fieldset>
      </Modal>
    </>
  );
}
