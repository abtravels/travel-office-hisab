/* v3.66: app khud version check kare aur naya version aane par update ka prompt de.
   Run: node tests/update_check_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");

/* ---- verNewer: numeric version compare (3.10 > 3.9) ---- */
function extractFunction(src, name) {
  const re = new RegExp("(?:async\\s+)?function\\s+" + name + "\\s*\\(");
  const m = re.exec(src);
  assert.ok(m, "function " + name + " not found");
  const start = m.index;
  let brace = src.indexOf("{", m.index + m[0].length - 1);
  let depth = 0, i = brace;
  for (; i < src.length; i++) {
    const ch = src[i];
    if (ch === "{") depth++;
    else if (ch === "}") { depth--; if (depth === 0) break; }
  }
  return src.slice(start, i + 1);
}

const ctx = vm.createContext({ Number, String, Math });
vm.runInContext(extractFunction(html, "verNewer"), ctx);
const newer = ctx.verNewer;
assert.equal(newer("3.66", "3.65"), true, "3.66 is newer than 3.65");
assert.equal(newer("3.10", "3.9"), true, "3.10 is newer than 3.9 (numeric, not text)");
assert.equal(newer("3.100", "3.99"), true, "3.100 is newer than 3.99");
assert.equal(newer("4", "3.99"), true, "4 is newer than 3.99");
assert.equal(newer("3.65", "3.65"), false, "same version is not newer");
assert.equal(newer("3.64", "3.65"), false, "older version is not newer");
assert.equal(newer("3.9", "3.10"), false, "3.9 is older than 3.10");

/* ---- Automatic check wiring ---- */
assert.ok(html.includes("function autoUpdateCheck("), "auto update helper exists");
assert.ok(html.includes("?_upd="), "check uses a cache-busted URL");
assert.ok(html.includes("ab_upd_skip"), "Later choice is remembered");
assert.ok(html.includes("verNewer(live, APP_VER)"), "only a newer live version prompts");
assert.ok(html.includes('setTimeout(function(){ autoUpdateCheck(); }, 4000);'), "checks shortly after the app opens");
assert.ok(html.includes('document.addEventListener("visibilitychange", function(){ if(!document.hidden) autoUpdateCheck(); });'), "checks when the tab becomes visible");
assert.ok(html.includes('window.addEventListener("focus", function(){ autoUpdateCheck(); });'), "checks when the window gets focus");
assert.ok(html.includes("15 * 60 * 1000"), "checks every 15 minutes");
assert.ok(html.includes("function _updReloadUrl(") && html.includes("_updReloadUrl(live)")
  && /u\.searchParams\.set\("v", v\)/.test(html),
  "Update now reloads the new version with a cache-busted URL (query string preserved)");
assert.ok(html.includes('id="checkUpdates"'), "manual Check for Updates button still exists");

console.log("Update check passed (numeric compare, auto check on open/focus/15min, Update now prompt)");
