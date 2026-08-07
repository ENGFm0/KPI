'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { login, getAccess } from '@/lib/api';
import { I18nProvider, useI18n } from '@/lib/i18n';
import { ThemeProvider, useTheme } from '@/lib/theme';
import { Icon } from '@/components/icons';

function LoginInner() {
  const router = useRouter();
  const { t, lang, setLang } = useI18n();
  const { theme, toggle } = useTheme();
  const [username, setU] = useState('');
  const [password, setP] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (getAccess()) router.replace('/dashboard'); }, [router]);

  async function submit(e) {
    e.preventDefault(); setError(''); setLoading(true);
    try { await login(username.trim(), password); router.replace('/dashboard'); }
    catch (err) { setError(err.status === 0 ? t('offline') : err.message); setLoading(false); }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20,
      background: 'radial-gradient(1000px 500px at 80% -10%, var(--primary-soft), transparent), var(--bg)' }}>
      <div style={{ position: 'fixed', top: 18, insetInlineEnd: 18, display: 'flex', gap: 8 }}>
        <button className="icon-btn" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}><span style={{ fontSize: 13, fontWeight: 800 }}>{lang === 'ar' ? 'EN' : 'ع'}</span></button>
        <button className="icon-btn" onClick={toggle}><Icon name={theme === 'dark' ? 'sun' : 'moon'} /></button>
      </div>
      <form onSubmit={submit} style={{ width: '100%', maxWidth: 420, textAlign: 'center' }}>
        <div style={{ width: 68, height: 68, borderRadius: 18, background: 'var(--primary)', color: 'var(--on-primary)', display: 'grid', placeItems: 'center', margin: '0 auto 18px' }}>
          <Icon name="check" style={{ width: 34, height: 34 }} />
        </div>
        <h1 style={{ margin: '0 0 6px', fontSize: 30, fontWeight: 800, color: 'var(--primary)' }}>{t('appName')}</h1>
        <p className="hint" style={{ marginBottom: 26 }}>{t('loginSubtitle')}</p>
        <div className="card" style={{ textAlign: 'start' }}>
          <div className="fld-group">
            <label className="fld">{t('username')}</label>
            <input value={username} onChange={(e) => setU(e.target.value)} placeholder={t('enterUsername')} autoFocus autoComplete="username" />
          </div>
          <div className="fld-group">
            <label className="fld">{t('password')}</label>
            <div style={{ position: 'relative' }}>
              <input type={show ? 'text' : 'password'} value={password} onChange={(e) => setP(e.target.value)} placeholder={t('enterPassword')} autoComplete="current-password" style={{ paddingInlineEnd: 44 }} />
              <button type="button" onClick={() => setShow(!show)} style={{ position: 'absolute', insetInlineEnd: 6, top: 4, width: 36, height: 36, border: 'none', background: 'none', color: 'var(--faint)' }}>
                <Icon name={show ? 'sun' : 'lock'} style={{ width: 18, height: 18 }} />
              </button>
            </div>
          </div>
          {error && <div className="badge red" style={{ width: '100%', justifyContent: 'center', padding: 10, marginBottom: 12, borderRadius: 12 }}><Icon name="warn" /> {error}</div>}
          <button className="btn block" type="submit" disabled={loading || !username || !password}>
            {loading ? <span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> : <>{t('secureLogin')} <Icon name="logout" style={{ transform: lang === 'ar' ? 'scaleX(-1)' : 'none' }} /></>}
          </button>
        </div>
      </form>
    </div>
  );
}
export default function LoginPage() {
  return <I18nProvider><ThemeProvider><LoginInner /></ThemeProvider></I18nProvider>;
}
