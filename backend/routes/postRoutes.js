import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as posts from "../controllers/postController.js";
import { requireAuth } from "../middleware/auth.js";
import { uploadVideo } from "../video.js";
const router = Router();
const uploadLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "You have reached the hourly publishing limit. Please try later.",
  },
});
router.get("/", posts.listPosts);
router.post("/", requireAuth, uploadLimit, uploadVideo, posts.createPost);
router.delete("/comments/:commentId", requireAuth, posts.deleteComment);
router.get("/:id", posts.getPost);
router.patch("/:id", requireAuth, posts.updatePost);
router.delete("/:id", requireAuth, posts.deletePost);
router.put("/:id/reactions/:type", requireAuth, posts.setReaction);
router.get("/:id/comments", posts.listComments);
router.post("/:id/comments", requireAuth, posts.addComment);
router.post("/:id/reports", requireAuth, posts.reportPost);
export default router;
