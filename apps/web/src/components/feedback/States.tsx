import type { ReactNode } from 'react';
import { AlertTriangle, ArrowLeft, Inbox, Loader2, RefreshCw, ShieldAlert, SearchX } from 'lucide-react';
import type { ApiError } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden="true" />;
}

export function TableSkeleton({ rows = 6, columns = 6 }: { rows?: number; columns?: number }) {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="加载中">
      <div className="hidden md:block">
        <div className="border-b border-line bg-subtle px-3 py-3"><Skeleton className="h-3 w-24" /></div>
        {Array.from({ length: rows }).map((_, row) => (
          <div key={row} className="grid gap-3 border-b border-line px-3 py-3.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
            {Array.from({ length: columns }).map((__, col) => <Skeleton key={col} className="h-4 w-full" />)}
          </div>
        ))}
      </div>
      <div className="space-y-3 md:hidden">
        {Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-28 w-full" />)}
      </div>
      <span className="sr-only">加载中，请稍候</span>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="加载中">
      <div className="card card-pad space-y-3">
        <Skeleton className="h-6 w-2/3 max-w-md" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-5 w-20" /><Skeleton className="h-5 w-24" /><Skeleton className="h-5 w-16" />
        </div>
        <Skeleton className="h-4 w-1/2" />
      </div>
      <div className="card card-pad space-y-3">
        <Skeleton className="h-5 w-40" />
        {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-4 w-full" />)}
      </div>
      <span className="sr-only">加载中，请稍候</span>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="加载中">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-24 w-full" />)}
      </div>
      <div className="grid gap-4 md:grid-cols-12">
        <Skeleton className="h-72 md:col-span-7" />
        <Skeleton className="h-72 md:col-span-5" />
      </div>
      <span className="sr-only">加载中，请稍候</span>
    </div>
  );
}

export function SlowHint({ slow }: { slow: boolean }) {
  if (!slow) return null;
  return <p className="flex items-center gap-1.5 text-xs text-warning"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />加载较慢，请稍候</p>;
}

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, icon, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2 px-4 py-12 text-center', className)}>
      <span className="rounded-full bg-neutral-bg p-3 text-ink-muted" aria-hidden="true">{icon ?? <Inbox className="h-6 w-6" />}</span>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {description ? <p className="max-w-md text-sm text-ink-secondary">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = '加载失败' }: { error: unknown; onRetry?: () => void; title?: string }) {
  const apiError = error as Partial<ApiError> | null;
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center" role="alert">
      <span className="rounded-full bg-danger-bg p-3 text-danger" aria-hidden="true"><AlertTriangle className="h-6 w-6" /></span>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <p className="text-sm text-ink-secondary">{apiError?.message ?? '系统开小差了，请稍后重试'}</p>
      {apiError?.code ? <p className="text-xs text-ink-secondary">错误码：<span className="font-mono">{apiError.code}</span>{apiError.traceId ? <> · traceId：<span className="font-mono">{apiError.traceId}</span></> : null}</p> : null}
      {onRetry ? <Button variant="secondary" className="mt-2" onClick={onRetry} icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>重试</Button> : null}
    </div>
  );
}

export function ForbiddenState({ onBack }: { onBack?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-16 text-center">
      <span className="rounded-full bg-danger-bg p-3 text-danger" aria-hidden="true"><ShieldAlert className="h-7 w-7" /></span>
      <h2 className="text-lg font-semibold text-ink">无权限访问</h2>
      <p className="max-w-md text-sm text-ink-secondary">当前演示角色没有访问该页面或合同的权限。此处的隐藏与拦截仅用于前端演示，真实系统须由服务端校验。</p>
      <div className="mt-3 flex gap-2">
        <Button variant="secondary" onClick={onBack} icon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}>返回上一页</Button>
        <Button allowOffline onClick={() => { window.location.href = '/workbench'; }}>返回工作台</Button>
      </div>
    </div>
  );
}

export function NotFoundState({ onBack }: { onBack?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-16 text-center">
      <span className="rounded-full bg-neutral-bg p-3 text-ink-secondary" aria-hidden="true"><SearchX className="h-7 w-7" /></span>
      <h2 className="text-lg font-semibold text-ink">页面不存在或已被删除</h2>
      <p className="max-w-md text-sm text-ink-secondary">请检查链接是否正确，或返回合同列表继续操作。</p>
      <div className="mt-3 flex gap-2">
        <Button variant="secondary" onClick={onBack} icon={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}>返回上一页</Button>
        <Button allowOffline onClick={() => { window.location.href = '/workbench'; }}>返回工作台</Button>
      </div>
    </div>
  );
}

interface AsyncBoundaryProps {
  loading: boolean;
  error: unknown;
  empty?: boolean;
  emptyState?: ReactNode;
  skeleton?: ReactNode;
  onRetry?: () => void;
  children: ReactNode;
}

export function AsyncBoundary({ loading, error, empty, emptyState, skeleton, onRetry, children }: AsyncBoundaryProps) {
  if (loading) return <>{skeleton ?? <TableSkeleton />}</>;
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (empty) return <>{emptyState ?? <EmptyState title="暂无数据" />}</>;
  return <>{children}</>;
}
