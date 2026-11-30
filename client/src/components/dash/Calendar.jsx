import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import Panel from "./Panel";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DOT = { navy: "bg-ink-900", amber: "bg-accent-500", blue: "bg-ink-700", green: "bg-emerald-600" };

const keyOf = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/**
 * Month calendar with the person's own dates on it.
 *   events: [{ id, date, title, tone?: navy|amber|blue|green, to?: "/path", note? }]
 * Pick a day to see what is on it; with nothing picked the list shows what is
 * coming up next.
 */
export default function Calendar({ events = [], title = "Calendar", emptyText = "Nothing scheduled yet." }) {
  const today = new Date();
  const [cursor, setCursor] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(null);

  const byDay = useMemo(() => {
    const map = new Map();
    for (const e of events) {
      const d = new Date(e.date);
      if (Number.isNaN(d.getTime())) continue;
      const k = keyOf(d);
      if (!map.has(k)) map.set(k, []);
      map.get(k).push({ ...e, _d: d });
    }
    return map;
  }, [events]);

  const cells = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7; // Monday first
    const total = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const out = [];
    for (let i = 0; i < offset; i++) out.push(null);
    for (let d = 1; d <= total; d++) out.push(new Date(cursor.getFullYear(), cursor.getMonth(), d));
    return out;
  }, [cursor]);

  const listed = useMemo(() => {
    if (selected) return byDay.get(keyOf(selected)) || [];
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return [...byDay.values()]
      .flat()
      .filter((e) => e._d >= start)
      .sort((a, b) => a._d - b._d)
      .slice(0, 4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, byDay]);

  const monthLabel = cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const step = (n) => {
    setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + n, 1));
    setSelected(null);
  };

  const nav =
    "flex h-8 w-8 items-center justify-center rounded-sm text-slate-500 hover:bg-concrete-100 hover:text-ink-900";

  return (
    <Panel
      title={title}
      action={
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => step(-1)} aria-label="Previous month" className={nav}>
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => step(1)} aria-label="Next month" className={nav}>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      }
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-ink-900">{monthLabel}</p>
        {(cursor.getMonth() !== today.getMonth() || cursor.getFullYear() !== today.getFullYear() || selected) && (
          <button
            type="button"
            onClick={() => {
              setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
              setSelected(null);
            }}
            className="text-xs font-semibold text-ink-700 hover:underline"
          >
            Back to today
          </button>
        )}
      </div>

      <div className="mt-3 grid grid-cols-7 text-center text-xs font-medium text-slate-400">
        {DAYS.map((d) => (
          <span key={d} className="py-1">
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center">
        {cells.map((d, i) => {
          if (!d) return <span key={`b${i}`} className="h-9" />;
          const evs = byDay.get(keyOf(d)) || [];
          const isToday = keyOf(d) === keyOf(today);
          const isSel = selected && keyOf(d) === keyOf(selected);
          return (
            <button
              key={i}
              type="button"
              onClick={() => setSelected(isSel ? null : d)}
              aria-label={`${d.toLocaleDateString(undefined, { day: "numeric", month: "long" })}${evs.length ? `, ${evs.length} item${evs.length === 1 ? "" : "s"}` : ""}`}
              aria-pressed={!!isSel}
              className={`relative mx-auto flex h-9 w-9 flex-col items-center justify-center rounded-md text-sm transition-colors ${
                isSel
                  ? "bg-ink-900 font-bold text-white"
                  : isToday
                    ? "bg-accent-500 font-bold text-ink-900"
                    : "text-slate-700 hover:bg-concrete-100"
              }`}
            >
              {d.getDate()}
              {evs.length > 0 && (
                <span className="absolute bottom-1 flex gap-0.5">
                  {evs.slice(0, 3).map((e, n) => (
                    <span
                      key={n}
                      className={`h-1 w-1 rounded-full ${isSel || isToday ? "bg-current" : DOT[e.tone] || DOT.navy}`}
                    />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 border-t border-slate-100 pt-4">
        <p className="text-sm font-semibold text-ink-900">
          {selected
            ? selected.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })
            : "Coming up"}
        </p>
        {listed.length ? (
          <ul className="mt-3 space-y-2.5">
            {listed.map((e) => {
              const inner = (
                <>
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT[e.tone] || DOT.navy}`} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-ink-900">{e.title}</span>
                    <span className="block text-xs text-slate-400">
                      {e._d.toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                      {e.note ? ` - ${e.note}` : ""}
                    </span>
                  </span>
                </>
              );
              return (
                <li key={e.id}>
                  {e.to ? (
                    <Link to={e.to} className="flex gap-2.5 rounded-sm hover:bg-concrete-50">
                      {inner}
                    </Link>
                  ) : (
                    <div className="flex gap-2.5">{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-3 flex items-center gap-2 text-sm text-slate-400">
            <CalendarDays className="h-4 w-4" />
            {selected ? "Nothing on this day." : emptyText}
          </p>
        )}
      </div>
    </Panel>
  );
}
