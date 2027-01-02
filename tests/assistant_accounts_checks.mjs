/* v4.54: AB Assistant office accounts answers — Roman Urdu/English questions
   for route profit, pending balances, follow-ups, month comparison and partner
   withdrawals, computed by the app with date range, breakdown and no guessing. */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const shell = fs.readFileSync(new URL("../app/shell.html", import.meta.url), "utf8");
const stateSrc = fs.readFileSync(new URL("../app/state.js", import.meta.url), "utf8");
const assistant = fs.readFileSync(new URL("../app/assistant.js", import.meta.url), "utf8");
const workerSrc = fs.readFileSync(new URL("../pricebot-worker.js", import.meta.url), "utf8");

/* ---- static wiring / prompt checks ---- */
assert.ok(html.includes('id="verBadge">v4.54<') && shell.includes('id="verBadge">v4.54<'), "app version not bumped");
assert.ok(stateSrc.includes('var APP_VER = "4.54"'), "APP_VER not bumped");
assert.ok(workerSrc.includes('const WORKER_VER = "4.36"'), "worker version not bumped");
assert.ok(workerSrc.includes("App-computed accounts answer") && workerSrc.includes("Never call search_fares for accounts questions") && workerSrc.includes("never guess reasons"),
  "worker accounts prompt rules missing");
for (const fn of ["acctParseRange", "acctRouteSection", "acctPendingSection", "acctFollowupSection", "acctCompareSection", "acctPartnersSection", "accountsAnswerForQuestion"]) {
  assert.ok(assistant.includes(`function ${fn}(`), `missing ${fn}`);
}
for (const sym of ["ticketProfitReady", "ticketProfit", "ticketNet", "ticketRemaining", "pendingAging", "monthCalc", "partnerBalances", "bookExps", "receivables"]) {
  assert.ok(assistant.includes(sym), `accounts calculation missing ${sym}`);
}
assert.ok(assistant.includes("App-computed accounts answer") && assistant.includes("Route unclear") && assistant.includes("Missing profit records") &&
  assistant.includes("date range is not applied to pending") && assistant.includes("reasons for a change are not guessed"),
  "accounts answer notes missing");
assert.ok(assistant.includes("accountsAnswerForQuestion(msg)") && assistant.includes("extra.accounts"),
  "accounts context not wired into send/context");

/* ---- in-memory DOM harness ---- */
function mkEl(id, registry, tag) {
  const el = {
    tagName: String(tag || "DIV").toUpperCase(),
    hidden: false, disabled: false, textContent: "", className: "", value: "",
    attrs: {}, children: [], options: [], style: {}, _innerHTML: "", _id: "",
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      toggle(c, on) { if (on === undefined ? !this._set.has(c) : on) this._set.add(c); else this._set.delete(c); },
      contains(c) { return this._set.has(c); }
    },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] ?? null; },
    appendChild(c) {
      this.children.push(c);
      if (this.tagName === "SELECT" && c.tagName === "OPTION") this.options.push(c);
      return c;
    },
    focus() {}, closest() { return null; },
    addEventListener() {}, dispatchEvent() {},
    click() { this._clicked = true; }
  };
  Object.defineProperty(el, "id", {
    get() { return this._id; },
    set(v) { this._id = String(v || ""); if (registry && this._id) registry[this._id] = this; }
  });
  Object.defineProperty(el, "innerHTML", {
    get() { return this._innerHTML; },
    set(v) { this._innerHTML = String(v); this.children = []; this.options = []; }
  });
  if (id) el.id = id;
  return el;
}
function tick(ms) { return new Promise(r => setTimeout(r, ms || 0)); }

const els = {};
["abBotBtn", "abBotPanel", "abBotMsgs", "abBotForm", "abBotInput", "abBotSend", "abBotClose", "abBotClear",
  "abBotStatus", "abBotPane", "abBotResume", "abQuoteFlow", "abBotHistory", "abBotMemory",
  "abDocBtn", "abDocFile", "abDocAllow", "abDocCancel", "invClient", "invNic1", "invPnr", "invTk",
  "invFrom", "invTo", "invFlightNo", "invDate", "invTime", "invArr", "invRetFrom", "invRetTo",
  "invRetFlightNo", "invRetDate", "invRetTime"].forEach(id => { els[id] = mkEl(id, els); });
els.abBotPanel.hidden = true;

const store = {};
const calls = { fetch: [], monthCalc: [], appSave: 0, appRender: 0, toasts: [] };
const S = {
  settings: { partnerA: "Umair", partnerB: "Sarmad" },
  tickets: [
    { id: "t1", client: "Ali Khan", date: "2027-03-10", detail: "KHI-JED", cost: 10000, sale: 12500, paid: false, payments: [{ amount: 2500 }] },
    { id: "t2", client: "Sara", date: "2027-03-11", detail: "KHI-JED", cost: 20000, sale: 26000, paid: true, payments: [] },
    { id: "t3", client: "Bilal", date: "2027-02-20", detail: "KHI-DXB", cost: 30000, sale: 40000, paid: false, payments: [] },
    { id: "t4", client: "Unclear", date: "2027-03-12", detail: "Ticket issued", cost: 5000, sale: 8000, paid: true, payments: [] },
    { id: "t5", client: "Missing Cost", date: "2027-03-13", detail: "LHE-JED", cost: 0, sale: 15000, paid: true, payments: [] },
    { id: "t6", client: "No Date", date: "", detail: "KHI-JED", cost: 1000, sale: 2000, paid: true, payments: [] },
    { id: "t7", client: "Inv Client", date: "2027-01-05", detail: "", inv: { from: "Karachi", to: "Jeddah" }, cost: 10000, sale: 12000, paid: true, payments: [] },
    { id: "t8", client: "Idle Client", date: "2026-12-01", detail: "KHI-JED", cost: 1000, sale: 2000, paid: true, payments: [] }
  ],
  receivables: [
    { id: "r1", client: "Ali Khan", date: "2027-02-01", note: "Umrah package", total: 5000, payments: [{ amount: 1000 }] },
    { id: "r2", client: "Khizer", date: "", note: "Old due", total: 3000, payments: [] }
  ],
  clients: [
    { name: "Ali Khan", phone: "0300-1111111" },
    { name: "Sara" },
    { name: "Bilal" },
    { name: "Unclear" },
    { name: "Missing Cost" },
    { name: "Idle Client" },
    { name: "Khizer" }
  ],
  draws: [
    { date: "2027-03-05", partner: "A", amount: 5000, note: "cash" },
    { date: "2027-03-06", partner: "B", amount: 3000 },
    { date: "2027-03-07", partner: "ABBU", amount: 2000, note: "home" },
    { date: "", partner: "A", amount: 1000 },
    { date: "2027-02-10", partner: "A", amount: 4000 }
  ],
  bookExps: [
    { id: "b1", client: "Future Client", ref: "PK123", note: "hold", expAt: "2099-05-01T10:00", remId: "rem1" },
    { id: "b2", client: "Old Client", ref: "OLD1", note: "past", expAt: "2020-01-01T10:00", remId: "" }
  ],
  months: {},
  invoices: [],
  fileTickets: []
};

const sandbox = {
  console, Date, Math, JSON, Object, Array, String, Number, isFinite, RegExp, Error, Promise, setTimeout, clearTimeout, Intl,
  localStorage: {
    getItem: k => Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null,
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: k => { delete store[k]; }
  },
  sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  document: {
    hidden: false,
    getElementById: id => els[id] || null,
    querySelector: () => null,
    createElement: tag => mkEl("", els, tag),
    addEventListener() {}
  },
  navigator: { clipboard: { writeText: () => Promise.resolve() } },
  window: null,
  confirm: () => true,
  today: () => "2027-03-15",
  dmy: s => s ? String(s) : "",
  money: n => "Rs " + String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ","),
  monthLabel: m => {
    const p = String(m || "").split("-");
    return (["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(p[1]) - 1] || "?") + " " + p[0];
  },
  MONTH_NAMES: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  APP_VER: "4.54",
  currentTab: "tickets",
  MEZ: { fares: [], info: null },
  IGN_STATE: { form: null },
  S,
  ticketNet: t => Number(t && t.sale) || 0,
  ticketProfitReady: t => (Number(t && t.cost) || 0) > 0 && (Number(t && t.sale) || 0) > 0,
  ticketProfit: t => (t && (Number(t.cost) || 0) > 0 && (Number(t.sale) || 0) > 0) ? (Number(t.sale) - Number(t.cost)) : 0,
  ticketRemaining: t => {
    if (t && t.paid === true) return 0;
    const paid = (t && Array.isArray(t.payments) ? t.payments : []).reduce((n, p) => n + (Number(p && p.amount) || 0), 0);
    return Math.max(0, (Number(t && t.sale) || 0) - paid);
  },
  pendingAgeDays: (dateStr, todayStr) => {
    if (!/^\d{4}-\d{2}-\d{2}/.test(String(dateStr || ""))) return null;
    const d = Math.floor((Date.parse(String(todayStr).slice(0, 10)) - Date.parse(String(dateStr).slice(0, 10))) / 86400000);
    return isFinite(d) ? Math.max(0, d) : null;
  },
  pendingAging: (items, todayStr) => {
    const out = { d7: 0, d30: 0, old: 0 };
    (items || []).forEach(x => {
      const amt = Number(x && x.amount) || 0;
      if (!(amt > 0)) return;
      if (!/^\d{4}-\d{2}-\d{2}/.test(String(x.date || ""))) { out.old += amt; return; }
      const days = Math.floor((Date.parse(String(todayStr).slice(0, 10)) - Date.parse(String(x.date).slice(0, 10))) / 86400000);
      if (days <= 7) out.d7 += amt;
      else if (days <= 30) out.d30 += amt;
      else out.old += amt;
    });
    return out;
  },
  monthCalc: mid => {
    calls.monthCalc.push(mid);
    if (mid === "2027-03") return { income: 7000, expenses: 1000, net: 6000, ticketProfit: 5000, each: 3000, applied: true, abbu: 500, commission: 0 };
    if (mid === "2027-02") return { income: 4000, expenses: 500, net: 3500, ticketProfit: 3000, each: 1750, applied: false, abbu: 0, commission: 0 };
    return { income: 0, expenses: 0, net: 0, ticketProfit: 0, each: 0, applied: false, abbu: 0, commission: 0 };
  },
  partnerBalances: () => ({ earned: { A: 10000, B: 10000 }, drawn: { A: 2000, B: 1000 }, balA: 8000, balB: 9000 }),
  filterMonths: () => ["2027-01", "2027-02", "2027-03"],
  tkExpLeft: () => "2 hours left",
  CL_IDLE_DAYS: 60,
  takeAutoBackup: () => true,
  githubSyncConfigured: () => false,
  tgRelayUrl: () => "https://worker.test",
  appToast: msg => calls.toasts.push(msg),
  switchTab: () => {},
  refreshDateDisplays: () => {},
  invDraftSave: () => {},
  saveNow: cb => { calls.appSave++; if (cb) cb(); },
  faCaptureForm: () => ({ from: "", to: "", date: "", trip: "one", adults: "1", children: "0", lap: "0", seat: "0", cls: "", airline: "", flex: false, nonstop: false, extra: [] }),
  fetch: async (url, init) => {
    calls.fetch.push({ url, body: init && init.body ? JSON.parse(init.body) : null });
    return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true, reply: "Test reply" }) };
  }
};
sandbox.window = sandbox;
sandbox.window.save = () => { calls.appSave++; };
sandbox.window.render = () => { calls.appRender++; };
const ctx = vm.createContext(sandbox);
vm.runInContext(assistant, ctx);
const api = sandbox.abAssistantDebug;
assert.ok(api && typeof api.accounts === "function" && typeof api.accountsRange === "function", "accounts debug hooks missing");

/* ---- date range parsing ---- */
{
  const mar = api.accountsRange("is mahine ka route profit");
  assert.equal(mar.start, "2027-03-01");
  assert.equal(mar.end, "2027-03-31");
  assert.equal(mar.kind, "month");
  assert.equal(mar.explicit, true);

  const feb = api.accountsRange("pichle mahine ka hisab");
  assert.equal(feb.start, "2027-02-01");
  assert.equal(feb.end, "2027-02-28");

  const yr = api.accountsRange("is saal ka profit");
  assert.equal(yr.start, "2027-01-01");
  assert.equal(yr.end, "2027-12-31");
  const lastYr = api.accountsRange("pichle saal ka profit");
  assert.equal(lastYr.start, "2026-01-01");
  assert.equal(lastYr.end, "2026-12-31");

  const last3 = api.accountsRange("pichle 3 mahine ka route profit");
  assert.equal(last3.start, "2027-01-01");
  assert.equal(last3.end, "2027-03-31");

  const explicit = api.accountsRange("01/02/2027 se 10/03/2027 tak ka profit");
  assert.equal(explicit.start, "2027-02-01");
  assert.equal(explicit.end, "2027-03-10");

  const march = api.accountsRange("March 2027 profit");
  assert.equal(march.start, "2027-03-01");
  assert.equal(march.end, "2027-03-31");
  const dec = api.accountsRange("December profit");
  assert.equal(dec.start, "2026-12-01");
  assert.equal(dec.end, "2026-12-31");

  const all = api.accountsRange("route profit all time");
  assert.equal(all.explicit, false);
  assert.equal(all.start, "");

  const both = api.accountsRange("compare this month vs last month");
  assert.equal(both.start, "2027-02-01");
  assert.equal(both.end, "2027-03-31");
  assert.equal(both.kind, "range");
}

/* ---- route profit: app calculation, unclear/missing notes, no guessing ---- */
{
  const all = api.accounts("route profit dikhao");
  assert.ok(all.includes("App-computed accounts answer"), "accounts answer header missing");
  assert.ok(all.includes("Selected date range: All dates (all-time)"), "all-time range missing");
  assert.ok(all.includes("ROUTE PROFIT (app calculation: ticketProfitReady/ticketProfit/ticketNet)"), "route section missing");
  assert.ok(all.includes("- Route KHI → JED: sales=5, profit=Rs 12,500, saleValue=Rs 54,500"), "KHI-JED route total wrong (including invoice-linked route)");
  assert.ok(all.includes("- Route KHI → DXB: sales=1, profit=Rs 10,000, saleValue=Rs 40,000"), "KHI-DXB route total wrong");
  assert.ok(all.includes("- Route LHE → JED: sales=1, profit=Rs 0, saleValue=Rs 15,000, missingProfitFor=1 sale(s)"), "missing profit route not flagged");
  assert.ok(all.includes("Route unclear (no route in sale detail/invoice): sales=1, saleValue=Rs 8,000, profit=Rs 3,000"), "unclear route sale must not be assigned");
  assert.ok(all.includes("Missing profit records: 1 sale(s) have cost or sale missing"), "missing cost/sale note missing");

  const mar = api.accounts("March 2027 ka route profit");
  assert.ok(mar.includes("Selected date range: Mar 2027 [2027-03-01 to 2027-03-31]"), "month date range missing");
  assert.ok(mar.includes("- Route KHI → JED: sales=2, profit=Rs 8,500, saleValue=Rs 38,500"), "March route profit wrong");
  assert.ok(!mar.includes("KHI → DXB"), "February route must be outside March range");
  assert.ok(mar.includes("Date missing/invalid: 1 sale(s) could not be placed in this date range."), "missing date sale not reported");
  assert.ok(mar.includes("Missing profit records: 1 sale(s)"), "March missing profit note missing");

  const filtered = api.accounts("KHI JED route profit March 2027");
  assert.ok(filtered.includes("Route filter: KHI → JED"), "route filter missing");
  assert.ok(filtered.includes("- Route KHI → JED:"), "filtered route missing");
  assert.ok(!filtered.includes("- Route KHI → DXB:"), "other route should be filtered out");
  assert.ok(filtered.includes("Route unclear"), "unclear route reminder should remain");
}

/* ---- pending balances: totals, client breakdown, aging, missing date ---- */
{
  const out = api.accounts("kitna pending hai?");
  assert.ok(out.includes("PENDING BALANCES (app calculation: ticketRemaining + receivable remaining)"), "pending section missing");
  assert.ok(out.includes("date range is not applied to pending"), "pending snapshot scope missing");
  assert.ok(out.includes("Total pending: Rs 57,000 across 3 client(s), 4 record(s)."), "pending total wrong");
  assert.ok(out.includes("Missing date on 1 pending record(s)"), "missing pending date note missing");
  assert.ok(out.includes("Aging (app pendingAging): 0-7 days=Rs 10,000, 8-30 days=Rs 40,000, over 30 days/undated=Rs 7,000"), "pending aging wrong");
  assert.ok(out.includes("- Ali Khan: pending=Rs 14,000, records=2, oldest=2027-02-01 (42 days)"), "Ali pending breakdown wrong");
  assert.ok(out.includes("- Bilal: pending=Rs 40,000, records=1, oldest=2027-02-20 (23 days)"), "Bilal pending breakdown wrong");
  assert.ok(out.includes("- Khizer: pending=Rs 3,000, records=1, date missing"), "missing date pending client wrong");

  const ali = api.accounts("Ali Khan ka bakaya kitna hai?");
  assert.ok(ali.includes("Total pending: Rs 14,000 across 1 client(s), 2 record(s)."), "client-filtered pending wrong");
  assert.ok(ali.includes("client filter: Ali Khan"), "client filter label missing");
  assert.ok(ali.includes("Sale 2027-03-10 (KHI-JED) remaining Rs 10,000"), "pending sale detail missing");
  assert.ok(ali.includes("Pending entry 2027-02-01 (Umrah package) remaining Rs 4,000"), "pending entry detail missing");
  assert.ok(!ali.includes("Bilal"), "client filter should exclude other clients");
}

/* ---- follow-ups: expiry reminders, idle clients, pending payments ---- */
{
  const out = api.accounts("follow up list dikhao");
  assert.ok(out.includes("FOLLOW-UPS (app data only; current snapshot — date range not applied)"), "follow-up section missing");
  assert.ok(out.includes("Booking expiry reminders: 1 upcoming (1 past saved)."), "expiry reminder counts wrong");
  assert.ok(out.includes("- Future Client (PK123) · expires 2099-05-01T10:00 · 2 hours left"), "upcoming expiry missing");
  assert.ok(out.includes("Idle clients (60+ days since last sale): 1 client(s)."), "idle client count wrong");
  assert.ok(out.includes("- Idle Client · last sale 2026-12-01 · 104 days idle"), "idle client missing");
  assert.ok(out.includes("Pending payment follow-up: 3 client(s), total Rs 57,000."), "pending follow-up total wrong");
  assert.ok(out.includes("- Bilal: Rs 40,000") && out.includes("- Ali Khan: Rs 14,000") && out.includes("- Khizer: Rs 3,000"), "pending follow-up breakdown wrong");
}

/* ---- month comparison: monthCalc breakdown, total, change, no guessed reason ---- */
{
  calls.monthCalc.length = 0;
  const out = api.accounts("is mahine aur pichle mahine ka muqabla karo");
  assert.ok(out.includes("MONTH COMPARISON (app calculation: monthCalc)"), "compare section missing");
  assert.ok(out.includes("Date range: Feb 2027 – Mar 2027 (last + this month) [2027-02-01 to 2027-03-31]"), "compare range label wrong");
  assert.ok(out.includes("- Feb 2027: ticketProfit=Rs 3,000, otherIncome=Rs 1,000, incomeTotal=Rs 4,000, expenses=Rs 500, netProfit=Rs 3,500, partnerShareEach=Rs 1,750 (split pending/not applied), fatherWithdrawal=Rs 0, waseemCommission=Rs 0"), "Feb breakdown wrong");
  assert.ok(out.includes("- Mar 2027: ticketProfit=Rs 5,000, otherIncome=Rs 2,000, incomeTotal=Rs 7,000, expenses=Rs 1,000, netProfit=Rs 6,000, partnerShareEach=Rs 3,000 (split applied), fatherWithdrawal=Rs 500, waseemCommission=Rs 0"), "Mar breakdown wrong");
  assert.ok(out.includes("Shown months total: incomeTotal=Rs 11,000, expenses=Rs 1,500, netProfit=Rs 9,500"), "compare total wrong");
  assert.ok(out.includes("Net profit change Feb 2027 → Mar 2027: Rs 2,500"), "compare delta wrong");
  assert.ok(out.includes("reasons for a change are not guessed"), "no-guess reason note missing");
  assert.deepEqual(calls.monthCalc, ["2027-02", "2027-03"], "monthCalc should be called for both months");

  const year = api.accounts("is saal ka profit");
  assert.ok(year.includes("Year 2027 (this year) [2027-01-01 to 2027-12-31]"), "year range label missing");
  assert.ok(year.includes("Shown months total:"), "year total missing");
}

/* ---- partner withdrawals: date range, partner filter, missing date, balances ---- */
{
  const umair = api.accounts("Umair ne is mahine kitni nikasi li?");
  assert.ok(umair.includes("PARTNER WITHDRAWALS (app S.draws; no guessing)"), "partner section missing");
  assert.ok(umair.includes("Selected date range: Mar 2027 (this month) [2027-03-01 to 2027-03-31]"), "partner month range missing");
  assert.ok(umair.includes("Partner filter: Umair"), "partner filter missing");
  assert.ok(umair.includes("- Umair: withdrawn=Rs 5,000, entries=1"), "partner filtered total wrong");
  assert.ok(umair.includes("Total withdrawals shown: Rs 5,000 across 1 entry"), "partner filtered grand total wrong");
  assert.ok(umair.includes("Missing date: 1 withdrawal entry excluded from this date range."), "missing withdrawal date note missing");
  assert.ok(umair.includes("- 2027-03-05 · Umair · Rs 5,000 · cash"), "withdrawal entry missing");
  assert.ok(umair.includes("Overall partner balances (all-time, app partnerBalances): Umair balance=Rs 8,000 (earned=Rs 10,000, drawn=Rs 2,000); Sarmad balance=Rs 9,000 (earned=Rs 10,000, drawn=Rs 1,000)."), "partner balances line wrong");
  assert.ok(!umair.includes("- Sarmad: withdrawn"), "partner filter should exclude Sarmad");

  const all = api.accounts("partner withdrawals dikhao");
  assert.ok(all.includes("- Umair: withdrawn=Rs 10,000, entries=3"), "all-time Umair total wrong");
  assert.ok(all.includes("- Sarmad: withdrawn=Rs 3,000, entries=1"), "all-time Sarmad total wrong");
  assert.ok(all.includes("- Father (Owner): withdrawn=Rs 2,000, entries=1"), "all-time Abbu total wrong");
  assert.ok(all.includes("Total withdrawals shown: Rs 15,000 across 5 entries"), "all-time withdrawal total wrong");

  const abbu = api.accounts("abbu ne kitni nikasi li");
  assert.ok(abbu.includes("Partner filter: Father (Owner)"), "father filter missing");
  assert.ok(abbu.includes("- Father (Owner): withdrawn=Rs 2,000, entries=1"), "father withdrawal total wrong");
}

/* ---- unrelated / non-accounts questions stay untouched and data is not mutated ---- */
{
  const before = JSON.stringify(S);
  assert.equal(api.accounts("DXB to KHI 15 December price kya hai"), "", "fare query must not be treated as accounts");
  assert.equal(api.accounts("route change karna hai"), "", "non-accounts route talk must not trigger accounts answer");
  assert.equal(api.accounts("hello"), "", "greeting must not trigger accounts answer");
  assert.equal(JSON.stringify(S), before, "accounts answers must not mutate app data");

  const ctxAcct = api.context("is mahine ka profit kitna hai");
  assert.ok(ctxAcct.includes("App-computed accounts answer") && ctxAcct.includes("MONTH COMPARISON"), "accounts block missing from assistant context");
  const ctxPlain = api.context("hello");
  assert.ok(!ctxPlain.includes("App-computed accounts answer"), "accounts block should not appear for unrelated messages");
  assert.ok(!api.context().includes("App-computed accounts answer"), "context without message should not include accounts block");

  els.abBotInput.value = "route profit dikhao";
  els.abBotForm.onsubmit({ preventDefault() {} });
  await tick(20);
  const sent = calls.fetch[calls.fetch.length - 1];
  assert.ok(sent && sent.url.endsWith("/ai/chat"), "assistant send should call /ai/chat");
  assert.ok(sent.body.context.includes("App-computed accounts answer") && sent.body.context.includes("ROUTE PROFIT"), "send must pass app-computed accounts context");
  assert.equal(JSON.stringify(S), before, "sending an accounts question must not mutate app data");
}

console.log("Assistant accounts checks passed (date ranges, route profit, pending aging, follow-ups, month compare, partner withdrawals)");
