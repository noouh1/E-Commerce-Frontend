import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { AuthResponse } from './api';

export type Session = {
  token: string;
  userId: string;
  expiresAt: string;
  name: string;
  email: string;
};

const STORAGE_KEY = 'vitrine.session';

function decodeClaims(token: string): Record<string, string> {
  try {
    const payload = token.split('.')[1];
    if (!payload) return {};
    const padded = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(padded)
        .split('')
        .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join(''),
    );
    return JSON.parse(json) as Record<string, string>;
  } catch {
    return {};
  }
}

function sessionFrom(response: AuthResponse): Session {
  const claims = decodeClaims(response.token);
  return {
    token: response.token,
    userId: response.userId,
    expiresAt: response.expiresAt,
    name:
      claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ??
      claims.name ??
      claims.unique_name ??
      '',
    email:
      claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] ??
      claims.email ??
      '',
  };
}

function readStored(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session;
    if (!parsed.token || !parsed.expiresAt) return null;
    if (Date.parse(parsed.expiresAt) <= Date.now()) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

type AuthContextValue = {
  session: Session | null;
  signIn: (response: AuthResponse) => Session;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => readStored());

  const signIn = useCallback((response: AuthResponse) => {
    const next = sessionFrom(response);
    setSession(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* a browser with storage blocked still works for this visit */
    }
    return next;
  }, []);

  const signOut = useCallback(() => {
    setSession(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* nothing to clear */
    }
  }, []);

  const value = useMemo(() => ({ session, signIn, signOut }), [session, signIn, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
