import mongoose from "mongoose";
import { reportReasons } from "../config/options.js";
const schema = new mongoose.Schema(
  {
    post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reason: { type: String, enum: reportReasons, required: true },
    details: { type: String, default: "", maxlength: 500 },
    status: {
      type: String,
      enum: ["open", "dismissed", "removed"],
      default: "open",
    },
  },
  { timestamps: true },
);
schema.index({ post: 1, reporter: 1 }, { unique: true });
export default mongoose.model("Report", schema);
