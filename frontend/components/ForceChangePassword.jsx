'use client';
import { useState } from 'react';
import { apiFetch } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';
import { Icon } from './icons';

export default function ForceChangePassword() {
  const { t } = useI18n();
  const { reload } = useAuth();
  const [cur, setCur] = useState('');
  const [nw, setNw] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  async function save() {
    setErr('');
    if (nw.length < 8) return setErr(t('newPassword') + ' ≥ 8');
    setSaving(true);
    try { await apiFetch('/api/auth/change-password', { method: 'POST', body: { currentPassword: cur, newPassword: nw } }); await reload(); }
    catch (e) { setErr(e.message); setSaving(false); }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20 }}>
      <div className="card" style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div style={{ width: 54, height: 54, borderRadius: 15, background: 'var(--primary-soft)', color: 'var(--primary)', display: 'grid', placeItems: 'center', margin: '0 auto 12px' }}><Icon name="lock" style={{ width: 26, height: 26 }} /></div>
          <h2 style={{ margin: '0 0 6px', fontSize: 19 }}>{t('mustChangeTitle')}</h2>
          <p className="hint">{t('mustChangeHint')}</p>
        </div>
        <div className="fld-group"><label className="fld">{t('currentPassword')}</label><input type="password" value={cur} onChange={(e) => setCur(e.target.value)} placeholder="••••••••" /></div>
        <div className="fld-group"><label className="fld">{t('newPassword')}</label><input type="password" value={nw} onChange={(e) => setNw(e.target.value)} placeholder="••••••••" /></div>
        {err && <div className="badge red" style={{ width: '100%', justifyContent: 'center', padding: 10, marginBottom: 12, borderRadius: 12 }}><Icon name="warn" /> {err}</div>}
        <button className="btn block" onClick={save} disabled={saving || !cur || !nw}>{saving ? '...' : t('changePassword')}</button>
      </div>
    </div>
  );
}
