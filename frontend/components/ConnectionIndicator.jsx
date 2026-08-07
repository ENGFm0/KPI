'use client';
import { useEffect, useState, useRef } from 'react';
import { checkHealth } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

export default function ConnectionIndicator() {
  const { t } = useI18n();
  const [status, setStatus] = useState('checking');
  const timer = useRef(null);
  async function ping() { setStatus((s) => (s === 'online' ? 'online' : 'checking')); setStatus((await checkHealth()) ? 'online' : 'offline'); }
  useEffect(() => { ping(); timer.current = setInterval(ping, 15000); return () => clearInterval(timer.current); }, []);
  return <div className={`conn ${status}`}><span className="d" />{t(status === 'online' ? 'connected' : status === 'offline' ? 'offline' : 'checking')}</div>;
}
