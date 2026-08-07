'use client';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { Icon } from './icons';
import ConnectionIndicator from './ConnectionIndicator';

const NAV = [
  { href: '/dashboard', key: 'dashboard', icon: 'dashboard' },
  { href: '/tasks', key: 'tasks', icon: 'tasks' },
  { href: '/kpis', key: 'toolsKpis', icon: 'gauge' },
  { href: '/team', key: 'employees', icon: 'users', admin: true },
  { href: '/profile', key: 'profile', icon: 'user' },
];
const initials = (n) => (((n || '').trim().split(/\s+/)[0]?.[0] || '') + ((n || '').trim().split(/\s+/)[1]?.[0] || '')).toUpperCase();

export default function Shell({ title, subtitle, actions, children }) {
  const { user, logout } = useAuth();
  const { t, lang, setLang } = useI18n();
  const { theme, toggle } = useTheme();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  const items = NAV.filter((n) => !n.admin || user.role === 'admin');

  return (
    <div className="app">
      <div className={`scrim ${open ? 'open' : ''}`} onClick={() => setOpen(false)} />
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <div className="logo"><Icon name="check" style={{ width: 24, height: 24 }} /></div>
          <div><h1>{t('appName')}</h1><p>{t('tagline')}</p></div>
        </div>
        <nav className="nav">
          {items.map((n) => (
            <Link key={n.href} href={n.href} className={`nav-item ${pathname === n.href ? 'active' : ''}`} onClick={() => setOpen(false)}>
              <Icon name={n.icon} /> <span>{t(n.key)}</span>
            </Link>
          ))}
        </nav>
        <div className="side-foot">
          <div className="row center" style={{ gap: 11, padding: '4px 6px 12px' }}>
            <span className="avatar">{initials(user.full_name || user.username)}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.full_name || user.username}</div>
              <div className="hint">{user.role === 'admin' ? t('admin') : (user.job_title || t('employee'))}</div>
            </div>
          </div>
          <button className="nav-item" onClick={logout}><Icon name="logout" /> <span>{t('logout')}</span></button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="icon-btn" onClick={() => setOpen(true)} style={{ display: 'none' }} data-mobile><Icon name="menu" /></button>
          <div>
            <div className="title">{title}</div>
            {subtitle && <div className="sub">{subtitle}</div>}
          </div>
          <div style={{ marginInlineStart: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
            <ConnectionIndicator />
            <button className="icon-btn" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} title="Language">
              <span style={{ fontSize: 13, fontWeight: 800 }}>{lang === 'ar' ? 'EN' : 'ع'}</span>
            </button>
            <button className="icon-btn" onClick={toggle} title="Theme"><Icon name={theme === 'dark' ? 'sun' : 'moon'} /></button>
            {actions}
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
