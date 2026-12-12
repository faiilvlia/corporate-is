import React, { createContext, useContext, useEffect, useState } from 'react';
import * as api from '../api';
import { clearTokens, loadTokens, saveTokens } from '../storage/tokens';
import type { RegisterPayload, User } from '../types/api';

export type AuthStatus = 'checking' | 'ready';

interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  login: (username: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth должен использоваться внутри AuthProvider');
  }
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>('checking');

  useEffect(() => {
    api.setUnauthorizedHandler(() => setUser(null));
  }, []);

  useEffect(() => {
    let ignore = false;

    async function restoreSession() {
      try {
        const hasTokens = await loadTokens();
        if (hasTokens) {
          const me = await api.fetchMe();
          if (!ignore) {
            setUser(me);
          }
        }
      } catch {
        await clearTokens();
      } finally {
        if (!ignore) {
          setStatus('ready');
        }
      }
    }

    restoreSession();
    return () => {
      ignore = true;
    };
  }, []);

  async function login(username: string, password: string): Promise<void> {
    const tokens = await api.login(username, password);
    await saveTokens(tokens);
    const me = await api.fetchMe();
    setUser(me);
  }

  async function register(payload: RegisterPayload): Promise<void> {
    await api.register(payload);
    await login(payload.username, payload.password);
  }

  async function logout(): Promise<void> {
    await clearTokens();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, status, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
