import { useRef, useState } from 'react';
import { Save, Download, Upload, RotateCcw, DatabaseBackup, Trash2, Plus, X, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import TabbedPage from '../components/common/TabbedPage';
import CrudPage from '../components/common/CrudPage';
import ConfirmDialog from '../components/common/ConfirmDialog';
import StatusBadge from '../components/common/StatusBadge';
import { useApp } from '../context/AppContext';
import { db, resetToSeed, exportAll, importAll, seedCounts, collectionNames, getState } from '../services/dataService';
import { storage } from '../services/storageService';
import { downloadFile } from '../utils/csv';
import { OPTS } from '../config/entities';
import { cx } from '../utils/format';

const Card = ({ title, desc, children, footer }) => <div className="card max-w-3xl"><div className="px-5 py-3.5 border-b border-slate-100"><div className="font-semibold text-ink-900">{title}</div>{desc && <div className="text-xs text-ink-500 mt-0.5">{desc}</div>}</div><div className="p-5">{children}</div>{footer && <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/70 rounded-b-xl flex justify-end gap-2">{footer}</div>}</div>;
const Inp = ({ label, value, onChange, type = 'text', span, hint }) => <div className={span === 2 ? 'sm:col-span-2' : ''}><label className="label">{label}</label><input type={type} className="input" value={value ?? ''} onChange={(e) => onChange(type === 'number' ? Number(e.target.value) : e.target.value)} />{hint && <p className="text-[11px] text-ink-400 mt-1">{hint}</p>}</div>;
const Toggle = ({ label, checked, onChange, hint }) => <label className="flex items-start justify-between gap-4 py-2.5 border-b border-slate-100 last:border-0 cursor-pointer"><div><div className="text-[12.5px] font-medium text-ink-800">{label}</div>{hint && <div className="text-[11px] text-ink-500">{hint}</div>}</div><button type="button" onClick={() => onChange(!checked)} className={cx('w-9 h-5 rounded-full relative transition-colors shrink-0', checked ? 'bg-primary-600' : 'bg-slate-300')}><i className={cx('absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all', checked ? 'left-[18px]' : 'left-0.5')} /></button></label>;

function useSettings(key) {
  const { state } = useApp(); const [v, setV] = useState(state.settings[key]);
  return [v, setV, () => { db.setObject('settings', { ...getState().settings, [key]: v }); toast.success('Settings saved'); }];
}

function OrgProfile() {
  const { org } = useApp(); const [o, setO] = useState(org); const set = (k) => (v) => setO({ ...o, [k]: v });
  return <Card title="Organization Profile" desc="Appears on invoices, receipts and reports" footer={<button className="btn-primary" onClick={() => { db.setObject('organization', o); toast.success('Organization profile saved'); }}><Save className="w-3.5 h-3.5" />Save</button>}>
    <div className="grid sm:grid-cols-2 gap-3"><Inp label="Organization Name" value={o.name} onChange={set('name')} span={2} /><Inp label="Owner" value={o.owner} onChange={set('owner')} /><Inp label="GSTIN" value={o.gstin} onChange={set('gstin')} /><Inp label="Mobile" value={o.mobile} onChange={set('mobile')} /><Inp label="Email" value={o.email} onChange={set('email')} /><Inp label="Address" value={o.address} onChange={set('address')} span={2} /><Inp label="City" value={o.city} onChange={set('city')} /><Inp label="State" value={o.state} onChange={set('state')} /><Inp label="PIN" value={o.pin} onChange={set('pin')} /></div></Card>;
}
function PropertyConfig() {
  const { s } = useApp();
  return <div className="card overflow-x-auto"><table className="w-full"><thead><tr className="bg-slate-50"><th className="th">Property</th><th className="th">Code</th><th className="th">Type</th><th className="th text-right">Monthly Budget (₹)</th><th className="th">Status</th></tr></thead><tbody>
    {s.properties.map((p) => <tr key={p.id} className="border-t border-slate-100"><td className="td font-medium">{p.name}</td><td className="td font-mono text-[11.5px]">{p.code}</td><td className="td">{p.type}</td><td className="td text-right"><input type="number" defaultValue={p.budget} onBlur={(e) => { const n = Number(e.target.value); if (n !== p.budget && n >= 0) { db.update('properties', p.id, { budget: n }); toast.success(`${p.name} budget updated`); } }} className="input w-28 text-right ml-auto" /></td><td className="td"><StatusBadge value={p.status} /></td></tr>)}</tbody></table></div>;
}
function Numbering() {
  const [v, set, save] = useSettings('numbering');
  return <Card title="Numbering Configuration" desc="Prefixes for newly generated invoice and receipt numbers" footer={<button className="btn-primary" onClick={save}><Save className="w-3.5 h-3.5" />Save</button>}><div className="grid sm:grid-cols-2 gap-3">{[['invoice', 'Invoice prefix'], ['receipt', 'Receipt prefix'], ['booking', 'Booking prefix (info)'], ['tenant', 'Tenant prefix (info)']].map(([k, l]) => <Inp key={k} label={l} value={v[k]} onChange={(x) => set({ ...v, [k]: x.toUpperCase() })} hint={`Preview: ${v[k]}-2026-00001`} />)}</div></Card>;
}
function RentConfig() {
  const [v, set, save] = useSettings('rent');
  return <Card title="Rent Configuration" desc="Default due dates, late fees and pro-rating" footer={<button className="btn-primary" onClick={save}><Save className="w-3.5 h-3.5" />Save</button>}><div className="grid sm:grid-cols-2 gap-3"><Inp type="number" label="Default due day of month" value={v.defaultDueDay} onChange={(x) => set({ ...v, defaultDueDay: x })} /><Inp type="number" label="Grace period (days)" value={v.gracePeriodDays} onChange={(x) => set({ ...v, gracePeriodDays: x })} /><Inp type="number" label="Late fee per day (₹)" value={v.lateFeePerDay} onChange={(x) => set({ ...v, lateFeePerDay: x })} /></div><div className="mt-3"><Toggle label="Pro-rate rent for mid-month check-in / check-out" checked={v.prorate} onChange={(x) => set({ ...v, prorate: x })} /></div></Card>;
}
function BillingConfig() {
  const [v, set, save] = useSettings('billing');
  return <Card title="Billing Configuration" desc="Recurring charges pre-filled when running monthly billing" footer={<button className="btn-primary" onClick={save}><Save className="w-3.5 h-3.5" />Save</button>}><div className="grid sm:grid-cols-2 gap-3">{Object.keys(v.charges).map((k) => <Inp key={k} type="number" label={`${k[0].toUpperCase() + k.slice(1)} charge (₹)`} value={v.charges[k]} onChange={(x) => set({ ...v, charges: { ...v.charges, [k]: x } })} />)}</div></Card>;
}
function PayModes() {
  const [v, set, save] = useSettings('paymentModes'); const [n, setN] = useState('');
  return <Card title="Payment Modes" desc="Modes offered when collecting rent, deposits and expenses" footer={<button className="btn-primary" onClick={save}><Save className="w-3.5 h-3.5" />Save</button>}>
    <div className="flex flex-wrap gap-2">{v.map((m) => <span key={m} className="inline-flex items-center gap-1 pl-3 pr-1.5 h-7 rounded-full bg-primary-50 text-primary-700 text-xs font-medium border border-primary-100">{m}<button onClick={() => set(v.filter((x) => x !== m))} className="hover:text-rose-600"><X className="w-3 h-3" /></button></span>)}</div>
    <div className="flex gap-2 mt-3"><input className="input w-48" placeholder="New mode…" value={n} onChange={(e) => setN(e.target.value)} /><button className="btn-outline" onClick={() => { if (n.trim() && !v.includes(n.trim())) { set([...v, n.trim()]); setN(''); } }}><Plus className="w-3.5 h-3.5" />Add</button></div></Card>;
}
function NotifSettings() {
  const [v, set, save] = useSettings('notifications');
  const L = { rentDue: 'Rent due today', overdue: 'Overdue rent', checkout: 'Upcoming tenant check-outs', bookingExpiry: 'Booking expiry', availableBed: 'Available beds', maintenance: 'Pending / critical maintenance', attendance: 'Employee attendance', salary: 'Salary due', lowStock: 'Low inventory', documents: 'Property document expiry', deposit: 'Security deposit refund pending' };
  return <Card title="Notification Settings" desc="Alerts are generated live from your data" footer={<button className="btn-primary" onClick={save}><Save className="w-3.5 h-3.5" />Save</button>}>{Object.entries(L).map(([k, l]) => <Toggle key={k} label={l} checked={v[k] !== false} onChange={(x) => set({ ...v, [k]: x })} />)}</Card>;
}
function Roles() {
  const { state } = useApp();
  return <div className="space-y-3"><div className="card px-4 py-2.5 text-xs bg-amber-50 border-amber-200 text-amber-800 flex gap-2"><ShieldCheck className="w-4 h-4 shrink-0" />Permissions in this frontend-only prototype are UI-level demonstrations, not secure authorization. Real multi-user isolation requires a backend. Use the profile menu → “Switch user” to preview roles.</div><CrudPage entityKey="roles" addLabel="Add Role" />
    <div className="card overflow-x-auto"><div className="px-4 py-2.5 font-semibold border-b border-slate-100">Permission Matrix</div><table className="w-full"><thead><tr className="bg-slate-50"><th className="th">Role</th>{['Property access', 'Add', 'Edit', 'Delete', 'Collect rent', 'Approve expense', 'Check-in', 'Check-out', 'Assign maint.', 'Fin. reports'].map((h) => <th key={h} className="th text-center">{h}</th>)}</tr></thead><tbody>{state.roles.map((r) => <tr key={r.id} className="border-t border-slate-100"><td className="td font-medium">{r.name}</td><td className="td text-center text-xs">{r.propertyAccess}</td>{['add', 'edit', 'delete', 'collectRent', 'approveExpense', 'checkIn', 'checkOut', 'assignMaintenance', 'financialReports'].map((k) => <td key={k} className="td text-center">{r[k] ? <span className="text-emerald-600">✔</span> : <span className="text-slate-300">–</span>}</td>)}</tr>)}</tbody></table></div></div>;
}
function DataManagement() {
  const { state } = useApp(); const [c, setC] = useState(null); const counts = seedCounts();
  const TX = ['invoices', 'receipts', 'expenses', 'income', 'visitors', 'securityIncidents', 'maintenanceTickets', 'maintenanceHistory', 'employeeAttendance', 'stockMovements', 'auditLogs'];
  return <div className="space-y-3 max-w-3xl">
    <Card title="Stored Data" desc="Records saved in this browser (localStorage)"><div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-1.5 text-xs">{Object.entries(counts).map(([k, v]) => <div key={k} className="flex justify-between border-b border-slate-100 py-1"><span className="text-ink-500">{k}</span><b>{v}</b></div>)}</div></Card>
    <Card title="Danger zone" desc="These actions affect all properties">
      <div className="flex flex-wrap gap-2"><button className="btn-outline" onClick={() => setC('reset')}><RotateCcw className="w-3.5 h-3.5" />Reset to demo data</button><button className="btn-outline text-rose-600" onClick={() => setC('clear')}><Trash2 className="w-3.5 h-3.5" />Clear transaction history</button></div></Card>
    <ConfirmDialog open={!!c} danger title={c === 'reset' ? 'Reset all data?' : 'Clear transactions?'} message={c === 'reset' ? 'All changes will be replaced by the original 10-property demo data.' : 'Invoices, receipts, expenses, visitors, tickets, attendance, stock movements and logs will be removed. Properties, rooms, beds, tenants and employees are kept. Bed occupancy is unchanged.'} confirmLabel="Confirm" onCancel={() => setC(null)} onConfirm={() => { if (c === 'reset') resetToSeed(); else TX.forEach((k) => db.setObject(k, [])); toast.success('Done'); setC(null); }} />
  </div>;
}
function JsonIO() {
  const { state } = useApp(); const [col, setCol] = useState('all'); const ref = useRef(null);
  const exp = () => { const data = col === 'all' ? JSON.parse(exportAll()) : { app: 'stayhub-pg-erp', data: { [col]: state[col] } }; downloadFile(`pg-erp-${col}-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2), 'application/json'); toast.success('Exported'); };
  const imp = async (e) => { const f = e.target.files?.[0]; if (!f) return; try { const n = importAll(await f.text()); toast.success(`Imported ${n} collections`); } catch (er) { toast.error(er.message); } e.target.value = ''; };
  return <Card title="JSON Import / Export" desc="Export a single collection or everything; import merges the collections found in the file (existing collections are replaced)">
    <div className="flex flex-wrap items-end gap-3"><div><label className="label">Collection</label><select className="input w-56" value={col} onChange={(e) => setCol(e.target.value)}><option value="all">Everything</option>{collectionNames().map((k) => <option key={k}>{k}</option>)}</select></div><button className="btn-primary" onClick={exp}><Download className="w-3.5 h-3.5" />Export JSON</button><button className="btn-outline" onClick={() => ref.current.click()}><Upload className="w-3.5 h-3.5" />Import JSON</button><input ref={ref} type="file" accept="application/json,.json" className="hidden" onChange={imp} /></div></Card>;
}
function Backup() {
  const ref = useRef(null); const [rp, setRp] = useState(() => storage.load('restorePoint')); 
  const saveRp = () => { const ok = storage.save('restorePoint', { at: new Date().toISOString(), data: exportAll() }); if (ok) { setRp(storage.load('restorePoint')); toast.success('Restore point saved in this browser'); } else toast.error('Browser storage is full – download a backup file instead'); };
  return <div className="space-y-3"><Card title="Backup File" desc="Full database snapshot as a JSON file">
    <div className="flex gap-2 flex-wrap"><button className="btn-primary" onClick={() => { downloadFile(`pg-erp-backup-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`, exportAll(), 'application/json'); toast.success('Backup downloaded'); }}><DatabaseBackup className="w-3.5 h-3.5" />Download Backup</button><button className="btn-outline" onClick={() => ref.current.click()}><Upload className="w-3.5 h-3.5" />Restore from File</button><input ref={ref} type="file" accept=".json" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; if (!window.confirm('Restore this backup? Current data will be replaced.')) return; try { importAll(await f.text()); toast.success('Backup restored'); } catch (er) { toast.error(er.message); } e.target.value = ''; }} /></div></Card>
    <Card title="In-browser Restore Point" desc={rp ? `Saved ${new Date(rp.at).toLocaleString('en-IN')}` : 'No restore point saved yet'}><div className="flex gap-2"><button className="btn-outline" onClick={saveRp}>Save restore point</button><button className="btn-outline" disabled={!rp} onClick={() => { if (window.confirm('Roll back to the saved restore point?')) { importAll(rp.data); toast.success('Restored'); } }}><RotateCcw className="w-3.5 h-3.5" />Restore</button></div></Card></div>;
}

export default function Settings() {
  return <TabbedPage title="Settings" subtitle="Organization, users, roles, billing rules and data management" tabs={[
    { id: 'org', label: 'Organization Profile', render: () => <OrgProfile /> },
    { id: 'property', label: 'Property Configuration', render: () => <PropertyConfig /> },
    { id: 'users', label: 'Users', render: () => <CrudPage entityKey="users" addLabel="Add User" /> },
    { id: 'roles', label: 'Roles & Permissions', render: () => <Roles /> },
    { id: 'numbering', label: 'Numbering', render: () => <Numbering /> },
    { id: 'rent', label: 'Rent Configuration', render: () => <RentConfig /> },
    { id: 'billing', label: 'Billing Configuration', render: () => <BillingConfig /> },
    { id: 'modes', label: 'Payment Modes', render: () => <PayModes /> },
    { id: 'notifications', label: 'Notification Settings', render: () => <NotifSettings /> },
    { id: 'data', label: 'Data Management', render: () => <DataManagement /> },
    { id: 'json', label: 'JSON Import / Export', render: () => <JsonIO /> },
    { id: 'backup', label: 'Backup / Restore', render: () => <Backup /> },
  ]} />;
}
