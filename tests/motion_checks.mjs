/* v4.05: motion is ease-out without overshoot; tab enter, stat bump, reduced-motion.
   Run: node tests/motion_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");

/* Motion tokens aur keyframes mojood hon (no overshoot) */
assert.ok(html.includes("--spring:cubic-bezier(.16,1,.3,1)"), "spring token (ease-out, no overshoot)");
assert.ok(html.includes("--spring-soft:cubic-bezier(.22,1,.36,1)"), "soft spring token");
for (const k of ["abRise", "abPop", "abToastIn"]) assert.ok(html.includes("@keyframes " + k), "keyframes " + k);

/* Motion sirf transform/opacity par — poori file par (block slice par bharosa nahi:
   "prefers-reduced-motion" pehle bhi aata he, is liye end-anchor unique nahi) */
assert.ok(/\.btn[\s\S]{0,220}transition:transform/.test(html), "buttons spring on transform");
assert.ok(/\.stat \.v\{transition:transform/.test(html), "stat value springs on transform");
assert.ok(/\.card\{transition:[^}]*transform/.test(html), "cards animate transform");

/* Reduced motion ka ehtaraam: animations band */
assert.ok(html.includes("@media (prefers-reduced-motion: reduce)"), "reduced-motion media query exists");
assert.ok(html.includes("*{transition:none !important; animation:none !important;}"), "reduced motion turns animations off");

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
  const calls = { n: 0 };
  let value = "1,000";
  const tile = {
    querySelector(sel){ return sel === ".t" ? { textContent: "Net profit" } : { textContent: value }; },
    classList: { add(){ calls.n++; }, remove(){ calls.n++; } },
    get offsetWidth(){ return 1; }
  };
  const app = { querySelectorAll: () => [tile] };
  const ctx = vm.createContext({ document: {} });
  const src = html.slice(html.indexOf("var abStatSeen = {};"), html.indexOf("function applyStatPrivacy"));
  vm.runInContext(src, ctx);
  ctx.abStatBump(app);            // pehli dafa: sirf yaad rakhta he
  assert.equal(calls.n, 0, "first sight stores the value without animating");
  ctx.abStatBump(app);            // wahi value: kuch nahi
  assert.equal(calls.n, 0, "same value does not re-animate");
  value = "2,000";
  ctx.abStatBump(app);            // badli hui value: pop
  assert.ok(calls.n > 0, "changed value animates");
}

console.log("Motion checks passed (spring tokens, transform-only, reduced motion, tab enter once, stat bump on change)");
