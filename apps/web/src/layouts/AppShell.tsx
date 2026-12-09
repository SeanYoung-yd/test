import { Suspense, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { WifiOff } from 'lucide-react';
import { Sidebar } from '@/layouts/Sidebar';
import { Topbar } from '@/layouts/Topbar';
import { DemoToolsPanel } from '@/components/dev/DemoToolsPanel';
import { TableSkeleton } from '@/components/feedback/States';
import { useAuth } from '@/contexts/AuthContext';
import { NetworkStatusProvider, useNetworkStatus } from '@/contexts/NetworkStatusContext';
import { useToast } from '@/contexts/ToastContext';
import { cn } from '@/lib/utils';

function OfflineBanner() {
  const { offline, browserOffline, demoOffline } = useNetworkStatus();
  const queryClient = useQueryClient();
  const { success } = useToast();
  const wasOffline = useRef(false);

  useEffect(() => {
    if (wasOffline.current && !offline) {
      success('网络已恢复，正在重试之前失败的数据请求');
      void queryClient.refetchQueries({ type: 'active' });
    }
    wasOffline.current = offline;
  }, [offline, queryClient, success]);

  if (!offline) return null;

  return (
    <div role="status" aria-live="polite" className="flex flex-wrap items-center gap-2 border-b border-warning bg-warning-bg px-3 py-2 text-sm text-warning md:px-6">
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        {browserOffline ? '网络已断开' : '演示环境已模拟离线'}
        {demoOffline && !browserOffline ? '（演示工具开关）' : ''}：提交类操作已禁用，恢复连接后可重试。
      </span>
      <button
        type="button"
        onClick={() => { void queryClient.refetchQueries({ type: 'active' }); }}
        className="rounded-control border border-warning px-2 py-1 text-xs font-medium hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700"
      >
        立即重试
      </button>
    </div>
  );
}

function AppShellContent() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { me, switching } = useAuth();
  const queryClient = useQueryClient();
  const mainRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const wasMobileOpen = useRef(false);
  const restoreTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
    const timer = window.setTimeout(() => mainRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  useEffect(() => {
    if (!me?.userId) return;
    const timer = window.setTimeout(() => { void queryClient.refetchQueries({ type: 'active' }); }, 60);
    return () => window.clearTimeout(timer);
  }, [me?.userId, me?.roleKeys, queryClient]);

  useEffect(() => {
    if (wasMobileOpen.current && !mobileOpen) {
      restoreTimer.current = window.setTimeout(() => menuButtonRef.current?.focus(), 40);
    }
    wasMobileOpen.current = mobileOpen;
    return () => {
      if (restoreTimer.current) window.clearTimeout(restoreTimer.current);
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <div className="min-h-screen bg-page">
      <a href="#main" className="skip-link">跳到主内容</a>
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="min-w-0 md:ml-[72px] xl:ml-60">
        <OfflineBanner />
        <Topbar onOpenMenu={() => setMobileOpen(true)} navOpen={mobileOpen} menuButtonRef={menuButtonRef} />
        <main id="main" ref={mainRef} tabIndex={-1} className={cn('page-pad content-max outline-none', !me?.isAdmin && 'mobile-safe-bottom md:pb-8')}>
          <Suspense fallback={<TableSkeleton rows={4} columns={4} />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <DemoToolsPanel />
      {switching ? (
        <div className="fixed inset-0 z-[65] flex items-center justify-center bg-white/60" role="status" aria-live="polite">
          <p className="rounded-card border border-line bg-surface px-4 py-3 text-sm text-ink shadow-overlay">正在切换演示角色…</p>
        </div>
      ) : null}
    </div>
  );
}

export function AppShell() {
  return (
    <NetworkStatusProvider>
      <AppShellContent />
    </NetworkStatusProvider>
  );
}
