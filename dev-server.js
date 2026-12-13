/**
 * Lokal test serveri (Vercel'siz): node dev-server.js  →  http://localhost:3000
 * .env faylidagi o'zgaruvchilarni o'qiydi. DRY_RUN=1 bo'lsa, lid faqat konsolga chiqadi.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");

if (fs.existsSync(".env")) {
  for (const line of fs.readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
if (process.env.DRY_RUN === "1") process.env.LEAD_WEBHOOK_URL = process.env.LEAD_WEBHOOK_URL || "http://localhost:" + (process.env.PORT || 3000) + "/__dry";

const handler = require("./api/lead.js");
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp", ".ico": "image/x-icon", ".json": "application/json", ".txt": "text/plain" };
const root = __dirname;

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/api/lead") return handler(req, res);
  if (url.pathname === "/__dry") {
    let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => { console.log("[DRY_RUN lead]", b); res.end("ok"); }); return;
  }
  let p = path.normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
  if (p.endsWith("/")) p += "index.html";
  const file = path.join(root, p);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.statusCode = 404; return res.end("Not found"); }
  res.setHeader("Content-Type", TYPES[path.extname(file)] || "application/octet-stream");
  fs.createReadStream(file).pipe(res);
}).listen(process.env.PORT || 3000, () => console.log("UNIMET landing: http://localhost:" + (process.env.PORT || 3000)));
