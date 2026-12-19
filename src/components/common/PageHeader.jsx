export default function PageHeader({ title, subtitle, actions, children }) {
  return (
    <div className="mb-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2.5 min-w-0 flex-wrap"><h1 className="text-[16px] font-bold text-ink-900 tracking-tight">{title}</h1>{subtitle && <p className="text-[11.5px] text-ink-400 truncate">{subtitle}</p>}</div>
        {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
      </div>
      {children}
    </div>
  );
}
