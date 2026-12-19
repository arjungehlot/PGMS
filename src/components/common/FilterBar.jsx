import { useState } from 'react';
import { FilterX, SlidersHorizontal } from 'lucide-react';
import { cx } from '../../utils/format';
import SearchBar from './SearchBar';

export function Select({ value, onChange, options, label, className = 'w-36', disabled }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} className={`input ${className}`} aria-label={label}>
      <option value="all">{label}: All</option>
      {options.map((o) => { const x = typeof o === 'object' ? o : { value: o, label: o }; return <option key={x.value} value={x.value}>{x.label}</option>; })}
    </select>
  );
}
export default function FilterBar({ search, onSearch, searchPlaceholder, selects = [], dates, onClear, children, dirty }) {
  const [open, setOpen] = useState(false);
  const active = selects.filter((x) => x.value && x.value !== 'all').length + (dates?.from ? 1 : 0) + (dates?.to ? 1 : 0);
  return (
    <div className="flex flex-wrap items-center gap-1.5 bg-white border border-slate-200/80 rounded-xl px-2 py-1.5 shadow-soft">
      <SearchBar value={search} onChange={onSearch} placeholder={searchPlaceholder} className="flex-1 min-w-0 md:flex-none md:w-48" />
      <button type="button" onClick={() => setOpen((v) => !v)} aria-label="Filters" aria-expanded={open}
        className={cx('md:hidden relative shrink-0 w-9 h-9 rounded-lg border grid place-items-center transition-colors', open || active ? 'bg-primary-50 border-primary-200 text-primary-700' : 'bg-white border-slate-200 text-ink-600')}>
        <SlidersHorizontal className="w-4 h-4" />
        {active > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-primary-600 text-white text-[10px] font-bold grid place-items-center">{active}</span>}
      </button>
      <div className={cx('w-full flex-wrap items-center gap-1.5 pt-1.5 mt-0.5 border-t border-slate-100 md:border-0 md:pt-0 md:mt-0 md:contents', open ? 'flex' : 'hidden')}>
        {selects.map((s) => <Select key={s.label} {...s} />)}
        {dates && (<div className="flex items-center gap-1 text-xs text-ink-500"><input type="date" value={dates.from} onChange={(e) => dates.onChange({ ...dates, from: e.target.value })} className="input w-[130px]" title="From date" /><span>–</span><input type="date" value={dates.to} onChange={(e) => dates.onChange({ ...dates, to: e.target.value })} className="input w-[130px]" title="To date" /></div>)}
        {children}
        {dirty && <button onClick={onClear} className="btn-ghost text-rose-600 hover:bg-rose-50"><FilterX className="w-3.5 h-3.5" />Clear</button>}
      </div>
    </div>
  );
}
