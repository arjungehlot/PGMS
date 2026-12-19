import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from 'lucide-react';
import { cx } from '../../utils/format';

export default function Pagination({ table, total }) {
  const { pageIndex, pageSize } = table.getState().pagination; const pages = table.getPageCount();
  const from = total ? pageIndex * pageSize + 1 : 0, to = Math.min(total, (pageIndex + 1) * pageSize);
  const nums = []; const start = Math.max(0, Math.min(pageIndex - 2, pages - 5)); for (let i = start; i < Math.min(pages, start + 5); i++) nums.push(i);
  const B = ({ onClick, disabled, children, active }) => <button onClick={onClick} disabled={disabled} className={cx('min-w-7 h-7 px-1.5 inline-flex items-center justify-center rounded-md text-xs font-medium border transition-colors disabled:opacity-40 disabled:cursor-not-allowed', active ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-ink-600 border-slate-200 hover:bg-slate-50')}>{children}</button>;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-t border-slate-200 bg-white rounded-b-xl text-xs text-ink-500">
      <div className="flex items-center gap-2">
        <span>Showing <b className="text-ink-700">{from}–{to}</b> of <b className="text-ink-700">{total}</b></span>
        <select value={pageSize} onChange={(e) => table.setPageSize(Number(e.target.value))} className="h-7 rounded-md border border-slate-200 text-xs px-1.5 bg-white">{[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n} / page</option>)}</select>
      </div>
      <div className="flex items-center gap-1">
        <B onClick={() => table.setPageIndex(0)} disabled={!table.getCanPreviousPage()}><ChevronFirst className="w-3.5 h-3.5" /></B>
        <B onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}><ChevronLeft className="w-3.5 h-3.5" /></B>
        {nums.map((n) => <B key={n} active={n === pageIndex} onClick={() => table.setPageIndex(n)}>{n + 1}</B>)}
        <B onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}><ChevronRight className="w-3.5 h-3.5" /></B>
        <B onClick={() => table.setPageIndex(pages - 1)} disabled={!table.getCanNextPage()}><ChevronLast className="w-3.5 h-3.5" /></B>
        <span className="ml-2 hidden sm:inline">Page <b className="text-ink-700">{pages ? pageIndex + 1 : 0}</b> / {pages}</span>
      </div>
    </div>
  );
}
