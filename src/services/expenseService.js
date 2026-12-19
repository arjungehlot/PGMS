import { transact } from './dataService';
import { db } from './dataService';
import { today } from '../utils/dates';

export const approveExpense = (id) => db.update('expenses', id, { approval: 'Approved' }, 'Expense approved');
export function generateRecurring(month) {
  return transact((tx) => {
    const [y, m] = month.split('-').map(Number);
    const prev = `${m === 1 ? y - 1 : y}-${String(m === 1 ? 12 : m - 1).padStart(2, '0')}`;
    const existing = tx.list('expenses');
    let n = 0;
    existing.filter((e) => e.recurring === 'Monthly' && e.date.startsWith(prev)).forEach((e) => {
      const dup = existing.some((x) => x.propertyId === e.propertyId && x.category === e.category && x.date.startsWith(month) && x.recurring === 'Monthly');
      if (dup) return;
      tx.insert('expenses', { ...e, id: undefined, date: `${month}-${e.date.slice(8, 10)}`, description: `${e.category} – ${month}`, approval: 'Pending' }); n++;
    });
    tx.audit(`Recurring expenses generated for ${month}: ${n}`, 'expenses');
    return n;
  });
}
export { today };
