import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import TabbedPage from '../components/common/TabbedPage';
import CrudPage from '../components/common/CrudPage';
import SearchBar from '../components/common/SearchBar';
import StatusBadge from '../components/common/StatusBadge';
import { ChartCard, PctBars, Donut, C } from '../components/dashboard/charts';
import { useApp } from '../context/AppContext';
import { useDrawers } from '../context/DrawerContext';
import { roomStats } from '../services/selectors';
import { occupancyByFloor } from '../services/propertyService';
import { saveRoom } from '../services/roomService';
import { OPTS } from '../config/entities';
import { money, pct, cx } from '../utils/format';

const BED = { Available: 'bg-emerald-500', Occupied: 'bg-violet-500', Reserved: 'bg-sky-500', 'Under Maintenance': 'bg-amber-500', Blocked: 'bg-rose-500' };
const ROOMC = { Available: 'border-emerald-200 bg-emerald-50/50', 'Partially Occupied': 'border-violet-200 bg-violet-50/40', 'Fully Occupied': 'border-slate-200 bg-slate-50', Reserved: 'border-sky-200 bg-sky-50/50', 'Under Maintenance': 'border-amber-200 bg-amber-50/50', Blocked: 'border-rose-200 bg-rose-50/50' };

function Availability() {
  const { s, idx, can } = useApp(); const dr = useDrawers();
  const [q, setQ] = useState(''); const [f, setF] = useState('all');
  const groups = useMemo(() => {
    const g = {};
    s.rooms.forEach((r) => {
      const st = roomStats(r, idx);
      if (q && !`${r.number} ${r.type} ${idx.pname(r.propertyId)}`.toLowerCase().includes(q.toLowerCase())) return;
      if (f === 'free' && !st.available) return; if (f === 'full' && st.status !== 'Fully Occupied') return; if (f === 'vacant' && st.occupied) return; if (f === 'issue' && !(st.maintenance || st.blocked)) return;
      (g[r.propertyId] ||= []).push({ r, st });
    });
    return Object.entries(g);
  }, [s.rooms, idx, q, f, s.beds]);
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <SearchBar value={q} onChange={setQ} placeholder="Search room / property…" className="w-56" />
        <div className="flex gap-1 bg-white border border-slate-200 rounded-lg p-0.5">{[['all', 'All'], ['free', 'Has free beds'], ['vacant', 'Fully vacant'], ['full', 'Full'], ['issue', 'Maint./Blocked']].map(([id, l]) => <button key={id} onClick={() => setF(id)} className={cx('px-2.5 h-7 rounded-md text-xs font-medium', f === id ? 'bg-primary-600 text-white' : 'text-ink-600 hover:bg-slate-100')}>{l}</button>)}</div>
        <div className="flex flex-wrap gap-3 text-[11.5px] text-ink-600 ml-auto">{Object.entries(BED).map(([k, c]) => <span key={k} className="inline-flex items-center gap-1"><i className={cx('w-2.5 h-2.5 rounded-sm', c)} />{k}</span>)}</div>
      </div>
      {!groups.length && <div className="card p-10 text-center text-ink-400">No rooms match.</div>}
      {groups.map(([pid, list]) => (
        <section key={pid}>
          <h3 className="text-[13px] font-semibold text-ink-800 mb-2">{idx.pname(pid)} <span className="text-ink-400 font-normal">• {list.length} rooms • {list.reduce((a, x) => a + x.st.available, 0)} beds free</span></h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8 gap-2.5">
            {list.map(({ r, st }) => (
              <div key={r.id} className={cx('rounded-xl border p-2.5 cursor-pointer hover:shadow-md transition-shadow bg-white', ROOMC[st.status])} onClick={() => dr.view('room', r.id)}>
                <div className="flex justify-between items-start"><div className="font-bold text-[14px] text-ink-900">{r.number}</div><span className="text-[10px] text-ink-500">{r.ac}</span></div>
                <div className="text-[10.5px] text-ink-500 truncate">{r.type.replace(' Sharing', '')} • {money(r.rent, true)}</div>
                <div className="flex gap-1 mt-2 flex-wrap">{st.beds.map((b) => <button key={b.id} title={`Bed ${b.number} – ${b.status}${b.tenantId ? ' – ' + idx.tname(b.tenantId) : ''}`} onClick={(e) => { e.stopPropagation(); dr.view('bed', b.id); }} className={cx('w-6 h-6 rounded-md text-[9.5px] font-bold text-white hover:scale-110 transition-transform', BED[b.status])}>{b.number.split('-')[1]}</button>)}</div>
                <div className="text-[10.5px] mt-1.5 font-medium text-ink-600">{st.available > 0 ? <span className="text-emerald-700">{st.available} free</span> : st.status}</div>
              </div>))}
          </div>
        </section>))}
    </div>
  );
}

function OccupancyOverview() {
  const { s, state, idx, scopeKey } = useApp();
  const rows = s.properties.map((p) => { const b = s.beds.filter((x) => x.propertyId === p.id); const c = (st) => b.filter((x) => x.status === st).length; return { p, total: b.length, occ: c('Occupied'), res: c('Reserved'), av: c('Available'), mt: c('Under Maintenance'), bl: c('Blocked') }; });
  const dist = ['Occupied', 'Available', 'Reserved', 'Under Maintenance', 'Blocked'].map((n) => ({ name: n, value: s.beds.filter((b) => b.status === n).length })).filter((x) => x.value);
  const floors = occupancyByFloor(s, 'all').map((r) => ({ name: r.name.split('•')[1]?.trim() || r.name, full: r.name, occupancy: r.total ? +((r.occupied / r.total) * 100).toFixed(1) : 0 })).slice(0, 18);
  return (
    <div className="space-y-2.5">
      <div className="grid lg:grid-cols-3 gap-2.5"><ChartCard title="Bed Status Distribution"><Donut data={dist} colors={[C[6], C[2], C[0], C[3], C[7]]} /></ChartCard><ChartCard className="lg:col-span-2" title="Floor-wise Occupancy" subtitle="Occupied beds %"><PctBars data={floors} /></ChartCard></div>
      <div className="card overflow-x-auto"><table className="w-full"><thead><tr className="bg-slate-50"><th className="th">Property</th>{['Beds', 'Occupied', 'Reserved', 'Available', 'Maint.', 'Blocked'].map((h) => <th key={h} className="th text-right">{h}</th>)}<th className="th">Occupancy</th></tr></thead><tbody>
        {rows.map((r) => <tr key={r.p.id} className="border-t border-slate-100"><td className="td font-medium text-ink-900">{r.p.name}</td>{[r.total, r.occ, r.res, r.av, r.mt, r.bl].map((v, i) => <td key={i} className="td text-right tabular-nums">{v}</td>)}<td className="td"><div className="flex items-center gap-2"><div className="w-28 h-1.5 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-primary-500" style={{ width: `${r.total ? (r.occ / r.total) * 100 : 0}%` }} /></div>{pct(r.total ? (r.occ / r.total) * 100 : 0, 1)}</div></td></tr>)}
      </tbody></table></div>
    </div>
  );
}

function Pricing() {
  const { state } = useApp();
  const cols = null;
  return <CrudPage entityKey="rooms" extraFilters={[{ key: 'type', label: 'Room Type', options: OPTS.roomType }]} hideAdd bulkActions={[{ label: 'Set rent per bed…', run: (ids, done) => { const v = window.prompt(`New monthly rent per bed for ${ids.length} room(s) (₹):`); if (!v) return; const n = Number(v); if (!(n > 0)) return toast.error('Enter a valid amount'); try { ids.forEach((id) => { const r = state.rooms.find((x) => x.id === id); saveRoom({ ...r, rent: n, deposit: n * 2 }, id); }); toast.success(`Rent updated for ${ids.length} rooms (occupied tenants keep their agreed rent)`); done(); } catch (e) { toast.error(e.message); } } }]} exportName="room-pricing" />;
}

export default function Rooms() {
  const { s } = useApp();
  return <TabbedPage title="Rooms & Occupancy" subtitle="Bed-level inventory – occupancy is always calculated from individual beds" tabs={[
    { id: 'register', label: 'Room Register', count: s.rooms.length, render: () => <CrudPage entityKey="rooms" extraFilters={[{ key: 'type', label: 'Type', options: OPTS.roomType }, { key: 'ac', label: 'AC', options: ['AC', 'Non-AC'], className: 'w-28' }]} /> },
    { id: 'beds', label: 'Bed Management', count: s.beds.length, render: () => <CrudPage entityKey="beds" /> },
    { id: 'availability', label: 'Room Availability', render: () => <Availability /> },
    { id: 'occupancy', label: 'Occupancy Overview', render: () => <OccupancyOverview /> },
    { id: 'categories', label: 'Room Categories', render: () => <CrudPage entityKey="roomTypes" /> },
    { id: 'pricing', label: 'Room Pricing', render: () => <Pricing /> },
    { id: 'history', label: 'Allocation History', render: () => <div className="space-y-5"><CrudPage entityKey="allocations" /><div><div className="font-semibold text-ink-800 mb-2">Transfer History</div><CrudPage entityKey="transfers" /></div></div> },
  ]} />;
}
