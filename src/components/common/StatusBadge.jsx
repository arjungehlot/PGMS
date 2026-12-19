import { cx } from '../../utils/format';

const GREEN = ['active', 'paid', 'available', 'approved', 'resolved', 'closed', 'completed', 'present', 'checked in', 'verified', 'settled', 'valid', 'refunded', 'ok', 'good', 'confirmed', 'scheduled', 'rent', 'inward', 'received', 'yes', 'good'];
const BLUE = ['reserved', 'assigned', 'in progress', 'interested', 'registered', 'informational', 'investigating', 'advance', 'transfer', 'check-in', 'half day', 'medium', 'new enquiry', 'monthly', 'outward'];
const AMBER = ['pending', 'partial', 'on hold', 'notice period', 'warning', 'refund pending', 'partially refunded', 'leave', 'fair', 'high', 'service due', 'under maintenance', 'normal', 'partially occupied', 'ended', 'deduction'];
const RED = ['overdue', 'critical', 'open', 'absent', 'cancelled', 'expired', 'blocked', 'rejected', 'inactive', 'needs repair', 'fully occupied', 'refund', 'vacated'];
const GRAY = ['low', 'no', 'none'];

export function badgeTone(v) {
  const s = String(v || '').toLowerCase();
  if (s === 'open' || s === 'occupied') return s === 'occupied' ? 'violet' : 'red';
  if (s === 'vacated') return 'slate';
  if (s === 'transfer' || s === 'ended') return s === 'transfer' ? 'blue' : 'slate';
  if (s === 'under maintenance') return 'orange';
  if (GREEN.includes(s)) return 'green';
  if (BLUE.includes(s)) return 'blue';
  if (AMBER.includes(s)) return 'amber';
  if (RED.includes(s)) return 'red';
  if (GRAY.includes(s)) return 'slate';
  return 'slate';
}
const TONES = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15', blue: 'bg-sky-50 text-sky-700 ring-sky-600/15', amber: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  red: 'bg-rose-50 text-rose-700 ring-rose-600/15', slate: 'bg-slate-100 text-slate-600 ring-slate-500/10', violet: 'bg-violet-50 text-violet-700 ring-violet-600/15', orange: 'bg-orange-50 text-orange-700 ring-orange-600/15',
};
export const TONE_DOT = { green: 'bg-emerald-500', blue: 'bg-sky-500', amber: 'bg-amber-500', red: 'bg-rose-500', slate: 'bg-slate-400', violet: 'bg-violet-500', orange: 'bg-orange-500' };
export default function StatusBadge({ value, tone, className }) {
  if (value == null || value === '') return <span className="text-ink-400">—</span>;
  const t = tone || badgeTone(value);
  return <span className={cx('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ring-1 ring-inset', TONES[t], className)}><i className={cx('w-1.5 h-1.5 rounded-full', TONE_DOT[t])} />{value}</span>;
}
