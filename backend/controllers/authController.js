import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { text, fail } from "../middleware/validate.js";

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
});
export function ownProfile(user) {
  const data = user.toObject();
  delete data.password;
  delete data.tokenVersion;
  return data;
}
function setSession(res, user) {
  const token = jwt.sign(
    { version: user.tokenVersion || 0 },
    process.env.JWT_SECRET,
    { subject: String(user._id), expiresIn: "7d", algorithm: "HS256" },
  );
  res.cookie("skillpulse", token, { ...cookieOptions(), maxAge: 7 * 86400000 });
}
function password(value) {
  if (
    typeof value !== "string" ||
    value.length < 8 ||
    Buffer.byteLength(value, "utf8") > 72
  )
    fail(
      "Password must have at least 8 characters and at most 72 UTF-8 bytes.",
    );
  return value;
}
function email(value) {
  const clean = text(value, "Email", 5, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) fail("Enter a valid email.");
  return clean;
}
export async function signup(req, res) {
  const name = text(req.body.name, "Name", 2, 60);
  const username = text(req.body.username, "Username", 3, 24).toLowerCase();
  if (!/^[a-z0-9_]+$/.test(username))
    fail("Username can contain lowercase letters, numbers and underscores.");
  const emailAddress = email(req.body.email);
  const hash = await bcrypt.hash(password(req.body.password), 12);
  // Role aur verified flag kabhi signup form se mat lena.
  const user = await User.create({
    name,
    username,
    email: emailAddress,
    password: hash,
  });
  setSession(res, user);
  res.status(201).json({ user: ownProfile(user) });
}
export async function login(req, res) {
  const emailAddress = email(req.body.email);
  const supplied = password(req.body.password);
  const user = await User.findOne({ email: emailAddress }).select(
    "+password +email +tokenVersion",
  );
  if (!user || !(await bcrypt.compare(supplied, user.password)))
    fail("Email or password is incorrect.", 401);
  setSession(res, user);
  res.json({ user: ownProfile(user) });
}
export async function me(req, res) {
  const user = req.user
    ? await User.findById(req.user._id).select("+email")
    : null;
  res.json({ user: user ? ownProfile(user) : null });
}
export async function logout(req, res) {
  // Copied cookie bhi logout ke baad valid nahi rahegi; all devices sign out.
  if (req.user)
    await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
  res.clearCookie("skillpulse", cookieOptions());
  res.json({ message: "Signed out on all devices." });
}
export async function changePassword(req, res) {
  const user = await User.findById(req.user._id).select(
    "+password +tokenVersion",
  );
  if (
    !(await bcrypt.compare(password(req.body.currentPassword), user.password))
  )
    fail("Current password is incorrect.", 400);
  user.password = await bcrypt.hash(password(req.body.newPassword), 12);
  user.tokenVersion += 1;
  await user.save();
  setSession(res, user);
  res.json({
    message: "Password changed. Other sessions have been signed out.",
  });
}
