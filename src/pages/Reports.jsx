import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X, FileBarChart2 } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import DataTable from '../components/common/DataTable';
import FilterBar from '../components/common/FilterBar';
import ExportButton from '../components/common/ExportButton';
import { useApp } from '../context/AppContext';
import { REPORTS, REPORT_GROUPS, runReport } from '../services/reportService';
import { formatCell } from '../components/common/DataTable';
import { cx, money, fmtDate, pct, num } from '../utils/format';
import { RANGE_PRESETS } from '../utils/dates';

const fmt = (type, v) => (v == null || v === '' ? '' : type === 'money' ? money(v) : type === 'date' ? fmtDate(v) : type === 'pct' ? pct(v, 1) : type === 'num1' ? Number(v).toFixed(1) : type === 'num' ? num(v) : v);

export default function Reports() {
  const { state, scopeKey, range, preset, can, org, s } = useApp();
  const allowed = REPORTS.filter((r) => can('financialReports') || !['Financial'].includes(r.group));
  const [id, setId] = useState(allowed[0].id);
  const rep = allowed.find((r) => r.id === id) || allowed[0];
  const [q, setQ] = useState(''); const [status, setStatus] = useState('all'); const [cat, setCat] = useState('all'); const [useGlobal, setUseGlobal] = useState(true); const [dr, setDr] = useState({ from: '', to: '' }); const [printing, setPrinting] = useState(false);
  const f = { propertyId: scopeKey, range: useGlobal ? range : dr, status, category: cat, search: q };
  const rows = useMemo(() => runReport(state, rep, f), [state, rep, scopeKey, range, dr, useGlobal, status, cat, q]);
  const base = useMemo(() => runReport(state, rep, { propertyId: scopeKey, range: { from: '', to: '' } }), [state, rep, scopeKey]);
  const statuses = [...new Set(base.map((r) => r.status).filter(Boolean))];
  const cats = rep.categories || [...new Set(base.map((r) => r.category).filter(Boolean))];
  const columns = rep.columns.map((c) => ({ key: c.key, header: c.header, type: c.type === 'text' ? undefined : c.type }));
  const exportCols = rep.columns.map((c) => ({ header: c.header, value: (r) => r[c.key] }));
  const totals = rep.columns.filter((c) => c.type === 'money').map((c) => [c.header, rows.reduce((a, r) => a + (Number(r[c.key]) || 0), 0)]);
  const pick = (r) => { setId(r.id); setQ(''); setStatus('all'); setCat('all'); };
  return (
    <div>
      <PageHeader title="Reports & Analytics" subtitle="Property-wise and consolidated reports with filters, CSV export and print" />
      <div className="grid lg:grid-cols-[230px_1fr] gap-3 items-start">
        <aside className="card p-2 lg:sticky lg:top-[72px] max-h-[calc(100vh-100px)] overflow-auto">
          {REPORT_GROUPS.map((g) => { const items = allowed.filter((r) => r.group === g); if (!items.length) return null; return (
            <div key={g} className="mb-2"><div className="section-title px-2 py-1">{g} Reports</div>{items.map((r) => <button key={r.id} onClick={() => pick(r)} className={cx('w-full text-left px-2.5 py-1.5 rounded-lg text-[12.5px]', r.id === id ? 'bg-primary-50 text-primary-700 font-semibold' : 'text-ink-600 hover:bg-slate-50')}>{r.title}</button>)}</div>); })}
        </aside>
        <div className="space-y-3 min-w-0">
          <div className="card p-3 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2"><div className="flex items-center gap-2"><FileBarChart2 className="w-4 h-4 text-primary-600" /><h2 className="font-semibold text-ink-900">{rep.title}</h2><span className="text-xs text-ink-400">{rows.length} rows</span></div>
              <div className="flex gap-2"><ExportButton name={rep.id} rows={rows} columns={exportCols} /><button className="btn-outline" onClick={() => setPrinting(true)}><Printer className="w-3.5 h-3.5" />Print</button></div></div>
            <FilterBar search={q} onSearch={setQ} searchPlaceholder="Search in report…" selects={[statuses.length > 0 && { label: 'Status', value: status, onChange: setStatus, options: statuses }, cats.length > 0 && { label: 'Category', value: cat, onChange: setCat, options: cats, className: 'w-40' }].filter(Boolean)} dates={!useGlobal ? { ...dr, onChange: setDr } : null} onClear={() => { setQ(''); setStatus('all'); setCat('all'); }} dirty={q || status !== 'all' || cat !== 'all'}>
              <label className="inline-flex items-center gap-1.5 text-xs text-ink-600"><input type="checkbox" className="accent-teal-600" checked={useGlobal} onChange={(e) => setUseGlobal(e.target.checked)} />Use header range ({RANGE_PRESETS.find((r) => r.id === preset)?.label})</label>
            </FilterBar>
            {totals.length > 0 && <div className="flex flex-wrap gap-4 pt-1 text-xs">{totals.map(([l, v]) => <span key={l} className="text-ink-500">{l}: <b className="text-ink-900">{money(v)}</b></span>)}</div>}
          </div>
          <DataTable key={rep.id} data={rows} columns={columns} pageSize={25} />
        </div>
      </div>
      {printing && createPortal(
        <div className="print-overlay fixed inset-0 z-[400] bg-slate-200/95 overflow-auto p-4 sm:p-8">
          <div className="no-print max-w-[1000px] mx-auto mb-3 flex justify-end gap-2"><button className="btn-primary" onClick={() => window.print()}><Printer className="w-3.5 h-3.5" />Print / Save as PDF</button><button className="btn-outline" onClick={() => setPrinting(false)}><X className="w-3.5 h-3.5" />Close</button></div>
          <div className="print-sheet print-doc bg-white mx-auto max-w-[1000px] shadow-xl p-8 text-[11.5px]">
            <div className="border-b-2 border-teal-700 pb-2 mb-3"><div className="text-lg font-extrabold text-teal-800">{org.name}</div><div className="font-semibold">{rep.title}</div><div className="text-slate-500">{scopeKey === 'all' ? 'All properties' : s.properties.map((p) => p.name).join(', ')} • Generated {fmtDate(new Date())} • {rows.length} rows</div></div>
            <table className="w-full"><thead><tr className="bg-slate-100">{rep.columns.map((c) => <th key={c.key} className="p-1.5 text-left">{c.header}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i} className="border-b border-slate-100">{rep.columns.map((c) => <td key={c.key} className={cx('p-1.5', ['money', 'num', 'pct', 'num1'].includes(c.type) && 'text-right')}>{fmt(c.type, r[c.key])}</td>)}</tr>)}</tbody></table>
          </div>
        </div>, document.body)}
    </div>
  );
}
