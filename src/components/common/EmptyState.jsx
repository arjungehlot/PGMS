import { Inbox } from 'lucide-react';
export default function EmptyState({ title = 'No records found', hint = 'Try adjusting your filters or add a new record.', icon: Icon = Inbox, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mb-3"><Icon className="w-6 h-6 text-ink-400" /></div>
      <div className="font-semibold text-ink-700">{title}</div>
      <div className="text-xs text-ink-500 mt-1 max-w-xs">{hint}</div>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
