'use client';
const AK = 'enjaz_access', RK = 'enjaz_refresh';
export const getAccess = () => (typeof window === 'undefined' ? null : localStorage.getItem(AK));
export const getRefresh = () => (typeof window === 'undefined' ? null : localStorage.getItem(RK));
export function setTokens(a, r) { if (a) localStorage.setItem(AK, a); if (r) localStorage.setItem(RK, r); }
export function clearTokens() { localStorage.removeItem(AK); localStorage.removeItem(RK); }

export class ApiError extends Error {
  constructor(status, message, details) { super(message || 'خطأ'); this.status = status; this.details = details; }
}

let refreshing = null;
async function tryRefresh() {
  const rt = getRefresh(); if (!rt) return false;
  if (!refreshing) {
    refreshing = fetch('/api/auth/refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: rt }) })
      .then(async (r) => { if (!r.ok) return false; const d = await r.json(); if (d.accessToken) { localStorage.setItem(AK, d.accessToken); return true; } return false; })
      .catch(() => false).finally(() => { refreshing = null; });
  }
  return refreshing;
}

export async function apiFetch(path, opts = {}) {
  const { method = 'GET', body, headers = {}, retry = true } = opts;
  const h = { ...headers };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  const token = getAccess(); if (token) h.Authorization = `Bearer ${token}`;
  let res;
  try { res = await fetch(path, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined }); }
  catch { throw new ApiError(0, 'تعذّر الاتصال بالسيرفر الداخلي'); }
  if (res.status === 401 && retry) { if (await tryRefresh()) return apiFetch(path, { ...opts, retry: false }); }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new ApiError(res.status, data?.error || 'خطأ في الطلب', data?.details);
  return data;
}

export async function login(username, password) {
  const res = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, d?.error || 'فشل تسجيل الدخول');
  setTokens(d.accessToken, d.refreshToken);
  return d.user;
}
export async function logout() {
  const rt = getRefresh();
  if (rt) await fetch('/api/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: rt }) }).catch(() => {});
  clearTokens();
}
export const fetchMe = async () => (await apiFetch('/api/auth/me')).user;
export async function checkHealth() {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), 5000);
  try { return (await fetch('/int/health', { signal: c.signal, cache: 'no-store' })).ok; } catch { return false; } finally { clearTimeout(t); }
}
