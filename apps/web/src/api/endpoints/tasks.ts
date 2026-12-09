import { request } from '@/api/client';
import type { MessageItem, PageResult, TaskFilters, TaskItem, TodoCounts } from '@/api/types';

export const tasksApi = {
  list(filters: TaskFilters): Promise<PageResult<TaskItem>> {
    return request<PageResult<TaskItem>>('GET', '/todos', { query: filters });
  },
  counts(): Promise<TodoCounts> {
    return request<TodoCounts>('GET', '/todos/counts');
  },
  detail(id: string): Promise<TaskItem> {
    return request<TaskItem>('GET', `/todos/${id}`);
  },
};

export const messagesApi = {
  list(filters: { status?: string; type?: string; page?: number; size?: number }): Promise<PageResult<MessageItem>> {
    return request<PageResult<MessageItem>>('GET', '/messages', { query: filters });
  },
  unreadCount(): Promise<{ count: number }> {
    return request<{ count: number }>('GET', '/messages/unread-count');
  },
  read(id: string): Promise<MessageItem> {
    return request<MessageItem>('POST', `/messages/${id}/read`);
  },
  readAll(): Promise<{ count: number }> {
    return request<{ count: number }>('POST', '/messages/read-all');
  },
};
