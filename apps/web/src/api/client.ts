import { ApiError } from '@/api/errors';
import { handleMockRequest } from '@/mocks/adapter';

export interface RequestOptions {
  query?: object;
  body?: unknown;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

function normalizeQuery(query?: object): Record<string, string | undefined> {
  const result: Record<string, string | undefined> = {};
  if (!query) return result;
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== '') result[key] = String(value);
  });
  return result;
}

function buildUrl(path: string, query?: object): string {
  const params = new URLSearchParams();
  Object.entries(normalizeQuery(query)).forEach(([key, value]) => {
    if (value !== undefined) params.set(key, value);
  });
  const qs = params.toString();
  return `${BASE_URL}${path}${qs ? `?${qs}` : ''}`;
}

interface Envelope<T> {
  code: string;
  message: string;
  data: T;
  traceId: string;
}

export async function request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  if (USE_MOCK) {
    const response = await handleMockRequest({
      method,
      path,
      query: normalizeQuery(options.query),
      body: options.body,
      signal: options.signal,
    });
    return response.data as T;
  }

  const response = await fetch(buildUrl(path, options.query), {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Request-Id': `web-${Date.now().toString(36)}`,
      ...options.headers,
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const envelope = payload as Partial<Envelope<unknown>> | null;
    throw new ApiError(
      envelope?.code ?? 'ERR-5000',
      envelope?.message ?? '请求失败',
      response.status,
      envelope?.traceId ?? 'unknown',
    );
  }
  const envelope = payload as Envelope<T>;
  return envelope.data;
}
