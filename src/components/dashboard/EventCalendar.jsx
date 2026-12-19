import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { parseISO, addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek } from 'date-fns';
import { ChevronLeft, ChevronRight, CalendarDays, Star } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useDrawers } from '../../context/DrawerContext';
import { buildEvents, EVENT_TYPES } from '../../services/calendarService';
import { today } from '../../utils/dates';
import { cx } from '../../utils/format';

const iso = (d) => format(d, 'yyyy-MM-dd');
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function EventCalendar() {
  const { s, idx } = useApp(); const dr = useDrawers(); const nav = useNavigate();
  const t0 = today();
  const [cursor, setCursor] = useState(() => startOfMonth(parseISO(t0)));
  const [sel, setSel] = useState(t0);
  const [on, setOn] = useState(Object.keys(EVENT_TYPES));
  const [imp, setImp] = useState(true);
  const all = useMemo(() => buildEvents(s, idx), [s, idx]);
  const events = useMemo(() => all.filter((e) => on.includes(e.type) && (!imp || e.important)), [all, on, imp]);
  const byDate = useMemo(() => { const m = {}; events.forEach((e) => (m[e.date] ||= []).push(e)); return m; }, [events]);
  const days = eachDayOfInterval({ start: startOfWeek(cursor), end: endOfWeek(endOfMonth(cursor)) });
  const monthKey = format(cursor, 'yyyy-MM');
  const counts = useMemo(() => { const c = {}; all.filter((e) => e.date.startsWith(monthKey) && (!imp || e.important)).forEach((e) => { c[e.type] = (c[e.type] || 0) + (e.count || 1); }); return c; }, [all, monthKey, imp]);
  const dayEvents = byDate[sel] || [];
  const upcoming = useMemo(() => events.filter((e) => e.date > sel).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5), [events, sel]);
  const open = (e) => { const [k, id, ent] = e.ref; if (k === 'nav') nav(id); else if (k === 'generic') dr.view('generic', id, { entity: ent }); else dr.view(k, id); };
  const go = (d) => { setCursor(startOfMonth(d)); };
  const Item = ({ e, showDate }) => { const T = EVENT_TYPES[e.type]; return (
    <button onClick={() => open(e)} className="w-full text-left flex items-center gap-2 px-2 py-1.5 rounded-lg bg-white hover:shadow-sm border border-slate-100 hover:border-slate-200 transition-all">
      <span className="w-1 self-stretch rounded-full shrink-0" style={{ background: T.color }} />
      <span className="min-w-0 flex-1"><span className="block text-[12px] font-semibold text-ink-800 truncate leading-tight">{e.title}</span><span className="block text-[10.5px] text-ink-500 truncate">{e.sub}</span></span>
      <span className="text-right shrink-0 leading-tight"><span className="block text-[9.5px] font-semibold px-1.5 py-px rounded-full" style={{ background: `${T.color}18`, color: T.color }}>{e.badge || T.short}</span>{showDate && <span className="block text-[10px] text-ink-400 mt-0.5">{format(parseISO(e.date), 'dd MMM')}</span>}</span>
    </button>); };
  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2 border-b border-slate-100 bg-gradient-to-r from-primary-50/60 via-white to-sky-50/50">
        <div className="flex items-center gap-1">
          <button className="icon-btn !w-6 !h-6" onClick={() => go(addMonths(cursor, -1))}><ChevronLeft className="w-4 h-4" /></button>
          <div className="min-w-[104px] text-center text-[13px] font-bold text-ink-900 leading-tight">{format(cursor, 'MMMM yyyy')}</div>
          <button className="icon-btn !w-6 !h-6" onClick={() => go(addMonths(cursor, 1))}><ChevronRight className="w-4 h-4" /></button>
          <button className="ml-1 h-6 px-2 rounded-md bg-primary-600 text-white text-[11px] font-semibold hover:bg-primary-700" onClick={() => { go(parseISO(t0)); setSel(t0); }}>Today</button>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-ink-400 hidden md:flex"><CalendarDays className="w-3.5 h-3.5" />Bookings, check-outs, dues &amp; deadlines</div>
        <div className="flex flex-wrap items-center gap-1 ml-auto">
          {Object.entries(EVENT_TYPES).map(([k, T]) => { const a = on.includes(k); return (
            <button key={k} onClick={() => setOn(a ? on.filter((x) => x !== k) : [...on, k])} title={`${T.label}${counts[k] ? ` – ${counts[k]} this month` : ''}`} className={cx('inline-flex items-center gap-1 h-6 px-2 rounded-full text-[11px] font-medium border transition-all', a ? 'bg-white border-slate-300 text-ink-800 shadow-sm' : 'bg-transparent border-transparent text-ink-400 line-through decoration-slate-300')}>
              <i className="w-1.5 h-1.5 rounded-full" style={{ background: a ? T.color : '#cbd5e1' }} />{T.label}{counts[k] ? <b className="font-semibold" style={{ color: a ? T.color : undefined }}>{counts[k]}</b> : null}</button>); })}
          <button onClick={() => setImp(!imp)} className={cx('inline-flex items-center gap-1 h-6 px-2 rounded-full text-[11px] font-medium border', imp ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-white border-slate-200 text-ink-500')}><Star className={cx('w-3 h-3', imp && 'fill-amber-400 text-amber-500')} />Important</button>
        </div>
      </div>
      <div className="grid lg:grid-cols-[1fr_290px]">
        <div className="p-2">
          <div className="grid grid-cols-7">{DOW.map((d, i) => <div key={d} className={cx('text-center text-[10px] font-semibold uppercase tracking-wider py-0.5', i === 0 || i === 6 ? 'text-rose-400' : 'text-ink-400')}>{d}</div>)}</div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((d) => {
              const k = iso(d); const list = byDate[k] || []; const inMonth = isSameMonth(d, cursor); const isToday = k === t0; const isSel = k === sel; const wk = d.getDay() === 0 || d.getDay() === 6; const past = k < t0;
              const groups = Object.entries(list.reduce((m, e) => { m[e.type] = (m[e.type] || 0) + (e.count || 1); return m; }, {}));
              return (
                <button key={k} onClick={() => setSel(k)} title={list.map((e) => e.title).join('\n')} className={cx('h-[50px] rounded-lg p-1 text-left flex flex-col justify-between border-[1.5px] transition-all',
                  !inMonth ? 'bg-slate-100/60 border-slate-200/70 opacity-45' : past ? 'bg-slate-100 border-slate-300/80 opacity-60 grayscale-[35%]' : wk ? 'bg-rose-50/40 border-slate-300 shadow-[0_1px_0_rgba(15,23,42,.04)]' : 'bg-white border-slate-300 shadow-[0_1px_0_rgba(15,23,42,.04)]',
                  isToday && '!border-primary-600 !bg-primary-50 !opacity-100 !grayscale-0', 'hover:!opacity-100 hover:!grayscale-0 hover:border-primary-400 hover:shadow-md', isSel && '!border-primary-600 !bg-primary-50 !opacity-100 !grayscale-0 shadow-md ring-2 ring-primary-500/30')}>
                  <span className="flex items-center justify-between"><span className={cx('text-[11px] font-semibold w-[18px] h-[18px] flex items-center justify-center rounded-full leading-none', isToday ? 'bg-primary-600 text-white' : past || !inMonth ? 'text-slate-400' : wk ? 'text-rose-500' : 'text-ink-800')}>{format(d, 'd')}</span>{list.length > 0 && groups.length > 3 && <span className="text-[9px] text-ink-400">+{groups.length - 3}</span>}</span>
                  <span className="flex flex-wrap gap-[3px]">{groups.slice(0, 3).map(([type, n]) => <span key={type} className="inline-flex items-center gap-0.5 h-[15px] px-1 rounded text-[9.5px] font-bold leading-none" style={{ background: EVENT_TYPES[type].color, color: '#fff' }}>{n}</span>)}</span>
                </button>);
            })}
          </div>
        </div>
        <aside className="border-t lg:border-t-0 lg:border-l border-slate-100 flex flex-col max-h-[330px] bg-slate-50/40">
          <div className="px-3 py-2 border-b border-slate-100 bg-white flex items-center justify-between"><div><div className="text-[12.5px] font-bold text-ink-900 leading-tight">{format(parseISO(sel), 'EEE, dd MMM yyyy')}</div><div className="text-[10.5px] text-ink-400">{dayEvents.length ? `${dayEvents.length} event${dayEvents.length > 1 ? 's' : ''}` : 'No events'}</div></div>{sel === t0 && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-primary-100 text-primary-700">Today</span>}</div>
          <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
            {dayEvents.map((e) => <Item key={e.id} e={e} />)}
            {upcoming.length > 0 && <><div className="section-title px-2 pt-2 pb-0.5">Coming up</div>{upcoming.map((e) => <Item key={e.id} e={e} showDate />)}</>}
            {!dayEvents.length && !upcoming.length && <div className="py-8 text-center text-xs text-ink-400">Nothing scheduled</div>}
          </div>
        </aside>
      </div>
    </div>
  );
}
