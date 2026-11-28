// Offline tests for the n8n workflow code: runs the real Code-node sources against a fake n8n
// (fake Gemini + fake CivilBridge callback) and checks the output with the server's own validator.
//   node n8n/test/run-tests.mjs
import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const dir = dirname(fileURLToPath(import.meta.url));
const wf = JSON.parse(readFileSync(join(dir, "..", "civilbridge-agent.workflow.json"), "utf8"));
const codeOf = (name) => wf.nodes.find((n) => n.name === name).parameters.jsCode;
const { normalizeResult } = await import(pathToFileURL(join(dir, "..", "..", "server", "src", "agent", "payload.js")).href);

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
async function run(name, json, fake) {
  const fn = new AsyncFunction("$input", codeOf(name));
  return fn.call({ helpers: { httpRequest: fake } }, { first: () => ({ json }) });
}

// 1. The workflow file is well formed and every connection points at a real node.
const names = new Set(wf.nodes.map((n) => n.name));
for (const [from, c] of Object.entries(wf.connections)) {
  assert(names.has(from));
  for (const out of c.main) for (const l of out) assert(names.has(l.node), `bad link ${l.node}`);
}

// 2. The check node: refuses until configured, then accepts a correct secret and rejects a wrong one.
const ck = "1. Settings and check (EDIT ME)";
const good = { contract_version: 1, job_id: "6f1c0b9e-0000-4000-8000-000000000001", kind: "estimate_analysis", callback_url: "https://api.test/api/agent/callback", input: {} };
let r = (await run(ck, { headers: { "x-civilbridge-secret": "x" }, body: good })).at(0).json;
assert.equal(r.ok, false);
assert.match(r.reason, /not filled in/);
const filled = codeOf(ck)
  .replace("PASTE_N8N_WEBHOOK_SECRET", "whsec").replace("PASTE_N8N_CALLBACK_SECRET", "cbsec").replace("PASTE_GEMINI_API_KEY", "gkey");
const runFilled = async (json) => new AsyncFunction("$input", filled)({ first: () => ({ json }) });
r = (await runFilled({ headers: { "x-civilbridge-secret": "whsec" }, body: good }))[0].json;
assert.equal(r.ok, true);
assert.equal((await runFilled({ headers: { "x-civilbridge-secret": "nope" }, body: good }))[0].json.ok, false);
assert.equal((await runFilled({ headers: { "x-civilbridge-secret": "whsec" }, body: { ...good, kind: "other" } }))[0].json.ok, false);
const cfg = { WEBHOOK_SECRET: "whsec", CALLBACK_SECRET: "cbsec", GEMINI_API_KEY: "gkey", GEMINI_MODEL: "gemini-flash-latest" };
const rates = r.rates;

// A fake world: records callbacks (verifying signatures with Node's real crypto) and answers Gemini.
const stored = {};
function world(geminiAnswer) {
  const callbacks = [];
  const fake = async (o) => {
    if (o.url.startsWith("https://generativelanguage")) {
      assert.equal(o.headers["x-goog-api-key"], "gkey");
      return { candidates: [{ content: { parts: [{ text: geminiAnswer(o) }] } }] };
    }
    if (o.url.endsWith("/uploads/plan.pdf")) return { body: Buffer.from("%PDF-fake") };
    if (o.url === "https://api.test/api/agent/files") {
      const expected = "sha256=" + createHmac("sha256", "cbsec").update(o.body).digest("hex");
      assert.equal(o.headers["X-CivilBridge-Signature"], expected, "file upload signature must match");
      const f = JSON.parse(o.body);
      stored[f.filename] = Buffer.from(f.content_base64, "base64").toString("utf8");
      return JSON.stringify({ success: true, data: { url: `https://api.test/uploads/drawing-${f.filename}` } });
    }
    if (o.url === good.callback_url) {
      const expected = "sha256=" + createHmac("sha256", "cbsec").update(o.body).digest("hex");
      assert.equal(o.headers["X-CivilBridge-Signature"], expected, "signature must match Node crypto");
      callbacks.push(JSON.parse(o.body));
      return {};
    }
    throw new Error("unexpected call " + o.url);
  };
  return { callbacks, fake };
}

// 3. Estimate happy path (with a readable PDF).
const draft = {
  summary: "A single-storey three-bedroom house.", timeline: "6-8 months", assumptions: ["Standard soil"], contingency_pct: 6,
  items: [
    { rate_key: "concrete_c25", description: "Foundation concrete", quantity: 20 },
    { rate_key: "block_20cm", description: "External walls", quantity: 3000 },
    { rate_key: "unicorn_tiles", description: "Gold tiles", quantity: 10 },
    { rate_key: "paint", description: "Paint", quantity: -4 },
  ],
};
let w = world(() => JSON.stringify(draft));
const est = { ...good, input: { project_name: "House", files: [{ url: "https://api.test/uploads/plan.pdf" }], requested_deliverables: { drawings: ["floor_plan"] } } };
let out = await run("Estimate: read, quantify, price", { cfg, rates, request: est }, w.fake);
assert.equal(out[0].json.status, "completed");
const done = w.callbacks.at(-1);
assert.equal(done.status, "completed");
const clean = normalizeResult(done.result);
assert.equal(clean.items.length, 3); // 2 priced + contingency; unknown key & negative qty dropped
assert.equal(clean.items[0].total_price, 20 * 180000);
const sub = 20 * 180000 + 3000 * 1400;
assert.equal(clean.estimated_cost, sub + Math.round(sub * 0.06 * 100) / 100);
assert.match(clean.notes, /Needs a price from the expert: Gold tiles/);
assert.match(clean.notes, /Drawing sets are prepared by the assigned expert/);
assert(w.callbacks.some((c) => c.status === "running" && c.stage === "Reading your drawings"));

// 4. A CAD file can't be read: no download, a note instead.
w = world(() => JSON.stringify(draft));
out = await run("Estimate: read, quantify, price", { cfg, rates, request: { ...good, input: { files: [{ url: "https://api.test/uploads/plan.dwg" }] } } }, w.fake);
assert.match(w.callbacks.at(-1).result.notes, /cannot be read automatically/);

// 5. A plan link on another host is never fetched.
w = world(() => JSON.stringify(draft));
await run("Estimate: read, quantify, price", { cfg, rates, request: { ...good, input: { files: [{ url: "https://evil.test/a.pdf" }] } } }, w.fake);
assert.match(w.callbacks.at(-1).result.notes, /not on the CivilBridge server/);

// 6. Model failure -> signed "failed" callback, key never leaks.
w = world(() => { throw new Error("boom gkey"); });
out = await run("Estimate: read, quantify, price", { cfg, rates, request: est }, w.fake);
assert.equal(w.callbacks.at(-1).status, "failed");
assert(!JSON.stringify(w.callbacks).includes("gkey"));

// 7. Chat tasks.
w = world(() => "Rough guide: about RWF 450,000 per m2. See the [Estimator](/estimator).");
const chat = { ...good, kind: "chat_task", input: { intent: "estimate", message: "Cost of a 3 bedroom house in Musanze?", history: [] } };
await run("Chat task: answer", { cfg, rates, request: chat }, w.fake);
assert.match(normalizeResult(w.callbacks.at(-1).result).reply, /Estimator/);
w = world(() => { throw new Error("should not call the model for drawings"); });
await run("Chat task: answer", { cfg, rates, request: { ...chat, input: { intent: "drawings", message: "Draw a floor plan" } } }, w.fake);
assert.match(w.callbacks.at(-1).result.reply, /prepared by a verified expert/);

// 8. Floor plan: the model only picks rooms and areas; the code draws.
const layoutJson = { floors: 1, footprint_width_m: 10, rows: [
  { rooms: [{ name: "Living room", area_sqm: 24 }, { name: "Kitchen", area_sqm: 12 }, { name: "Cafe\u0301 Dining", area_sqm: 14 }] },
  { rooms: [{ name: "Bedroom 1", area_sqm: 16 }, { name: "Bathroom", area_sqm: 6 }, { name: "Bedroom 2", area_sqm: 14 }] } ] };
w = world((o) => (o.body.systemInstruction.parts[0].text.includes("architect") ? JSON.stringify(layoutJson) : JSON.stringify(draft)));
await run("Estimate: read, quantify, price", { cfg, rates, request: est }, w.fake);
const withPlan = normalizeResult(w.callbacks.at(-1).result);
assert.equal(withPlan.deliverables.length, 2);
assert.deepEqual(withPlan.deliverables.map((d) => d.format), ["dxf", "svg"]);
assert(withPlan.deliverables.every((d) => d.kind === "floor_plan" && d.url.startsWith("https://api.test/uploads/")));
assert(w.callbacks.some((c) => c.stage === "Drawing the floor plan"));
assert.match(withPlan.notes, /concept ground-floor plan/);
assert(stored["ground-floor.dxf"].startsWith("0\nSECTION"));
assert(stored["ground-floor.svg"].includes("<svg") && stored["ground-floor.svg"].includes("Living room"));
assert(!/[^\x00-\x7f]/.test(stored["ground-floor.dxf"]), "DXF must be plain ASCII");
const { writeFileSync } = await import("node:fs");
writeFileSync(process.env.DXF_OUT || "/tmp/sample-ground-floor.dxf", stored["ground-floor.dxf"]);
writeFileSync((process.env.DXF_OUT || "/tmp/sample-ground-floor.dxf").replace(/\.dxf$/, ".svg"), stored["ground-floor.svg"]);

// 9. A bad layout never fails the estimate - the numbers still go through with a note.
w = world((o) => (o.body.systemInstruction.parts[0].text.includes("architect") ? JSON.stringify({ rows: [] }) : JSON.stringify(draft)));
await run("Estimate: read, quantify, price", { cfg, rates, request: est }, w.fake);
assert.equal(w.callbacks.at(-1).status, "completed");
assert.equal(normalizeResult(w.callbacks.at(-1).result).deliverables.length, 0);
assert.match(w.callbacks.at(-1).result.notes, /floor plan could not be drafted/);

// 10. No drawings bought -> no drawing step at all.
w = world(() => JSON.stringify(draft));
await run("Estimate: read, quantify, price", { cfg, rates, request: { ...good, input: {} } }, w.fake);
assert(!w.callbacks.some((c) => c.stage === "Drawing the floor plan"));

console.log("All n8n workflow tests passed.");
