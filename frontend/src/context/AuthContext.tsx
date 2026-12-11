'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi, setAccessToken } from '@/lib/api';

interface User {
  id: string;
  email: string;
  nombre: string;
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

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const refreshRes = await fetchApi<{ accessToken: string; user?: User }>('/auth/refresh', {
          method: 'POST',
        });
        if (refreshRes.accessToken) {
          setAccessToken(refreshRes.accessToken);
          if (refreshRes.user) {
            setUser(refreshRes.user);
          } else {
            const profile = await fetchApi<User>('/auth/me');
            setUser(profile);
          }
        }
      } catch {
        setAccessToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const res = await fetchApi<{ accessToken: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAccessToken(res.accessToken);
      setUser(res.user);
      router.replace('/');
    } catch (error) {
      setAccessToken(null);
      setUser(null);
      throw error;
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await fetchApi('/auth/logout', { method: 'POST' });
    } catch {
      // Ignorar errores al cerrar sesión
    } finally {
      setAccessToken(null);
      setUser(null);
      setIsLoading(false);
      router.push('/login');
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
