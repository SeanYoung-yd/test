import { request } from '@/api/client';
import type { DemoRoleKey, LoginResponse, Me } from '@/api/types';

export const authApi = {
  login(username: string, password: string): Promise<LoginResponse> {
    return request<LoginResponse>('POST', '/auth/login', { body: { username, password } });
  },
  logout(): Promise<{ ok: true }> {
    return request<{ ok: true }>('POST', '/auth/logout');
  },
  me(): Promise<Me> {
    return request<Me>('GET', '/auth/me');
  },
  switchRole(roleKey: DemoRoleKey): Promise<Me> {
    return request<Me>('POST', '/auth/demo-role', { body: { roleKey } });
  },
};

export interface DemoState {
  delayMode: 'NONE' | 'NORMAL' | 'SLOW';
  delayMs: number;
  fault: 'NONE' | 'ERR-5000' | 'ERR-4030' | 'ERR-4093' | 'ERR-4040' | 'ERR-4091';
  offline: boolean;
  seedVersion: string;
  mockMode: boolean;
}

export const demoApi = {
  reset(): Promise<{ ok: true; seedVersion: string }> {
    return request<{ ok: true; seedVersion: string }>('POST', '/demo/reset', { body: { confirm: true } });
  },
  config(patch: Partial<DemoState>): Promise<DemoState> {
    return request<DemoState>('POST', '/demo/config', { body: patch });
  },
  state(): Promise<DemoState> {
    return request<DemoState>('GET', '/demo/state');
  },
};
