/* v3.62: monthly summary charity/partners net profit par, aur fixed expenses
   (naya / badli hui amount) mojooda month par lagte hain.
   Run: node tests/monthly_fixes_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");

/* v3.64: charity accrued / paid / remaining dikhna chahiye. */
assert.ok(html.includes("function charityPaidSum("), "charity paid helper exists");
assert.ok(html.includes("Charity accrued"), "charity accrued label exists");
assert.ok(html.includes("Charity remaining"), "charity remaining label exists");
assert.ok(html.includes('id="chAmt"'), "charity paid entry form exists");

/* v3.65: summary mein net profit / ticket / Father lines hamesha dikhein. */
assert.ok(!html.includes("if(c.abbu) html += '<tr><td>Father"), "Father line is always shown in the summary");
assert.ok((html.match(/This month&rsquo;s ticket profit/g) || []).length >= 2, "ticket profit row is in both summaries");
function grab(start, end) {
  const a = html.indexOf(start);
  const b = html.indexOf(end, a + start.length);
  assert.ok(a > 0 && b > a, "missing block: " + start);
  return html.slice(a, b);
}

const src = grab("/* ================= MONTH CALCULATION ================= */", "function downloadBackup(){");
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];
let idSeq = 0;
const ctx = vm.createContext({
  S: null,
  Number, String, Object, Math, JSON, Array,
  ticketProfit: (t) => Number(t && t.profit) || 0,
  today: () => "2026-12-05",
  monthLabel: (mid) => mid,
  MONTH_NAMES,
  uid: () => "id" + (++idSeq),
  save: () => { ctx._monthAgg = null; },
  saveLocal: () => {},
  render: () => {},
  alert: () => {},
  console
});
vm.runInContext(src, ctx);

function reset(S) {
  ctx.S = S;
  ctx._monthAgg = null;
}
function baseSettings(extra) {
  return Object.assign({ charityRate: 2, loanRate: 40, loanBalance: 0 }, extra || {});
}

/* 1. Charity aur partners ka hissa net profit par — kharche barhne se kam hota he. */
{
  reset({
    settings: baseSettings({ loanBalance: 1000000 }),
    months: { "2026-12": { incomes: [{ id: "i1", desc: "Other income", amount: 100000 }], expenses: [{ id: "e1", desc: "Rent", amount: 20000 }], applied: false } },
    tickets: [], draws: [], qarzaPaid: []
  });
  let c = ctx.monthCalc("2026-12");
  assert.equal(c.income, 100000, "income total");
  assert.equal(c.expenses, 20000, "expense total");
  assert.equal(c.net, 80000, "net profit = income - expenses");
  assert.equal(c.charity, 1600, "charity is 2% of net, not 2% of total income");
  assert.equal(c.loanPay, 31360, "loan is 40% of the amount left after charity");
  assert.equal(c.each, 23520, "each partner gets half of the remainder");

  ctx.S.months["2026-12"].expenses.push({ id: "e2", desc: "Extra expense", amount: 10000 });
  ctx._monthAgg = null;
  c = ctx.monthCalc("2026-12");
  assert.equal(c.net, 70000, "adding an expense lowers net profit");
  assert.equal(c.charity, 1400, "charity follows the lower net profit");
  assert.equal(c.each, 20580, "partner share follows the lower net profit");
}

/* 2. Naya fixed expense: month pehle S.months mein na ho to bhi add ho. */
{
  reset({
    settings: baseSettings({ fixes: [{ id: "f1", label: "Internet", amount: 1600, on: true }] }),
    months: {}, tickets: [], draws: [], qarzaPaid: []
  });
  const r = ctx.refreshFixes("2026-12");
  assert.equal(r.count, 1, "one fixed expense added");
  assert.equal(r.total, 1600, "fixed expense total");
  assert.ok(ctx.S.months["2026-12"], "the month is created when it did not exist");
  const fx = ctx.S.months["2026-12"].expenses.filter((x) => x.fixId === "f1");
  assert.equal(fx.length, 1, "fixed expense is in the month");
  assert.equal(fx[0].amount, 1600, "new amount is used");
}

/* 3. Badli hui amount: purani fix entry replace ho, duplicate na bane. */
{
  reset({
    settings: baseSettings({ fixes: [{ id: "f1", label: "Internet", amount: 1600, on: true }] }),
    months: { "2026-12": { incomes: [], expenses: [{ id: "old", desc: "Internet", amount: 2000, fixId: "f1" }], applied: false } },
    tickets: [], draws: [], qarzaPaid: []
  });
  const r = ctx.refreshFixes("2026-12");
  assert.equal(r.count, 1, "one fixed expense updated");
  const fx = ctx.S.months["2026-12"].expenses.filter((x) => x.fixId === "f1");
  assert.equal(fx.length, 1, "old fixed entry is replaced, not duplicated");
  assert.equal(fx[0].amount, 1600, "2000 -> 1600 is applied");
}

/* 4. Applied month: kharche badalne par split khud dobara lagta he. */
{
  reset({
    settings: baseSettings({ loanBalance: 960800, fixes: [{ id: "f1", label: "Internet", amount: 10000, on: true }] }),
    months: {
      "2026-11": {
        incomes: [{ id: "i1", desc: "Income", amount: 100000 }],
        expenses: [],
        applied: true,
        appliedInfo: { date: "2026-12-01", charity: 2000, loan: 39200, each: 29400 }
      }
    },
    tickets: [], draws: [],
    qarzaPaid: [{ id: "q1", date: "2026-12-01", amount: 39200, note: "2026-11", auto: true, mid: "2026-11" }]
  });
  const r = ctx.refreshFixes("2026-11");
  assert.equal(r.wasApplied, true, "month was already applied");
  assert.equal(r.reapplied, true, "split is re-applied after the new expense");
  const m = ctx.S.months["2026-11"];
  assert.equal(m.applied, true);
  assert.equal(m.appliedInfo.charity, 1800, "charity is recalculated on net profit");
  assert.equal(m.appliedInfo.loan, 35280, "loan is recalculated");
  assert.equal(m.appliedInfo.each, 26460, "partners get the new share");
  assert.equal(ctx.S.settings.loanBalance, 964720, "old loan is added back, new loan is deducted");
  const autos = ctx.S.qarzaPaid.filter((q) => q.auto && q.mid === "2026-11");
  assert.equal(autos.length, 1, "one automatic loan record remains");
  assert.equal(autos[0].amount, 35280, "automatic loan record has the new amount");
}

/* 5. Non-applied month par reapplyIfApplied kuch nahi badalta. */
{
  reset({
    settings: baseSettings(),
    months: { "2026-12": { incomes: [], expenses: [], applied: false } },
    tickets: [], draws: [], qarzaPaid: []
  });
  assert.equal(ctx.reapplyIfApplied("2026-12"), false, "nothing to re-apply");
}

/* 6. Purana applied month jahan kharche baad mein add hue — reconcile khud theek kare.
   (Screenshot wala case: net 268,666 magar charity 5,992.58 = 2% of 299,629.) */
{
  const closeTo = (a, b, eps, msg) => assert.ok(Math.abs(a - b) < (eps || 0.01), msg + " (got " + a + ", want " + b + ")");
  reset({
    settings: baseSettings({ loanBalance: 882545.43 }),
    months: {
      "2026-12": {
        incomes: [{ id: "i1", desc: "Ticket profit", amount: 466474 }],
        expenses: [{ id: "e1", desc: "All expenses", amount: 177808 }],
        applied: true,
        appliedInfo: { date: "2026-12-01", charity: 5992.58, loan: 117454.57, each: 88090.93 }
      }
    },
    tickets: [],
    draws: [{ id: "d1", partner: "ABBU", date: "2026-12-02", amount: 20000 }],
    qarzaPaid: [{ id: "q1", date: "2026-12-01", amount: 117454.57, note: "2026-12", auto: true, mid: "2026-12" }]
  });
  const live = ctx.monthCalcLive("2026-12");
  assert.equal(live.net, 268666, "live net profit from the screenshot");
  const rec = ctx.reconcileAppliedMonths();
  assert.equal(rec.length, 1, "one stale applied month is reconciled");
  const ai = ctx.S.months["2026-12"].appliedInfo;
  closeTo(ai.charity, 5373.32, 0.01, "charity is 2% of 268,666, not of 299,629");
  closeTo(ai.loan, 105317.072, 0.01, "loan is 40% after charity");
  closeTo(ai.each, 78987.804, 0.01, "each partner gets half of the remainder");
  assert.equal(ai.net, 268666, "new applied record stores net profit");
  closeTo(ctx.S.settings.loanBalance, 894682.928, 0.01, "old loan added back, new loan deducted");
  const autos = ctx.S.qarzaPaid.filter((q) => q.auto && q.mid === "2026-12");
  assert.equal(autos.length, 1, "one automatic loan record remains");
  closeTo(autos[0].amount, 105317.072, 0.01, "automatic loan record is updated");
}

/* 7. Dobara reconcile karne par kuch na badle (idempotent). */
{
  reset({
    settings: baseSettings({ loanBalance: 968640 }),
    months: {
      "2026-12": {
        incomes: [{ id: "i1", desc: "Income", amount: 100000 }],
        expenses: [{ id: "e1", desc: "Rent", amount: 20000 }],
        applied: true,
        appliedInfo: { date: "2026-12-05", charity: 1600, loan: 31360, each: 23520, net: 80000 }
      }
    },
    tickets: [], draws: [],
    qarzaPaid: [{ id: "q1", date: "2026-12-05", amount: 31360, note: "2026-12", auto: true, mid: "2026-12" }]
  });
  assert.equal(ctx.reconcileAppliedMonths().length, 0, "a matching applied month is left alone");
  assert.equal(ctx.S.settings.loanBalance, 968640, "loan balance unchanged");
}

/* 8. Mahina khatam hote hi pichhla mahina khud apply hota he (app khulne par). */
{
  reset({
    settings: baseSettings({ loanBalance: 1000000 }),
    months: {
      "2026-11": { incomes: [{ id: "i1", desc: "Income", amount: 100000 }], expenses: [{ id: "e1", desc: "Rent", amount: 20000 }], applied: false },
      "2026-12": { incomes: [{ id: "i2", desc: "Current", amount: 50000 }], expenses: [], applied: false }
    },
    tickets: [], draws: [], qarzaPaid: []
  });
  const done = ctx.autoDistribute();
  assert.deepEqual(Array.from(done), ["2026-11"], "only the past month is auto-applied");
  assert.equal(ctx.S.months["2026-11"].applied, true, "past month is applied automatically");
  assert.equal(ctx.S.months["2026-11"].appliedInfo.net, 80000, "split uses the past month net profit");
  assert.equal(ctx.S.months["2026-11"].appliedInfo.charity, 1600, "charity applied automatically");
  assert.equal(ctx.S.months["2026-12"].applied, false, "the current month stays pending");
}

/* 9. Loss wala mahina khud apply nahi hota; profit aane par agli dafa lag jata he. */
{
  reset({
    settings: baseSettings({ loanBalance: 1000000 }),
    months: { "2026-11": { incomes: [{ id: "i1", desc: "Income", amount: 10000 }], expenses: [{ id: "e1", desc: "Loss", amount: 25000 }], applied: false } },
    tickets: [], draws: [], qarzaPaid: []
  });
  assert.equal(ctx.autoDistribute().length, 0, "a loss month is not split");
  assert.equal(ctx.S.months["2026-11"].applied, false, "loss month stays pending");
}

/* 10. v3.69: charity carry-forward — Nov accrued 5,000, di 6,000 → Dec ka remaining 1,000 kam
   (zyada di gayi), aur Nov mein kam di to Dec mein wo bacha hua jud jata he. */
{
  reset({
    settings: baseSettings({ loanBalance: 1000000 }),
    months: {
      "2026-11": { incomes: [{ id: "i1", desc: "Income", amount: 250000 }], expenses: [], applied: false },
      "2026-12": { incomes: [{ id: "i2", desc: "Income", amount: 100000 }], expenses: [], applied: false }
    },
    tickets: [], draws: [], qarzaPaid: [],
    charityPaid: [{ id: "c1", date: "2026-11-20", amount: 6000 }]
  });
  // Nov net 250,000 × 2% = 5,000 accrued; 6,000 paid → carry −1,000 for December
  assert.equal(ctx.charityCarry("2026-12"), -1000, "over-paid November reduces December remaining");
  assert.equal(ctx.charityCarry("2026-11"), 0, "no carry into the first month");
  ctx.S.charityPaid = [];
  assert.equal(ctx.charityCarry("2026-12"), 5000, "unpaid November carries forward as remaining");
}

console.log("Monthly fixes checks passed (net-profit split, new/updated fixed expenses, applied-month re-apply, stale-month reconcile, automatic month-end split, charity carry-forward)");

