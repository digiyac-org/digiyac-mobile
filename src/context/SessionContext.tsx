import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  api,
  clearStoredSession,
  loadStoredSession,
  saveStoredSession,
} from '../api/client';
import type { AuthSession } from '../api/types';

interface SessionContextValue {
  session: AuthSession | null;
  ready: boolean;
  signIn: (next: AuthSession) => Promise<void>;
  signOut: () => Promise<void>;
  syncRole: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void loadStoredSession().then((stored) => {
      setSession(stored);
      setReady(true);
    });
  }, []);

  async function signIn(next: AuthSession) {
    await saveStoredSession(next);
    setSession(next);
  }

  async function signOut() {
    await clearStoredSession();
    setSession(null);
  }

  async function syncRole() {
    if (!session) return;
    try {
      const me = await api.auth.me();
      if (me.data && me.data.role !== session.user.role) {
        const refreshed = await api.auth.refresh();
        if (refreshed.data) {
          await signIn(refreshed.data);
        }
      }
    } catch {
      // Ignore transient network errors on background sync
    }
  }

  return (
    <SessionContext.Provider value={{ session, ready, signIn, signOut, syncRole }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
