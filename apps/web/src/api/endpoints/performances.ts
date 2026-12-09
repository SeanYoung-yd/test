import { request } from '@/api/client';
import type { PerformanceCase, PerformancePlan, PerformanceRecord } from '@/api/types';

export interface RecordRequest {
  actualAmount: string;
  declaredRatio: string;
  completedDate: string;
  handlerId: string;
  remark?: string;
  reason?: string;
  version: number;
}

export const performancesApi = {
  types(): Promise<import('@/api/types').PerformanceType[]> {
    return request('GET', '/performance/types');
  },
  detail(contractId: string): Promise<PerformanceCase> {
    return request<PerformanceCase>('GET', `/contracts/${contractId}/performance`);
  },
  start(contractId: string, performanceTypeId: string): Promise<PerformanceCase> {
    return request<PerformanceCase>('POST', `/contracts/${contractId}/performance/start`, { body: { performanceTypeId, version: 1 } });
  },
  addPlan(contractId: string, payload: { name: string; amount: string; taxRate: string; ratio: string; dueDate: string; ownerId: string; allowPartial: boolean }): Promise<PerformancePlan> {
    return request<PerformancePlan>('POST', `/contracts/${contractId}/performance/plans`, { body: payload });
  },
  updatePlan(planId: string, payload: { name: string; amount: string; taxRate: string; ratio: string; dueDate: string; ownerId: string; allowPartial: boolean; version: number }): Promise<PerformancePlan> {
    return request<PerformancePlan>('PUT', `/performance/plans/${planId}`, { body: payload });
  },
  deletePlan(planId: string): Promise<{ ok: true }> {
    return request<{ ok: true }>('DELETE', `/performance/plans/${planId}`, { body: { reason: '删除计划' } });
  },
  record(planId: string, payload: RecordRequest): Promise<PerformancePlan> {
    return request<PerformancePlan>('POST', `/performance/plans/${planId}/records`, { body: payload });
  },
  records(planId: string): Promise<PerformanceRecord[]> {
    return request<PerformanceRecord[]>('GET', `/performance/plans/${planId}/records`);
  },
  complete(planId: string, reason?: string): Promise<PerformancePlan> {
    return request<PerformancePlan>('POST', `/performance/plans/${planId}/complete`, { body: { reason } });
  },
  batchComplete(planIds: string[], reason?: string): Promise<{ success: string[]; failed: Array<{ planId: string; code: string; message: string }> }> {
    return request('POST', '/performance/plans/batch-complete', { body: { planIds, reason } });
  },
  finish(contractId: string, note: string): Promise<PerformanceCase> {
    return request<PerformanceCase>('POST', `/contracts/${contractId}/performance/finish`, { body: { note, version: 1 } });
  },
  remind(planId: string): Promise<{ ok: true }> {
    return request<{ ok: true }>('POST', `/performance/plans/${planId}/remind`);
  },
};
