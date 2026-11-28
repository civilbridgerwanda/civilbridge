// ===================== EDIT THIS BLOCK (the only place you set anything) =====================
const CONFIG = {
  WEBHOOK_SECRET: 'PASTE_N8N_WEBHOOK_SECRET',    // same value as N8N_WEBHOOK_SECRET in server/.env
  CALLBACK_SECRET: 'PASTE_N8N_CALLBACK_SECRET',  // same value as N8N_CALLBACK_SECRET in server/.env
  GEMINI_API_KEY: 'PASTE_GEMINI_API_KEY',        // from https://aistudio.google.com/apikey
  GEMINI_MODEL: 'gemini-flash-latest',
};

// Starter unit rates in RWF. These are PLACEHOLDERS so the workflow runs end to end.
// Replace them with real supplier prices (or load them from your own price list) before relying on any number.
const RATES = {
  cement_50kg:    { name: 'Cement, 50 kg bag',                  unit: 'bag',   price: 13500 },
  sand:           { name: 'Sand (river/building)',              unit: 'm3',    price: 25000 },
  aggregate:      { name: 'Crushed stone aggregate',            unit: 'm3',    price: 32000 },
  rebar_12mm:     { name: 'Reinforcement bar Y12, 12 m',        unit: 'piece', price: 13000 },
  rebar_8mm:      { name: 'Reinforcement bar Y8, 12 m',         unit: 'piece', price: 6000 },
  concrete_c25:   { name: 'Concrete C25 (supply and place)',    unit: 'm3',    price: 180000 },
  excavation:     { name: 'Excavation and disposal',            unit: 'm3',    price: 6500 },
  block_15cm:     { name: 'Hollow block 15 cm, laid',           unit: 'piece', price: 1100 },
  block_20cm:     { name: 'Hollow block 20 cm, laid',           unit: 'piece', price: 1400 },
  plaster:        { name: 'Cement plaster, both coats',         unit: 'm2',    price: 5500 },
  paint:          { name: 'Paint, 3 coats',                     unit: 'm2',    price: 2800 },
  floor_tiles:    { name: 'Floor tiles, supply and fix',        unit: 'm2',    price: 17000 },
  roof_sheets:    { name: 'Iron roofing sheets, fixed',         unit: 'm2',    price: 14000 },
  roof_timber:    { name: 'Roof timber structure',              unit: 'm2',    price: 16000 },
  ceiling:        { name: 'Ceiling board and finishing',        unit: 'm2',    price: 9500 },
  door_internal:  { name: 'Internal door, fitted',              unit: 'piece', price: 95000 },
  door_external:  { name: 'External door, fitted',              unit: 'piece', price: 220000 },
  window:         { name: 'Window, fitted',                     unit: 'm2',    price: 95000 },
  plumbing_point: { name: 'Plumbing point, installed',          unit: 'point', price: 60000 },
  electrical_point:{ name: 'Electrical point, installed',       unit: 'point', price: 35000 },
  labour_mason:   { name: 'Mason, per day',                     unit: 'day',   price: 7000 },
  labour_helper:  { name: 'Labourer, per day',                  unit: 'day',   price: 4000 },
};
// ============================================================================================

const item = $input.first().json;
const request = item.body || {};
const given = String(item.headers?.['x-civilbridge-secret'] || '');

function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

let reason = '';
if (Object.values(CONFIG).some((v) => String(v).startsWith('PASTE_'))) reason = 'Workflow settings not filled in yet';
else if (!same(given, CONFIG.WEBHOOK_SECRET)) reason = 'Bad secret';
else if (request.contract_version !== 1) reason = 'Unsupported contract_version';
else if (typeof request.job_id !== 'string' || !request.job_id) reason = 'job_id missing';
else if (!['estimate_analysis', 'chat_task'].includes(request.kind)) reason = 'Unknown kind';
else if (typeof request.callback_url !== 'string' || !/^https?:\/\//.test(request.callback_url)) reason = 'callback_url missing';

return [{ json: { ok: !reason, reason, cfg: reason ? null : CONFIG, rates: RATES, request: reason ? null : request } }];
