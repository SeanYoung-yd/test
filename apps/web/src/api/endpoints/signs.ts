import { request } from '@/api/client';
import type { CommentItem, FileRef, SealRegistration, SignInstance } from '@/api/types';

export const signsApi = {
  list(contractId: string): Promise<SignInstance[]> {
    return request<SignInstance[]>('GET', `/contracts/${contractId}/signs`);
  },
  current(contractId: string): Promise<SignInstance | null> {
    return request<SignInstance | null>('GET', `/contracts/${contractId}/signs/current`);
  },
  start(contractId: string, handlerId: string): Promise<SignInstance> {
    return request<SignInstance>('POST', `/contracts/${contractId}/signs`, { body: { signMode: 'OFFLINE', handlerId, version: 1 } });
  },
  detail(id: string): Promise<SignInstance> {
    return request<SignInstance>('GET', `/signs/${id}`);
  },
  process(id: string): Promise<{ instance: SignInstance; history: SignInstance[] }> {
    return request('GET', `/signs/${id}/process`);
  },
  handleStart(id: string): Promise<SignInstance> {
    return request<SignInstance>('POST', `/signs/${id}/start`, { body: { version: 1 } });
  },
  seal(id: string, payload: SealRegistration): Promise<SignInstance> {
    return request<SignInstance>('POST', `/signs/${id}/seal-registration`, { body: { ...payload, version: 1 } });
  },
  confirm(id: string): Promise<SignInstance> {
    return request<SignInstance>('POST', `/signs/${id}/confirm`, { body: { version: 1 } });
  },
  reject(id: string, taskId: string, reason: string): Promise<SignInstance> {
    return request<SignInstance>('POST', `/signs/${id}/tasks/${taskId}/reject`, { body: { reason } });
  },
  returnTo(id: string, taskId: string, targetNodeKey: string, reason: string): Promise<SignInstance> {
    return request<SignInstance>('POST', `/signs/${id}/tasks/${taskId}/return`, { body: { targetNodeKey, reason } });
  },
  withdraw(id: string, reason: string, onBehalfOfUserId?: string): Promise<SignInstance> {
    return request<SignInstance>('POST', `/signs/${id}/withdraw`, { body: { reason, onBehalfOfUserId } });
  },
  esign(id: string): Promise<never> {
    return request<never>('POST', `/signs/${id}/esign-submit`);
  },
  comments(id: string): Promise<CommentItem[]> {
    return request<CommentItem[]>('GET', `/signs/${id}/comments`);
  },
  addComment(id: string, content: string): Promise<CommentItem> {
    return request<CommentItem>('POST', `/signs/${id}/comments`, { body: { content } });
  },
};

export const archivesApi = {
  list(contractId: string): Promise<import('@/api/types').ArchiveInstance[]> {
    return request('GET', `/contracts/${contractId}/archives`);
  },
  current(contractId: string): Promise<import('@/api/types').ArchiveInstance | null> {
    return request('GET', `/contracts/${contractId}/archives/current`);
  },
  start(contractId: string, files: FileRef[], remark?: string): Promise<import('@/api/types').ArchiveInstance> {
    return request('POST', `/contracts/${contractId}/archives`, { body: { files, remark, version: 1 } });
  },
  detail(id: string): Promise<import('@/api/types').ArchiveInstance> {
    return request('GET', `/archives/${id}`);
  },
  process(id: string): Promise<{ instance: import('@/api/types').ArchiveInstance; timeline: import('@/api/types').TimelineNode[] }> {
    return request('GET', `/archives/${id}/process`);
  },
  approve(id: string, taskId: string, comment?: string): Promise<import('@/api/types').ArchiveInstance> {
    return request('POST', `/archives/${id}/tasks/${taskId}/approve`, { body: { comment } });
  },
  addSign(id: string, taskId: string, payload: { position: 'BEFORE' | 'AFTER'; userIds: string[]; multiMode: 'ALL' | 'ANY'; reason: string }): Promise<import('@/api/types').ArchiveInstance> {
    return request('POST', `/archives/${id}/tasks/${taskId}/add-sign`, { body: payload });
  },
  transfer(id: string, taskId: string, targetUserId: string, reason: string): Promise<import('@/api/types').ArchiveInstance> {
    return request('POST', `/archives/${id}/tasks/${taskId}/transfer`, { body: { targetUserId, reason } });
  },
  returnTo(id: string, taskId: string, targetNodeKey: string, reason: string): Promise<import('@/api/types').ArchiveInstance> {
    return request('POST', `/archives/${id}/tasks/${taskId}/return`, { body: { targetNodeKey, reason } });
  },
  cc(id: string, taskId: string, userIds: string[]): Promise<{ ok: true }> {
    return request('POST', `/archives/${id}/tasks/${taskId}/cc`, { body: { userIds } });
  },
  withdraw(id: string, reason: string): Promise<import('@/api/types').ArchiveInstance> {
    return request('POST', `/archives/${id}/withdraw`, { body: { reason } });
  },
  retry(id: string): Promise<import('@/api/types').ArchiveInstance> {
    return request('POST', `/archives/${id}/retry`, { body: { version: 1 } });
  },
};
