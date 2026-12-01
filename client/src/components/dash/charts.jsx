import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from "recharts";

// One palette for every dashboard chart, taken from the brand: navy, amber,
// mid navy and a concrete grey. Nothing else.
export const CHART = {
  navy: "#0c2d6b",
  amber: "#ffb000",
  mid: "#4f6382",
  light: "#bdc5d0",
  grid: "#e1e4e8",
  axis: "#64748b",
};

const tooltipStyle = {
  borderRadius: 6,
  border: "1px solid #e1e4e8",
  boxShadow: "0 10px 20px -5px rgba(3,32,76,.16)",
  fontSize: 12,
  fontFamily: "Roboto, sans-serif",
};

/** Bars per period. series: [{ key, label, color }] (stacked when more than one). */
export function TrendBars({ data, series, height = 240 }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barCategoryGap="28%">
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART.grid} />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: CHART.axis }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: CHART.axis }} axisLine={false} tickLine={false} width={28} />
          <Tooltip cursor={{ fill: "#f6f7f9" }} contentStyle={tooltipStyle} />
          {series.length > 1 && <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />}
          {series.map((s, i) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.label}
              stackId={series.length > 1 ? "a" : undefined}
              fill={s.color}
              radius={i === series.length - 1 ? [3, 3, 0, 0] : 0}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Ring chart with a total in the middle and a legend beside/below it. data: [{ label, value, color }] */
export function Donut({ data, centerLabel = "Total" }) {
  const total = data.reduce((n, d) => n + d.value, 0);
  return (
    <div>
      <div className="relative mx-auto h-44 w-44">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="label" innerRadius={56} outerRadius={80} paddingAngle={2} stroke="none">
              {data.map((d) => (
                <Cell key={d.label} fill={d.color} />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-ink-900">{total}</span>
          <span className="text-xs text-slate-400">{centerLabel}</span>
        </div>
      </div>
      <ul className="mt-4 space-y-2">
        {data.map((d) => (
          <li key={d.label} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: d.color }} />
              {d.label}
            </span>
            <span className="font-semibold text-ink-900">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Horizontal share bars. data: [{ label, value }] */
export function ShareBars({ data, color = CHART.navy }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-3.5">
      {data.map((d) => (
        <li key={d.label}>
          <div className="flex items-center justify-between text-sm">
            <span className="truncate pr-3 capitalize text-slate-600">{d.label}</span>
            <span className="font-semibold text-ink-900">{d.value}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-sm bg-concrete-100">
            <div className="h-2 rounded-sm" style={{ width: `${(d.value / max) * 100}%`, backgroundColor: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** The last n months as { key, label } so a chart always shows a fixed window. */
export function lastNMonths(n) {
  const out = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString(undefined, { month: "short" }) });
  }
  return out;
}
export const monthKey = (value) => {
  const d = new Date(value);
  return `${d.getFullYear()}-${d.getMonth()}`;
};

/** Smooth area with a soft fill. series: [{ key, label, color }] */
export function AreaTrend({ data, series, height = 260, format = (v) => v }) {
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.28} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART.grid} />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: CHART.axis }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={format} allowDecimals={false} tick={{ fontSize: 12, fill: CHART.axis }} axisLine={false} tickLine={false} width={44} />
          <Tooltip contentStyle={tooltipStyle} formatter={(v) => format(v)} />
          {series.length > 1 && <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />}
          {series.map((s) => (
            <Area key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2.5} fill={`url(#fill-${s.key})`} dot={false} activeDot={{ r: 4 }} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** A tiny trend line for inside a stat card. values: number[] */
export function Sparkline({ values, color = CHART.navy, height = 36 }) {
  const data = values.map((v, i) => ({ i, v }));
  const id = `spark-${color.replace("#", "")}`;
  return (
    <div style={{ height }} aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2} fill={`url(#${id})`} dot={false} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Circular progress. value 0-100. */
export function Ring({ value, label, sublabel, color = CHART.navy, size = 112 }) {
  const v = Math.max(0, Math.min(100, Math.round(value || 0)));
  const r = 44;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" role="img" aria-label={`${label}: ${v}%`}>
          <circle cx="50" cy="50" r={r} fill="none" stroke={CHART.grid} strokeWidth="9" />
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c - (c * v) / 100}
            style={{ transition: "stroke-dashoffset .8s cubic-bezier(.22,.61,.36,1)" }}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-xl font-extrabold text-ink-900">{v}%</span>
      </div>
      <p className="mt-2 text-sm font-semibold text-ink-900">{label}</p>
      {sublabel && <p className="text-xs text-slate-400">{sublabel}</p>}
    </div>
  );
}
