'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell from '@/components/Shell';
import { Icon } from '@/components/icons';
import { LoadingState, ErrorState, EmptyState } from '@/components/States';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { relativeDue, presetDate } from '@/lib/dates';

export default function TasksPage() {
  const { user } = useAuth();
  const { t, lang } = useI18n();
  const { show } = useToast();
  const [state, setState] = useState('loading');
  const [tasks, setTasks] = useState([]);
  const [myKpis, setMyKpis] = useState([]);
  const [err, setErr] = useState('');
  const [modal, setModal] = useState(null);

  const load = useCallback(async () => {
    if (!user) return;
    setState('loading');
    try {
      const [tk, k] = await Promise.all([apiFetch('/api/tasks'), apiFetch('/api/kpis?mine=true')]);
      setTasks(tk.data || []); setMyKpis(k.data || []); setState('ready');
    } catch (e) { setErr(e.message); setState('error'); }
  }, [user]);
  useEffect(() => { load(); }, [load, user]);

  async function toggle(task) {
    const next = task.status === 'done' ? 'todo' : 'done';
    setTasks((c) => c.map((x) => (x.id === task.id ? { ...x, status: next } : x)));
    try { await apiFetch(`/api/tasks/${task.id}`, { method: 'PATCH', body: { status: next } }); if (task.kpi_id) load(); }
    catch (e) { setTasks((c) => c.map((x) => (x.id === task.id ? { ...x, status: task.status } : x))); show(e.message, 'err'); }
  }
  async function del(task) { if (!confirm(t('delete') + '؟')) return; try { await apiFetch(`/api/tasks/${task.id}`, { method: 'DELETE' }); show(t('done'), 'ok'); load(); } catch (e) { show(e.message, 'err'); } }

  const sort = (a) => a.slice().sort((x, y) => relativeDue(x.due_date).order - relativeDue(y.due_date).order);
  const taskList = sort(tasks.filter((x) => x.kind === 'task'));
  const planList = sort(tasks.filter((x) => x.kind === 'plan'));

  const Row = ({ x }) => {
    const due = relativeDue(x.due_date, lang);
    return (
      <div className={`trow u-${due.tone} ${x.status === 'done' ? 'done' : ''}`}>
        <button className={`cbox ${x.status === 'done' ? 'on' : ''}`} onClick={() => toggle(x)}><Icon name="check" /></button>
        <span className="tt">{x.title}</span>
        {x.kpi_id && <span className="badge primary" title={x.kpi_title || ''}><Icon name="star" /> KPI</span>}
        <span className={`badge ${due.tone === 'red' ? 'rose' : due.tone === 'amber' ? 'amber' : 'teal'}`}><Icon name="clock" /> {due.label}</span>
        <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setModal({ task: x })}><Icon name="edit" style={{ width: 15, height: 15 }} /></button>
        <button className="icon-btn" style={{ width: 32, height: 32, color: 'var(--rose)' }} onClick={() => del(x)}><Icon name="trash" style={{ width: 15, height: 15 }} /></button>
      </div>
    );
  };

  return (
    <Shell title={t('tasks')} subtitle={t('overview')}>
      {state === 'loading' && <LoadingState />}
      {state === 'error' && <ErrorState message={err} onRetry={load} />}
      {state === 'ready' && (
        <div className="grid g2">
          <div className="card">
            <div className="card-head"><h3><Icon name="check" /> {t('myTasks')}</h3><button className="btn sm" onClick={() => setModal({ fixedKind: 'task' })}><Icon name="plus" /> {t('addTask')}</button></div>
            {taskList.length ? <div className="stack" style={{ gap: 8 }}>{taskList.map((x) => <Row key={x.id} x={x} />)}</div> : <EmptyState title={t('noTasks')} />}
          </div>
          <div className="card">
            <div className="card-head"><h3><Icon name="flag" /> {t('myPlans')}</h3><button className="btn sm" onClick={() => setModal({ fixedKind: 'plan' })}><Icon name="plus" /> {t('addPlan')}</button></div>
            {planList.length ? <div className="stack" style={{ gap: 8 }}>{planList.map((x) => <Row key={x.id} x={x} />)}</div> : <EmptyState title={t('noPlans')} />}
          </div>
        </div>
      )}
      {modal && <TaskModal task={modal.task} fixedKind={modal.fixedKind || modal.task?.kind || 'task'} myKpis={myKpis} onClose={() => setModal(null)} onSaved={() => { setModal(null); show(t('done'), 'ok'); load(); }} show={show} t={t} lang={lang} />}
    </Shell>
  );
}

function TaskModal({ task, fixedKind, myKpis, onClose, onSaved, show, t, lang }) {
  const editing = !!task;
  const kind = task?.kind || fixedKind;
  const isTask = kind === 'task';
  const [title, setTitle] = useState(task?.title || '');
  const [priority, setPriority] = useState(task?.priority || 'medium');
  const [due, setDue] = useState(task?.due_date ? String(task.due_date).slice(0, 10) : '');
  const [link, setLink] = useState(!!task?.kpi_id);
  const [kpiId, setKpiId] = useState(task?.kpi_id ? String(task.kpi_id) : '');
  const [saving, setSaving] = useState(false);
  const PRIOS = ['low', 'medium', 'high', 'critical'];

  async function save() {
    if (!title.trim()) return show(t('kpiTitle'), 'err');
    setSaving(true);
    const body = { title: title.trim(), kind, priority, due_date: due || null };
    if (isTask) body.kpi_id = link && kpiId ? Number(kpiId) : null;
    try { editing ? await apiFetch(`/api/tasks/${task.id}`, { method: 'PATCH', body }) : await apiFetch('/api/tasks', { method: 'POST', body }); onSaved(); }
    catch (e) { show(e.message, 'err'); setSaving(false); }
  }

  return (
    <div className="overlay" onClick={(e) => e.target.classList.contains('overlay') && onClose()}>
      <div className="modal">
        <div className="modal-head"><h3>{editing ? t('edit') : t('add')} — {isTask ? t('myTasks') : t('myPlans')}</h3><button className="icon-btn" onClick={onClose}><Icon name="x" /></button></div>
        <div className="modal-body">
          <div className="fld-group"><label className="fld">{t('kpiTitle')}</label><input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus /></div>
          <div className="fld-group">
            <label className="fld">{t('due')}</label>
            <div className="row" style={{ gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
              <button className="btn ghost sm" onClick={() => setDue(presetDate('today'))}>{t('today')}</button>
              <button className="btn ghost sm" onClick={() => setDue(presetDate('tomorrow'))}>{t('tomorrow')}</button>
              <button className="btn ghost sm" onClick={() => setDue(presetDate('week'))}>{t('afterWeek')}</button>
              <button className="btn ghost sm" onClick={() => setDue('')}>{t('noDate')}</button>
            </div>
            <input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
            {due && <div className="hint" style={{ marginTop: 6 }}>{relativeDue(due, lang).label}</div>}
          </div>
          <div className="fld-group"><label className="fld">{t('priority')}</label>
            <div className="seg">{PRIOS.map((p) => <button key={p} className={priority === p ? 'on' : ''} onClick={() => setPriority(p)}>{t(p)}</button>)}</div>
          </div>
          {isTask && (
            <div className="fld-group" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 12, padding: 12 }}>
              <label className="row between center" style={{ cursor: 'pointer', margin: 0 }}>
                <span className="fld" style={{ margin: 0 }}><Icon name="star" style={{ width: 15, height: 15, verticalAlign: -2 }} /> {t('linkKpi')}</span>
                <input type="checkbox" checked={link} onChange={(e) => setLink(e.target.checked)} style={{ width: 18, height: 18, minHeight: 'auto' }} />
              </label>
              {link && (myKpis.length ? (
                <select style={{ marginTop: 10 }} value={kpiId} onChange={(e) => setKpiId(e.target.value)}>
                  <option value="">{t('selectKpi')}</option>
                  {myKpis.map((k) => <option key={k.id} value={k.id}>{k.title} ({k.current_value}/{k.target_value ?? '—'})</option>)}
                </select>
              ) : <div className="hint" style={{ marginTop: 8 }}>{t('noKpis')}</div>)}
            </div>
          )}
          <div className="row" style={{ marginTop: 12 }}>
            <button className="btn" onClick={save} disabled={saving}>{saving ? '...' : t('save')}</button>
            <button className="btn ghost" onClick={onClose}>{t('cancel')}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
