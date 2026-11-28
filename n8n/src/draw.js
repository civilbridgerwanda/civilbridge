// ---- floor-plan drawing helpers (pasted into the estimate node by build-workflow.mjs) ----
// The AI only decides WHICH rooms go in WHICH row and how big each should be. This code does all the geometry,
// so the drawing is always a clean, non-overlapping rectangle - never a model-drawn mess.

const asciiOnly = (s) => String(s ?? '').normalize('NFKD').replace(/[^\x20-\x7e]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);

// rows: [{ rooms: [{ name, area_sqm }] }] ordered from the entrance side to the back.
function buildLayout(raw) {
  const rows = (Array.isArray(raw?.rows) ? raw.rows : []).slice(0, 6)
    .map((r) => (Array.isArray(r?.rooms) ? r.rooms : []).slice(0, 8)
      .map((room) => ({ name: asciiOnly(room?.name) || 'Room', area: Number(room?.area_sqm) }))
      .filter((room) => Number.isFinite(room.area) && room.area >= 2 && room.area <= 200))
    .filter((r) => r.length);
  const count = rows.reduce((n, r) => n + r.length, 0);
  if (rows.length < 1 || count < 2 || count > 30) throw new Error('The layout from the model was unusable');

  const total = rows.reduce((s, r) => s + r.reduce((a, x) => a + x.area, 0), 0);
  const asked = Number(raw?.footprint_width_m);
  const width = Math.min(40, Math.max(4, Number.isFinite(asked) && asked > 0 ? asked : Math.sqrt(total * 1.3)));

  let y = 0;
  const rooms = [];
  for (const row of rows) {
    const rowArea = row.reduce((s, r) => s + r.area, 0);
    const height = rowArea / width;
    let x = 0;
    for (const r of row) {
      const w = (r.area / rowArea) * width;
      rooms.push({ name: r.name, x, y, w, h: height });
      x += w;
    }
    y += height;
  }
  return { width, length: y, rooms };
}

const round3 = (n) => Math.round(n * 1000) / 1000;
// Shrink a label so it always fits inside its room.
const fit = (name, width, max) => Math.min(max, (width * 0.9) / (Math.max(name.length, 4) * 0.55));
const m2 = (r) => (Math.round(r.w * r.h * 10) / 10).toFixed(1);

function titleLines(title) {
  return [
    asciiOnly(title.project) || 'CivilBridge project',
    'GROUND FLOOR - CONCEPT LAYOUT (DRAFT)',
    'Generated from room areas. Not for construction.',
    'To be checked by a licensed engineer or architect.',
  ];
}

// DXF R12 (AC1009), millimetres - opens in AutoCAD, ArchiCAD, Revit, LibreCAD, etc.
function makeDxf(layout, title) {
  const MM = 1000;
  const out = [];
  const add = (...pairs) => out.push(...pairs.map(String));
  const line = (layer, x1, y1, x2, y2) => add(0, 'LINE', 8, layer, 10, round3(x1), 20, round3(y1), 30, 0, 11, round3(x2), 21, round3(y2), 31, 0);
  const text = (layer, x, y, h, s) => add(0, 'TEXT', 8, layer, 10, round3(x), 20, round3(y), 30, 0, 40, h, 1, asciiOnly(s), 72, 1, 73, 2, 11, round3(x), 21, round3(y), 31, 0);

  add(0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1009', 0, 'ENDSEC');
  add(0, 'SECTION', 2, 'TABLES');
  add(0, 'TABLE', 2, 'LTYPE', 70, 1, 0, 'LTYPE', 2, 'CONTINUOUS', 70, 0, 3, 'Solid line', 72, 65, 73, 0, 40, 0, 0, 'ENDTAB');
  const layers = [['WALLS', 7], ['TEXT', 3], ['DIMS', 1], ['TITLE', 5]];
  add(0, 'TABLE', 2, 'LAYER', 70, layers.length);
  for (const [name, color] of layers) add(0, 'LAYER', 2, name, 70, 0, 62, color, 6, 'CONTINUOUS');
  add(0, 'ENDTAB', 0, 'ENDSEC');
  add(0, 'SECTION', 2, 'ENTITIES');

  for (const r of layout.rooms) {
    const x = r.x * MM, y = r.y * MM, w = r.w * MM, h = r.h * MM;
    line('WALLS', x, y, x + w, y); line('WALLS', x + w, y, x + w, y + h);
    line('WALLS', x + w, y + h, x, y + h); line('WALLS', x, y + h, x, y);
    text('TEXT', x + w / 2, y + h / 2 + 150, Math.round(fit(r.name, w, 250)), r.name);
    text('TEXT', x + w / 2, y + h / 2 - 250, 180, `${m2(r)} m2`);
  }

  const W = layout.width * MM, L = layout.length * MM;
  line('DIMS', 0, -900, W, -900); line('DIMS', 0, -1000, 0, -800); line('DIMS', W, -1000, W, -800);
  text('DIMS', W / 2, -800 + 0, 220, `${layout.width.toFixed(2)} m`);
  line('DIMS', W + 900, 0, W + 900, L); line('DIMS', W + 800, 0, W + 1000, 0); line('DIMS', W + 800, L, W + 1000, L);
  text('DIMS', W + 1300, L / 2, 220, `${layout.length.toFixed(2)} m`);

  titleLines(title).forEach((s, i) => text('TITLE', W / 2, -2000 - i * 400, i === 0 ? 300 : 200, s));
  add(0, 'ENDSEC', 0, 'EOF');
  return out.join('\n') + '\n';
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// A picture of the same plan that opens anywhere (browser, phone, Word).
function makeSvg(layout, title) {
  const pad = 1.2, top = 0.6, bottom = 3.2;
  const vw = layout.width + pad * 2, vh = layout.length + top + bottom;
  const Y = (y) => top + layout.length - y; // CAD y points up, SVG y points down
  const parts = [];
  for (const r of layout.rooms) {
    parts.push(`<rect x="${round3(pad + r.x)}" y="${round3(Y(r.y + r.h))}" width="${round3(r.w)}" height="${round3(r.h)}" fill="#eef3fb" stroke="#0c2d6b" stroke-width="0.09"/>`);
    parts.push(`<text x="${round3(pad + r.x + r.w / 2)}" y="${round3(Y(r.y + r.h / 2) - 0.1)}" font-size="${round3(fit(r.name, r.w, 0.42))}" text-anchor="middle" fill="#0c2d6b" font-family="Arial, sans-serif">${esc(r.name)}</text>`);
    parts.push(`<text x="${round3(pad + r.x + r.w / 2)}" y="${round3(Y(r.y + r.h / 2) + 0.45)}" font-size="0.32" text-anchor="middle" fill="#555" font-family="Arial, sans-serif">${m2(r)} m2</text>`);
  }
  parts.push(`<text x="${round3(pad + layout.width / 2)}" y="${round3(top + layout.length + 0.6)}" font-size="0.36" text-anchor="middle" fill="#a33" font-family="Arial, sans-serif">${layout.width.toFixed(2)} m</text>`);
  parts.push(`<text x="${round3(pad + layout.width + 0.15)}" y="${round3(top + layout.length / 2)}" font-size="0.36" fill="#a33" font-family="Arial, sans-serif" transform="rotate(90 ${round3(pad + layout.width + 0.15)} ${round3(top + layout.length / 2)})" text-anchor="middle">${layout.length.toFixed(2)} m</text>`);
  titleLines(title).forEach((s, i) => parts.push(`<text x="${round3(vw / 2)}" y="${round3(top + layout.length + 1.4 + i * 0.5)}" font-size="${i === 0 ? 0.42 : 0.3}" text-anchor="middle" fill="${i === 1 ? '#b45309' : '#333'}" font-family="Arial, sans-serif">${esc(s)}</text>`));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${round3(vw)} ${round3(vh)}" width="${Math.round(vw * 60)}" height="${Math.round(vh * 60)}"><rect width="100%" height="100%" fill="#ffffff"/>${parts.join('')}</svg>\n`;
}

// Store a generated file on the CivilBridge server and get its link.
async function uploadFile(cfg, callbackUrl, jobId, filename, content) {
  const body = JSON.stringify({ job_id: jobId, filename, content_base64: Buffer.from(content, 'utf8').toString('base64') });
  const res = await helpers.httpRequest({
    method: 'POST',
    url: callbackUrl.replace(/\/callback\/?$/, '/files'),
    headers: { 'Content-Type': 'application/json', 'X-CivilBridge-Signature': 'sha256=' + hmacSha256Hex(cfg.CALLBACK_SECRET, body) },
    body,
    json: false,
    timeout: 30000,
  });
  const url = (typeof res === 'string' ? JSON.parse(res) : res)?.data?.url;
  if (!url) throw new Error('CivilBridge did not return a file link');
  return url;
}
// ---- end drawing helpers ----
