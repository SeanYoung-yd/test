import { useRouteError } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function RouteErrorPage() {
  const error = useRouteError();
  return (
    <div className="flex min-h-screen items-center justify-center bg-page p-6">
      <div className="card max-w-lg p-8 text-center" role="alert">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger"><AlertTriangle className="h-6 w-6" aria-hidden="true" /></span>
        <h1 className="mt-3 text-xl font-semibold text-ink">页面加载失败</h1>
        <p className="mt-1 text-sm text-ink-secondary">路由渲染发生异常。可重试或返回工作台。</p>
        <p className="mt-2 break-words text-xs text-ink-secondary">{error instanceof Error ? error.message : '未知错误'}</p>
        <div className="mt-4 flex justify-center gap-2">
          <Button variant="secondary" onClick={() => window.location.reload()}>重新加载</Button>
          <Button onClick={() => { window.location.href = '/workbench'; }}>返回工作台</Button>
        </div>
      </div>
    </div>
  );
}
