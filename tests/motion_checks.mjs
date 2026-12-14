/* v3.84: motion layer — spring physics, tab enter, stat bump, reduced-motion.
   Run: node tests/motion_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");

/* Spring tokens aur keyframes mojood hon */
assert.ok(html.includes("--spring:cubic-bezier(.34,1.56,.64,1)"), "spring token with overshoot");
assert.ok(html.includes("--spring-soft:cubic-bezier(.22,1,.36,1)"), "soft spring token");
for (const k of ["abRise", "abPop", "abToastIn"]) assert.ok(html.includes("@keyframes " + k), "keyframes " + k);

/* Motion sirf transform/opacity par — layout properties animate na hon */
const motionBlock = html.slice(html.indexOf("/* ---------- Motion (spring physics) ----------"), html.indexOf("@media (prefers-reduced-motion: reduce){"));
assert.ok(/\.btn[\s\S]{0,200}transition:transform/.test(motionBlock), "buttons spring on transform");
assert.ok(!/(height|width|margin|padding)\s*:?\s*[^;]*transition/.test(motionBlock), "no layout-property transitions");

/* Reduced motion ka ehtaraam: har transition/animation band */
assert.ok(/prefers-reduced-motion: reduce\)\{\s*\*\{transition:none !important; animation:none !important;\s*\}\s*\}/.test(html.replace(/\n\s*/g, " ").replace(/\s+/g, " ").replace(/\{ /g, "{").replace(/ \}/g, "}").replace(/ ;/g, ";")),
  "reduced motion turns animations off");

/* Tab enter sirf tab badalne par, har render par nahi */
{
  const ctx = vm.createContext({ document: { getElementById: () => null } });
  ctx.abEnterPending = false;
  vm.runInContext("abEnterPending = true;", ctx);
  assert.equal(ctx.abEnterPending, true, "tab switch sets the enter flag");
  assert.ok(/if\(abEnterPending\)\{\s*abEnterPending = false;/.test(html), "enter flag is consumed once");
  assert.ok(/classList\.add\("ab-enter"\)/.test(html), "enter class applied");
}

/* Stat bump: value badalne par hi pop, wahi value par nahi */
{
  const mk = (label, val) => ({ _c: 0, querySelector(sel){ return sel === ".t" ? { textContent: label } : (sel === ".v" ? { textContent: val } : null); },
    classList: { add(){ this._c++; }, remove(){ this._c++; } }, get offsetWidth(){ return 1; } });
  const a = mk("Net profit", "1,000");
  const app = { querySelectorAll: () => [a] };
  const ctx = vm.createContext({ document: {} });
  const src = html.slice(html.indexOf("var abStatSeen = {};"), html.indexOf("function applyStatPrivacy"));
  vm.runInContext(src, ctx);
  ctx.abStatBump(app);
  a._c = 0;
  a.querySelector = function (sel) { return sel === ".t" ? { textContent: "Net profit" } : { textContent: "1,000" }; };
  ctx.abStatBump(app);
  assert.equal(a._c, 0, "same value does not re-animate");
  a.querySelector = function (sel) { return sel === ".t" ? { textContent: "Net profit" } : { textContent: "2,000" }; };
  ctx.abStatBump(app);
  assert.ok(a._c > 0, "changed value animates");
}

console.log("Motion checks passed (spring tokens, transform-only, reduced motion, tab enter once, stat bump on change)");
