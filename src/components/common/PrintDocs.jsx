import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { money, fmtDate, fmtMonth } from '../../utils/format';
import { invStatus, tenantOutstanding } from '../../services/selectors';
import { depositBalance } from '../../services/depositService';

function Sheet({ title, no, prop, children, right }) {
  const { org, idx } = useApp(); const p = prop;
  return (
    <div className="print-sheet print-doc bg-white mx-auto max-w-[820px] shadow-xl border border-slate-200 p-8 text-[12.5px] text-slate-800">
      <div className="flex justify-between items-start border-b-2 border-teal-700 pb-4">
        <div><div className="text-[20px] font-extrabold text-teal-800 leading-tight">{org.name}</div><div className="text-[13px] font-semibold text-slate-700 mt-0.5">{p?.name}{p?.code ? ` (${p.code})` : ''}</div><div className="text-[11.5px] text-slate-500 mt-1 max-w-sm">{p?.address}, {p?.city}, {p?.state} {p?.pin}<br />{p?.mobile} • {p?.email}</div></div>
        <div className="text-right"><div className="text-[18px] font-bold tracking-wide text-slate-900 uppercase">{title}</div><div className="text-[12px] font-mono text-slate-600 mt-1">{no}</div>{right}</div>
      </div>
      {children}
      <div className="flex justify-between items-end mt-12 text-[11px] text-slate-500"><div>This is a computer-generated document.<br />GSTIN: {org.gstin}</div><div className="text-center"><div className="border-t border-slate-400 w-48 pt-1">Authorized Signature</div></div></div>
    </div>
  );
}
const Row = ({ l, v, b }) => <div className={`flex justify-between py-1.5 border-b border-slate-100 ${b ? 'font-bold text-[13.5px]' : ''}`}><span>{l}</span><span className="tabular-nums">{v}</span></div>;
const TenantBlock = ({ t, idx, extra }) => (
  <div className="grid grid-cols-2 gap-6 mt-5 text-[12px]">
    <div><div className="text-[10.5px] uppercase tracking-wider text-slate-400 mb-1">Billed To</div><div className="font-semibold text-[13px]">{t?.name}</div><div>{t?.mobile}</div><div>Tenant ID: {t?.id}</div></div>
    <div><div className="text-[10.5px] uppercase tracking-wider text-slate-400 mb-1">Accommodation</div><div>Room {idx.rnum(t?.roomId)} • Bed {idx.bnum(t?.bedId)}</div>{extra}</div>
  </div>
);

export default function PrintDocs({ type, params, onClose }) {
  const { state, idx } = useApp();
  let body = null;
  if (type === 'invoice') {
    const i = idx.invoice[params.id]; if (i) { const t = idx.tenant[i.tenantId]; const lines = [['Base Rent' + (i.prorated ? ' (prorated)' : ''), i.baseRent], ['Electricity Charges', i.electricity], ['Water Charges', i.water], ['Food / Mess Charges', i.food], ['Laundry Charges', i.laundry], ['Maintenance Charges', i.maintenance], ['Other Charges', i.other]].filter(([, v]) => v);
      const pays = state.receipts.filter((r) => (r.invoiceIds || []).includes(i.id));
      body = <Sheet title="Rent Invoice" no={i.number} prop={idx.property[i.propertyId]} right={<div className="mt-1 text-[11.5px]">Status: <b>{invStatus(i)}</b></div>}>
        <TenantBlock t={t} idx={idx} extra={<><div>Billing Period: {fmtDate(i.billingStart)} – {fmtDate(i.billingEnd)}</div><div>Due Date: <b>{fmtDate(i.dueDate)}</b></div></>} />
        <table className="w-full mt-6 text-[12.5px]"><thead><tr className="bg-slate-100 text-left"><th className="p-2">Description</th><th className="p-2 text-right">Amount</th></tr></thead><tbody>{lines.map(([l, v]) => <tr key={l} className="border-b border-slate-100"><td className="p-2">{l}</td><td className="p-2 text-right tabular-nums">{money(v)}</td></tr>)}{i.discount > 0 && <tr className="border-b"><td className="p-2">Discount</td><td className="p-2 text-right text-emerald-700">− {money(i.discount)}</td></tr>}</tbody></table>
        <div className="ml-auto w-72 mt-3"><Row l="Invoice Total" v={money(i.total)} b /><Row l="Paid" v={money(i.paid)} /><Row l="Balance" v={money(i.outstanding)} b />{i.previousBalance > 0 && <Row l="Previous dues (separate invoices)" v={money(i.previousBalance)} />}</div>
        {pays.length > 0 && <div className="mt-4"><div className="font-semibold mb-1">Payment Details</div>{pays.map((r) => <div key={r.id} className="text-[11.5px] text-slate-600">{r.number} • {fmtDate(r.date)} • {r.mode}{r.reference ? ` (${r.reference})` : ''} • {money(r.amount)}</div>)}</div>}
      </Sheet>; }
  } else if (type === 'receipt') {
    const r = state.receipts.find((x) => x.id === params.id); if (r) { const t = idx.tenant[r.tenantId];
      body = <Sheet title="Payment Receipt" no={r.number} prop={idx.property[r.propertyId]} right={<div className="mt-1 text-[11.5px]">Date: {fmtDate(r.date)}</div>}>
        <TenantBlock t={t} idx={idx} />
        <div className="mt-6 rounded-xl border border-teal-200 bg-teal-50/60 p-5 text-center"><div className="text-[11px] uppercase tracking-wider text-teal-700">Amount Received</div><div className="text-[30px] font-extrabold text-teal-800">{money(r.amount)}</div></div>
        <div className="mt-5 grid grid-cols-2 gap-x-8"><Row l="Payment Mode" v={r.mode} /><Row l="Reference" v={r.reference || '—'} /><Row l="Payment Type" v={r.type} /><Row l="Collected By" v={r.collectedBy} /></div>
        <div className="mt-4"><div className="font-semibold mb-1">Applied Towards</div>{(r.allocations || []).length ? r.allocations.map((a) => <div key={a.invoiceId} className="text-[12px]">{idx.invoice[a.invoiceId]?.number} ({fmtMonth(idx.invoice[a.invoiceId]?.month || '')}) – {money(a.amount)}</div>) : (r.invoiceIds || []).length ? r.invoiceIds.map((x) => <div key={x} className="text-[12px]">{idx.invoice[x]?.number}</div>) : <div className="text-[12px]">Advance rent payment</div>}</div>
        {r.remarks && <div className="mt-3 text-[11.5px] text-slate-500">Remarks: {r.remarks}</div>}
      </Sheet>; }
  } else if (type === 'depositReceipt') {
    const d = state.securityDeposits.find((x) => x.id === params.id); if (d) { const t = idx.tenant[d.tenantId];
      body = <Sheet title="Deposit Receipt" no={d.id} prop={idx.property[d.propertyId]} right={<div className="mt-1 text-[11.5px]">Date: {fmtDate(d.receivedDate)}</div>}>
        <TenantBlock t={t} idx={idx} /><div className="mt-6 rounded-xl border border-sky-200 bg-sky-50/60 p-5 text-center"><div className="text-[11px] uppercase tracking-wider text-sky-700">Refundable Security Deposit Received</div><div className="text-[30px] font-extrabold text-sky-800">{money(d.amount)}</div></div>
        <div className="ml-auto w-72 mt-4"><Row l="Deposit Received" v={money(d.amount)} /><Row l="Deductions" v={money(d.deductions)} /><Row l="Refunded" v={money(d.refunded)} /><Row l="Refundable Balance" v={money(depositBalance(d))} b /></div>
        <div className="mt-4 text-[11px] text-slate-500">Security deposit is refundable subject to deductions on check-out and is not rental income.</div></Sheet>; }
  } else if (type === 'statement' || type === 'ledger') {
    const t = idx.tenant[params.tenantId]; if (t) {
      const invs = state.invoices.filter((i) => i.tenantId === t.id).sort((a, b) => a.month.localeCompare(b.month)); const rcs = state.receipts.filter((r) => r.tenantId === t.id);
      const entries = [...invs.map((i) => ({ d: i.billingStart, ref: i.number, desc: `Rent invoice – ${fmtMonth(i.month)}`, dr: i.total, cr: 0 })), ...rcs.map((r) => ({ d: r.date, ref: r.number, desc: `Payment (${r.mode})${r.type === 'Advance' ? ' – advance' : ''}`, dr: 0, cr: r.amount }))].sort((a, b) => a.d.localeCompare(b.d));
      let bal = 0;
      if (type === 'statement') {
        const open = invs.filter((i) => i.outstanding > 0);
        body = <Sheet title="Outstanding Statement" no={`STM-${t.id}`} prop={idx.property[t.propertyId]} right={<div className="mt-1 text-[11.5px]">As on {fmtDate(new Date())}</div>}><TenantBlock t={t} idx={idx} />
          <table className="w-full mt-6"><thead><tr className="bg-slate-100 text-left"><th className="p-2">Invoice</th><th className="p-2">Month</th><th className="p-2">Due</th><th className="p-2 text-right">Total</th><th className="p-2 text-right">Paid</th><th className="p-2 text-right">Outstanding</th></tr></thead><tbody>{open.map((i) => <tr key={i.id} className="border-b border-slate-100"><td className="p-2 font-mono text-[11.5px]">{i.number}</td><td className="p-2">{fmtMonth(i.month)}</td><td className="p-2">{fmtDate(i.dueDate)}</td><td className="p-2 text-right">{money(i.total)}</td><td className="p-2 text-right">{money(i.paid)}</td><td className="p-2 text-right font-semibold">{money(i.outstanding)}</td></tr>)}</tbody></table>
          <div className="ml-auto w-72 mt-3"><Row l="Total Outstanding" v={money(tenantOutstanding(state, t.id))} b /></div></Sheet>;
      } else body = <Sheet title="Tenant Ledger" no={`LDG-${t.id}`} prop={idx.property[t.propertyId]}><TenantBlock t={t} idx={idx} />
        <table className="w-full mt-6"><thead><tr className="bg-slate-100 text-left"><th className="p-2">Date</th><th className="p-2">Reference</th><th className="p-2">Description</th><th className="p-2 text-right">Debit</th><th className="p-2 text-right">Credit</th><th className="p-2 text-right">Balance</th></tr></thead><tbody>{entries.map((e, k) => { bal += e.dr - e.cr; return <tr key={k} className="border-b border-slate-100"><td className="p-2">{fmtDate(e.d)}</td><td className="p-2 font-mono text-[11px]">{e.ref}</td><td className="p-2">{e.desc}</td><td className="p-2 text-right">{e.dr ? money(e.dr) : ''}</td><td className="p-2 text-right">{e.cr ? money(e.cr) : ''}</td><td className="p-2 text-right font-medium">{money(bal)}</td></tr>; })}</tbody></table></Sheet>;
    }
  } else if (type === 'settlement') {
    const c = state.checkouts.find((x) => x.id === params.id); if (c) { const t = idx.tenant[c.tenantId];
      body = <Sheet title="Final Settlement" no={c.id} prop={idx.property[c.propertyId]} right={<div className="mt-1 text-[11.5px]">Check-out: {fmtDate(c.checkoutDate)}</div>}><TenantBlock t={t} idx={idx} />
        <div className="mt-6 w-full max-w-md ml-auto"><Row l="Security Deposit Held" v={money(c.depositHeld + (c.deductions || 0) > 0 ? c.depositHeld : 0)} /><Row l="Less: Outstanding Rent" v={`− ${money(c.outstandingRent)}`} /><Row l="Less: Damages" v={`− ${money(c.damages)}`} />{c.otherDeductions > 0 && <Row l="Less: Other Deductions" v={`− ${money(c.otherDeductions)}`} />}<Row l="Net Refundable to Tenant" v={money(c.refundable)} b />{c.shortfall > 0 && <Row l="Balance payable by tenant" v={money(c.shortfall)} b />}</div>
        <div className="mt-4 text-[11.5px] text-slate-500">Settlement status: <b>{c.settlementStatus}</b>. {c.remarks}</div></Sheet>; }
  }
  return createPortal(
    <div className="print-overlay fixed inset-0 z-[400] bg-slate-200/95 overflow-auto p-4 sm:p-8">
      <div className="no-print max-w-[820px] mx-auto mb-3 flex justify-between items-center"><div className="text-sm font-semibold text-slate-700">Print preview</div><div className="flex gap-2"><button className="btn-primary" onClick={() => window.print()}><Printer className="w-3.5 h-3.5" />Print / Save as PDF</button><button className="btn-outline" onClick={onClose}><X className="w-3.5 h-3.5" />Close</button></div></div>
      {body || <div className="print-sheet bg-white max-w-[820px] mx-auto p-10 text-center text-slate-500">Document not found.</div>}
    </div>, document.body);
}
