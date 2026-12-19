import { createContext, useContext, useMemo, useState, useCallback, useEffect } from 'react';
import { useStore, db } from '../services/dataService';
import { scoped, indexOf } from '../services/selectors';
import { resolveRange } from '../utils/dates';
import { storage } from '../services/storageService';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const state = useStore();
  const [propertyId, setPropertyId] = useState(() => storage.load('ui.property', 'all'));
  const [preset, setPreset] = useState(() => storage.load('ui.preset', 'month'));
  const [custom, setCustom] = useState(() => storage.load('ui.custom', { from: '', to: '' }));
  const [collapsed, setCollapsed] = useState(() => storage.load('ui.collapsed', false));
  const [mobileNav, setMobileNav] = useState(false);
  const [userId, setUserId] = useState(() => storage.load('ui.user', 'USR001'));

  useEffect(() => { storage.save('ui.property', propertyId); }, [propertyId]);
  useEffect(() => { storage.save('ui.preset', preset); storage.save('ui.custom', custom); }, [preset, custom]);
  useEffect(() => { storage.save('ui.collapsed', collapsed); }, [collapsed]);
  useEffect(() => { storage.save('ui.user', userId); }, [userId]);

  const user = state.users.find((u) => u.id === userId) || state.users[0];
  const role = state.roles.find((r) => r.id === user.roleId) || state.roles[0];
  const restricted = role.propertyAccess === 'assigned' && user.propertyIds.length > 0;
  const allowedIds = restricted ? user.propertyIds : state.properties.map((p) => p.id);
  const visibleProperties = state.properties.filter((p) => allowedIds.includes(p.id));
  const effPid = propertyId !== 'all' && !allowedIds.includes(propertyId) ? 'all' : propertyId;
  const scopeKey = effPid === 'all' ? (restricted ? allowedIds.join(',') : 'all') : effPid;
  const range = useMemo(() => resolveRange(preset, custom), [preset, custom]);

  const s = useMemo(() => scoped(state, scopeKey), [state, scopeKey]);
  const idx = useMemo(() => indexOf(state), [state]);
  const can = useCallback((a) => !!role[a], [role]);
  const canPage = useCallback((p) => role.pages.includes(p), [role]);

  const value = { state, s, idx, propertyId: effPid, setPropertyId, scopeKey, preset, setPreset, custom, setCustom, range, collapsed, setCollapsed, mobileNav, setMobileNav, user, role, users: state.users, setUserId, can, canPage, restricted, visibleProperties, org: state.organization, db };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
