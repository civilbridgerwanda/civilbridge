import { randomUUID } from "crypto";
import { QueryTypes } from "sequelize";
import { sequelize } from "../config/sequelize.js";

// Likes, dislikes and comments on news articles. Articles themselves are
// static content in the client, so everything is keyed by the article slug.
// Reading is public; reacting and commenting need a signed-in, verified user.

const SLUG = /^[a-z0-9][a-z0-9-]{0,158}$/;
const MAX_COMMENT = 1000;
const COMMENT_COOLDOWN_SECONDS = 10;

const q = (sql, replacements, type = QueryTypes.SELECT) => sequelize.query(sql, { replacements, type });

function badSlug(res) {
  return res.status(400).json({ success: false, message: "Unknown article" });
}

async function snapshot(slug, user) {
  const [counts] = await q(
    `SELECT COALESCE(SUM(value = 1), 0) AS likes, COALESCE(SUM(value = -1), 0) AS dislikes
       FROM article_reactions WHERE article_slug = :slug`,
    { slug }
  );
  const mine = user
    ? (await q("SELECT value FROM article_reactions WHERE article_slug = :slug AND user_id = :uid", { slug, uid: user.sub }))[0]
    : null;
  const comments = await q(
    `SELECT c.id, c.body, c.created_at, c.user_id, u.full_name, u.avatar_url, u.role
       FROM article_comments c JOIN users u ON u.id = c.user_id
      WHERE c.article_slug = :slug
      ORDER BY c.created_at DESC LIMIT 200`,
    { slug }
  );
  return {
    likes: Number(counts.likes),
    dislikes: Number(counts.dislikes),
    my_reaction: mine ? Number(mine.value) : 0,
    comments: comments.map((c) => ({
      id: c.id,
      body: c.body,
      created_at: c.created_at,
      author: { full_name: c.full_name, avatar_url: c.avatar_url, is_staff: c.role === "admin" },
      can_delete: !!user && (user.role === "admin" || user.sub === c.user_id),
    })),
  };
}

// GET /api/news/:slug/engagement
export async function get(req, res) {
  try {
    const { slug } = req.params;
    if (!SLUG.test(slug)) return badSlug(res);
    res.json({ success: true, data: await snapshot(slug, req.user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to load reactions" });
  }
}

// POST /api/news/:slug/reaction  { value: 1 | -1 | 0 }   (0 removes it)
export async function react(req, res) {
  try {
    const { slug } = req.params;
    if (!SLUG.test(slug)) return badSlug(res);
    const value = Number(req.body.value);
    if (![1, -1, 0].includes(value)) {
      return res.status(400).json({ success: false, message: "Reaction must be like, dislike or none" });
    }
    if (value === 0) {
      await q("DELETE FROM article_reactions WHERE article_slug = :slug AND user_id = :uid", { slug, uid: req.user.sub }, QueryTypes.DELETE);
    } else {
      await q(
        `INSERT INTO article_reactions (article_slug, user_id, value) VALUES (:slug, :uid, :value)
         ON DUPLICATE KEY UPDATE value = VALUES(value)`,
        { slug, uid: req.user.sub, value },
        QueryTypes.INSERT
      );
    }
    res.json({ success: true, data: await snapshot(slug, req.user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to save your reaction" });
  }
}

// POST /api/news/:slug/comments  { body }
export async function comment(req, res) {
  try {
    const { slug } = req.params;
    if (!SLUG.test(slug)) return badSlug(res);
    const body = String(req.body.body || "").replace(/\r\n/g, "\n").trim();
    if (body.length < 2) return res.status(400).json({ success: false, message: "Write a comment first" });
    if (body.length > MAX_COMMENT) {
      return res.status(400).json({ success: false, message: `Comments can be up to ${MAX_COMMENT} characters` });
    }

    const [u] = await q("SELECT email_verified, is_suspended FROM users WHERE id = :uid", { uid: req.user.sub });
    if (!u || u.is_suspended) return res.status(403).json({ success: false, message: "This account can't comment" });
    if (!u.email_verified) {
      return res.status(403).json({ success: false, message: "Verify your email address to comment" });
    }

    const [recent] = await q(
      `SELECT COUNT(*) AS n FROM article_comments
        WHERE user_id = :uid AND created_at > (NOW() - INTERVAL ${COMMENT_COOLDOWN_SECONDS} SECOND)`,
      { uid: req.user.sub }
    );
    if (Number(recent.n) > 0) {
      return res.status(429).json({ success: false, message: "Please wait a few seconds before commenting again" });
    }

    await q(
      "INSERT INTO article_comments (id, article_slug, user_id, body) VALUES (:id, :slug, :uid, :body)",
      { id: randomUUID(), slug, uid: req.user.sub, body },
      QueryTypes.INSERT
    );
    res.status(201).json({ success: true, data: await snapshot(slug, req.user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to post your comment" });
  }
}

// DELETE /api/news/:slug/comments/:id   (the author, or an admin)
export async function removeComment(req, res) {
  try {
    const { slug, id } = req.params;
    if (!SLUG.test(slug)) return badSlug(res);
    const [row] = await q("SELECT user_id FROM article_comments WHERE id = :id AND article_slug = :slug", { id, slug });
    if (!row) return res.status(404).json({ success: false, message: "Comment not found" });
    if (row.user_id !== req.user.sub && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "You can only delete your own comments" });
    }
    await q("DELETE FROM article_comments WHERE id = :id", { id }, QueryTypes.DELETE);
    res.json({ success: true, data: await snapshot(slug, req.user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to delete the comment" });
  }
}
