import { request } from '@/api/client';
import type { DashboardSummary } from '@/api/types';

export const dashboardApi = {
  summary(): Promise<DashboardSummary> {
    return request<DashboardSummary>('GET', '/workbench/summary');
  },
};
