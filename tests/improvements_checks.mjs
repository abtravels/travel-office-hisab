/* v4.23: skills-audit improvements (worker security/observability, a11y labels, forms, skip link).
   Run: node tests/improvements_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const workerSrc = fs.readFileSync(new URL("../pricebot-worker.js", import.meta.url), "utf8");
const wcfg = fs.readFileSync(new URL("../wrangler.pricebot.toml", import.meta.url), "utf8");

/* Worker observability + security */
assert.ok(/\[observability\]\s*\nenabled = true/.test(wcfg), "observability.enabled missing");
assert.ok(/\[observability\.logs\]\s*\nenabled = true/.test(wcfg), "observability logs missing");
assert.ok(/\[observability\.traces\]\s*\nenabled = true/.test(wcfg), "observability traces missing");
assert.ok(workerSrc.includes("function secureRandInt("), "crypto random helper missing");
assert.ok(!/Math\.random\(\) \* 900/.test(workerSrc), "watcher ID still uses Math.random");
assert.ok(!/Math\.random\(\) \* 899/.test(workerSrc), "reminder ID still uses Math.random");
assert.ok(!/Math\.random\(\)\.toString\(36\)/.test(workerSrc), "tracker ID still uses Math.random");
assert.ok(workerSrc.includes("async function secretEqual("), "timing-safe secret compare missing");
assert.ok(workerSrc.includes("await secretEqual(request.headers.get(\"X-Notify-Key\"), env.NOTIFY_KEY)"), "notify key check not timing-safe");
assert.ok(workerSrc.includes('event: "meezab_page_failed"') && workerSrc.includes('event: "meezab_lookup_failed"'), "structured logs missing");

/* behaviors */
const ctx = vm.createContext({ crypto, Uint32Array, TextEncoder, Uint8Array, String, Math, Promise });
const helper = workerSrc.slice(workerSrc.indexOf("function secureRandInt("), workerSrc.indexOf("async function secretEqual("))
  + "\n" + workerSrc.slice(workerSrc.indexOf("async function secretEqual("), workerSrc.indexOf("function num("));
vm.runInContext(helper, ctx);
const r1 = ctx.secureRandInt(900);
assert.ok(Number.isInteger(r1) && r1 >= 0 && r1 < 900, "secureRandInt out of range");
assert.equal(await ctx.secretEqual("abc", "abc"), true);
assert.equal(await ctx.secretEqual("abc", "abd"), false);
assert.equal(await ctx.secretEqual("", "x"), false);

/* UI accessibility improvements */
assert.ok(html.includes('class="skip-link" href="#app"'), "skip link missing");
assert.ok(html.includes("function a11yEnhance("), "a11yEnhance helper missing");
assert.ok(html.includes('a11yEnhance(app)'), "a11yEnhance not called after render");
assert.ok(/autocomplete.*off/.test(html) && html.includes('setAttribute("name", el.id)'), "runtime form metadata missing");
assert.ok(/setAttribute\("aria-label", label\)/.test(html), "runtime aria-label assignment missing");
assert.ok(html.includes('aria-label="Refresh prices"') && html.includes('aria-label="Clear results"'), "Meezab result buttons aria-label missing");
assert.ok(html.includes('class="del file-del" data-id="\' + esc(f.id) + \'" aria-label="Delete ticket file">✕'), "file delete aria-label missing");
assert.ok(/width="30" height="30"/.test(html), "airline logo dimensions missing");
assert.ok(/\.skip-link\{/.test(html), "skip-link styles missing");
assert.ok(!/#flyMenu \.fly-pop button:hover, #flyMenu \.fly-pop button:focus-visible\{background:var\(--gold-bg\); outline:none;\}/.test(html), "fly menu focus outline still none");

console.log("Improvements checks passed (observability, crypto IDs, timing-safe notify, structured logs, a11y labels/forms, skip link)");
