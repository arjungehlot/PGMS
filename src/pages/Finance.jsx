import { useMemo, useState } from 'react';
import { IndianRupee, Printer, FilePlus2, CheckCircle2, Minus, Undo2, FileText, Wallet, Repeat, Search, Receipt } from 'lucide-react';
import { toast } from 'sonner';
import TabbedPage from '../components/common/TabbedPage';
import CrudPage from '../components/common/CrudPage';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import { ChartCard, MoneyBars, C } from '../components/dashboard/charts';
import { MiniTable } from '../components/common/DetailView';
import { useApp } from '../context/AppContext';
import { useDrawers } from '../context/DrawerContext';
import { invStatus, tenantOutstanding, tenantAdvance } from '../services/selectors';
import { previewBilling } from '../services/invoiceService';
import { approveExpense, generateRecurring } from '../services/expenseService';
import { approveRefund, depositBalance } from '../services/depositService';
import { chartMonths } from '../services/dashboardService';
import { money, fmtMonth, fmtDate, sum, cx } from '../utils/format';
import { inRange, currentMonth } from '../utils/dates';

function Billing() {
  const { state, s, scopeKey, can } = useApp(); const dr = useDrawers(); const [month, setMonth] = useState(currentMonth());
  const pv = previewBilling(state, month, scopeKey);
  const rows = useMemo(() => { const m = {}; s.invoices.forEach((i) => { const r = (m[i.month] ||= { month: i.month, count: 0, billed: 0, paid: 0, out: 0 }); r.count++; r.billed += i.total; r.paid += i.paid; r.out += i.outstanding; }); return Object.values(m).sort((a, b) => b.month.localeCompare(a.month)); }, [s.invoices]);
  const cfg = state.settings;
  return (
    <div className="space-y-2.5">
      <div className="card p-4 flex flex-wrap items-end gap-4">
        <div><label className="label">Billing month</label><input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="input w-40" /></div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1 min-w-[300px]">{[['Eligible tenants', pv.eligible], ['New invoices to create', pv.toCreate], ['Already billed (skipped)', pv.duplicates], ['Base rent to bill', money(pv.estimate, true)]].map(([l, v]) => <div key={l}><div className="text-[11px] text-ink-500">{l}</div><div className="text-lg font-bold text-ink-900">{v}</div></div>)}</div>
        {can('add') && <button className="btn-primary h-9" onClick={() => dr.workflow('billing')}><Repeat className="w-4 h-4" />Run Monthly Billing</button>}
      </div>
      <div className="text-[11.5px] text-ink-500 px-1">Rules: due day <b>{cfg.rent.defaultDueDay}</b> • pro-rating <b>{cfg.rent.prorate ? 'on' : 'off'}</b> • duplicate invoices for the same tenant & month are blocked • advance payments are auto-applied. Edit defaults in Settings → Billing Configuration.</div>
      <div className="card overflow-x-auto"><table className="w-full"><thead><tr className="bg-slate-50"><th className="th">Month</th><th className="th text-right">Invoices</th><th className="th text-right">Billed</th><th className="th text-right">Collected</th><th className="th text-right">Outstanding</th><th className="th">Collection</th></tr></thead><tbody>
        {rows.map((r) => <tr key={r.month} className="border-t border-slate-100"><td className="td font-medium">{fmtMonth(r.month)}</td><td className="td text-right">{r.count}</td><td className="td text-right">{money(r.billed)}</td><td className="td text-right text-emerald-700">{money(r.paid)}</td><td className="td text-right text-rose-600">{money(r.out)}</td><td className="td"><div className="flex items-center gap-2"><div className="w-28 h-1.5 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-primary-500" style={{ width: `${r.billed ? (r.paid / r.billed) * 100 : 0}%` }} /></div>{r.billed ? Math.round((r.paid / r.billed) * 100) : 0}%</div></td></tr>)}
      </tbody></table></div>
    </div>
  );
}

function Collection() {
  const { state, s, idx, can } = useApp(); const dr = useDrawers(); const [q, setQ] = useState(''); const [sel, setSel] = useState(null);
  const matches = useMemo(() => {
    const ql = q.trim().toLowerCase(); if (ql.length < 2) return [];
    const byInv = s.invoices.filter((i) => i.number.toLowerCase().includes(ql)).map((i) => i.tenantId);
    return s.tenants.filter((t) => t.status !== 'Registered' && (`${t.name} ${t.id} ${t.mobile} ${idx.rnum(t.roomId)}`.toLowerCase().includes(ql) || byInv.includes(t.id))).slice(0, 8);
  }, [q, s, idx]);
  const t = sel ? idx.tenant[sel] : null;
  const invs = t ? state.invoices.filter((i) => i.tenantId === t.id).sort((a, b) => b.month.localeCompare(a.month)) : [];
  const rcps = t ? state.receipts.filter((r) => r.tenantId === t.id).sort((a, b) => b.date.localeCompare(a.date)) : [];
  const cur = invs.find((i) => i.outstanding > 0) || invs[0];
  return (
    <div className="grid lg:grid-cols-[340px_1fr] gap-2.5">
      <div className="card p-3 self-start">
        <label className="label">Search tenant</label>
        <div className="relative"><Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400" /><input className="input pl-8" autoFocus placeholder="Name, ID, mobile, room or invoice no." value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="mt-2 divide-y divide-slate-100 max-h-[420px] overflow-auto">
          {q.length >= 2 && !matches.length && <div className="text-xs text-ink-400 py-4 text-center">No tenant found</div>}
          {matches.map((m) => <button key={m.id} onClick={() => setSel(m.id)} className={cx('w-full text-left py-2 px-2 rounded hover:bg-primary-50/50', sel === m.id && 'bg-primary-50')}><div className="text-[12.5px] font-medium text-ink-800">{m.name} <span className="text-ink-400 font-normal">• {m.id}</span></div><div className="text-[11px] text-ink-500">{m.mobile} • Room {idx.rnum(m.roomId)} • {idx.pname(m.propertyId)}</div><div className="text-[11px] text-rose-600">Pending {money(tenantOutstanding(state, m.id))}</div></button>)}
          {q.length < 2 && <div className="text-xs text-ink-400 py-6 text-center">Type at least 2 characters to find a tenant and collect rent.</div>}
        </div>
      </div>
      <div>
        {!t ? <div className="card p-12 text-center text-ink-400"><Wallet className="w-9 h-9 mx-auto mb-2 opacity-50" />Select a tenant to see their dues and record a payment.</div> : (
          <div className="space-y-2.5">
            <div className="card p-4"><div className="flex flex-wrap justify-between gap-2.5"><div><div className="text-[15px] font-bold text-ink-900">{t.name} <StatusBadge value={t.status} /></div><div className="text-xs text-ink-500">{t.id} • {t.mobile} • {idx.pname(t.propertyId)} • Room {idx.rnum(t.roomId)} / Bed {idx.bnum(t.bedId)}</div></div>
              <div className="flex gap-2 items-start">{can('collectRent') && <button className="btn-primary" onClick={() => dr.workflow('collect', { tenantId: t.id })}><IndianRupee className="w-3.5 h-3.5" />Collect Payment</button>}<button className="btn-outline" onClick={() => dr.doc('statement', { tenantId: t.id })}><Printer className="w-3.5 h-3.5" />Statement</button><button className="btn-outline" onClick={() => dr.doc('ledger', { tenantId: t.id })}><FileText className="w-3.5 h-3.5" />Ledger</button></div></div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">{[['Monthly Rent', money(t.rent), 'bg-teal-50'], ['Total Outstanding', money(tenantOutstanding(state, t.id)), 'bg-rose-50'], ['Advance Balance', money(tenantAdvance(state, t.id)), 'bg-violet-50'], ['Current Invoice', cur ? `${fmtMonth(cur.month)} • ${money(cur.outstanding)} due` : '—', 'bg-sky-50']].map(([l, v, c]) => <div key={l} className={cx('rounded-xl px-3 py-2', c)}><div className="text-[10.5px] text-ink-500">{l}</div><div className="font-bold text-ink-900 text-[13px]">{v}</div></div>)}</div></div>
            <div className="card p-3"><div className="section-title mb-2">Invoices</div><MiniTable rows={invs} onRowClick={(r) => dr.view('invoice', r.id)} columns={[{ header: 'Invoice', key: 'number', type: 'mono' }, { header: 'Month', key: 'month' }, { header: 'Total', key: 'total', type: 'money', right: true }, { header: 'Paid', key: 'paid', type: 'money', right: true }, { header: 'Due', key: 'outstanding', type: 'money', right: true }, { header: 'Status', render: (r) => <StatusBadge value={invStatus(r)} /> }, { header: '', render: (r) => r.outstanding > 0 && can('collectRent') ? <button className="text-primary-700 font-semibold hover:underline" onClick={(e) => { e.stopPropagation(); dr.workflow('collect', { tenantId: t.id, invoiceId: r.id }); }}>Collect</button> : null }]} /></div>
            <div className="card p-3"><div className="section-title mb-2">Previous Payments</div><MiniTable rows={rcps.slice(0, 10)} onRowClick={(r) => dr.view('receipt', r.id)} columns={[{ header: 'Receipt', key: 'number', type: 'mono' }, { header: 'Date', key: 'date', type: 'date' }, { header: 'Mode', key: 'mode' }, { header: 'Amount', key: 'amount', type: 'money', right: true }, { header: 'Type', key: 'type', type: 'badge' }]} empty="No payments yet" /></div>
          </div>)}
      </div>
    </div>
  );
}

function Deposits() {
  const { can, s } = useApp(); const dr = useDrawers(); const [sub, setSub] = useState('deposits');
  const acts = (r) => [
    { label: 'Deposit Receipt', icon: Printer, onClick: () => dr.doc('depositReceipt', { id: r.id }) },
    { label: 'Add Deduction', icon: Minus, show: depositBalance(r) > 0 && can('edit'), onClick: () => dr.workflow('deduct', { depositId: r.id }) },
    { label: 'Approve Refund', icon: CheckCircle2, show: r.status === 'Held' && depositBalance(r) > 0 && can('approveExpense'), onClick: () => { try { approveRefund(r.id); toast.success('Refund approved – ready to process'); } catch (e) { toast.error(e.message); } } },
    { label: 'Process Refund', icon: Undo2, tone: 'primary', show: depositBalance(r) > 0 && ['Refund Pending', 'Partially Refunded'].includes(r.status) && can('approveExpense'), onClick: () => dr.workflow('refund', { depositId: r.id }) },
  ];
  return (
    <div className="space-y-2.5">
      <div className="card px-4 py-2.5 text-xs text-ink-600 bg-sky-50/50 border-sky-100">Security deposits are <b>liabilities held on behalf of tenants</b> – they are tracked here in a separate ledger and never counted as rent income.</div>
      <div className="inline-flex bg-white border border-slate-200 rounded-lg p-0.5">{[['deposits', 'Deposit Register'], ['pending', 'Pending Refunds'], ['ledger', 'Deposit Ledger']].map(([id, l]) => <button key={id} onClick={() => setSub(id)} className={cx('px-3 h-7 rounded-md text-xs font-medium', sub === id ? 'bg-primary-600 text-white' : 'text-ink-600')}>{l}</button>)}</div>
      {sub === 'deposits' && <CrudPage entityKey="securityDeposits" rowActions={acts} hideAdd />}
      {sub === 'pending' && <CrudPage entityKey="securityDeposits" rows={s.securityDeposits.filter((d) => ['Refund Pending', 'Partially Refunded'].includes(d.status))} rowActions={acts} hideAdd />}
      {sub === 'ledger' && <CrudPage entityKey="depositTransactions" />}
    </div>
  );
}

function Summary() {
  const { s, range, idx, state } = useApp(); const dr = useDrawers();
  const rent = sum(s.receipts.filter((r) => inRange(r.date, range)), (r) => r.amount);
  const other = sum(s.income.filter((r) => inRange(r.date, range)), (r) => r.amount);
  const exp = sum(s.expenses.filter((r) => inRange(r.date, range)), (r) => r.amount);
  const pend = sum(s.invoices, (i) => i.outstanding);
  const held = sum(s.securityDeposits, (d) => depositBalance(d) * (d.status === 'Refunded' ? 0 : 1));
  const months = chartMonths(range);
  const data = months.map((m) => { const rv = sum(s.receipts.filter((r) => r.date.startsWith(m)), (r) => r.amount) + sum(s.income.filter((r) => r.date.startsWith(m)), (r) => r.amount); const ex = sum(s.expenses.filter((r) => r.date.startsWith(m)), (r) => r.amount); return { month: fmtMonth(m), Income: rv, Expenses: ex, Surplus: rv - ex }; });
  const props = s.properties.map((p) => { const rv = sum(s.receipts.filter((r) => r.propertyId === p.id && inRange(r.date, range)), (r) => r.amount) + sum(s.income.filter((r) => r.propertyId === p.id && inRange(r.date, range)), (r) => r.amount); const ex = sum(s.expenses.filter((r) => r.propertyId === p.id && inRange(r.date, range)), (r) => r.amount); return { p, rv, ex }; });
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
        <StatCard label="Rent Collected" value={money(rent, true)} hint="Selected range" icon={Wallet} tone="mint" />
        <StatCard label="Other Income" value={money(other, true)} hint="Laundry, fees, etc." icon={Receipt} tone="blue" />
        <StatCard label="Expenses" value={money(exp, true)} hint="All entries" icon={Receipt} tone="orange" />
        <StatCard label="Net Surplus" value={money(rent + other - exp, true)} hint="Income − expenses" icon={IndianRupee} tone="teal" />
        <StatCard label="Pending Rent" value={money(pend, true)} hint="All outstanding" icon={FileText} tone="rose" />
        <StatCard label="Deposits Held" value={money(held, true)} hint="Liability – not income" icon={Wallet} tone="lavender" />
      </div>
      <ChartCard title="Income vs Expenses" subtitle="Monthly, excludes refundable deposits"><MoneyBars data={data} keys={[['Income', 'Income'], ['Expenses', 'Expenses']]} colors={[C[0], C[1]]} /></ChartCard>
      <div className="card overflow-x-auto"><table className="w-full"><thead><tr className="bg-slate-50"><th className="th">Property</th><th className="th text-right">Income</th><th className="th text-right">Expenses</th><th className="th text-right">Surplus</th><th className="th text-right">Margin</th></tr></thead><tbody>
        {props.map(({ p, rv, ex }) => <tr key={p.id} className="border-t border-slate-100 hover:bg-slate-50 cursor-pointer" onClick={() => dr.view('property', p.id)}><td className="td font-medium text-ink-900">{p.name}</td><td className="td text-right">{money(rv)}</td><td className="td text-right">{money(ex)}</td><td className={cx('td text-right font-medium', rv - ex < 0 ? 'text-rose-600' : 'text-emerald-600')}>{money(rv - ex)}</td><td className="td text-right">{rv ? Math.round(((rv - ex) / rv) * 100) : 0}%</td></tr>)}
      </tbody></table></div>
    </div>
  );
}

export default function Finance() {
  const { s, can } = useApp(); const dr = useDrawers();
  const pending = s.invoices.filter((i) => i.outstanding > 0);
  const invActs = (r) => [{ label: 'Print Invoice', icon: Printer, onClick: () => dr.doc('invoice', { id: r.id }) }, { label: 'Collect Payment', icon: IndianRupee, tone: 'primary', show: r.outstanding > 0 && can('collectRent'), onClick: () => dr.workflow('collect', { tenantId: r.tenantId, invoiceId: r.id }) }];
  const expActs = (r) => [{ label: 'Approve', icon: CheckCircle2, tone: 'primary', show: r.approval === 'Pending' && can('approveExpense'), onClick: () => { approveExpense(r.id); toast.success('Expense approved'); } }];
  return (
    <TabbedPage title="Rent & Finance" subtitle="Billing, collections, deposits, expenses and financial summary"
      actions={<>{can('add') && <button className="btn-outline" onClick={() => dr.workflow('billing')}><FilePlus2 className="w-3.5 h-3.5" />Generate Invoices</button>}{can('collectRent') && <button className="btn-primary" onClick={() => dr.workflow('collect')}><IndianRupee className="w-3.5 h-3.5" />Collect Rent</button>}</>}
      tabs={[
        { id: 'structure', label: 'Rent Structure', render: () => <div className="space-y-2.5"><div className="card px-4 py-2.5 text-xs text-ink-600">Rent precedence: <b>Tenant-specific → Bed → Room → Property</b>. Room and bed rents come from Rooms & Occupancy; add structures here for discounts, additional charges and custom billing cycles.</div><CrudPage entityKey="rentStructures" /></div> },
        { id: 'billing', label: 'Monthly Billing', render: () => <Billing /> },
        { id: 'invoices', label: 'Invoices', count: s.invoices.length, render: () => <CrudPage entityKey="invoices" rowActions={invActs} addLabel="Create Invoice" /> },
        { id: 'collection', label: 'Rent Collection', render: () => <Collection /> },
        { id: 'pending', label: 'Pending Payments', count: pending.length, render: () => <CrudPage entityKey="invoices" rows={pending} rowActions={(r) => [...invActs(r), { label: 'Outstanding Statement', icon: FileText, onClick: () => dr.doc('statement', { tenantId: r.tenantId }) }]} hideAdd /> },
        { id: 'deposits', label: 'Security Deposits', render: () => <Deposits /> },
        { id: 'expenses', label: 'Expenses', render: () => <CrudPage entityKey="expenses" rowActions={expActs} addLabel="Add Expense" toolbar={can('add') && <button className="btn-outline" onClick={() => { const m = window.prompt('Generate recurring expenses for month (YYYY-MM):', currentMonth()); if (!m) return; try { const n = generateRecurring(m); toast.success(`${n} recurring expenses created as Pending`); } catch (e) { toast.error(e.message); } }}><Repeat className="w-3.5 h-3.5" />Generate Recurring</button>} bulkActions={can('approveExpense') ? [{ label: 'Approve selected', run: (ids, done) => { ids.forEach((id) => approveExpense(id)); toast.success(`${ids.length} approved`); done(); } }] : []} /> },
        { id: 'income', label: 'Other Income', render: () => <CrudPage entityKey="income" addLabel="Add Income" /> },
        { id: 'history', label: 'Payment History', render: () => <CrudPage entityKey="receipts" rowActions={(r) => [{ label: 'Print Receipt', icon: Printer, onClick: () => dr.doc('receipt', { id: r.id }) }]} /> },
        { id: 'summary', label: 'Financial Summary', render: () => <Summary /> },
      ]} />
  );
}
