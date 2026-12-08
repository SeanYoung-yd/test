import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardList, RefreshCw, Search } from 'lucide-react';
import { contractsApi, tasksApi } from '@/api';
import type { TaskFilters, TaskItem, TaskStatus, TaskType } from '@/api/types';
import { PageBody, PageHeader } from '@/components/layout/Page';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input, Select } from '@/components/ui/FormControls';
import { DataTable, Pagination } from '@/components/ui/DataTable';
import type { Column } from '@/components/ui/DataTable';
import { Tabs } from '@/components/ui/Tabs';
import { AsyncBoundary, EmptyState } from '@/components/feedback/States';
import { formatDateTime } from '@/domain/format';
import { TASK_STATUS_LABELS, TASK_TYPE_LABELS } from '@/domain/contractStatus';
import { qk } from '@/lib/queryKeys';

const TYPES: Array<TaskType | 'ALL'> = ['ALL', 'REVIEW', 'APPROVAL', 'SIGN', 'ARCHIVE', 'PERFORMANCE'];
const STATUS_OPTIONS = [
  { value: 'PENDING', label: '待我处理' },
  { value: 'DONE', label: '已完成' },
  { value: 'ALL', label: '全部状态' },
  { value: 'BLOCKED', label: '已阻塞' },
  { value: 'TRANSFERRED', label: '已转交' },
  { value: 'CANCELLED', label: '已取消' },
];

export function TaskCenterPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: counts, refetch: refetchCounts } = useQuery({ queryKey: ['taskCounts'], queryFn: () => tasksApi.counts() });
  const [searchParams, setSearchParams] = useSearchParams();
  const [keyword, setKeyword] = useState(searchParams.get('keyword') ?? '');
  const type = (searchParams.get('type') as TaskType | 'ALL') || 'ALL';
  const status = (searchParams.get('status') as TaskStatus | 'ALL') || 'PENDING';
  const contract = searchParams.get('contract') ?? '';
  const arrivedFrom = searchParams.get('arrivedFrom') ?? '';
  const arrivedTo = searchParams.get('arrivedTo') ?? '';
  const page = Number(searchParams.get('page') ?? '1');
  const size = Number(searchParams.get('size') ?? '10');

  const filters: TaskFilters = useMemo(() => ({
    type,
    status,
    contract: contract || undefined,
    arrivedFrom: arrivedFrom || undefined,
    arrivedTo: arrivedTo || undefined,
    page,
    size,
    keyword: searchParams.get('keyword') ?? undefined,
  }), [type, status, contract, arrivedFrom, arrivedTo, page, size, searchParams]);
  const listQuery = useQuery({ queryKey: qk.tasks(filters), queryFn: () => tasksApi.list(filters) });
  const contractsQuery = useQuery({ queryKey: ['contracts', 'task-filter'], queryFn: () => contractsApi.list({ page: 1, size: 50 }), staleTime: 30000 });

  const update = (key: string, value: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value); else next.delete(key);
      if (key !== 'page') next.set('page', '1');
      return next;
    });
  };

  const applyKeyword = () => {
    update('keyword', keyword.trim());
    void queryClient.invalidateQueries({ queryKey: ['tasks'] });
  };

  const countsFor = (key: TaskType | 'ALL'): number => {
    if (!counts) return 0;
    return key === 'ALL' ? counts.pending : counts.byType[key] ?? 0;
  };

  const columns: Column<TaskItem>[] = [
    { key: 'type', header: '类型', render: (row) => <Badge tone="info">{TASK_TYPE_LABELS[row.type]}</Badge> },
    { key: 'contract', header: '合同', render: (row) => <div><Link to={row.jumpUrl} className="font-medium text-brand-700 hover:underline" onClick={(event) => event.stopPropagation()}>{row.contractName}</Link><p className="text-xs text-ink-secondary">{row.contractNo}</p></div> },
    { key: 'node', header: '当前节点', render: (row) => row.nodeName },
    { key: 'assignee', header: '处理人', render: (row) => row.assignee.name },
    { key: 'arrivedAt', header: '到达时间', render: (row) => <span className="whitespace-nowrap text-xs text-ink-secondary">{formatDateTime(row.arrivedAt)}</span> },
    { key: 'status', header: '状态', render: (row) => <Badge tone={row.status === 'PENDING' ? 'warning' : row.status === 'DONE' ? 'success' : row.status === 'BLOCKED' ? 'danger' : 'neutral'}>{TASK_STATUS_LABELS[row.status]}</Badge> },
  ];

  return (
    <>
      <PageHeader title="任务中心" description="评审、审批、签署、归档与履约待办；与工作台待办同源" actions={<Button variant="secondary" onClick={() => { void listQuery.refetch(); void refetchCounts(); }} icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>刷新</Button>} />
      <PageBody>
        <Card className="card-pad">
          <div className="flex flex-wrap items-end gap-3">
            <Input label="关键词" value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="合同编号 / 名称 / 节点" containerClassName="w-full sm:w-56" />
            <Select label="状态" value={status} onChange={(event) => update('status', event.target.value)} options={STATUS_OPTIONS} containerClassName="w-full sm:w-36" />
            <Select
              label="合同"
              value={contract}
              onChange={(event) => update('contract', event.target.value)}
              options={[{ value: '', label: '全部合同' }, ...(contractsQuery.data?.items ?? []).map((item) => ({ value: item.id, label: `${item.contractNo} · ${item.name}` }))]}
              containerClassName="w-full sm:w-64"
            />
            <Input label="到达时间（起）" type="date" value={arrivedFrom} onChange={(event) => update('arrivedFrom', event.target.value)} containerClassName="w-full sm:w-40" />
            <Input label="到达时间（止）" type="date" value={arrivedTo} onChange={(event) => update('arrivedTo', event.target.value)} containerClassName="w-full sm:w-40" />
            <Button onClick={applyKeyword} icon={<Search className="h-4 w-4" aria-hidden="true" />}>查询</Button>
            <Button variant="secondary" onClick={() => { setKeyword(''); setSearchParams(new URLSearchParams({ status: 'PENDING', page: '1', size: String(size) })); }}>重置</Button>
          </div>
        </Card>
        <Card>
          <div className="px-3 pt-2">
            <Tabs
              label="任务类型"
              value={type}
              onChange={(key) => update('type', key)}
              items={TYPES.map((item) => ({ key: item, label: TASK_TYPE_LABELS[item] ?? item, count: countsFor(item) }))}
            />
          </div>
          <div className="p-3 md:p-4">
            <AsyncBoundary
              loading={listQuery.isLoading}
              error={listQuery.error}
              onRetry={() => { void listQuery.refetch(); }}
              empty={(listQuery.data?.items.length ?? 0) === 0}
              emptyState={<EmptyState title={status === 'PENDING' ? '暂无待办' : '暂无任务'} description={status === 'PENDING' ? '当前角色没有待处理任务，可切换“全部状态”查看历史。' : '调整筛选条件后重试。'} icon={<ClipboardList className="h-6 w-6" />} />}
            >
              <DataTable
                caption="任务中心列表"
                columns={columns}
                rows={listQuery.data?.items ?? []}
                rowKey={(row) => row.id}
                onRowClick={(row) => navigate(row.jumpUrl)}
                rowActions={(row) => row.status === 'PENDING' ? <Link to={row.jumpUrl}><Button size="sm" variant="secondary">办理</Button></Link> : <Link to={row.jumpUrl}><Button size="sm" variant="ghost">查看</Button></Link>}
                mobileCard={(row) => (
                  <div className="card card-pad">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0"><p className="truncate text-sm font-semibold text-ink">{row.contractName}</p><p className="text-xs text-ink-secondary">{row.contractNo} · {TASK_TYPE_LABELS[row.type]}</p></div>
                      <Badge tone={row.status === 'PENDING' ? 'warning' : 'neutral'}>{TASK_STATUS_LABELS[row.status]}</Badge>
                    </div>
                    <p className="mt-2 text-xs text-ink-secondary">{row.nodeName} · {formatDateTime(row.arrivedAt)}</p>
                    <div className="mt-3"><Link to={row.jumpUrl}><Button size="sm" variant="secondary">{row.status === 'PENDING' ? '办理' : '查看'}</Button></Link></div>
                  </div>
                )}
              />
              {(listQuery.data?.total ?? 0) > 0 ? <Pagination page={page} size={size} total={listQuery.data?.total ?? 0} onPageChange={(next) => update('page', String(next))} onSizeChange={(next) => { update('size', String(next)); update('page', '1'); }} /> : null}
            </AsyncBoundary>
          </div>
        </Card>
      </PageBody>
    </>
  );
}
