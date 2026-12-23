/* v4.18: suppliers list + small "view-only" tag for suppliers not on booking ID.
   Run: node tests/meezab_supplier_viewonly_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const cards = fs.readFileSync(new URL("../app/fare-cards.js", import.meta.url), "utf8");
const results = fs.readFileSync(new URL("../app/fare-results.js", import.meta.url), "utf8");

assert.ok(cards.includes("MEZ_VIEW_ONLY_PLATFORMS"), "view-only supplier list missing");
assert.ok(/"Airblue direct"\s*:\s*true/.test(cards), "confirmed view-only supplier (Airblue direct) not marked");
assert.ok(cards.includes("function mezIsViewOnlyPlatform("), "view-only helper missing");
assert.ok(cards.includes("function mezSupplierStats("), "supplier stats helper missing");
assert.ok(cards.includes('>view-only</span>'), "small view-only tag missing on fare card platform chip");
assert.ok(results.includes("Suppliers — sab se sasta fare"), "suppliers list heading missing");
assert.ok(results.includes("mezSupplierStats(mezBase())"), "suppliers list is not built from visible fares");
assert.ok(results.includes('class="mez-sup-chip'), "supplier chip missing");
assert.ok(results.includes("view-only</span> = booking ID par nahi"), "suppliers list legend missing");
assert.ok(html.includes("MEZ_VIEW_ONLY_PLATFORMS"), "deployed bundle lacks view-only supplier config");
assert.ok(html.includes("Suppliers — sab se sasta fare"), "deployed bundle lacks suppliers list");

/* supplier list excludes blank platform and keeps cheapest + count */
const fn = cards.slice(cards.indexOf("function mezSupplierStats("), cards.indexOf("function mezLogoHtml("));
const ctx = new Function("f", "list", fn + "; return mezSupplierStats(list);");
const out = ctx(null, [
  { platform: "Travelport", amount: 300 },
  { platform: "Airblue direct", amount: 200 },
  { platform: "Travelport", amount: 250 },
  { platform: "", amount: 100 }
]);
assert.deepEqual(JSON.parse(JSON.stringify(out)), [
  { name: "Airblue direct", cheapest: 200, count: 1 },
  { name: "Travelport", cheapest: 250, count: 2 }
]);

console.log("Supplier view-only checks passed (suppliers list, Airblue direct view-only tag, cheapest/count stats)");
