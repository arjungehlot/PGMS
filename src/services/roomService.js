import { transact } from './dataService';
import { assert } from './validationService';

const SHARING = { 'Single Sharing': 1, 'Double Sharing': 2, 'Triple Sharing': 3, 'Four Sharing': 4 };
const letter = (i) => String.fromCharCode(65 + i);

// Create/update a room and keep beds in sync (beds are the source of truth for occupancy)
export function saveRoom(values, id) {
  return transact((tx) => {
    const cap = values.type === 'Custom Sharing' ? Number(values.capacity) : SHARING[values.type] || Number(values.capacity);
    assert(cap >= 1 && cap <= 12, 'Total beds must be between 1 and 12');
    const dup = tx.list('rooms').find((r) => r.propertyId === values.propertyId && r.buildingId === values.buildingId && r.number === values.number && r.id !== id);
    assert(!dup, `Room ${values.number} already exists in this building`);
    const data = { ...values, capacity: cap, rent: Number(values.rent), deposit: Number(values.deposit) };
    const room = id ? tx.update('rooms', id, data) : tx.insert('rooms', data);
    const beds = tx.list('beds').filter((b) => b.roomId === room.id).sort((a, b) => a.number.localeCompare(b.number));
    if (beds.length < cap) for (let i = beds.length; i < cap; i++) tx.insert('beds', { propertyId: room.propertyId, roomId: room.id, number: `${room.number}-${letter(i)}`, rent: room.rent, deposit: room.deposit, tenantId: null, status: room.status === 'Under Maintenance' ? 'Under Maintenance' : 'Available' });
    else if (beds.length > cap) {
      const removable = beds.filter((b) => b.status === 'Available').reverse();
      const need = beds.length - cap; assert(removable.length >= need, 'Cannot reduce beds – occupied/reserved beds exist');
      removable.slice(0, need).forEach((b) => tx.remove('beds', b.id));
    }
    // propagate room status & rent to non-occupied beds
    tx.list('beds').filter((b) => b.roomId === room.id).forEach((b) => {
      const patch = {};
      if (room.status === 'Under Maintenance' && b.status === 'Available') patch.status = 'Under Maintenance';
      if (room.status === 'Active' && b.status === 'Under Maintenance') patch.status = 'Available';
      if (b.status !== 'Occupied') { patch.rent = room.rent; patch.deposit = room.deposit; }
      if (Object.keys(patch).length) tx.update('beds', b.id, patch);
    });
    tx.audit(id ? 'Room updated' : 'Room created', 'rooms', room.id, room.propertyId);
    return room;
  });
}
export function deleteRoom(id) {
  return transact((tx) => {
    const beds = tx.list('beds').filter((b) => b.roomId === id);
    assert(!beds.some((b) => ['Occupied', 'Reserved'].includes(b.status)), 'Cannot delete a room with occupied or reserved beds');
    beds.forEach((b) => tx.remove('beds', b.id)); tx.remove('rooms', id); tx.audit('Room deleted', 'rooms', id);
  });
}
export function setBedStatus(bedId, status) {
  return transact((tx) => {
    const b = tx.get('beds', bedId); assert(b, 'Bed not found');
    assert(b.status !== 'Occupied' || status === 'Occupied', 'Occupied bed – check out the tenant first');
    assert(status !== 'Occupied', 'Use Check-in to occupy a bed');
    tx.update('beds', bedId, { status }); tx.audit(`Bed ${b.number} set to ${status}`, 'beds', bedId, b.propertyId);
  });
}
export function saveBed(values, id) {
  return transact((tx) => {
    const room = tx.get('rooms', values.roomId); assert(room, 'Select a room');
    if (id) { const b = tx.get('beds', id); assert(!(b.status === 'Occupied' && values.status !== 'Occupied'), 'Occupied bed – check out the tenant first'); assert(!(values.status === 'Occupied' && b.status !== 'Occupied'), 'Use Check-in to occupy a bed'); return tx.update('beds', id, { ...values, propertyId: room.propertyId, rent: Number(values.rent), deposit: Number(values.deposit) }); }
    assert(values.status !== 'Occupied', 'Use Check-in to occupy a bed');
    return tx.insert('beds', { ...values, propertyId: room.propertyId, rent: Number(values.rent), deposit: Number(values.deposit), tenantId: null });
  });
}
