import { request } from '@/api/client';
import type { ApprovalInstance, CommentItem, TimelineNode } from '@/api/types';

export const approvalsApi = {
  list(contractId: string): Promise<ApprovalInstance[]> {
    return request<ApprovalInstance[]>('GET', `/contracts/${contractId}/approvals`);
  },
  current(contractId: string): Promise<ApprovalInstance | null> {
    return request<ApprovalInstance | null>('GET', `/contracts/${contractId}/approvals/current`);
  },
  start(contractId: string): Promise<ApprovalInstance> {
    return request<ApprovalInstance>('POST', `/contracts/${contractId}/approvals`, { body: { version: 1 } });
  },
  detail(id: string): Promise<ApprovalInstance> {
    return request<ApprovalInstance>('GET', `/approvals/${id}`);
  },
  process(id: string): Promise<{ instance: ApprovalInstance; versions: import('@/api/types').ContractVersion[]; timeline: TimelineNode[] }> {
    return request('GET', `/approvals/${id}/process`);
  },
  approve(id: string, taskId: string, comment?: string): Promise<ApprovalInstance> {
    return request<ApprovalInstance>('POST', `/approvals/${id}/tasks/${taskId}/approve`, { body: { comment } });
  },
  reject(id: string, taskId: string, reason: string): Promise<ApprovalInstance> {
    return request<ApprovalInstance>('POST', `/approvals/${id}/tasks/${taskId}/reject`, { body: { reason } });
  },
  returnTo(id: string, taskId: string, targetNodeKey: string, reason: string): Promise<ApprovalInstance> {
    return request<ApprovalInstance>('POST', `/approvals/${id}/tasks/${taskId}/return`, { body: { targetNodeKey, reason } });
  },
  transfer(id: string, taskId: string, targetUserId: string, reason: string): Promise<ApprovalInstance> {
    return request<ApprovalInstance>('POST', `/approvals/${id}/tasks/${taskId}/transfer`, { body: { targetUserId, reason } });
  },
  addSign(id: string, taskId: string, payload: { position: 'BEFORE' | 'AFTER'; userIds: string[]; multiMode: 'ALL' | 'ANY'; reason: string }): Promise<ApprovalInstance> {
    return request<ApprovalInstance>('POST', `/approvals/${id}/tasks/${taskId}/add-sign`, { body: payload });
  },
  cc(id: string, taskId: string, userIds: string[]): Promise<{ ok: true }> {
    return request<{ ok: true }>('POST', `/approvals/${id}/tasks/${taskId}/cc`, { body: { userIds } });
  },
  withdraw(id: string, reason: string): Promise<ApprovalInstance> {
    return request<ApprovalInstance>('POST', `/approvals/${id}/withdraw`, { body: { reason } });
  },
  comments(id: string): Promise<CommentItem[]> {
    return request<CommentItem[]>('GET', `/approvals/${id}/comments`);
  },
  addComment(id: string, content: string): Promise<CommentItem> {
    return request<CommentItem>('POST', `/approvals/${id}/comments`, { body: { content } });
  },
};
