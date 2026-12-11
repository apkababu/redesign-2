import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as posts from "../controllers/postController.js";
import { requireAuth } from "../middleware/auth.js";
import { uploadVideo } from "../video.js";
const router = Router();
router.use(requireAuth);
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
router.post("/", uploadLimit, uploadVideo, posts.createPost);
router.delete("/comments/:commentId", posts.deleteComment);
router.get("/:id", posts.getPost);
router.patch("/:id", posts.updatePost);
router.delete("/:id", posts.deletePost);
router.put("/:id/reactions/:type", posts.setReaction);
router.get("/:id/comments", posts.listComments);
router.post("/:id/comments", posts.addComment);
router.post("/:id/reports", posts.reportPost);
export default router;
