import mongoose from "mongoose";

export function fail(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  throw error;
}
export function text(value, label, min = 0, max = 100) {
  if (typeof value !== "string") fail(`${label} must be text.`);
  const result = value.trim();
  if (result.length < min || result.length > max)
    fail(`${label} must be ${min}–${max} characters.`);
  return result;
}
export function choice(value, allowed, label) {
  if (!allowed.includes(value)) fail(`Choose a valid ${label}.`);
  return value;
}
export function id(value) {
  if (typeof value !== "string" || !mongoose.isObjectIdOrHexString(value))
    fail("Invalid ID.");
  return value;
}
export function list(value, label, maxItems = 5) {
  if (!Array.isArray(value) || value.length > maxItems)
    fail(`${label}: use up to ${maxItems} items.`);
  return [
    ...new Set(value.map((item) => text(item, label, 1, 30).toLowerCase())),
  ];
}
export function pageQuery(query, defaultLimit = 12) {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || defaultLimit);
  if (
    !Number.isInteger(page) ||
    page < 1 ||
    page > 500 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 24
  )
    fail("Invalid page or limit.");
  return { page, limit, skip: (page - 1) * limit };
}
export function searchRegex(value = "") {
  const query = text(value, "Search", 0, 80);
  return new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
}
