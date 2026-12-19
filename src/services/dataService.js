// Central data store: JSON seed -> localStorage runtime persistence. Single source of truth.
import { useSyncExternalStore } from 'react';
import { storage } from './storageService';

const seedModules = import.meta.glob('../data/*.json', { eager: true, import: 'default' });
const SEED = {};
Object.entries(seedModules).forEach(([p, v]) => { SEED[p.split('/').pop().replace('.json', '')] = v; });
// Collections that may start empty
['leaves', 'notificationState'].forEach((k) => { if (!(k in SEED)) SEED[k] = k === 'notificationState' ? { read: [] } : []; });
if (!SEED.leaves.length) SEED.leaves = [
  { id: 'LV0001', employeeId: 'EMP003', propertyId: 'PRP001', from: '2026-12-22', to: '2026-12-24', type: 'Casual', reason: 'Family function', status: 'Approved' },
  { id: 'LV0002', employeeId: 'EMP007', propertyId: 'PRP002', from: '2026-12-26', to: '2026-12-26', type: 'Sick', reason: 'Fever', status: 'Pending' },
];

const VERSION = '6';
export const OBJECT_COLLECTIONS = ['organization', 'settings', 'notificationState'];
export const ID_RULES = {
  properties: ['PRP', 3], buildings: ['BLD', 3], floors: ['FLR', 4], rooms: ['RM01', 4], beds: ['BED', 5], roomTypes: ['RT', 1], tenants: ['TEN', 4], tenantDocuments: ['TDC', 4],
  bookings: ['BKG', 4], allocations: ['ALC', 4], transfers: ['TRF', 4], checkouts: ['CHK', 4], rentStructures: ['RS', 3], invoices: ['INV', 5], receipts: ['RCP', 5],
  securityDeposits: ['DEP', 4], depositTransactions: ['DTX', 5], expenses: ['EXP', 5], income: ['INC', 4], employees: ['EMP', 3], employeeAssignments: ['EAS', 4],
  employeeAttendance: ['ATT', 5], payroll: ['PAY', 5], tasks: ['TSK', 4], maintenanceTickets: ['TKT', 4], maintenanceHistory: ['MHS', 4], preventiveMaintenance: ['PRV', 4],
  visitors: ['VIS', 4], securityIncidents: ['INCD', 3], inventory: ['ITM', 4], stockMovements: ['STK', 5], assets: ['AST', 4], propertyDocuments: ['PDC', 4],
  notifications: ['NTF', 3], users: ['USR', 3], roles: ['ROLE', 2], auditLogs: ['AUD', 4], leaves: ['LV', 4],
};

const clone = (x) => JSON.parse(JSON.stringify(x));
const isValidShape = (name, v) => (OBJECT_COLLECTIONS.includes(name) ? v && typeof v === 'object' && !Array.isArray(v) : Array.isArray(v));

function loadInitial() {
  const ver = storage.load('version');
  if (ver !== VERSION) { storage.clearAll(); storage.save('version', VERSION); }
  const s = {};
  Object.keys(SEED).forEach((k) => {
    const stored = storage.load(k);
    s[k] = stored != null && isValidShape(k, stored) ? stored : clone(SEED[k]);
    if (stored == null || !isValidShape(k, stored)) storage.save(k, s[k]);
  });
  return s;
}

let state = loadInitial();
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
export const getState = () => state;
export const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
export const useStore = () => useSyncExternalStore(subscribe, getState);

function commit(changes) {
  state = { ...state, ...changes };
  Object.keys(changes).forEach((k) => storage.save(k, changes[k]));
  emit();
}

export function nextId(collection, existing) {
  const [prefix, len] = ID_RULES[collection] || ['ID', 4];
  const arr = existing || state[collection] || [];
  let max = 0;
  const re = new RegExp(`^${prefix}(\\d+)$`);
  arr.forEach((r) => { const m = re.exec(r.id || ''); if (m) max = Math.max(max, parseInt(m[1], 10)); });
  return `${prefix}${String(max + 1).padStart(len, '0')}`;
}

// Transaction: mutate working copies, commit atomically; throws discard everything.
export function transact(fn) {
  const work = {};
  const draft = (c) => (work[c] ||= [...(state[c] || [])]);
  const tx = {
    state: () => state,
    list: (c) => draft(c),
    get: (c, id) => draft(c).find((r) => r.id === id),
    insert(c, rec) { const arr = draft(c); const id = rec.id || nextId(c, arr); const r = { ...rec, id, createdAt: rec.createdAt || new Date().toISOString() }; arr.push(r); return r; },
    update(c, id, patch) { const arr = draft(c); const i = arr.findIndex((r) => r.id === id); if (i < 0) throw new Error(`${c} ${id} not found`); arr[i] = { ...arr[i], ...(typeof patch === 'function' ? patch(arr[i]) : patch) }; return arr[i]; },
    remove(c, id) { const arr = draft(c); const i = arr.findIndex((r) => r.id === id); if (i >= 0) arr.splice(i, 1); },
    nextId: (c) => nextId(c, draft(c)),
    setObject(c, val) { work[c] = val; },
    audit(action, entity = '-', entityId = '-', propertyId = '') { const arr = draft('auditLogs'); arr.push({ id: nextId('auditLogs', arr), at: new Date().toISOString(), user: storage.load('currentUserName', 'Rajesh Malhotra'), action, entity, entityId, propertyId }); },
  };
  const result = fn(tx);
  commit(work);
  return result;
}

export const db = {
  insert: (c, rec, audit) => transact((tx) => { const r = tx.insert(c, rec); tx.audit(audit || `${c} created`, c, r.id, r.propertyId || ''); return r; }),
  update: (c, id, patch, audit) => transact((tx) => { const r = tx.update(c, id, patch); tx.audit(audit || `${c} updated`, c, id, r.propertyId || ''); return r; }),
  remove: (c, id) => transact((tx) => { const r = tx.get(c, id); tx.remove(c, id); tx.audit(`${c} deleted`, c, id, r?.propertyId || ''); }),
  removeMany: (c, ids) => transact((tx) => { ids.forEach((id) => tx.remove(c, id)); tx.audit(`${c} bulk deleted (${ids.length})`, c, '-'); }),
  updateMany: (c, ids, patch) => transact((tx) => { ids.forEach((id) => tx.update(c, id, patch)); tx.audit(`${c} bulk updated (${ids.length})`, c, '-'); }),
  setObject: (c, val) => commit({ [c]: val }),
};

export function resetToSeed() { storage.clearAll(); storage.save('version', VERSION); const s = {}; Object.keys(SEED).forEach((k) => { s[k] = clone(SEED[k]); storage.save(k, s[k]); }); state = s; emit(); }
export function exportAll() { return JSON.stringify({ app: 'stayhub-pg-erp', version: VERSION, exportedAt: new Date().toISOString(), data: state }, null, 2); }
export function importAll(text) {
  let parsed; try { parsed = JSON.parse(text); } catch { throw new Error('File is not valid JSON'); }
  const data = parsed?.data || parsed;
  if (!data || typeof data !== 'object') throw new Error('Invalid backup structure');
  const next = { ...state };
  let count = 0;
  Object.keys(SEED).forEach((k) => { if (k in data && isValidShape(k, data[k])) { next[k] = data[k]; count++; } });
  if (!count) throw new Error('No recognised collections found in file');
  state = next; Object.keys(next).forEach((k) => storage.save(k, next[k])); emit(); return count;
}
export const collectionNames = () => Object.keys(SEED);
export const seedCounts = () => Object.fromEntries(Object.keys(state).map((k) => [k, Array.isArray(state[k]) ? state[k].length : 1]));
