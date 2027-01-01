'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { VerifiedSession } from '@/lib/voting-store.mjs';

type Session = { configured: boolean; user: VerifiedSession | null; loading: boolean; refresh: () => Promise<void> };
const Context = createContext<Session | null>(null);
export function KickSessionProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ configured: boolean; user: VerifiedSession | null; loading: boolean }>({
    configured: false, user: null, loading: true
  });
  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/session', { cache: 'no-store' });
      if (!response.ok) throw Error();
      const data = await response.json();
      setState({ configured: !!data.configured, user: data.user || null, loading: false });
    } catch { setState({ configured: false, user: null, loading: false }); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  return <Context.Provider value={{ ...state, refresh }}>{children}</Context.Provider>;
}
export function useKickSession() {
  const session = useContext(Context);
  if (!session) throw new Error('KickSessionProvider is required');
  return session;
}
