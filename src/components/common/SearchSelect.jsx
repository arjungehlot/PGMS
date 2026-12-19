import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Search, X } from 'lucide-react';
import { cx } from '../../utils/format';

export default function SearchSelect({ value, onChange, options = [], placeholder = 'Select…', disabled, allowClear, className }) {
  const [open, setOpen] = useState(false); const [q, setQ] = useState(''); const [pos, setPos] = useState(null);
  const btn = useRef(null); const pop = useRef(null);
  const opts = options.map((o) => (typeof o === 'object' ? o : { value: o, label: String(o) }));
  const cur = opts.find((o) => String(o.value) === String(value ?? ''));
  const list = opts.filter((o) => (o.label + ' ' + (o.hint || '')).toLowerCase().includes(q.toLowerCase()));
  const toggle = () => { if (disabled) return; const r = btn.current.getBoundingClientRect(); const below = window.innerHeight - r.bottom; setPos({ left: r.left, width: r.width, top: below > 260 ? r.bottom + 4 : undefined, bottom: below > 260 ? undefined : window.innerHeight - r.top + 4 }); setQ(''); setOpen((o) => !o); };
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (pop.current?.contains(e.target) || btn.current?.contains(e.target)) return; setOpen(false); };
    const sc = (e) => { if (pop.current?.contains(e.target)) return; setOpen(false); };
    document.addEventListener('pointerdown', close); window.addEventListener('scroll', sc, true); window.addEventListener('resize', sc);
    return () => { document.removeEventListener('pointerdown', close); window.removeEventListener('scroll', sc, true); window.removeEventListener('resize', sc); };
  }, [open]);
  return (
    <>
      <button type="button" ref={btn} onClick={toggle} disabled={disabled} className={cx('input flex items-center justify-between gap-1 text-left', !cur && 'text-ink-400', className)}>
        <span className="truncate">{cur ? cur.label : placeholder}</span>
        <span className="flex items-center gap-1 shrink-0">{allowClear && cur && !disabled && <X className="w-3.5 h-3.5 text-ink-400 hover:text-ink-700" onClick={(e) => { e.stopPropagation(); onChange(''); }} />}<ChevronDown className="w-3.5 h-3.5 text-ink-400" /></span>
      </button>
      {open && createPortal(
        <div ref={pop} style={{ position: 'fixed', left: pos.left, width: Math.max(pos.width, 200), top: pos.top, bottom: pos.bottom, zIndex: 300 }} className="bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
          <div className="p-2 border-b border-slate-100 relative"><Search className="w-3.5 h-3.5 absolute left-4 top-1/2 -translate-y-1/2 text-ink-400" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="input pl-7" /></div>
          <div className="max-h-56 overflow-y-auto py-1">
            {list.length === 0 && <div className="px-3 py-3 text-xs text-ink-400">No matches</div>}
            {list.map((o) => (
              <button type="button" key={o.value} onClick={() => { onChange(o.value); setOpen(false); }} className={cx('w-full text-left px-3 py-1.5 text-[12.5px] hover:bg-primary-50 flex justify-between gap-2', String(o.value) === String(value) && 'bg-primary-50 text-primary-700 font-medium')}>
                <span className="truncate">{o.label}</span>{o.hint && <span className="text-[11px] text-ink-400 shrink-0">{o.hint}</span>}
              </button>
            ))}
          </div>
        </div>, document.body)}
    </>
  );
}
