/* v4.26: Animate-UI-style motion polish — transform/opacity only, reduced-motion safe.
   Run: node tests/motion_polish_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");
assert.ok(html.includes(".btn:not(:disabled):hover{transform:translateY(-1px)"), "button hover lift missing");
assert.ok(html.includes(".mez-card:hover{box-shadow:0 8px 22px var(--ring);}"), "Price Lookup card hover polish missing");
assert.ok(html.includes(".mez-pax-toggle:active") && html.includes("transform:scale(.96)"), "chip/toggle press feedback missing");
assert.ok(html.includes('input[type="checkbox"]:active, input[type="radio"]:active{transform:scale(.88);}'), "checkbox/radio press feedback missing");
assert.ok(html.includes("@keyframes officeBackdrop{from{opacity:0}to{opacity:1}}"), "officeSheet backdrop animation missing");
assert.ok(html.includes("#officeSheet[open]::backdrop{animation:officeBackdrop"), "backdrop animation not applied");
assert.ok(html.includes("@media (prefers-reduced-motion: reduce)") && html.includes(".mez-card:hover, .card:hover, input[type=\"checkbox\"]:active, input[type=\"radio\"]:active{transform:none; box-shadow:none;}"), "reduced-motion override missing");
assert.ok(!/transition\s*:\s*all/.test(html), "transition: all reintroduced");
assert.ok(html.includes('var APP_VER = "4.26"'), "version bump missing");

console.log("Motion polish checks passed (button/card/chip/checkbox interactions, sheet backdrop, reduced-motion)");
