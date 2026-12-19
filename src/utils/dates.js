import { startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subMonths, startOfYear, endOfYear, format } from 'date-fns';

export const RANGE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'quarter', label: 'Last 3 Months' },
  { id: 'year', label: 'This Year' },
  { id: 'all', label: 'All Time' },
  { id: 'custom', label: 'Custom Range' },
];
const f = (d) => format(d, 'yyyy-MM-dd');
export const today = () => f(new Date());
export const currentMonth = () => format(new Date(), 'yyyy-MM');

export function resolveRange(preset, custom) {
  const now = new Date();
  switch (preset) {
    case 'today': return { from: f(startOfDay(now)), to: f(endOfDay(now)) };
    case 'week': return { from: f(startOfWeek(now, { weekStartsOn: 1 })), to: f(endOfWeek(now, { weekStartsOn: 1 })) };
    case 'month': return { from: f(startOfMonth(now)), to: f(endOfMonth(now)) };
    case 'quarter': return { from: f(startOfMonth(subMonths(now, 2))), to: f(endOfMonth(now)) };
    case 'year': return { from: f(startOfYear(now)), to: f(endOfYear(now)) };
    case 'custom': return { from: custom?.from || '', to: custom?.to || '' };
    default: return { from: '', to: '' };
  }
}
export const inRange = (d, r) => { if (!d) return !r || (!r.from && !r.to); const s = String(d).slice(0, 10); if (r?.from && s < r.from) return false; if (r?.to && s > r.to) return false; return true; };
export const monthsBetween = (r, max = 12) => {
  const end = r?.to ? new Date(r.to) : new Date();
  const start = r?.from ? new Date(r.from) : subMonths(end, 5);
  const out = []; const d = new Date(start.getFullYear(), start.getMonth(), 1);
  while (d <= end && out.length < 60) { out.push(format(d, 'yyyy-MM')); d.setMonth(d.getMonth() + 1); }
  return out.slice(-max);
};
export const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);
export const addDaysStr = (s, n) => { const d = new Date(s); d.setDate(d.getDate() + n); return f(d); };
