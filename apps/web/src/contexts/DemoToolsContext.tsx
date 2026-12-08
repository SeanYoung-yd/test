import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { demoApi } from '@/api';
import type { DemoConfig } from '@/api/types';
import { USE_MOCK } from '@/api/client';

interface DemoToolsContextValue {
  config: DemoConfig | null;
  demoMode: boolean;
  update: (patch: Partial<DemoConfig>) => Promise<void>;
  reset: () => Promise<void>;
  refresh: () => Promise<void>;
}

const DemoToolsContext = createContext<DemoToolsContextValue | null>(null);

export function DemoToolsProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<DemoConfig | null>(null);

  const refresh = useCallback(async () => {
    if (!USE_MOCK) return;
    try {
      const state = await demoApi.state();
      setConfig(state);
    } catch {
      setConfig(null);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const update = useCallback(async (patch: Partial<DemoConfig>) => {
    const next = await demoApi.config(patch);
    setConfig(next);
  }, []);

  const reset = useCallback(async () => {
    const result = await demoApi.reset();
    setConfig({
      delayMode: 'NORMAL',
      delayMs: 300,
      fault: 'NONE',
      offline: false,
      seedVersion: result.seedVersion,
      mockMode: true,
    });
  }, []);

  const value = useMemo(
    () => ({ config, demoMode: USE_MOCK, update, reset, refresh }),
    [config, update, reset, refresh],
  );

  return <DemoToolsContext.Provider value={value}>{children}</DemoToolsContext.Provider>;
}

export function useDemoTools(): DemoToolsContextValue {
  const context = useContext(DemoToolsContext);
  if (!context) throw new Error('useDemoTools must be used within DemoToolsProvider');
  return context;
}
