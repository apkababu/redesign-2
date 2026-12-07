import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["like", "save"], required: true },
  },
  { timestamps: true },
);
schema.index({ post: 1, user: 1, type: 1 }, { unique: true });
schema.index({ user: 1, type: 1 });
export default mongoose.model("Reaction", schema);
