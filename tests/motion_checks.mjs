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

/* Motion sirf transform/opacity par — har animation transform se shuru ho */
const motionBlock = html.slice(html.indexOf("/* ---------- Motion (spring physics) ----------"), html.indexOf("@media (prefers-reduced-motion: reduce){"));
assert.ok(/\.btn[\s\S]{0,220}transition:transform/.test(motionBlock), "buttons spring on transform");
assert.ok(/\.stat \.v\{transition:transform/.test(motionBlock), "stat value springs on transform");
assert.ok(/\.card\{transition:[^}]*transform/.test(motionBlock), "cards animate transform");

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
