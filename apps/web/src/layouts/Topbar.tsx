import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bell, Menu, Plus, UserRound } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { messagesApi } from '@/api';
import { RoleSwitcher } from '@/components/domain/RoleSwitcher';
import { hasPermission } from '@/domain/access';
import { ROLE_DEFINITIONS } from '@/domain/permissions';

interface TopbarProps {
  onOpenMenu: () => void;
  navOpen: boolean;
  menuButtonRef?: RefObject<HTMLButtonElement>;
}

export function Topbar({ onOpenMenu, navOpen, menuButtonRef }: TopbarProps) {
  const { me, logout } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const { data: unread } = useQuery({
    queryKey: ['messages', 'unread'],
    queryFn: () => messagesApi.unreadCount(),
    enabled: Boolean(me),
    staleTime: 15000,
  });

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const doLogout = async () => {
    try {
      await logout();
      success('已退出登录');
      navigate('/login', { replace: true });
    } catch {
      error('退出失败，请重试');
    }
  };

  const roleLabel = me?.roleKeys[0] ? ROLE_DEFINITIONS[me.roleKeys[0]].label : '';

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface backdrop-blur">
      <div className="flex h-14 items-center gap-2 px-4 md:px-6">
        <button ref={menuButtonRef} type="button" onClick={onOpenMenu} className="rounded-control p-2 text-ink-secondary hover:bg-subtle md:hidden" aria-label="打开导航菜单" aria-controls="app-sidebar" aria-expanded={navOpen}>
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-ink-secondary">
            {me?.isAdmin ? '管理后台 / 系统配置' : 'MF3 合同管理 / 合同全生命周期'}
          </p>
        </div>
        <div className="flex items-center gap-1.5 md:gap-2">
          {hasPermission(me, 'contract:create') ? (
            <Link to="/contracts/new" className="inline-flex h-8 items-center gap-1 rounded-control bg-brand-700 px-2.5 text-xs font-medium text-white transition-colors hover:bg-brand-800">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">新建合同</span>
            </Link>
          ) : null}
          <Link to="/messages" className="relative rounded-control p-2 text-ink-secondary hover:bg-subtle hover:text-ink" aria-label={`消息中心${unread?.count ? `，${unread.count} 条未读` : ''}`}>
            <Bell className="h-5 w-5" aria-hidden="true" />
            {unread?.count ? <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-danger" aria-hidden="true" /> : null}
          </Link>
          <div className="hidden md:block"><RoleSwitcher /></div>
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={`用户菜单：${me?.name ?? ''}`}
              className="flex items-center gap-1.5 rounded-control px-1.5 py-1 text-sm hover:bg-subtle"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-info-bg text-xs font-semibold text-brand-700" aria-hidden="true">
                {me?.name?.slice(0, 1) ?? <UserRound className="h-4 w-4" />}
              </span>
              <span className="hidden max-w-[96px] truncate text-xs text-ink lg:inline">{me?.name}</span>
            </button>
            {menuOpen ? (
              <div role="menu" className="absolute right-0 top-full mt-1 w-64 rounded-card border border-line bg-surface p-2 shadow-overlay animate-fade-in">
                <div className="border-b border-line px-2.5 py-2">
                  <p className="text-sm font-medium text-ink">{me?.name}</p>
                  <p className="text-xs text-ink-secondary">{roleLabel} · 演示账号</p>
                  <p className="mt-1 text-[11px] text-ink-secondary">演示环境，非真实鉴权</p>
                </div>
                <div className="px-1 py-2 md:hidden"><RoleSwitcher compact /></div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => { void doLogout(); }}
                  className="mt-1 w-full rounded-control px-2.5 py-2 text-left text-sm text-ink hover:bg-subtle"
                >
                  退出登录
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
