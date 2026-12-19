import { indexOf, roomStats, scoped, invStatus } from './selectors';
import { inRange } from '../utils/dates';
import { sum } from '../utils/format';

export function propertyMetrics(state, pid, range) {
  const s = scoped(state, pid);
  const idx = indexOf(state);
  const rooms = s.rooms, beds = s.beds;
  const c = (st) => beds.filter((b) => b.status === st).length;
  const occupied = c('Occupied'), total = beds.length;
  const revenue = sum(s.receipts.filter((r) => inRange(r.date, range)), (r) => r.amount) + sum(s.income.filter((r) => inRange(r.date, range)), (r) => r.amount);
  const rent = sum(s.receipts.filter((r) => inRange(r.date, range)), (r) => r.amount);
  const expenses = sum(s.expenses.filter((e) => inRange(e.date, range)), (e) => e.amount) + sum(s.payroll.filter((p) => p.status === 'Paid' && inRange(p.paymentDate, range)), (p) => 0);
  const pending = sum(s.invoices, (i) => i.outstanding);
  return {
    properties: s.properties.length, rooms: rooms.length, beds: total, occupied, available: c('Available'), reserved: c('Reserved'), maintenanceBeds: c('Under Maintenance'), blocked: c('Blocked'),
    occupancy: total ? (occupied / total) * 100 : 0, activeTenants: s.tenants.filter((t) => ['Active', 'Notice Period'].includes(t.status)).length,
    revenue, rentCollected: rent, expenses, profit: revenue - expenses, pending,
    openTickets: s.maintenanceTickets.filter((t) => !['Resolved', 'Closed'].includes(t.status)).length,
    overdue: sum(s.invoices.filter((i) => invStatus(i) === 'Overdue'), (i) => i.outstanding),
  };
}

export function propertyTotals(state, pid) {
  const rooms = state.rooms.filter((r) => r.propertyId === pid);
  const beds = state.beds.filter((b) => b.propertyId === pid);
  return { rooms: rooms.length, beds: beds.length, floors: state.floors.filter((f) => f.propertyId === pid).length, buildings: state.buildings.filter((b) => b.propertyId === pid).length };
}
export function occupancyByFloor(state, pid) {
  const idx = indexOf(state);
  const rows = {};
  state.rooms.filter((r) => pid === 'all' || r.propertyId === pid).forEach((r) => {
    const st = roomStats(r, idx); const fl = idx.floor[r.floorId]; const key = `${idx.pname(r.propertyId)} • ${fl?.name || ''}`;
    rows[key] ||= { name: key, total: 0, occupied: 0 }; rows[key].total += st.total; rows[key].occupied += st.occupied;
  });
  return Object.values(rows);
}
export function setPropertyStatus(db, id, status) { return db.update('properties', id, { status }, `Property ${status === 'Active' ? 'activated' : 'deactivated'}`); }
