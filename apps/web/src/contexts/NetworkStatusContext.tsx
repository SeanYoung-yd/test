import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useDemoTools } from '@/contexts/DemoToolsContext';

export interface NetworkStatusValue {
  offline: boolean;
  browserOffline: boolean;
  demoOffline: boolean;
}

const fallback: NetworkStatusValue = { offline: false, browserOffline: false, demoOffline: false };

const NetworkStatusContext = createContext<NetworkStatusValue>(fallback);

export function NetworkStatusProvider({ children }: { children: ReactNode }) {
  const { config } = useDemoTools();
  const [browserOffline, setBrowserOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine);

  useEffect(() => {
    const goOnline = () => setBrowserOffline(false);
    const goOffline = () => setBrowserOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const demoOffline = Boolean(config?.offline);
  const value = useMemo(
    () => ({ offline: browserOffline || demoOffline, browserOffline, demoOffline }),
    [browserOffline, demoOffline],
  );

  return <NetworkStatusContext.Provider value={value}>{children}</NetworkStatusContext.Provider>;
}

export function useNetworkStatus(): NetworkStatusValue {
  return useContext(NetworkStatusContext);
}
