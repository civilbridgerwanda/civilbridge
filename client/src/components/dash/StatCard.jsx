import { Link } from "react-router-dom";
import { TrendingUp, TrendingDown } from "lucide-react";
import { Sparkline, CHART } from "./charts";

const TONES = {
  navy: "bg-ink-900 text-white",
  amber: "bg-accent-500 text-ink-900",
  blue: "bg-brand-100 text-ink-700",
  green: "bg-emerald-50 text-emerald-700",
};

// One headline number. `delta` (optional) is a signed count versus last month.
const SPARK = { navy: CHART.navy, amber: CHART.amber, blue: CHART.mid, green: "#059669" };

export default function StatCard({ icon: Icon, label, value, hint, delta, deltaSuffix = "", tone = "navy", to, spark }) {
  const body = (
    <>
      <div className="flex items-start justify-between">
        <span className={`flex h-10 w-10 items-center justify-center rounded-md ${TONES[tone]}`}>
          <Icon className="h-5 w-5" />
        </span>
        {typeof delta === "number" && delta !== 0 && (
          <span
            className={`inline-flex items-center gap-1 rounded-sm px-1.5 py-0.5 text-xs font-semibold ${
              delta > 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
            }`}
          >
            {delta > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {delta > 0 ? `+${delta}` : delta}{deltaSuffix}
          </span>
        )}
      </div>
      <p className="mt-4 text-3xl font-extrabold tracking-tight text-ink-900">{value}</p>
      <p className="mt-1 text-sm font-medium text-slate-600">{label}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-400">{hint}</p>}
      {spark && spark.length > 1 && (
        <div className="mt-3 -mx-1">
          <Sparkline values={spark} color={SPARK[tone]} />
        </div>
      )}
    </>
  );
  const cls =
    "block rounded-md border border-slate-200 bg-white p-5 shadow-card-rest transition-[box-shadow,transform] duration-200 ease-[cubic-bezier(.22,.61,.36,1)]";
  return to ? (
    <Link to={to} className={`${cls} hover:-translate-y-0.5 hover:shadow-lg`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
