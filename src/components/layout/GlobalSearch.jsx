import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Building2, BedDouble, Users, FileText, Receipt, Wrench, Briefcase, CalendarCheck, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useDrawers } from '../../context/DrawerContext';
import { cx } from '../../utils/format';

const GROUPS = [
  ['Properties', Building2, (s, q) => s.properties.filter((p) => has(q, p.name, p.code, p.city)).map((p) => ({ id: p.id, title: p.name, sub: `${p.city} • ${p.type}`, open: ['property', p.id] }))],
  ['Rooms', BedDouble, (s, q, idx) => s.rooms.filter((r) => has(q, r.number, idx.pname(r.propertyId))).map((r) => ({ id: r.id, title: `Room ${r.number}`, sub: `${idx.pname(r.propertyId)} • ${r.type}`, open: ['room', r.id] }))],
  ['Tenants', Users, (s, q) => s.tenants.filter((t) => has(q, t.name, t.mobile, t.id)).map((t) => ({ id: t.id, title: t.name, sub: `${t.mobile} • ${t.id} • ${t.status}`, open: ['tenant', t.id] }))],
  ['Bookings', CalendarCheck, (s, q) => s.bookings.filter((b) => has(q, b.id, b.name, b.mobile)).map((b) => ({ id: b.id, title: `${b.id} – ${b.name}`, sub: `${b.mobile} • ${b.status}`, open: ['booking', b.id] }))],
  ['Invoices', FileText, (s, q) => s.invoices.filter((i) => has(q, i.number)).map((i) => ({ id: i.id, title: i.number, sub: `${i.month} • ₹${i.total}`, open: ['invoice', i.id] }))],
  ['Receipts', Receipt, (s, q) => s.receipts.filter((r) => has(q, r.number, r.reference)).map((r) => ({ id: r.id, title: r.number, sub: `${r.date} • ₹${r.amount} • ${r.mode}`, open: ['receipt', r.id] }))],
  ['Maintenance', Wrench, (s, q) => s.maintenanceTickets.filter((t) => has(q, t.id, t.category)).map((t) => ({ id: t.id, title: `${t.id} – ${t.category}`, sub: `${t.priority} • ${t.status}`, open: ['ticket', t.id] }))],
  ['Employees', Briefcase, (s, q) => s.employees.filter((e) => has(q, e.name, e.mobile, e.id)).map((e) => ({ id: e.id, title: e.name, sub: `${e.designation} • ${e.mobile}`, open: ['employee', e.id] }))],
];
const has = (q, ...vals) => vals.some((v) => String(v ?? '').toLowerCase().includes(q));

export default function GlobalSearch() {
  const { s, idx } = useApp(); const dr = useDrawers();
  const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const ref = useRef(null); const inp = useRef(null);
  useEffect(() => {
    const h = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); inp.current?.focus(); setOpen(true); } };
    const c = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    window.addEventListener('keydown', h); document.addEventListener('pointerdown', c); return () => { window.removeEventListener('keydown', h); document.removeEventListener('pointerdown', c); };
  }, []);
  const results = useMemo(() => {
    const ql = q.trim().toLowerCase(); if (ql.length < 2) return [];
    return GROUPS.map(([label, Icon, fn]) => ({ label, Icon, items: fn(s, ql, idx).slice(0, 4) })).filter((g) => g.items.length);
  }, [q, s, idx]);
  return (
    <div ref={ref} className="relative hidden md:block w-[200px] xl:w-[260px] shrink-0">
      <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400" />
      <input ref={inp} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} placeholder="Search…  Ctrl+K" className="input pl-8 pr-7 bg-slate-50" />
      {q && <button className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-400" onClick={() => setQ('')}><X className="w-3.5 h-3.5" /></button>}
      {open && q.trim().length >= 2 && (
        <div className="absolute top-full mt-1.5 left-0 right-0 card max-h-[70vh] overflow-auto z-50 py-1">
          {!results.length && <div className="px-4 py-6 text-center text-xs text-ink-400">No results for “{q}”</div>}
          {results.map((g) => (
            <div key={g.label}>
              <div className="px-3 pt-2 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-ink-400 flex items-center gap-1.5"><g.Icon className="w-3 h-3" />{g.label}</div>
              {g.items.map((it) => <button key={it.id} onClick={() => { dr.view(...it.open); setOpen(false); setQ(''); }} className={cx('w-full text-left px-3 py-1.5 hover:bg-primary-50')}><div className="text-[12.5px] font-medium text-ink-800 truncate">{it.title}</div><div className="text-[11px] text-ink-500 truncate">{it.sub}</div></button>)}
            </div>))}
        </div>)}
    </div>
  );
}
