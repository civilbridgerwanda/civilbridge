// Checks the chat AI setup without starting the whole app:  npm run test:chat
// Prints what the server reads from .env (never the key itself) and tries one real call.
import dotenv from "dotenv";
import { getIntegrations, isChatLlmActive } from "../config/integrations.js";
import { llmReply } from "../chat/providers/llm.js";

dotenv.config();
const c = getIntegrations().chat;
const key = c.llm.apiKey;

console.log("CHAT_PROVIDER     :", c.provider, c.provider === "llm" ? "(ok)" : "<-- must be llm");
console.log("CHAT_LLM_FORMAT   :", c.llm.format, c.llm.format === "openai" ? "(ok)" : "<-- must be openai for Gemini");
console.log("CHAT_LLM_BASE_URL :", c.llm.baseUrl);
console.log("CHAT_LLM_MODEL    :", c.llm.model);
console.log("CHAT_LLM_API_KEY  :", key ? `set, ${key.length} characters` : "MISSING");
console.log("Chat AI active    :", isChatLlmActive());

if (!isChatLlmActive()) {
  console.log("\nThe chat AI is switched off, so the app uses the built-in canned replies. Fix the line(s) marked above in server/.env.");
  process.exit(1);
}

// Step 1: can this computer reach Google at all, and how fast?
if (c.llm.format === "openai") {
  const t0 = Date.now();
  try {
    const r = await fetch(`${c.llm.baseUrl}/models`, {
      headers: { authorization: `Bearer ${key}`, "x-goog-api-key": key },
      signal: AbortSignal.timeout(15000),
    });
    console.log(`\nNetwork check     : HTTP ${r.status} in ${Date.now() - t0} ms`);
    if (!r.ok) console.log("                    ", (await r.text()).replace(/\s+/g, " ").slice(0, 250));
  } catch (e) {
    console.log(`\nNetwork check     : FAILED after ${Date.now() - t0} ms -`, e.cause?.code || e.message);
  }
}

// Step 2: one real question.
const t1 = Date.now();
try {
  const text = await llmReply({ message: "In one sentence, what should I check before buying land in Kigali?" });
  console.log(`\nSUCCESS in ${Date.now() - t1} ms - the model answered:\n` + text);
} catch (err) {
  console.log(`\nFAILED after ${Date.now() - t1} ms:`, err.message);
  process.exit(1);
}
