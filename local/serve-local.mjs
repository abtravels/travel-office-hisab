/* AB Local App server (port 8788) — serves the built Classic app for purely local use.
   The page is served from http://127.0.0.1:8788 so calling the local Worker on
   http://127.0.0.1:8787 needs no Chrome Local Network Access permission prompt.
   Only allowlisted app files are served; repo secrets (.dev.vars, agent/config.json,
   local state, etc.) are never exposed. */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.LOCAL_APP_PORT) || 8788;
const MIME = { ".html":"text/html; charset=utf-8", ".js":"application/javascript; charset=utf-8", ".css":"text/css; charset=utf-8", ".json":"application/json; charset=utf-8", ".png":"image/png", ".jpg":"image/jpeg", ".svg":"image/svg+xml", ".webp":"image/webp", ".woff2":"font/woff2" };

function buildIndex() {
  let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  /* local-site flag must run before the OFFICE_TEST script in <head> */
  html = html.replace("<head>", '<head>\n<script>window.__AB_LOCAL_SITE=true;</script>');
  return html;
}
function safeFile(rel) {
  const clean = decodeURIComponent(rel).replace(/\\/g, "/").replace(/^\/+/, "");
  const allowed = clean === "index.html" || clean === "logo.png" || clean === "pdf.worker.min.js" || clean === "favicon.ico"
    || /^airlines\/[A-Za-z0-9_-]+\.(png|jpg|jpeg|svg|webp)$/i.test(clean)
    || /^data\/[A-Za-z0-9_./-]+\.(json|csv|js)$/i.test(clean);
  if (!allowed || clean.includes("..")) return "";
  const full = path.resolve(ROOT, clean);
  if (!full.startsWith(ROOT + path.sep)) return "";
  return fs.existsSync(full) && fs.statSync(full).isFile() ? full : "";
}
const server = http.createServer((req, res) => {
  try {
    const u = new URL(req.url, "http://127.0.0.1");
    let p = u.pathname;
    if (p === "/" || p === "/travel-office-hisab/" || p === "/travel-office-hisab/index.html" || p === "/travel-office-hisab/blood/" || p === "/travel-office-hisab/blood/index.html") {
      const html = buildIndex();
      res.writeHead(200, { "Content-Type": MIME[".html"], "Cache-Control": "no-store" });
      res.end(html);
      return;
    }
    if (p.startsWith("/travel-office-hisab/")) p = "/" + p.slice("/travel-office-hisab/".length);
    const f = safeFile(p);
    if (!f) { res.writeHead(404, { "Content-Type": "text/plain" }); res.end("Not found"); return; }
    const ext = path.extname(f).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream", "Cache-Control": "no-store" });
    fs.createReadStream(f).pipe(res);
  } catch (e) {
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("Local app server error");
  }
});
server.listen(PORT, "127.0.0.1", () => {
  console.log("AB Local App: http://127.0.0.1:" + PORT + "/  (API: http://127.0.0.1:8787)");
});
