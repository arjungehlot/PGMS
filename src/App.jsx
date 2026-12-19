import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { DrawerProvider } from './context/DrawerContext';
import MainLayout from './components/layout/MainLayout';
import renderDrawer from './components/layout/DrawerHost';
import { ShieldAlert } from 'lucide-react';

const pages = {
  dashboard: lazy(() => import('./pages/Dashboard')),
  properties: lazy(() => import('./pages/Properties')),
  rooms: lazy(() => import('./pages/Rooms')),
  tenants: lazy(() => import('./pages/Tenants')),
  finance: lazy(() => import('./pages/Finance')),
  maintenance: lazy(() => import('./pages/Maintenance')),
  operations: lazy(() => import('./pages/Operations')),
  visitors: lazy(() => import('./pages/Visitors')),
  reports: lazy(() => import('./pages/Reports')),
  settings: lazy(() => import('./pages/Settings')),
};

function Guard({ id }) {
  const { canPage, role } = useApp(); const P = pages[id];
  if (!canPage(id)) return <div className="card p-10 text-center"><ShieldAlert className="w-10 h-10 mx-auto text-amber-500" /><div className="font-semibold mt-2">No access</div><div className="text-xs text-ink-500 mt-1">The “{role.name}” role cannot open this page.</div></div>;
  return <P />;
}
function Shell() {
  const { canPage } = useApp(); const first = ['dashboard', 'visitors', 'maintenance', 'finance', 'rooms'].find(canPage) || 'dashboard';
  return (
    <DrawerProvider renderItem={(item, i, close) => renderDrawer(item, i + 1, close)}>
      <Routes>
        <Route element={<MainLayout />}>
          <Route index element={<Navigate to={`/${first}`} replace />} />
          {Object.keys(pages).map((id) => <Route key={id} path={`/${id}`} element={<Guard id={id} />} />)}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </DrawerProvider>
  );
}
export default function App() { return <AppProvider><Shell /></AppProvider>; }
