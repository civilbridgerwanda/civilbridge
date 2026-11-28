import { Router } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createHmac, randomUUID, timingSafeEqual } from "crypto";
import { AgentJob } from "../models/index.js";
import { getIntegrations, isAgentActive } from "../config/integrations.js";
import { completeJob, failJob, reportProgress } from "../agent/jobs.js";

const router = Router();

const UPLOADS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../uploads");
// What the agent may store: drawings and previews it generated. Nothing executable.
const AGENT_FILE_TYPES = new Set(["dxf", "svg", "pdf", "png", "jpg"]);
const AGENT_FILE_MAX_BYTES = 700 * 1024; // the JSON body limit is 1 MB, and base64 adds a third

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// n8n proves a callback is really from it by signing the exact request body
// with the shared N8N_CALLBACK_SECRET: header
//   X-CivilBridge-Signature: sha256=<hex HMAC-SHA256 of the raw body>
// Compared in constant time so the check can't be probed byte by byte.
function hasValidSignature(req, secret) {
  const provided = (req.get("x-civilbridge-signature") || "").replace(/^sha256=/i, "").trim();
  const expected = createHmac("sha256", secret).update(req.rawBody || Buffer.alloc(0)).digest("hex");
  const a = Buffer.from(provided, "hex");
  const b = Buffer.from(expected, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

// POST /api/agent/callback
// The one door the agent uses to report back. Deliberately not behind user
// auth (n8n has no user) - the signature is the credential.
//   { job_id, status: "running"|"completed"|"failed",
//     stage?, progress?, result?, error? }
router.post("/callback", async (req, res) => {
  try {
    if (!isAgentActive()) {
      return res.status(503).json({ success: false, message: "The agent integration is not active" });
    }
    if (!hasValidSignature(req, getIntegrations().agent.n8n.callbackSecret)) {
      return res.status(401).json({ success: false, message: "Bad signature" });
    }

    const io = req.app.get("io");
    const { job_id, status, stage, progress, result, error } = req.body || {};
    if (typeof job_id !== "string" || !UUID.test(job_id)) {
      return res.status(400).json({ success: false, message: "job_id is required" });
    }
    if (!["running", "completed", "failed"].includes(status)) {
      return res.status(400).json({ success: false, message: 'status must be "running", "completed" or "failed"' });
    }

    const job = await AgentJob.findByPk(job_id);
    if (!job) return res.status(404).json({ success: false, message: "Unknown job" });

    // Agents retry callbacks; a finished job never changes again.
    if (job.status === "completed" || job.status === "failed") {
      return res.json({ success: true, ignored: true });
    }

    if (status === "running") await reportProgress(job, { stage, progress }, io);
    else if (status === "completed") await completeJob(job, result, { source: "agent" }, io);
    else await failJob(job, error, io);

    res.json({ success: true });
  } catch (err) {
    console.error("Agent callback error:", err);
    res.status(500).json({ success: false, message: "Could not process the callback" });
  }
});

// POST /api/agent/files
// Lets the agent store a file it generated (a DXF drawing, an SVG preview...)
// and get back a link for the result's `deliverables`. Same credential as the
// callback: the signature over the raw body. Only works while the job is still
// open, so a finished job can never be used to park files here.
//   { job_id, filename: "ground-floor.dxf", content_base64 }
router.post("/files", async (req, res) => {
  try {
    if (!isAgentActive()) {
      return res.status(503).json({ success: false, message: "The agent integration is not active" });
    }
    if (!hasValidSignature(req, getIntegrations().agent.n8n.callbackSecret)) {
      return res.status(401).json({ success: false, message: "Bad signature" });
    }

    const { job_id, filename, content_base64 } = req.body || {};
    if (typeof job_id !== "string" || !UUID.test(job_id)) {
      return res.status(400).json({ success: false, message: "job_id is required" });
    }
    const ext = path.extname(String(filename || "")).slice(1).toLowerCase();
    if (!AGENT_FILE_TYPES.has(ext)) {
      return res.status(400).json({ success: false, message: `File type must be one of: ${[...AGENT_FILE_TYPES].join(", ")}` });
    }
    if (typeof content_base64 !== "string" || !content_base64) {
      return res.status(400).json({ success: false, message: "content_base64 is required" });
    }
    const buffer = Buffer.from(content_base64, "base64");
    if (!buffer.length || buffer.length > AGENT_FILE_MAX_BYTES) {
      return res.status(400).json({ success: false, message: "File is empty or too large" });
    }
    if (ext === "svg" && /<script|\son\w+\s*=|javascript:/i.test(buffer.toString("utf8"))) {
      return res.status(400).json({ success: false, message: "SVG must not contain scripts" });
    }

    const job = await AgentJob.findByPk(job_id);
    if (!job) return res.status(404).json({ success: false, message: "Unknown job" });
    if (job.status === "completed" || job.status === "failed") {
      return res.status(409).json({ success: false, message: "This job is already finished" });
    }

    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    const stored = `drawing-${randomUUID()}.${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, stored), buffer);
    res.json({ success: true, data: { url: `${getIntegrations().serverUrl}/uploads/${stored}` } });
  } catch (err) {
    console.error("Agent file upload error:", err);
    res.status(500).json({ success: false, message: "Could not store the file" });
  }
});

export default router;
