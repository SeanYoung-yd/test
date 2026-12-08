import { Suspense, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Sidebar } from '@/layouts/Sidebar';
import { Topbar } from '@/layouts/Topbar';
import { DemoToolsPanel } from '@/components/dev/DemoToolsPanel';
import { TableSkeleton } from '@/components/feedback/States';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { me, switching } = useAuth();
  const queryClient = useQueryClient();
  const mainRef = useRef<HTMLElement>(null);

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
        <Topbar onOpenMenu={() => setMobileOpen(true)} navOpen={mobileOpen} />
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
