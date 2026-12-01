import { Search } from "lucide-react";

/**
 * Search box plus filter chips for a table.
 *   chips: [{ value, label, count? }]  active / onChip control the selected chip.
 * `children` sits on the right (e.g. an Export button).
 */
export default function TableToolbar({ search, onSearch, placeholder = "Search...", chips, active, onChip, children }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-10 w-full rounded-sm border border-slate-300 bg-white pl-9 pr-3 text-sm text-ink-900 placeholder:text-slate-400 focus:border-ink-700 focus:outline-none focus:ring-2 focus:ring-concrete-200"
        />
      </div>
      {chips && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter">
          {chips.map((c) => {
            const on = active === c.value;
            return (
              <button
                key={c.value}
                type="button"
                aria-pressed={on}
                onClick={() => onChip(c.value)}
                className={`h-9 rounded-sm px-3 text-sm font-semibold transition-colors ${
                  on ? "bg-ink-900 text-white" : "bg-concrete-100 text-slate-600 hover:bg-concrete-200"
                }`}
              >
                {c.label}
                {typeof c.count === "number" && <span className={`ml-1.5 text-xs ${on ? "text-accent-400" : "text-slate-400"}`}>{c.count}</span>}
              </button>
            );
          })}
        </div>
      )}
      {children && <div className="ml-auto flex items-center gap-3">{children}</div>}
    </div>
  );
}
