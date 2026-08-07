'use client';
import { useEffect, useState, useCallback } from 'react';
import Shell from '@/components/Shell';
import { Icon } from '@/components/icons';
import { LoadingState, ErrorState, EmptyState } from '@/components/States';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { relativeDue } from '@/lib/dates';

function Donut({ pct }) {
  const R = 52, C = 2 * Math.PI * R;
  const off = C - (Math.min(100, Math.max(0, pct)) / 100) * C;
  return (
    <div className="donut">
      <svg viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={R} fill="none" stroke="var(--surface-3)" strokeWidth="12" />
        <circle cx="60" cy="60" r={R} fill="none" stroke="var(--primary)" strokeWidth="12" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={off} style={{ transition: 'stroke-dashoffset 1s ease' }} />
      </svg>
      <div className="center"><div className="n">{pct}%</div><div className="t">{}</div></div>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { t, lang } = useI18n();
  const isAdmin = user?.role === 'admin';
  const [state, setState] = useState('loading');
  const [kpis, setKpis] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [team, setTeam] = useState(null);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    if (!user) return;
    setState('loading');
    try {
      const [k, tk] = await Promise.all([apiFetch('/api/kpis?mine=true'), apiFetch('/api/tasks')]);
      setKpis(k.data || []);
      setTasks(tk.data || []);
      if (isAdmin) setTeam((await apiFetch('/api/reports/team').catch(() => null)));
      setState('ready');
    } catch (e) { setErr(e.message); setState('error'); }
  }, [user, isAdmin]);
  useEffect(() => { load(); }, [load, user]);

  const withTarget = kpis.filter((k) => k.target_value > 0);
  const overall = withTarget.length ? Math.round(withTarget.reduce((a, k) => a + Math.min(100, k.current_value / k.target_value * 100), 0) / withTarget.length) : 0;
  const myTasks = tasks.filter((t) => t.kind === 'task');
  const doneToday = myTasks.filter((t) => t.status === 'done').length;
  const plans = tasks.filter((t) => t.kind === 'plan');
  const plansPct = plans.length ? Math.round(plans.reduce((a, p) => a + (p.status === 'done' ? 100 : p.progress || 0), 0) / plans.length) : 0;
  const upcoming = myTasks.filter((t) => t.status !== 'done').slice().sort((a, b) => relativeDue(a.due_date).order - relativeDue(b.due_date).order).slice(0, 6);

  return (
    <Shell title={`${t('welcome')}، ${user?.full_name || user?.username}`} subtitle={t('overview')}>
      {state === 'loading' && <LoadingState />}
      {state === 'error' && <ErrorState message={err} onRetry={load} />}
      {state === 'ready' && (
        <div className="stack" style={{ gap: 18 }}>
          {isAdmin && team && (
            <div className="grid g4">
              <Tile lbl={t('members')} icon="users" val={team.totals.employees} />
              <Tile lbl={t('activeKpis')} icon="gauge" val={team.totals.kpis} />
              <Tile lbl={t('tasksCompleted')} icon="check" val={team.totals.tasks_done} />
              <Tile lbl={t('atRisk')} icon="warn" val={team.totals.at_risk} tone="rose" />
            </div>
          )}

          <div className="grid" style={{ gridTemplateColumns: '1.1fr 1fr' }}>
            <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
              <div className="hint" style={{ alignSelf: 'flex-start' }}>{t('overallKpi')}</div>
              <Donut pct={overall} />
            </div>
            <div className="stack" style={{ gap: 18 }}>
              <div className="tile">
                <div className="top"><span className="lbl">{t('todayTasks')}</span><div className="ic"><Icon name="tasks" /></div></div>
                <div className="big">{doneToday} <small>/ {myTasks.length}</small></div>
                <div className="bar" style={{ marginTop: 12 }}><div style={{ width: `${myTasks.length ? doneToday / myTasks.length * 100 : 0}%` }} /></div>
              </div>
              <div className="tile">
                <div className="top"><span className="lbl">{t('annualPlans')}</span><div className="ic"><Icon name="flag" /></div></div>
                <div className="big">{plansPct}% <small>{t('completed')}</small></div>
                <div className="bar" style={{ marginTop: 12 }}><div style={{ width: `${plansPct}%` }} /></div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-head"><h3><Icon name="clock" /> {t('todayTasks')}</h3><a className="btn ghost sm" href="/tasks"><Icon name="plus" /> {t('addTask')}</a></div>
            {upcoming.length ? (
              <div className="stack" style={{ gap: 8 }}>
                {upcoming.map((t2, i) => {
                  const due = relativeDue(t2.due_date, lang);
                  return (
                    <div key={t2.id} className={`trow u-${due.tone}`} style={{ animationDelay: `${i * 40}ms` }}>
                      <span className="tt">{t2.title}</span>
                      {t2.kpi_id && <span className="badge primary"><Icon name="star" /> KPI</span>}
                      <span className={`badge ${due.tone === 'red' ? 'rose' : due.tone === 'amber' ? 'amber' : 'teal'}`}><Icon name="clock" /> {due.label}</span>
                    </div>
                  );
                })}
              </div>
            ) : <EmptyState title={t('noTasks')} />}
          </div>
        </div>
      )}
    </Shell>
  );
}

function Tile({ lbl, icon, val, tone }) {
  return (
    <div className="tile">
      <div className="top"><span className="lbl">{lbl}</span><div className="ic" style={tone === 'rose' ? { background: 'var(--rose-soft)', color: 'var(--rose)' } : undefined}><Icon name={icon} /></div></div>
      <div className="big">{val}</div>
    </div>
  );
}
