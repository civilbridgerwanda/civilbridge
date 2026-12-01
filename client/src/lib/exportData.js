// Export a table the person is looking at, as a file they can open elsewhere.
//   columns: [{ header: "Name", value: (row) => row.full_name }]
// CSV opens directly in Excel and Google Sheets (UTF-8 with a byte-order mark
// so names with accents survive). PDF goes through the browser's print dialog
// ("Save as PDF"), using a clean branded report page.

const clean = (v) => (v === null || v === undefined ? "" : String(v));

function stamp() {
  return new Date().toISOString().slice(0, 10);
}

export function exportCsv(filename, columns, rows) {
  const esc = (v) => `"${clean(v).replace(/"/g, '""')}"`;
  const lines = [columns.map((c) => esc(c.header)).join(",")];
  for (const row of rows) lines.push(columns.map((c) => esc(c.value(row))).join(","));
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}-${stamp()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const html = (v) =>
  clean(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function exportPdf(title, columns, rows) {
  const head = columns.map((c) => `<th>${html(c.header)}</th>`).join("");
  const body = rows
    .map((r) => `<tr>${columns.map((c) => `<td>${html(c.value(r))}</td>`).join("")}</tr>`)
    .join("");
  const doc = `<!doctype html><html><head><meta charset="utf-8"><title>${html(title)}</title>
<style>
  @page { size: A4 landscape; margin: 14mm; }
  * { box-sizing: border-box; }
  body { font-family: Roboto, Arial, sans-serif; color: #1e293b; margin: 0; }
  header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid #ffb000; padding-bottom: 10px; margin-bottom: 16px; }
  .brand { font-size: 22px; font-weight: 800; color: #0c2d6b; }
  .brand span { color: #ffb000; }
  h1 { font-size: 16px; margin: 0; color: #0c2d6b; text-align: right; }
  .meta { font-size: 11px; color: #64748b; text-align: right; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th { background: #0c2d6b; color: #fff; text-align: left; padding: 6px 8px; font-weight: 600; }
  td { padding: 6px 8px; border-bottom: 1px solid #e1e4e8; vertical-align: top; }
  tr:nth-child(even) td { background: #f6f7f9; }
  footer { margin-top: 12px; font-size: 10px; color: #94a3b8; }
</style></head><body>
<header><div class="brand">Civil<span>Bridge</span></div><div><h1>${html(title)}</h1>
<div class="meta">${new Date().toLocaleString()} - ${rows.length} row${rows.length === 1 ? "" : "s"}</div></div></header>
<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>
<footer>Generated from the CivilBridge dashboard.</footer></body></html>`;

  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  document.body.appendChild(frame);
  frame.contentDocument.open();
  frame.contentDocument.write(doc);
  frame.contentDocument.close();
  const cleanup = () => setTimeout(() => frame.remove(), 500);
  frame.contentWindow.addEventListener("afterprint", cleanup);
  setTimeout(() => {
    frame.contentWindow.focus();
    frame.contentWindow.print();
  }, 250);
}
