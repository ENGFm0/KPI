'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { fetchMe, logout as apiLogout, getAccess } from './api';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | authed | anon

  const load = useCallback(async () => {
    if (!getAccess()) { setStatus('anon'); return; }
    try { const u = await fetchMe(); setUser(u); setStatus('authed'); }
    catch { setStatus('anon'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const logout = useCallback(async () => { await apiLogout(); setUser(null); setStatus('anon'); router.push('/login'); }, [router]);
  return <AuthCtx.Provider value={{ user, status, setUser, setStatus, logout, reload: load }}>{children}</AuthCtx.Provider>;
}
export function useAuth() {
  const c = useContext(AuthCtx);
  if (!c) throw new Error('useAuth outside provider');
  return c;
}
