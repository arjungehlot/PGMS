import { transact } from './dataService';
import { assert } from './validationService';
import { today } from '../utils/dates';

// Collect a payment: settles selected invoices oldest-first; surplus becomes tenant advance.
export function collectPayment({ tenantId, invoiceIds = [], amount, mode, date, reference, remarks, collectedBy }) {
  const amt = Number(amount);
  assert(amt > 0, 'Enter a payment amount greater than zero');
  assert(tenantId, 'Select a tenant');
  return transact((tx) => {
    const t = tx.get('tenants', tenantId); assert(t, 'Tenant not found');
    const invs = invoiceIds.map((id) => tx.get('invoices', id)).filter(Boolean).filter((i) => i.tenantId === tenantId && i.outstanding > 0).sort((a, b) => a.month.localeCompare(b.month));
    let left = amt; const applied = [];
    invs.forEach((inv) => {
      if (left <= 0) return;
      const pay = Math.min(left, inv.outstanding);
      const paid = inv.paid + pay, outstanding = inv.total - paid;
      tx.update('invoices', inv.id, { paid, outstanding, status: outstanding <= 0 ? 'Paid' : 'Partial' });
      applied.push({ invoiceId: inv.id, amount: pay }); left -= pay;
    });
    const n = tx.list('receipts').length + 1;
    const rec = tx.insert('receipts', {
      number: `${tx.state().settings.numbering?.receipt || 'RCP'}-${new Date().getFullYear()}-${String(n).padStart(5, '0')}`, date: date || today(), propertyId: t.propertyId, tenantId, invoiceId: applied[0]?.invoiceId || '', invoiceIds: applied.map((a) => a.invoiceId), allocations: applied,
      amount: amt, applied: 0, advance: left, mode: mode || 'Cash', reference: reference || '', remarks: remarks || (left > 0 ? `Includes advance ₹${left}` : ''), collectedBy: collectedBy || 'Admin', type: left > 0 && !applied.length ? 'Advance' : 'Rent',
    });
    // surplus beyond invoices -> separate advance receipt keeps ledger simple
    if (left > 0 && applied.length) { tx.update('receipts', rec.id, { amount: amt - left }); tx.insert('receipts', { number: `${rec.number}-ADV`, date: date || today(), propertyId: t.propertyId, tenantId, invoiceId: '', invoiceIds: [], amount: left, applied: 0, mode: mode || 'Cash', reference: reference || '', remarks: `Advance from ${rec.number}`, collectedBy: collectedBy || 'Admin', type: 'Advance' }); }
    tx.audit(`Payment ${rec.number} ₹${amt} received from ${t.name}`, 'receipts', rec.id, t.propertyId);
    return rec;
  });
}
// Reverse a receipt (delete) and restore invoice balances
export function deleteReceipt(id) {
  return transact((tx) => {
    const r = tx.get('receipts', id); assert(r, 'Receipt not found');
    (r.allocations || (r.invoiceId ? [{ invoiceId: r.invoiceId, amount: r.amount }] : [])).forEach((a) => {
      const inv = tx.get('invoices', a.invoiceId); if (!inv) return;
      const paid = Math.max(0, inv.paid - a.amount); tx.update('invoices', inv.id, { paid, outstanding: inv.total - paid, status: paid <= 0 ? 'Pending' : inv.total - paid <= 0 ? 'Paid' : 'Partial' });
    });
    tx.remove('receipts', id); tx.audit(`Receipt ${r.number} reversed`, 'receipts', id, r.propertyId);
  });
}
