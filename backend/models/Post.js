import mongoose from "mongoose";
import { topics } from "../config/options.js";

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, maxlength: 100 },
    content: { type: String, required: true, maxlength: 5000 },
    topic: { type: String, enum: topics, required: true },
    tags: { type: [String], default: [] },
    type: { type: String, enum: ["text", "video"], default: "text" },
    videoFile: { type: String, default: "" },
    videoDuration: { type: Number, default: 0, min: 0, max: 69 },
    deleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);
postSchema.index({ deleted: 1, createdAt: -1, _id: -1 });
export default mongoose.model("Post", postSchema);
