'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const ThemeCtx = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState('light');
  useEffect(() => {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('enjaz_theme') : null;
    if (saved === 'light' || saved === 'dark') setThemeState(saved);
  }, []);
  useEffect(() => { document.documentElement.setAttribute('data-theme', theme); }, [theme]);
  const setTheme = useCallback((v) => { setThemeState(v); localStorage.setItem('enjaz_theme', v); }, []);
  const toggle = useCallback(() => setTheme(theme === 'dark' ? 'light' : 'dark'), [theme, setTheme]);
  return <ThemeCtx.Provider value={{ theme, setTheme, toggle }}>{children}</ThemeCtx.Provider>;
}
export function useTheme() {
  const c = useContext(ThemeCtx);
  return c || { theme: 'light', setTheme: () => {}, toggle: () => {} };
}
