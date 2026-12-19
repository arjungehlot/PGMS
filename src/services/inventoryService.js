import { transact } from './dataService';
import { assert } from './validationService';
import { today } from '../utils/dates';

export function stockMove({ itemId, type, quantity, toPropertyId, date, reference, remarks }) {
  const q = Number(quantity); assert(q > 0, 'Quantity must be greater than zero');
  return transact((tx) => {
    const it = tx.get('inventory', itemId); assert(it, 'Select an item');
    if (type === 'Inward') tx.update('inventory', itemId, { quantity: it.quantity + q });
    else {
      assert(it.quantity >= q, `Insufficient stock – only ${it.quantity} ${it.unit} available`);
      tx.update('inventory', itemId, { quantity: it.quantity - q });
      if (type === 'Transfer') {
        assert(toPropertyId && toPropertyId !== it.propertyId, 'Select a different destination property');
        const dest = tx.list('inventory').find((x) => x.propertyId === toPropertyId && x.name === it.name && x.category === it.category);
        if (dest) tx.update('inventory', dest.id, { quantity: dest.quantity + q });
        else tx.insert('inventory', { ...it, id: undefined, propertyId: toPropertyId, quantity: q });
      }
    }
    const m = tx.insert('stockMovements', { itemId, propertyId: it.propertyId, type, quantity: q, date: date || today(), reference: reference || '', toPropertyId: type === 'Transfer' ? toPropertyId : '', remarks: remarks || '' });
    tx.audit(`Stock ${type}: ${it.name} × ${q}`, 'inventory', itemId, it.propertyId);
    return m;
  });
}
