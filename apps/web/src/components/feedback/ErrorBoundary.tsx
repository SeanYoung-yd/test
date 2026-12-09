import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  override state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    // 演示环境仅在控制台记录，不上报外部服务
    console.error('Render error boundary:', error, info.componentStack);
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-page p-6">
          <div className="card max-w-lg p-8 text-center" role="alert">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="mt-3 text-xl font-semibold text-ink">页面渲染出现异常</h1>
            <p className="mt-1 text-sm text-ink-secondary">演示环境已捕获渲染错误，未展示堆栈信息。</p>
            <p className="mt-2 break-words text-xs text-ink-secondary">{this.state.message}</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button variant="secondary" onClick={() => this.setState({ hasError: false, message: '' })}>重试</Button>
              <Button onClick={() => { window.location.href = '/workbench'; }}>返回工作台</Button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
