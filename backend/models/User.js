import mongoose from "mongoose";
import { levels } from "../config/options.js";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, maxlength: 60 },
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      maxlength: 24,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      select: false,
    },
    password: { type: String, required: true, select: false },
    bio: { type: String, default: "", maxlength: 500 },
    location: { type: String, default: "", maxlength: 60 },
    skills: { type: [String], default: [] },
    level: { type: String, enum: levels, default: "Beginner" },
    verified: { type: Boolean, default: false },
    role: { type: String, enum: ["member", "admin"], default: "member" },
    tokenVersion: { type: Number, default: 0, select: false },
  },
  { timestamps: true },
);

export default mongoose.model("User", userSchema);
