import { cx } from '../../utils/format';
import StatusBadge from './StatusBadge';
import { formatCell } from './DataTable';

export function Section({ title, children, action, className }) {
  return (
    <section className={cx('px-4 py-2.5 border-b border-slate-100 last:border-0', className)}>
      <div className="flex items-center justify-between mb-1.5"><h3 className="section-title flex items-center gap-1.5"><i className="w-1 h-3 rounded-full bg-primary-500/70" />{title}</h3>{action}</div>
      {children}
    </section>
  );
}
export function InfoGrid({ items, cols = 3 }) {
  return (
    <dl className={cx('grid grid-cols-1 gap-x-5', cols === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3')}>
      {items.filter(Boolean).map(([label, value, type, span]) => (
        <div key={label} className={cx('min-w-0 border-b border-slate-100 py-1.5 sm:py-1 flex items-baseline justify-between gap-4 sm:block', span === 2 && (cols === 2 ? 'sm:col-span-2' : 'sm:col-span-3'))}>
          <dt className="text-[10.5px] sm:text-[10px] uppercase tracking-wide text-ink-400 leading-tight shrink-0">{label}</dt>
          <dd className="text-[12.5px] text-ink-900 font-semibold break-words leading-snug text-right sm:text-left min-w-0">{type ? formatCell(type, value) : (value == null || value === '' ? <span className="text-ink-400">—</span> : value)}</dd>
        </div>
      ))}
    </dl>
  );
}
export function MiniStats({ items }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
      {items.map(([label, value, tone = 'slate']) => (
        <div key={label} className={cx('rounded-lg border px-2.5 py-1.5', { slate: 'bg-slate-50 border-slate-200', teal: 'bg-teal-50 border-teal-100', amber: 'bg-amber-50 border-amber-100', rose: 'bg-rose-50 border-rose-100', blue: 'bg-sky-50 border-sky-100', green: 'bg-emerald-50 border-emerald-100', violet: 'bg-violet-50 border-violet-100' }[tone])}>
          <div className="text-[10.5px] text-ink-500">{label}</div><div className="text-[13.5px] font-bold text-ink-900 truncate leading-tight">{value}</div>
        </div>
      ))}
    </div>
  );
}
export function MiniTable({ columns, rows, empty = 'No records', onRowClick }) {
  if (!rows.length) return <div className="text-xs text-ink-400 py-2">{empty}</div>;
  return (
    <div className="border border-slate-200 rounded-lg overflow-x-auto">
      <table className="w-full text-xs"><thead className="bg-slate-50"><tr>{columns.map((c) => <th key={c.header} className={cx('px-2.5 py-1.5 text-left font-semibold text-ink-500 text-[10.5px] uppercase', c.right && 'text-right')}>{c.header}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={r.id || i} onClick={() => onRowClick?.(r)} className={cx('border-t border-slate-100', onRowClick && 'cursor-pointer hover:bg-primary-50/40')}>{columns.map((c) => <td key={c.header} className={cx('px-2.5 py-1.5 whitespace-nowrap', c.right && 'text-right tabular-nums')}>{c.render ? c.render(r) : formatCell(c.type, r[c.key])}</td>)}</tr>)}</tbody></table>
    </div>
  );
}
export function Avatar({ name = '?', size = 40, tone = 'teal' }) {
  const colors = { teal: 'from-teal-400 to-teal-600', blue: 'from-sky-400 to-blue-600', violet: 'from-violet-400 to-indigo-600', orange: 'from-amber-400 to-orange-500' };
  return <div style={{ width: size, height: size, fontSize: size / 2.6 }} className={cx('rounded-xl bg-gradient-to-br text-white font-bold flex items-center justify-center shrink-0 shadow-sm', colors[tone])}>{name.split(' ').map((x) => x[0]).slice(0, 2).join('').toUpperCase()}</div>;
}
export function HeaderCard({ avatar, title, subtitle, status, children }) {
  return (
    <div className="px-4 py-2 bg-gradient-to-br from-primary-50 via-white to-sky-50 border-b border-slate-100">
      <div className="flex items-center gap-3">{avatar}<div className="min-w-0 flex-1"><div className="text-[15px] font-bold text-ink-900 truncate">{title}</div><div className="text-xs text-ink-500 truncate">{subtitle}</div></div>{status && <StatusBadge value={status} />}</div>
      {children && <div className="mt-3 flex flex-wrap gap-1.5">{children}</div>}
    </div>
  );
}
export const ActionBtn = ({ icon: Icon, label, onClick, tone = 'outline', disabled }) => <button disabled={disabled} onClick={onClick} className={cx('btn btn-sm', tone === 'primary' ? 'btn-primary' : tone === 'danger' ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100' : 'btn-outline')}>{Icon && <Icon className="w-3.5 h-3.5" />}{label}</button>;
