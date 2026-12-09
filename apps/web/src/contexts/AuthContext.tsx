import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/api';
import type { DemoRoleKey, Me } from '@/api/types';
import { SESSION_STORAGE_KEY as SESSION_KEY } from '@/domain/constants';

interface AuthContextValue {
  me: Me | null;
  loading: boolean;
  switching: boolean;
  login: (username: string, password: string) => Promise<Me>;
  logout: () => Promise<void>;
  switchRole: (roleKey: DemoRoleKey) => Promise<Me>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function hasStoredSession(): boolean {
  try {
    return Boolean(window.sessionStorage.getItem(SESSION_KEY));
  } catch {
    return false;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    let active = true;
    if (!hasStoredSession()) {
      setLoading(false);
      return () => {
        active = false;
      };
    }
    authApi
      .me()
      .then((result) => {
        if (active) setMe(result);
      })
      .catch(() => {
        if (active) setMe(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const response = await authApi.login(username, password);
    setMe(response.me);
    queryClient.clear();
    return response.me;
  }, [queryClient]);

  const logout = useCallback(async () => {
    await authApi.logout();
    setMe(null);
    queryClient.clear();
  }, [queryClient]);

  const switchRole = useCallback(async (roleKey: DemoRoleKey) => {
    setSwitching(true);
    try {
      const next = await authApi.switchRole(roleKey);
      setMe(next);
      await queryClient.resetQueries();
      return next;
    } finally {
      setSwitching(false);
    }
  }, [queryClient]);

  const refreshMe = useCallback(async () => {
    const next = await authApi.me();
    setMe(next);
  }, []);

  const value = useMemo(
    () => ({ me, loading, switching, login, logout, switchRole, refreshMe }),
    [me, loading, switching, login, logout, switchRole, refreshMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
