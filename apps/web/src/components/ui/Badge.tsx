import type { ReactNode } from 'react';
import {
  Activity,
  Archive,
  BadgeCheck,
  Ban,
  CheckCheck,
  CircleCheck,
  CircleDashed,
  ClockAlert,
  FilePenLine,
  FileSignature,
  Flag,
  GitPullRequestArrow,
  MessagesSquare,
  PauseCircle,
  PenLine,
  Stamp,
  Unlink,
  XCircle,
} from 'lucide-react';
import type { ContractStatus } from '@/api/types';
import { STATUS_META } from '@/domain/contractStatus';
import { cn } from '@/lib/utils';

type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

const toneClass: Record<Tone, string> = {
  neutral: 'bg-neutral-bg text-ink-secondary border-slate-200',
  info: 'bg-info-bg text-info border-blue-200',
  success: 'bg-success-bg text-success border-emerald-200',
  warning: 'bg-warning-bg text-warning border-amber-200',
  danger: 'bg-danger-bg text-danger border-red-200',
};

export function Badge({ children, tone = 'neutral', className }: { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium', toneClass[tone], className)}>
      {children}
    </span>
  );
}

const statusIcons: Record<ContractStatus, ReactNode> = {
  DRAFT: <FilePenLine className="h-3.5 w-3.5" aria-hidden="true" />,
  REVIEWING: <MessagesSquare className="h-3.5 w-3.5" aria-hidden="true" />,
  REVIEW_COMPLETED: <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />,
  APPROVING: <GitPullRequestArrow className="h-3.5 w-3.5" aria-hidden="true" />,
  APPROVAL_COMPLETED: <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />,
  PENDING_SIGN: <PenLine className="h-3.5 w-3.5" aria-hidden="true" />,
  SIGNING: <Stamp className="h-3.5 w-3.5" aria-hidden="true" />,
  SIGN_COMPLETED: <FileSignature className="h-3.5 w-3.5" aria-hidden="true" />,
  ARCHIVING: <Archive className="h-3.5 w-3.5" aria-hidden="true" />,
  ARCHIVED: <Archive className="h-3.5 w-3.5" aria-hidden="true" />,
  PERFORMING: <Activity className="h-3.5 w-3.5" aria-hidden="true" />,
  PERFORMANCE_COMPLETED: <Flag className="h-3.5 w-3.5" aria-hidden="true" />,
  SUSPENDED: <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />,
  TERMINATED: <Ban className="h-3.5 w-3.5" aria-hidden="true" />,
  RESCINDED: <Unlink className="h-3.5 w-3.5" aria-hidden="true" />,
  CANCELLED: <XCircle className="h-3.5 w-3.5" aria-hidden="true" />,
};

export function StatusBadge({ status, reapprovalRequired, className }: { status: ContractStatus; reapprovalRequired?: boolean; className?: string }) {
  const meta = STATUS_META[status];
  return (
    <span className={cn('inline-flex flex-wrap items-center gap-1', className)}>
      <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium', toneClass[meta.tone])} title={meta.description}>
        {statusIcons[status]}
        <span>{meta.label}</span>
      </span>
      {reapprovalRequired ? <Badge tone="warning"><ClockAlert className="h-3 w-3" aria-hidden="true" />待重提</Badge> : null}
    </span>
  );
}

export function PlanStatusBadge({ status }: { status: 'PENDING' | 'PARTIAL' | 'COMPLETED' | 'OVERDUE' }) {
  if (status === 'COMPLETED') return <Badge tone="success"><CircleCheck className="h-3 w-3" aria-hidden="true" />已完成</Badge>;
  if (status === 'PARTIAL') return <Badge tone="warning"><CircleDashed className="h-3 w-3" aria-hidden="true" />部分完成</Badge>;
  if (status === 'OVERDUE') return <Badge tone="danger"><ClockAlert className="h-3 w-3" aria-hidden="true" />已超期</Badge>;
  return <Badge tone="neutral"><CircleDashed className="h-3 w-3" aria-hidden="true" />未开始</Badge>;
}
