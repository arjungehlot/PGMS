import { transact } from './dataService';
import { assert } from './validationService';
import { today } from '../utils/dates';

const log = (tx, t, action, by = 'Admin') => tx.insert('maintenanceHistory', { ticketId: t.id, propertyId: t.propertyId, date: today(), action, by });

export function saveTicket(values, id) {
  return transact((tx) => {
    const cost = Number(values.cost) || 0;
    if (!id) {
      const tn = values.tenantId ? tx.get('tenants', values.tenantId) : null;
      const t = tx.insert('maintenanceTickets', { ...values, cost, roomId: values.roomId || tn?.roomId || '', bedId: values.bedId || tn?.bedId || '', status: values.assignedWorker ? 'Assigned' : values.status || 'Open' });
      log(tx, t, 'Complaint registered'); return t;
    }
    const before = tx.get('maintenanceTickets', id);
    const t = tx.update('maintenanceTickets', id, { ...values, cost });
    if (before.status !== t.status) log(tx, t, `Status changed ${before.status} → ${t.status}`);
    if (before.assignedWorker !== t.assignedWorker && t.assignedWorker) log(tx, t, `Assigned to ${tx.get('employees', t.assignedWorker)?.name}`);
    syncExpense(tx, t); return t;
  });
}
function syncExpense(tx, t) {
  if (['Resolved', 'Closed'].includes(t.status) && t.cost > 0) {
    const ex = tx.list('expenses').find((e) => e.ticketId === t.id);
    if (ex) tx.update('expenses', ex.id, { amount: t.cost });
    else tx.insert('expenses', { date: today(), propertyId: t.propertyId, category: 'Repairs', description: `Maintenance ${t.id} – ${t.category}`, vendor: tx.get('employees', t.assignedWorker)?.name || 'In-house', amount: t.cost, mode: 'Cash', reference: t.id, paidBy: 'Admin', attachment: '', remarks: 'Auto-recorded from ticket', approval: 'Approved', recurring: 'No', ticketId: t.id });
  }
}
export function assignTicket({ ticketId, employeeId, expected, priority }) {
  return transact((tx) => {
    const t = tx.get('maintenanceTickets', ticketId); assert(t, 'Ticket not found'); assert(employeeId, 'Select a worker');
    const u = tx.update('maintenanceTickets', ticketId, { assignedWorker: employeeId, expectedResolution: expected || t.expectedResolution, priority: priority || t.priority, status: t.status === 'Open' ? 'Assigned' : t.status });
    log(tx, u, `Assigned to ${tx.get('employees', employeeId)?.name}`);
  });
}
export function setTicketStatus(ticketId, status, cost) {
  return transact((tx) => {
    const t = tx.get('maintenanceTickets', ticketId); assert(t, 'Ticket not found');
    if (['Resolved', 'Closed'].includes(status)) assert(t.assignedWorker || status === 'Closed', 'Assign a worker before resolving');
    const patch = { status }; if (['Resolved', 'Closed'].includes(status) && !t.actualResolution) patch.actualResolution = today(); if (cost != null && cost !== '') patch.cost = Number(cost);
    const u = tx.update('maintenanceTickets', ticketId, patch); log(tx, u, `Status changed ${t.status} → ${status}`); syncExpense(tx, u); return u;
  });
}
export function completePreventive(id) {
  return transact((tx) => {
    const p = tx.get('preventiveMaintenance', id); const d = new Date(); const n = new Date(); n.setDate(n.getDate() + p.frequencyDays);
    const f = (x) => x.toISOString().slice(0, 10);
    tx.update('preventiveMaintenance', id, { lastDone: f(d), nextDue: f(n), status: 'Scheduled' });
    tx.insert('maintenanceHistory', { ticketId: id, propertyId: p.propertyId, date: f(d), action: `Preventive: ${p.task} completed`, by: 'Admin' });
    if (p.cost) tx.insert('expenses', { date: f(d), propertyId: p.propertyId, category: 'Maintenance', description: `Preventive – ${p.task}`, vendor: 'Service vendor', amount: p.cost, mode: 'Cash', reference: id, paidBy: 'Admin', attachment: '', remarks: 'Auto-recorded', approval: 'Approved', recurring: 'No' });
  });
}
