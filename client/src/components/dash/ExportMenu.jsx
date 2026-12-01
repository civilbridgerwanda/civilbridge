import { useEffect, useRef, useState } from "react";
import { Download, FileSpreadsheet, FileText, ChevronDown } from "lucide-react";
import { exportCsv, exportPdf } from "../../lib/exportData";

/**
 * "Export" button with the two formats people ask for.
 *   <ExportMenu name="estimates" title="Estimates" columns={[...]} rows={rows} />
 */
export default function ExportMenu({ name, title, columns, rows, className = "" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const empty = !rows || rows.length === 0;

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const item =
    "flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left text-sm font-medium text-slate-700 hover:bg-concrete-50 hover:text-ink-900";

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={empty}
        aria-haspopup="menu"
        aria-expanded={open}
        title={empty ? "Nothing to export yet" : "Download this table"}
        className="inline-flex h-10 items-center gap-2 rounded-sm border border-slate-300 bg-white px-3.5 text-sm font-semibold text-ink-900 transition-colors hover:bg-concrete-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Download className="h-4 w-4" />
        Export
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-20 mt-2 w-56 rounded-md border border-slate-200 bg-white p-1.5 shadow-overlay">
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={() => {
              exportCsv(name, columns, rows);
              setOpen(false);
            }}
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
            <span>
              Excel / CSV
              <span className="block text-xs font-normal text-slate-400">{rows.length} rows, opens in Excel</span>
            </span>
          </button>
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={() => {
              exportPdf(title || name, columns, rows);
              setOpen(false);
            }}
          >
            <FileText className="h-4 w-4 text-red-600" />
            <span>
              PDF report
              <span className="block text-xs font-normal text-slate-400">Choose "Save as PDF"</span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
