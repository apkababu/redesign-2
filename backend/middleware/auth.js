import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import { fail } from "./validate.js";

export async function optionalAuth(req, res, next) {
  const token = req.cookies.skillpulse;
  if (!token) return next();
  let data;
  try {
    data = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return next();
  }
  if (!data?.sub || !mongoose.isObjectIdOrHexString(data.sub)) return next();
  const user = await User.findById(data.sub).select("+tokenVersion");
  if (user && user.tokenVersion === data.version) req.user = user;
  next();
}
export function requireAuth(req, res, next) {
  if (!req.user) fail("Please sign in to continue.", 401);
  next();
}
export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") fail("Administrator access required.", 403);
  next();
}
