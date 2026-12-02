import { Router } from "express";
import { attachUser, requireAuth } from "../middleware/auth.js";
import * as articles from "../controllers/articles.controller.js";

const router = Router();

router.get("/:slug/engagement", attachUser, articles.get);
router.post("/:slug/reaction", attachUser, requireAuth, articles.react);
router.post("/:slug/comments", attachUser, requireAuth, articles.comment);
router.delete("/:slug/comments/:id", attachUser, requireAuth, articles.removeComment);

export default router;
