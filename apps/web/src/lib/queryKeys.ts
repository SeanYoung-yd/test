import type { ContractFilters, TaskFilters } from '@/api/types';

export const qk = {
  me: ['me'] as const,
  dashboard: ['dashboard'] as const,
  contracts: (filters: ContractFilters) => ['contracts', filters] as const,
  contract: (id: string) => ['contract', id] as const,
  contractForm: (id: string) => ['contract', id, 'form'] as const,
  contractVersions: (id: string) => ['contract', id, 'versions'] as const,
  timeline: (id: string) => ['contract', id, 'timeline'] as const,
  compare: (id: string) => ['contract', id, 'compare'] as const,
  review: (id: string) => ['review', id] as const,
  approvals: (id: string) => ['approvals', id] as const,
  signs: (id: string) => ['signs', id] as const,
  archives: (id: string) => ['archives', id] as const,
  performance: (id: string) => ['performance', id] as const,
  tasks: (filters: TaskFilters) => ['tasks', filters] as const,
  taskCounts: ['taskCounts'] as const,
  messages: (filters: Record<string, unknown>) => ['messages', filters] as const,
  unread: ['messages', 'unread'] as const,
  library: (kind: string, filters: Record<string, unknown>) => ['library', kind, filters] as const,
  admin: (resource: string, filters: Record<string, unknown>) => ['admin', resource, filters] as const,
};
