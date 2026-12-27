// Keep the manifest and worker at stable root URLs outside Parcel's hashed assets.
const { cpSync, readFileSync, writeFileSync } = require("node:fs");
const { createHash } = require("node:crypto");
cpSync("pwa", "dist", { recursive: true });
const revision = createHash("sha256").update(readFileSync("pwa/offline.html")).digest("hex").slice(0, 16);
writeFileSync("dist/sw.js", readFileSync("pwa/sw.js", "utf8").replace("REVISION", revision));
const html = readFileSync("dist/index.html", "utf8");
if (!html.includes("<title>")) throw new Error("Missing HTML title");
writeFileSync("dist/index.html", html.replace("<title>", '<link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-180.png"><title>'));
