'use client';
import { createContext, useContext, useState, useCallback } from 'react';
import { Icon } from './icons';
const Ctx = createContext(null);
export function ToastProvider({ children }) {
  const [t, setT] = useState(null);
  const show = useCallback((msg, type = 'ok') => { setT({ msg, type }); setTimeout(() => setT(null), 2600); }, []);
  return <Ctx.Provider value={{ show }}>{children}{t && <div className={`toast ${t.type}`}><Icon name={t.type === 'ok' ? 'check' : 'warn'} />{t.msg}</div>}</Ctx.Provider>;
}
export function useToast() { return useContext(Ctx) || { show: () => {} }; }
