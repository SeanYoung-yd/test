import { request } from '@/api/client';
import type {
  AdminMember,
  AdminOrg,
  AdminRole,
  ContractType,
  Counterparty,
  FieldDefRecord,
  FormDefinition,
  PageResult,
  PerformanceType,
  WorkflowDefinition,
} from '@/api/types';

export interface AdminFilters {
  keyword?: string;
  status?: string;
  orgId?: string;
  type?: string;
  riskLevel?: string;
  bizType?: string;
  page?: number;
  size?: number;
}

export interface PermissionNode {
  key: string;
  label: string;
  children?: PermissionNode[];
}

export const adminApi = {
  members(filters: AdminFilters): Promise<PageResult<AdminMember>> {
    return request<PageResult<AdminMember>>('GET', '/admin/members', { query: filters });
  },
  createMember(body: Partial<AdminMember>): Promise<AdminMember> {
    return request<AdminMember>('POST', '/admin/members', { body });
  },
  updateMember(id: string, body: Partial<AdminMember>): Promise<AdminMember> {
    return request<AdminMember>('PUT', `/admin/members/${id}`, { body });
  },
  disableMember(id: string, body: { transferToUserId?: string; markPending: boolean }): Promise<AdminMember> {
    return request<AdminMember>('PUT', `/admin/members/${id}`, { body: { ...body, status: 'DISABLED' } });
  },
  orgs(): Promise<AdminOrg[]> {
    return request<AdminOrg[]>('GET', '/admin/orgs/tree');
  },
  createOrg(body: Partial<AdminOrg>): Promise<AdminOrg> {
    return request<AdminOrg>('POST', '/admin/orgs', { body });
  },
  updateOrg(id: string, body: Partial<AdminOrg>): Promise<AdminOrg> {
    return request<AdminOrg>('PUT', `/admin/orgs/${id}`, { body });
  },
  deleteOrg(id: string): Promise<{ ok: true }> {
    return request<{ ok: true }>('DELETE', `/admin/orgs/${id}`);
  },
  roles(filters: AdminFilters): Promise<PageResult<AdminRole>> {
    return request<PageResult<AdminRole>>('GET', '/admin/roles', { query: filters });
  },
  createRole(body: Partial<AdminRole>): Promise<AdminRole> {
    return request<AdminRole>('POST', '/admin/roles', { body });
  },
  updateRole(id: string, body: Partial<AdminRole>): Promise<AdminRole> {
    return request<AdminRole>('PUT', `/admin/roles/${id}`, { body });
  },
  permissions(): Promise<PermissionNode[]> {
    return request<PermissionNode[]>('GET', '/admin/permissions');
  },
  counterparties(filters: AdminFilters): Promise<PageResult<Counterparty>> {
    return request<PageResult<Counterparty>>('GET', '/admin/counterparties', { query: filters });
  },
  createCounterparty(body: Partial<Counterparty>): Promise<Counterparty> {
    return request<Counterparty>('POST', '/admin/counterparties', { body });
  },
  updateCounterparty(id: string, body: Partial<Counterparty>): Promise<Counterparty> {
    return request<Counterparty>('PUT', `/admin/counterparties/${id}`, { body });
  },
  syncCounterparty(id: string): Promise<{ filled: Record<string, string>; source: string }> {
    return request('POST', `/admin/counterparties/${id}/sync`);
  },
  contractTypes(): Promise<ContractType[]> {
    return request<ContractType[]>('GET', '/admin/contract-types');
  },
  createContractType(body: Partial<ContractType>): Promise<ContractType> {
    return request<ContractType>('POST', '/admin/contract-types', { body });
  },
  updateContractType(id: string, body: Partial<ContractType>): Promise<ContractType> {
    return request<ContractType>('PUT', `/admin/contract-types/${id}`, { body });
  },
  setContractTypeEnabled(id: string, enabled: boolean): Promise<ContractType> {
    return request<ContractType>('POST', `/admin/contract-types/${id}/enable`, { body: { enabled } });
  },
  performanceTypes(): Promise<PerformanceType[]> {
    return request<PerformanceType[]>('GET', '/admin/performance-types');
  },
  createPerformanceType(body: Partial<PerformanceType>): Promise<PerformanceType> {
    return request<PerformanceType>('POST', '/admin/performance-types', { body });
  },
  updatePerformanceType(id: string, body: Partial<PerformanceType>): Promise<PerformanceType> {
    return request<PerformanceType>('PUT', `/admin/performance-types/${id}`, { body });
  },
  fields(filters: AdminFilters): Promise<PageResult<FieldDefRecord>> {
    return request<PageResult<FieldDefRecord>>('GET', '/admin/fields', { query: filters });
  },
  createField(body: Partial<FieldDefRecord>): Promise<FieldDefRecord> {
    return request<FieldDefRecord>('POST', '/admin/fields', { body: { ...body, name: body.label } });
  },
  updateField(id: string, body: Partial<FieldDefRecord>): Promise<FieldDefRecord> {
    return request<FieldDefRecord>('PUT', `/admin/fields/${id}`, { body: { ...body, name: body.label } });
  },
  deleteField(id: string): Promise<{ ok: true }> {
    return request<{ ok: true }>('DELETE', `/admin/fields/${id}`);
  },
  forms(filters: AdminFilters): Promise<PageResult<FormDefinition>> {
    return request<PageResult<FormDefinition>>('GET', '/admin/forms', { query: filters });
  },
  createForm(body: Partial<FormDefinition>): Promise<FormDefinition> {
    return request<FormDefinition>('POST', '/admin/forms', { body });
  },
  updateForm(id: string, body: Partial<FormDefinition>): Promise<FormDefinition> {
    return request<FormDefinition>('PUT', `/admin/forms/${id}`, { body });
  },
  publishForm(id: string): Promise<FormDefinition> {
    return request<FormDefinition>('POST', `/admin/forms/${id}/publish`, { body: { version: 1 } });
  },
  workflows(filters: AdminFilters): Promise<PageResult<WorkflowDefinition>> {
    return request<PageResult<WorkflowDefinition>>('GET', '/admin/workflows', { query: filters });
  },
  workflow(id: string): Promise<WorkflowDefinition> {
    return request<WorkflowDefinition>('GET', `/admin/workflows/${id}`);
  },
  createWorkflow(body: Partial<WorkflowDefinition>): Promise<WorkflowDefinition> {
    return request<WorkflowDefinition>('POST', '/admin/workflows', { body });
  },
  updateWorkflow(id: string, body: Partial<WorkflowDefinition>): Promise<WorkflowDefinition> {
    return request<WorkflowDefinition>('PUT', `/admin/workflows/${id}`, { body });
  },
  copyWorkflow(id: string): Promise<WorkflowDefinition> {
    return request<WorkflowDefinition>('POST', `/admin/workflows/${id}/copy`);
  },
  validateWorkflow(id: string): Promise<{ valid: boolean; errors: string[] }> {
    return request('POST', `/admin/workflows/${id}/validate`);
  },
  publishWorkflow(id: string): Promise<WorkflowDefinition> {
    return request<WorkflowDefinition>('POST', `/admin/workflows/${id}/publish`, { body: { version: 1 } });
  },
  disableWorkflow(id: string): Promise<WorkflowDefinition> {
    return request<WorkflowDefinition>('POST', `/admin/workflows/${id}/disable`);
  },
};
