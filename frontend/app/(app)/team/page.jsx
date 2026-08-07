'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell from '@/components/Shell';
import { Icon } from '@/components/icons';
import { LoadingState, ErrorState, EmptyState } from '@/components/States';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';

export default function TeamPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const { show } = useToast();
  const [state, setState] = useState('loading');
  const [users, setUsers] = useState([]);
  const [titles, setTitles] = useState([]);
  const [err, setErr] = useState('');
  const [secret, setSecret] = useState(null); // {label, value}
  const [newTitle, setNewTitle] = useState('');

  // onboard form
  const [fName, setFName] = useState('');
  const [uName, setUName] = useState('');
  const [job, setJob] = useState('');
  const [tempPw, setTempPw] = useState('');
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setState('loading');
    try {
      const [u, jt] = await Promise.all([apiFetch('/api/users'), apiFetch('/api/job-titles')]);
      setUsers(u.data || []); setTitles(jt.data || []); setState('ready');
    } catch (e) { setErr(e.status === 403 ? t('admin') : e.message); setState(e.status === 403 ? 'forbidden' : 'error'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function createEmployee() {
    if (!uName.trim()) return show(t('username'), 'err');
    setCreating(true);
    try {
      const r = await apiFetch('/api/users', { method: 'POST', body: { username: uName.trim(), full_name: fName.trim() || null, job_title: job || null, temp_password: tempPw || undefined } });
      setSecret({ label: t('tempPassword'), value: r.temp_password });
      setFName(''); setUName(''); setJob(''); setTempPw('');
      show(t('done'), 'ok'); load();
    } catch (e) { show(e.message, 'err'); } finally { setCreating(false); }
  }
  async function resetPw(u) { try { const r = await apiFetch(`/api/users/${u.id}/reset-password`, { method: 'POST' }); setSecret({ label: `${t('tempPassword')} — ${u.username}`, value: r.temp_password }); } catch (e) { show(e.message, 'err'); } }
  async function delUser(u) { if (!confirm(t('delete') + '؟')) return; try { await apiFetch(`/api/users/${u.id}`, { method: 'DELETE' }); show(t('done'), 'ok'); load(); } catch (e) { show(e.message, 'err'); } }
  async function changeTitle(u, v) { try { await apiFetch(`/api/users/${u.id}`, { method: 'PATCH', body: { job_title: v || null } }); load(); } catch (e) { show(e.message, 'err'); } }
  async function addTitle() { const n = newTitle.trim(); if (!n) return; try { await apiFetch('/api/job-titles', { method: 'POST', body: { name: n } }); setNewTitle(''); load(); } catch (e) { show(e.message, 'err'); } }
  async function delTitle(x) { try { await apiFetch(`/api/job-titles/${x.id}`, { method: 'DELETE' }); load(); } catch (e) { show(e.message, 'err'); } }

  return (
    <Shell title={t('teamRoster')} subtitle={t('employees')}>
      {state === 'loading' && <LoadingState />}
      {state === 'error' && <ErrorState message={err} onRetry={load} />}
      {state === 'forbidden' && <div className="card"><EmptyState title={t('admin')} /></div>}
      {state === 'ready' && (
        <div className="grid" style={{ gridTemplateColumns: '1.6fr 1fr' }}>
          <div className="stack" style={{ gap: 18 }}>
            <div className="card">
              <div className="card-head"><h3><Icon name="users" /> {t('teamRoster')}</h3></div>
              <div style={{ overflowX: 'auto' }}>
                <table className="tbl">
                  <thead><tr><th>{t('empName')}</th><th>{t('jobTitle')}</th><th>{t('status')}</th><th></th></tr></thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td><div className="who"><span className="avatar sm">{(u.full_name || u.username).slice(0, 2)}</span><div><div style={{ fontWeight: 700 }}>{u.full_name || u.username}</div><div className="hint mono">{u.username}{u.role === 'admin' ? ' · ' + t('admin') : ''}</div></div></div></td>
                        <td>{u.role === 'admin' ? '—' : (
                          <select value={u.job_title || ''} onChange={(e) => changeTitle(u, e.target.value)} style={{ minHeight: 'auto', padding: '6px 10px', fontSize: 13 }}>
                            <option value="">—</option>{titles.map((x) => <option key={x.id} value={x.name}>{x.name}</option>)}
                            {u.job_title && !titles.some((x) => x.name === u.job_title) && <option value={u.job_title}>{u.job_title}</option>}
                          </select>)}
                        </td>
                        <td><span className={`badge ${u.is_active ? 'teal' : 'neutral'}`}>{u.is_active ? t('active') : t('inactive')}</span></td>
                        <td>
                          {u.role !== 'admin' && (
                            <div className="row" style={{ gap: 6 }}>
                              <button className="icon-btn" style={{ width: 32, height: 32 }} title={t('resetPassword')} onClick={() => resetPw(u)}><Icon name="key" style={{ width: 15, height: 15 }} /></button>
                              <button className="icon-btn" style={{ width: 32, height: 32, color: 'var(--rose)' }} onClick={() => delUser(u)}><Icon name="trash" style={{ width: 15, height: 15 }} /></button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="stack" style={{ gap: 18 }}>
            {/* Onboard */}
            <div className="card">
              <div className="card-head"><h3><Icon name="users" /> {t('onboardEmployee')}</h3></div>
              <div className="fld-group"><label className="fld">{t('fullName')}</label><input value={fName} onChange={(e) => setFName(e.target.value)} placeholder="e.g. Jane Doe" /></div>
              <div className="fld-group"><label className="fld">{t('username')}</label><input value={uName} onChange={(e) => setUName(e.target.value)} autoComplete="off" /></div>
              <div className="fld-group"><label className="fld">{t('jobTitle')}</label>
                <select value={job} onChange={(e) => setJob(e.target.value)}><option value="">—</option>{titles.map((x) => <option key={x.id} value={x.name}>{x.name}</option>)}</select>
              </div>
              <div className="fld-group"><label className="fld">{t('tempPassword')}</label><input value={tempPw} onChange={(e) => setTempPw(e.target.value)} placeholder={t('generateNew')} /></div>
              <p className="hint" style={{ marginBottom: 12 }}>{t('tempPwNotice')}</p>
              <button className="btn block" onClick={createEmployee} disabled={creating}><Icon name="plus" /> {t('createRecord')}</button>
            </div>
            {/* Job titles */}
            <div className="card">
              <div className="card-head"><h3><Icon name="award" /> {t('orgRoles')}</h3></div>
              <div className="row" style={{ gap: 8, marginBottom: 12 }}>
                <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addTitle()} placeholder={t('newRoleName')} />
                <button className="btn outline" onClick={addTitle}>{t('addRole')}</button>
              </div>
              <div className="pill-list">
                {titles.map((x) => <span key={x.id} className="pill">{x.name} <span className="hint">({x.members})</span><button className="icon-btn" style={{ width: 22, height: 22, border: 'none' }} onClick={() => delTitle(x)}><Icon name="x" style={{ width: 12, height: 12 }} /></button></span>)}
                {!titles.length && <span className="hint">—</span>}
              </div>
            </div>
          </div>
        </div>
      )}
      {secret && (
        <div className="overlay" onClick={(e) => e.target.classList.contains('overlay') && setSecret(null)}>
          <div className="modal" style={{ maxWidth: 420 }}>
            <div className="modal-head"><h3>{secret.label}</h3><button className="icon-btn" onClick={() => setSecret(null)}><Icon name="x" /></button></div>
            <div className="modal-body">
              <p className="hint" style={{ marginBottom: 12 }}>{t('tempPwNotice')}</p>
              <div className="mono-box">{secret.value}</div>
              <div className="row" style={{ marginTop: 14 }}>
                <button className="btn" onClick={() => { navigator.clipboard?.writeText(secret.value); show(t('copied'), 'ok'); }}>{t('copy')}</button>
                <button className="btn ghost" onClick={() => setSecret(null)}>{t('done')}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
