import { transact, getState } from './dataService';
import { assert } from './validationService';
import { today } from '../utils/dates';
import { tenantOutstanding } from './selectors';

export const invoiceTotal = (i) => (Number(i.baseRent) || 0) + (Number(i.electricity) || 0) + (Number(i.water) || 0) + (Number(i.food) || 0) + (Number(i.laundry) || 0) + (Number(i.maintenance) || 0) + (Number(i.other) || 0) - (Number(i.discount) || 0);
export const recalcInvoice = (i) => { const total = invoiceTotal(i); const outstanding = Math.max(0, total - (i.paid || 0)); return { ...i, total, outstanding, status: outstanding <= 0 ? 'Paid' : i.paid > 0 ? 'Partial' : 'Pending' }; };

function monthBounds(month) { const [y, m] = month.split('-').map(Number); const start = new Date(y, m - 1, 1); const end = new Date(y, m, 0); const f = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; return { start: f(start), end: f(end), days: end.getDate(), dueDay: null }; }

export function eligibleTenants(state, month, propertyId) {
  const { start, end } = monthBounds(month);
  return state.tenants.filter((t) => ['Active', 'Notice Period'].includes(t.status) && t.bedId && (!propertyId || propertyId === 'all' || t.propertyId === propertyId) && t.joiningDate <= end && !(t.checkoutDate && t.checkoutDate < start));
}
export function previewBilling(state, month, propertyId) {
  const el = eligibleTenants(state, month, propertyId);
  const existing = new Set(state.invoices.filter((i) => i.month === month).map((i) => i.tenantId));
  const toCreate = el.filter((t) => !existing.has(t.id));
  return { eligible: el.length, duplicates: el.length - toCreate.length, toCreate: toCreate.length, estimate: toCreate.reduce((s, t) => s + t.rent, 0) };
}

export function generateMonthly({ month, propertyId, charges, dueDay }) {
  assert(/^\d{4}-\d{2}$/.test(month || ''), 'Select a billing month');
  return transact((tx) => {
    const st = tx.state();
    const settings = st.settings;
    const due = Number(dueDay || settings.rent?.dueDay || settings.rent?.defaultDueDay || 5);
    const cfg = charges || {};
    const { start, end, days } = monthBounds(month);
    const existing = new Set(tx.list('invoices').filter((i) => i.month === month).map((i) => i.tenantId));
    const stNow = { ...st, invoices: tx.list('invoices'), receipts: tx.list('receipts') };
    let created = 0, skipped = 0, seq = tx.list('invoices').length;
    eligibleTenants({ ...st, tenants: tx.list('tenants') }, month, propertyId).forEach((t) => {
      if (existing.has(t.id)) { skipped++; return; }
      const from = t.joiningDate > start ? t.joiningDate : start;
      const to = t.checkoutDate && t.checkoutDate < end ? t.checkoutDate : end;
      const used = Math.round((new Date(to) - new Date(from)) / 86400000) + 1;
      const prorated = settings.rent?.prorate !== false && used < days;
      const base = prorated ? Math.round((t.rent * used) / days) : t.rent;
      const c = (k) => Number(cfg[k] || 0);
      const draft = { baseRent: base, electricity: c('electricity'), water: c('water'), food: c('food'), laundry: c('laundry'), maintenance: c('maintenance'), other: c('other'), discount: 0 };
      const total = invoiceTotal(draft);
      const prev = tenantOutstanding({ invoices: tx.list('invoices') }, t.id);
      seq++;
      const number = `${settings.numbering?.invoice || 'INV'}-${month.replace('-', '')}-${String(seq).padStart(4, '0')}`;
      let paid = 0;
      // auto-apply advance receipts
      tx.list('receipts').filter((r) => r.tenantId === t.id && r.type === 'Advance' && r.amount - (r.applied || 0) > 0).forEach((r) => {
        const avail = r.amount - (r.applied || 0); const use = Math.min(avail, total - paid); if (use > 0) { paid += use; tx.update('receipts', r.id, { applied: (r.applied || 0) + use }); }
      });
      const inv = { number, propertyId: t.propertyId, tenantId: t.id, roomId: t.roomId, bedId: t.bedId, month, billingStart: from, billingEnd: to, ...draft, previousBalance: prev, total, paid, outstanding: total - paid, dueDate: `${month}-${String(due).padStart(2, '0')}`, status: paid >= total ? 'Paid' : paid > 0 ? 'Partial' : 'Pending', generatedOn: today(), prorated };
      tx.insert('invoices', inv); created++;
    });
    tx.audit(`Monthly billing ${month}: ${created} invoices generated, ${skipped} duplicates skipped`, 'invoices', '-', propertyId && propertyId !== 'all' ? propertyId : '');
    return { created, skipped };
  });
}

export function saveInvoice(values, id) {
  return transact((tx) => {
    if (!id) {
      const dup = tx.list('invoices').find((i) => i.tenantId === values.tenantId && i.month === values.month);
      assert(!dup, `An invoice already exists for this tenant in ${values.month} (${dup?.number})`);
    }
    const t = tx.get('tenants', values.tenantId); assert(t, 'Select a tenant');
    const base = id ? tx.get('invoices', id) : { paid: 0, number: `INV-${values.month.replace('-', '')}-${String(tx.list('invoices').length + 1).padStart(4, '0')}`, generatedOn: today(), previousBalance: tenantOutstanding({ invoices: tx.list('invoices') }, t.id) };
    const merged = recalcInvoice({ ...base, ...values, propertyId: t.propertyId, roomId: t.roomId, bedId: t.bedId });
    assert(merged.total >= merged.paid, 'Total cannot be lower than the amount already paid');
    return id ? tx.update('invoices', id, merged) : tx.insert('invoices', merged);
  });
}
export { getState };
