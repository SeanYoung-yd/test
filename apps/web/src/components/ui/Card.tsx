import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface CardProps {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section' | 'article';
}

export function Card({ children, className, as = 'div' }: CardProps) {
  const Tag = as;
  return <Tag className={cn('card', className)}>{children}</Tag>;
}

interface SectionCardProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}

export function SectionCard({ title, description, actions, children, className, id }: SectionCardProps) {
  return (
    <section id={id} className={cn('card', className)} aria-labelledby={id ? `${id}-title` : undefined}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3.5 md:px-5">
        <div className="min-w-0">
          <h2 id={id ? `${id}-title` : undefined} className="text-base font-semibold text-ink">{title}</h2>
          {description ? <p className="mt-0.5 text-sm text-ink-secondary">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </header>
      <div className="card-pad">{children}</div>
    </section>
  );
}

export function BentoGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('grid grid-cols-1 gap-4 md:grid-cols-12', className)}>{children}</div>;
}

interface KpiCardProps {
  label: string;
  value: number | string;
  hint?: string;
  to?: string;
  icon?: ReactNode;
  tone?: 'info' | 'warning' | 'success' | 'neutral';
}

const kpiTone: Record<KpiCardProps['tone'] & string, string> = {
  info: 'bg-info-bg text-info',
  warning: 'bg-warning-bg text-warning',
  success: 'bg-success-bg text-success',
  neutral: 'bg-neutral-bg text-ink-secondary',
};

export function KpiCard({ label, value, hint, to, icon, tone = 'info' }: KpiCardProps) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-ink-secondary">{label}</p>
        {icon ? <span className={cn('rounded-control p-1.5', kpiTone[tone])} aria-hidden="true">{icon}</span> : null}
      </div>
      <p className="mt-2 text-2xl font-semibold tabular text-ink">{value}</p>
      {hint ? <p className="mt-1 text-xs text-ink-secondary">{hint}</p> : null}
    </>
  );
  if (to) {
    return (
      <a href={to} className="card card-pad block transition-colors duration-150 hover:border-brand-700 hover:bg-subtle">
        {content}
      </a>
    );
  }
  return <div className="card card-pad">{content}</div>;
}
