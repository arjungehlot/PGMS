import { transact } from './dataService';
import { assert } from './validationService';
import { today } from '../utils/dates';

export function saveEmployee(values, id) {
  return transact((tx) => {
    const data = { ...values, salary: Number(values.salary) || 0, propertyIds: values.propertyIds || [] };
    assert(data.propertyIds.length, 'Assign at least one property');
    const e = id ? tx.update('employees', id, data) : tx.insert('employees', data);
    // sync assignment records
    tx.list('employeeAssignments').filter((a) => a.employeeId === e.id && !data.propertyIds.includes(a.propertyId)).forEach((a) => tx.remove('employeeAssignments', a.id));
    data.propertyIds.forEach((pid) => { if (!tx.list('employeeAssignments').some((a) => a.employeeId === e.id && a.propertyId === pid)) tx.insert('employeeAssignments', { employeeId: e.id, propertyId: pid, assignedOn: today(), role: e.designation }); });
    return e;
  });
}
export function generatePayroll(month) {
  return transact((tx) => {
    let n = 0;
    tx.list('employees').filter((e) => e.status === 'Active').forEach((e) => {
      if (tx.list('payroll').some((p) => p.employeeId === e.id && p.month === month)) return;
      const allow = Math.round(e.salary * 0.05);
      tx.insert('payroll', { employeeId: e.id, propertyId: e.propertyIds[0], month, basic: e.salary, allowances: allow, deductions: 0, advance: 0, net: e.salary + allow, status: 'Pending', paymentDate: '' }); n++;
    });
    return n;
  });
}
export function savePayroll(values, id) {
  const net = (Number(values.basic) || 0) + (Number(values.allowances) || 0) - (Number(values.deductions) || 0) - (Number(values.advance) || 0);
  return transact((tx) => {
    const dup = tx.list('payroll').find((p) => p.employeeId === values.employeeId && p.month === values.month && p.id !== id); assert(!dup, 'Payroll already exists for this employee and month');
    const e = tx.get('employees', values.employeeId);
    const rec = { ...values, propertyId: e?.propertyIds[0] || values.propertyId, basic: Number(values.basic), allowances: Number(values.allowances) || 0, deductions: Number(values.deductions) || 0, advance: Number(values.advance) || 0, net };
    return id ? tx.update('payroll', id, rec) : tx.insert('payroll', rec);
  });
}
export function paySalary(id) {
  return transact((tx) => {
    const p = tx.get('payroll', id); assert(p, 'Payroll record not found'); assert(p.status !== 'Paid', 'Already paid');
    tx.update('payroll', id, { status: 'Paid', paymentDate: today() });
    const e = tx.get('employees', p.employeeId);
    tx.insert('expenses', { date: today(), propertyId: p.propertyId, category: 'Salary', description: `Salary ${p.month} – ${e?.name}`, vendor: e?.name || '', amount: p.net, mode: 'Bank Transfer', reference: p.id, paidBy: 'Admin', attachment: '', remarks: 'Auto-recorded from payroll', approval: 'Approved', recurring: 'No', payrollId: p.id });
  });
}
export function markAttendance({ employeeId, date, status, checkIn, checkOut }) {
  return transact((tx) => {
    const e = tx.get('employees', employeeId); assert(e, 'Select employee');
    let hours = 0; if (checkIn && checkOut) { const [a, b] = checkIn.split(':').map(Number), [c, d] = checkOut.split(':').map(Number); hours = Math.max(0, +((c * 60 + d - a * 60 - b) / 60).toFixed(1)); }
    const ex = tx.list('employeeAttendance').find((a) => a.employeeId === employeeId && a.date === date);
    const rec = { employeeId, propertyId: e.propertyIds[0], date, status, checkIn: checkIn || '', checkOut: checkOut || '', hours };
    return ex ? tx.update('employeeAttendance', ex.id, rec) : tx.insert('employeeAttendance', rec);
  });
}
