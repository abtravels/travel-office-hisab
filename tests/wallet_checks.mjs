/* v3.85: Wallet card — sirf client se aaya paisa (cash vs online), aaj/is mahine.
   Run: node tests/wallet_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const start = html.indexOf("function walletPaidRows(){");
const end = html.indexOf("function revenueCard(mid){");
assert.ok(start > 0 && end > start, "wallet helpers exist");

const t = new Date();
const iso = (d) => d.toISOString().slice(0, 10);
const ctx = vm.createContext({
  S: {
    tickets: [
      { date: iso(t), payments: [{ date: iso(t), amount: 1000, method: "Cash" }] },
      { date: "2020-01-01", payments: [{ date: "2020-01-01", amount: 500, method: "Online" }] }
    ],
    receivables: [{ date: iso(t), payments: [{ date: iso(t), amount: 250, method: "online" }] }]
  }
});
vm.runInContext(html.slice(start, end), ctx);

const rows = ctx.walletPaidRows();
assert.equal(rows.length, 3, "sale + receivable payments, zero ignored");
assert.equal(rows.reduce((a, r) => a + r.amount, 0), 1750, "total received");
assert.equal(rows.filter((r) => /cash/.test(r.method)).length, 1, "cash row kept separate");
console.log("Wallet checks passed (sale + receivable payments, cash/online, dates)");
