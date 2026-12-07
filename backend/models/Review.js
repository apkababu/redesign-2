import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    target: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    score: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: Number.isInteger,
    },
    content: { type: String, required: true, maxlength: 1000 },
  },
  { timestamps: true },
);
schema.index({ target: 1, author: 1 }, { unique: true });
export default mongoose.model("Review", schema);
