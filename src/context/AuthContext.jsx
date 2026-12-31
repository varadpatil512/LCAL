/**
 * AuthContext.jsx — Optional JWT + Google authentication context.
 * Access token is kept in memory only (never localStorage).
 * Silent refresh runs in the background on mount without blocking public pages.
 */

import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';

const AuthContext = createContext(null);

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/+$/, '');

function readCookie(name) {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

function extractApiError(data, fallback) {
  if (!data || typeof data !== 'object') return fallback;
  if (typeof data.detail === 'string') return data.detail;
  for (const val of Object.values(data)) {
    if (Array.isArray(val) && typeof val[0] === 'string') return val[0];
    if (typeof val === 'string') return val;
  }
  return fallback;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const accessTokenRef = useRef(null);
  const csrfTokenRef = useRef('');

  const ensureCsrfToken = useCallback(async () => {
    const existing = csrfTokenRef.current || readCookie('csrftoken');
    if (existing) {
      csrfTokenRef.current = existing;
      return existing;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/csrf`, {
        method: 'GET',
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        csrfTokenRef.current = data.csrfToken || readCookie('csrftoken') || '';
      }
    } catch {
      // Ignore network errors when backend is offline.
    }
    return csrfTokenRef.current;
  }, []);

  const refreshSession = useCallback(async () => {
    const csrfToken = await ensureCsrfToken();
    const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(csrfToken ? { 'X-CSRFToken': csrfToken } : {}),
      },
    });
    if (!res.ok) return false;
    const data = await res.json();
    accessTokenRef.current = data.access || null;
    setUser(data.user || null);
    return true;
  }, [ensureCsrfToken]);

  useEffect(() => {
    // Clear any leftover mock session from earlier builds.
    try {
      window.localStorage.removeItem('lcal_user');
    } catch {
      // Ignore storage restrictions.
    }

    let active = true;
    (async () => {
      try {
        await refreshSession();
      } catch {
        // Silent refresh failure simply leaves user logged out.
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [refreshSession]);

  const login = useCallback(async (email, password) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: extractApiError(data, 'Invalid credentials.') };
      }
      accessTokenRef.current = data.access || null;
      setUser(data.user || null);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to reach authentication server.' };
    }
  }, []);

  const register = useCallback(async (name, email, password) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: extractApiError(data, 'Registration failed.') };
      }
      accessTokenRef.current = data.access || null;
      setUser(data.user || null);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to reach authentication server.' };
    }
  }, []);

  const googleLogin = useCallback(async (credential) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/google`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: extractApiError(data, 'Google sign-in failed.') };
      }
      accessTokenRef.current = data.access || null;
      setUser(data.user || null);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to reach authentication server.' };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      const csrfToken = await ensureCsrfToken();
      await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'X-CSRFToken': csrfToken } : {}),
        },
      });
    } catch {
      // Clear local session even if server request fails.
    } finally {
      accessTokenRef.current = null;
      setUser(null);
    }
  }, [ensureCsrfToken]);

  const authFetch = useCallback(
    async (path, options = {}) => {
      const buildHeaders = () => ({
        ...(options.headers || {}),
        ...(accessTokenRef.current ? { Authorization: `Bearer ${accessTokenRef.current}` } : {}),
      });

      let res = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        credentials: 'include',
        headers: buildHeaders(),
      });

      if (res.status === 401) {
        const refreshed = await refreshSession().catch(() => false);
        if (refreshed) {
          res = await fetch(`${API_BASE_URL}${path}`, {
            ...options,
            credentials: 'include',
            headers: buildHeaders(),
          });
        }
      }
      return res;
    },
    [refreshSession],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        googleLogin,
        logout,
        authFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/** Hook for consuming auth in any component */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}
