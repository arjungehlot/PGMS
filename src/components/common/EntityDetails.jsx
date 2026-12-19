import { useMemo, useState } from 'react';
import { Snowflake, Fan, ShowerHead, Sun, Sofa, Pencil, IndianRupee, FilePlus2, ArrowLeftRight, MessageSquareWarning, LogOut, Printer, UserCheck, BedDouble, Wrench, Trash2, Ban, CheckCircle2, Play, PauseCircle, Lock, Unlock, Undo2, UserPlus, Users } from 'lucide-react';
import { toast } from 'sonner';
import RightDrawer from './RightDrawer';
import Tabs from './Tabs';
import StatusBadge from './StatusBadge';
import ActivityTimeline from './ActivityTimeline';
import { Section, InfoGrid, MiniStats, MiniTable, Avatar, HeaderCard, ActionBtn } from './DetailView';
import { useApp } from '../../context/AppContext';
import { useDrawers } from '../../context/DrawerContext';
import { ENTITIES } from '../../config/entities';
import { roomStats, invStatus, tenantOutstanding, tenantAdvance } from '../../services/selectors';
import { propertyMetrics } from '../../services/propertyService';
import { setBedStatus } from '../../services/roomService';
import { setTicketStatus } from '../../services/maintenanceService';
import { releaseBooking, registerFromBooking } from '../../services/allocationService';
import { deleteReceipt } from '../../services/paymentService';
import { depositBalance } from '../../services/depositService';
import { money, fmtDate, sum } from '../../utils/format';
import { today } from '../../utils/dates';
import { db } from '../../services/dataService';

const guard = (fn, ok) => async (...a) => { try { await fn(...a); if (ok) toast.success(ok); } catch (e) { toast.error(e.message); } };
const useAudit = (state, ids) => useMemo(() => state.auditLogs.filter((a) => ids.includes(a.entityId)).sort((x, y) => y.at.localeCompare(x.at)).slice(0, 12), [state.auditLogs, ids.join()]);

function Shell({ rec, title, subtitle, id, onClose, level, badge, footer, children, width = 'lg' }) {
  return <RightDrawer open onClose={onClose} level={level} title={title} subtitle={subtitle} recordId={id} badge={badge} footer={footer} width={width}>{rec ? children : <div className="p-8 text-center text-ink-400">Record not found – it may have been deleted.</div>}</RightDrawer>;
}

// ---------------- Tenant ----------------
export function TenantDetail({ id, onClose, level }) {
  const { state, idx, can } = useApp(); const dr = useDrawers(); const [tab, setTab] = useState('Overview');
  const t = idx.tenant[id]; if (!t) return <Shell rec={null} onClose={onClose} level={level} title="Tenant" />;
  const invoices = state.invoices.filter((i) => i.tenantId === id).sort((a, b) => b.month.localeCompare(a.month));
  const receipts = state.receipts.filter((r) => r.tenantId === id).sort((a, b) => b.date.localeCompare(a.date));
  const tickets = state.maintenanceTickets.filter((x) => x.tenantId === id);
  const docs = state.tenantDocuments.filter((d) => d.tenantId === id);
  const allocs = state.allocations.filter((a) => a.tenantId === id).sort((a, b) => b.fromDate.localeCompare(a.fromDate));
  const dep = state.securityDeposits.find((d) => d.tenantId === id);
  const out = tenantOutstanding(state, id), adv = tenantAdvance(state, id);
  const active = ['Active', 'Notice Period'].includes(t.status);
  const audit = useAudit(state, [id]);
  const room = idx.room[t.roomId];
  return (
    <Shell rec={t} id={t.id} level={level} onClose={onClose} title={t.name} subtitle={`${idx.pname(t.propertyId)}${room ? ` • Room ${room.number} / Bed ${idx.bnum(t.bedId)}` : ''}`} badge={<StatusBadge value={t.status} />}
      footer={<>
        {can('edit') && <ActionBtn icon={Pencil} label="Edit Tenant" onClick={() => dr.form('tenants', id)} />}
        {t.status === 'Registered' && can('checkIn') && <ActionBtn tone="primary" icon={UserCheck} label="Check-in" onClick={() => dr.workflow('checkin', { tenantId: id, propertyId: t.propertyId })} />}
        {active && can('collectRent') && <ActionBtn tone="primary" icon={IndianRupee} label="Collect Rent" onClick={() => dr.workflow('collect', { tenantId: id })} />}
        {active && <ActionBtn icon={FilePlus2} label="Generate Invoice" onClick={() => dr.form('invoices', null, { tenantId: id, baseRent: t.rent })} />}
        {active && <ActionBtn icon={ArrowLeftRight} label="Change Bed" onClick={() => dr.workflow('transfer', { tenantId: id })} />}
        <ActionBtn icon={MessageSquareWarning} label="Record Complaint" onClick={() => dr.form('maintenanceTickets', null, { propertyId: t.propertyId, tenantId: id, roomId: t.roomId, bedId: t.bedId })} />
        {active && can('checkOut') && <ActionBtn tone="danger" icon={LogOut} label="Check Out" onClick={() => dr.workflow('checkout', { tenantId: id })} />}
      </>}>
      <HeaderCard avatar={<Avatar name={t.name} size={36} />} title={t.name} subtitle={`${t.occupation || '—'} • ${t.company || '—'}`} />
      <div className="px-4 pt-3 pb-1"><Tabs size="sm" value={tab} onChange={setTab} tabs={['Overview', 'Room Details', 'Rent & Payments', 'Invoices', 'Complaints', 'Documents', 'Activity History']} /></div>
      {tab === 'Overview' && <>
        <Section title="Summary"><MiniStats items={[['Monthly Rent', money(t.rent), 'teal'], ['Security Deposit', money(t.deposit), 'blue'], ['Outstanding', money(out), out > 0 ? 'rose' : 'green'], ['Advance Balance', money(adv), 'violet']]} /></Section>
        <Section title="Tenant Profile"><InfoGrid items={[['Tenant ID', t.id], ['Gender', t.gender], ['Mobile', t.mobile], ['Alternate', t.altMobile], ['Email', t.email, null, 2], ['Date of Birth', t.dob, 'date'], ['Joining Date', t.joiningDate, 'date'], ['Property', idx.pname(t.propertyId)], ['Room / Bed', room ? `${room.number} / ${idx.bnum(t.bedId)}` : '—'], ['Expected Check-out', t.expectedCheckout, 'date'], ['Check-out Date', t.checkoutDate, 'date']]} /></Section>
        <Section title="Guardian & Emergency"><InfoGrid items={[['Guardian', t.guardianName], ['Guardian Mobile', t.guardianMobile], ['Emergency Contact', t.emergencyContact], ['ID Proof', `${t.idType} • ${t.idNumber}`], ['Permanent Address', t.permanentAddress, null, 2], ['City / State', `${t.city || ''} ${t.state || ''}`]]} /></Section>
      </>}
      {tab === 'Room Details' && <>
        <Section title="Current Allocation">{room ? <InfoGrid items={[['Property', idx.pname(t.propertyId)], ['Building', idx.building[room.buildingId]?.name], ['Floor', idx.floor[room.floorId]?.name], ['Room', room.number], ['Room Type', room.type], ['Bed', idx.bnum(t.bedId)], ['AC', room.ac], ['Bathroom', room.bathroom]]} /> : <div className="text-xs text-ink-400">No active allocation.</div>}
          {room && <button className="btn-outline btn-sm mt-3" onClick={() => dr.view('room', room.id)}><BedDouble className="w-3.5 h-3.5" />Open room</button>}</Section>
        <Section title="Allocation History"><MiniTable rows={allocs} columns={[{ header: 'Room', render: (r) => idx.rnum(r.roomId) }, { header: 'Bed', render: (r) => idx.bnum(r.bedId) }, { header: 'From', key: 'fromDate', type: 'date' }, { header: 'To', key: 'toDate', type: 'date' }, { header: 'Rent', key: 'rent', type: 'money', right: true }, { header: 'Type', key: 'type', type: 'badge' }]} /></Section>
      </>}
      {tab === 'Rent & Payments' && <>
        <Section title="Rent Summary"><MiniStats items={[['Total Billed', money(sum(invoices, (i) => i.total)), 'slate'], ['Total Paid', money(sum(receipts, (r) => r.amount)), 'green'], ['Outstanding', money(out), 'rose'], ['Deposit Balance', money(dep ? depositBalance(dep) : 0), 'blue']]} /></Section>
        <Section title="Payment History"><MiniTable rows={receipts} onRowClick={(r) => dr.view('receipt', r.id)} columns={[{ header: 'Receipt', key: 'number', type: 'mono' }, { header: 'Date', key: 'date', type: 'date' }, { header: 'Amount', key: 'amount', type: 'money', right: true }, { header: 'Mode', key: 'mode' }, { header: 'Type', key: 'type', type: 'badge' }]} empty="No payments yet" /></Section>
        <Section title="Security Deposit">{dep ? <InfoGrid items={[['Deposit', money(dep.amount)], ['Deductions', money(dep.deductions)], ['Refunded', money(dep.refunded)], ['Balance', money(depositBalance(dep))], ['Status', dep.status, 'badge']]} /> : <div className="text-xs text-ink-400">No deposit recorded.</div>}</Section>
      </>}
      {tab === 'Invoices' && <Section title="Invoices"><MiniTable rows={invoices} onRowClick={(r) => dr.view('invoice', r.id)} columns={[{ header: 'Invoice', key: 'number', type: 'mono' }, { header: 'Month', key: 'month' }, { header: 'Total', key: 'total', type: 'money', right: true }, { header: 'Paid', key: 'paid', type: 'money', right: true }, { header: 'Due', key: 'outstanding', type: 'money', right: true }, { header: 'Status', render: (r) => <StatusBadge value={invStatus(r)} /> }]} empty="No invoices generated" /></Section>}
      {tab === 'Complaints' && <Section title="Complaints" action={<button className="btn-outline btn-sm" onClick={() => dr.form('maintenanceTickets', null, { propertyId: t.propertyId, tenantId: id, roomId: t.roomId })}>+ New</button>}><MiniTable rows={tickets} onRowClick={(r) => dr.view('ticket', r.id)} columns={[{ header: 'Ticket', key: 'id', type: 'mono' }, { header: 'Category', key: 'category' }, { header: 'Priority', key: 'priority', type: 'badge' }, { header: 'Reported', key: 'reportedDate', type: 'date' }, { header: 'Status', key: 'status', type: 'badge' }]} empty="No complaints recorded" /></Section>}
      {tab === 'Documents' && <Section title="Documents" action={<button className="btn-outline btn-sm" onClick={() => dr.form('tenantDocuments', null, { tenantId: id })}>+ Add</button>}><MiniTable rows={docs} columns={[{ header: 'Type', key: 'type' }, { header: 'Number', key: 'number' }, { header: 'Uploaded', key: 'uploadedOn', type: 'date' }, { header: 'Status', key: 'status', type: 'badge' }]} empty="No documents" /></Section>}
      {tab === 'Activity History' && <Section title="Activity"><ActivityTimeline items={[...audit, ...allocs.map((a) => ({ id: a.id, title: `${a.type} – Room ${idx.rnum(a.roomId)} / ${idx.bnum(a.bedId)}`, meta: fmtDate(a.fromDate) }))]} /></Section>}
    </Shell>
  );
}

// ---------------- Property ----------------
export function PropertyDetail({ id, onClose, level }) {
  const { state, idx, can } = useApp(); const dr = useDrawers(); const [tab, setTab] = useState('Overview');
  const p = idx.property[id]; if (!p) return <Shell rec={null} onClose={onClose} level={level} title="Property" />;
  const m = propertyMetrics(state, id, null);
  const rooms = state.rooms.filter((r) => r.propertyId === id);
  const exp = state.expenses.filter((e) => e.propertyId === id);
  const tickets = state.maintenanceTickets.filter((t) => t.propertyId === id);
  const emps = state.employees.filter((e) => e.propertyIds.includes(id));
  const docs = state.propertyDocuments.filter((d) => d.propertyId === id);
  const tenants = state.tenants.filter((t) => t.propertyId === id && ['Active', 'Notice Period'].includes(t.status));
  const expCat = Object.entries(exp.reduce((a, e) => ({ ...a, [e.category]: (a[e.category] || 0) + e.amount }), {})).sort((a, b) => b[1] - a[1]);
  const audit = useAudit(state, [id]);
  return (
    <Shell rec={p} id={p.id} level={level} onClose={onClose} title={p.name} subtitle={`${p.type} • ${p.city}, ${p.state}`} badge={<StatusBadge value={p.status} />} width="xl"
      footer={<>{can('edit') && <ActionBtn icon={Pencil} label="Edit Property" onClick={() => dr.form('properties', id)} />}<ActionBtn icon={BedDouble} label="Add Room" onClick={() => dr.form('rooms', null, { propertyId: id, buildingId: state.buildings.find((b) => b.propertyId === id)?.id })} />
        {can('edit') && <ActionBtn tone={p.status === 'Active' ? 'danger' : 'primary'} icon={p.status === 'Active' ? Ban : CheckCircle2} label={p.status === 'Active' ? 'Deactivate' : 'Activate'} onClick={guard(() => db.update('properties', id, { status: p.status === 'Active' ? 'Inactive' : 'Active' }), 'Property status updated')} />}</>}>
      <HeaderCard avatar={<Avatar name={p.name} size={36} tone="blue" />} title={p.name} subtitle={`${p.address}, ${p.city} – ${p.pin}`} />
      <div className="px-4 pt-3 pb-1"><Tabs size="sm" value={tab} onChange={setTab} tabs={['Overview', 'Occupancy', 'Rooms', 'Tenants', 'Revenue', 'Expenses', 'Maintenance', 'Employees', 'Documents', 'Activity']} /></div>
      {tab === 'Overview' && <>
        <Section title="Key Metrics"><MiniStats items={[['Occupancy', `${m.occupancy.toFixed(1)}%`, 'teal'], ['Active Tenants', m.activeTenants, 'blue'], ['Pending Rent', money(m.pending, true), 'rose'], ['Open Tickets', m.openTickets, 'amber']]} /></Section>
        <Section title="Property Information"><InfoGrid items={[['Property ID', p.id], ['Code', p.code], ['Type', p.type], ['Opening Date', p.openingDate, 'date'], ['Owner', p.ownerName], ['Contact Person', p.contactPerson], ['Mobile', p.mobile], ['Email', p.email], ['Buildings', state.buildings.filter((b) => b.propertyId === id).length], ['Floors', state.floors.filter((f) => f.propertyId === id).length], ['Rooms', m.rooms], ['Beds', m.beds], ['Monthly Budget', money(p.budget)], ['Address', `${p.address}, ${p.city}`, null, 2], ['Description', p.description, null, 2]]} /></Section>
      </>}
      {tab === 'Occupancy' && <Section title="Bed Status"><MiniStats items={[['Total Beds', m.beds, 'slate'], ['Occupied', m.occupied, 'violet'], ['Available', m.available, 'green'], ['Reserved', m.reserved, 'blue'], ['Maintenance', m.maintenanceBeds, 'amber'], ['Blocked', m.blocked, 'rose']]} /></Section>}
      {tab === 'Rooms' && <Section title={`Rooms (${rooms.length})`}><MiniTable rows={rooms} onRowClick={(r) => dr.view('room', r.id)} columns={[{ header: 'Room', key: 'number' }, { header: 'Type', key: 'type' }, { header: 'Occ.', render: (r) => { const s = roomStats(r, idx); return `${s.occupied}/${s.total}`; } }, { header: 'Rent', key: 'rent', type: 'money', right: true }, { header: 'Status', render: (r) => <StatusBadge value={roomStats(r, idx).status} /> }]} /></Section>}
      {tab === 'Tenants' && <Section title={`Active Tenants (${tenants.length})`}><MiniTable rows={tenants} onRowClick={(r) => dr.view('tenant', r.id)} columns={[{ header: 'Tenant', key: 'name' }, { header: 'Room', render: (r) => idx.rnum(r.roomId) }, { header: 'Rent', key: 'rent', type: 'money', right: true }, { header: 'Pending', render: (r) => money(tenantOutstanding(state, r.id)), right: true }]} /></Section>}
      {tab === 'Revenue' && <Section title="Revenue Summary"><MiniStats items={[['Rent Collected', money(m.rentCollected, true), 'green'], ['Other Income', money(sum(state.income.filter((i) => i.propertyId === id), (i) => i.amount), true), 'blue'], ['Pending', money(m.pending, true), 'rose'], ['Overdue', money(m.overdue, true), 'amber']]} /></Section>}
      {tab === 'Expenses' && <Section title="Expense Summary"><MiniStats items={[['Total Expenses', money(sum(exp, (e) => e.amount), true), 'rose'], ['Entries', exp.length, 'slate'], ['Monthly Budget', money(p.budget, true), 'blue'], ['Surplus', money(m.revenue - sum(exp, (e) => e.amount), true), 'green']]} /><div className="mt-3"><MiniTable rows={expCat.map(([c, a]) => ({ c, a }))} columns={[{ header: 'Category', key: 'c' }, { header: 'Amount', key: 'a', type: 'money', right: true }]} /></div></Section>}
      {tab === 'Maintenance' && <Section title={`Tickets (${tickets.length})`}><MiniTable rows={tickets.slice(0, 15)} onRowClick={(r) => dr.view('ticket', r.id)} columns={[{ header: 'Ticket', key: 'id', type: 'mono' }, { header: 'Category', key: 'category' }, { header: 'Priority', key: 'priority', type: 'badge' }, { header: 'Status', key: 'status', type: 'badge' }]} /></Section>}
      {tab === 'Employees' && <Section title={`Employees (${emps.length})`}><MiniTable rows={emps} onRowClick={(r) => dr.view('employee', r.id)} columns={[{ header: 'Name', key: 'name' }, { header: 'Designation', key: 'designation' }, { header: 'Mobile', key: 'mobile' }, { header: 'Status', key: 'status', type: 'badge' }]} /></Section>}
      {tab === 'Documents' && <Section title="Property Documents" action={<button className="btn-outline btn-sm" onClick={() => dr.form('propertyDocuments', null, { propertyId: id })}>+ Add</button>}><MiniTable rows={docs} columns={[{ header: 'Document', key: 'name' }, { header: 'Number', key: 'number' }, { header: 'Expires', key: 'expiryDate', type: 'date' }, { header: 'Status', render: (r) => <StatusBadge value={r.expiryDate < today() ? 'Expired' : 'Valid'} /> }]} /></Section>}
      {tab === 'Activity' && <Section title="Activity Timeline"><ActivityTimeline items={audit} /></Section>}
    </Shell>
  );
}

// ---------------- Room ----------------
const Chip = ({ icon: Icon, children, tone = 'slate' }) => <span className={`inline-flex items-center gap-1 h-6 px-2 rounded-full text-[11px] font-medium border ${{ slate: 'bg-white border-slate-200 text-ink-700', teal: 'bg-teal-50 border-teal-100 text-teal-700', sky: 'bg-sky-50 border-sky-100 text-sky-700', amber: 'bg-amber-50 border-amber-100 text-amber-700', violet: 'bg-violet-50 border-violet-100 text-violet-700' }[tone]}`}>{Icon && <Icon className="w-3 h-3" />}{children}</span>;
function Ring({ pct, size = 64, color = '#0d9488', label }) {
  const r = (size - 8) / 2, c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90"><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth="6" /><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} /></svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none"><span className="text-[14px] font-bold text-ink-900">{Math.round(pct)}%</span>{label && <span className="text-[9px] text-ink-400 mt-0.5">{label}</span>}</div>
    </div>
  );
}
export function RoomDetail({ id, onClose, level }) {
  const { state, idx, can } = useApp(); const dr = useDrawers();
  const r = idx.room[id]; if (!r) return <Shell rec={null} onClose={onClose} level={level} title="Room" />;
  const st = roomStats(r, idx);
  const BED = { Available: ['#10b981', 'bg-emerald-50 text-emerald-700 border-emerald-200'], Occupied: ['#7c3aed', 'bg-violet-50 text-violet-700 border-violet-200'], Reserved: ['#0ea5e9', 'bg-sky-50 text-sky-700 border-sky-200'], 'Under Maintenance': ['#f59e0b', 'bg-amber-50 text-amber-700 border-amber-200'], Blocked: ['#f43f5e', 'bg-rose-50 text-rose-700 border-rose-200'] };
  const occPct = st.total ? (st.occupied / st.total) * 100 : 0;
  const earning = sum(st.beds.filter((b) => b.status === 'Occupied'), (b) => b.rent), potential = sum(st.beds, (b) => b.rent);
  const tickets = state.maintenanceTickets.filter((t) => t.roomId === id).sort((a, b) => b.reportedDate.localeCompare(a.reportedDate)).slice(0, 4);
  const fac = Array.isArray(r.facilities) ? r.facilities : String(r.facilities || '').split(',').map((x) => x.trim()).filter(Boolean);
  const audit = useAudit(state, [id]);
  return (
    <Shell rec={r} id={r.id} level={level} onClose={onClose} title={`Room ${r.number}`} subtitle={`${idx.pname(r.propertyId)} • ${idx.building[r.buildingId]?.name} • ${idx.floor[r.floorId]?.name}`} badge={<StatusBadge value={st.status} />}
      footer={can('edit') && <ActionBtn icon={Pencil} label="Edit Room" onClick={() => dr.form('rooms', id)} />}>
      <div className="px-4 py-3 bg-gradient-to-br from-primary-50 via-white to-sky-50 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-teal-700 text-white flex flex-col items-center justify-center shadow-md shrink-0"><BedDouble className="w-4 h-4 opacity-80" /><span className="text-[13px] font-bold leading-none mt-0.5">{r.number}</span></div>
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-bold text-ink-900 leading-tight">{r.type}</div>
            <div className="text-[11.5px] text-ink-500 mt-0.5">{r.capacity} bed{r.capacity > 1 ? 's' : ''} • {idx.building[r.buildingId]?.name} • {idx.floor[r.floorId]?.name}</div>
          </div>
          <Ring pct={occPct} label="occupied" color={occPct >= 100 ? '#7c3aed' : occPct > 0 ? '#0d9488' : '#94a3b8'} />
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5"><Chip icon={r.ac === 'AC' ? Snowflake : Fan} tone={r.ac === 'AC' ? 'sky' : 'slate'}>{r.ac}</Chip><Chip icon={ShowerHead}>{r.bathroom} bath</Chip>{r.balcony === 'Yes' && <Chip icon={Sun} tone="amber">Balcony</Chip>}<Chip icon={Sofa} tone="violet">{r.furnishing}</Chip></div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mt-3">
          {[['Rent / Bed', money(r.rent), 'text-ink-900'], ['Deposit', money(r.deposit), 'text-ink-900'], ['Earning / mo', money(earning), 'text-emerald-600'], ['Potential / mo', money(potential), 'text-primary-700']].map(([l, v, c]) => <div key={l} className="rounded-lg bg-white/90 border border-slate-200/80 px-2.5 py-1.5"><div className="text-[10px] uppercase tracking-wide text-ink-400">{l}</div><div className={`text-[14px] font-bold ${c}`}>{v}</div></div>)}
        </div>
      </div>
      <Section title={`Beds (${st.occupied}/${st.total} occupied)`}><div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {st.beds.map((b) => { const [col, cls] = BED[b.status] || BED.Available; const tn = b.tenantId ? idx.tname(b.tenantId) : null; return (
          <button key={b.id} onClick={() => dr.view('bed', b.id)} className="text-left rounded-xl border border-slate-200 bg-white p-2.5 hover:shadow-md hover:border-slate-300 transition-all relative overflow-hidden">
            <span className="absolute left-0 top-0 bottom-0 w-1" style={{ background: col }} />
            <div className="flex items-center gap-2.5 pl-1">
              {tn ? <Avatar name={tn} size={32} tone="violet" /> : <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center shrink-0"><BedDouble className="w-4 h-4" /></div>}
              <div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-1"><span className="font-bold text-[12.5px] text-ink-900">Bed {b.number}</span><span className={`text-[9.5px] font-semibold uppercase px-1.5 py-px rounded-full border ${cls}`}>{b.status}</span></div>
                <div className="text-[11.5px] text-ink-600 truncate">{tn || 'Vacant'} <span className="text-ink-400">• {money(b.rent)}/mo</span></div></div>
            </div>
            {b.status === 'Available' && can('checkIn') && <span onClick={(e) => { e.stopPropagation(); dr.workflow('checkin', { propertyId: r.propertyId, roomId: r.id, bedId: b.id }); }} className="inline-flex items-center gap-1 mt-1.5 ml-1 text-[11px] font-semibold text-primary-700 hover:underline"><UserPlus className="w-3 h-3" />Quick allocate</span>}
          </button>); })}
      </div></Section>
      <Section title="Amenities"><div className="flex flex-wrap gap-1.5">{fac.length ? fac.map((f) => <Chip key={f} icon={CheckCircle2} tone="teal">{f}</Chip>) : <span className="text-xs text-ink-400">None listed</span>}</div>{r.description && <p className="mt-2.5 text-[12px] text-ink-600 leading-relaxed bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">{r.description}</p>}</Section>
      <Section title="Room Details"><InfoGrid items={[['Room No.', r.number], ['Type', r.type], ['Capacity', `${r.capacity} bed${r.capacity > 1 ? 's' : ''}`], ['Building', idx.building[r.buildingId]?.name], ['Floor', idx.floor[r.floorId]?.name], ['Status', st.status]]} /></Section>
      <Section title="Recent Complaints">{tickets.length ? <MiniTable rows={tickets} onRowClick={(t) => dr.view('ticket', t.id)} columns={[{ header: 'Issue', render: (t) => t.category }, { header: 'Priority', render: (t) => <StatusBadge value={t.priority} /> }, { header: 'Status', render: (t) => <StatusBadge value={t.status} /> }, { header: 'Reported', type: 'date', key: 'reportedDate' }]} /> : <div className="text-xs text-ink-400">No complaints for this room</div>}</Section>
      <Section title="Activity"><ActivityTimeline items={audit} /></Section>
    </Shell>
  );
}

// ---------------- Bed ----------------
export function BedDetail({ id, onClose, level }) {
  const { state, idx, can } = useApp(); const dr = useDrawers();
  const b = idx.bed[id]; if (!b) return <Shell rec={null} onClose={onClose} level={level} title="Bed" />;
  const t = b.tenantId ? idx.tenant[b.tenantId] : null;
  const hist = state.allocations.filter((a) => a.bedId === id).sort((x, y) => y.fromDate.localeCompare(x.fromDate));
  const booking = state.bookings.find((x) => x.bedId === id && ['Reserved', 'Confirmed'].includes(x.status));
  const set = (s) => guard(() => setBedStatus(id, s), `Bed set to ${s}`);
  return (
    <Shell rec={b} id={b.id} level={level} onClose={onClose} title={`Bed ${b.number}`} subtitle={`${idx.pname(b.propertyId)} • Room ${idx.rnum(b.roomId)}`} badge={<StatusBadge value={b.status} />}
      footer={<>
        {b.status === 'Available' && can('checkIn') && <ActionBtn tone="primary" icon={UserPlus} label="Allocate Tenant" onClick={() => dr.workflow('checkin', { propertyId: b.propertyId, roomId: b.roomId, bedId: id })} />}
        {b.status === 'Available' && <ActionBtn icon={Lock} label="Reserve" onClick={() => dr.form('bookings', null, { propertyId: b.propertyId, roomId: b.roomId, bedId: id, status: 'Reserved', rent: b.rent, deposit: b.deposit })} />}
        {['Available', 'Reserved'].includes(b.status) && <ActionBtn icon={Ban} label="Block" onClick={set('Blocked')} />}
        {['Available', 'Reserved'].includes(b.status) && <ActionBtn icon={Wrench} label="Maintenance" onClick={set('Under Maintenance')} />}
        {['Blocked', 'Under Maintenance', 'Reserved'].includes(b.status) && <ActionBtn icon={Unlock} label="Mark Available" onClick={set('Available')} />}
        {can('edit') && <ActionBtn icon={Pencil} label="Edit" onClick={() => dr.form('beds', id)} />}
      </>}>
      <Section title="Bed Details"><MiniStats items={[['Monthly Rent', money(b.rent), 'teal'], ['Deposit', money(b.deposit), 'blue'], ['Status', b.status, 'violet'], ['Room', idx.rnum(b.roomId), 'slate']]} /></Section>
      <Section title="Current Tenant">{t ? <button onClick={() => dr.view('tenant', t.id)} className="flex items-center gap-3 w-full text-left p-2.5 rounded-xl border border-slate-200 hover:bg-primary-50/40"><Avatar name={t.name} size={38} /><div><div className="font-semibold text-ink-900">{t.name}</div><div className="text-xs text-ink-500">{t.mobile} • since {fmtDate(t.joiningDate)}</div></div></button> : booking ? <div className="text-xs text-ink-600">Reserved for <b>{booking.name}</b> ({booking.mobile}) – check-in {fmtDate(booking.expectedCheckin)}</div> : <div className="text-xs text-ink-400">No tenant assigned.</div>}</Section>
      <Section title="Allocation History"><MiniTable rows={hist} columns={[{ header: 'Tenant', render: (r) => idx.tname(r.tenantId) }, { header: 'From', key: 'fromDate', type: 'date' }, { header: 'To', key: 'toDate', type: 'date' }, { header: 'Rent', key: 'rent', type: 'money', right: true }, { header: 'Status', key: 'status', type: 'badge' }]} empty="Never allocated" onRowClick={(r) => dr.view('tenant', r.tenantId)} /></Section>
    </Shell>
  );
}

// ---------------- Invoice / Receipt ----------------
export function InvoiceDetail({ id, onClose, level }) {
  const { state, idx, can } = useApp(); const dr = useDrawers();
  const i = idx.invoice[id]; if (!i) return <Shell rec={null} onClose={onClose} level={level} title="Invoice" />;
  const rcps = state.receipts.filter((r) => (r.invoiceIds || []).includes(id));
  const lines = [['Base Rent', i.baseRent], ['Electricity', i.electricity], ['Water', i.water], ['Food / Mess', i.food], ['Laundry', i.laundry], ['Maintenance', i.maintenance], ['Other Charges', i.other], ['Discount', -i.discount]].filter(([, v]) => v);
  return (
    <Shell rec={i} id={i.number} level={level} onClose={onClose} title={`Invoice ${i.month}`} subtitle={`${idx.tname(i.tenantId)} • ${idx.pname(i.propertyId)}`} badge={<StatusBadge value={invStatus(i)} />}
      footer={<><ActionBtn icon={Printer} label="Print / PDF" onClick={() => dr.doc('invoice', { id })} />{can('edit') && <ActionBtn icon={Pencil} label="Edit" onClick={() => dr.form('invoices', id)} />}{i.outstanding > 0 && can('collectRent') && <ActionBtn tone="primary" icon={IndianRupee} label="Collect Payment" onClick={() => dr.workflow('collect', { tenantId: i.tenantId, invoiceId: id })} />}</>}>
      <Section title="Summary"><MiniStats items={[['Total', money(i.total), 'slate'], ['Paid', money(i.paid), 'green'], ['Outstanding', money(i.outstanding), i.outstanding ? 'rose' : 'green'], ['Due Date', fmtDate(i.dueDate, 'dd MMM'), 'amber']]} /></Section>
      <Section title="Charge Breakdown"><div className="border border-slate-200 rounded-lg divide-y divide-slate-100">{lines.map(([l, v]) => <div key={l} className="flex justify-between px-3 py-1.5 text-[12.5px]"><span className="text-ink-600">{l}</span><span className={v < 0 ? 'text-emerald-600' : ''}>{money(v)}</span></div>)}<div className="flex justify-between px-3 py-2 font-bold bg-slate-50 rounded-b-lg"><span>Total</span><span>{money(i.total)}</span></div></div></Section>
      <Section title="Invoice Details"><InfoGrid items={[['Invoice Number', i.number], ['Tenant', idx.tname(i.tenantId)], ['Room / Bed', `${idx.rnum(i.roomId)} / ${idx.bnum(i.bedId)}`], ['Billing Period', `${fmtDate(i.billingStart)} – ${fmtDate(i.billingEnd)}`], ['Generated', i.generatedOn, 'date'], ['Prorated', i.prorated ? 'Yes' : 'No'], ['Previous Dues', money(i.previousBalance)]]} /></Section>
      <Section title="Payments"><MiniTable rows={rcps} onRowClick={(r) => dr.view('receipt', r.id)} columns={[{ header: 'Receipt', key: 'number', type: 'mono' }, { header: 'Date', key: 'date', type: 'date' }, { header: 'Mode', key: 'mode' }, { header: 'Amount', key: 'amount', type: 'money', right: true }]} empty="No payments recorded" /></Section>
    </Shell>
  );
}
export function ReceiptDetail({ id, onClose, level }) {
  const { state, idx, can } = useApp(); const dr = useDrawers();
  const r = state.receipts.find((x) => x.id === id); if (!r) return <Shell rec={null} onClose={onClose} level={level} title="Receipt" />;
  return (
    <Shell rec={r} id={r.number} level={level} onClose={onClose} title={`Receipt ${money(r.amount)}`} subtitle={`${idx.tname(r.tenantId)} • ${idx.pname(r.propertyId)}`} badge={<StatusBadge value={r.type} />}
      footer={<><ActionBtn icon={Printer} label="Print Receipt" onClick={() => dr.doc('receipt', { id })} />{can('delete') && <ActionBtn tone="danger" icon={Undo2} label="Reverse Payment" onClick={guard(() => { if (!window.confirm('Reverse this payment? Invoice balances will be restored.')) return; deleteReceipt(id); onClose(); }, 'Payment reversed')} />}</>}>
      <Section title="Payment"><MiniStats items={[['Amount', money(r.amount), 'green'], ['Mode', r.mode, 'blue'], ['Date', fmtDate(r.date, 'dd MMM'), 'slate'], ['Type', r.type, 'violet']]} /></Section>
      <Section title="Details"><InfoGrid items={[['Receipt Number', r.number], ['Tenant', idx.tname(r.tenantId)], ['Reference', r.reference], ['Collected By', r.collectedBy], ['Invoices', (r.invoiceIds || []).map((x) => idx.invoice[x]?.number).join(', ') || 'Advance payment', null, 2], ['Remarks', r.remarks, null, 2]]} /></Section>
    </Shell>
  );
}

// ---------------- Ticket ----------------
export function TicketDetail({ id, onClose, level }) {
  const { state, idx, can } = useApp(); const dr = useDrawers();
  const t = idx.ticket[id]; if (!t) return <Shell rec={null} onClose={onClose} level={level} title="Ticket" />;
  const hist = state.maintenanceHistory.filter((h) => h.ticketId === id).sort((a, b) => b.id.localeCompare(a.id));
  const done = ['Resolved', 'Closed'].includes(t.status);
  const st = (s) => guard(() => setTicketStatus(id, s), `Ticket marked ${s}`);
  return (
    <Shell rec={t} id={t.id} level={level} onClose={onClose} title={t.category} subtitle={`${idx.pname(t.propertyId)} • Room ${idx.rnum(t.roomId)}`} badge={<><StatusBadge value={t.priority} /><StatusBadge value={t.status} /></>}
      footer={<>{can('edit') && <ActionBtn icon={Pencil} label="Edit" onClick={() => dr.form('maintenanceTickets', id)} />}
        {!done && can('assignMaintenance') && <ActionBtn icon={UserCheck} label="Assign Worker" onClick={() => dr.workflow('assignTicket', { ticketId: id })} />}
        {!done && t.status !== 'In Progress' && <ActionBtn icon={Play} label="Start Work" onClick={st('In Progress')} />}
        {!done && t.status !== 'On Hold' && <ActionBtn icon={PauseCircle} label="Hold" onClick={st('On Hold')} />}
        {!done && <ActionBtn tone="primary" icon={CheckCircle2} label="Resolve" onClick={() => dr.workflow('resolveTicket', { ticketId: id })} />}
        {t.status === 'Resolved' && <ActionBtn tone="primary" icon={CheckCircle2} label="Confirm Closure" onClick={st('Closed')} />}</>}>
      <Section title="Issue"><div className="text-[13px] text-ink-700 leading-relaxed">{t.description}</div></Section>
      <Section title="Details"><InfoGrid items={[['Ticket ID', t.id], ['Tenant', t.tenantId ? idx.tname(t.tenantId) : 'Common area'], ['Reported', t.reportedDate, 'date'], ['Expected Resolution', t.expectedResolution, 'date'], ['Actual Resolution', t.actualResolution, 'date'], ['Assigned Worker', t.assignedWorker ? idx.ename(t.assignedWorker) : 'Unassigned'], ['Cost', money(t.cost)], ['Remarks', t.remarks]]} /></Section>
      <Section title="Work History"><ActivityTimeline items={hist.map((h) => ({ id: h.id, title: h.action, meta: fmtDate(h.date), by: h.by }))} /></Section>
    </Shell>
  );
}

// ---------------- Employee ----------------
export function EmployeeDetail({ id, onClose, level }) {
  const { state, idx, can } = useApp(); const dr = useDrawers();
  const e = idx.employee[id]; if (!e) return <Shell rec={null} onClose={onClose} level={level} title="Employee" />;
  const att = state.employeeAttendance.filter((a) => a.employeeId === id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
  const pay = state.payroll.filter((p) => p.employeeId === id).sort((a, b) => b.month.localeCompare(a.month)).slice(0, 4);
  const tasks = state.tasks.filter((t) => t.employeeId === id);
  const tickets = state.maintenanceTickets.filter((t) => t.assignedWorker === id);
  return (
    <Shell rec={e} id={e.id} level={level} onClose={onClose} title={e.name} subtitle={`${e.designation} • ${e.department}`} badge={<StatusBadge value={e.status} />}
      footer={can('edit') && <ActionBtn icon={Pencil} label="Edit Employee" onClick={() => dr.form('employees', id)} />}>
      <HeaderCard avatar={<Avatar name={e.name} size={36} tone="orange" />} title={e.name} subtitle={e.mobile} />
      <Section title="Summary"><MiniStats items={[['Salary', money(e.salary), 'teal'], ['Properties', e.propertyIds.length, 'blue'], ['Open Tasks', tasks.filter((t) => t.status !== 'Completed').length, 'amber'], ['Tickets', tickets.length, 'violet']]} /></Section>
      <Section title="Profile"><InfoGrid items={[['Joining Date', e.joiningDate, 'date'], ['Salary Type', e.salaryType], ['Mobile', e.mobile], ['Emergency', e.emergencyContact], ['ID Proof', e.idProof], ['Address', e.address], ['Assigned Properties', e.propertyIds.map((p) => idx.pname(p)).join(', '), null, 2]]} /></Section>
      <Section title="Recent Attendance"><MiniTable rows={att} columns={[{ header: 'Date', key: 'date', type: 'date' }, { header: 'In', key: 'checkIn' }, { header: 'Out', key: 'checkOut' }, { header: 'Status', key: 'status', type: 'badge' }]} /></Section>
      <Section title="Salary"><MiniTable rows={pay} columns={[{ header: 'Month', key: 'month' }, { header: 'Net', key: 'net', type: 'money', right: true }, { header: 'Status', key: 'status', type: 'badge' }]} /></Section>
    </Shell>
  );
}

// ---------------- Booking ----------------
export function BookingDetail({ id, onClose, level }) {
  const { state, idx, can } = useApp(); const dr = useDrawers();
  const b = state.bookings.find((x) => x.id === id); if (!b) return <Shell rec={null} onClose={onClose} level={level} title="Booking" />;
  const open = !['Checked In', 'Cancelled', 'Expired'].includes(b.status);
  return (
    <Shell rec={b} id={b.id} level={level} onClose={onClose} title={b.name} subtitle={`${idx.pname(b.propertyId)} • ${b.roomType || 'Any room'}`} badge={<StatusBadge value={b.status} />}
      footer={<>{can('edit') && open && <ActionBtn icon={Pencil} label="Edit" onClick={() => dr.form('bookings', id)} />}
        {open && !b.bedId && <ActionBtn icon={Lock} label="Reserve Bed" onClick={() => dr.workflow('reserveBed', { bookingId: id })} />}
        {open && <ActionBtn tone="primary" icon={UserCheck} label="Proceed to Check-in" onClick={guard(() => { const t = registerFromBooking(id); dr.workflow('checkin', { tenantId: t.id, propertyId: b.propertyId, bookingId: id, roomId: b.roomId, bedId: b.bedId, rent: b.rent, deposit: b.deposit, advance: b.advance }); })} />}
        {open && <ActionBtn tone="danger" icon={Ban} label="Cancel Booking" onClick={guard(() => { releaseBooking(id, 'Cancelled'); }, 'Booking cancelled')} />}</>}>
      <Section title="Pricing"><MiniStats items={[['Monthly Rent', money(b.rent), 'teal'], ['Deposit', money(b.deposit), 'blue'], ['Advance', money(b.advance), 'green'], ['Check-in', fmtDate(b.expectedCheckin, 'dd MMM'), 'amber']]} /></Section>
      <Section title="Booking Details"><InfoGrid items={[['Booking ID', b.id], ['Enquiry Date', b.enquiryDate, 'date'], ['Mobile', b.mobile], ['Property', idx.pname(b.propertyId)], ['Room', b.roomId ? idx.rnum(b.roomId) : '—'], ['Bed', b.bedId ? idx.bnum(b.bedId) : '—'], ['Expected Check-out', b.expectedCheckout, 'date'], ['Assigned To', b.assignedEmployee ? idx.ename(b.assignedEmployee) : '—'], ['Remarks', b.remarks, null, 2]]} /></Section>
    </Shell>
  );
}

// ---------------- Generic (any entity) ----------------
export function GenericDetail({ id, entity, onClose, level }) {
  const { state, idx } = useApp(); const dr = useDrawers(); const { can } = useApp();
  const ent = ENTITIES[entity]; const rec = state[entity]?.find((r) => r.id === id);
  const audit = useAudit(state, [id]);
  if (!rec) return <Shell rec={null} onClose={onClose} level={level} title={ent?.singular || 'Record'} />;
  const cols = ent.columns({ idx, state });
  const statusCol = cols.find((c) => c.key === ent.statusKey);
  const status = statusCol ? (statusCol.accessor ? statusCol.accessor(rec) : rec[ent.statusKey]) : null;
  const display = (f) => {
    const v = rec[f.name]; if (v == null || v === '') return '—';
    if (Array.isArray(v)) return v.map((x) => (f.options && typeof f.options === 'function' ? (f.options({ state, idx, values: rec }).find((o) => o.value === x)?.label || x) : x)).join(', ');
    if (f.type === 'select' && typeof f.options === 'function') return f.options({ state, idx, values: rec }).find((o) => o.value === v)?.label || v;
    if (f.type === 'number') return /rent|amount|deposit|cost|salary|price|budget|basic|allow|deduct|advance|charges/i.test(f.name) ? money(v) : v;
    if (f.type === 'date') return fmtDate(v);
    return String(v);
  };
  const sections = []; ent.fields.forEach((f) => { if (f.section || !sections.length) sections.push({ title: f.section || 'Details', fields: [] }); sections[sections.length - 1].fields.push(f); });
  const heroStats = cols.filter((c) => c.type === 'money').slice(0, 4).map((c, i) => [c.header, money(c.accessor ? c.accessor(rec) : rec[c.key]), ['teal', 'blue', 'amber', 'violet'][i]]);
  const title = rec.name || rec.title || rec.number || rec.task || rec.category || rec.action || rec.id;
  return (
    <Shell rec={rec} id={rec.id} level={level} onClose={onClose} title={String(title)} subtitle={`${ent.singular}${rec.propertyId ? ' • ' + idx.pname(rec.propertyId) : ''}`} badge={status ? <StatusBadge value={status} /> : null}
      footer={!ent.readonly && ent.fields.length > 0 && can('edit') && <ActionBtn icon={Pencil} label={`Edit ${ent.singular}`} onClick={() => dr.form(entity, id)} />}>
      {heroStats.length > 0 && <div className="px-4 py-3 bg-gradient-to-br from-primary-50/70 via-white to-sky-50/70 border-b border-slate-100"><MiniStats items={heroStats} /></div>}
      {!ent.fields.length && cols.length > 0 && <Section title="Overview"><InfoGrid items={cols.filter((c) => c.key !== 'description').slice(0, 10).map((c) => [c.header, c.accessor ? c.accessor(rec) : rec[c.key], c.type === 'badge' || c.type === 'money' || c.type === 'date' ? c.type : null])} /></Section>}
      {sections.length > 0 && sections.map((s) => <Section key={s.title} title={s.title}><InfoGrid items={s.fields.filter((f) => f.type !== 'file').map((f) => [f.label, display(f), null, f.span])} /></Section>)}
      <Section title="Activity"><ActivityTimeline items={audit} /></Section>
    </Shell>
  );
}
export const DETAILS = { tenant: TenantDetail, property: PropertyDetail, room: RoomDetail, bed: BedDetail, invoice: InvoiceDetail, receipt: ReceiptDetail, ticket: TicketDetail, employee: EmployeeDetail, booking: BookingDetail };
