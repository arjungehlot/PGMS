import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const Ctx = createContext(null);
export const useDrawers = () => useContext(Ctx);

// Global drawer stack: view / form / workflow / document print preview.
export function DrawerProvider({ children, renderItem }) {
  const [stack, setStack] = useState([]);
  const k = useRef(0);
  const push = useCallback((item) => setStack((s) => [...s, { ...item, key: ++k.current }]), []);
  const api = useMemo(() => ({
    view: (type, id, extra) => push({ kind: 'view', type, id, ...extra }),
    form: (entity, id = null, preset = {}) => push({ kind: 'form', entity, id, preset }),
    workflow: (name, params = {}) => push({ kind: 'workflow', name, params }),
    doc: (type, params = {}) => push({ kind: 'doc', type, params }),
    close: (key) => setStack((s) => (key ? s.filter((x) => x.key !== key) : s.slice(0, -1))),
    closeAll: () => setStack([]),
  }), [push]);
  return (
    <Ctx.Provider value={api}>
      {children}
      {stack.map((item, i) => renderItem(item, i, () => api.close(item.key)))}
    </Ctx.Provider>
  );
}
