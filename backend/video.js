import { mkdirSync } from "node:fs";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import multer from "multer";
import ffprobe from "ffprobe-static";
import { fail } from "./middleware/validate.js";

export const uploadDir =
  process.env.UPLOAD_DIR ||
  fileURLToPath(new URL("./uploads/", import.meta.url));
mkdirSync(path.join(uploadDir, ".pending"), { recursive: true });
const storage = multer.diskStorage({
  destination: (req, file, done) =>
    done(null, path.join(uploadDir, ".pending")),
  filename: (req, file, done) => done(null, randomUUID()),
});
export const uploadVideo = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024,
    files: 1,
    fields: 8,
    fieldSize: 25000,
    parts: 10,
  },
  fileFilter(req, file, done) {
    if (!["video/mp4", "video/webm"].includes(file.mimetype)) {
      const error = new Error("Only MP4 and WebM videos are allowed.");
      error.status = 400;
      return done(error);
    }
    done(null, true);
  },
}).single("video");

export async function inspectVideo(file) {
  let data;
  try {
    // Browser ke duration ko trust nahi karte; server actual file check karta hai.
    const { stdout } = await promisify(execFile)(
      process.env.FFPROBE_PATH || ffprobe.path,
      [
        "-v",
        "error",
        "-protocol_whitelist",
        "file",
        "-show_format",
        "-show_streams",
        "-of",
        "json",
        file.path,
      ],
      { timeout: 15000, maxBuffer: 1024 * 1024, windowsHide: true },
    );
    data = JSON.parse(stdout);
  } catch (error) {
    if (error.code === "ENOENT")
      fail(
        "Video checking is unavailable. Configure FFPROBE_PATH on the server.",
        503,
      );
    fail(
      "This video could not be read. Export it as MP4 (H.264) or WebM and try again.",
    );
  }
  const video = data.streams?.find((stream) => stream.codec_type === "video");
  const duration = Math.max(
    Number(data.format?.duration) || 0,
    ...data.streams.map((stream) => Number(stream.duration) || 0),
  );
  if (!video || !Number.isFinite(duration) || duration <= 0 || duration > 69)
    fail("Upload a valid video with a duration of 69 seconds or less.");
  const format = data.format?.format_name || "";
  if (
    file.mimetype === "video/mp4" &&
    (!format.includes("mp4") || video.codec_name !== "h264")
  )
    fail("MP4 videos must use the H.264 codec.");
  if (
    file.mimetype === "video/webm" &&
    (!format.includes("webm") ||
      !["vp8", "vp9", "av1"].includes(video.codec_name))
  )
    fail("Use a WebM video with VP8, VP9, or AV1.");
  return {
    duration,
    extension: file.mimetype === "video/mp4" ? ".mp4" : ".webm",
  };
}
export async function removeFile(filePath) {
  if (!filePath) return;
  try {
    await unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT")
      console.error("Could not remove upload:", error.message);
  }
}
