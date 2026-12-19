// Rent structure resolution: tenant > bed > room > property precedence
export function resolveRent(state, { propertyId, roomId, bedId, tenantId }) {
  const rs = state.rentStructures.filter((r) => r.status === 'Active');
  const t = tenantId && rs.find((r) => r.scope === 'Tenant' && r.targetId === tenantId);
  const b = bedId && (rs.find((r) => r.scope === 'Bed' && r.targetId === bedId) || state.beds.find((x) => x.id === bedId));
  const r = roomId && (rs.find((r2) => r2.scope === 'Room' && r2.targetId === roomId) || state.rooms.find((x) => x.id === roomId));
  const p = propertyId && rs.find((x) => x.scope === 'Property' && x.targetId === propertyId);
  const hit = t || (b && (b.monthlyRent ? b : { monthlyRent: b.rent })) || (r && (r.monthlyRent ? r : { monthlyRent: r.rent })) || p;
  return hit ? Number(hit.monthlyRent ?? hit.rent) || 0 : 0;
}
