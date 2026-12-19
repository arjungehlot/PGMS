import { useMemo, useState } from 'react';
import { Building2, Plus, Power, Pencil, Eye } from 'lucide-react';
import { toast } from 'sonner';
import TabbedPage from '../components/common/TabbedPage';
import CrudPage from '../components/common/CrudPage';
import StatusBadge from '../components/common/StatusBadge';
import { ChartCard, PctBars, ValueBars, Donut, C } from '../components/dashboard/charts';
import { useApp } from '../context/AppContext';
import { useDrawers } from '../context/DrawerContext';
import { propertyMetrics } from '../services/propertyService';
import { db } from '../services/dataService';
import { money, pct, sum, groupBy } from '../utils/format';
import { inRange } from '../utils/dates';

function Overview() {
  const { state, s, range } = useApp(); const dr = useDrawers();
  const rows = useMemo(() => s.properties.map((p) => ({ p, m: propertyMetrics(state, p.id, range) })), [state, s, range]);
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
        <ChartCard title="Occupancy by Property" subtitle="Occupied beds %"><PctBars data={rows.map(({ p, m }) => ({ name: p.name.replace('Mishra PG ', ''), full: p.name, occupancy: +m.occupancy.toFixed(1) }))} /></ChartCard>
        <ChartCard title="Revenue by Property" subtitle="Selected date range"><ValueBars data={rows.map(({ p, m }) => ({ name: p.name.replace('Mishra PG ', ''), full: p.name, revenue: m.revenue }))} dataKey="revenue" name="Revenue" /></ChartCard>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
        {rows.map(({ p, m }) => (
          <button key={p.id} onClick={() => dr.view('property', p.id)} className="card p-3.5 text-left hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between"><div><div className="font-bold text-ink-900">{p.name}</div><div className="text-[11.5px] text-ink-500">{p.city} • {p.type}</div></div><StatusBadge value={p.status} /></div>
            <div className="mt-3"><div className="flex justify-between text-[11.5px] text-ink-500 mb-1"><span>Occupancy ({m.occupied}/{m.beds} beds)</span><b className="text-ink-800">{pct(m.occupancy, 1)}</b></div><div className="h-1.5 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-gradient-to-r from-teal-400 to-teal-600 rounded-full" style={{ width: `${m.occupancy}%` }} /></div></div>
            <div className="grid grid-cols-4 gap-2 mt-3 text-[11px]">{[['Revenue', money(m.revenue, true)], ['Expenses', money(m.expenses, true)], ['Pending', money(m.pending, true)], ['Tickets', m.openTickets]].map(([l, v]) => <div key={l}><div className="text-ink-400">{l}</div><div className="font-semibold text-ink-800 text-[12.5px]">{v}</div></div>)}</div>
          </button>))}
      </div>
    </div>
  );
}

function BuildingsFloors() {
  const [sub, setSub] = useState('buildings');
  return (
    <div className="space-y-2.5">
      <div className="inline-flex bg-white border border-slate-200 rounded-lg p-0.5">{[['buildings', 'Buildings'], ['floors', 'Floors']].map(([id, l]) => <button key={id} onClick={() => setSub(id)} className={`px-3 h-7 rounded-md text-xs font-medium ${sub === id ? 'bg-primary-600 text-white' : 'text-ink-600'}`}>{l}</button>)}</div>
      {sub === 'buildings' ? <CrudPage entityKey="buildings" /> : <CrudPage entityKey="floors" />}
    </div>
  );
}

function PropertyExpenses() {
  const { s, range } = useApp();
  const ex = s.expenses.filter((e) => inRange(e.date, range));
  const byCat = Object.entries(groupBy(ex, (e) => e.category)).map(([name, l]) => ({ name, value: sum(l, (e) => e.amount) })).sort((a, b) => b.value - a.value).slice(0, 8);
  const byProp = s.properties.map((p) => ({ name: p.name.replace('Mishra PG ', ''), full: p.name, amount: sum(ex.filter((e) => e.propertyId === p.id), (e) => e.amount) }));
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5"><ChartCard title="Category-wise Expense" subtitle="Selected date range"><Donut data={byCat} format={(v) => money(v, true)} /></ChartCard><ChartCard title="Property-wise Expense"><ValueBars data={byProp} dataKey="amount" name="Expenses" color={C[1]} /></ChartCard></div>
      <CrudPage entityKey="expenses" />
    </div>
  );
}

function PropertySettings() {
  const { s, can } = useApp(); const dr = useDrawers();
  return (
    <div className="card overflow-x-auto"><table className="w-full"><thead><tr className="bg-slate-50"><th className="th">Property</th><th className="th">Code</th><th className="th">City</th><th className="th text-right">Monthly Budget</th><th className="th">Status</th><th className="th text-right">Actions</th></tr></thead><tbody>
      {s.properties.map((p) => <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50"><td className="td font-medium text-ink-900">{p.name}</td><td className="td font-mono text-[11.5px]">{p.code}</td><td className="td">{p.city}</td><td className="td text-right">{money(p.budget)}</td><td className="td"><StatusBadge value={p.status} /></td>
        <td className="td text-right space-x-1"><button className="btn-outline btn-sm" onClick={() => dr.view('property', p.id)}><Eye className="w-3 h-3" />View</button>{can('edit') && <><button className="btn-outline btn-sm" onClick={() => dr.form('properties', p.id)}><Pencil className="w-3 h-3" />Edit</button><button className={p.status === 'Active' ? 'btn-sm btn bg-rose-50 text-rose-700 border border-rose-200' : 'btn-sm btn-primary'} onClick={() => { db.update('properties', p.id, { status: p.status === 'Active' ? 'Inactive' : 'Active' }); toast.success(`${p.name} ${p.status === 'Active' ? 'deactivated' : 'activated'}`); }}><Power className="w-3 h-3" />{p.status === 'Active' ? 'Deactivate' : 'Activate'}</button></>}</td></tr>)}
    </tbody></table></div>
  );
}

export default function Properties() {
  const { s } = useApp();
  return <TabbedPage title="Properties" subtitle="Register, compare and manage every PG property" tabs={[
    { id: 'all', label: 'All Properties', count: s.properties.length, render: () => <CrudPage entityKey="properties" addLabel="Add Property" /> },
    { id: 'overview', label: 'Property Overview', render: () => <Overview /> },
    { id: 'buildings', label: 'Buildings & Floors', render: () => <BuildingsFloors /> },
    { id: 'documents', label: 'Property Documents', render: () => <CrudPage entityKey="propertyDocuments" /> },
    { id: 'expenses', label: 'Property Expenses', render: () => <PropertyExpenses /> },
    { id: 'settings', label: 'Property Settings', render: () => <PropertySettings /> },
  ]} />;
}
