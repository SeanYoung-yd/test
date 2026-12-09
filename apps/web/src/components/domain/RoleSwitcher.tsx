import { useId } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { ROLE_DEFINITIONS } from '@/domain/permissions';
import type { DemoRoleKey } from '@/api/types';
import { cn } from '@/lib/utils';

const ROLE_ORDER: DemoRoleKey[] = ['drafter', 'reviewer', 'approver', 'signer', 'archivist', 'performer', 'admin'];

export function RoleSwitcher({ compact = false }: { compact?: boolean }) {
  const { me, switchRole, switching } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const currentRole = me?.roleKeys[0];
  const selectId = useId();
  const hintId = `${selectId}-hint`;

  const onChange = async (roleKey: DemoRoleKey) => {
    if (roleKey === currentRole && me?.userId === ROLE_DEFINITIONS[roleKey].userId) return;
    // 管理员 -> 非管理员：必须在提交新身份前离开 /admin。
    // 否则 AdminGuard 会先于切换完成后的导航看到非管理员 me，将页面重定向到 /403。
    const leavingAdmin = Boolean(me?.isAdmin) && roleKey !== 'admin';
    if (leavingAdmin && window.location.pathname.startsWith('/admin')) {
      navigate('/workbench', { replace: true });
    }
    try {
      const next = await switchRole(roleKey);
      success(`已切换为：${ROLE_DEFINITIONS[roleKey].label}（演示）`);
      if (next.isAdmin && !window.location.pathname.startsWith('/admin')) {
        navigate('/admin/members', { replace: true });
      } else if (!next.isAdmin && window.location.pathname.startsWith('/admin')) {
        navigate('/workbench', { replace: true });
      }
    } catch {
      error('切换角色失败，已保留当前角色');
    }
  };

  return (
    <div className={cn('flex items-center gap-2', compact && 'w-full')}>
      <label htmlFor={selectId} className="sr-only">演示角色切换</label>
      <div className="relative min-w-0">
        <select
          id={selectId}
          value={currentRole ?? ''}
          disabled={switching}
          onChange={(event) => { void onChange(event.target.value as DemoRoleKey); }}
          className="w-full appearance-none rounded-control border border-line bg-surface py-1.5 pl-2.5 pr-7 text-xs font-medium text-ink transition-colors hover:border-line-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-60"
          aria-describedby={hintId}
        >
          {ROLE_ORDER.map((roleKey) => (
            <option key={roleKey} value={roleKey}>{ROLE_DEFINITIONS[roleKey].label}</option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-secondary" aria-hidden="true" />
      </div>
      <span id={hintId} className="hidden whitespace-nowrap text-[11px] text-ink-secondary lg:inline">演示环境，非真实鉴权</span>
    </div>
  );
}
