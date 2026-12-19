// Memoised derived views over the store: property scoping + lookup indexes.
import { today } from '../utils/dates';

const scopeCache = new WeakMap();
export function scoped(state, propertyId) {
  if (!propertyId || propertyId === 'all') return state;
  const ids = String(propertyId).split(',');
  let m = scopeCache.get(state);
  if (!m) { m = new Map(); scopeCache.set(state, m); }
  if (m.has(propertyId)) return m.get(propertyId);
  const out = {};
  for (const [k, v] of Object.entries(state)) {
    if (!Array.isArray(v)) { out[k] = v; continue; }
    if (k === 'properties') out[k] = v.filter((p) => ids.includes(p.id));
    else if (k === 'employees') out[k] = v.filter((e) => (e.propertyIds || []).some((x) => ids.includes(x)));
    else if (v.length && 'propertyId' in v[0]) out[k] = v.filter((r) => ids.includes(r.propertyId) || ids.includes(r.toPropertyId));
    else out[k] = v;
  }
  m.set(propertyId, out);
  return out;
}

const idxCache = new WeakMap();
export function indexOf(state) {
  if (idxCache.has(state)) return idxCache.get(state);
  const by = (arr) => Object.fromEntries((arr || []).map((r) => [r.id, r]));
  const bedsByRoom = {};
  state.beds.forEach((b) => (bedsByRoom[b.roomId] ||= []).push(b));
  const idx = {
    property: by(state.properties), building: by(state.buildings), floor: by(state.floors), room: by(state.rooms), bed: by(state.beds), tenant: by(state.tenants),
    employee: by(state.employees), invoice: by(state.invoices), deposit: by(state.securityDeposits), role: by(state.roles), ticket: by(state.maintenanceTickets), item: by(state.inventory),
    bedsByRoom,
    pname: (id) => by(state.properties)[id]?.name || '—',
  };
  idx.pname = (id) => idx.property[id]?.name || '—';
  idx.tname = (id) => idx.tenant[id]?.name || '—';
  idx.ename = (id) => idx.employee[id]?.name || '—';
  idx.rnum = (id) => idx.room[id]?.number || '—';
  idx.bnum = (id) => idx.bed[id]?.number || '—';
  idxCache.set(state, idx);
  return idx;
}

export function roomStats(room, idx) {
  const beds = idx.bedsByRoom[room.id] || [];
  const c = (s) => beds.filter((b) => b.status === s).length;
  const total = beds.length, occupied = c('Occupied'), reserved = c('Reserved'), maintenance = c('Under Maintenance'), blocked = c('Blocked'), available = c('Available');
  let status = 'Available';
  if (total && maintenance === total) status = 'Under Maintenance';
  else if (total && occupied === total) status = 'Fully Occupied';
  else if (occupied > 0) status = 'Partially Occupied';
  else if (reserved > 0 && available === 0) status = 'Reserved';
  else if (blocked === total) status = 'Blocked';
  return { total, occupied, reserved, maintenance, blocked, available, status, beds };
}

export const invStatus = (inv, t = today()) => {
  if (inv.outstanding <= 0) return 'Paid';
  if (inv.dueDate && inv.dueDate < t) return 'Overdue';
  if (inv.paid > 0) return 'Partial';
  return 'Pending';
};
export const tenantOutstanding = (state, tenantId) => state.invoices.reduce((s, i) => (i.tenantId === tenantId ? s + (i.outstanding || 0) : s), 0);
export const tenantAdvance = (state, tenantId) => state.receipts.reduce((s, r) => (r.tenantId === tenantId && r.type === 'Advance' ? s + (r.amount - (r.applied || 0)) : s), 0);
