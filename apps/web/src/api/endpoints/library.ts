import { request } from '@/api/client';
import type { Category, FileRef, LibraryItem, LibraryKind, PageResult } from '@/api/types';

const RESOURCE: Record<LibraryKind, string> = {
  template: 'templates',
  clause: 'clauses',
  sample: 'samples',
};

const CATEGORY_RESOURCE: Record<LibraryKind, string> = {
  template: 'template-categories',
  clause: 'clause-categories',
  sample: 'sample-categories',
};

export interface LibraryFilters {
  categoryId?: string;
  keyword?: string;
  status?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export interface LibraryDraft {
  name: string;
  code?: string;
  categoryId: string;
  status?: LibraryItem['status'];
  description?: string;
  body?: string;
  tags?: string[];
  mainFile?: FileRef;
  publisher?: string;
  publishedAt?: string;
  authorizedOrgIds?: string[];
  fieldBindings?: string[];
}

export const libraryApi = {
  categories(kind: LibraryKind): Promise<Category[]> {
    return request<Category[]>('GET', `/${CATEGORY_RESOURCE[kind]}`);
  },
  list(kind: LibraryKind, filters: LibraryFilters): Promise<PageResult<LibraryItem>> {
    return request<PageResult<LibraryItem>>('GET', `/${RESOURCE[kind]}`, { query: filters });
  },
  detail(kind: LibraryKind, id: string): Promise<LibraryItem> {
    return request<LibraryItem>('GET', `/${RESOURCE[kind]}/${id}`);
  },
  create(kind: LibraryKind, draft: LibraryDraft): Promise<LibraryItem> {
    return request<LibraryItem>('POST', `/${RESOURCE[kind]}`, { body: draft });
  },
  update(kind: LibraryKind, id: string, draft: LibraryDraft & { version: number }): Promise<LibraryItem> {
    return request<LibraryItem>('PUT', `/${RESOURCE[kind]}/${id}`, { body: draft });
  },
  remove(kind: LibraryKind, id: string): Promise<{ ok: true }> {
    return request<{ ok: true }>('DELETE', `/${RESOURCE[kind]}/${id}`, { body: { reason: '删除库项目' } });
  },
  setStatus(kind: LibraryKind, id: string, status: 'ENABLED' | 'DISABLED'): Promise<LibraryItem> {
    return request<LibraryItem>('POST', `/${RESOURCE[kind]}/${id}/status`, { body: { status } });
  },
  preview(kind: LibraryKind, id: string): Promise<{ kind: LibraryKind; title: string; sections: Array<{ title: string; content: string }>; file?: FileRef }> {
    return request('GET', `/${RESOURCE[kind]}/${id}/preview`);
  },
  importItems(kind: LibraryKind): Promise<{ total: number; success: number; failed: number }> {
    return request('POST', `/${RESOURCE[kind]}/import`, { body: { fileId: 'mock-import' } });
  },
  exportItems(kind: LibraryKind): Promise<{ fileName: string; downloadUrl: string }> {
    return request('GET', `/${RESOURCE[kind]}/export`);
  },
};
