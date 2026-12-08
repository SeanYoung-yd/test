import { useQuery } from '@tanstack/react-query';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  Building2,
  FileText,
  FormInput,
  Handshake,
  LayoutDashboard,
  Library,
  ListChecks,
  MessageSquare,
  Settings,
  ShieldCheck,
  Tags,
  Users,
  Workflow,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { messagesApi, tasksApi } from '@/api';
import { hasPermission } from '@/domain/access';
import { cn } from '@/lib/utils';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  permission?: string;
  adminOnly?: boolean;
  badge?: 'tasks' | 'messages';
}

interface NavGroup {
  title?: string;
  items: NavItem[];
  adminOnly?: boolean;
}

const groups: NavGroup[] = [
  {
    items: [
      { to: '/workbench', label: '工作台', icon: LayoutDashboard },
      { to: '/contracts', label: '我的合同', icon: FileText, permission: 'contract:read' },
      { to: '/tasks', label: '任务中心', icon: ListChecks, badge: 'tasks' },
      { to: '/messages', label: '消息', icon: MessageSquare, badge: 'messages' },
    ],
  },
  {
    title: '知识库',
    items: [
      { to: '/library/templates', label: '模板库', icon: BookOpen },
      { to: '/library/clauses', label: '条款库', icon: Library },
      { to: '/library/samples', label: '范本库', icon: Tags },
    ],
  },
  {
    title: '管理后台',
    adminOnly: true,
    items: [
      { to: '/admin/members', label: '成员', icon: Users, adminOnly: true },
      { to: '/admin/orgs', label: '组织', icon: Building2, adminOnly: true },
      { to: '/admin/roles', label: '角色', icon: ShieldCheck, adminOnly: true },
      { to: '/admin/counterparties', label: '相对方', icon: Handshake, adminOnly: true },
      { to: '/admin/contract-types', label: '合同类型', icon: FileText, adminOnly: true },
      { to: '/admin/performance-types', label: '履约类型', icon: Activity, adminOnly: true },
      { to: '/admin/fields', label: '字段池', icon: FormInput, adminOnly: true },
      { to: '/admin/forms', label: '表单', icon: Settings, adminOnly: true },
      { to: '/admin/workflows', label: '流程配置', icon: Workflow, adminOnly: true },
    ],
  },
];

interface SidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ mobileOpen, onClose }: SidebarProps) {
  const { me } = useAuth();
  const isAdmin = Boolean(me?.isAdmin);
  const { data: counts } = useQuery({
    queryKey: ['taskCounts'],
    queryFn: () => tasksApi.counts(),
    enabled: Boolean(me) && !isAdmin,
    staleTime: 15000,
  });
  const { data: unread } = useQuery({
    queryKey: ['messages', 'unread'],
    queryFn: () => messagesApi.unreadCount(),
    enabled: Boolean(me),
    staleTime: 15000,
  });

  const visibleGroups = groups.filter((group) => {
    if (isAdmin) return group.title === '管理后台';
    if (group.adminOnly) return false;
    return true;
  });

  return (
    <>
      {mobileOpen ? (
        <div className="fixed inset-0 z-[39] bg-slate-900/45 md:hidden" onClick={onClose} aria-hidden="true" />
      ) : null}
      <aside
        id="app-sidebar"
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-[280px] flex-col bg-brand-900 text-slate-200 transition-transform duration-200 md:w-[72px] md:translate-x-0 xl:w-60',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="主导航"
      >
        <div className="flex h-14 items-center gap-2 border-b border-white/10 px-4 xl:px-5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-brand-700 text-sm font-bold text-white" aria-hidden="true">MF</span>
          <span className="hidden min-w-0 xl:block">
            <span className="block truncate text-sm font-semibold text-white">MF3 合同管理</span>
            <span className="block truncate text-[11px] text-slate-300">合同全生命周期</span>
          </span>
          <button type="button" onClick={onClose} className="ml-auto rounded p-1 text-slate-300 hover:bg-white/10 md:hidden" aria-label="关闭导航菜单">
            ×
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label="功能菜单">
          {visibleGroups.map((group, groupIndex) => (
            <div key={group.title ?? `group-${groupIndex}`} className={cn(groupIndex > 0 && 'mt-4 border-t border-white/10 pt-3')}>
              {group.title ? <p className="mb-1 hidden px-2.5 text-[11px] font-medium uppercase tracking-wider text-slate-400 xl:block">{group.title}</p> : null}
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  if (item.permission && !hasPermission(me, item.permission)) return null;
                  const Icon = item.icon;
                  const badgeCount = item.badge === 'tasks' ? counts?.pending ?? 0 : item.badge === 'messages' ? unread?.count ?? 0 : 0;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        onClick={onClose}
                        title={item.label}
                        className={({ isActive }) => cn(
                          'group flex items-center gap-2.5 rounded-control px-2.5 py-2 text-sm transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white',
                          isActive ? 'bg-brand-700 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white',
                        )}
                      >
                        <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                        <span className="hidden min-w-0 flex-1 truncate xl:inline">{item.label}</span>
                        {badgeCount > 0 ? (
                          <span className="ml-auto rounded-full bg-brand-600 px-1.5 py-0.5 text-[10px] font-semibold tabular text-white" aria-label={`${badgeCount} 条`}>{badgeCount > 99 ? '99+' : badgeCount}</span>
                        ) : null}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="border-t border-white/10 px-3 py-3 text-[11px] text-slate-400">
          <p className="hidden xl:block">演示环境 · 数据为虚构 mock</p>
          <p className="text-center xl:hidden" aria-hidden="true">演示</p>
        </div>
      </aside>
    </>
  );
}
