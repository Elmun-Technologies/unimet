/**
 * Lokal ko'rish serveri: node dev-server.js → http://localhost:3000
 * MOCK_GAS=1 bo'lsa, google-apps-script/Code.gs Google xizmatlarining soxta
 * nusxalari bilan lokal ishga tushadi (Telegram/Sheets'ga hech narsa ketmaydi, faqat konsolga).
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const crypto = require("crypto");

const root = __dirname;
const MOCK = process.env.MOCK_GAS === "1";
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp", ".ico": "image/x-icon", ".txt": "text/plain", ".woff2": "font/woff2", ".mp4": "video/mp4" };

function loadGas() {
  const rows = [];
  const cache = {};
  const ctx = {
    console,
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => ({ TELEGRAM_BOT_TOKEN: "mock", TELEGRAM_CHAT_ID: "-100mock" })[k] || null }) },
    CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = v; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    UrlFetchApp: { fetch: (url, o) => { console.log("[mock fetch]", url.replace(/bot[^/]+/, "bot***"), "\n" + JSON.parse(o.payload).text); return { getResponseCode: () => 200, getContentText: () => "{}" }; } },
    SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => ({ getLastRow: () => rows.length, appendRow: (r) => { rows.push(r); console.log("[mock sheet row]", JSON.stringify(r)); }, setFrozenRows() {}, getRange: () => ({ setFontWeight() {} }) }), insertSheet() {} }) },
    Utilities: { DigestAlgorithm: { SHA_256: "sha256" }, Charset: { UTF_8: "utf8" }, computeDigest: (_a, s) => Array.from(crypto.createHash("sha256").update(s).digest()).map((b) => (b > 127 ? b - 256 : b)) },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: (t) => ({ setMimeType: () => ({ text: t }) }) }
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, "google-apps-script/Code.gs"), "utf8"), ctx);
  return ctx;
}
const gas = MOCK ? loadGas() : null;

http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (MOCK && url.pathname === "/__gas" && req.method === "POST") {
    let b = "";
    req.on("data", (c) => (b += c));
    req.on("end", () => {
      const out = gas.doPost({ postData: { contents: b } });
      res.setHeader("Content-Type", "application/json");
      res.end(out.text);
    });
    return;
  }
  let p = path.normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
  if (p.endsWith("/")) p += "index.html";
  const file = path.join(root, p);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.statusCode = 404; return res.end("Not found"); }
  res.setHeader("Content-Type", TYPES[path.extname(file)] || "application/octet-stream");
  if (MOCK && p.endsWith("assets/js/config.js")) {
    return res.end(fs.readFileSync(file, "utf8").replace(/apiEndpoint: "[^"]*"/, 'apiEndpoint: "/__gas"'));
  }
  fs.createReadStream(file).pipe(res);
}).listen(process.env.PORT || 3000, () => console.log("UNIMET landing: http://localhost:" + (process.env.PORT || 3000) + (MOCK ? "  (MOCK_GAS)" : "")));
