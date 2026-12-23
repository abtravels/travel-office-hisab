/* v4.14: optional flight numbers on invoice + no NIC "—" when empty.
   Run: node tests/invoice_flight_nic_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const view = fs.readFileSync(new URL("../app/invoice-view.js", import.meta.url), "utf8");
const events = fs.readFileSync(new URL("../app/events.js", import.meta.url), "utf8");
const tmpl = fs.readFileSync(new URL("../app/invoice-template.js", import.meta.url), "utf8");

/* ---- form fields (departure, return, connecting second legs) ---- */
for (const id of ["invFlightNo", "invRetFlightNo", "invCxFlightNo", "invRetCxFlightNo"]) {
  assert.ok(view.includes('id="' + id + '"'), id + " field missing in invoice form");
  assert.ok(html.includes('id="' + id + '"'), id + " missing from deployed bundle");
}
assert.ok(view.includes('id="invFlightNo"') && view.includes("Leave empty to hide on invoice."), "flight number hint missing");

/* ---- collect + prefill wiring ---- */
assert.ok(events.includes('flightNo: ((document.getElementById("invFlightNo")||{}).value||"").trim().toUpperCase()'), "outbound flight number not collected");
assert.ok(events.includes('retFlightNo: ((document.getElementById("invRetFlightNo")||{}).value||"").trim().toUpperCase()'), "return flight number not collected");
assert.ok(events.includes("flightNo:d.flightNo || \"\""), "outbound flight number not stored on leg");
assert.ok(events.includes("flightNo: d.retFlightNo || \"\""), "return flight number not stored on leg");
assert.ok(view.includes('flightNo: String(((document.getElementById(prefix+"FlightNo")||{}).value||"")).trim().toUpperCase()'), "connecting flight number not collected");
assert.ok(tmpl.includes('invFlightNo: (d.out && d.out.flightNo) || d.flightNo || ""'), "outbound flight number not restored on edit");
assert.ok(tmpl.includes('invRetFlightNo: (d.ret && d.ret.flightNo) || d.retFlightNo || ""'), "return flight number not restored on edit");
assert.ok(tmpl.includes('invCxFlightNo: (d.out && d.out.cx && d.out.cx.flightNo) || ""'), "connecting flight number not restored on edit");

/* ---- template renders flight number only when present ---- */
const blockStart = tmpl.indexOf("function invFlightBlock(");
const blockEnd = tmpl.indexOf("/* Connecting flight", blockStart);
const fb = tmpl.slice(blockStart, blockEnd);
assert.ok(/leg\.flightNo\s*\?/.test(fb), "flight number is not conditional in template");
assert.ok(fb.includes("esc(String(leg.flightNo).toUpperCase())"), "flight number is not printed in the header");
assert.ok(!/leg\.flightNo[^?]*\|\|\s*"—"/.test(fb), "empty flight number must not print a dash");
const legBlocks = tmpl.slice(tmpl.indexOf("function invLegBlocks("), tmpl.indexOf("function invHtml("));
assert.ok(legBlocks.includes("flightNo:leg.flightNo"), "main leg flight number not passed for direct flights");
assert.ok(legBlocks.includes("flightNo:cx.flightNo || \"\""), "connecting second-leg flight number not passed");
assert.ok(html.includes("esc(String(leg.flightNo).toUpperCase())"), "deployed bundle lacks flight number rendering");

/* ---- Direct flight label only on direct legs ---- */
assert.ok(tmpl.includes("(direct ? '<div"), "direct-flight label is not conditional");
assert.ok(tmpl.includes(">Direct flight</div>"), "Direct flight label missing");
assert.ok(legBlocks.includes("seats, bagKg, true)"), "direct leg is not marked direct");
assert.ok(!legBlocks.includes("seats, bagKg)"), "a connecting leg might still be marked direct");

/* ---- NIC: empty assessment hidden (single + multi, ticket + umrah) ---- */
assert.ok(tmpl.includes("function invCleanId(v){"), "invCleanId helper missing");
assert.ok(!tmpl.includes('invRowAlways("NIC / Passport", d.nic)'), "single passenger NIC still always prints with a dash");
assert.equal((tmpl.match(/invCleanId\(d\.nic\) \? invRowAlways\("NIC \/ Passport", invCleanId\(d\.nic\)\) : ""/g) || []).length, 2,
  "single-passenger NIC must be hidden when empty (ticket + umrah)");
assert.ok(!/idn\s*=\s*nics\[i\]\|\|"—"/.test(tmpl), "multi-passenger NIC still falls back to a dash (umrah)");
assert.ok(!/idn2\s*=\s*nics2\[j\]\|\|"—"/.test(tmpl), "multi-passenger NIC still falls back to a dash (ticket)");
assert.ok(/idn\s*\?\s*'<div[^']*'\+up\(idn\)\+'<\/div>'\s*:\s*''/.test(tmpl), "empty multi-passenger NIC line is not hidden");
assert.ok(/idn2\s*\?\s*'<div[^']*'\+up\(idn2\)\+'<\/div>'\s*:\s*''/.test(tmpl), "empty multi-passenger NIC line is not hidden (ticket)");

const ctx = vm.createContext({ String, Array, Object, Number, Date, JSON });
vm.runInContext(tmpl.slice(tmpl.indexOf("function invCleanId("), tmpl.indexOf("function invBagKg(")), ctx);
assert.equal(ctx.invCleanId(""), "");
assert.equal(ctx.invCleanId("—"), "");
assert.equal(ctx.invCleanId("-"), "");
assert.equal(ctx.invCleanId("42101-1234567-1"), "42101-1234567-1");

console.log("Invoice flight number + NIC checks passed (optional flight no, no dash for empty NIC)");
