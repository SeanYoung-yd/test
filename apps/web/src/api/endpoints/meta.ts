import { request } from '@/api/client';
import type { ContractType, OrgRef, PerformanceType, UserRef } from '@/api/types';

export const metaApi = {
  users(): Promise<UserRef[]> {
    return request('GET', '/meta/users');
  },
  orgs(): Promise<OrgRef[]> {
    return request('GET', '/meta/orgs');
  },
  contractTypes(): Promise<ContractType[]> {
    return request('GET', '/meta/contract-types');
  },
  performanceTypes(): Promise<PerformanceType[]> {
    return request('GET', '/meta/performance-types');
  },
};
