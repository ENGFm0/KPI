'use client';
export function relativeDue(due, lang = 'ar') {
  const L = lang === 'en'
    ? { none: 'No date', today: 'Today', tomorrow: 'Tomorrow', inDays: (n) => `In ${n} days`, overdue: (n) => `Overdue ${n}d` }
    : { none: 'بلا موعد', today: 'اليوم', tomorrow: 'غدًا', inDays: (n) => `بعد ${n} أيام`, overdue: (n) => `متأخرة ${n} يوم` };
  if (!due) return { label: L.none, tone: 'neutral', urgent: false, order: 9e12 };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const d = new Date(String(due).slice(0, 10) + 'T00:00');
  const diff = Math.round((d - today) / 86400000);
  if (diff < 0) return { label: L.overdue(-diff), tone: 'red', urgent: true, order: diff };
  if (diff === 0) return { label: L.today, tone: 'amber', urgent: true, order: 0 };
  if (diff === 1) return { label: L.tomorrow, tone: 'teal', urgent: false, order: 1 };
  if (diff <= 7) return { label: L.inDays(diff), tone: 'teal', urgent: false, order: diff };
  return { label: d.toLocaleDateString(lang === 'en' ? 'en' : 'ar'), tone: 'neutral', urgent: false, order: diff };
}
export function presetDate(kind) {
  const d = new Date(); d.setHours(12, 0, 0, 0);
  if (kind === 'tomorrow') d.setDate(d.getDate() + 1);
  if (kind === 'week') d.setDate(d.getDate() + 7);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
