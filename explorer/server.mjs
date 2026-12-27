import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const publicDir = path.join(rootDir, "public");
const distDir = path.join(__dirname, "dist");
const outFile = path.join(distDir, "app.js");

const PORT = Number(process.env.PORT || 4173);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".bin": "application/octet-stream",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".woff2": "font/woff2",
};

function buildBundle() {
  fs.mkdirSync(distDir, { recursive: true });
  const esbuildBin = path.join(
    rootDir,
    "node_modules",
    ".bin",
    process.platform === "win32" ? "esbuild.cmd" : "esbuild",
  );
  console.log("[explorer] Building standalone bundle with esbuild...");
  const t0 = Date.now();
  execFileSync(
    esbuildBin,
    [
      path.join(__dirname, "main.tsx"),
      "--bundle",
      "--format=esm",
      "--platform=browser",
      "--target=es2020",
      "--jsx=automatic",
      `--outfile=${outFile}`,
      "--alias:remotion=" + path.join(__dirname, "remotion-shim.ts"),
      "--define:process.env.NODE_ENV=\"production\"",
      "--sourcemap",
    ],
    { stdio: "inherit", cwd: rootDir },
  );
  console.log(`[explorer] Built in ${Date.now() - t0}ms`);
}

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Cache-Control": "no-cache",
  });
  fs.createReadStream(filePath).pipe(res);
}

buildBundle();

const server = http.createServer((req, res) => {
  const rawUrl = (req.url || "/").split("?")[0];
  let decoded;
  try {
    decoded = decodeURIComponent(rawUrl);
  } catch {
    res.writeHead(400);
    res.end("Bad Request");
    return;
  }

  if (decoded === "/" || decoded === "/index.html") {
    return sendFile(res, path.join(__dirname, "index.html"));
  }

  if (decoded.startsWith("/dist/")) {
    const target = path.resolve(distDir, decoded.slice("/dist/".length));
    if (target.startsWith(distDir) && fs.existsSync(target) && fs.statSync(target).isFile()) {
      return sendFile(res, target);
    }
  }

  // Serve static assets from public/
  const publicTarget = path.resolve(publicDir, decoded.replace(/^\/+/, ""));
  if (
    publicTarget.startsWith(publicDir) &&
    fs.existsSync(publicTarget) &&
    fs.statSync(publicTarget).isFile()
  ) {
    return sendFile(res, publicTarget);
  }

  res.writeHead(404);
  res.end("Not Found: " + decoded);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`\nKota Rongawi Explorer siap!`);
  console.log(`Buka di browser: http://localhost:${PORT}\n`);
  console.log(`Tekan Ctrl+C untuk berhenti.`);
});
