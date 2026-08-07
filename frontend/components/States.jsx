'use client';
import { Icon } from './icons';
import { useI18n } from '@/lib/i18n';

export function LoadingState({ label }) {
  const { t } = useI18n();
  return <div className="state"><div className="spinner" style={{ marginBottom: 14 }} /><h3>{label || t('loading')}</h3></div>;
}
export function EmptyState({ title, hint, action }) {
  const { t } = useI18n();
  return <div className="state"><div className="ic"><Icon name="inbox" /></div><h3>{title || t('noData')}</h3>{hint && <p className="hint">{hint}</p>}{action && <div style={{ marginTop: 16 }}>{action}</div>}</div>;
}
export function ErrorState({ message, onRetry }) {
  const { t } = useI18n();
  return <div className="state"><div className="ic" style={{ background: 'var(--rose-soft)', color: 'var(--rose)' }}><Icon name="warn" /></div><h3>{t('error')}</h3>{message && <p className="hint">{message}</p>}{onRetry && <div style={{ marginTop: 16 }}><button className="btn ghost" onClick={onRetry}><Icon name="refresh" /> {t('retry')}</button></div>}</div>;
}
