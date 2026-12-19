import { transact } from './dataService';
import { assert } from './validationService';
import { today } from '../utils/dates';

export const depositBalance = (d) => d.amount - (d.deductions || 0) - (d.refunded || 0);

export function addDeduction({ depositId, amount, remarks, date }) {
  return transact((tx) => {
    const d = tx.get('securityDeposits', depositId); assert(d, 'Deposit not found');
    const a = Number(amount); assert(a > 0, 'Enter a deduction amount'); assert(a <= depositBalance(d), 'Deduction exceeds deposit balance');
    tx.update('securityDeposits', depositId, { deductions: (d.deductions || 0) + a });
    tx.insert('depositTransactions', { depositId, tenantId: d.tenantId, propertyId: d.propertyId, type: 'Deduction', amount: a, date: date || today(), mode: '', remarks: remarks || 'Deduction' });
    tx.audit(`Deposit deduction ₹${a}`, 'securityDeposits', depositId, d.propertyId);
  });
}
export function approveRefund(depositId) { return transact((tx) => { const d = tx.get('securityDeposits', depositId); assert(d, 'Deposit not found'); assert(depositBalance(d) > 0, 'No refundable balance'); tx.update('securityDeposits', depositId, { status: 'Refund Pending', approved: true }); tx.audit('Deposit refund approved', 'securityDeposits', depositId, d.propertyId); }); }
export function refundDeposit({ depositId, amount, mode, date, remarks }) {
  return transact((tx) => {
    const d = tx.get('securityDeposits', depositId); assert(d, 'Deposit not found');
    const a = Number(amount) || depositBalance(d); assert(a > 0, 'Nothing to refund'); assert(a <= depositBalance(d), 'Refund exceeds refundable balance');
    const refunded = (d.refunded || 0) + a; const bal = d.amount - (d.deductions || 0) - refunded;
    tx.update('securityDeposits', depositId, { refunded, status: bal <= 0 ? 'Refunded' : 'Partially Refunded' });
    tx.insert('depositTransactions', { depositId, tenantId: d.tenantId, propertyId: d.propertyId, type: 'Refund', amount: a, date: date || today(), mode: mode || 'Bank Transfer', remarks: remarks || 'Refund' });
    const c = tx.list('checkouts').find((x) => x.tenantId === d.tenantId && x.settlementStatus === 'Pending'); if (c && bal <= 0) tx.update('checkouts', c.id, { settlementStatus: 'Settled' });
    tx.audit(`Deposit refund ₹${a}`, 'securityDeposits', depositId, d.propertyId);
  });
}
