import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type AuthRole = 'student' | 'teacher';

export interface AuthUser {
  id: string;
  email: string;
  role: AuthRole;
  lycee: string;
  ville: string;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterInput {
  role: AuthRole;
  email: string;
  lycee: string;
  ville: string;
  password: string;
}

interface AuthResult {
  ok: boolean;
  message?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthResult>;
  register: (input: RegisterInput) => Promise<AuthResult>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function readErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    if (data && typeof data.message === 'string' && data.message.trim()) return data.message;
  } catch {}
  return fallback;
}

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.toString();
  return input?.url || '';
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Session courante au chargement (cookie HttpOnly envoyé automatiquement)
  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = await res.json().catch(() => null);
        return data?.user || null;
      })
      .then((u) => {
        if (!cancelled) setUser(u);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Intercepte les 401 « session requise » (AUTH_REQUIRED) pour revenir à l'écran de connexion.
  // Les 401 de clé IA (API_KEY_REQUIRED / API_KEY_INVALID) ne sont pas concernés.
  useEffect(() => {
    const originalFetch = window.fetch;
    const wrapped = async (input: RequestInfo | URL, init?: RequestInit) => {
      const res = await originalFetch(input, init);
      try {
        const url = requestUrl(input);
        if (res.status === 401 && url.includes('/api/') && !url.includes('/api/auth/')) {
          const body = await res
            .clone()
            .json()
            .catch(() => null);
          if (body?.error === 'AUTH_REQUIRED') {
            window.dispatchEvent(new CustomEvent('sidriss:auth-expired'));
          }
        }
      } catch {}
      return res;
    };
    window.fetch = wrapped as typeof window.fetch;
    return () => {
      if (window.fetch === wrapped) window.fetch = originalFetch;
    };
  }, []);

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener('sidriss:auth-expired', onExpired);
    return () => window.removeEventListener('sidriss:auth-expired', onExpired);
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.user) {
        return { ok: false, message: typeof data?.message === 'string' ? data.message : 'Connexion impossible.' };
      }
      setUser(data.user as AuthUser);
      return { ok: true };
    } catch {
      return { ok: false, message: 'Serveur injoignable. Vérifie ta connexion puis réessaie.' };
    }
  }, []);

  const register = useCallback(async (input: RegisterInput): Promise<AuthResult> => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(input),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.user) {
        return {
          ok: false,
          message: typeof data?.message === 'string' ? data.message : 'Inscription impossible.',
        };
      }
      setUser(data.user as AuthUser);
      return { ok: true };
    } catch {
      return { ok: false, message: 'Serveur injoignable. Vérifie ta connexion puis réessaie.' };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } catch {}
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé à l’intérieur de AuthProvider.');
  return ctx;
}
