import { Link } from "react-router-dom";
import Panel from "./Panel";

/** Shortcuts to what this role does most. actions: [{ to, icon, label, hint? }] */
export default function QuickActions({ actions, title = "Quick actions" }) {
  return (
    <Panel title={title}>
      <div className="grid grid-cols-2 gap-3">
        {actions.map((a) => {
          const Icon = a.icon;
          const inner = (
            <>
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-concrete-100 text-ink-900 transition-colors group-hover:bg-ink-900 group-hover:text-accent-500">
                <Icon className="h-4.5 w-4.5" />
              </span>
              <span className="mt-2 block text-sm font-semibold text-ink-900">{a.label}</span>
              {a.hint && <span className="block text-xs text-slate-400">{a.hint}</span>}
            </>
          );
          const cls = "group block rounded-md border border-slate-200 p-3 text-left transition-colors hover:border-ink-700";
          return a.onClick ? (
            <button key={a.label} type="button" onClick={a.onClick} className={cls}>
              {inner}
            </button>
          ) : (
            <Link key={a.label} to={a.to} className={cls}>
              {inner}
            </Link>
          );
        })}
      </div>
    </Panel>
  );
}
