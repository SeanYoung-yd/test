import { NavLink, Outlet } from 'react-router-dom';
import { Activity, Building2, FileText, FormInput, Handshake, ShieldCheck, Users, Workflow } from 'lucide-react';
import { PageBody } from '@/components/layout/Page';

const ADMIN_NAV = [
  { to: '/admin/members', label: '成员', icon: Users },
  { to: '/admin/orgs', label: '组织', icon: Building2 },
  { to: '/admin/roles', label: '角色', icon: ShieldCheck },
  { to: '/admin/counterparties', label: '相对方', icon: Handshake },
  { to: '/admin/contract-types', label: '合同类型', icon: FileText },
  { to: '/admin/performance-types', label: '履约类型', icon: Activity },
  { to: '/admin/fields', label: '字段池', icon: FormInput },
  { to: '/admin/forms', label: '表单', icon: FormInput },
  { to: '/admin/workflows', label: '流程配置', icon: Workflow },
];

export function AdminLayout() {
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[210px_minmax(0,1fr)]">
      <aside aria-label="管理后台导航" className="min-w-0 max-w-full">
        <nav className="card card-pad w-full max-w-full xl:sticky xl:top-20">
          <p className="mb-2 hidden text-xs font-semibold uppercase tracking-wider text-ink-secondary xl:block">管理后台</p>
          <ul className="flex w-full min-w-0 gap-1 overflow-x-auto xl:flex-col xl:overflow-visible">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.to} className="shrink-0">
                  <NavLink
                    to={item.to}
                    className={({ isActive }) => `flex items-center gap-2 whitespace-nowrap rounded-control px-2.5 py-2 text-sm transition-colors ${isActive ? 'bg-info-bg font-medium text-brand-700' : 'text-ink-secondary hover:bg-subtle hover:text-ink'}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </NavLink>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 hidden text-[11px] text-ink-secondary xl:block">管理员默认无合同业务数据权限；配置变更即时影响 mock（演示）。</p>
        </nav>
      </aside>
      <div className="min-w-0">
        <PageBody><Outlet /></PageBody>
      </div>
    </div>
  );
}
