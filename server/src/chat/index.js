import { isChatLlmActive } from "../config/integrations.js";
import { llmReply } from "./providers/llm.js";
import { rulesReply } from "./providers/rules.js";

export { routeMessage, INTENTS } from "./intent.js";
export { agentUnavailableReply, workingReply } from "./providers/rules.js";

/**
 * Layer 1: answers an everyday message. Uses the language model when it's
 * switched on, and uses the built-in responder only when the AI is switched off.
 * If the AI is on but the call fails, the user gets a plain retry message.
 */
export async function converse({ message, history = [] }) {
  if (isChatLlmActive()) {
    try {
      return { text: await llmReply({ message, history }), source: "llm" };
    } catch (err) {
      // The AI is switched on, so never pass off canned text as its answer.
      console.error("Chat model failed:", err.message);
      return {
        text: "Sorry - I couldn't get an answer just now. Please send your message again in a moment.",
        source: "error",
      };
    }
  }
  return { text: rulesReply(message), source: "rules" };
}
