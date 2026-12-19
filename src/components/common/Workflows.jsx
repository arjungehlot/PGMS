import { useMemo, useState, useCallback } from 'react';
import { toast } from 'sonner';
import FormDrawer from './FormDrawer';
import { MiniStats } from './DetailView';
import { useApp } from '../../context/AppContext';
import { useDrawers } from '../../context/DrawerContext';
import { checkIn, transferTenant, checkOut, reserveBed } from '../../services/allocationService';
import { collectPayment } from '../../services/paymentService';
import { assignTicket, setTicketStatus } from '../../services/maintenanceService';
import { generateMonthly, previewBilling } from '../../services/invoiceService';
import { addDeduction, refundDeposit, depositBalance } from '../../services/depositService';
import { stockMove } from '../../services/inventoryService';
import { tenantOutstanding, invStatus } from '../../services/selectors';
import { money, fmtMonth } from '../../utils/format';
import { today, currentMonth } from '../../utils/dates';
import { OPTS, payModeOpts } from '../../config/entities';

const list = (a) => a.map((x) => ({ value: x, label: x }));
const propOpts = ({ state }) => state.properties.filter((p) => p.status === 'Active').map((p) => ({ value: p.id, label: p.name, hint: p.city }));
const num = (v) => Number(v) || 0;

// ---------- Check-in ----------
function CheckInFlow({ params, onClose, level }) {
  const { state, idx } = useApp(); const dr = useDrawers();
  const defaults = { propertyId: params.propertyId || '', tenantId: params.tenantId || '', roomId: params.roomId || '', bedId: params.bedId || '', rent: params.rent ?? '', deposit: params.deposit ?? '', advance: params.advance ?? 0, mode: 'Cash', reference: '', joiningDate: today(), expectedCheckout: '', agreementEnd: '' };
  const fields = useMemo(() => [
    { name: 'propertyId', label: 'Property', type: 'select', required: true, options: propOpts, section: '1. Verify registration' },
    { name: 'tenantId', label: 'Tenant (Registered / Booking)', type: 'select', required: true, span: 2, options: ({ state, values }) => state.tenants.filter((t) => t.status === 'Registered' && (!values.propertyId || t.propertyId === values.propertyId)).map((t) => ({ value: t.id, label: t.name, hint: t.mobile })), hint: 'Register the tenant first from Tenants → Add Tenant if not listed' },
    { name: 'roomId', label: 'Room', type: 'select', section: '2. Select room & bed', options: ({ state, values, idx }) => state.rooms.filter((r) => (!values.propertyId || r.propertyId === values.propertyId) && (idx.bedsByRoom[r.id] || []).some((b) => b.status === 'Available' || b.id === values.bedId)).map((r) => ({ value: r.id, label: `Room ${r.number} • ${r.type}`, hint: `${(idx.bedsByRoom[r.id] || []).filter((b) => b.status === 'Available').length} free` })) },
    { name: 'bedId', label: 'Available Bed', type: 'select', required: true, options: ({ state, values }) => state.beds.filter((b) => (!values.propertyId || b.propertyId === values.propertyId) && (!values.roomId || b.roomId === values.roomId) && (b.status === 'Available' || (b.id === values.bedId && b.status === 'Reserved'))).map((b) => ({ value: b.id, label: `Bed ${b.number}`, hint: money(b.rent) })) },
    { name: 'rent', label: 'Monthly Rent (₹)', type: 'number', required: true, min: 1, section: '3. Rent, deposit & advance' }, { name: 'deposit', label: 'Security Deposit (₹)', type: 'number' }, { name: 'advance', label: 'Advance Payment (₹)', type: 'number' },
    { name: 'mode', label: 'Payment Mode', type: 'select', options: payModeOpts }, { name: 'reference', label: 'Transaction Reference', type: 'text' },
    { name: 'joiningDate', label: 'Joining Date', type: 'date', required: true, section: '4. Dates' }, { name: 'expectedCheckout', label: 'Expected Check-out', type: 'date' }, { name: 'agreementEnd', label: 'Agreement End', type: 'date' },
  ], []);
  const onChange = useCallback((v, form, name) => {
    if (name === 'bedId' && v.bedId) { const b = idx.bed[v.bedId]; if (b) { form.setValue('rent', b.rent); form.setValue('deposit', b.deposit); form.setValue('roomId', b.roomId); } }
    if (name === 'roomId' && v.bedId && idx.bed[v.bedId]?.roomId !== v.roomId) form.setValue('bedId', '');
    if (name === 'propertyId') { if (v.roomId && idx.room[v.roomId]?.propertyId !== v.propertyId) form.setValue('roomId', ''); if (v.bedId && idx.bed[v.bedId]?.propertyId !== v.propertyId) form.setValue('bedId', ''); }
  }, [idx]);
  return <FormDrawer open onClose={onClose} level={level} title="Tenant Check-in" subtitle="Allocate a bed and record deposit & advance" recordId={params.bookingId || 'NEW'} fields={fields} defaults={defaults} submitLabel="Complete Check-in" onValuesChange={onChange}
    onSubmit={(v) => { const t = checkIn({ ...v, bookingId: params.bookingId }); setTimeout(() => dr.view('tenant', t.id), 200); }} />;
}

// ---------- Transfer ----------
function TransferFlow({ params, onClose, level }) {
  const { state, idx } = useApp();
  const t = idx.tenant[params.tenantId];
  const fields = useMemo(() => [
    { name: 'tenantId', label: 'Tenant', type: 'select', required: true, disabled: () => !!params.tenantId, options: ({ state }) => state.tenants.filter((x) => ['Active', 'Notice Period'].includes(x.status)).map((x) => ({ value: x.id, label: x.name, hint: x.id })) },
    { name: 'date', label: 'Transfer Date', type: 'date', required: true },
    { name: 'newPropertyId', label: 'New Property', type: 'select', options: propOpts, section: 'New allocation' },
    { name: 'newRoomId', label: 'New Room', type: 'select', options: ({ state, values, idx }) => state.rooms.filter((r) => (!values.newPropertyId || r.propertyId === values.newPropertyId) && (idx.bedsByRoom[r.id] || []).some((b) => b.status === 'Available')).map((r) => ({ value: r.id, label: `Room ${r.number}`, hint: idx.pname(r.propertyId) })) },
    { name: 'newBedId', label: 'New Bed', type: 'select', required: true, options: ({ state, values }) => state.beds.filter((b) => b.status === 'Available' && (!values.newRoomId || b.roomId === values.newRoomId) && (!values.newPropertyId || b.propertyId === values.newPropertyId)).map((b) => ({ value: b.id, label: `Bed ${b.number}`, hint: money(b.rent) })) },
    { name: 'newRent', label: 'New Monthly Rent (₹)', type: 'number', hint: 'Rent adjustment = new rent − current rent' },
    { name: 'reason', label: 'Reason', type: 'textarea', span: 2 },
  ], [params.tenantId]);
  const onChange = useCallback((v, form, name) => { if (name === 'newBedId' && v.newBedId) { const b = idx.bed[v.newBedId]; if (b) { form.setValue('newRent', b.rent); form.setValue('newRoomId', b.roomId); } } if (name === 'newRoomId' && v.newBedId && idx.bed[v.newBedId]?.roomId !== v.newRoomId) form.setValue('newBedId', ''); if (name === 'newPropertyId') { if (v.newRoomId && idx.room[v.newRoomId]?.propertyId !== v.newPropertyId) form.setValue('newRoomId', ''); if (v.newBedId && idx.bed[v.newBedId]?.propertyId !== v.newPropertyId) form.setValue('newBedId', ''); } }, [idx]);
  return <FormDrawer open onClose={onClose} level={level} title="Room / Bed Transfer" subtitle={t ? `${t.name} • currently Room ${idx.rnum(t.roomId)} / Bed ${idx.bnum(t.bedId)}` : 'Move an existing tenant'} recordId={params.tenantId} fields={fields} defaults={{ tenantId: params.tenantId || '', date: today(), newPropertyId: t?.propertyId || '', newRoomId: '', newBedId: '', newRent: '', reason: '' }} submitLabel="Transfer Tenant" onValuesChange={onChange}
    onSubmit={(v) => transferTenant({ tenantId: v.tenantId, newBedId: v.newBedId, date: v.date, reason: v.reason, newRent: v.newRent })} />;
}

// ---------- Check-out ----------
function CheckOutFlow({ params, onClose, level }) {
  const { state, idx } = useApp(); const dr = useDrawers();
  const [vals, setVals] = useState({ tenantId: params.tenantId || '', damages: 0, otherDeductions: 0 });
  const tid = vals.tenantId; const t = idx.tenant[tid];
  const out = tid ? tenantOutstanding(state, tid) : 0;
  const dep = state.securityDeposits.find((d) => d.tenantId === tid && d.status === 'Held');
  const held = dep ? depositBalance(dep) : 0;
  const ded = out + num(vals.damages) + num(vals.otherDeductions);
  const refund = Math.max(0, held - ded), short = Math.max(0, ded - held);
  const fields = useMemo(() => [
    { name: 'tenantId', label: 'Tenant', type: 'select', required: true, disabled: () => !!params.tenantId, options: ({ state }) => state.tenants.filter((x) => ['Active', 'Notice Period'].includes(x.status)).map((x) => ({ value: x.id, label: x.name, hint: x.id })) },
    { name: 'date', label: 'Check-out Date', type: 'date', required: true },
    { name: 'damages', label: 'Damages (₹)', type: 'number' }, { name: 'otherDeductions', label: 'Other Deductions (₹)', type: 'number' }, { name: 'remarks', label: 'Remarks', type: 'textarea', span: 2 },
  ], [params.tenantId]);
  return <FormDrawer open onClose={onClose} level={level} title="Tenant Check-out" subtitle={t ? `${t.name} • Room ${idx.rnum(t.roomId)} / Bed ${idx.bnum(t.bedId)}` : 'Settle dues and vacate the bed'} recordId={tid} fields={fields} defaults={{ tenantId: params.tenantId || '', date: today(), damages: 0, otherDeductions: 0, remarks: '' }} submitLabel="Confirm Check-out" onValuesChange={(v) => setVals(v)}
    top={<div className="space-y-2"><MiniStats items={[['Outstanding Rent', money(out), out ? 'rose' : 'green'], ['Deposit Held', money(held), 'blue'], ['Total Deductions', money(ded), 'amber'], ['Refundable', money(refund), 'green']]} />{short > 0 && <div className="text-xs bg-rose-50 border border-rose-200 text-rose-700 rounded-lg px-3 py-2">Dues exceed deposit by <b>{money(short)}</b> – this balance remains payable by the tenant.</div>}</div>}
    onSubmit={(v) => { const chk = checkOut({ tenantId: v.tenantId, date: v.date, damages: v.damages, otherDeductions: v.otherDeductions, remarks: v.remarks }); toast.success('Tenant checked out – settlement statement ready'); setTimeout(() => dr.doc('settlement', { id: chk.id }), 250); }} />;
}

// ---------- Collect rent ----------
function CollectFlow({ params, onClose, level }) {
  const { state, idx, user } = useApp(); const dr = useDrawers();
  const pre = params.invoiceId ? [params.invoiceId] : state.invoices.filter((i) => i.tenantId === params.tenantId && i.outstanding > 0).sort((a, b) => a.month.localeCompare(b.month)).map((i) => i.id);
  const initAmt = pre.reduce((s, id) => s + (idx.invoice[id]?.outstanding || 0), 0);
  const fields = useMemo(() => [
    { name: 'tenantId', label: 'Tenant (search by name / ID / mobile / room)', type: 'select', required: true, span: 2, searchable: true, options: ({ state, idx }) => state.tenants.filter((t) => ['Active', 'Notice Period', 'Vacated'].includes(t.status)).map((t) => ({ value: t.id, label: `${t.name} • ${t.mobile}`, hint: `${t.id} • Rm ${idx.rnum(t.roomId)}` })) },
    { name: 'invoiceIds', label: 'Invoices to settle (multiple allowed)', type: 'multiselect', span: 2, options: ({ state, values }) => state.invoices.filter((i) => i.tenantId === values.tenantId && i.outstanding > 0).sort((a, b) => a.month.localeCompare(b.month)).map((i) => ({ value: i.id, label: `${fmtMonth(i.month)} • ${money(i.outstanding)} due` })), hint: 'Leave empty to record an advance payment' },
    { name: 'amount', label: 'Amount (₹)', type: 'number', required: true, min: 1, hint: 'Partial or advance amounts are supported' }, { name: 'date', label: 'Payment Date', type: 'date', required: true },
    { name: 'mode', label: 'Payment Mode', type: 'select', required: true, options: payModeOpts }, { name: 'reference', label: 'Transaction Reference', type: 'text' }, { name: 'collectedBy', label: 'Collected By', type: 'text' }, { name: 'remarks', label: 'Remarks', type: 'text' },
  ], []);
  const onChange = useCallback((v, form, name) => {
    if (name === 'tenantId') { const ids = state.invoices.filter((i) => i.tenantId === v.tenantId && i.outstanding > 0).map((i) => i.id); form.setValue('invoiceIds', ids); form.setValue('amount', ids.reduce((s, id) => s + idx.invoice[id].outstanding, 0) || ''); }
    if (name === 'invoiceIds') form.setValue('amount', (v.invoiceIds || []).reduce((s, id) => s + (idx.invoice[id]?.outstanding || 0), 0) || '');
  }, [state.invoices, idx]);
  return <FormDrawer open onClose={onClose} level={level} title="Collect Rent" subtitle="Record a full, partial, advance or multi-invoice payment" recordId="NEW RECEIPT" fields={fields} defaults={{ tenantId: params.tenantId || '', invoiceIds: pre, amount: initAmt || '', date: today(), mode: 'UPI', reference: '', collectedBy: user.name, remarks: '' }} submitLabel="Record Payment" onValuesChange={onChange}
    onSubmit={(v) => { const r = collectPayment({ tenantId: v.tenantId, invoiceIds: v.invoiceIds || [], amount: v.amount, mode: v.mode, date: v.date, reference: v.reference, remarks: v.remarks, collectedBy: v.collectedBy }); setTimeout(() => dr.doc('receipt', { id: r.id }), 250); }} />;
}

// ---------- Ticket flows ----------
function AssignTicketFlow({ params, onClose, level }) {
  const { idx } = useApp(); const t = idx.ticket[params.ticketId];
  const fields = [{ name: 'employeeId', label: 'Assign Worker', type: 'select', required: true, span: 2, options: ({ state }) => state.employees.filter((e) => e.propertyIds.includes(t.propertyId) && e.status === 'Active').map((e) => ({ value: e.id, label: e.name, hint: e.designation })) }, { name: 'priority', label: 'Priority', type: 'select', options: list(OPTS.priority) }, { name: 'expected', label: 'Expected Completion', type: 'date', required: true }];
  return <FormDrawer open onClose={onClose} level={level} title="Assign Worker" subtitle={`${t?.category} • ${idx.pname(t?.propertyId)}`} recordId={params.ticketId} fields={fields} defaults={{ employeeId: t?.assignedWorker || '', priority: t?.priority || 'Medium', expected: t?.expectedResolution || today() }} submitLabel="Assign" onSubmit={(v) => assignTicket({ ticketId: params.ticketId, employeeId: v.employeeId, expected: v.expected, priority: v.priority })} />;
}
function ResolveFlow({ params, onClose, level }) {
  const { idx } = useApp(); const t = idx.ticket[params.ticketId];
  const fields = [{ name: 'cost', label: 'Spare parts / labour cost (₹)', type: 'number', hint: 'Posted automatically to property expenses' }, { name: 'remarks', label: 'Resolution notes', type: 'textarea', span: 2 }];
  return <FormDrawer open onClose={onClose} level={level} title="Mark Resolved" subtitle={`${t?.category} • Room ${idx.rnum(t?.roomId)}`} recordId={params.ticketId} fields={fields} defaults={{ cost: t?.cost || 0, remarks: '' }} submitLabel="Mark Resolved" onSubmit={(v) => setTicketStatus(params.ticketId, 'Resolved', v.cost)} />;
}

// ---------- Reserve bed for booking ----------
function ReserveFlow({ params, onClose, level }) {
  const { state, idx } = useApp(); const b = state.bookings.find((x) => x.id === params.bookingId);
  const fields = [{ name: 'bedId', label: 'Available Bed', type: 'select', required: true, span: 2, options: ({ state }) => state.beds.filter((x) => x.propertyId === b.propertyId && x.status === 'Available' && (!b.roomType || idx.room[x.roomId]?.type === b.roomType)).map((x) => ({ value: x.id, label: `Room ${idx.rnum(x.roomId)} • Bed ${x.number}`, hint: money(x.rent) })) }];
  return <FormDrawer open onClose={onClose} level={level} title="Reserve Bed" subtitle={`${b?.name} • ${b?.roomType || 'Any type'} • ${idx.pname(b?.propertyId)}`} recordId={params.bookingId} fields={fields} defaults={{ bedId: '' }} submitLabel="Reserve Bed" onSubmit={(v) => reserveBed({ bedId: v.bedId, bookingId: params.bookingId })} />;
}

// ---------- Monthly billing ----------
function BillingFlow({ params, onClose, level }) {
  const { state, propertyId, s } = useApp(); const [vals, setVals] = useState({ month: currentMonth(), propertyId: propertyId });
  const settings = state.settings; const ch = settings.billing?.charges || {};
  const pv = previewBilling(state, vals.month || currentMonth(), vals.propertyId || 'all');
  const fields = useMemo(() => [
    { name: 'month', label: 'Billing Month', type: 'month', required: true }, { name: 'propertyId', label: 'Property', type: 'select', options: [{ value: 'all', label: 'All Properties' }, ...state.properties.map((p) => ({ value: p.id, label: p.name }))] },
    { name: 'dueDay', label: 'Due Day of Month', type: 'number', min: 1, max: 28, section: 'Billing rules' }, { name: 'water', label: 'Water Charges (₹)', type: 'number' }, { name: 'electricity', label: 'Electricity (₹)', type: 'number' }, { name: 'food', label: 'Food / Mess (₹)', type: 'number' }, { name: 'laundry', label: 'Laundry (₹)', type: 'number' }, { name: 'maintenance', label: 'Maintenance (₹)', type: 'number' }, { name: 'other', label: 'Other Charges (₹)', type: 'number' },
  ], [state.properties]);
  return <FormDrawer open onClose={onClose} level={level} title="Generate Monthly Invoices" subtitle="Creates one invoice per active tenant. Duplicates are skipped automatically." recordId="BILLING RUN" fields={fields} defaults={{ month: currentMonth(), propertyId: propertyId === 'all' ? 'all' : propertyId, dueDay: settings.rent.defaultDueDay, water: ch.water || 0, electricity: ch.electricity || 0, food: ch.food || 0, laundry: ch.laundry || 0, maintenance: ch.maintenance || 0, other: ch.other || 0 }} submitLabel="Generate Invoices" onValuesChange={(v) => setVals(v)}
    top={<MiniStats items={[['Eligible Tenants', pv.eligible, 'blue'], ['New Invoices', pv.toCreate, 'green'], ['Already Billed', pv.duplicates, 'amber'], ['Base Rent Total', money(pv.estimate, true), 'teal']]} />}
    onSubmit={(v) => { const r = generateMonthly({ month: v.month, propertyId: v.propertyId || 'all', dueDay: v.dueDay, charges: { water: v.water, electricity: v.electricity, food: v.food, laundry: v.laundry, maintenance: v.maintenance, other: v.other } }); toast.success(`${r.created} invoices generated${r.skipped ? `, ${r.skipped} duplicates skipped` : ''}`); }} silent />;
}

// ---------- Deposit flows ----------
function DepositFlow({ params, onClose, level, mode }) {
  const { state, idx } = useApp(); const d = state.securityDeposits.find((x) => x.id === params.depositId); const bal = d ? depositBalance(d) : 0;
  const isRefund = mode === 'refund';
  const fields = [{ name: 'amount', label: isRefund ? 'Refund Amount (₹)' : 'Deduction Amount (₹)', type: 'number', required: true, min: 1, max: bal }, { name: 'date', label: 'Date', type: 'date', required: true }, ...(isRefund ? [{ name: 'mode', label: 'Refund Mode', type: 'select', options: payModeOpts }] : []), { name: 'remarks', label: isRefund ? 'Remarks' : 'Reason for deduction', type: 'textarea', span: 2, required: !isRefund }];
  return <FormDrawer open onClose={onClose} level={level} title={isRefund ? 'Refund Security Deposit' : 'Deposit Deduction'} subtitle={`${idx.tname(d?.tenantId)} • Refundable balance ${money(bal)}`} recordId={d?.id} fields={fields} defaults={{ amount: isRefund ? bal : '', date: today(), mode: 'Bank Transfer', remarks: '' }} submitLabel={isRefund ? 'Process Refund' : 'Add Deduction'}
    onSubmit={(v) => (isRefund ? refundDeposit({ depositId: d.id, amount: v.amount, mode: v.mode, date: v.date, remarks: v.remarks }) : addDeduction({ depositId: d.id, amount: v.amount, remarks: v.remarks, date: v.date }))} />;
}

// ---------- Stock movement ----------
function StockFlow({ params, onClose, level }) {
  const { idx } = useApp(); const it = idx.item[params.itemId];
  const fields = [{ name: 'itemId', label: 'Item', type: 'select', required: true, span: 2, options: ({ state, idx }) => state.inventory.map((i) => ({ value: i.id, label: `${i.name} • ${idx.pname(i.propertyId)}`, hint: `${i.quantity} ${i.unit}` })) }, { name: 'type', label: 'Movement Type', type: 'select', required: true, options: list(['Inward', 'Outward', 'Transfer']) }, { name: 'quantity', label: 'Quantity', type: 'number', required: true, min: 1 }, { name: 'toPropertyId', label: 'Transfer To Property', type: 'select', show: (v) => v.type === 'Transfer', required: true, options: ({ state, values }) => state.properties.filter((p) => p.id !== state.inventory.find((i) => i.id === values.itemId)?.propertyId).map((p) => ({ value: p.id, label: p.name })) }, { name: 'date', label: 'Date', type: 'date' }, { name: 'reference', label: 'Reference / Bill No.', type: 'text' }, { name: 'remarks', label: 'Remarks', type: 'textarea', span: 2 }];
  return <FormDrawer open onClose={onClose} level={level} title="Stock Movement" subtitle={it ? `${it.name} • in stock ${it.quantity} ${it.unit}` : 'Inward, outward or inter-property transfer'} recordId="STOCK" fields={fields} defaults={{ itemId: params.itemId || '', type: params.type || 'Inward', quantity: '', toPropertyId: '', date: today(), reference: '', remarks: '' }} submitLabel="Record Movement" onSubmit={(v) => stockMove(v)} />;
}

export const WORKFLOWS = { checkin: CheckInFlow, transfer: TransferFlow, checkout: CheckOutFlow, collect: CollectFlow, assignTicket: AssignTicketFlow, resolveTicket: ResolveFlow, reserveBed: ReserveFlow, billing: BillingFlow, deduct: (p) => <DepositFlow {...p} mode="deduct" />, refund: (p) => <DepositFlow {...p} mode="refund" />, stock: StockFlow };
