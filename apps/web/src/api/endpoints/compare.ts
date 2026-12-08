import { request } from '@/api/client';
import type { CompareResult } from '@/api/types';

export const compareApi = {
  get(contractId: string, targetVersionNo?: number): Promise<CompareResult> {
    return request<CompareResult>('GET', `/contracts/${contractId}/compare`, { query: targetVersionNo ? { targetVersionNo: String(targetVersionNo) } : undefined });
  },
};
