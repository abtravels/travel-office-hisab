/* v4.51: AB Assistant personal memory — local chat history/search/resume, opt-in
   preferences (markup, client airline, message style), privacy filter, unfinished quote resume. */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../app/base.css", import.meta.url), "utf8");
const shell = fs.readFileSync(new URL("../app/shell.html", import.meta.url), "utf8");
const assistant = fs.readFileSync(new URL("../app/assistant.js", import.meta.url), "utf8");
const workerSrc = fs.readFileSync(new URL("../pricebot-worker.js", import.meta.url), "utf8");

/* ---- markup + wiring ---- */
for (const id of ["abBotHistory", "abBotMemory", "abBotClear", "abBotResume", "abBotPane"]) {
  assert.ok(html.includes(`id="${id}"`), `assistant markup missing #${id}`);
  assert.ok(shell.includes(`id="${id}"`), `source shell missing #${id}`);
}
assert.ok(html.includes('id="verBadge">v4.51<'), "version badge not bumped");
assert.ok(assistant.includes("ab_ai_history_v1") && assistant.includes("ab_ai_memory_v1") && assistant.includes("ab_ai_quote_draft_v1"),
  "device-local history/memory/quote keys missing");
assert.ok(assistant.includes("function searchSessions(") && assistant.includes("Search chats…"), "chat history search missing");
assert.ok(assistant.includes("Allow AB Assistant to remember preferences on this device"), "explicit memory permission control missing");
assert.ok(assistant.includes("Passport/NIC ya payment details memory mein save nahi hote") && assistant.includes("Passport/NIC ya payment details yahan save nahi hote"),
  "sensitive-detail warning missing");
assert.ok(assistant.includes("memContext()") && assistant.includes("Saved user preferences (device-local, user-approved"),
  "saved preferences not included in assistant context");
assert.ok(assistant.includes("Adhura quote:") && assistant.includes("Resume & re-check") && assistant.includes("dobara check hoga"),
  "unfinished quote resume banner missing");
assert.ok(assistant.includes("Purana fare") && assistant.includes("dobara check ho raha hai"), "old fare re-check message missing");
assert.ok(assistant.includes("function quoteHookFareDraft(") && assistant.includes("data-mez-file"),
  "fare form/quote draft hook missing");
assert.ok(css.includes(".ab-bot-resume") && css.includes(".ab-hist-item") && css.includes(".ab-mem-card"),
  "assistant history/memory CSS missing");
assert.ok(workerSrc.includes("user-approved preferences") && workerSrc.includes("Never store or ask to remember passport"),
  "worker prompt does not cover approved preferences/privacy");
assert.ok(workerSrc.includes('const WORKER_VER = "4.33"'), "worker version not bumped");
assert.ok(!/abBotMemory[\s\S]{0,2000}localStorage\.setItem\([^)]*invNic|memSave[\s\S]{0,400}invNic1/.test(assistant),
  "NIC/passport must never be saved by memory");

/* ---- in-memory DOM harness (no network, synthetic data only) ---- */
function mkEl(id, registry) {
  const el = {
    hidden: false, disabled: false, textContent: "", className: "", value: "",
    attrs: {}, children: [], style: {}, _innerHTML: "", _id: "",
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] ?? null; },
    appendChild(c) { this.children.push(c); return c; },
    focus() {}, closest() { return null; },
    addEventListener() {}
  };
  Object.defineProperty(el, "id", {
    get() { return this._id; },
    set(v) { this._id = String(v || ""); if (registry && this._id) registry[this._id] = this; }
  });
  Object.defineProperty(el, "innerHTML", {
    get() { return this._innerHTML; },
    set(v) { this._innerHTML = String(v); this.children = []; }
  });
  if (id) el.id = id;
  return el;
}
function makeAssistant(initialStore, opts = {}) {
  const store = Object.assign({}, initialStore);
  const els = {};
  ["abBotBtn", "abBotPanel", "abBotMsgs", "abBotForm", "abBotInput", "abBotSend", "abBotClose", "abBotClear",
    "abBotStatus", "abBotPane", "abBotResume", "abBotHistory", "abBotMemory", "faFrom"].forEach(id => { els[id] = mkEl(id, els); });
  els.abBotPanel.hidden = true;
  const calls = { confirm: [], toast: [], lookup: 0, render: 0, switchTab: [], applied: [] };
  const sandbox = {
    console, Date, Math, JSON, Object, Array, String, Number, isFinite, RegExp, Error, Promise, setTimeout, clearTimeout,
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
      createElement: tag => mkEl("", els),
      addEventListener() {}
    },
    navigator: { clipboard: null },
    confirm: msg => { calls.confirm.push(msg); return opts.confirm !== false; },
    today: () => "2027-02-01",
    APP_VER: "4.51",
    S: { settings: {}, tickets: [], invoices: [], fileTickets: [], clients: [] },
    currentTab: "tickets",
    MEZ: { fares: [], info: null },
    IGN_STATE: { form: null },
    tgRelayUrl: () => "https://worker.test",
    appToast: msg => calls.toast.push(msg),
    switchTab: tab => { calls.switchTab.push(tab); },
    faCaptureForm: opts.faCaptureForm || (() => ({ from: "", to: "", date: "", trip: "one", adults: "1", children: "0", lap: "0", seat: "0", cls: "", airline: "", flex: false, nonstop: false, extra: [] })),
    faApplyForm: f => { calls.applied.push(f); },
    mezFormSave: () => {},
    meezabLookup: async () => { calls.lookup++; },
    delay: ms => Promise.resolve(),
    mezView: () => opts.fares || [],
    mezQuoteAddToFile: () => true,
    mezInvoiceFare: () => {},
    mezTrackFare: () => {},
    faShareCard: () => {},
    fetch: () => Promise.resolve({
      ok: true, status: 200,
      text: async () => JSON.stringify({ ok: true, reply: opts.reply || "Theek hai." })
    })
  };
  sandbox.window = sandbox;
  const ctx = vm.createContext(sandbox);
  vm.runInContext(assistant, ctx);
  return { ctx, els, store, calls, api: sandbox.abAssistantDebug };
}

/* 1) Old single chat (ab_ai_chat_v1) migrates into searchable history. */
{
  const old = [
    { role: "assistant", content: "Hi!" },
    { role: "user", content: "KHI JED ka fare bhejo" },
    { role: "assistant", content: "Saudia PKR 185,000" }
  ];
  const { api, els, store } = makeAssistant({ ab_ai_chat_v1: JSON.stringify(old) });
  const hist = api.history();
  assert.equal(hist.length, 1, "old chat should become one saved session");
  assert.equal(hist[0].title, "KHI JED ka fare bhejo");
  assert.equal(JSON.parse(store.ab_ai_chat_v1).length, 3, "old chat history preserved");
  els.abBotBtn.onclick();
  assert.equal(els.abBotPanel.hidden, false);
  assert.ok(els.abBotMsgs.children.some(c => c.textContent === "Saudia PKR 185,000"), "old messages restored in panel");
}

/* 2) Sending saves the conversation; New chat keeps the old one; search finds it and resume restores it. */
{
  let replyText = "Quotation draft ready.";
  const { api, els, store } = makeAssistant({});
  els.abBotInput.value = "Ali Khan ko Emirates ka quote";
  els.abBotForm.onsubmit({ preventDefault() {} });
  await new Promise(r => setTimeout(r, 0)); // fetch fails -> error message stored; user message remains a saved session
  let hist = api.history();
  assert.equal(hist.length, 1, "conversation with user message should be saved");
  assert.equal(hist[0].title, "Ali Khan ko Emirates ka quote");
  assert.ok(JSON.parse(store.ab_ai_history_v1)[0].messages.some(m => m.role === "user" && m.content === "Ali Khan ko Emirates ka quote"));
  api.newChat();
  assert.equal(api.history().length, 1, "new chat must not delete old history");
  els.abBotInput.value = "Dubai se Karachi";
  els.abBotForm.onsubmit({ preventDefault() {} });
  await new Promise(r => setTimeout(r, 0));
  hist = api.history();
  assert.equal(hist.length, 2, "two separate chats should be stored");
  const firstId = hist.find(s => s.title === "Ali Khan ko Emirates ka quote").id;
  api.switchSession(firstId);
  assert.ok(els.abBotMsgs.children.some(c => c.textContent === "Ali Khan ko Emirates ka quote"), "resume should restore messages");
}

/* 3) Memory is opt-in; save markup/client/style; include in context; edit/forget/clear. */
{
  const { api, els, store, calls } = makeAssistant({});
  assert.equal(api.memory().enabled, false, "memory must be off by default");
  assert.ok(!store.ab_ai_memory_v1, "memory must not be written before opt-in");
  // Simulate explicit opt-in through the rendered Memory pane.
  els.abBotBtn.onclick();
  els.abBotMemory.onclick();
  const allow = els.abBotPane.children.find(c => c.className === "ab-mem-perm").children[0];
  allow.checked = true;
  allow.onchange();
  assert.equal(api.memory().enabled, true);
  // Markup
  const mc = els.abBotPane.children.find(c => c.className === "ab-mem-card");
  const mr = mc.children.find(c => c.className === "ab-mem-row");
  mr.children[0].value = "5000";
  mr.children[1].onclick();
  assert.equal(api.memory().markup, 5000, "markup should be saved");
  // Client airline
  const cc = els.abBotPane.children.filter(c => c.className === "ab-mem-card")[1];
  const cf = cc.children.find(c => c.className.includes("ab-mem-client-form"));
  cf.children[0].value = "Ali Khan";
  cf.children[1].value = "pk";
  cf.children[2].onclick();
  assert.equal(api.memory().clientAirlines[0].client, "Ali Khan");
  assert.equal(api.memory().clientAirlines[0].airline, "PK", "airline should be upper-cased");
  // Style
  const sc = els.abBotPane.children.filter(c => c.className === "ab-mem-card")[2];
  const sr = sc.children.find(c => c.className === "ab-mem-row");
  sr.children[0].value = "Short polite Roman Urdu";
  sr.children[1].onclick();
  assert.equal(api.memory().style, "Short polite Roman Urdu");
  const ctx = api.context();
  assert.ok(ctx.includes("Default markup: PKR 5000 per person"), "markup missing from AI context");
  assert.ok(ctx.includes("Ali Khan → PK"), "client airline missing from AI context");
  assert.ok(ctx.includes("Message style: Short polite Roman Urdu"), "message style missing from AI context");
  // Edit client airline
  const editBtn = els.abBotPane.children.filter(c => c.className === "ab-mem-card")[1]
    .children.find(c => c.className === "ab-mem-item").children[1];
  editBtn.onclick();
  const cc2 = els.abBotPane.children.filter(c => c.className === "ab-mem-card")[1];
  const cf2 = cc2.children.find(c => c.className.includes("ab-mem-client-form"));
  cf2.children[1].value = "EK";
  cf2.children[2].onclick();
  assert.equal(api.memory().clientAirlines[0].airline, "EK");
  // Forget style via button
  const sc2 = els.abBotPane.children.filter(c => c.className === "ab-mem-card")[2];
  sc2.children.find(c => c.className === "ab-mem-row").children[2].onclick();
  assert.equal(api.memory().style, "");
  // Clear all
  const clearBtn = els.abBotPane.children.find(c => c.className === "btn small" && c.textContent === "Clear all memory");
  clearBtn.onclick();
  assert.equal(calls.confirm.length, 1, "clear memory should confirm");
  assert.equal(api.memory().markup, 0);
  assert.equal(api.memory().clientAirlines.length, 0);
}

/* 4) Sensitive details (passport/NIC/payment) are rejected and never stored. */
{
  const { api, els, store } = makeAssistant({});
  assert.equal(api.cleanText("Passport number AB1234567"), null);
  assert.equal(api.cleanText("CNIC 35202-1234567-1"), null);
  assert.equal(api.cleanText("Card 4111 1111 1111 1111"), null);
  assert.equal(api.cleanText("Bank account number 123456789"), null);
  assert.equal(api.cleanText("Ali ka passport"), null);
  assert.equal(api.cleanText("Short polite Roman Urdu"), "Short polite Roman Urdu");
  els.abBotBtn.onclick();
  els.abBotMemory.onclick();
  const allow = els.abBotPane.children.find(c => c.className === "ab-mem-perm").children[0];
  allow.checked = true; allow.onchange();
  const sc = els.abBotPane.children.filter(c => c.className === "ab-mem-card")[2];
  const sr = sc.children.find(c => c.className === "ab-mem-row");
  sr.children[0].value = "Mera passport number AB1234567 hai";
  sr.children[1].onclick();
  assert.equal(api.memory().style, "", "passport text must not be saved");
  const stored = JSON.parse(store.ab_ai_memory_v1);
  assert.ok(!JSON.stringify(stored).includes("AB1234567"), "sensitive value leaked into memory storage");
  const cc = els.abBotPane.children.filter(c => c.className === "ab-mem-card")[1];
  const cf = cc.children.find(c => c.className.includes("ab-mem-client-form"));
  cf.children[0].value = "CNIC 35202-1234567-1";
  cf.children[1].value = "PK";
  cf.children[2].onclick();
  assert.equal(api.memory().clientAirlines.length, 0, "NIC must not be saved as client preference");
}

/* 5) Unfinished quote draft persists, resumes the form and re-checks the old fare live. */
{
  let form = { from: "KHI", to: "JED", date: "2027-03-10", trip: "one", ret: "", adults: "2", children: "0", lap: "0", seat: "0", cls: "economy", airline: "", flex: false, nonstop: false, extra: [] };
  const { api, els, calls, store } = makeAssistant({}, { faCaptureForm: () => form });
  api.quoteSave({ airline: "Saudia", airline_code: "SV", segments: [{ flight: "SV801" }], amount: 170000, currency: "PKR", stops: 0, baggage: "30kg", departure: "2027-03-10T10:00", arrival: "2027-03-10T13:00", trip_type: "oneway", refundable: false }, false);
  assert.ok(store.ab_ai_quote_draft_v1, "quote draft should be saved locally");
  const q = JSON.parse(store.ab_ai_quote_draft_v1);
  assert.equal(q.form.from, "KHI");
  assert.equal(q.fare.amount, 170000);
  // Reopen in a fresh instance (simulates app reload).
  form = { from: "", to: "", date: "", trip: "one", ret: "", adults: "1", children: "0", lap: "0", seat: "0", cls: "", airline: "", flex: false, nonstop: false, extra: [] };
  const second = makeAssistant(store, { faCaptureForm: () => form });
  second.els.abBotBtn.onclick();
  assert.equal(second.els.abBotResume.hidden, false, "resume banner should show after reopening the app");
  assert.ok(second.els.abBotResume.children[0].textContent.includes("KHI → JED"));
  assert.ok(second.els.abBotResume.children[0].textContent.includes("SV801"));
  assert.ok(second.els.abBotResume.children[0].textContent.includes("dobara check hoga"));
  const resumeBtn = second.els.abBotResume.children[1].children[0];
  await resumeBtn.onclick();
  await new Promise(r => setTimeout(r, 0));
  assert.equal(second.calls.lookup, 1, "old fare should be re-checked with a fresh live search");
  assert.ok(second.calls.applied.some(f => f.from === "KHI" && f.to === "JED" && f.date === "2027-03-10"), "quote form should be restored");
  assert.ok(second.calls.toast.some(t => t.includes("dobara check")), "re-check feedback should be visible");
  assert.equal(second.api.quote().fare, null, "old fare cleared so it is not treated as live");
}

/* 6) Quote draft stores form only — never passport/payment details from other forms. */
{
  const { api, store } = makeAssistant({ invNic1: "SHOULD_NOT_COPY" });
  api.quoteSave(null, false);
  assert.ok(!store.ab_ai_quote_draft_v1, "empty fare form should not create a draft");
  const qd = JSON.parse(JSON.stringify(api.quote() || {}));
  assert.ok(!JSON.stringify(qd).includes("invNic1") && !JSON.stringify(qd).includes("SHOULD_NOT_COPY"));
}

console.log("AB Assistant personal memory checks passed (migration, search/resume, opt-in memory, sensitive-data filter, quote resume + re-check)");
