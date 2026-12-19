import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, DoorOpen, BedDouble, BedSingle, BadgeCheck, Percent, Users, Wallet, AlertCircle, Receipt, Wrench, CalendarPlus, UserCheck, IndianRupee } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useDrawers } from '../context/DrawerContext';
import { buildDashboard } from '../services/dashboardService';
import StatCard from '../components/common/StatCard';
import PageHeader from '../components/common/PageHeader';
import StatusBadge from '../components/common/StatusBadge';
import EmptyState from '../components/common/EmptyState';
import EventCalendar from '../components/dashboard/EventCalendar';
import { ChartCard, MoneyBars, ComboChart, HRanked, PctBars, ValueBars, Donut, MoveLines, C } from '../components/dashboard/charts';
import { RANGE_PRESETS } from '../utils/dates';
import { money, fmtDate, num, pct, cx } from '../utils/format';

function Widget({ title, count, children, onMore, className }) {
  return (
    <div className={cx('card flex flex-col', className)}>
      <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between"><div className="font-semibold text-[13px] text-ink-800">{title}{count != null && <span className="ml-1.5 px-1.5 rounded-full bg-slate-100 text-[10.5px] text-ink-500">{count}</span>}</div>{onMore && <button className="text-[11.5px] text-primary-700 hover:underline" onClick={onMore}>View all</button>}</div>
      <div className="divide-y divide-slate-100 flex-1">{children}</div>
    </div>
  );
}
const Row = ({ left, sub, right, rsub, onClick }) => (
  <button onClick={onClick} className="w-full text-left px-3.5 py-2 hover:bg-slate-50 flex items-center justify-between gap-2 min-w-0">
    <div className="min-w-0"><div className="text-[12.5px] font-medium text-ink-800 truncate">{left}</div><div className="text-[11px] text-ink-500 truncate">{sub}</div></div>
    <div className="text-right shrink-0"><div className="text-[12.5px] font-semibold text-ink-800">{right}</div>{rsub && <div className="text-[11px] text-ink-500">{rsub}</div>}</div>
  </button>
);
const none = <div className="px-3.5 py-5 text-xs text-ink-400 text-center">Nothing to show</div>;

export default function Dashboard() {
  const { state, scopeKey, range, preset, setPreset, idx, s } = useApp(); const nav = useNavigate(); const dr = useDrawers();
  const d = useMemo(() => buildDashboard(state, scopeKey, range), [state, scopeKey, range]);
  const { kpis: k, charts: ch, widgets: w } = d;
  const label = RANGE_PRESETS.find((r) => r.id === preset)?.label || '';
  const cards = [
    ['Total PG Properties', num(k.properties), 'Managed locations', Building2, 'teal', '/properties'],
    ['Total Rooms', num(k.rooms), 'Across all buildings', DoorOpen, 'blue', '/rooms?tab=register'],
    ['Total Beds', num(k.beds), 'Individually tracked', BedDouble, 'lavender', '/rooms?tab=beds'],
    ['Occupied Beds', num(k.occupied), 'Currently allocated', BedSingle, 'orange', '/rooms?tab=beds&status=Occupied'],
    ['Available Beds', num(k.available), 'Ready to allocate', BadgeCheck, 'mint', '/rooms?tab=beds&status=Available'],
    ['Occupancy', pct(k.occupancy, 1), 'Occupied ÷ total beds', Percent, 'teal', '/rooms?tab=occupancy'],
    ['Active Tenants', num(k.tenants), 'Staying now', Users, 'blue', '/tenants?tab=active'],
    ['Rent Collection', money(k.collection, true), `Received • ${label}`, Wallet, 'mint', '/finance?tab=history', k.collectionChange],
    ['Pending Rent', money(k.pending, true), 'Outstanding invoices', AlertCircle, 'rose', '/finance?tab=pending'],
    ['Expenses', money(k.expenses, true), `Spent • ${label}`, Receipt, 'orange', '/finance?tab=expenses', k.expensesChange, true],
    ['Maintenance Requests', num(k.tickets), 'Open & in progress', Wrench, 'lavender', '/maintenance?tab=open'],
    ['Beds for New Bookings', num(k.bookable), 'Available right now', CalendarPlus, 'navy', '/rooms?tab=availability'],
  ];
  const pr = (id) => idx.pname(id);
  return (
    <div className="space-y-2.5">
      <PageHeader title="Dashboard" subtitle={`Consolidated overview • ${scopeKey === 'all' ? 'all properties' : s.properties.length === 1 ? s.properties[0].name : `${s.properties.length} properties`}`}
        actions={<div className="flex flex-wrap gap-1 bg-white border border-slate-200 rounded-lg p-0.5">{RANGE_PRESETS.filter((r) => r.id !== 'all').map((r) => <button key={r.id} onClick={() => setPreset(r.id)} className={cx('px-2 h-6 rounded-md text-[11.5px] font-medium', preset === r.id ? 'bg-primary-600 text-white' : 'text-ink-600 hover:bg-slate-100')}>{r.label}</button>)}</div>} />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2.5">
        {cards.map(([l, v, h, I, t, to, ch2, inv], i) => <StatCard key={l} index={i} label={l} value={v} hint={h} icon={I} tone={t} change={ch2} invertChange={inv} onClick={() => nav(to)} />)}
      </div>

      <EventCalendar />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
        <ChartCard className="lg:col-span-8" height={210} title="Revenue vs Expenses" subtitle="Monthly • profit line shows surplus"><ComboChart data={ch.mRev} /></ChartCard>
        <ChartCard className="lg:col-span-4" height={210} title="Occupancy Distribution" subtitle="Beds by status"><Donut data={ch.occDist} colors={[C[6], C[2], C[0], C[3], C[7]]} /></ChartCard>
        <ChartCard className="lg:col-span-4" title={scopeKey !== 'all' && !scopeKey.includes(',') ? 'Floor-wise Occupancy' : 'Property-wise Occupancy'} subtitle="Occupied beds %"><PctBars data={ch.propOcc} /></ChartCard>
        <ChartCard className="lg:col-span-4" title="Property-wise Revenue" subtitle={label}><ValueBars data={ch.propRev} dataKey="revenue" name="Revenue" color={C[0]} /></ChartCard>
        <ChartCard className="lg:col-span-4" title="Rent Collection vs Pending" subtitle="By billing month"><MoneyBars data={ch.billing} keys={[['collected', 'Collected'], ['pending', 'Pending']]} colors={[C[0], C[1]]} stacked /></ChartCard>
        <ChartCard className="lg:col-span-4" title="Move-in / Move-out Trends" subtitle="Tenants by month"><MoveLines data={ch.moves} /></ChartCard>
        <ChartCard className="lg:col-span-4" title="Maintenance Categories" subtitle="Tickets by issue type"><HRanked data={ch.mCat.slice(0, 8).map((d) => ({ name: d.name, full: d.name, value: d.value }))} dataKey="value" name="Tickets" color={C[6]} fmt={(v) => v} /></ChartCard>
        <ChartCard title="Payment Mode Distribution" subtitle={`Collected • ${label}`} className="lg:col-span-4"><Donut data={ch.modes} format={(v) => money(v, true)} /></ChartCard>
      </div>

      <Widget title="Property Performance" count={w.performance.length}>
        <div className="overflow-x-auto"><table className="w-full"><thead><tr className="bg-slate-50"><th className="th">Property</th><th className="th">City</th><th className="th text-right">Occupancy</th><th className="th text-right">Revenue</th><th className="th text-right">Expenses</th><th className="th text-right">Surplus</th><th className="th text-right">Pending</th></tr></thead><tbody>
          {w.performance.map(({ p, occ, rev, exp, pend }) => <tr key={p.id} onClick={() => dr.view('property', p.id)} className="cursor-pointer hover:bg-primary-50/40 border-t border-slate-100"><td className="td font-medium text-ink-900">{p.name}</td><td className="td">{p.city}</td><td className="td text-right"><div className="inline-flex items-center gap-2"><div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full bg-primary-500" style={{ width: `${occ}%` }} /></div>{pct(occ, 0)}</div></td><td className="td text-right">{money(rev)}</td><td className="td text-right">{money(exp)}</td><td className={cx('td text-right font-medium', rev - exp < 0 ? 'text-rose-600' : 'text-emerald-600')}>{money(rev - exp)}</td><td className="td text-right">{money(pend)}</td></tr>)}
        </tbody></table></div>
      </Widget>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
        <Widget title="Recent Tenant Check-ins" onMore={() => nav('/tenants?tab=active')}>{w.checkins.length ? w.checkins.map((t) => <Row key={t.id} onClick={() => dr.view('tenant', t.id)} left={t.name} sub={`${pr(t.propertyId)} • Room ${idx.rnum(t.roomId)}`} right={fmtDate(t.joiningDate, 'dd MMM')} rsub={money(t.rent)} />) : none}</Widget>
        <Widget title="Upcoming Check-outs" onMore={() => nav('/tenants?tab=checkouts')}>{w.checkouts.length ? w.checkouts.map((t) => <Row key={t.id} onClick={() => dr.view('tenant', t.id)} left={t.name} sub={`${pr(t.propertyId)} • Room ${idx.rnum(t.roomId)}`} right={fmtDate(t.expectedCheckout, 'dd MMM')} rsub={t.status} />) : none}</Widget>
        <Widget title="Rent Due Today" count={w.dueTodayCount} onMore={() => nav('/finance?tab=pending')}>{w.dueToday.length ? w.dueToday.map((i) => <Row key={i.id} onClick={() => dr.view('invoice', i.id)} left={idx.tname(i.tenantId)} sub={`${pr(i.propertyId)} • ${i.number}`} right={money(i.outstanding)} />) : none}</Widget>
        <Widget title="Overdue Rent" count={w.overdueCount} onMore={() => nav('/finance?tab=pending')}>{w.overdue.length ? w.overdue.map((i) => <Row key={i.id} onClick={() => dr.view('invoice', i.id)} left={idx.tname(i.tenantId)} sub={`${pr(i.propertyId)} • due ${fmtDate(i.dueDate, 'dd MMM')}`} right={<span className="text-rose-600">{money(i.outstanding)}</span>} />) : none}</Widget>
        <Widget title="Pending Maintenance" onMore={() => nav('/maintenance?tab=open')}>{w.pendingMaint.length ? w.pendingMaint.map((t) => <Row key={t.id} onClick={() => dr.view('ticket', t.id)} left={t.category} sub={`${pr(t.propertyId)} • Room ${idx.rnum(t.roomId)}`} right={<StatusBadge value={t.priority} />} rsub={t.status} />) : none}</Widget>
        <Widget title="Recent Payments" onMore={() => nav('/finance?tab=history')}>{w.payments.length ? w.payments.map((r) => <Row key={r.id} onClick={() => dr.view('receipt', r.id)} left={idx.tname(r.tenantId)} sub={`${r.number} • ${r.mode}`} right={<span className="text-emerald-600">{money(r.amount)}</span>} rsub={fmtDate(r.date, 'dd MMM')} />) : none}</Widget>
        <Widget title="Recent Expenses" onMore={() => nav('/finance?tab=expenses')}>{w.expenses.length ? w.expenses.map((e) => <Row key={e.id} onClick={() => dr.view('generic', e.id, { entity: 'expenses' })} left={e.description} sub={`${pr(e.propertyId)} • ${e.category}`} right={money(e.amount)} rsub={fmtDate(e.date, 'dd MMM')} />) : none}</Widget>
        <Widget title="Available Rooms" onMore={() => nav('/rooms?tab=availability')}>{w.rooms.length ? w.rooms.map(({ r, free }) => <Row key={r.id} onClick={() => dr.view('room', r.id)} left={`Room ${r.number} • ${r.type}`} sub={pr(r.propertyId)} right={`${free} free`} rsub={money(r.rent)} />) : none}</Widget>
        <Widget className="md:col-span-2 xl:col-span-1" title="Upcoming Booking Check-ins" onMore={() => nav('/tenants?tab=bookings')}>{w.upcomingBookings.length ? w.upcomingBookings.map((b) => <Row key={b.id} onClick={() => dr.view('booking', b.id)} left={b.name} sub={`${pr(b.propertyId)} • ${b.id}`} right={fmtDate(b.expectedCheckin, 'dd MMM')} rsub={b.status} />) : none}</Widget>
        <Widget title="Recent Activities" className="md:col-span-2 xl:col-span-3">{w.activities.length ? <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-x-6 px-3.5 py-2">{w.activities.map((a) => <div key={a.id} className="py-1.5 min-w-0"><div className="text-[12.5px] text-ink-800 truncate">{a.action}</div><div className="text-[11px] text-ink-400">{new Date(a.at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })} • {a.user}</div></div>)}</div> : none}</Widget>
      </div>
    </div>
  );
}
