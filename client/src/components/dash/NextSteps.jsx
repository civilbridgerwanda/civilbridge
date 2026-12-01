import { Link } from "react-router-dom";
import { Check, ArrowRight } from "lucide-react";
import Panel from "./Panel";

/**
 * A short "get set up" checklist with a progress bar.
 *   steps: [{ key, label, hint?, done, to }]
 * Once every step is done the panel disappears, so it never nags.
 */
export default function NextSteps({ title = "Get set up", steps }) {
  const done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;
  const pct = Math.round((done / steps.length) * 100);
  return (
    <Panel
      title={title}
      subtitle={`${done} of ${steps.length} done`}
      action={<span className="text-sm font-bold text-ink-900">{pct}%</span>}
    >
      <div className="h-1.5 rounded-sm bg-concrete-100">
        <div className="h-1.5 rounded-sm bg-accent-500 transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
      <ul className="mt-4 divide-y divide-slate-100">
        {steps.map((s) => (
          <li key={s.key}>
            {s.done ? (
              <div className="flex items-center gap-3 py-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink-900 text-white">
                  <Check className="h-3.5 w-3.5" />
                </span>
                <span className="text-sm text-slate-400 line-through">{s.label}</span>
              </div>
            ) : (
              <Link to={s.to} className="group flex items-center gap-3 py-2.5">
                <span className="h-6 w-6 shrink-0 rounded-full border-2 border-slate-300 group-hover:border-ink-700" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-ink-900">{s.label}</span>
                  {s.hint && <span className="block text-xs text-slate-500">{s.hint}</span>}
                </span>
                <ArrowRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-ink-700" />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
