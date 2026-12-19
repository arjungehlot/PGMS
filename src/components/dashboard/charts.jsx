import { ResponsiveContainer, ComposedChart, BarChart, Bar, LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine, LabelList } from 'recharts';
import { money } from '../../utils/format';

// Validated categorical order (blue, orange, aqua, yellow, magenta, green, violet, red)
export const C = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
const axis = { fontSize: 10.5, fill: '#6b7280' };
const tip = { contentStyle: { borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 4px 14px rgba(0,0,0,.08)' } };
const grid = <CartesianGrid vertical={false} stroke="#eef0f3" strokeDasharray="3 3" />;
// compact axis labels: ₹22L, ₹1.5Cr, ₹80K
export const rupee = (v) => { const a = Math.abs(v), s = v < 0 ? '-' : ''; const f = (x) => (x % 1 ? x.toFixed(1) : x.toFixed(0)); return a >= 1e7 ? `${s}₹${f(a / 1e7)}Cr` : a >= 1e5 ? `${s}₹${f(a / 1e5)}L` : a >= 1e3 ? `${s}₹${f(a / 1e3)}K` : `${s}₹${a}`; };
const Empty = () => <div className="h-full flex items-center justify-center text-xs text-ink-400">No data for this period</div>;
const tickX = { ...axis, dy: 4 };

export function ChartCard({ title, subtitle, children, className = '', right, height = 190 }) {
  return (
    <div className={`card px-3 py-2.5 ${className}`}>
      <div className="flex items-start justify-between mb-1"><div><div className="font-semibold text-ink-800 text-[12.5px]">{title}</div>{subtitle && <div className="text-[11px] text-ink-400">{subtitle}</div>}</div>{right}</div>
      <div style={{ height }}>{children}</div>
    </div>
  );
}

// Vertical bars (time series). stacked => stack segments with a 2px surface gap
export function MoneyBars({ data, keys, colors, stacked }) {
  if (!data.length) return <Empty />;
  return (
    <ResponsiveContainer><BarChart data={data} barGap={3} margin={{ top: 6, right: 4, left: 0, bottom: 0 }}>{grid}
      <XAxis dataKey="month" tick={tickX} axisLine={false} tickLine={false} interval={0} /><YAxis tick={axis} axisLine={false} tickLine={false} tickFormatter={rupee} width={46} />
      <Tooltip {...tip} formatter={(v) => money(v)} cursor={{ fill: 'rgba(15,118,110,.05)' }} />
      {keys.length > 1 && <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />}
      {keys.map(([k, label], i) => <Bar key={k} dataKey={k} name={label} fill={colors[i % colors.length]} stackId={stacked ? 's' : undefined} radius={stacked ? (i === keys.length - 1 ? [5, 5, 0, 0] : 0) : [5, 5, 0, 0]} maxBarSize={26} stroke={stacked ? '#fff' : undefined} strokeWidth={stacked ? 2 : 0} />)}
    </BarChart></ResponsiveContainer>
  );
}

// Smooth gradient area with dots
export function TrendArea({ data, dataKey, color, name }) {
  if (!data.length) return <Empty />;
  return (
    <ResponsiveContainer><AreaChart data={data} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
      <defs><linearGradient id={`g-${dataKey}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.35} /><stop offset="100%" stopColor={color} stopOpacity={0.02} /></linearGradient></defs>
      {grid}<XAxis dataKey="month" tick={tickX} axisLine={false} tickLine={false} interval={0} /><YAxis tick={axis} axisLine={false} tickLine={false} tickFormatter={rupee} width={46} />
      <Tooltip {...tip} formatter={(v) => money(v)} />
      <Area type="monotone" dataKey={dataKey} name={name} stroke={color} strokeWidth={2.5} fill={`url(#g-${dataKey})`} dot={{ r: 3.5, fill: '#fff', stroke: color, strokeWidth: 2 }} activeDot={{ r: 5 }} />
    </AreaChart></ResponsiveContainer>
  );
}

// Line with markers and a zero baseline (used for profit / surplus)
export function TrendLine({ data, dataKey, color, name }) {
  if (!data.length) return <Empty />;
  return (
    <ResponsiveContainer><LineChart data={data} margin={{ top: 14, right: 12, left: 0, bottom: 0 }}>{grid}
      <XAxis dataKey="month" tick={tickX} axisLine={false} tickLine={false} interval={0} /><YAxis tick={axis} axisLine={false} tickLine={false} tickFormatter={rupee} width={46} />
      <Tooltip {...tip} formatter={(v) => money(v)} /><ReferenceLine y={0} stroke="#cbd5e1" />
      <Line type="monotone" dataKey={dataKey} name={name} stroke={color} strokeWidth={2.5} dot={{ r: 4, fill: color, stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6 }}>
        <LabelList dataKey={dataKey} position="top" formatter={rupee} style={{ fontSize: 10, fill: '#475569', fontWeight: 600 }} />
      </Line>
    </LineChart></ResponsiveContainer>
  );
}

// Ranked progress rows – clean, readable labels (pure HTML, no axis clutter)
function RankList({ data, dataKey, color, fmt, max, colorFn }) {
  if (!data.length) return <Empty />;
  const top = max || Math.max(...data.map((d) => d[dataKey] || 0), 1);
  return (
    <div className="h-full overflow-y-auto pr-1 flex flex-col justify-around gap-1">
      {data.map((d, i) => { const v = d[dataKey] || 0; const c = colorFn ? colorFn(v) : color; return (
        <div key={d.full || d.name || i} title={`${d.full || d.name}: ${fmt(v)}`} className="flex items-center gap-2 text-[11.5px]">
          <span className="w-[68px] shrink-0 truncate text-ink-600">{d.name}</span>
          <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full transition-all" style={{ width: `${Math.max(2, (v / top) * 100)}%`, background: `linear-gradient(90deg, ${c}99, ${c})` }} /></div>
          <span className="w-[52px] text-right font-semibold text-ink-800 tabular-nums">{fmt(v)}</span>
        </div>); })}
    </div>
  );
}
const occColor = (v) => (v >= 80 ? '#0d9488' : v >= 60 ? '#257de0' : v >= 40 ? '#f2a600' : '#ec4647');
export const PctBars = ({ data, dataKey = 'occupancy' }) => <RankList data={data} dataKey={dataKey} fmt={(v) => `${Math.round(v)}%`} max={100} colorFn={occColor} />;
export const ValueBars = ({ data, dataKey, color = C[0] }) => <RankList data={data} dataKey={dataKey} color={color} fmt={rupee} />;
export const HRanked = ({ data, dataKey, color = C[6], fmt = (v) => v }) => <RankList data={data} dataKey={dataKey} color={color} fmt={fmt} />;

// Revenue vs expenses (bars) with profit line – one story instead of three similar charts
export function ComboChart({ data }) {
  if (!data.length) return <Empty />;
  return (
    <ResponsiveContainer><ComposedChart data={data} barGap={4} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>{grid}
      <XAxis dataKey="month" tick={tickX} axisLine={false} tickLine={false} interval={0} /><YAxis tick={axis} axisLine={false} tickLine={false} tickFormatter={rupee} width={46} />
      <Tooltip {...tip} formatter={(v) => money(v)} cursor={{ fill: 'rgba(15,118,110,.05)' }} /><ReferenceLine y={0} stroke="#cbd5e1" />
      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
      <Bar dataKey="revenue" name="Revenue" fill={C[0]} radius={[5, 5, 0, 0]} maxBarSize={28} />
      <Bar dataKey="expenses" name="Expenses" fill={C[1]} radius={[5, 5, 0, 0]} maxBarSize={28} />
      <Line type="linear" dataKey="profit" name="Profit / Surplus" stroke={C[2]} strokeWidth={2.5} dot={{ r: 4, fill: C[2], stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6 }} />
    </ComposedChart></ResponsiveContainer>
  );
}

export function Donut({ data, colors = C, format = (v) => v }) {
  if (!data.length) return <Empty />;
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="h-full flex items-center gap-2">
      <div className="h-full w-1/2 min-w-[120px] relative">
        <ResponsiveContainer><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="90%" paddingAngle={3} cornerRadius={4} stroke="#fff" strokeWidth={2}>{data.map((d, i) => <Cell key={d.name} fill={colors[i % colors.length]} />)}</Pie><Tooltip {...tip} formatter={(v) => format(v)} /></PieChart></ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"><div className="text-[15px] font-bold text-ink-900 leading-tight">{format(total)}</div><div className="text-[10px] text-ink-400">Total</div></div>
      </div>
      <ul className="flex-1 space-y-1 text-[11.5px] overflow-auto max-h-full">{data.map((d, i) => <li key={d.name} className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: colors[i % colors.length] }} /><span className="truncate text-ink-600 flex-1">{d.name}</span><span className="text-ink-800 font-medium">{format(d.value)}</span><span className="text-ink-400 w-8 text-right">{Math.round((d.value / total) * 100)}%</span></li>)}</ul>
    </div>
  );
}

export function MoveLines({ data }) {
  if (!data.length) return <Empty />;
  return (
    <ResponsiveContainer><AreaChart data={data} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
      <defs>{[['in', C[2]], ['out', C[1]]].map(([k, c]) => <linearGradient key={k} id={`mv-${k}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={c} stopOpacity={0.28} /><stop offset="100%" stopColor={c} stopOpacity={0.02} /></linearGradient>)}</defs>
      {grid}<XAxis dataKey="month" tick={tickX} axisLine={false} tickLine={false} interval={0} /><YAxis tick={axis} axisLine={false} tickLine={false} allowDecimals={false} width={30} /><Tooltip {...tip} />
      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
      <Area type="monotone" dataKey="Move-ins" stroke={C[2]} strokeWidth={2.5} fill="url(#mv-in)" dot={{ r: 3, fill: '#fff', stroke: C[2], strokeWidth: 2 }} />
      <Area type="monotone" dataKey="Move-outs" stroke={C[1]} strokeWidth={2.5} fill="url(#mv-out)" dot={{ r: 3, fill: '#fff', stroke: C[1], strokeWidth: 2 }} />
    </AreaChart></ResponsiveContainer>
  );
}
