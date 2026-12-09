import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Activity,
  Archive,
  CheckCircle2,
  ClipboardList,
  FilePlus2,
  FileText,
  MessagesSquare,
  PenLine,
  Plus,
  Send,
  Users,
} from 'lucide-react';
import { dashboardApi } from '@/api';
import { useAuth } from '@/contexts/AuthContext';
import { PageBody, PageHeader } from '@/components/layout/Page';
import { BentoGrid, Card, KpiCard, SectionCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { DashboardSkeleton, EmptyState, ErrorState } from '@/components/feedback/States';
import { formatDateTime } from '@/domain/format';
import { formatMoney } from '@/domain/money';
import { defaultStageRoute } from '@/domain/contractStatus';
import { hasPermission } from '@/domain/access';
import { TASK_TYPE_LABELS } from '@/domain/contractStatus';

export function WorkbenchPage() {
  const { me } = useAuth();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['dashboard'], queryFn: () => dashboardApi.summary() });
  const canCreateContract = hasPermission(me, 'contract:create');
  const canReadTemplates = hasPermission(me, 'template:read');

  if (isLoading) return <><PageHeader title="工作台" description="合同全生命周期概览" /><DashboardSkeleton /></>;
  if (error || !data) return <><PageHeader title="工作台" /><ErrorState error={error} onRetry={() => { void refetch(); }} /></>;

  if (data.adminStats) {
    return (
      <>
        <PageHeader title="工作台" description="系统管理员视图：无合同业务数据权限" meta={<span className="rounded-full bg-warning-bg px-2 py-0.5 text-xs text-warning">管理员不展示合同 KPI 与正文</span>} />
        <PageBody>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <KpiCard label="成员总数" value={data.adminStats.members} icon={<Users className="h-4 w-4" />} tone="info" to="/admin/members" />
            <KpiCard label="组织数量" value={data.adminStats.orgs} icon={<ClipboardList className="h-4 w-4" />} tone="neutral" to="/admin/orgs" />
            <KpiCard label="流程配置" value={data.adminStats.workflows} icon={<Send className="h-4 w-4" />} tone="success" to="/admin/workflows" />
            <KpiCard label="系统待办" value={data.adminStats.pendingTodos} icon={<CheckCircle2 className="h-4 w-4" />} tone="warning" hint="含各演示角色任务" />
          </div>
          <Card className="card-pad mt-4">
            <h2 className="text-base font-semibold text-ink">管理快捷入口</h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { label: '成员管理', to: '/admin/members', desc: '创建、停用、转交待办' },
                { label: '组织架构', to: '/admin/orgs', desc: '维护层级与启停' },
                { label: '角色权限', to: '/admin/roles', desc: '权限树与成员引用' },
                { label: '合同类型', to: '/admin/contract-types', desc: '树形分类与审查清单' },
                { label: '表单与字段', to: '/admin/forms', desc: '字段池、表单发布' },
                { label: '流程配置', to: '/admin/workflows', desc: '阶段、节点与退回策略' },
              ].map((item) => (
                <Link key={item.to} to={item.to} className="rounded-control border border-line px-3 py-2.5 transition-colors hover:border-brand-700 hover:bg-info-bg">
                  <p className="text-sm font-medium text-ink">{item.label}</p>
                  <p className="text-xs text-ink-secondary">{item.desc}</p>
                </Link>
              ))}
            </div>
          </Card>
        </PageBody>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="工作台"
        description={`当前角色：${me?.name ?? ''} · 数据范围：${me?.dataScope === 'SELF' ? '本人合同' : '参与合同'}`}
        actions={canCreateContract ? <Link to="/contracts/new"><Button icon={<Plus className="h-4 w-4" aria-hidden="true" />}>新建合同</Button></Link> : null}
        meta={<span>{new Date('2026-12-08T09:00:00+08:00').toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}</span>}
      />
      <PageBody>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <KpiCard label="待我处理" value={data.kpis.pending} icon={<ClipboardList className="h-4 w-4" />} tone="warning" to="/tasks?status=PENDING" hint="点击进入任务中心" />
          <KpiCard label="我的合同" value={data.kpis.myContracts} icon={<FileText className="h-4 w-4" />} tone="info" to="/contracts?tab=all" hint="与“我的合同”列表总数的数据范围一致" />
          <KpiCard label="评审中" value={data.kpis.reviewing} icon={<MessagesSquare className="h-4 w-4" />} tone="info" to="/contracts?tab=review&status=REVIEWING" />
          <KpiCard label="待签署" value={data.kpis.pendingSign} icon={<PenLine className="h-4 w-4" />} tone="warning" to="/contracts?tab=sign&status=PENDING_SIGN" />
          <KpiCard label="待归档" value={data.kpis.pendingArchive} icon={<Archive className="h-4 w-4" />} tone="neutral" to="/contracts?tab=archive" />
          <KpiCard label="履约中" value={data.kpis.performing} icon={<Activity className="h-4 w-4" />} tone="success" to="/contracts?tab=performance&status=PERFORMING" />
        </div>

        <BentoGrid>
          <div className="md:col-span-12 xl:col-span-7">
            <SectionCard title="最近合同" description="按更新时间排序，最多 8 条" actions={<Link to="/contracts" className="text-sm text-brand-700 hover:underline">查看全部</Link>}>
              {data.recentContracts.length === 0 ? (
                <EmptyState title="暂无最近合同" description={canCreateContract ? '创建第一份合同后，这里会展示最近动态。' : '当前角色数据范围内暂无合同，可到任务中心查看待办。'} action={canCreateContract ? <Link to="/contracts/new"><Button size="sm">新建合同</Button></Link> : <Link to="/tasks"><Button size="sm" variant="secondary">前往任务中心</Button></Link>} />
              ) : (
                <ul className="divide-y divide-line">
                  {data.recentContracts.map((contract) => (
                    <li key={contract.id}>
                      <Link to={defaultStageRoute(contract.id, contract.status)} className="flex flex-wrap items-center gap-2 py-2.5 transition-colors hover:bg-subtle">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ink">{contract.name}</p>
                          <p className="text-xs text-ink-secondary">{contract.contractNo} · {contract.typeName} · {contract.counterparty}</p>
                        </div>
                        <span className="text-sm tabular text-ink">¥{formatMoney(contract.amount)}</span>
                        <StatusBadge status={contract.status} reapprovalRequired={contract.reapprovalRequired} />
                        <span className="w-28 text-right text-xs text-ink-secondary">{formatDateTime(contract.updatedAt)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
          <div className="md:col-span-12 xl:col-span-5">
            <SectionCard title="待办" description="仅展示分配给当前角色的待处理任务" actions={<Link to="/tasks" className="text-sm text-brand-700 hover:underline">任务中心</Link>}>
              {data.todos.length === 0 ? (
                <EmptyState title="暂无待办" description="当前角色没有待处理的工作流任务。" icon={<CheckCircle2 className="h-6 w-6" />} />
              ) : (
                <ul className="divide-y divide-line">
                  {data.todos.map((task) => (
                    <li key={task.id}>
                      <Link to={task.jumpUrl} className="block py-2.5 transition-colors hover:bg-subtle">
                        <p className="flex items-center gap-2 text-sm font-medium text-ink">
                          <span className="rounded bg-info-bg px-1.5 py-0.5 text-xs text-info">{TASK_TYPE_LABELS[task.type]}</span>
                          <span className="truncate">{task.contractName}</span>
                        </p>
                        <p className="mt-0.5 text-xs text-ink-secondary">{task.contractNo} · {task.nodeName} · {formatDateTime(task.arrivedAt)}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
          <div className="md:col-span-5 xl:col-span-4">
            <SectionCard title="快捷发起" description="常用入口">
              <div className="grid grid-cols-2 gap-2">
                {canCreateContract ? (
                  <Link to="/contracts/new" className="flex flex-col items-center gap-1.5 rounded-control border border-line px-2 py-3 text-center text-xs text-ink transition-colors hover:border-brand-700 hover:bg-info-bg">
                    <FilePlus2 className="h-5 w-5 text-brand-700" aria-hidden="true" />新建合同
                  </Link>
                ) : (
                  <div className="flex flex-col items-center gap-1.5 rounded-control border border-dashed border-line px-2 py-3 text-center text-xs text-ink-muted" aria-disabled="true">
                    <FilePlus2 className="h-5 w-5" aria-hidden="true" />新建合同
                    <span className="text-[10px]">当前角色无起草权限</span>
                  </div>
                )}
                {canReadTemplates ? (
                  <Link to="/library/templates" className="flex flex-col items-center gap-1.5 rounded-control border border-line px-2 py-3 text-center text-xs text-ink transition-colors hover:border-brand-700 hover:bg-info-bg">
                    <FileText className="h-5 w-5 text-brand-700" aria-hidden="true" />从模板发起
                  </Link>
                ) : null}
                <Link to="/tasks" className="flex flex-col items-center gap-1.5 rounded-control border border-line px-2 py-3 text-center text-xs text-ink transition-colors hover:border-brand-700 hover:bg-info-bg">
                  <ClipboardList className="h-5 w-5 text-brand-700" aria-hidden="true" />任务中心
                </Link>
                <Link to="/messages" className="flex flex-col items-center gap-1.5 rounded-control border border-line px-2 py-3 text-center text-xs text-ink transition-colors hover:border-brand-700 hover:bg-info-bg">
                  <MessagesSquare className="h-5 w-5 text-brand-700" aria-hidden="true" />消息中心
                </Link>
              </div>
              <p className="mt-3 text-xs text-ink-secondary">二期能力（框架合同、订单、批量、电子签、字段提取、付款审批）不提供入口。</p>
            </SectionCard>
          </div>
          <div className="md:col-span-7 xl:col-span-8">
            <SectionCard title="合同阶段分布" description="当前数据范围内合同按阶段统计（文本等价表格可读）">
              <div className="space-y-2.5">
                {(data.chart ?? []).map((item) => {
                  const max = Math.max(...(data.chart ?? []).map((row) => row.count), 1);
                  return (
                    <div key={item.stage} className="flex items-center gap-2">
                      <span className="w-10 shrink-0 text-xs text-ink-secondary">{item.stage}</span>
                      <div className="h-4 flex-1 overflow-hidden rounded bg-subtle" role="img" aria-label={`${item.stage} ${item.count} 份`}>
                        <div className="h-full rounded bg-brand-600 transition-all duration-200" style={{ width: `${Math.max(3, (item.count / max) * 100)}%` }} />
                      </div>
                      <span className="w-8 text-right text-xs tabular text-ink">{item.count}</span>
                    </div>
                  );
                })}
              </div>
              <table className="sr-only">
                <caption>合同阶段分布数据表</caption>
                <thead><tr><th scope="col">阶段</th><th scope="col">数量</th></tr></thead>
                <tbody>{(data.chart ?? []).map((item) => <tr key={item.stage}><td>{item.stage}</td><td>{item.count}</td></tr>)}</tbody>
              </table>
            </SectionCard>
          </div>
        </BentoGrid>
      </PageBody>
    </>
  );
}
