import { transact } from './dataService';
import { assert } from './validationService';
export function saveBooking(values, id) {
  return transact((tx) => {
    const data = { ...values, rent: Number(values.rent) || 0, deposit: Number(values.deposit) || 0, advance: Number(values.advance) || 0 };
    if (data.bedId) { const bed = tx.get('beds', data.bedId); assert(bed, 'Bed not found'); const cur = id ? tx.get('bookings', id) : null; assert(bed.status === 'Available' || (cur && cur.bedId === bed.id), `Bed ${bed.number} is ${bed.status}`); if (bed.status === 'Available' && ['Reserved', 'Confirmed'].includes(data.status)) tx.update('beds', bed.id, { status: 'Reserved' }); data.roomId = bed.roomId; }
    const b = id ? tx.update('bookings', id, data) : tx.insert('bookings', data);
    if (['Cancelled', 'Expired'].includes(b.status) && b.bedId) { const bed = tx.get('beds', b.bedId); if (bed?.status === 'Reserved') tx.update('beds', bed.id, { status: 'Available' }); tx.update('bookings', b.id, { bedId: '' }); }
    return b;
  });
}
