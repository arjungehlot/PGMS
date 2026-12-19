import { cx } from '../../utils/format';
export default function Tabs({ tabs, value, onChange, className, size = 'md' }) {
  if (size === 'sm') return (
    <div className={cx('flex gap-1 overflow-x-auto p-1 rounded-xl bg-slate-100/80 [scrollbar-width:none]', className)}>
      {tabs.map((t) => { const id = t.id ?? t; const label = t.label ?? t; const active = id === value; return <button key={id} onClick={() => onChange(id)} className={cx('whitespace-nowrap px-2.5 py-1 rounded-lg text-[12px] font-medium transition-all', active ? 'bg-white text-primary-700 shadow-sm' : 'text-ink-500 hover:text-ink-800')}>{label}</button>; })}
    </div>
  );
  return (
    <div className={cx('flex gap-0.5 overflow-x-auto border-b border-slate-200 -mb-px', className)}>
      {tabs.map((t) => {
        const id = t.id ?? t; const label = t.label ?? t; const Icon = t.icon; const active = id === value;
        return (
          <button key={id} onClick={() => onChange(id)} className={cx('relative inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 text-[12px] font-medium transition-colors border-b-2', size === 'sm' ? 'py-1.5' : 'py-2', active ? 'border-primary-600 text-primary-700' : 'border-transparent text-ink-500 hover:text-ink-800 hover:border-slate-300')}>
            {Icon && <Icon className="w-3.5 h-3.5" />}{label}{t.count != null && <span className={cx('px-1.5 rounded-full text-[10.5px]', active ? 'bg-primary-100 text-primary-700' : 'bg-slate-100 text-ink-500')}>{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
