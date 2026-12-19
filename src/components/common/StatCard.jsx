import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { cx } from '../../utils/format';

const TINTS = {
  teal: ['from-teal-50 to-white', 'bg-gradient-to-br from-teal-400 to-teal-600', 'shadow-teal-500/30'],
  blue: ['from-sky-50 to-white', 'bg-gradient-to-br from-sky-400 to-blue-600', 'shadow-sky-500/30'],
  lavender: ['from-violet-50 to-white', 'bg-gradient-to-br from-violet-400 to-indigo-600', 'shadow-violet-500/30'],
  orange: ['from-orange-50 to-white', 'bg-gradient-to-br from-amber-400 to-orange-500', 'shadow-orange-500/30'],
  mint: ['from-emerald-50 to-white', 'bg-gradient-to-br from-emerald-400 to-green-600', 'shadow-emerald-500/30'],
  rose: ['from-rose-50 to-white', 'bg-gradient-to-br from-rose-400 to-rose-600', 'shadow-rose-500/30'],
  navy: ['from-slate-100 to-white', 'bg-gradient-to-br from-slate-600 to-navy-800', 'shadow-slate-500/30'],
};
export default function StatCard({ label, value, hint, icon: Icon, tone = 'teal', change, onClick, invertChange, index = 0 }) {
  const [bg, ic, sh] = TINTS[tone] || TINTS.teal;
  const good = change == null ? null : invertChange ? change <= 0 : change >= 0;
  return (
    <motion.button type="button" onClick={onClick} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.025, duration: 0.25 }} whileHover={{ y: -1 }}
      className={cx('text-left card bg-gradient-to-br px-3 py-2.5 relative overflow-hidden group transition-shadow hover:shadow-md', bg, onClick ? 'cursor-pointer' : 'cursor-default')}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-ink-500 truncate">{label}</div>
          <div className="text-[19px] leading-6 font-bold text-ink-900 mt-0.5 tracking-tight truncate">{value}</div>
        </div>
        {Icon && <div className={cx('w-8 h-8 rounded-lg flex items-center justify-center text-white shadow-md shrink-0 ring-2 ring-white/60 group-hover:scale-105 transition-transform', ic, sh)}><Icon className="w-4 h-4" strokeWidth={2.2} /></div>}
      </div>
      <div className="flex items-center gap-1.5 mt-0.5 min-h-[14px]">
        {change != null && isFinite(change) && <span className={cx('inline-flex items-center gap-0.5 text-[11px] font-semibold', good ? 'text-emerald-600' : 'text-rose-600')}>{change >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}{Math.abs(change).toFixed(1)}%</span>}
        <span className="text-[11px] text-ink-500 truncate">{hint}</span>
      </div>
    </motion.button>
  );
}
