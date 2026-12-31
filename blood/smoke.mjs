// Smoke test for the Blood wasm core. Run: node smoke.mjs <path-to-wasm>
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
  const outCap = 512 * 1024;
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

const state0 = { sales: [], expenses: [], fixes: [], draws: [], clients: [], payments: [], quotes: [], invoices: [], files: [] };
const blank = {
  op: "list",
  id: "",
  date: "",
  client: "",
  kind: "",
  detail: "",
  cost: 0,
  sale: 0,
  desc: "",
  amount: 0,
  partner: "",
  note: "",
  label: "",
  active: false,
  ref: "",
  phone: "",
  nic: "",
  passport: "",
  method: "Cash",
  origin: "",
  destination: "",
  trip: "",
  ret: "",
  airline: "",
  airline_code: "",
  flights: "",
  price: 0,
  saved_at: "",
  fare_json: "",
  mode: "",
  summary: "",
  total: 0,
  balance: 0,
  data_json: "",
};

let r = call(state0, { ...blank, op: "add", date: "2026-12-01", client: "Ali", kind: "Ticket", detail: "KHI-DXB", cost: 40000, sale: 45000 }, "2026-12");
assert.equal(r.ok, true);
assert.equal(r.state.sales.length, 1);
assert.equal(r.state.sales[0].id, "s1");
assert.equal(r.state.clients.length, 1);
assert.equal(r.state.clients[0].name, "Ali");
assert.equal(r.totals.month, "2026-12");
assert.equal(r.totals.count, 1);
assert.equal(r.totals.sales, 45000);
assert.equal(r.totals.cost, 40000);
assert.equal(r.totals.profit, 5000);
assert.equal(r.totals.expenses, 0);
assert.equal(r.totals.net, 5000);
assert.equal(r.totals.withdrawn, 0);
assert.equal(r.months.length, 1);
assert.equal(r.pending.length, 1);
assert.equal(r.pending[0].client, "Ali");
assert.equal(r.pending[0].total, 45000);
assert.equal(r.pending[0].received, 0);
assert.equal(r.pending[0].due, 45000);

r = call(r.state, { ...blank, op: "edit", id: "s1", date: "2026-12-02", client: "Ali", kind: "Umrah", detail: "KHI-JED", cost: 41000, sale: 46000 }, "2026-12");
assert.equal(r.ok, true);
assert.equal(r.state.sales[0].kind, "Umrah");
assert.equal(r.totals.sales, 46000);
assert.equal(r.totals.profit, 5000);
assert.equal(r.pending[0].due, 46000);

r = call(r.state, { ...blank, op: "add", date: "2026-11-15", client: "Sara", kind: "Ticket", detail: "KHI-LHE", cost: 20000, sale: 25000 }, "2026-12");
assert.equal(r.ok, true);
assert.equal(r.state.sales.length, 2);
assert.equal(r.state.clients.length, 2);
assert.equal(r.totals.count, 1);
assert.equal(r.totals.sales, 46000);
assert.ok(r.months.some((m) => m.month === "2026-11"));

r = call(r.state, { ...blank }, "2026-11");
assert.equal(r.view.length, 1);
assert.equal(r.view[0].client, "Sara");
assert.equal(r.totals.sales, 25000);
assert.equal(r.pending.length, 2);

r = call(r.state, { ...blank }, "all");
assert.equal(r.view.length, 2);
assert.equal(r.totals.sales, 71000);

r = call(r.state, { ...blank, op: "delete", id: "s1" }, "all");
assert.equal(r.ok, true);
assert.equal(r.state.sales.length, 1);
assert.equal(r.state.sales[0].client, "Sara");
assert.equal(r.pending.length, 1);
assert.equal(r.pending[0].client, "Sara");

r = call(r.state, { ...blank, op: "add_expense", date: "2026-11-20", desc: "Chai", amount: 500 }, "2026-11");
assert.equal(r.ok, true);
assert.equal(r.state.expenses.length, 1);
assert.equal(r.state.expenses[0].id, "e1");
assert.equal(r.totals.expenses, 500);
assert.equal(r.totals.profit, 5000);
assert.equal(r.totals.net, 4500);
assert.equal(r.expenses.length, 1);

r = call(r.state, { ...blank, op: "delete_expense", id: "e1" }, "2026-11");
assert.equal(r.ok, true);
assert.equal(r.state.expenses.length, 0);
assert.equal(r.totals.expenses, 0);
assert.equal(r.totals.net, 5000);

r = call(r.state, { ...blank, op: "add_fixed", label: "Office rent", amount: 50000, active: true }, "2026-11");
assert.equal(r.ok, true);
assert.equal(r.state.fixes.length, 1);
assert.equal(r.state.fixes[0].id, "f1");
assert.equal(r.state.fixes[0].active, true);

r = call(r.state, { ...blank, op: "edit_fixed", id: "f1", label: "Office rent", amount: 60000, active: true }, "2026-11");
assert.equal(r.ok, true);
assert.equal(r.state.fixes[0].amount, 60000);

r = call(r.state, { ...blank, op: "apply_fixed", date: "2026-11-01" }, "2026-11");
assert.equal(r.ok, true);
assert.equal(r.state.expenses.length, 1);
assert.equal(r.state.expenses[0].fix, "f1");
assert.equal(r.state.expenses[0].amount, 60000);
assert.equal(r.totals.expenses, 60000);
assert.equal(r.totals.net, -55000);

r = call(r.state, { ...blank, op: "apply_fixed", date: "2026-11-01" }, "2026-11");
assert.equal(r.ok, true);
assert.equal(r.state.expenses.length, 1);
assert.equal(r.totals.expenses, 60000);

r = call(r.state, { ...blank, op: "add_draw", date: "2026-11-05", partner: "Umair", amount: 2000, note: "Mobile" }, "2026-11");
assert.equal(r.ok, true);
assert.equal(r.state.draws.length, 1);
assert.equal(r.state.draws[0].id, "d1");
assert.equal(r.totals.umair, 2000);
assert.equal(r.totals.sarmad, 0);
assert.equal(r.totals.withdrawn, 2000);
assert.equal(r.totals.net, -55000);

r = call(r.state, { ...blank, op: "add_draw", date: "2026-11-06", partner: "Sarmad", amount: 1500 }, "2026-11");
assert.equal(r.ok, true);
assert.equal(r.state.draws.length, 2);
assert.equal(r.totals.umair, 2000);
assert.equal(r.totals.sarmad, 1500);
assert.equal(r.totals.withdrawn, 3500);

r = call(r.state, { ...blank, op: "delete_draw", id: "d1" }, "2026-11");
assert.equal(r.ok, true);
assert.equal(r.state.draws.length, 1);
assert.equal(r.state.draws[0].partner, "Sarmad");
assert.equal(r.totals.umair, 0);
assert.equal(r.totals.sarmad, 1500);
assert.equal(r.totals.withdrawn, 1500);

r = call(r.state, { ...blank, op: "delete_fixed", id: "f1" }, "2026-11");
assert.equal(r.ok, true);
assert.equal(r.state.fixes.length, 0);

// Clients, advance, partial payments and receipts
r = call(state0, { ...blank, op: "add_client", client: "Ali Khan", phone: "0300-1234567", nic: "42101-1234567-1", passport: "AB1234567" }, "2026-12");
assert.equal(r.ok, true);
assert.equal(r.state.clients.length, 1);
assert.equal(r.state.clients[0].id, "c1");
assert.equal(r.state.clients[0].phone, "0300-1234567");
assert.equal(r.state.clients[0].nic, "42101-1234567-1");
assert.equal(r.state.clients[0].passport, "AB1234567");

let dup = call(r.state, { ...blank, op: "add_client", client: "Ali Khan" }, "2026-12");
assert.equal(dup.ok, false);

r = call(r.state, { ...blank, op: "add", date: "2026-12-01", client: "Ali Khan", kind: "Ticket", detail: "KHI-DXB", cost: 40000, sale: 45000, amount: 10000 }, "2026-12");
assert.equal(r.ok, true);
assert.equal(r.state.clients.length, 1);
assert.equal(r.state.sales.length, 1);
assert.equal(r.state.payments.length, 1);
assert.equal(r.state.payments[0].id, "p1");
assert.equal(r.state.payments[0].ref, "s1");
assert.equal(r.state.payments[0].amount, 10000);
assert.equal(r.state.payments[0].note, "Advance");
assert.equal(r.state.payments[0].method, "Cash");
assert.equal(r.pending.length, 1);
assert.equal(r.pending[0].client, "Ali Khan");
assert.equal(r.pending[0].total, 45000);
assert.equal(r.pending[0].received, 10000);
assert.equal(r.pending[0].due, 35000);

r = call(r.state, { ...blank, op: "add_payment", ref: "s1", date: "2026-12-10", amount: 20000, note: "Cash" }, "2026-12");
assert.equal(r.ok, true);
assert.equal(r.state.payments.length, 2);
assert.equal(r.state.payments[1].id, "p2");
assert.equal(r.state.payments[1].client, "Ali Khan");
assert.equal(r.pending[0].received, 30000);
assert.equal(r.pending[0].due, 15000);

let over = call(r.state, { ...blank, op: "add_payment", ref: "s1", date: "2026-12-10", amount: 20000 }, "2026-12");
assert.equal(over.ok, false);
assert.equal(over.state.payments.length, 2);

r = call(r.state, { ...blank, op: "add_payment", ref: "s1", date: "2026-12-11", amount: 15000, note: "Bank", method: "Online" }, "2026-12");
assert.equal(r.ok, true);
assert.equal(r.state.payments.length, 3);
assert.equal(r.state.payments[2].method, "Online");
assert.equal(r.pending[0].due, 0);

let again = call(r.state, { ...blank, op: "add_payment", ref: "s1", date: "2026-12-12", amount: 1 }, "2026-12");
assert.equal(again.ok, false);

r = call(r.state, { ...blank, op: "delete_payment", id: "p2" }, "2026-12");
assert.equal(r.ok, true);
assert.equal(r.state.payments.length, 2);
assert.equal(r.pending[0].received, 25000);
assert.equal(r.pending[0].due, 20000);

r = call(r.state, { ...blank, op: "edit_client", id: "c1", client: "Sara Khan", phone: "0311-7654321", nic: "42101-9999999-9", passport: "CD7654321" }, "2026-12");
assert.equal(r.ok, true);
assert.equal(r.state.clients[0].name, "Sara Khan");
assert.equal(r.state.sales[0].client, "Sara Khan");
assert.equal(r.state.payments[0].client, "Sara Khan");
assert.equal(r.pending[0].client, "Sara Khan");
assert.equal(r.pending[0].due, 20000);

r = call(r.state, { ...blank, op: "delete_client", id: "c1" }, "2026-12");
assert.equal(r.ok, true);
assert.equal(r.state.clients.length, 0);
assert.equal(r.state.sales.length, 1);
assert.equal(r.pending[0].client, "Sara Khan");
assert.equal(r.pending[0].due, 20000);

r = call(r.state, { ...blank, op: "delete", id: "s1" }, "2026-12");
assert.equal(r.ok, true);
assert.equal(r.state.sales.length, 0);
assert.equal(r.state.payments.length, 0);
assert.equal(r.pending.length, 0);

let clamp = call(state0, { ...blank, op: "add", date: "2026-12-01", client: "Bilal", kind: "Ticket", detail: "KHI-DXB", cost: 5000, sale: 10000, amount: 15000 }, "2026-12");
assert.equal(clamp.ok, true);
assert.equal(clamp.state.payments.length, 1);
assert.equal(clamp.state.payments[0].amount, 10000);
assert.equal(clamp.pending[0].due, 0);

let bad = call(state0, { ...blank, op: "add", date: "bad-date", client: "X", kind: "Ticket", detail: "", cost: 1, sale: 2 }, "2026-12");
assert.equal(bad.ok, false);
assert.ok(bad.error.length > 0);

bad = call(state0, { ...blank, op: "add_payment", ref: "nope", date: "2026-12-01", amount: 100 }, "2026-12");
assert.equal(bad.ok, false);

bad = call(clamp.state, { ...blank, op: "add_payment", ref: "s1", date: "2026-12-01", amount: 100 }, "2026-12");
assert.equal(bad.ok, false);

bad = call(state0, { ...blank, op: "add", date: "2026-12-01", client: "X", kind: "Ticket", detail: "", cost: 1, sale: 2, method: "Card" }, "2026-12");
assert.equal(bad.ok, false);

r = call(state0, { ...blank, op: "add_quote", origin: "KHI", destination: "DXB", trip: "oneway", date: "2026-12-20", airline: "PIA", airline_code: "PK", flights: "PK 308", price: 45000, note: "Eid trip", saved_at: "2026-12-30T10:00:00.000Z", fare_json: "{}" }, "2026-12");
assert.equal(r.ok, true);
assert.equal(r.state.quotes.length, 1);
assert.equal(r.state.quotes[0].id, "q1");
assert.equal(r.state.quotes[0].origin, "KHI");
assert.equal(r.state.quotes[0].destination, "DXB");
assert.equal(r.state.quotes[0].airline, "PIA");
assert.equal(r.state.quotes[0].price, 45000);
assert.equal(r.state.quotes[0].note, "Eid trip");

let rq = call(r.state, { ...blank, op: "add_quote", date: "2027-01-05", origin: "KHI", destination: "JED", trip: "round", ret: "2027-01-15", airline: "Saudia", airline_code: "SV", flights: "SV 701", price: 120000, saved_at: "2026-12-31T09:00:00.000Z", fare_json: "{}" }, "2026-12");
assert.equal(rq.ok, true);
assert.equal(rq.state.quotes.length, 2);
assert.equal(rq.state.quotes[1].id, "q2");

let qbad = call(rq.state, { ...blank, op: "add_quote", date: "2026-12-20", origin: "KHI", destination: "DXB", trip: "oneway", airline: "PIA", price: 0, saved_at: "2026-12-30T10:00:00.000Z", fare_json: "{}" }, "2026-12");
assert.equal(qbad.ok, false);

let qdel = call(rq.state, { ...blank, op: "delete_quote", id: "q1" }, "2026-12");
assert.equal(qdel.ok, true);
assert.equal(qdel.state.quotes.length, 1);
assert.equal(qdel.state.quotes[0].id, "q2");

qdel = call(qdel.state, { ...blank, op: "delete_quote", id: "nope" }, "2026-12");
assert.equal(qdel.ok, false);
assert.equal(qdel.state.quotes.length, 1);

r = call(state0, { ...blank, op: "add_invoice", mode: "ticket", date: "2026-12-01", client: "Ali Khan", summary: "PNR ABC123", total: 46000, balance: 36000, saved_at: "2026-12-30T10:00:00.000Z", data_json: "{}" }, "2026-12");
assert.equal(r.ok, true);
assert.equal(r.state.invoices.length, 1);
assert.equal(r.state.invoices[0].id, "i1");
assert.equal(r.state.invoices[0].mode, "ticket");
assert.equal(r.state.invoices[0].name, "Ali Khan");
assert.equal(r.state.invoices[0].summary, "PNR ABC123");
assert.equal(r.state.invoices[0].total, 46000);
assert.equal(r.state.invoices[0].balance, 36000);

let ri = call(r.state, { ...blank, op: "add_invoice", mode: "umrah", date: "2026-12-02", client: "Sara", summary: "Hilton · 14 nights", total: 575000, balance: 475000, saved_at: "2026-12-31T09:00:00.000Z", data_json: "{}" }, "2026-12");
assert.equal(ri.ok, true);
assert.equal(ri.state.invoices.length, 2);
assert.equal(ri.state.invoices[1].id, "i2");
assert.equal(ri.state.invoices[1].mode, "umrah");

let ibad = call(ri.state, { ...blank, op: "add_invoice", mode: "ticket", date: "2026-12-02", client: "X", total: 100, balance: 150, saved_at: "2026-12-31T09:00:00.000Z", data_json: "{}" }, "2026-12");
assert.equal(ibad.ok, false);
assert.equal(ibad.state.invoices.length, 2);

let idel = call(ri.state, { ...blank, op: "delete_invoice", id: "i1" }, "2026-12");
assert.equal(idel.ok, true);
assert.equal(idel.state.invoices.length, 1);
assert.equal(idel.state.invoices[0].id, "i2");

idel = call(idel.state, { ...blank, op: "delete_invoice", id: "nope" }, "2026-12");
assert.equal(idel.ok, false);
assert.equal(idel.state.invoices.length, 1);

// Ticket files: links, notes, 4000 char limit, delete and state preservation
r = call(state0, { ...blank, op: "add_file", kind: "link", label: "Dubai ticket", detail: "https://drive.google.com/x", saved_at: "2026-12-31T10:00:00.000Z" }, "2026-12");
assert.equal(r.ok, true);
assert.equal(r.state.files.length, 1);
assert.equal(r.state.files[0].id, "tf1");
assert.equal(r.state.files[0].kind, "link");
assert.equal(r.state.files[0].title, "Dubai ticket");
assert.equal(r.state.files[0].url, "https://drive.google.com/x");
assert.equal(r.state.files[0].text, "");
assert.equal(r.state.files[0].saved_at, "2026-12-31T10:00:00.000Z");

let nf = call(r.state, { ...blank, op: "add_file", kind: "note", label: "Hotel voucher", note: "Line one\nLine two", saved_at: "2026-12-31T11:00:00.000Z" }, "2026-12");
assert.equal(nf.ok, true);
assert.equal(nf.state.files.length, 2);
assert.equal(nf.state.files[1].id, "tf2");
assert.equal(nf.state.files[1].kind, "note");
assert.equal(nf.state.files[1].title, "Hotel voucher");
assert.equal(nf.state.files[1].url, "");
assert.equal(nf.state.files[1].text, "Line one\nLine two");
assert.equal(nf.state.files[1].saved_at, "2026-12-31T11:00:00.000Z");

let fb = call(nf.state, { ...blank, op: "add_file", kind: "link", label: "Bad link", detail: "", saved_at: "2026-12-31T10:00:00.000Z" }, "2026-12");
assert.equal(fb.ok, false);
assert.equal(fb.state.files.length, 2);
fb = call(nf.state, { ...blank, op: "add_file", kind: "note", label: "Too long", note: "x".repeat(4001), saved_at: "2026-12-31T10:00:00.000Z" }, "2026-12");
assert.equal(fb.ok, false);
assert.equal(fb.state.files.length, 2);
fb = call(nf.state, { ...blank, op: "add_file", kind: "note", label: "", note: "Some text", saved_at: "2026-12-31T10:00:00.000Z" }, "2026-12");
assert.equal(fb.ok, false);
fb = call(nf.state, { ...blank, op: "add_file", kind: "file", label: "X", detail: "x", saved_at: "2026-12-31T10:00:00.000Z" }, "2026-12");
assert.equal(fb.ok, false);

let exact = call(nf.state, { ...blank, op: "add_file", kind: "note", label: "Exact", note: "y".repeat(4000), saved_at: "2026-12-31T12:00:00.000Z" }, "2026-12");
assert.equal(exact.ok, true);
assert.equal(exact.state.files.length, 3);
assert.equal(exact.state.files[2].text.length, 4000);

let afterSale = call(exact.state, { ...blank, op: "add", date: "2026-12-01", client: "Ali", kind: "Ticket", detail: "KHI-DXB", cost: 40000, sale: 45000 }, "2026-12");
assert.equal(afterSale.ok, true);
assert.equal(afterSale.state.files.length, 3);

let fdel = call(exact.state, { ...blank, op: "delete_file", id: "tf1" }, "2026-12");
assert.equal(fdel.ok, true);
assert.equal(fdel.state.files.length, 2);
assert.equal(fdel.state.files[0].id, "tf2");
fdel = call(fdel.state, { ...blank, op: "delete_file", id: "nope" }, "2026-12");
assert.equal(fdel.ok, false);
assert.equal(fdel.state.files.length, 2);

// Uploaded ticket file metadata: client/PNR, repo path, file name, 20 MB limit
let uf = call(exact.state, { ...blank, op: "add_file", kind: "file", label: "Passport scan", client: "Ali Khan", ref: "AB123", detail: "tickets/20261231-abc-passport.pdf", note: "passport.pdf", amount: 1048576, saved_at: "2026-12-31T13:00:00.000Z" }, "2026-12");
assert.equal(uf.ok, true);
assert.equal(uf.state.files.length, 4);
const storedFile = uf.state.files[3];
assert.equal(storedFile.id, "tf4");
assert.equal(storedFile.kind, "file");
assert.equal(storedFile.title, "Passport scan");
assert.equal(storedFile.client, "Ali Khan");
assert.equal(storedFile.pnr, "AB123");
assert.equal(storedFile.file, "tickets/20261231-abc-passport.pdf");
assert.equal(storedFile.file_name, "passport.pdf");
assert.equal(storedFile.size, 1048576);
assert.equal(storedFile.url, "");
assert.equal(storedFile.text, "");
assert.equal(storedFile.saved_at, "2026-12-31T13:00:00.000Z");

let overLimit = call(uf.state, { ...blank, op: "add_file", kind: "file", label: "Big", detail: "tickets/big.pdf", note: "big.pdf", amount: 20971521, saved_at: "2026-12-31T13:10:00.000Z" }, "2026-12");
assert.equal(overLimit.ok, false);
assert.equal(overLimit.state.files.length, 4);
let exactLimit = call(uf.state, { ...blank, op: "add_file", kind: "file", label: "Exact max", detail: "tickets/max.pdf", note: "max.pdf", amount: 20971520, saved_at: "2026-12-31T13:11:00.000Z" }, "2026-12");
assert.equal(exactLimit.ok, true);
assert.equal(exactLimit.state.files.length, 5);
assert.equal(exactLimit.state.files[4].size, 20971520);
let badFile = call(uf.state, { ...blank, op: "add_file", kind: "file", label: "No file", detail: "", note: "a.pdf", amount: 100, saved_at: "2026-12-31T13:12:00.000Z" }, "2026-12");
assert.equal(badFile.ok, false);
badFile = call(uf.state, { ...blank, op: "add_file", kind: "file", label: "Zero size", detail: "tickets/a.pdf", note: "a.pdf", amount: 0, saved_at: "2026-12-31T13:12:00.000Z" }, "2026-12");
assert.equal(badFile.ok, false);

const listOk = call(state0, { ...blank }, "2026-12");
assert.equal(listOk.ok, true);
assert.equal(listOk.pending.length, 0);
console.log("Blood wasm smoke test passed (sales, expenses, fixed, nikaasi, clients, payments, quotes, invoices, ticket files, pending)");
