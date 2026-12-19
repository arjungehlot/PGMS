// Notifications are generated from live application data (not stored statically).
import { today, addDaysStr, daysBetween } from '../utils/dates';
import { indexOf } from './selectors';
import { storage } from './storageService';
import { sum } from '../utils/format';

const cache = new WeakMap();
export function generateNotifications(state, propertyId = 'all') {
  const key = state; let m = cache.get(key); if (!m) { m = new Map(); cache.set(key, m); }
  if (m.has(propertyId)) return m.get(propertyId);
  const idx = indexOf(state); const t = today(); const out = [];
  const inScope = (r) => propertyId === 'all' || r.propertyId === propertyId;
  const add = (id, type, priority, title, message, pid, link) => out.push({ id, type, priority, title, message, propertyId: pid, link, date: t });
  const cfg = state.settings.notifications || {};
  const grp = (arr, fn) => { const g = {}; arr.forEach((x) => (g[x.propertyId] ||= []).push(x)); Object.entries(g).forEach(([pid, items]) => fn(pid, items)); };

  if (cfg.rentDue !== false) grp(state.invoices.filter((i) => inScope(i) && i.outstanding > 0 && i.dueDate === t), (pid, it) => add(`due-${pid}`, 'Rent Due Today', 'Normal', `${it.length} rent invoices due today`, `${idx.pname(pid)} • ₹${sum(it, (i) => i.outstanding).toLocaleString('en-IN')} to collect`, pid, '/finance?tab=pending'));
  if (cfg.overdue !== false) grp(state.invoices.filter((i) => inScope(i) && i.outstanding > 0 && i.dueDate < t), (pid, it) => add(`over-${pid}`, 'Overdue Rent', 'Critical', `${it.length} overdue invoices`, `${idx.pname(pid)} • ₹${sum(it, (i) => i.outstanding).toLocaleString('en-IN')} overdue`, pid, '/finance?tab=pending'));
  if (cfg.checkout !== false) grp(state.tenants.filter((x) => inScope(x) && ['Active', 'Notice Period'].includes(x.status) && x.expectedCheckout && x.expectedCheckout >= t && x.expectedCheckout <= addDaysStr(t, 15)), (pid, it) => add(`co-${pid}`, 'Upcoming Check-out', 'Warning', `${it.length} tenants checking out soon`, `${idx.pname(pid)} • ${it.map((x) => x.name).slice(0, 2).join(', ')}${it.length > 2 ? '…' : ''}`, pid, '/tenants?tab=checkouts'));
  if (cfg.bookingExpiry !== false) grp(state.bookings.filter((b) => inScope(b) && ['Reserved', 'Confirmed'].includes(b.status) && b.expectedCheckin < t), (pid, it) => add(`bk-${pid}`, 'Booking Expiry', 'Warning', `${it.length} bookings past check-in date`, `${idx.pname(pid)} • Reserved beds awaiting check-in`, pid, '/tenants?tab=bookings'));
  if (cfg.availableBed !== false) grp(state.beds.filter((b) => inScope(b) && b.status === 'Available'), (pid, it) => it.length >= 8 && add(`av-${pid}`, 'Available Bed', 'Informational', `${it.length} beds available`, `${idx.pname(pid)} • Ready for new bookings`, pid, '/rooms?tab=availability'));
  if (cfg.maintenance !== false) grp(state.maintenanceTickets.filter((x) => inScope(x) && ['Open', 'Assigned'].includes(x.status)), (pid, it) => add(`mt-${pid}`, 'Pending Maintenance', 'Warning', `${it.length} pending maintenance tickets`, idx.pname(pid), pid, '/maintenance?tab=open'));
  state.maintenanceTickets.filter((x) => inScope(x) && x.priority === 'Critical' && !['Resolved', 'Closed'].includes(x.status)).forEach((x) => add(`crit-${x.id}`, 'Critical Maintenance', 'Critical', `Critical: ${x.category}`, `${idx.pname(x.propertyId)} • Room ${idx.rnum(x.roomId)} • ${x.id}`, x.propertyId, '/maintenance?tab=open'));
  if (cfg.attendance !== false) { const marked = new Set(state.employeeAttendance.filter((a) => a.date === t).map((a) => a.employeeId)); const miss = state.employees.filter((e) => e.status === 'Active' && !marked.has(e.id) && (propertyId === 'all' || e.propertyIds.includes(propertyId))); if (miss.length) add('att', 'Employee Attendance', 'Informational', `Attendance not marked for ${miss.length} employees`, 'Mark today\'s attendance', '', '/operations?tab=attendance'); }
  if (cfg.salary !== false) { const p = state.payroll.filter((x) => inScope(x) && x.status === 'Pending'); if (p.length) add('sal', 'Salary Due', 'Normal', `${p.length} salaries pending`, `₹${sum(p, (x) => x.net).toLocaleString('en-IN')} payable`, '', '/operations?tab=salary'); }
  if (cfg.lowStock !== false) grp(state.inventory.filter((i) => inScope(i) && i.quantity < i.minQuantity), (pid, it) => add(`ls-${pid}`, 'Low Inventory', 'Warning', `${it.length} items low on stock`, `${idx.pname(pid)} • ${it.slice(0, 2).map((i) => i.name).join(', ')}`, pid, '/operations?tab=lowstock'));
  if (cfg.documents !== false) state.propertyDocuments.filter((d) => inScope(d) && d.expiryDate <= addDaysStr(t, 30)).forEach((d) => add(`doc-${d.id}`, 'Property Document Expiry', d.expiryDate < t ? 'Critical' : 'Warning', `${d.name} ${d.expiryDate < t ? 'expired' : 'expiring'}`, `${idx.pname(d.propertyId)} • ${d.expiryDate}`, d.propertyId, '/properties?tab=documents'));
  state.preventiveMaintenance.filter((p) => inScope(p) && p.nextDue <= addDaysStr(t, 7)).forEach((p) => add(`pm-${p.id}`, 'Vehicle / Equipment Maintenance', p.nextDue < t ? 'Warning' : 'Normal', `${p.task} ${p.nextDue < t ? 'overdue' : 'due soon'}`, `${idx.pname(p.propertyId)} • due ${p.nextDue}`, p.propertyId, '/maintenance?tab=preventive'));
  if (cfg.deposit !== false) grp(state.securityDeposits.filter((d) => inScope(d) && d.status === 'Refund Pending'), (pid, it) => add(`dep-${pid}`, 'Security Deposit Refund Pending', 'Warning', `${it.length} deposit refunds pending`, idx.pname(pid), pid, '/finance?tab=deposits'));
  state.notifications.filter((n) => !n.auto).forEach((n) => add(n.id, n.type, n.priority, n.title, n.message, n.propertyId, ''));
  const order = { Critical: 0, Warning: 1, Normal: 2, Informational: 3 };
  out.sort((a, b) => order[a.priority] - order[b.priority]);
  m.set(propertyId, out); return out;
}
export const readIds = () => storage.load('notifRead', []);
export const markRead = (ids) => storage.save('notifRead', [...new Set([...readIds(), ...ids])]);
export { daysBetween };
