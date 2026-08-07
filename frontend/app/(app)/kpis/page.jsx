'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell from '@/components/Shell';
import { Icon } from '@/components/icons';
import { LoadingState, ErrorState, EmptyState } from '@/components/States';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';

const pctOf = (k) => (k.target_value > 0 ? Math.min(100, Math.round(k.current_value / k.target_value * 100)) : 0);

export default function KpisPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const { show } = useToast();
  const isAdmin = user?.role === 'admin';
  const [state, setState] = useState('loading');
  const [kpis, setKpis] = useState([]);
  const [users, setUsers] = useState([]);
  const [titles, setTitles] = useState([]);
  const [team, setTeam] = useState(null);
  const [err, setErr] = useState('');
  const [modal, setModal] = useState(null); // {create}|{edit:kpi}

  const load = useCallback(async () => {
    if (!user) return;
    setState('loading');
    try {
      const kres = await apiFetch(isAdmin ? '/api/kpis' : '/api/kpis?mine=true');
      setKpis(kres.data || []);
      if (isAdmin) {
        const [u, jt, tm] = await Promise.all([apiFetch('/api/users'), apiFetch('/api/job-titles'), apiFetch('/api/reports/team').catch(() => null)]);
        setUsers(u.data || []); setTitles(jt.data || []); setTeam(tm);
      }
      setState('ready');
    } catch (e) { setErr(e.message); setState('error'); }
  }, [user, isAdmin]);
  useEffect(() => { load(); }, [load, user]);

  async function del(k) { if (!confirm(t('delete') + '؟')) return; try { await apiFetch(`/api/kpis/${k.id}`, { method: 'DELETE' }); show(t('done'), 'ok'); load(); } catch (e) { show(e.message, 'err'); } }

  // employee view
  if (!isAdmin) {
    return (
      <Shell title={t('toolsKpis')} subtitle={t('overview')}>
        {state === 'loading' && <LoadingState />}
        {state === 'error' && <ErrorState message={err} onRetry={load} />}
        {state === 'ready' && (kpis.length ? (
          <div className="grid g3">
            {kpis.map((k) => (
              <div key={k.id} className="tile">
                <div className="top"><span className="lbl">{k.title}</span><div className="ic"><Icon name="gauge" /></div></div>
                <div className="big">{pctOf(k)}%</div>
                <div className="hint" style={{ margin: '4px 0 10px' }}>{k.current_value} / {k.target_value ?? '—'} {k.unit || ''}</div>
                <div className="bar"><div style={{ width: `${pctOf(k)}%` }} /></div>
              </div>
            ))}
          </div>
        ) : <div className="card"><EmptyState title={t('noKpis')} /></div>)}
      </Shell>
    );
  }

  // admin view
  const byOwner = {};
  kpis.filter((k) => String(k.owner_id) !== String(user.id)).forEach((k) => { const key = k.owner_name || k.owner_username || k.owner_id; (byOwner[key] = byOwner[key] || []).push(k); });
  const avg = team?.members?.length ? Math.round(team.members.reduce((a, m) => a + Number(m.kpi_attainment || 0), 0) / team.members.length) : 0;

  return (
    <Shell title={t('toolsKpis')} subtitle={t('overview')}
      actions={<button className="btn sm" onClick={() => setModal({ create: true })}><Icon name="plus" /> {t('assignEmployeeKpi')}</button>}>
      {state === 'loading' && <LoadingState />}
      {state === 'error' && <ErrorState message={err} onRetry={load} />}
      {state === 'ready' && (
        <div className="stack" style={{ gap: 18 }}>
          <div className="grid g4">
            <div className="tile"><div className="top"><span className="lbl">{t('activeKpis')}</span><div className="ic"><Icon name="gauge" /></div></div><div className="big">{kpis.length}</div></div>
            <div className="tile"><div className="top"><span className="lbl">{t('tasksCompleted')}</span><div className="ic"><Icon name="check" /></div></div><div className="big">{team?.totals?.tasks_done ?? 0}</div></div>
            <div className="tile"><div className="top"><span className="lbl">{t('atRisk')}</span><div className="ic" style={{ background: 'var(--rose-soft)', color: 'var(--rose)' }}><Icon name="warn" /></div></div><div className="big">{team?.totals?.at_risk ?? 0}</div></div>
            <div className="tile"><div className="top"><span className="lbl">{t('avgAttainment')}</span><div className="ic"><Icon name="chart" /></div></div><div className="big">{avg}%</div></div>
          </div>

          <div className="card">
            <div className="card-head"><h3><Icon name="star" /> {t('myKpis')} — {t('employees')}</h3></div>
            {Object.keys(byOwner).length ? (
              <div className="stack" style={{ gap: 14 }}>
                {Object.entries(byOwner).map(([owner, list]) => (
                  <div key={owner}>
                    <div className="row center" style={{ gap: 8, marginBottom: 6 }}><span className="avatar sm">{String(owner).slice(0, 2)}</span><span style={{ fontWeight: 700 }}>{owner}</span></div>
                    <div className="stack" style={{ gap: 6, paddingInlineStart: 34 }}>
                      {list.map((k) => (
                        <div key={k.id} className="row between center" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 10, padding: '8px 12px' }}>
                          <span style={{ fontSize: 13.5, flex: 1 }}>{k.title}</span>
                          <div className="row center" style={{ gap: 8, minWidth: 210 }}>
                            <div className="bar" style={{ flex: 1 }}><div style={{ width: `${pctOf(k)}%` }} /></div>
                            <span className="mono" style={{ fontSize: 12, fontWeight: 700, minWidth: 34 }}>{pctOf(k)}%</span>
                            <button className="icon-btn" style={{ width: 30, height: 30 }} onClick={() => setModal({ edit: k })}><Icon name="edit" style={{ width: 14, height: 14 }} /></button>
                            <button className="icon-btn" style={{ width: 30, height: 30, color: 'var(--rose)' }} onClick={() => del(k)}><Icon name="trash" style={{ width: 14, height: 14 }} /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : <EmptyState title={t('noKpis')} hint={t('assignEmployeeKpi')} />}
          </div>
        </div>
      )}
      {modal?.create && <AssignKpiModal users={users} titles={titles} onClose={() => setModal(null)} onDone={(n) => { setModal(null); show(t('done'), 'ok'); load(); }} show={show} t={t} />}
      {modal?.edit && <EditKpiModal kpi={modal.edit} onClose={() => setModal(null)} onDone={() => { setModal(null); show(t('done'), 'ok'); load(); }} show={show} t={t} />}
    </Shell>
  );
}

function AssignKpiModal({ users, titles, onClose, onDone, show, t }) {
  const [mode, setMode] = useState('individual');
  const [title, setTitle] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [target, setTarget] = useState('100');
  const [unit, setUnit] = useState('%');
  const [saving, setSaving] = useState(false);
  const employees = users.filter((u) => u.role === 'employee');

  async function save() {
    if (!title.trim()) return show(t('kpiTitle'), 'err');
    setSaving(true);
    const base = { title: title.trim(), target_value: Number(target) || 0, unit: unit.trim() || null };
    try {
      if (mode === 'individual') { if (!ownerId) { setSaving(false); return show(t('empName'), 'err'); } await apiFetch('/api/kpis', { method: 'POST', body: { ...base, owner_id: Number(ownerId) } }); onDone(1); }
      else { if (!jobTitle) { setSaving(false); return show(t('jobTitle'), 'err'); } const r = await apiFetch('/api/kpis/assign-group', { method: 'POST', body: { ...base, job_title: jobTitle } }); onDone(r.count); }
    } catch (e) { show(e.message, 'err'); setSaving(false); }
  }

  return (
    <div className="overlay" onClick={(e) => e.target.classList.contains('overlay') && onClose()}>
      <div className="modal">
        <div className="modal-head"><h3>{t('assignEmployeeKpi')}</h3><button className="icon-btn" onClick={onClose}><Icon name="x" /></button></div>
        <div className="modal-body">
          <div className="fld-group"><div className="seg">
            <button className={mode === 'individual' ? 'on' : ''} onClick={() => setMode('individual')}>{t('assignIndividual')}</button>
            <button className={mode === 'group' ? 'on' : ''} onClick={() => setMode('group')}>{t('assignGroup')}</button>
          </div></div>
          <div className="fld-group"><label className="fld">{t('kpiTitle')}</label><input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus /></div>
          {mode === 'individual' ? (
            <div className="fld-group"><label className="fld">{t('empName')}</label>
              <select value={ownerId} onChange={(e) => setOwnerId(e.target.value)}><option value="">—</option>{employees.map((u) => <option key={u.id} value={u.id}>{u.full_name || u.username}{u.job_title ? ` — ${u.job_title}` : ''}</option>)}</select>
            </div>
          ) : (
            <div className="fld-group"><label className="fld">{t('jobTitle')}</label>
              <select value={jobTitle} onChange={(e) => setJobTitle(e.target.value)}><option value="">—</option>{titles.map((x) => <option key={x.id} value={x.name}>{x.name} ({x.members})</option>)}</select>
            </div>
          )}
          <div className="row" style={{ gap: 12 }}>
            <div className="fld-group" style={{ flex: 1 }}><label className="fld">{t('target')}</label><input type="number" value={target} onChange={(e) => setTarget(e.target.value)} /></div>
            <div className="fld-group" style={{ width: 100 }}><label className="fld">{t('unit')}</label><input value={unit} onChange={(e) => setUnit(e.target.value)} /></div>
          </div>
          <div className="row" style={{ marginTop: 6 }}><button className="btn" onClick={save} disabled={saving}>{saving ? '...' : t('add')}</button><button className="btn ghost" onClick={onClose}>{t('cancel')}</button></div>
        </div>
      </div>
    </div>
  );
}

function EditKpiModal({ kpi, onClose, onDone, show, t }) {
  const [title, setTitle] = useState(kpi.title);
  const [target, setTarget] = useState(String(kpi.target_value ?? '100'));
  const [current, setCurrent] = useState(String(kpi.current_value ?? '0'));
  const [unit, setUnit] = useState(kpi.unit || '%');
  const [saving, setSaving] = useState(false);
  async function save() {
    setSaving(true);
    try { await apiFetch(`/api/kpis/${kpi.id}`, { method: 'PATCH', body: { title: title.trim(), target_value: Number(target) || 0, current_value: Number(current) || 0, unit: unit.trim() || null } }); onDone(); }
    catch (e) { show(e.message, 'err'); setSaving(false); }
  }
  return (
    <div className="overlay" onClick={(e) => e.target.classList.contains('overlay') && onClose()}>
      <div className="modal">
        <div className="modal-head"><h3>{t('edit')}</h3><button className="icon-btn" onClick={onClose}><Icon name="x" /></button></div>
        <div className="modal-body">
          <div className="fld-group"><label className="fld">{t('kpiTitle')}</label><input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="row" style={{ gap: 12 }}>
            <div className="fld-group" style={{ flex: 1 }}><label className="fld">{t('target')}</label><input type="number" value={target} onChange={(e) => setTarget(e.target.value)} /></div>
            <div className="fld-group" style={{ flex: 1 }}><label className="fld">{t('current')}</label><input type="number" value={current} onChange={(e) => setCurrent(e.target.value)} /></div>
            <div className="fld-group" style={{ width: 90 }}><label className="fld">{t('unit')}</label><input value={unit} onChange={(e) => setUnit(e.target.value)} /></div>
          </div>
          <div className="row" style={{ marginTop: 6 }}><button className="btn" onClick={save} disabled={saving}>{saving ? '...' : t('save')}</button><button className="btn ghost" onClick={onClose}>{t('cancel')}</button></div>
        </div>
      </div>
    </div>
  );
}
