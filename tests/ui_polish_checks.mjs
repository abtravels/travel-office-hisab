/* v3.97: UI polish — native view transition on tab change, skeleton lines
   instead of "Load ho raha he…", and empty states that offer the next step.
   Run: node tests/ui_polish_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");

/* ---- icons, skeleton aur empty states, bina browser ---- */
const ctx = vm.createContext({ Math, Number, String });
vm.runInContext(
  html.slice(html.indexOf("var AB_ICONS = {"), html.indexOf("/* Tab badalne par ek hi motion")),
  ctx
);
/* abEmptyAction dobara na aa jaye (ek hi "New sale" button) */
assert.ok(!/function abEmptyAction/.test(html), "a second empty-state helper with a button is back");

assert.equal(
  ctx.abSkeleton(),
  '<div class="ab-skel" aria-hidden="true"><div class="ab-skel-row" style="width:100%; margin-top:0px;"></div>'
    + '<div class="ab-skel-row" style="width:86%; margin-top:8px;"></div>'
    + '<div class="ab-skel-row" style="width:72%; margin-top:8px;"></div></div>',
  "default skeleton is three shading lines");
assert.equal((ctx.abSkeleton(2).match(/ab-skel-row/g) || []).length, 2, "row count is honoured");
assert.ok(/aria-hidden="true"/.test(ctx.abSkeleton(1)), "skeleton is decoration, hidden from readers");

assert.ok(/<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path /.test(ctx.abIc("ticket")),
  "icons are line drawings, decorative for readers");
for (const name of ["ticket", "users", "folder", "card", "chart"]) {
  assert.ok(ctx.abIc(name).includes("<svg "), "missing icon " + name);
}
assert.ok(ctx.abIc("nope") === ctx.abIc("ticket"), "an unknown name falls back instead of rendering nothing");

const empty = ctx.abEmpty("ticket", "No tickets yet.");
assert.ok(empty.startsWith('<div class="ab-empty">'), "empty state wrapper");
assert.ok(empty.includes("No tickets yet."), "text is kept");
assert.ok(!/[🎫👥💳📁📈]/.test(empty), "no emoji in the empty state");

/* ---- wiring ---- */
assert.ok(html.includes("html += abSkeleton(3);"), "tracker list uses skeleton lines while it loads");
assert.ok(!html.includes('<div class="empty">Load ho raha he…</div>'), "the tracker's old loading line is gone");
assert.ok(html.includes('abEmpty("chart"'), "empty tracker explains itself");
assert.ok(html.includes('abEmpty("ticket"'), "empty sales register uses the new empty state");
for (const q of ['abEmpty("users"', 'abEmpty("folder"', 'abEmpty("card"']) {
  assert.ok(html.includes(q), "missing empty state " + q);
}
/* ek hi "New sale" — khaali jagah form ki taraf bhejti he, apna button nahi deti */
assert.ok(!/id="tkEmptyNew"/.test(html), "a second New sale button is back in the empty register");
assert.ok(/Sale form neeche khula he/.test(html), "the empty register does not point at the form");

/* ---- tab change: native view transition, fallback barqarar ---- */
assert.ok(/function abTabRender\(after\)/.test(html), "tab render helper missing");
assert.ok(/document\.startViewTransition\(done\)/.test(html), "native transition is not used");
assert.ok(/var done = function\(\)\{ render\(\); if\(typeof after === "function"\) after\(\); \}/.test(html),
  "render and the after-work must run in one step");
assert.ok(/if\(vt\.ready && vt\.ready\.catch\) vt\.ready\.catch\(function\(\)\{\}\);\s*if\(vt\.finished && vt\.finished\.catch\) vt\.finished\.catch\(function\(\)\{\}\);/.test(html),
  "a skipped transition's rejected promises are swallowed");
assert.ok(/if\(!reduce && typeof document\.startViewTransition === "function"\)/.test(html),
  "fallback is taken when the transition is unavailable");
assert.ok(/window\.matchMedia && window\.matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches/.test(html),
  "reduced motion skips the transition");
assert.ok(/abTabRender\(function\(\)\{\s*if\(back > 0\)\{/.test(html), "scroll restore must run after the render");
assert.ok(/classList\.add\("ab-enter"\)/.test(html), "the CSS enter animation is still the fallback");

/* ---- styles ---- */
const from = html.indexOf("/* ---------- UI polish (v3.97)");
const css = html.slice(from, html.indexOf("</style>", from));
assert.ok(/::view-transition-old\(root\), ::view-transition-new\(root\)\{[\s\S]{0,200}animation-duration:180ms/.test(css),
  "transition duration is set for both snapshots");
assert.ok(/header\{view-transition-name:abheader;\}/.test(css), "the header would jump during the crossfade");
assert.ok(/@keyframes abSkel/.test(css), "skeleton shimmer keyframes missing");
assert.ok(/\.ab-empty-ic svg\{[^}]*stroke:currentColor/.test(css), "line icons take the theme's colour");
assert.ok(/@media \(prefers-reduced-motion: reduce\)\{\s*::view-transition-old\(root\)/.test(css),
  "reduced motion also stops the crossfade (the * rule does not reach pseudo-elements)");

console.log("UI polish checks passed (line icons, skeleton lines, empty states with a next step, native view transition with fallback)");
