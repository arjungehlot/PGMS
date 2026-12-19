// Tenant lifecycle: check-in, transfer, check-out. All ops are atomic transactions.
import { transact, getState } from './dataService';
import { assert } from './validationService';
import { today } from '../utils/dates';
import { tenantOutstanding } from './selectors';

export function checkIn(p) {
  return transact((tx) => {
    const bed = tx.get('beds', p.bedId);
    assert(bed, 'Bed not found');
    assert(bed.propertyId === p.propertyId, 'Bed does not belong to the selected property');
    const ok = bed.status === 'Available' || (bed.status === 'Reserved' && (!p.bookingId || tx.get('bookings', p.bookingId)?.bedId === bed.id));
    assert(ok, `Bed ${bed.number} is ${bed.status} and cannot be allocated`);
    assert(Number(p.rent) > 0, 'Monthly rent must be greater than zero');
    let tenant = p.tenantId ? tx.get('tenants', p.tenantId) : null;
    assert(tenant, 'Select a registered tenant');
    assert(!['Active', 'Notice Period'].includes(tenant.status), 'Tenant already has an active bed allocation');
    const join = p.joiningDate || today();
    tenant = tx.update('tenants', tenant.id, { propertyId: p.propertyId, roomId: bed.roomId, bedId: bed.id, rent: Number(p.rent), deposit: Number(p.deposit) || 0, joiningDate: join, agreementStart: join, agreementEnd: p.agreementEnd || tenant.agreementEnd || '', expectedCheckout: p.expectedCheckout || tenant.expectedCheckout || '', status: 'Active' });
    tx.update('beds', bed.id, { status: 'Occupied', tenantId: tenant.id });
    tx.insert('allocations', { tenantId: tenant.id, propertyId: p.propertyId, roomId: bed.roomId, bedId: bed.id, fromDate: join, toDate: null, rent: Number(p.rent), type: 'Check-in', status: 'Active' });
    if (Number(p.deposit) > 0) {
      const dep = tx.insert('securityDeposits', { tenantId: tenant.id, propertyId: p.propertyId, amount: Number(p.deposit), receivedDate: join, deductions: 0, refunded: 0, status: 'Held', remarks: '' });
      tx.insert('depositTransactions', { depositId: dep.id, tenantId: tenant.id, propertyId: p.propertyId, type: 'Received', amount: Number(p.deposit), date: join, mode: p.mode || 'Cash', remarks: 'Security deposit at check-in' });
    }
    if (Number(p.advance) > 0) {
      const n = tx.list('receipts').length + 1;
      tx.insert('receipts', { number: `RCP-${new Date().getFullYear()}-${String(n).padStart(5, '0')}`, date: join, propertyId: p.propertyId, tenantId: tenant.id, invoiceId: '', invoiceIds: [], amount: Number(p.advance), applied: 0, mode: p.mode || 'Cash', reference: p.reference || '', remarks: 'Advance rent at check-in', collectedBy: 'Admin', type: 'Advance' });
    }
    if (p.bookingId) tx.update('bookings', p.bookingId, { status: 'Checked In', tenantId: tenant.id });
    tx.audit(`Tenant ${tenant.name} checked in to ${bed.number}`, 'tenants', tenant.id, p.propertyId);
    return tenant;
  });
}

export function transferTenant(p) {
  return transact((tx) => {
    const t = tx.get('tenants', p.tenantId); assert(t && ['Active', 'Notice Period'].includes(t.status), 'Only active tenants can be transferred');
    const nb = tx.get('beds', p.newBedId); assert(nb, 'Select the new bed');
    assert(nb.status === 'Available', `Bed ${nb.number} is ${nb.status} and cannot be allocated`);
    assert(nb.id !== t.bedId, 'New bed is the same as the current bed');
    const old = tx.get('beds', t.bedId);
    const date = p.date || today();
    const newRent = p.newRent != null && p.newRent !== '' ? Number(p.newRent) : nb.rent;
    tx.update('beds', old.id, { status: 'Available', tenantId: null });
    tx.update('beds', nb.id, { status: 'Occupied', tenantId: t.id });
    tx.list('allocations').filter((a) => a.tenantId === t.id && a.status === 'Active').forEach((a) => tx.update('allocations', a.id, { status: 'Ended', toDate: date }));
    tx.insert('allocations', { tenantId: t.id, propertyId: nb.propertyId, roomId: nb.roomId, bedId: nb.id, fromDate: date, toDate: null, rent: newRent, type: 'Transfer', status: 'Active' });
    tx.insert('transfers', { tenantId: t.id, propertyId: nb.propertyId, previousPropertyId: old.propertyId, previousRoomId: old.roomId, previousBedId: old.id, newRoomId: nb.roomId, newBedId: nb.id, date, reason: p.reason || '', oldRent: t.rent, newRent, rentAdjustment: newRent - t.rent });
    tx.update('tenants', t.id, { propertyId: nb.propertyId, roomId: nb.roomId, bedId: nb.id, rent: newRent });
    tx.audit(`Tenant ${t.name} transferred ${old.number} → ${nb.number}`, 'tenants', t.id, nb.propertyId);
  });
}

export function checkoutPreview(state, tenantId) {
  const t = state.tenants.find((x) => x.id === tenantId); if (!t) return null;
  const dep = state.securityDeposits.find((d) => d.tenantId === tenantId && d.status === 'Held');
  const outstanding = tenantOutstanding(state, tenantId);
  const held = dep ? dep.amount - (dep.deductions || 0) - (dep.refunded || 0) : 0;
  return { tenant: t, deposit: dep, outstanding, held };
}

export function checkOut(p) {
  return transact((tx) => {
    const t = tx.get('tenants', p.tenantId); assert(t && ['Active', 'Notice Period'].includes(t.status), 'Tenant is not currently checked in');
    const date = p.date || today();
    const outstanding = tx.list('invoices').filter((i) => i.tenantId === t.id).reduce((s, i) => s + (i.outstanding || 0), 0);
    const damages = Number(p.damages) || 0, other = Number(p.otherDeductions) || 0;
    const dep = tx.list('securityDeposits').find((d) => d.tenantId === t.id && d.status === 'Held');
    const held = dep ? dep.amount - (dep.deductions || 0) - (dep.refunded || 0) : 0;
    const deductions = Math.min(held, outstanding + damages + other);
    const refundable = Math.max(0, held - deductions);
    const shortfall = Math.max(0, outstanding + damages + other - held);
    if (t.bedId) tx.update('beds', t.bedId, { status: 'Available', tenantId: null });
    tx.list('allocations').filter((a) => a.tenantId === t.id && a.status === 'Active').forEach((a) => tx.update('allocations', a.id, { status: 'Ended', toDate: date }));
    tx.update('tenants', t.id, { status: 'Vacated', checkoutDate: date, expectedCheckout: date });
    if (dep) {
      tx.update('securityDeposits', dep.id, { deductions: (dep.deductions || 0) + deductions, status: refundable > 0 ? 'Refund Pending' : 'Refunded' });
      if (deductions) tx.insert('depositTransactions', { depositId: dep.id, tenantId: t.id, propertyId: t.propertyId, type: 'Deduction', amount: deductions, date, mode: '', remarks: `Dues ₹${outstanding}, damages ₹${damages}, other ₹${other}` });
    }
    const chk = tx.insert('checkouts', { tenantId: t.id, propertyId: t.propertyId, roomId: t.roomId, bedId: t.bedId, checkoutDate: date, outstandingRent: outstanding, damages, otherDeductions: other, deductions, depositHeld: held, refundable, shortfall, settlementStatus: refundable > 0 ? 'Pending' : 'Settled', remarks: p.remarks || '' });
    tx.audit(`Tenant ${t.name} checked out`, 'tenants', t.id, t.propertyId);
    return chk;
  });
}

// Booking helpers
export function reserveBed({ bedId, bookingId }) {
  return transact((tx) => {
    const bed = tx.get('beds', bedId); assert(bed, 'Bed not found');
    assert(bed.status === 'Available', `Bed ${bed.number} is ${bed.status} – cannot reserve`);
    tx.update('beds', bedId, { status: 'Reserved' });
    const room = tx.get('rooms', bed.roomId);
    tx.update('bookings', bookingId, { bedId, roomId: bed.roomId, propertyId: bed.propertyId, roomType: room.type, rent: bed.rent, deposit: bed.deposit, status: 'Reserved' });
    tx.audit(`Bed ${bed.number} reserved`, 'beds', bedId, bed.propertyId);
  });
}
export function releaseBooking(bookingId, status = 'Cancelled') {
  return transact((tx) => {
    const b = tx.get('bookings', bookingId); assert(b, 'Booking not found');
    if (b.bedId) { const bed = tx.get('beds', b.bedId); if (bed?.status === 'Reserved') tx.update('beds', bed.id, { status: 'Available' }); }
    tx.update('bookings', bookingId, { status, bedId: status === 'Checked In' ? b.bedId : '' });
  });
}
// Convert a booking into a registered tenant (ready for check-in)
export function registerFromBooking(bookingId) {
  return transact((tx) => {
    const b = tx.get('bookings', bookingId); assert(b, 'Booking not found');
    if (b.tenantId && tx.get('tenants', b.tenantId)) return tx.get('tenants', b.tenantId);
    const t = tx.insert('tenants', { name: b.name, gender: '', dob: '', mobile: b.mobile, altMobile: '', email: '', guardianName: '', guardianMobile: '', permanentAddress: '', currentAddress: '', city: '', state: '', pin: '', occupation: '', company: '', emergencyContact: '', idType: 'Aadhaar', idNumber: '', photo: null, propertyId: b.propertyId, roomId: '', bedId: '', joiningDate: b.expectedCheckin, expectedCheckout: b.expectedCheckout || '', rent: b.rent, deposit: b.deposit, agreementStart: '', agreementEnd: '', status: 'Registered' });
    tx.update('bookings', bookingId, { tenantId: t.id });
    return t;
  });
}
export const availableBeds = (state, propertyId, includeBedId) => state.beds.filter((b) => (!propertyId || b.propertyId === propertyId) && (b.status === 'Available' || b.id === includeBedId));
export { getState };
