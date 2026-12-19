import { Fragment, useEffect, useMemo, useState } from 'react';
import { flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import StatusBadge from './StatusBadge';
import Pagination from './Pagination';
import EmptyState from './EmptyState';
import { money, fmtDate, num, pct, cx } from '../../utils/format';

// Cell formatting by declared type
export function formatCell(type, v) {
  if (v == null || v === '') return type === 'money' ? '—' : <span className="text-ink-400">—</span>;
  switch (type) {
    case 'money': return money(v);
    case 'date': return fmtDate(v);
    case 'num': return num(v);
    case 'num1': return Number(v).toFixed(1);
    case 'pct': return pct(v, 1);
    case 'badge': return <StatusBadge value={v} />;
    case 'longtext': return <span className="block max-w-[220px] truncate" title={String(v)}>{v}</span>;
    case 'mono': return <span className="font-mono text-[11.5px] text-ink-500">{v}</span>;
    default: return v;
  }
}
const RIGHT = ['money', 'num', 'num1', 'pct'];

/**
 * columns: [{ key, header, type, accessor(row), render(row, value), align, sortable, mobile }]
 */
export default function DataTable({ data, columns, onRowClick, renderExpanded, selectable, selected, onSelect, actions, rowKey = 'id', emptyState, pageSize = 10, hidden = [], dense }) {
  const [expanded, setExpanded] = useState(null);
  const cols = useMemo(() => columns.filter((c) => !hidden.includes(c.key)).map((c) => ({
    id: c.key, header: c.header, meta: c, enableSorting: c.sortable !== false,
    accessorFn: (r) => (c.accessor ? c.accessor(r) : r[c.key]),
    sortingFn: RIGHT.includes(c.type) ? (a, b, id) => (Number(a.getValue(id)) || 0) - (Number(b.getValue(id)) || 0) : 'alphanumeric',
    cell: ({ row, getValue }) => (c.render ? c.render(row.original, getValue()) : formatCell(c.type, getValue())),
  })), [columns, hidden]);
  const table = useReactTable({ data, columns: cols, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getPaginationRowModel: getPaginationRowModel(), initialState: { pagination: { pageSize } }, autoResetPageIndex: true });
  useEffect(() => { setExpanded(null); }, [data]);
  const rows = table.getRowModel().rows;
  const pageIds = rows.map((r) => r.original[rowKey]);
  const allOn = selectable && pageIds.length > 0 && pageIds.every((id) => selected?.has(id));
  const toggleAll = () => { const n = new Set(selected); pageIds.forEach((id) => (allOn ? n.delete(id) : n.add(id))); onSelect(n); };
  const toggle = (id) => { const n = new Set(selected); n.has(id) ? n.delete(id) : n.add(id); onSelect(n); };
  const colSpan = cols.length + (selectable ? 1 : 0) + (renderExpanded ? 1 : 0) + (actions ? 1 : 0);
  const mobileCols = cols.filter((c) => c.meta.mobile !== false).slice(0, 8);

  return (
    <div className="card overflow-hidden">
      {/* Desktop table */}
      <div className="hidden md:block overflow-auto max-h-[calc(100vh-300px)] min-h-[120px]">
        <table className="w-full border-separate border-spacing-0">
          <thead className="sticky top-0 z-10">
            <tr className="bg-slate-50">
              {renderExpanded && <th className="th w-8 bg-slate-50 border-b border-slate-200" />}
              {selectable && <th className="th w-8 bg-slate-50 border-b border-slate-200"><input type="checkbox" checked={allOn} onChange={toggleAll} className="w-3.5 h-3.5 accent-teal-600" /></th>}
              {table.getHeaderGroups()[0].headers.map((h) => {
                const m = h.column.columnDef.meta; const s = h.column.getIsSorted();
                return (
                  <th key={h.id} className={cx('th bg-slate-50 border-b border-slate-200', RIGHT.includes(m.type) && 'text-right', m.align === 'center' && 'text-center')}>
                    {m.sortable === false ? h.column.columnDef.header : (
                      <button className="inline-flex items-center gap-1 hover:text-ink-800" onClick={h.column.getToggleSortingHandler()}>
                        {h.column.columnDef.header}{s === 'asc' ? <ArrowUp className="w-3 h-3 text-primary-600" /> : s === 'desc' ? <ArrowDown className="w-3 h-3 text-primary-600" /> : <ArrowUpDown className="w-3 h-3 opacity-40" />}
                      </button>)}
                  </th>);
              })}
              {actions && <th className="th text-right bg-slate-50 border-b border-slate-200 sticky right-0">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const rec = row.original; const id = rec[rowKey]; const open = expanded === id;
              return (
                <Fragment key={row.id}>
                  <tr onClick={() => onRowClick?.(rec)} className={cx('group transition-colors hover:bg-primary-50/40', onRowClick && 'cursor-pointer', selected?.has(id) && 'bg-primary-50/60')}>
                    {renderExpanded && <td className="td w-8 border-b border-slate-100" onClick={(e) => e.stopPropagation()}><button className="icon-btn !w-6 !h-6" onClick={() => setExpanded(open ? null : id)} aria-label="Expand"><ChevronRight className={cx('w-3.5 h-3.5 transition-transform', open && 'rotate-90')} /></button></td>}
                    {selectable && <td className="td w-8 border-b border-slate-100" onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={selected?.has(id) || false} onChange={() => toggle(id)} className="w-3.5 h-3.5 accent-teal-600" /></td>}
                    {row.getVisibleCells().map((cell) => { const m = cell.column.columnDef.meta; return <td key={cell.id} className={cx('td border-b border-slate-100', dense ? 'py-1' : '', RIGHT.includes(m.type) && 'text-right tabular-nums', m.align === 'center' && 'text-center', m.strong && 'font-medium text-ink-900')}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>; })}
                    {actions && <td className="td border-b border-slate-100 text-right sticky right-0 bg-white/95 group-hover:bg-primary-50/80" onClick={(e) => e.stopPropagation()}>{actions(rec)}</td>}
                  </tr>
                  <AnimatePresence initial={false}>
                    {open && renderExpanded && (
                      <tr><td colSpan={colSpan} className="p-0 border-b border-slate-100 bg-slate-50/70">
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden"><div className="px-12 py-3 text-xs text-ink-600 whitespace-normal">{renderExpanded(rec)}</div></motion.div>
                      </td></tr>
                    )}
                  </AnimatePresence>
                </Fragment>
              );
            })}
          </tbody>
        </table>
        {!rows.length && (emptyState || <EmptyState />)}
      </div>
      {/* Mobile cards */}
      <div className="md:hidden p-2.5 space-y-2.5 bg-slate-50/70">
        {rows.map((row) => {
          const rec = row.original;
          const cells = row.getAllCells().filter((c) => c.column.columnDef.meta.mobile !== false);
          const title = cells.find((c) => c.column.columnDef.meta.strong) || cells[0];
          const badge = cells.find((c) => c !== title && c.column.columnDef.meta.type === 'badge');
          const allMoney = cells.filter((c) => c !== title && c.column.columnDef.meta.type === 'money');
          const pref = allMoney.filter((c) => /total|paid|balance|outstanding|amount|rent|due/i.test(c.column.columnDef.header));
          const moneyCells = (pref.length >= 2 ? pref : allMoney).slice(-3);
          const rest = cells.filter((c) => c !== title && c !== badge && !moneyCells.includes(c) && c.column.columnDef.meta.type !== 'money').slice(0, 6);
          const tv = title ? String(title.getValue() ?? '?') : '?';
          const render = (c) => flexRender(c.column.columnDef.cell, c.getContext());
          return (
            <div key={row.id} onClick={() => onRowClick?.(rec)} className={cx('relative bg-white rounded-xl border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,.05)] overflow-hidden', onRowClick && 'active:bg-slate-50')}>
              <span className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-primary-500 to-teal-300" />
              <div className="pl-4 pr-3 pt-3 pb-2.5">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 shrink-0 rounded-lg bg-primary-50 text-primary-700 grid place-items-center text-[12px] font-bold">{tv.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '#'}</div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] uppercase tracking-wide text-ink-400 leading-none mb-0.5">{title?.column.columnDef.header}</div>
                    <div className="text-[14px] font-semibold text-ink-900 leading-tight truncate">{title && render(title)}</div>
                  </div>
                  {badge && <div className="shrink-0 pt-0.5">{render(badge)}</div>}
                </div>
                {rest.length > 0 && (
                  <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2">
                    {rest.map((c) => (
                      <div key={c.id} className="min-w-0">
                        <div className="text-[10px] uppercase tracking-wide text-ink-400 leading-none mb-1">{c.column.columnDef.header}</div>
                        <div className="text-[12.5px] text-ink-800 truncate">{render(c)}</div>
                      </div>))}
                  </div>)}
              </div>
              {moneyCells.length > 0 && (
                <div className="pl-4 pr-3 py-2 bg-primary-50/50 border-t border-primary-100/60 grid gap-2" style={{ gridTemplateColumns: `repeat(${moneyCells.length}, minmax(0,1fr))` }}>
                  {moneyCells.map((c) => (
                    <div key={c.id} className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wide text-ink-500 leading-none mb-1">{c.column.columnDef.header}</div>
                      <div className="text-[13px] font-semibold text-ink-900 tabular-nums truncate">{render(c)}</div>
                    </div>))}
                </div>)}
              {actions && <div className="pl-4 pr-2 py-1 border-t border-slate-100 flex items-center justify-between" onClick={(e) => e.stopPropagation()}>
                <span className="text-[10.5px] text-ink-400">{onRowClick ? 'Tap card for details' : ''}</span>
                <div>{actions(rec)}</div>
              </div>}
            </div>);
        })}
        {!rows.length && (emptyState || <EmptyState />)}
      </div>
      <Pagination table={table} total={data.length} />
    </div>
  );
}
