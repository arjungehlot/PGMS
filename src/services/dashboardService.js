import { scoped, indexOf, invStatus } from './selectors';
import { inRange, today, addDaysStr, daysBetween, monthsBetween } from '../utils/dates';
import { sum, groupBy, fmtMonth } from '../utils/format';
import { occupancyByFloor } from './propertyService';
import { format, subMonths } from 'date-fns';

function prevRange(r) {
  if (!r?.from || !r?.to) return null;
  const n = daysBetween(r.from, r.to) + 1;
  return { from: addDaysStr(r.from, -n), to: addDaysStr(r.from, -1) };
}
const change = (cur, prev) => (prev ? ((cur - prev) / prev) * 100 : null);

export function chartMonths(range) {
  const end = range?.to ? new Date(range.to) : new Date();
  const span = range?.from ? monthsBetween(range, 12).length : 6;
  const n = Math.min(12, Math.max(6, span));
  const out = []; for (let i = n - 1; i >= 0; i--) out.push(format(subMonths(new Date(end.getFullYear(), end.getMonth(), 1), i), 'yyyy-MM'));
  return out;
}

export function buildDashboard(state, propertyId, range) {
  const s = scoped(state, propertyId); const single = propertyId !== 'all' && !String(propertyId).includes(','); const idx = indexOf(state); const t = today(); const pr = prevRange(range);
  const beds = s.beds; const c = (st) => beds.filter((b) => b.status === st).length;
  const occupied = c('Occupied'), available = c('Available');
  const rentIn = (r) => sum(s.receipts.filter((x) => inRange(x.date, r)), (x) => x.amount);
  const expIn = (r) => sum(s.expenses.filter((x) => inRange(x.date, r)), (x) => x.amount);
  const collection = rentIn(range), expenses = expIn(range);
  const pending = sum(s.invoices, (i) => i.outstanding);
  const tickets = s.maintenanceTickets.filter((x) => !['Resolved', 'Closed'].includes(x.status));
  const kpis = {
    properties: s.properties.length, rooms: s.rooms.length, beds: beds.length, occupied, available, occupancy: beds.length ? (occupied / beds.length) * 100 : 0,
    tenants: s.tenants.filter((x) => ['Active', 'Notice Period'].includes(x.status)).length, collection, collectionChange: pr ? change(collection, rentIn(pr)) : null,
    pending, expenses, expensesChange: pr ? change(expenses, expIn(pr)) : null, tickets: tickets.length, bookable: available,
  };

  const firstData = [s.invoices.map((i) => i.month), s.receipts.map((r) => r.date.slice(0, 7)), s.expenses.map((e) => e.date.slice(0, 7))].flat().filter(Boolean).sort()[0] || '';
  const months = chartMonths(range).filter((m) => m >= firstData);
  const mlabel = (m) => format(new Date(`${m}-01`), 'MMM');
  const mRev = months.map((m) => ({ month: mlabel(m), key: m, revenue: sum(s.receipts.filter((r) => r.date.startsWith(m)), (r) => r.amount) + sum(s.income.filter((r) => r.date.startsWith(m)), (r) => r.amount), expenses: sum(s.expenses.filter((e) => e.date.startsWith(m)), (e) => e.amount) }));
  mRev.forEach((r) => { r.profit = r.revenue - r.expenses; });
  const billing = months.map((m) => { const inv = s.invoices.filter((i) => i.month === m); return { month: mlabel(m), collected: sum(inv, (i) => i.paid), pending: sum(inv, (i) => i.outstanding) }; });
  const moves = months.map((m) => ({ month: mlabel(m), 'Move-ins': s.tenants.filter((x) => x.joiningDate?.startsWith(m) && x.status !== 'Registered').length, 'Move-outs': s.tenants.filter((x) => x.checkoutDate?.startsWith(m)).length }));
  const propOcc = !single
    ? s.properties.map((p) => { const b = s.beds.filter((x) => x.propertyId === p.id); return { name: p.name.replace('Mishra PG ', ''), full: p.name, occupancy: b.length ? +((b.filter((x) => x.status === 'Occupied').length / b.length) * 100).toFixed(1) : 0 }; })
    : occupancyByFloor(state, propertyId).map((r) => ({ name: r.name.split('•')[1]?.trim() || r.name, full: r.name, occupancy: r.total ? +((r.occupied / r.total) * 100).toFixed(1) : 0 }));
  const propRev = s.properties.map((p) => ({ name: p.name.replace('Mishra PG ', ''), full: p.name, revenue: sum(s.receipts.filter((r) => r.propertyId === p.id && inRange(r.date, range)), (r) => r.amount) }));
  const occDist = [['Occupied', occupied], ['Available', available], ['Reserved', c('Reserved')], ['Maintenance', c('Under Maintenance')], ['Blocked', c('Blocked')]].map(([name, value]) => ({ name, value })).filter((x) => x.value);
  const mCat = Object.entries(groupBy(s.maintenanceTickets.filter((x) => inRange(x.reportedDate, range) || !range?.from), (x) => x.category)).map(([name, l]) => ({ name, value: l.length })).sort((a, b) => b.value - a.value);
  const modes = Object.entries(groupBy(s.receipts.filter((r) => inRange(r.date, range)), (r) => r.mode)).map(([name, l]) => ({ name, value: sum(l, (r) => r.amount) }));

  const nm = (id) => idx.tname(id);
  const widgets = {
    checkins: s.tenants.filter((x) => x.status !== 'Registered' && x.status !== 'Vacated').sort((a, b) => b.joiningDate.localeCompare(a.joiningDate)).slice(0, 6),
    checkouts: s.tenants.filter((x) => ['Active', 'Notice Period'].includes(x.status) && x.expectedCheckout && x.expectedCheckout >= t).sort((a, b) => a.expectedCheckout.localeCompare(b.expectedCheckout)).slice(0, 6),
    dueToday: s.invoices.filter((i) => i.outstanding > 0 && i.dueDate === t).slice(0, 6),
    overdue: s.invoices.filter((i) => invStatus(i) === 'Overdue').sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 6),
    overdueCount: s.invoices.filter((i) => invStatus(i) === 'Overdue').length, dueTodayCount: s.invoices.filter((i) => i.outstanding > 0 && i.dueDate === t).length,
    pendingMaint: tickets.sort((a, b) => ['Critical', 'High', 'Medium', 'Low'].indexOf(a.priority) - ['Critical', 'High', 'Medium', 'Low'].indexOf(b.priority)).slice(0, 6),
    payments: [...s.receipts].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 6),
    expenses: [...s.expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6),
    rooms: s.rooms.map((r) => ({ r, free: (idx.bedsByRoom[r.id] || []).filter((b) => b.status === 'Available').length })).filter((x) => x.free > 0).sort((a, b) => b.free - a.free).slice(0, 6),
    upcomingBookings: s.bookings.filter((b) => ['Reserved', 'Confirmed'].includes(b.status)).sort((a, b) => a.expectedCheckin.localeCompare(b.expectedCheckin)).slice(0, 6),
    activities: [...state.auditLogs].filter((a) => propertyId === 'all' || !a.propertyId || String(propertyId).split(',').includes(a.propertyId)).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8),
    performance: s.properties.map((p) => { const b = s.beds.filter((x) => x.propertyId === p.id); return { p, occ: b.length ? (b.filter((x) => x.status === 'Occupied').length / b.length) * 100 : 0, rev: sum(s.receipts.filter((r) => r.propertyId === p.id && inRange(r.date, range)), (r) => r.amount), exp: sum(s.expenses.filter((e) => e.propertyId === p.id && inRange(e.date, range)), (e) => e.amount), pend: sum(s.invoices.filter((i) => i.propertyId === p.id), (i) => i.outstanding) }; }).sort((a, b) => b.rev - a.rev),
  };
  return { kpis, charts: { mRev, billing, moves, propOcc, propRev, occDist, mCat, modes }, widgets, nm };
}
