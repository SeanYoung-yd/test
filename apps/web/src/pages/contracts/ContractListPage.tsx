import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Eye, FilePenLine, GitCompareArrows, Plus, RotateCcw, Search } from 'lucide-react';
import { contractsApi, metaApi } from '@/api';
import type { ContractStatus, ContractSummary, StageTab } from '@/api/types';
import { useAuth } from '@/contexts/AuthContext';
import { PageBody, PageHeader, FilterBar } from '@/components/layout/Page';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/FormControls';
import { DataTable, Pagination } from '@/components/ui/DataTable';
import type { Column, SortState } from '@/components/ui/DataTable';
import { StatusBadge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { AsyncBoundary, EmptyState } from '@/components/feedback/States';
import { Card } from '@/components/ui/Card';
import { STATUS_META, TAB_LABELS } from '@/domain/contractStatus';
import { defaultStageRoute } from '@/domain/contractStatus';
import { formatDateTime } from '@/domain/format';
import { formatMoney } from '@/domain/money';
import { hasPermission } from '@/domain/access';
import { qk } from '@/lib/queryKeys';

const TABS: StageTab[] = ['all', 'draft', 'review', 'approval', 'sign', 'archive', 'performance'];
const STATUS_OPTIONS = (Object.keys(STATUS_META) as ContractStatus[]).map((status) => ({ value: status, label: STATUS_META[status].label }));

export function ContractListPage() {
  const { me } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [keyword, setKeyword] = useState(searchParams.get('keyword') ?? '');
  const keywordReady = useRef(false);

  const tab = (searchParams.get('tab') as StageTab) || 'all';
  const page = Number(searchParams.get('page') ?? '1');
  const size = Number(searchParams.get('size') ?? '10');
  const sortParam = searchParams.get('sort') ?? 'updatedAt,desc';
  const [sortField, sortDirection] = sortParam.split(',');
  const sort: SortState = { field: sortField, direction: sortDirection === 'asc' ? 'asc' : 'desc' };
  const filters = useMemo(() => ({
    tab,
    page,
    size,
    sort: sortParam,
    status: searchParams.get('status') ?? undefined,
    typeId: searchParams.get('typeId') ?? undefined,
    dateFrom: searchParams.get('dateFrom') ?? undefined,
    dateTo: searchParams.get('dateTo') ?? undefined,
    handlerId: searchParams.get('handlerId') ?? undefined,
    keyword: searchParams.get('keyword') ?? undefined,
  }), [tab, page, size, sortParam, searchParams]);

  const query = useQuery({ queryKey: qk.contracts(filters), queryFn: () => contractsApi.list(filters) });
  const usersQuery = useQuery({ queryKey: ['meta', 'users'], queryFn: () => metaApi.users(), staleTime: 60000 });
  const typesQuery = useQuery({ queryKey: ['meta', 'contract-types'], queryFn: () => metaApi.contractTypes(), staleTime: 60000 });

  useEffect(() => {
    if (!keywordReady.current) {
      keywordReady.current = true;
      return undefined;
    }
    if ((searchParams.get('keyword') ?? '') === keyword) return undefined;
    const handle = window.setTimeout(() => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (keyword) next.set('keyword', keyword); else next.delete('keyword');
        next.set('page', '1');
        return next;
      }, { replace: true });
    }, 300);
    return () => window.clearTimeout(handle);
  }, [keyword, searchParams, setSearchParams]);

  const updateParam = (key: string, value: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value); else next.delete(key);
      if (key !== 'page') next.set('page', '1');
      return next;
    });
  };

  const clearFilters = () => {
    setKeyword('');
    setSearchParams(new URLSearchParams({ tab, page: '1', size: String(size) }));
  };

  const hasFilters = Boolean(searchParams.get('status') || searchParams.get('typeId') || searchParams.get('dateFrom') || searchParams.get('dateTo') || searchParams.get('handlerId') || searchParams.get('keyword'));

  const columns: Column<ContractSummary>[] = [
    {
      key: 'contractNo',
      header: '合同编号',
      sortable: true,
      render: (row) => <Link to={defaultStageRoute(row.id, row.status)} className="font-medium text-brand-700 hover:underline">{row.contractNo}</Link>,
    },
    {
      key: 'name',
      header: '合同名称',
      render: (row) => (
        <div className="min-w-[180px]">
          <Link to={`/contracts/${row.id}`} className="block max-w-[280px] truncate font-medium text-ink hover:text-brand-700">{row.name}</Link>
          <span className="text-xs text-ink-secondary">{row.typeName}</span>
        </div>
      ),
    },
    { key: 'counterparty', header: '相对方', render: (row) => <span className="block max-w-[160px] truncate">{row.counterparty}</span> },
    { key: 'handler', header: '经办人', render: (row) => row.handler.name },
    { key: 'status', header: '当前状态', render: (row) => <StatusBadge status={row.status} reapprovalRequired={row.reapprovalRequired} /> },
    { key: 'amount', header: '合同金额', align: 'right', sortable: true, render: (row) => `¥${formatMoney(row.amount)}` },
    { key: 'updatedAt', header: '更新时间', sortable: true, render: (row) => <span className="whitespace-nowrap text-xs text-ink-secondary">{formatDateTime(row.updatedAt)}</span> },
  ];

  return (
    <>
      <PageHeader
        title="我的合同"
        description={`共 ${query.data?.total ?? 0} 份合同，按当前角色的数据范围展示`}
        actions={hasPermission(me, 'contract:create') ? <Link to="/contracts/new"><Button icon={<Plus className="h-4 w-4" aria-hidden="true" />}>新建合同</Button></Link> : null}
      />
      <PageBody>
        <FilterBar
          actions={(
            <>
              <Button variant="secondary" onClick={clearFilters} icon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}>重置</Button>
            </>
          )}
        >
          <Input label="关键词" value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="合同编号 / 名称 / 相对方" containerClassName="w-full sm:w-56" />
          <Select label="合同类型" value={searchParams.get('typeId') ?? ''} onChange={(event) => updateParam('typeId', event.target.value)} placeholder="全部类型" options={(typesQuery.data ?? []).map((type) => ({ value: type.id, label: type.name }))} containerClassName="w-full sm:w-40" />
          <Select label="状态" value={searchParams.get('status') ?? ''} onChange={(event) => updateParam('status', event.target.value)} placeholder="全部状态" options={STATUS_OPTIONS} containerClassName="w-full sm:w-36" />
          <Input label="更新时间起" type="date" value={searchParams.get('dateFrom') ?? ''} onChange={(event) => updateParam('dateFrom', event.target.value)} containerClassName="w-full sm:w-40" />
          <Input label="更新时间止" type="date" value={searchParams.get('dateTo') ?? ''} onChange={(event) => updateParam('dateTo', event.target.value)} containerClassName="w-full sm:w-40" />
          <Select label="经办人" value={searchParams.get('handlerId') ?? ''} onChange={(event) => updateParam('handlerId', event.target.value)} placeholder="全部经办人" options={(usersQuery.data ?? []).map((user) => ({ value: user.id, label: user.name }))} containerClassName="w-full sm:w-36" />
        </FilterBar>

        <Card>
          <div className="px-3 pt-2">
            <Tabs
              label="合同阶段"
              value={tab}
              onChange={(key) => updateParam('tab', key)}
              items={TABS.map((item) => ({ key: item, label: TAB_LABELS[item], count: query.data?.tabCounts?.[item] ?? 0 }))}
            />
          </div>
          <div className="p-3 md:p-4">
            <AsyncBoundary
              loading={query.isLoading}
              error={query.error}
              onRetry={() => { void query.refetch(); }}
              empty={!query.isLoading && !query.error && (query.data?.items.length ?? 0) === 0}
              emptyState={hasFilters ? (
                <EmptyState
                  title="筛选无结果"
                  description="当前筛选条件下没有合同，可调整条件或清空筛选。"
                  action={<Button variant="secondary" onClick={clearFilters} icon={<Search className="h-4 w-4" aria-hidden="true" />}>清空筛选</Button>}
                />
              ) : (
                <EmptyState
                  title="暂无合同"
                  description="创建第一份合同，开始评审、审批、签署、归档与履约流程。"
                  action={hasPermission(me, 'contract:create') ? <Link to="/contracts/new"><Button>创建第一份合同</Button></Link> : undefined}
                />
              )}
            >
              <DataTable
                caption="我的合同列表"
                columns={columns}
                rows={query.data?.items ?? []}
                rowKey={(row) => row.id}
                sort={sort}
                onSortChange={(next) => updateParam('sort', `${next.field},${next.direction}`)}
                onRowClick={(row) => navigate(defaultStageRoute(row.id, row.status))}
                rowActions={(row) => (
                  <>
                    <Button variant="ghost" size="sm" onClick={() => navigate(`/contracts/${row.id}`)} icon={<Eye className="h-4 w-4" aria-hidden="true" />} aria-label={`查看 ${row.contractNo}`}>查看</Button>
                    {row.status === 'DRAFT' && hasPermission(me, 'contract:update') ? (
                      <Button variant="ghost" size="sm" onClick={() => navigate(`/contracts/${row.id}/draft`)} icon={<FilePenLine className="h-4 w-4" aria-hidden="true" />} aria-label={`编辑 ${row.contractNo}`}>编辑</Button>
                    ) : null}
                    <Button variant="ghost" size="sm" onClick={() => navigate(`/contracts/${row.id}/compare`)} icon={<GitCompareArrows className="h-4 w-4" aria-hidden="true" />} aria-label={`比对 ${row.contractNo}`}>比对</Button>
                  </>
                )}
                mobileCard={(row) => (
                  <div className="card card-pad">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{row.name}</p>
                        <p className="text-xs text-ink-secondary">{row.contractNo} · {row.counterparty}</p>
                      </div>
                      <StatusBadge status={row.status} reapprovalRequired={row.reapprovalRequired} />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-sm">
                      <span className="tabular text-ink">¥{formatMoney(row.amount)}</span>
                      <span className="text-xs text-ink-secondary">{formatDateTime(row.updatedAt)}</span>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => navigate(defaultStageRoute(row.id, row.status))}>查看</Button>
                      {row.status === 'DRAFT' && hasPermission(me, 'contract:update') ? <Button size="sm" variant="ghost" onClick={() => navigate(`/contracts/${row.id}/draft`)}>编辑</Button> : null}
                      <Button size="sm" variant="ghost" onClick={() => navigate(`/contracts/${row.id}/compare`)}>比对</Button>
                    </div>
                  </div>
                )}
              />
              {(query.data?.total ?? 0) > 0 ? (
                <Pagination page={page} size={size} total={query.data?.total ?? 0} onPageChange={(next) => updateParam('page', String(next))} onSizeChange={(next) => { updateParam('size', String(next)); updateParam('page', '1'); }} />
              ) : null}
            </AsyncBoundary>
          </div>
        </Card>
      </PageBody>
    </>
  );
}
