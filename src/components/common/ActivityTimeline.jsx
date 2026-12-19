import { format } from 'date-fns';
export default function ActivityTimeline({ items, empty = 'No activity recorded yet.' }) {
  if (!items?.length) return <div className="text-xs text-ink-400 py-3">{empty}</div>;
  return (
    <ol className="relative border-l border-slate-200 ml-2 space-y-3">
      {items.map((a, i) => (
        <li key={a.id || i} className="ml-4">
          <span className="absolute -left-[5px] w-2.5 h-2.5 rounded-full bg-primary-500 ring-4 ring-white mt-1" />
          <div className="text-[12.5px] text-ink-800 font-medium leading-snug">{a.title || a.action}</div>
          <div className="text-[11px] text-ink-400">{a.meta || (a.at ? format(new Date(a.at), 'dd MMM yyyy, hh:mm a') : a.date)}{a.by || a.user ? ` • ${a.by || a.user}` : ''}</div>
        </li>
      ))}
    </ol>
  );
}
