import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNetworkStatus } from '@/contexts/NetworkStatusContext';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  disabledReason?: string;
  block?: boolean;
  /** 离线时仍允许点击（如演示工具重置、重试入口）。 */
  allowOffline?: boolean;
}

const variantClass: Record<Variant, string> = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800 border border-brand-700 disabled:bg-slate-300 disabled:border-slate-300',
  secondary: 'bg-surface text-ink border border-line hover:border-line-strong hover:bg-subtle disabled:text-ink-muted',
  ghost: 'bg-transparent text-ink-secondary border border-transparent hover:bg-subtle hover:text-ink disabled:text-ink-muted',
  danger: 'bg-danger text-white border border-danger hover:bg-red-800 disabled:bg-slate-300 disabled:border-slate-300',
  outline: 'bg-surface text-brand-700 border border-brand-700 hover:bg-info-bg disabled:text-ink-muted disabled:border-line',
};

const sizeClass: Record<Size, string> = {
  sm: 'h-8 px-2.5 text-xs gap-1.5',
  md: 'h-9 px-3.5 text-sm gap-2',
  lg: 'h-10 px-4 text-sm gap-2',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, icon, disabledReason, block, allowOffline = false, className, children, disabled, title, ...rest },
  ref,
) {
  const { offline } = useNetworkStatus();
  const childText = typeof children === 'string' ? children : Array.isArray(children) ? children.filter((child) => typeof child === 'string').join('') : '';
  const isMutationLabel = /保存|提交|发起|确认|登记|完成|停用|删除|作废|转交|加签|通过|拒绝|退回|撤回/.test(childText);
  const blockedByNetwork = offline && !allowOffline && (rest.type === 'submit' || variant === 'primary' || variant === 'danger' || isMutationLabel);
  const networkReason = blockedByNetwork ? '网络已断开，恢复连接后才能提交' : undefined;
  const isDisabled = Boolean(disabled || loading || blockedByNetwork);
  const reasonId = disabledReason || networkReason ? `reason-${rest.id ?? rest.name ?? 'button'}` : undefined;
  return (
    <>
      <button
        ref={ref}
        type={rest.type ?? 'button'}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        aria-describedby={reasonId}
        title={networkReason ?? disabledReason ?? title}
        className={cn(
          'inline-flex select-none items-center justify-center whitespace-nowrap rounded-control font-medium transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700 focus-visible:outline-offset-2 disabled:cursor-not-allowed',
          variantClass[variant],
          sizeClass[size],
          block && 'w-full',
          className,
        )}
        {...rest}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : icon}
        {children}
      </button>
      {disabledReason || networkReason ? <span id={reasonId} className="sr-only">{networkReason ?? disabledReason}</span> : null}
    </>
  );
});

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  children: ReactNode;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, children, className, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={cn('inline-flex h-8 w-8 items-center justify-center rounded-control text-ink-secondary transition-colors hover:bg-subtle hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700', className)}
      {...rest}
    >
      {children}
    </button>
  );
});
