// Smoke test for the Blood wasm sales core. Run: node smoke.mjs <path-to-wasm>
import assert from "node:assert/strict";
import fs from "node:fs";

const path = process.argv[2] || "blood/ab_travels_blood.wasm";
const bytes = fs.readFileSync(path);
const { instance } = await WebAssembly.instantiate(bytes, {});
const core = instance.exports;

assert.equal(typeof core.ab_sales, "function", "ab_sales export missing");
assert.equal(typeof core.blood_alloc, "function", "blood_alloc export missing");
assert.ok(core.memory instanceof WebAssembly.Memory, "memory export missing");

function call(state, action, month) {
  const req = JSON.stringify({ state, action, month });
  const inBytes = new TextEncoder().encode(req);
  const outCap = 256 * 1024;
  const inPtr = core.blood_alloc(inBytes.length, 8);
  const outPtr = core.blood_alloc(outCap, 8);
  try {
    new Uint8Array(core.memory.buffer, inPtr, inBytes.length).set(inBytes);
    const n = core.ab_sales(inPtr, inBytes.length, outPtr, outCap) >>> 0;
    assert.notEqual(n, 0xffffffff, "response too large");
    const text = new TextDecoder().decode(new Uint8Array(core.memory.buffer, outPtr, n));
    return JSON.parse(text);
  } finally {
    core.blood_free(inPtr, inBytes.length);
    core.blood_free(outPtr, outCap);
  }
}

const blank = { op: "list", id: "", date: "", client: "", kind: "", detail: "", cost: 0, sale: 0 };

let r = call({ sales: [] }, { op: "add", id: "", date: "2026-12-01", client: "Ali", kind: "Ticket", detail: "KHI-DXB", cost: 40000, sale: 45000 }, "2026-12");
assert.equal(r.ok, true);
assert.equal(r.state.sales.length, 1);
assert.equal(r.state.sales[0].id, "s1");
assert.equal(r.totals.month, "2026-12");
assert.equal(r.totals.count, 1);
assert.equal(r.totals.sales, 45000);
assert.equal(r.totals.cost, 40000);
assert.equal(r.totals.profit, 5000);
assert.equal(r.months.length, 1);

r = call(r.state, { op: "edit", id: "s1", date: "2026-12-02", client: "Ali", kind: "Umrah", detail: "KHI-JED", cost: 41000, sale: 46000 }, "2026-12");
assert.equal(r.ok, true);
assert.equal(r.state.sales[0].kind, "Umrah");
assert.equal(r.totals.sales, 46000);
assert.equal(r.totals.profit, 5000);

r = call(r.state, { op: "add", id: "", date: "2026-11-15", client: "Sara", kind: "Ticket", detail: "KHI-LHE", cost: 20000, sale: 25000 }, "2026-12");
assert.equal(r.ok, true);
assert.equal(r.state.sales.length, 2);
assert.equal(r.totals.count, 1);
assert.equal(r.totals.sales, 46000);
assert.ok(r.months.some((m) => m.month === "2026-11"));

r = call(r.state, { ...blank }, "2026-11");
assert.equal(r.view.length, 1);
assert.equal(r.view[0].client, "Sara");
assert.equal(r.totals.sales, 25000);

r = call(r.state, { ...blank }, "all");
assert.equal(r.view.length, 2);
assert.equal(r.totals.sales, 71000);

r = call(r.state, { ...blank, op: "delete", id: "s1" }, "all");
assert.equal(r.ok, true);
assert.equal(r.state.sales.length, 1);
assert.equal(r.state.sales[0].client, "Sara");

r = call(r.state, { ...blank, op: "add", id: "", date: "bad-date", client: "X", kind: "Ticket", detail: "", cost: 1, sale: 2 }, "2026-12");
assert.equal(r.ok, false);
assert.ok(r.error.length > 0);

const bad = call({ sales: [] }, { ...blank }, "2026-12");
assert.equal(bad.ok, true);
console.log("Blood wasm smoke test passed (add, edit, delete, month filter, invalid date)");
