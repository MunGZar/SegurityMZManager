'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import {
  clearSessionTokens,
  fetchApi,
  getAccessToken,
  getRefreshToken,
  isSessionExpiredByInactivity,
  setAccessToken,
  setRefreshToken,
  touchActivity,
} from '@/lib/api';

export type UsuarioRol = 'ADMIN' | 'OPERADOR';

interface User {
  id: string;
  email: string;
  nombre: string;
  rol?: UsuarioRol;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      await fetchApi('/auth/logout', { method: 'POST' });
    } catch {
      // Ignorar errores al cerrar sesión
    } finally {
      clearSessionTokens();
      setUser(null);
      setIsLoading(false);
      router.push('/login');
    }
  }, [router]);

  useEffect(() => {
    const initializeAuth = async () => {
      if (isSessionExpiredByInactivity()) {
        clearSessionTokens();
        setUser(null);
        setIsLoading(false);
        return;
      }

      try {
        const storedAccess = getAccessToken();
        if (storedAccess) {
          try {
            const profile = await fetchApi<User>('/auth/me');
            setUser(profile);
            touchActivity();
            return;
          } catch {
            // Intentar refresh si el access token venció
          }
        }

        const storedRefresh = getRefreshToken();
        const headers: Record<string, string> = {};
        if (storedRefresh) {
          headers['x-refresh-token'] = storedRefresh;
        }

        const refreshRes = await fetchApi<{
          accessToken: string;
          refreshToken?: string;
          user?: User;
        }>('/auth/refresh', {
          method: 'POST',
          headers,
        });

        if (refreshRes.accessToken) {
          setAccessToken(refreshRes.accessToken);
          if (refreshRes.refreshToken) {
            setRefreshToken(refreshRes.refreshToken);
          }
          touchActivity();
          if (refreshRes.user) {
            setUser(refreshRes.user);
          } else {
            const profile = await fetchApi<User>('/auth/me');
            setUser(profile);
          }
        }
      } catch {
        clearSessionTokens();
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    void initializeAuth();
  }, []);

  // Control de inactividad de 24 horas mientras la app está abierta
  useEffect(() => {
    if (!user) return;

    let lastPing = Date.now();
    const handleActivity = () => {
      const now = Date.now();
      if (now - lastPing > 30000) {
        lastPing = now;
        touchActivity();
      }
    };

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart'];
    events.forEach((evt) => window.addEventListener(evt, handleActivity, { passive: true }));

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (isSessionExpiredByInactivity()) {
          void logout();
        } else {
          touchActivity();
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const interval = setInterval(() => {
      if (isSessionExpiredByInactivity()) {
        void logout();
      }
    }, 60000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, handleActivity));
      document.removeEventListener('visibilitychange', handleVisibility);
      clearInterval(interval);
    };
  }, [user, logout]);

  const login = async (email: string, password: string) => {
    try {
      const res = await fetchApi<{
        accessToken: string;
        refreshToken?: string;
        user: User;
      }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAccessToken(res.accessToken);
      if (res.refreshToken) {
        setRefreshToken(res.refreshToken);
      }
      touchActivity();
      setUser(res.user);
      router.replace('/');
    } catch (error) {
      clearSessionTokens();
      setUser(null);
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
