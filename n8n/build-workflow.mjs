// Regenerates civilbridge-agent.workflow.json from the readable sources in ./src.
// Run:  node n8n/build-workflow.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const dir = dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(join(dir, "src", f), "utf8");
const shared = read("shared.js");

const code = (name, body, position, withShared, extra = "") => ({
  parameters: { jsCode: withShared ? `${shared}\n${extra}\n${body}` : body },
  name,
  type: "n8n-nodes-base.code",
  typeVersion: 2,
  position,
});

const boolIf = (name, left, position, id) => ({
  parameters: {
    conditions: {
      options: { caseSensitive: true, leftValue: "", typeValidation: "strict" },
      conditions: [
        { id, leftValue: left, rightValue: true, operator: { type: "boolean", operation: "true", singleValue: true } },
      ],
      combinator: "and",
    },
    options: {},
  },
  name,
  type: "n8n-nodes-base.if",
  typeVersion: 2,
  position,
});

const respond = (name, body, code, position) => ({
  parameters: { respondWith: "json", responseBody: body, options: { responseCode: code } },
  name,
  type: "n8n-nodes-base.respondToWebhook",
  typeVersion: 1.1,
  position,
});

const nodes = [
  {
    parameters: { httpMethod: "POST", path: "civilbridge-agent", responseMode: "responseNode", options: {} },
    name: "CivilBridge request",
    type: "n8n-nodes-base.webhook",
    typeVersion: 2,
    position: [0, 300],
    webhookId: "6a3f1c52-8d0e-4b7a-9c11-2f5e7d9b0a41",
  },
  code("1. Settings and check (EDIT ME)", read("check.js"), [240, 300], false),
  boolIf("Request accepted?", "={{ $json.ok }}", [480, 300], "c1a7f0aa-1111-4a0b-8f01-000000000001"),
  respond("Reply 200 (accepted)", '={{ { "accepted": true, "execution_id": $execution.id } }}', 200, [720, 200]),
  respond("Reply 401 (refused)", '={{ { "accepted": false, "reason": $json.reason } }}', 401, [720, 420]),
  boolIf("Is it an estimate?", '={{ $json.request.kind === "estimate_analysis" }}', [960, 200], "c1a7f0aa-1111-4a0b-8f01-000000000002"),
  code("Estimate: read, quantify, price", read("estimate.js"), [1200, 120], true, read("draw.js")),
  code("Chat task: answer", read("chat.js"), [1200, 300], true),
];

const link = (to) => ({ node: to, type: "main", index: 0 });
const connections = {
  "CivilBridge request": { main: [[link("1. Settings and check (EDIT ME)")]] },
  "1. Settings and check (EDIT ME)": { main: [[link("Request accepted?")]] },
  "Request accepted?": { main: [[link("Reply 200 (accepted)")], [link("Reply 401 (refused)")]] },
  "Reply 200 (accepted)": { main: [[link("Is it an estimate?")]] },
  "Is it an estimate?": { main: [[link("Estimate: read, quantify, price")], [link("Chat task: answer")]] },
};

const workflow = {
  name: "CivilBridge agent (estimates and chat tasks)",
  nodes,
  connections,
  active: false,
  settings: { executionOrder: "v1" },
  pinData: {},
  meta: { templateCredsSetupCompleted: true },
};

writeFileSync(join(dir, "civilbridge-agent.workflow.json"), JSON.stringify(workflow, null, 2) + "\n");
console.log("Wrote n8n/civilbridge-agent.workflow.json");
