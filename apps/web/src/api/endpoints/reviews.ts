import { request } from '@/api/client';
import type { CommentItem, ReviewOpinion, ReviewRound, TaskItem } from '@/api/types';

export const reviewsApi = {
  rounds(contractId: string): Promise<ReviewRound[]> {
    return request<ReviewRound[]>('GET', `/contracts/${contractId}/reviews`);
  },
  current(contractId: string): Promise<ReviewRound | null> {
    return request<ReviewRound | null>('GET', `/contracts/${contractId}/reviews/current`);
  },
  start(contractId: string, reviewerIds: string[]): Promise<ReviewRound> {
    return request<ReviewRound>('POST', `/contracts/${contractId}/reviews`, { body: { reviewerIds } });
  },
  detail(roundId: string): Promise<ReviewRound> {
    return request<ReviewRound>('GET', `/reviews/${roundId}`);
  },
  opinions(roundId: string): Promise<ReviewOpinion[]> {
    return request<ReviewOpinion[]>('GET', `/reviews/${roundId}/opinions`);
  },
  submitOpinion(roundId: string, conclusion: ReviewOpinion['conclusion'], content: string): Promise<ReviewOpinion> {
    return request<ReviewOpinion>('POST', `/reviews/${roundId}/opinions`, { body: { conclusion, content } });
  },
  updateOpinion(roundId: string, opinionId: string, conclusion: ReviewOpinion['conclusion'], content: string): Promise<ReviewOpinion> {
    return request<ReviewOpinion>('PUT', `/reviews/${roundId}/opinions/${opinionId}`, { body: { conclusion, content } });
  },
  finalize(roundId: string): Promise<ReviewRound> {
    return request<ReviewRound>('POST', `/reviews/${roundId}/finalize`);
  },
  nextRound(roundId: string, reviewerIds: string[]): Promise<ReviewRound> {
    return request<ReviewRound>('POST', `/reviews/${roundId}/next-round`, { body: { source: 'CURRENT', reviewerIds } });
  },
  complete(roundId: string): Promise<{ contract: unknown }> {
    return request<{ contract: unknown }>('POST', `/reviews/${roundId}/complete`);
  },
  remind(roundId: string, userIds: string[]): Promise<{ ok: true }> {
    return request<{ ok: true }>('POST', `/reviews/${roundId}/remind`, { body: { userIds } });
  },
  comments(roundId: string): Promise<CommentItem[]> {
    return request<CommentItem[]>('GET', `/reviews/${roundId}/comments`);
  },
  addComment(roundId: string, content: string, scope: 'INTERNAL' | 'EXTERNAL' = 'INTERNAL'): Promise<CommentItem> {
    return request<CommentItem>('POST', `/reviews/${roundId}/comments`, { body: { content, scope } });
  },
  tasks(roundId: string): Promise<TaskItem[]> {
    return request<ReviewRound>('GET', `/reviews/${roundId}/process`).then((round) => round.tasks);
  },
};
