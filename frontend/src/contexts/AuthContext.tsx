import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { adminApi, setUnauthorizedHandler } from '../services/api';
import type { AdminUser } from '../types/portal';

interface AuthContextValue {
  admin: AdminUser | null;
  checked: boolean;
  loading: boolean;
  botFeatureEnabled: boolean;
  refreshSession: () => Promise<AdminUser | null>;
  login: (email: string, password: string, remember: boolean) => Promise<AdminUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [botFeatureEnabled, setBotFeatureEnabled] = useState(false);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAdmin(null);
      setChecked(true);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  const refreshSession = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.session();
      setAdmin(res.authenticated ? res.admin : null);
      setBotFeatureEnabled(Boolean(res.bot_feature_enabled));
      setChecked(true);
      return res.authenticated ? res.admin : null;
    } catch {
      setAdmin(null);
      setChecked(true);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email: string, password: string, remember: boolean) => {
    const res = await adminApi.login(email, password, remember);
    setAdmin(res.admin);
    setChecked(true);
    return res.admin;
  }, []);

  const logout = useCallback(async () => {
    try {
      await adminApi.logout();
    } finally {
      setAdmin(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ admin, checked, loading, botFeatureEnabled, refreshSession, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
