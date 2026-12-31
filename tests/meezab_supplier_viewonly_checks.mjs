/* v4.19: view-only tag sirf view-only fare ke platform chip par — koi alag suppliers strip nahi.
   Run: node tests/meezab_supplier_viewonly_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const cards = fs.readFileSync(new URL("../app/fare-cards.js", import.meta.url), "utf8");
const results = fs.readFileSync(new URL("../app/fare-results.js", import.meta.url), "utf8");

assert.ok(cards.includes("MEZ_VIEW_ONLY_PLATFORMS"), "view-only supplier list missing");
assert.ok(/"Travelport"\s*:\s*true/.test(cards), "confirmed view-only supplier (Travelport) not marked");
assert.ok(!/"NZFlight"\s*:\s*true/.test(cards), "NZFlight is present on booking ID (raw supplier 153) — must not be marked view-only");
assert.ok(!/"Airblue direct"\s*:\s*true/.test(cards), "Airblue direct must not be marked view-only");
assert.ok(cards.includes("function mezIsViewOnlyPlatform("), "view-only helper missing");
assert.ok(cards.includes("mezIsViewOnlyPlatform(f.platform) ? ' <span class=\"mez-vo\" title=\"This supplier is not available with Booking ID — view-only ID only\">view-only</span>' : ''"),
  "small view-only tag missing next to the top airline/flight name");
assert.ok(!cards.includes('class="mez-chip plat" title="Kis platform/supplier se fare aaya">\' + esc(f.platform)\n    + (mezIsViewOnlyPlatform'),
  "view-only tag should not sit down in the platform chip");
assert.ok(!results.includes("Suppliers — sab se sasta fare"), "separate suppliers strip must be removed");
assert.ok(!results.includes("mezSupplierStats("), "supplier stats strip wiring still present");
assert.ok(!html.includes("Suppliers — sab se sasta fare"), "deployed bundle still has suppliers strip");
assert.ok(!html.includes("mezSupplierStats("), "deployed bundle still has supplier stats");
assert.ok(html.includes("MEZ_VIEW_ONLY_PLATFORMS"), "deployed bundle lacks view-only config");
assert.ok(html.includes("mezIsViewOnlyPlatform(f.platform)"), "deployed bundle lacks fare-level view-only tag");

console.log("Supplier view-only checks passed (only fare platform chip tagged, no separate suppliers strip)");
