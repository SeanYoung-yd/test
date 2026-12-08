import { request } from '@/api/client';
import type {
  CompareResult,
  ContractDetail,
  ContractFilters,
  ContractSummary,
  ContractVersion,
  FileRef,
  FormSchema,
  FormValues,
  PageResult,
  PerformancePlanDraft,
  StageTab,
  TimelineNode,
  WorkflowMatchResult,
} from '@/api/types';

export interface ContractListResult extends PageResult<ContractSummary> {
  tabCounts: Record<StageTab, number>;
}

export interface CreateContractRequest {
  typeId: string;
  orgId: string | null;
  mainFileSource: 'TEMPLATE' | 'UPLOAD';
  templateId?: string;
  mainFile: FileRef | null;
  attachments: FileRef[];
  formData: FormValues;
  plans: PerformancePlanDraft[];
  body?: string;
}

export interface UpdateContractRequest {
  typeId?: string;
  orgId?: string;
  formData?: FormValues;
  mainFile?: FileRef;
  attachments?: FileRef[];
  plans?: PerformancePlanDraft[];
  body?: string;
  version: number;
}

export interface ContractFormResult {
  schema: FormSchema;
  data: FormValues;
  readonly: boolean;
}

export const contractsApi = {
  list(filters: ContractFilters): Promise<ContractListResult> {
    return request<ContractListResult>('GET', '/contracts', { query: filters });
  },
  create(payload: CreateContractRequest): Promise<ContractDetail> {
    return request<ContractDetail>('POST', '/contracts', { body: payload });
  },
  detail(id: string): Promise<ContractDetail> {
    return request<ContractDetail>('GET', `/contracts/${id}`);
  },
  update(id: string, payload: UpdateContractRequest): Promise<ContractDetail> {
    return request<ContractDetail>('PATCH', `/contracts/${id}`, { body: payload });
  },
  remove(id: string, reason: string): Promise<{ ok: true }> {
    return request<{ ok: true }>('DELETE', `/contracts/${id}`, { body: { reason } });
  },
  cancel(id: string, reason: string): Promise<{ ok: true }> {
    return request<{ ok: true }>('POST', `/contracts/${id}/cancel`, { body: { reason } });
  },
  versions(id: string): Promise<ContractVersion[]> {
    return request<ContractVersion[]>('GET', `/contracts/${id}/versions`);
  },
  createReedit(id: string): Promise<ContractDetail> {
    return request<ContractDetail>('POST', `/contracts/${id}/versions`, { body: { expectedVersion: 1 } });
  },
  timeline(id: string): Promise<TimelineNode[]> {
    return request<TimelineNode[]>('GET', `/contracts/${id}/timeline`);
  },
  compare(id: string, targetVersionNo?: number): Promise<CompareResult> {
    return request<CompareResult>('GET', `/contracts/${id}/compare`, { query: targetVersionNo ? { targetVersionNo: String(targetVersionNo) } : undefined });
  },
  workflowMatch(id: string, stage: 'REVIEW' | 'APPROVAL'): Promise<WorkflowMatchResult> {
    return request<WorkflowMatchResult>('GET', `/contracts/${id}/workflow-match`, { query: { stage } });
  },
  form(id: string): Promise<ContractFormResult> {
    return request<ContractFormResult>('GET', `/contracts/${id}/form`);
  },
  saveForm(id: string, data: FormValues, version: number): Promise<ContractDetail> {
    return request<ContractDetail>('PUT', `/contracts/${id}/form`, { body: { data, version } });
  },
  attachFile(id: string, file: FileRef, role: 'MAIN' | 'ATTACHMENT'): Promise<ContractDetail> {
    return request<ContractDetail>('POST', `/contracts/${id}/files`, { body: { fileId: file.id, file, role } });
  },
  deleteFile(id: string, fileId: string): Promise<ContractDetail> {
    return request<ContractDetail>('DELETE', `/contracts/${id}/files/${fileId}`, { body: { reason: '用户删除附件' } });
  },
  comments(id: string, scope?: 'INTERNAL' | 'EXTERNAL'): Promise<import('@/api/types').CommentItem[]> {
    return request('GET', `/contracts/${id}/comments`, { query: scope ? { scope } : undefined });
  },
  addComment(id: string, content: string, scope: 'INTERNAL' | 'EXTERNAL' = 'INTERNAL'): Promise<import('@/api/types').CommentItem> {
    return request('POST', `/contracts/${id}/comments`, { body: { content, scope } });
  },
};

export interface PresignResult {
  fileId: string;
  uploadUrl: string;
}

export const filesApi = {
  presign(name: string, size: number, ext: string): Promise<PresignResult> {
    return request<PresignResult>('POST', '/files/presign-upload', { body: { name, size, ext } });
  },
  complete(fileId: string, name: string, size: number): Promise<FileRef> {
    return request<FileRef>('POST', '/files/complete-upload', { body: { fileId, name, size } });
  },
};
