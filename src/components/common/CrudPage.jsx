import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Eye, Pencil, Copy, Trash2, Columns3, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../../context/AppContext';
import { useDrawers } from '../../context/DrawerContext';
import { ENTITIES } from '../../config/entities';
import { db } from '../../services/dataService';
import DataTable from './DataTable';
import FilterBar from './FilterBar';
import ConfirmDialog from './ConfirmDialog';
import ExportButton from './ExportButton';
import { cx } from '../../utils/format';

const str = (v) => (v == null ? '' : String(v));

/**
 * Universal CRUD list page. Everything (columns, form, filters, save/delete) comes from config/entities.jsx.
 */
export default function CrudPage({ entityKey, rows: rowsProp, columns: colsOverride, extraFilters = [], toolbar, rowActions, bulkActions = [], hideAdd, addPreset = {}, addLabel, pageSize = 10, onRowClick, title, hideFilters, forceStatus, exportName }) {
  const ent = ENTITIES[entityKey];
  const { s, state, idx, can, visibleProperties, propertyId } = useApp();
  const drawers = useDrawers();
  const [sp] = useSearchParams();
  const [q, setQ] = useState(''); const [prop, setProp] = useState('all'); const [status, setStatus] = useState(() => (sp.get('status') && (ENTITIES[entityKey].statusOptions || []).includes(sp.get('status')) ? sp.get('status') : 'all')); const [cat, setCat] = useState('all'); const [extra, setExtra] = useState({}); const [dates, setDates] = useState({ from: '', to: '' });
  const [selected, setSelected] = useState(new Set()); const [hidden, setHidden] = useState([]); const [menu, setMenu] = useState(false); const [confirm, setConfirm] = useState(null);

  const columns = useMemo(() => colsOverride || ent.columns({ idx, state, s }), [colsOverride, ent, idx, state, s]);
  const base = rowsProp || s[entityKey] || [];
  const colOf = (key) => columns.find((c) => c.key === key);
  const valOf = (r, key) => { const c = colOf(key); return c?.accessor ? c.accessor(r) : r[key]; };

  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return base.filter((r) => {
      if (prop !== 'all' && r.propertyId && r.propertyId !== prop) return false;
      if (ent.statusKey && status !== 'all' && str(valOf(r, ent.statusKey)) !== status) return false;
      if (ent.categoryKey && cat !== 'all' && str(valOf(r, ent.categoryKey)) !== cat) return false;
      for (const f of extraFilters) { const v = extra[f.key]; if (v && v !== 'all' && str(f.accessor ? f.accessor(r) : r[f.key]) !== v) return false; }
      if (ent.dateKey && (dates.from || dates.to)) { const d = str(r[ent.dateKey]).slice(0, 10); if (dates.from && d < dates.from) return false; if (dates.to && d > dates.to) return false; }
      if (ql) {
        const hay = [...(ent.searchFields || []).map((k) => r[k]), ...columns.map((c) => (c.accessor ? c.accessor(r) : r[c.key]))].map(str).join(' ').toLowerCase();
        if (!hay.includes(ql)) return false;
      }
      return true;
    });
    // eslint-disable-next-line
  }, [base, q, prop, status, cat, extra, dates, columns]);

  const dirty = q || prop !== 'all' || status !== 'all' || cat !== 'all' || dates.from || dates.to || Object.values(extra).some((v) => v && v !== 'all');
  const clear = () => { setQ(''); setProp('all'); setStatus('all'); setCat('all'); setExtra({}); setDates({ from: '', to: '' }); };

  const editable = !ent.readonly && ent.fields.length > 0;
  const canDel = !ent.readonly && can('delete');
  const doDelete = (ids) => {
    try {
      ids.forEach((id) => { const rec = base.find((r) => r.id === id) || state[entityKey]?.find((r) => r.id === id); const msg = ent.canDelete?.(state, rec); if (msg) throw new Error(`${rec?.name || rec?.number || id}: ${msg}`); });
      ids.forEach((id) => ent.remove(id));
      toast.success(`${ids.length} ${ids.length > 1 ? ent.plural : ent.singular} deleted`); setSelected(new Set());
    } catch (e) { toast.error(e.message); }
    setConfirm(null);
  };
  const view = (r) => (onRowClick ? onRowClick(r) : ent.detail ? drawers.view(ent.detail, r.id) : drawers.view('generic', r.id, { entity: entityKey }));
  const exportCols = columns.map((c) => ({ header: c.header, value: (r) => (c.accessor ? c.accessor(r) : r[c.key]) }));
  const selRows = filtered.filter((r) => selected.has(r.id));
  const showProp = visibleProperties.length > 1 && filtered.some((r) => r.propertyId) && propertyId === 'all';
  const selects = [
    showProp && { label: 'Property', value: prop, onChange: setProp, options: visibleProperties.map((p) => ({ value: p.id, label: p.name })), className: 'w-40' },
    ent.statusKey && !forceStatus && { label: 'Status', value: status, onChange: setStatus, options: ent.statusOptions || [] },
    ent.categoryKey && { label: 'Category', value: cat, onChange: setCat, options: ent.categoryOptions || [], className: 'w-40' },
    ...extraFilters.map((f) => ({ label: f.label, value: extra[f.key] || 'all', onChange: (v) => setExtra({ ...extra, [f.key]: v }), options: f.options, className: f.className })),
  ].filter(Boolean);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {!hideFilters ? <FilterBar search={q} onSearch={setQ} searchPlaceholder={`Search ${ent.plural.toLowerCase()}…`} selects={selects} dates={ent.dateKey ? { ...dates, onChange: setDates } : null} onClear={clear} dirty={dirty} /> : <div className="font-semibold text-ink-800">{title}</div>}
        <div className="flex items-center gap-2 flex-wrap">
          {toolbar}
          <div className="relative">
            <button className="btn-outline" onClick={() => setMenu(!menu)}><Columns3 className="w-3.5 h-3.5" />Columns</button>
            {menu && (<><div className="fixed inset-0 z-20" onClick={() => setMenu(false)} /><div className="absolute right-0 mt-1 z-30 w-48 card p-2 max-h-72 overflow-auto">{columns.map((c) => <label key={c.key} className="flex items-center gap-2 px-2 py-1 text-xs rounded hover:bg-slate-50 cursor-pointer"><input type="checkbox" className="accent-teal-600" checked={!hidden.includes(c.key)} onChange={() => setHidden(hidden.includes(c.key) ? hidden.filter((x) => x !== c.key) : [...hidden, c.key])} />{c.header}</label>)}</div></>)}
          </div>
          <ExportButton name={exportName || entityKey} rows={selRows.length ? selRows : filtered} columns={exportCols} label={selRows.length ? `Export (${selRows.length})` : 'Export CSV'} />
          {!hideAdd && editable && can('add') && <button className="btn-primary" onClick={() => drawers.form(entityKey, null, addPreset)}><Plus className="w-3.5 h-3.5" />{addLabel || `Add ${ent.singular}`}</button>}
        </div>
      </div>

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 px-3 py-2 rounded-xl bg-primary-50 border border-primary-100 text-xs">
          <b className="text-primary-700">{selected.size} selected</b>
          {editable && ent.statusKey && ent.fields.some((f) => f.name === ent.statusKey) && can('edit') && (
            <select className="input w-40 h-7" value="" onChange={(e) => { if (!e.target.value) return; try { db.updateMany(entityKey, [...selected], { [ent.statusKey]: e.target.value }); toast.success(`Status set to ${e.target.value}`); setSelected(new Set()); } catch (er) { toast.error(er.message); } }}><option value="">Bulk set status…</option>{(ent.statusOptions || []).map((o) => <option key={o}>{o}</option>)}</select>)}
          {bulkActions.map((b) => <button key={b.label} className="btn-outline btn-sm" onClick={() => b.run([...selected], () => setSelected(new Set()))}>{b.label}</button>)}
          {canDel && <button className="btn-sm btn bg-rose-600 text-white hover:bg-rose-700" onClick={() => setConfirm({ ids: [...selected] })}><Trash2 className="w-3.5 h-3.5" />Delete</button>}
          <button className="btn-ghost btn-sm ml-auto" onClick={() => setSelected(new Set())}>Clear selection</button>
        </div>
      )}

      <DataTable data={filtered} columns={columns} hidden={hidden} pageSize={pageSize} selectable={!ent.readonly || bulkActions.length > 0} selected={selected} onSelect={setSelected} onRowClick={view} renderExpanded={ent.expand}
        actions={(r) => (
          <div className="inline-flex items-center gap-0.5">
            {rowActions?.(r)?.filter((a) => a && a.show !== false).map((a) => <button key={a.label} title={a.label} onClick={() => a.onClick(r)} className={cx('icon-btn', a.tone === 'primary' && 'text-primary-600 hover:bg-primary-50', a.tone === 'danger' && 'text-rose-600 hover:bg-rose-50')}><a.icon className="w-3.5 h-3.5" /></button>)}
            <button title="View" className="icon-btn" onClick={() => view(r)}><Eye className="w-3.5 h-3.5" /></button>
            {editable && can('edit') && <button title="Edit" className="icon-btn" onClick={() => drawers.form(entityKey, r.id)}><Pencil className="w-3.5 h-3.5" /></button>}
            {editable && ent.duplicable && can('add') && <button title="Duplicate" className="icon-btn" onClick={() => drawers.form(entityKey, null, { ...r, id: undefined, number: undefined, name: r.name ? `${r.name} (Copy)` : r.name, ...(entityKey === 'rooms' ? { number: '' } : {}), ...(entityKey === 'properties' ? { code: '' } : {}) })}><Copy className="w-3.5 h-3.5" /></button>}
            {canDel && <button title="Delete" className="icon-btn text-rose-500 hover:bg-rose-50 hover:text-rose-700" onClick={() => setConfirm({ ids: [r.id] })}><Trash2 className="w-3.5 h-3.5" /></button>}
          </div>)}
      />
      <ConfirmDialog open={!!confirm} danger title={`Delete ${confirm?.ids.length > 1 ? confirm.ids.length + ' records' : ent.singular}?`} message="This action cannot be undone. Related records are validated before deletion." confirmLabel="Delete" onCancel={() => setConfirm(null)} onConfirm={() => doDelete(confirm.ids)} />
    </div>
  );
}
