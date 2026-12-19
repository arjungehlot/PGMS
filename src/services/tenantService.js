import { transact } from './dataService';
import { assert } from './validationService';

export function saveTenant(values, id) {
  return transact((tx) => {
    const dup = tx.list('tenants').find((t) => t.mobile === values.mobile && t.id !== id && t.status !== 'Vacated');
    assert(!dup, `Mobile number already registered to ${dup?.name} (${dup?.id})`);
    if (id) {
      const cur = tx.get('tenants', id);
      // bed/room/status are controlled by allocation workflows
      const { propertyId, roomId, bedId, status, ...rest } = values;
      const patch = { ...rest };
      if (cur.status === 'Registered') patch.propertyId = propertyId;
      return tx.update('tenants', id, patch);
    }
    const t = tx.insert('tenants', { ...values, propertyId: values.propertyId, roomId: '', bedId: '', rent: Number(values.rent) || 0, deposit: Number(values.deposit) || 0, status: 'Registered', photo: null });
    const dt = (values.idType || 'ID') + ' Card';
    tx.insert('tenantDocuments', { tenantId: t.id, propertyId: t.propertyId, type: dt, number: values.idNumber || '', uploadedOn: new Date().toISOString().slice(0, 10), status: 'Pending' });
    tx.audit(`Tenant ${t.name} registered`, 'tenants', t.id, t.propertyId);
    return t;
  });
}
export function deleteTenant(id) {
  return transact((tx) => {
    const t = tx.get('tenants', id); assert(t, 'Tenant not found');
    assert(t.status === 'Registered', 'Only unallocated registrations can be deleted – vacated tenant history is preserved');
    tx.remove('tenants', id);
  });
}
