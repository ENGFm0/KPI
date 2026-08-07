'use client';
import { useState } from 'react';
import Shell from '@/components/Shell';
import { Icon } from '@/components/icons';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';

export default function ProfilePage() {
  const { user, reload } = useAuth();
  const { t, lang, setLang } = useI18n();
  const { theme, setTheme } = useTheme();
  const { show } = useToast();

  const [username, setUsername] = useState(user?.username || '');
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [savingAcc, setSavingAcc] = useState(false);

  const [cur, setCur] = useState('');
  const [nw, setNw] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  async function saveAccount() {
    setSavingAcc(true);
    try { await apiFetch('/api/auth/me', { method: 'PATCH', body: { username: username.trim(), full_name: fullName.trim() || null } }); await reload(); show(t('done'), 'ok'); }
    catch (e) { show(e.message, 'err'); } finally { setSavingAcc(false); }
  }
  async function savePassword() {
    if (nw.length < 8) return show(t('newPassword') + ' ≥ 8', 'err');
    setSavingPw(true);
    try { await apiFetch('/api/auth/change-password', { method: 'POST', body: { currentPassword: cur, newPassword: nw } }); setCur(''); setNw(''); show(t('done'), 'ok'); }
    catch (e) { show(e.message, 'err'); } finally { setSavingPw(false); }
  }

  return (
    <Shell title={t('profile')} subtitle={t('accountSettings')}>
      <div className="grid g2" style={{ alignItems: 'start' }}>
        {/* Account */}
        <div className="card">
          <div className="card-head"><h3><Icon name="user" /> {t('accountSettings')}</h3></div>
          <div className="fld-group"><label className="fld">{t('fullName')}</label><input value={fullName} onChange={(e) => setFullName(e.target.value)} /></div>
          <div className="fld-group"><label className="fld">{t('username')}</label><input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="off" /></div>
          <button className="btn" onClick={saveAccount} disabled={savingAcc}>{savingAcc ? '...' : t('saveChanges')}</button>
        </div>

        {/* Password */}
        <div className="card">
          <div className="card-head"><h3><Icon name="lock" /> {t('changePassword')}</h3></div>
          <div className="fld-group"><label className="fld">{t('currentPassword')}</label><input type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" /></div>
          <div className="fld-group"><label className="fld">{t('newPassword')}</label><input type="password" value={nw} onChange={(e) => setNw(e.target.value)} autoComplete="new-password" /></div>
          <button className="btn" onClick={savePassword} disabled={savingPw || !cur || !nw}>{savingPw ? '...' : t('changePassword')}</button>
        </div>

        {/* Appearance & Language */}
        <div className="card">
          <div className="card-head"><h3><Icon name="globe" /> {t('appearance')}</h3></div>
          <div className="fld-group"><label className="fld">{t('language')}</label>
            <div className="seg">
              <button className={lang === 'ar' ? 'on' : ''} onClick={() => setLang('ar')}>{t('arabic')}</button>
              <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>{t('english')}</button>
            </div>
          </div>
          <div className="fld-group"><label className="fld">{t('theme')}</label>
            <div className="seg">
              <button className={theme === 'light' ? 'on' : ''} onClick={() => setTheme('light')}><Icon name="sun" style={{ width: 16, height: 16, verticalAlign: -3 }} /> {t('lightMode')}</button>
              <button className={theme === 'dark' ? 'on' : ''} onClick={() => setTheme('dark')}><Icon name="moon" style={{ width: 16, height: 16, verticalAlign: -3 }} /> {t('darkMode')}</button>
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
