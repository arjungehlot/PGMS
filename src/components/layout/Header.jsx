import { useMemo, useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen, Menu, Plus, Bell, CalendarDays, ChevronDown, UserPlus, CalendarPlus, UserCheck, IndianRupee, Receipt, MessageSquareWarning, DoorOpen, FileStack, RotateCcw, Check } from 'lucide-react';
import { toast } from 'sonner';
import Breadcrumbs from './Breadcrumbs';
import PropertySelector from './PropertySelector';
import GlobalSearch from './GlobalSearch';
import StatusBadge from '../common/StatusBadge';
import { useApp } from '../../context/AppContext';
import { useDrawers } from '../../context/DrawerContext';
import { RANGE_PRESETS } from '../../utils/dates';
import { generateNotifications, readIds, markRead } from '../../services/notificationService';
import { resetToSeed } from '../../services/dataService';
import { cx, initials, fmtDate } from '../../utils/format';

function Pop({ open, onClose, children, align = 'right', width = 'w-72' }) {
  const ref = useRef(null);
  useEffect(() => { if (!open) return; const h = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); }; setTimeout(() => document.addEventListener('pointerdown', h), 0); return () => document.removeEventListener('pointerdown', h); }, [open, onClose]);
  if (!open) return null;
  return <div ref={ref} className={cx('absolute top-full mt-2 z-50 card p-1.5', width, align === 'right' ? 'right-0' : 'left-0')}>{children}</div>;
}

function DateRange() {
  const { preset, setPreset, custom, setCustom } = useApp();
  return (
    <div className="hidden lg:flex items-center gap-1 shrink-0">
      <CalendarDays className="w-3.5 h-3.5 text-ink-400" />
      <select value={preset} onChange={(e) => setPreset(e.target.value)} className="input w-[118px] !bg-white">{RANGE_PRESETS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}</select>
      {preset === 'custom' && <><input type="date" className="input w-[125px]" value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} /><span className="text-ink-400">–</span><input type="date" className="input w-[125px]" value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} /></>}
    </div>
  );
}

function QuickAction() {
  const [open, setOpen] = useState(false); const dr = useDrawers(); const { can } = useApp();
  const items = [[UserPlus, 'Register Tenant', () => dr.form('tenants')], [CalendarPlus, 'New Enquiry / Booking', () => dr.form('bookings')], [UserCheck, 'Tenant Check-in', () => dr.workflow('checkin')], [IndianRupee, 'Collect Rent', () => dr.workflow('collect')], [FileStack, 'Generate Monthly Invoices', () => dr.workflow('billing')], [Receipt, 'Add Expense', () => dr.form('expenses')], [MessageSquareWarning, 'Record Complaint', () => dr.form('maintenanceTickets')], [DoorOpen, 'Visitor Entry', () => dr.form('visitors')]];
  if (!can('add')) return null;
  return (
    <div className="relative shrink-0">
      <button className="btn-primary" onClick={() => setOpen(!open)}><Plus className="w-3.5 h-3.5" /><span className="hidden sm:inline">Quick Action</span><ChevronDown className="w-3 h-3 hidden sm:block" /></button>
      <Pop open={open} onClose={() => setOpen(false)} width="w-60">{items.map(([I, l, fn]) => <button key={l} onClick={() => { setOpen(false); fn(); }} className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[12.5px] text-ink-700 hover:bg-primary-50 hover:text-primary-700"><I className="w-4 h-4" />{l}</button>)}</Pop>
    </div>
  );
}

function Notifications() {
  const { state, scopeKey } = useApp(); const nav = useNavigate(); const [open, setOpen] = useState(false); const [tick, setTick] = useState(0);
  const all = useMemo(() => generateNotifications(state, scopeKey), [state, scopeKey]);
  const read = useMemo(() => readIds(), [tick, open]);
  const unread = all.filter((n) => !read.includes(n.id));
  const tone = { Critical: 'red', Warning: 'amber', Normal: 'blue', Informational: 'slate' };
  return (
    <div className="relative">
      <button className="icon-btn !w-8 !h-8 relative shrink-0" onClick={() => setOpen(!open)} aria-label="Notifications"><Bell className="w-[17px] h-[17px]" />{unread.length > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9.5px] font-bold flex items-center justify-center ring-2 ring-white">{unread.length > 99 ? '99+' : unread.length}</span>}</button>
      <Pop open={open} onClose={() => setOpen(false)} width="w-[320px] max-w-[92vw]">
        <div className="flex items-center justify-between px-2.5 py-1.5"><div className="font-semibold text-ink-800">Notifications <span className="text-ink-400 font-normal">({unread.length} new)</span></div><button className="text-[11.5px] text-primary-700 hover:underline inline-flex items-center gap-1" onClick={() => { markRead(all.map((n) => n.id)); setTick(tick + 1); }}><Check className="w-3 h-3" />Mark all read</button></div>
        <div className="max-h-[380px] overflow-auto divide-y divide-slate-100">
          {!all.length && <div className="py-8 text-center text-xs text-ink-400">You are all caught up 🎉</div>}
          {all.slice(0, 40).map((n) => (
            <button key={n.id} onClick={() => { markRead([n.id]); setTick(tick + 1); setOpen(false); if (n.link) nav(n.link); }} className={cx('w-full text-left px-2.5 py-1.5 hover:bg-slate-50 flex gap-2', read.includes(n.id) && 'opacity-60')}>
              <span className={cx('w-2 h-2 rounded-full mt-1.5 shrink-0', { Critical: 'bg-rose-500', Warning: 'bg-amber-500', Normal: 'bg-sky-500', Informational: 'bg-slate-400' }[n.priority])} />
              <div className="min-w-0"><div className="text-[12.5px] font-medium text-ink-800 leading-snug">{n.title}</div><div className="text-[11.5px] text-ink-500 truncate">{n.message}</div><div className="mt-1 flex items-center gap-1.5"><StatusBadge value={n.priority} tone={tone[n.priority]} /><span className="text-[10.5px] text-ink-400">{n.type}</span></div></div>
            </button>))}
        </div>
      </Pop>
    </div>
  );
}

function ProfileMenu() {
  const { user, role, users, state, setUserId } = useApp(); const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2 pl-1 pr-1.5 py-0.5 rounded-lg hover:bg-slate-50 shrink-0">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-400 to-indigo-600 text-white text-[11px] font-bold flex items-center justify-center">{initials(user.name)}</div>
        <div className="hidden 2xl:block text-left leading-tight whitespace-nowrap"><div className="text-[12.5px] font-semibold text-ink-800">{user.name}</div><div className="text-[10.5px] text-ink-400">{role.name}</div></div><ChevronDown className="w-3 h-3 text-ink-400 hidden 2xl:block" />
      </button>
      <Pop open={open} onClose={() => setOpen(false)} width="w-72">
        <div className="px-2.5 py-1.5 text-[10.5px] uppercase tracking-wider font-semibold text-ink-400">Switch user (role demo)</div>
        {users.filter((u) => u.status === 'Active').map((u) => <button key={u.id} onClick={() => { setUserId(u.id); setOpen(false); toast.success(`Now viewing as ${u.name}`); }} className={cx('w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-50', u.id === user.id && 'bg-primary-50')}><div className="w-7 h-7 rounded-full bg-slate-200 text-[10px] font-bold flex items-center justify-center">{initials(u.name)}</div><div className="min-w-0 flex-1"><div className="text-[12.5px] font-medium truncate">{u.name}</div><div className="text-[10.5px] text-ink-400">{state.roles.find((r) => r.id === u.roleId)?.name}</div></div>{u.id === user.id && <Check className="w-3.5 h-3.5 text-primary-600" />}</button>)}
        <div className="border-t border-slate-100 mt-1 pt-1"><button onClick={() => { if (window.confirm('Reset all data to the original demo seed? Your changes will be lost.')) { resetToSeed(); setOpen(false); toast.success('Demo data restored'); } }} className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[12.5px] text-rose-600 hover:bg-rose-50"><RotateCcw className="w-3.5 h-3.5" />Reset demo data</button></div>
        <div className="px-2.5 py-1.5 text-[10.5px] text-ink-400 leading-snug">Permissions are UI-level only in this frontend prototype; real isolation needs a backend.</div>
      </Pop>
    </div>
  );
}

export default function Header() {
  const { collapsed, setCollapsed, setMobileNav } = useApp();
  return (
    <header className="sticky top-0 z-40 h-12 bg-white/90 backdrop-blur border-b border-slate-200 flex items-center gap-2 px-3">
      <button className="icon-btn !w-8 !h-8 lg:hidden" aria-label="Open menu" onClick={() => setMobileNav(true)}><Menu className="w-[18px] h-[18px]" /></button>
      <button className="icon-btn !w-8 !h-8 hidden lg:inline-flex" onClick={() => setCollapsed(!collapsed)} aria-label="Toggle sidebar">{collapsed ? <PanelLeftOpen className="w-[18px] h-[18px]" /> : <PanelLeftClose className="w-[18px] h-[18px]" />}</button>
      <div className="hidden md:block min-w-0 flex-1"><Breadcrumbs /></div>
      <div className="flex-1 md:hidden" />
      <PropertySelector /><DateRange /><GlobalSearch /><QuickAction /><Notifications /><ProfileMenu />
    </header>
  );
}
