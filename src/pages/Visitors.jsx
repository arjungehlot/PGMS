import { LogOut, DoorOpen } from 'lucide-react';
import { toast } from 'sonner';
import TabbedPage from '../components/common/TabbedPage';
import CrudPage from '../components/common/CrudPage';
import DataTable from '../components/common/DataTable';
import { ChartCard, ValueBars, Donut } from '../components/dashboard/charts';
import { useApp } from '../context/AppContext';
import { useDrawers } from '../context/DrawerContext';
import { db } from '../services/dataService';
import { groupBy } from '../utils/format';

export default function Visitors() {
  const { s } = useApp(); const dr = useDrawers();
  const V = s.visitors; const inside = V.filter((v) => !v.exitTime); const exited = V.filter((v) => v.exitTime);
  const exit = (r) => [{ label: 'Mark Exit', icon: LogOut, tone: 'primary', show: !r.exitTime, onClick: () => { db.update('visitors', r.id, { exitTime: new Date().toTimeString().slice(0, 5) }, 'Visitor exit recorded'); toast.success(`${r.name} marked as exited`); } }];
  const report = s.properties.map((p) => { const v = V.filter((x) => x.propertyId === p.id); return { id: p.id, property: p.name, total: v.length, inside: v.filter((x) => !x.exitTime).length, family: v.filter((x) => x.type === 'Family').length, delivery: v.filter((x) => x.type === 'Delivery').length, vendor: v.filter((x) => ['Vendor', 'Maintenance'].includes(x.type)).length }; });
  const byType = Object.entries(groupBy(V, (v) => v.type)).map(([name, l]) => ({ name, value: l.length }));
  return (
    <TabbedPage title="Visitors & Security" subtitle="Visitor register, current visitors and security incidents"
      actions={<button className="btn-primary" onClick={() => dr.form('visitors')}><DoorOpen className="w-3.5 h-3.5" />Visitor Entry</button>}
      tabs={[
        { id: 'current', label: 'Current Visitors', count: inside.length, render: () => <CrudPage entityKey="visitors" rows={inside} rowActions={exit} addLabel="Visitor Entry" /> },
        { id: 'register', label: 'Visitor Register', count: V.length, render: () => <CrudPage entityKey="visitors" rowActions={exit} addLabel="Visitor Entry" /> },
        { id: 'history', label: 'Visitor History', render: () => <CrudPage entityKey="visitors" rows={exited} hideAdd /> },
        { id: 'incidents', label: 'Security Incidents', render: () => <CrudPage entityKey="securityIncidents" addLabel="Log Incident" /> },
        { id: 'report', label: 'Property-wise Report', render: () => <div className="space-y-2.5"><div className="grid lg:grid-cols-2 gap-2.5"><ChartCard title="Visitors by Property"><ValueBars data={report.map((r) => ({ name: r.property.split(' ')[0], full: r.property, total: r.total }))} dataKey="total" name="Visitors" /></ChartCard><ChartCard title="Visitors by Type"><Donut data={byType} /></ChartCard></div><DataTable data={report} columns={[{ key: 'property', header: 'Property', strong: true }, { key: 'total', header: 'Total Visits', type: 'num' }, { key: 'inside', header: 'Currently Inside', type: 'num' }, { key: 'family', header: 'Family', type: 'num' }, { key: 'delivery', header: 'Delivery', type: 'num' }, { key: 'vendor', header: 'Vendor / Maintenance', type: 'num' }]} /></div> },
      ]} />
  );
}
