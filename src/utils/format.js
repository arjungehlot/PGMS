import { format, parseISO, isValid } from 'date-fns';

export const money = (n, compact = false) => {
  const v = Number(n) || 0;
  if (compact) {
    const a = Math.abs(v);
    if (a >= 1e7) return `₹${(v / 1e7).toFixed(2)} Cr`;
    if (a >= 1e5) return `₹${(v / 1e5).toFixed(2)} L`;
    if (a >= 1e3) return `₹${(v / 1e3).toFixed(1)}K`;
  }
  return `₹${v.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
};
export const num = (n) => (Number(n) || 0).toLocaleString('en-IN');
export const pct = (n, d = 0) => `${(Number(n) || 0).toFixed(d)}%`;
export const toDate = (s) => { if (!s) return null; const d = typeof s === 'string' ? parseISO(s) : s; return isValid(d) ? d : null; };
export const fmtDate = (s, f = 'dd MMM yyyy') => { const d = toDate(s); return d ? format(d, f) : '—'; };
export const fmtMonth = (s) => { const d = toDate(s.length === 7 ? s + '-01' : s); return d ? format(d, 'MMM yyyy') : '—'; };
export const iso = (d) => format(d, 'yyyy-MM-dd');
export const initials = (n = '') => n.split(' ').map((x) => x[0]).slice(0, 2).join('').toUpperCase();
export const cx = (...a) => a.filter(Boolean).join(' ');
export const sum = (arr, f) => arr.reduce((s, x) => s + (Number(f ? f(x) : x) || 0), 0);
export const groupBy = (arr, f) => arr.reduce((m, x) => { const k = f(x); (m[k] ||= []).push(x); return m; }, {});
export const uniq = (arr) => [...new Set(arr)];
