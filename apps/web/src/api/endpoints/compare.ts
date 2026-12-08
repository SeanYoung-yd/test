import { request } from '@/api/client';
import type { CompareResult } from '@/api/types';

export const compareApi = {
  get(contractId: string): Promise<CompareResult> {
    return request<CompareResult>('GET', `/contracts/${contractId}/compare`);
  },
};
