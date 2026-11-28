const { cfg, rates, request } = $input.first().json;
const jobId = request.job_id;
const callbackUrl = request.callback_url;
const input = request.input || {};
const say = (status, extra = {}) => notify(cfg, callbackUrl, { job_id: jobId, status, ...extra });

try {
  await say('running', { stage: 'Reading your project', progress: 10 });

  // --- 1. Optional: read the first uploaded plan (PDF or image only) ---
  const parts = [];
  const notes = [];
  const file = (input.files || [])[0];
  if (file?.url) {
    const sameServer = new URL(file.url).origin === new URL(callbackUrl).origin; // only our own uploads
    const ext = (file.url.split(/[?#]/)[0].match(/\.([a-z0-9]{2,5})$/i) || [])[1]?.toLowerCase();
    const mime = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' }[ext];
    if (!sameServer) notes.push('A plan link was ignored because it was not on the CivilBridge server.');
    else if (!mime) notes.push(`The uploaded .${ext || 'file'} cannot be read automatically (only PDF and images can); quantities come from the written description.`);
    else {
      await say('running', { stage: 'Reading your drawings', progress: 20 });
      const res = await helpers.httpRequest({ url: file.url, encoding: 'arraybuffer', returnFullResponse: true, timeout: 60000 });
      const buf = Buffer.from(res.body);
      if (buf.length > 15 * 1024 * 1024) notes.push('The uploaded plan was too large to read automatically.');
      else parts.push({ inline_data: { mime_type: mime, data: buf.toString('base64') } });
    }
  }

  // --- 2. Ask the model for quantities (it never invents prices - we apply our own rates) ---
  await say('running', { stage: 'Estimating quantities', progress: 35 });
  const system = [
    'You are a quantity surveyor preparing a DRAFT bill of quantities for a building project in Rwanda.',
    'A licensed expert will verify your draft, so be realistic and state your assumptions.',
    'Use ONLY these rate_key values for line items (you set quantities, never prices):',
    ratesForPrompt(rates),
    'Reply with JSON only, in exactly this shape:',
    '{"summary": string (2-3 plain sentences for the client), "timeline": string (e.g. "8-10 months"), "assumptions": string[],',
    ' "items": [{"rate_key": string, "description": string, "quantity": number}], "contingency_pct": number (0-15)}',
    'Quantities must be positive numbers in the unit shown for that rate_key.',
  ].join('\n');
  const brief = [
    `Project: ${input.project_name || 'Untitled'}`,
    `Type: ${input.project_type || 'not stated'}`,
    `Location: ${[input.location?.sector, input.location?.district, input.location?.country].filter(Boolean).join(', ') || 'not stated'}`,
    `Client notes: ${input.description || 'none'}`,
    `Budget (RWF): ${input.details?.budget_rwf ?? 'not stated'}`,
    `Land size (sqm): ${input.details?.land_size_sqm ?? 'not stated'}`,
    parts.length ? 'The client\'s plan is attached - take measurements from it.' : 'No readable plan was attached - estimate from the description and say so in your assumptions.',
  ].join('\n');
  const draft = parseJson(await gemini(cfg, { system, parts: [{ text: brief }, ...parts], json: true }));

  // --- 3. Price it with OUR rates ---
  await say('running', { stage: 'Pricing the bill of quantities', progress: 65 });
  const items = [];
  const unpriced = [];
  for (const line of Array.isArray(draft.items) ? draft.items.slice(0, 200) : []) {
    const rate = rates[line.rate_key];
    const quantity = Number(line.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) continue;
    if (!rate) { unpriced.push(String(line.description || line.rate_key).slice(0, 80)); continue; }
    items.push({
      item_name: String(line.description || rate.name).slice(0, 200),
      unit: rate.unit,
      quantity: money(quantity),
      unit_price: rate.price,
      total_price: money(quantity * rate.price),
    });
  }
  const subtotal = items.reduce((s, i) => s + i.total_price, 0);
  const pct = Math.min(15, Math.max(0, Number(draft.contingency_pct) || 5));
  if (subtotal > 0) {
    items.push({ item_name: `Contingency (${pct}%)`, unit: 'lump sum', quantity: 1, unit_price: money((subtotal * pct) / 100), total_price: money((subtotal * pct) / 100) });
  }

  const assumptions = Array.isArray(draft.assumptions) ? draft.assumptions.map(String) : [];
  const wantsDrawings = (input.requested_deliverables?.drawings || []).length > 0;

  // --- 4. Optional: a concept floor plan (DXF + SVG) the client bought with the estimate ---
  const deliverables = [];
  if (wantsDrawings) {
    try {
      await say('running', { stage: 'Drawing the floor plan', progress: 80 });
      const layoutSystem = [
        'You are an architect laying out a CONCEPT ground-floor plan for a building in Rwanda.',
        'Group rooms into rows, from the entrance/front of the building to the back. Rooms in a row sit side by side.',
        'Give each room a realistic area in square metres. Keep bathrooms next to bedrooms, and the kitchen next to the dining area.',
        'Reply with JSON only: {"floors": number, "footprint_width_m": number, "rows": [{"rooms": [{"name": string, "area_sqm": number}]}]}',
        'At most 5 rows and 6 rooms per row. Draw the GROUND FLOOR only.',
      ].join('\n');
      const layoutBrief = `${brief}\nEstimated summary: ${draft.summary || ''}`;
      const layout = buildLayout(parseJson(await gemini(cfg, { system: layoutSystem, parts: [{ text: layoutBrief }, ...parts], json: true })));
      const drawing = { project: input.project_name };
      const dxfUrl = await uploadFile(cfg, callbackUrl, jobId, 'ground-floor.dxf', makeDxf(layout, drawing));
      const svgUrl = await uploadFile(cfg, callbackUrl, jobId, 'ground-floor.svg', makeSvg(layout, drawing));
      deliverables.push(
        { kind: 'floor_plan', format: 'dxf', label: 'Ground floor - concept layout (CAD)', url: dxfUrl },
        { kind: 'floor_plan', format: 'svg', label: 'Ground floor - preview', url: svgUrl }
      );
      notes.push('Only a concept ground-floor plan is drafted automatically. Elevations, sections, roof, foundation, structural drawings and renders are prepared by the assigned expert.');
    } catch (e) {
      notes.push('The floor plan could not be drafted automatically. Drawing sets are prepared by the assigned expert.');
    }
  }

  const noteLines = [
    'Draft prepared by CivilBridge AI. Quantities and rates must be verified by the assigned expert before release.',
    ...assumptions.map((a) => `Assumption: ${a}`),
    ...notes,
    ...(unpriced.length ? [`Needs a price from the expert: ${unpriced.join('; ')}`] : []),
  ];

  await say('completed', {
    progress: 100,
    result: {
      summary: String(draft.summary || '').slice(0, 1000),
      timeline: String(draft.timeline || '').slice(0, 100),
      notes: noteLines.join('\n').slice(0, 3900),
      currency: 'RWF',
      items,
      deliverables,
    },
  });
  return [{ json: { job_id: jobId, status: 'completed', items: items.length } }];
} catch (err) {
  const message = String(err?.message || err).slice(0, 300).replace(cfg.GEMINI_API_KEY, '***');
  try { await say('failed', { error: message }); } catch (e) { /* CivilBridge will re-queue or time out */ }
  return [{ json: { job_id: jobId, status: 'failed', error: message } }];
}
