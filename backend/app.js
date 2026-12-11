import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { optionalAuth, requireAuth } from "./middleware/auth.js";
import errorHandler from "./middleware/error.js";
import { uploadDir } from "./video.js";
import { topics, levels, reportReasons } from "./config/options.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import postRoutes from "./routes/postRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

function normalizeOrigin(value) {
  if (!value) return null;
  try {
    return new URL(value.trim()).origin;
  } catch {
    return null;
  }
}

function buildAllowedOrigins() {
  const candidates = [
    ...(process.env.FRONTEND_URL || "").split(","),
    ...(process.env.CLIENT_URL || "").split(","),
    process.env.RENDER_EXTERNAL_URL || "",
    "https://redesign-2.onrender.com",
  ];
  if (process.env.NODE_ENV !== "production") {
    candidates.push(
      "http://localhost:1234",
      `http://localhost:${process.env.PORT || 5000}`,
    );
  }
  return [...new Set(candidates.map(normalizeOrigin).filter(Boolean))];
}

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  const trustProxy =
    process.env.TRUST_PROXY !== undefined && process.env.TRUST_PROXY !== ""
      ? Number(process.env.TRUST_PROXY)
      : process.env.RENDER
        ? 1
        : 0;
  app.set("trust proxy", trustProxy);
  const origins = buildAllowedOrigins();
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          "media-src": ["'self'", "blob:"],
          "img-src": ["'self'", "data:"],
        },
      },
      crossOriginResourcePolicy: { policy: "same-site" },
    }),
  );
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || origins.includes(origin)) return callback(null, true);
        return callback(null, false);
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "40kb" }));
  app.use(cookieParser());
  app.get("/api/health", (req, res) =>
    res
      .status(mongoose.connection.readyState === 1 ? 200 : 503)
      .json({
        status:
          mongoose.connection.readyState === 1 ? "ok" : "database-unavailable",
      }),
  );
  app.use(
    "/api",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 1000,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { message: "Too many requests. Please try again later." },
    }),
  );
  app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      // Custom header cross-site form requests ko rokta hai; Origin bhi verify hota hai.
      if (
        req.get("X-SkillPulse") !== "1" ||
        (req.get("Origin") && !origins.includes(req.get("Origin")))
      ) {
        return res
          .status(403)
          .json({ message: "This request origin is not allowed." });
      }
    }
    next();
  });
  app.use("/api", optionalAuth);
  app.get("/api/options", requireAuth, (req, res) =>
    res.json({ topics, levels, reportReasons }),
  );
  app.use("/api/auth", authRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/posts", postRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api", (req, res) =>
    res.status(404).json({ message: "API route not found." }),
  );
  app.use(
    "/uploads",
    optionalAuth,
    requireAuth,
    express.static(uploadDir, {
      dotfiles: "deny",
      index: false,
      maxAge: "1d",
      setHeaders: (res) => res.set("Cache-Control", "private, max-age=86400"),
    }),
  );
  app.use("/uploads", (req, res) => res.sendStatus(404));
  const frontend = fileURLToPath(new URL("../frontend/dist/", import.meta.url));
  if (existsSync(path.join(frontend, "index.html"))) {
    app.use(express.static(frontend));
    app.get(/.*/, (req, res) =>
      res.sendFile(path.join(frontend, "index.html")),
    );
  }
  app.use(errorHandler);
  return app;
}
