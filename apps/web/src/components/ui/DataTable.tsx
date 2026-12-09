import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';

export interface Column<T> {
  key: string;
  header: string;
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
  width?: string;
  render: (row: T) => ReactNode;
  mobile?: 'primary' | 'secondary' | 'hidden';
}

export interface SortState {
  field: string;
  direction: 'asc' | 'desc';
}

interface DataTableProps<T> {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  sort?: SortState;
  onSortChange?: (sort: SortState) => void;
  onRowClick?: (row: T) => void;
  rowActions?: (row: T) => ReactNode;
  loading?: boolean;
  skeletonRows?: number;
  empty?: ReactNode;
  mobileCard?: (row: T) => ReactNode;
}

export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  sort,
  onSortChange,
  onRowClick,
  rowActions,
  loading = false,
  skeletonRows = 6,
  empty,
  mobileCard,
}: DataTableProps<T>) {
  const alignClass = (align?: Column<T>['align']) => (align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left');
  const visibleColumns = columns.filter((column) => column.mobile !== 'hidden');

  const toggleSort = (column: Column<T>) => {
    if (!column.sortable || !onSortChange) return;
    if (!sort || sort.field !== column.key) {
      onSortChange({ field: column.key, direction: 'asc' });
    } else if (sort.direction === 'asc') {
      onSortChange({ field: column.key, direction: 'desc' });
    } else {
      onSortChange({ field: 'updatedAt', direction: 'desc' });
    }
  };

  if (!loading && rows.length === 0) {
    return <>{empty ?? <EmptyTable caption={caption} />}</>;
  }

  return (
    <div>
      <div className="table-wrap hidden md:block">
        <table className="table-base">
          <caption>{caption}</caption>
          <thead>
            <tr>
              {columns.map((column) => {
                const sorted = sort?.field === column.key;
                return (
                  <th
                    key={column.key}
                    scope="col"
                    style={column.width ? { width: column.width } : undefined}
                    aria-sort={sorted ? (sort?.direction === 'asc' ? 'ascending' : 'descending') : column.sortable ? 'none' : undefined}
                    className={alignClass(column.align)}
                  >
                    {column.sortable && onSortChange ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(column)}
                        className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-ink-secondary hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700"
                      >
                        {column.header}
                        {sorted ? (sort?.direction === 'asc' ? <ArrowUp className="h-3 w-3" aria-hidden="true" /> : <ArrowDown className="h-3 w-3" aria-hidden="true" />) : null}
                      </button>
                    ) : column.header}
                  </th>
                );
              })}
              {rowActions ? <th scope="col" className="text-right">操作</th> : null}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: skeletonRows }).map((_, index) => (
                  <tr key={`skeleton-${index}`}>
                    {columns.map((column) => (
                      <td key={column.key}><div className="skeleton h-4 w-full max-w-[140px]" /></td>
                    ))}
                    {rowActions ? <td><div className="skeleton ml-auto h-4 w-16" /></td> : null}
                  </tr>
                ))
              : rows.map((row) => (
                  <tr
                    key={rowKey(row)}
                    className={onRowClick ? 'cursor-pointer' : undefined}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                  >
                    {columns.map((column) => (
                      <td key={column.key} className={cn(alignClass(column.align), column.align === 'right' && 'tabular')}>
                        {column.render(row)}
                      </td>
                    ))}
                    {rowActions ? (
                      <td className="text-right" onClick={(event) => event.stopPropagation()}>
                        <div className="flex justify-end gap-1">{rowActions(row)}</div>
                      </td>
                    ) : null}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      {mobileCard ? (
        <div className="space-y-3 md:hidden">
          {loading
            ? Array.from({ length: 3 }).map((_, index) => <div key={`m-skeleton-${index}`} className="card h-32 animate-pulse bg-subtle" />)
            : rows.map((row) => <div key={rowKey(row)} onClick={onRowClick ? () => onRowClick(row) : undefined}>{mobileCard(row)}</div>)}
        </div>
      ) : (
        <div className="table-wrap md:hidden">
          <table className="table-base min-w-[640px]">
            <caption>{caption}</caption>
            <thead>
              <tr>{visibleColumns.map((column) => <th key={column.key} scope="col" className={alignClass(column.align)}>{column.header}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={rowKey(row)}>
                  {visibleColumns.map((column) => <td key={column.key} className={alignClass(column.align)}>{column.render(row)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function EmptyTable({ caption }: { caption: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
      <Inbox className="h-8 w-8 text-ink-muted" aria-hidden="true" />
      <p className="text-sm text-ink-secondary">{caption}暂无数据</p>
    </div>
  );
}

interface PaginationProps {
  page: number;
  size: number;
  total: number;
  onPageChange: (page: number) => void;
  onSizeChange: (size: number) => void;
}

export function Pagination({ page, size, total, onPageChange, onSizeChange }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / size));
  return (
    <nav aria-label="分页" className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-1 pt-3 text-sm">
      <p className="text-ink-secondary">共 <span className="tabular font-medium text-ink">{total}</span> 条，第 {page} / {totalPages} 页</p>
      <div className="flex items-center gap-2">
        <label htmlFor="page-size" className="text-xs text-ink-secondary">每页</label>
        <select
          id="page-size"
          value={size}
          onChange={(event) => onSizeChange(Number(event.target.value))}
          className="rounded-control border border-line bg-surface px-2 py-1 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700"
        >
          {[10, 20, 50].map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
        <Button variant="secondary" size="sm" onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="上一页">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />上一页
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onPageChange(page + 1)} disabled={page >= totalPages} aria-label="下一页">
          下一页<ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}
