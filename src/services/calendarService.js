import { addDaysStr, today } from '../utils/dates';
import { money } from '../utils/format';

export const EVENT_TYPES = {
  booking: { label: 'Bookings', short: 'Booking', color: '#257de0' },
  checkout: { label: 'Check-outs', short: 'Check-out', color: '#f47230' },
  rent: { label: 'Rent due', short: 'Rent due', color: '#ec4647' },
  maintenance: { label: 'Maintenance', short: 'Maintenance', color: '#6a4ce2' },
  docs: { label: 'Documents', short: 'Doc expiry', color: '#d99100' },
};

// Builds date-keyed calendar events from the (scoped) state. `important` marks the ones worth acting on.
export function buildEvents(s, idx) {
  const ev = []; const t0 = today(); const soon = addDaysStr(t0, 14); const docSoon = addDaysStr(t0, 45);
  s.bookings.filter((b) => ['Reserved', 'Confirmed'].includes(b.status) && b.expectedCheckin).forEach((b) => ev.push({
    id: `bk-${b.id}`, type: 'booking', date: b.expectedCheckin, title: `${b.name} – check-in`, sub: `${idx.pname(b.propertyId)} • ${b.roomType}${b.advance ? ` • advance ${money(b.advance)}` : ''}`, important: true, badge: b.status, ref: ['booking', b.id] }));
  s.tenants.filter((t) => ['Active', 'Notice Period'].includes(t.status) && t.expectedCheckout).forEach((t) => {
    const notice = t.status === 'Notice Period';
    if (!notice && t.expectedCheckout > addDaysStr(t0, 120)) return;
    ev.push({ id: `co-${t.id}`, type: 'checkout', date: t.expectedCheckout, title: `${t.name} – check-out`, sub: `${idx.pname(t.propertyId)} • Room ${idx.rnum(t.roomId)}`, important: notice, badge: notice ? 'Notice Period' : 'Planned', ref: ['tenant', t.id] });
  });
  const byDay = {};
  s.invoices.filter((i) => i.outstanding > 0 && i.dueDate).forEach((i) => { (byDay[i.dueDate] ||= []).push(i); });
  Object.entries(byDay).forEach(([d, list]) => {
    const total = list.reduce((a, i) => a + i.outstanding, 0);
    ev.push({ id: `rent-${d}`, type: 'rent', date: d, title: `${list.length} invoice${list.length > 1 ? 's' : ''} due`, sub: `${money(total)} pending • ${new Set(list.map((i) => i.propertyId)).size} propert${new Set(list.map((i) => i.propertyId)).size > 1 ? 'ies' : 'y'}`, important: d >= addDaysStr(t0, -3), badge: d < t0 ? 'Overdue' : d === t0 ? 'Today' : 'Upcoming', count: list.length, ref: ['nav', '/finance?tab=pending'] });
  });
  s.preventiveMaintenance.filter((p) => p.nextDue).forEach((p) => ev.push({ id: `pm-${p.id}`, type: 'maintenance', date: p.nextDue, title: p.task, sub: `${idx.pname(p.propertyId)} • preventive`, important: p.nextDue <= soon, badge: p.nextDue < t0 ? 'Overdue' : 'Scheduled', ref: ['generic', p.id, 'preventiveMaintenance'] }));
  s.maintenanceTickets.filter((k) => ['Critical', 'High'].includes(k.priority) && !['Resolved', 'Closed'].includes(k.status) && k.expectedResolution).forEach((k) => ev.push({ id: `tk-${k.id}`, type: 'maintenance', date: k.expectedResolution, title: `${k.category} (${k.priority})`, sub: `${idx.pname(k.propertyId)} • Room ${idx.rnum(k.roomId)} • due`, important: true, badge: k.status, ref: ['ticket', k.id] }));
  s.propertyDocuments.filter((d) => d.expiryDate).forEach((d) => ev.push({ id: `doc-${d.id}`, type: 'docs', date: d.expiryDate, title: `${d.name} expires`, sub: idx.pname(d.propertyId), important: d.expiryDate <= docSoon, badge: d.expiryDate < t0 ? 'Expired' : 'Expiring', ref: ['generic', d.id, 'propertyDocuments'] }));
  return ev;
}
