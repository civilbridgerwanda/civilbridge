import { Router } from "express";
import { getPublicStats } from "../lib/stats.js";
import { isAgentActive } from "../config/integrations.js";
import { sequelize } from "../config/sequelize.js";
import { QueryTypes } from "sequelize";

const router = Router();

// GET /api/stats/public - homepage counters. Public on purpose: aggregate
// counts only, nothing about any individual user or project.
router.get("/public", async (_req, res) => {
  try {
    const stats = await getPublicStats();
    res.json({
      success: true,
      data: {
        ...stats,
        // Whether the drawing-set agent is live - so pages only promise CAD
        // drawings when something can actually produce them. Read fresh (not
        // cached with the counters): switching the agent on shouldn't wait.
        drawings_enabled: isAgentActive(),
      },
    });
  } catch (err) {
    console.error("Stats error:", err);
    res.status(500).json({ success: false, message: "Failed to load statistics" });
  }
});

// GET /api/stats/testimonials - the most recent genuine 4-5 star expert reviews
// that include a written comment. Only the reviewer's first name and last
// initial are exposed. Nothing is typed in: an empty platform returns [].
router.get("/testimonials", async (_req, res) => {
  try {
    const rows = await sequelize.query(
      `SELECT r.id, r.rating, r.comment, r.created_at,
              ru.full_name AS reviewer_name, eu.full_name AS expert_name, e.specialty
         FROM expert_reviews r
         JOIN users ru ON ru.id = r.reviewer_id
         JOIN experts e ON e.id = r.expert_id
         JOIN users eu ON eu.id = e.user_id
        WHERE r.rating >= 4 AND r.comment IS NOT NULL AND CHAR_LENGTH(TRIM(r.comment)) >= 20
        ORDER BY r.created_at DESC
        LIMIT 3`,
      { type: QueryTypes.SELECT }
    );
    const data = rows.map((r) => {
      const parts = String(r.reviewer_name || "").trim().split(/\s+/);
      const name = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0] || "Client";
      return { id: r.id, rating: r.rating, comment: r.comment, reviewer: name, expert: r.expert_name, specialty: r.specialty, created_at: r.created_at };
    });
    res.json({ success: true, data });
  } catch (err) {
    console.error("Testimonials error:", err);
    res.status(500).json({ success: false, message: "Failed to load testimonials" });
  }
});

export default router;
