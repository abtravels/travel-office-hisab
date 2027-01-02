/* v4.52: one-command Roman Urdu quote flow — live fare compare, app-calculated
   markup, customer-safe quotation + WhatsApp draft, missing-detail prompt,
   explicit approval and resumable/cancellable quote flow. */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const shell = fs.readFileSync(new URL("../app/shell.html", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../app/base.css", import.meta.url), "utf8");
const assistant = fs.readFileSync(new URL("../app/assistant.js", import.meta.url), "utf8");
const workerSrc = fs.readFileSync(new URL("../pricebot-worker.js", import.meta.url), "utf8");

/* ---- static wiring / prompt / privacy checks ---- */
assert.ok(html.includes('id="abQuoteFlow"') && shell.includes('id="abQuoteFlow"'), "quote flow banner missing");
assert.ok(html.includes('id="verBadge">v4.52<'), "app version not bumped");
assert.ok(workerSrc.includes('const WORKER_VER = "4.34"'), "worker version not bumped");
assert.ok(workerSrc.includes("fare quote/quotation in Roman Urdu") && workerSrc.includes("ask one short clarifying question"),
  "quote prompt does not ask missing details");
assert.ok(workerSrc.includes("never calculate or state markup") && workerSrc.includes("Customer-facing quote and WhatsApp text must never include internal cost"),
  "quote prompt does not enforce app markup / no internal cost");
assert.ok(workerSrc.includes("separate explicit user Confirm") && workerSrc.includes("preparing_quote") === false,
  "quote prompt does not require approval");
assert.ok(workerSrc.includes('"prepare_quote"') && workerSrc.includes("function aiCleanQuoteFare("), "prepare_quote action missing");
assert.ok(assistant.includes("function abQuoteBuild(") && assistant.includes("function quoteAppCalc("), "app quote calculation missing");
assert.ok(assistant.includes("Step 2/3") && assistant.includes("Step 3/3") && assistant.includes("Cancel quote") && assistant.includes("abFlowResume"),
  "quote flow steps/resume/cancel controls missing");
assert.ok(css.includes(".ab-quote-flow") && css.includes(".ab-flow-step"), "quote flow styles missing");

/* ---- Worker: search_fares -> compare -> prepare_quote (live fare + app markup) ---- */
const source = workerSrc.replace("export class WatchIndex", "class WatchIndex").replace("export default", "const worker =");
const calls = [];
let fetchReply = null;
const kvStore = new Map();
const context = vm.createContext({
  console, Date, URL, Response, Request, AbortSignal, setTimeout, crypto, btoa, TextDecoder, TextEncoder, ReadableStream,
  fetch: async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body), headers: init.headers });
    const r = typeof fetchReply === "function" ? fetchReply(url, init) : fetchReply;
    return new Response(JSON.stringify(r), { status: 200, headers: { "Content-Type": "application/json" } });
  },
  env: {
    DEEPSEEK_API_KEY: "test-key",
    KV: {
      get: async (k) => kvStore.has(k) ? kvStore.get(k) : null,
      put: async (k, v) => { kvStore.set(k, v); }
    }
  }
});
vm.runInContext(source, context);
const req = (body) => new Request("https://worker.test/ai/chat", {
  method: "POST", headers: { "Content-Type": "application/json", "Origin": "https://abtravels.github.io" }, body: JSON.stringify(body)
});
const callChat = async (body) => {
  context.req = req(body);
  const res = await vm.runInContext("aiChat(req, env, {})", context);
  return { status: res.status, json: await res.json() };
};

const segRich = {
  from: "KHI", to: "JED", from_city: "Karachi", to_city: "Jeddah",
  departure: "2027-03-15T10:00:00", arrival: "2027-03-15T13:00:00",
  flight: "PA 801", carrier: "PA", carrier_name: "Airblue", minutes: 180, layover_min: 0
};
const fareRich = {
  amount: 170000, currency: "PKR", airline: "Airblue", airline_code: "PA",
  platform: "SECRET-SUPPLIER", meezab_base_total: 150000, meezab_markup: 20000,
  trip_type: "oneway", refundable: false, changeable: true, baggage: "30KG",
  departure: segRich.departure, arrival: segRich.arrival, duration_min: 180, stops: 0, stops_at: "",
  segments: [segRich],
  legs: [{
    from: "KHI", to: "JED", from_city: "Karachi", to_city: "Jeddah",
    departure: segRich.departure, arrival: segRich.arrival,
    duration_min: 180, stops: 0, stops_at: "", segments: [segRich]
  }]
};
{
  let turn = 0;
  let searchedQuery = null;
  context.mezRunSearch = async (env, query) => {
    searchedQuery = query;
    return { total: 12, complete: true, fares: [Object.assign({}, fareRich, { amount: 185000, airline: "Saudia", airline_code: "SV", stops: 1, stops_at: "AUH" }), fareRich] };
  };
  fetchReply = () => {
    turn++;
    if (turn === 1) return { choices: [{ message: { content: null, tool_calls: [{ id: "s1", type: "function", function: { name: "search_fares", arguments: JSON.stringify({ origin: "KHI", destination: "JED", departure_date: "2027-03-15", trip_type: "oneway", adults: 2, max_stops: 0 }) } }] } }] };
    if (turn === 2) return { choices: [{ message: { content: null, tool_calls: [{ id: "q1", type: "function", function: { name: "app_action", arguments: JSON.stringify({ action: "prepare_quote", data: { client: "Ali Khan", phone: "0300-1234567", markup: 3000, fare_index: 1 } }) } }] } }] };
    return { choices: [{ message: { content: "Fares compare ho gaye — quotation aur WhatsApp draft app tayyar karega." } }] };
  };
  const out = await callChat({ messages: [{ role: "user", content: "Ali Khan ko KHI se JED 15 March 2027 2 adults non-stop sasta quote banao, markup 3000" }] });
  assert.equal(out.status, 200);
  assert.equal(out.json.ok, true);
  assert.equal(searchedQuery.origin, "KHI");
  assert.equal(searchedQuery.destination, "JED");
  assert.equal(searchedQuery.adults, 2);
  assert.equal(searchedQuery.nonstop, true);
  assert.ok(calls[0].body.messages[0].content.includes("fare quote/quotation in Roman Urdu"), "system prompt missing quote rules");
  const firstTool = calls[1].body.messages.find(m => m.role === "tool");
  const summary = JSON.parse(firstTool.content);
  assert.equal(summary.fares[0].amount, 170000, "fares should be compared cheapest first");
  assert.equal(summary.fares[0].flight, "PA 801", "tool summary missing flight number");
  assert.ok(summary.fares[0].legs && summary.fares[0].legs[0].segments[0].flight === "PA 801", "tool summary missing quote itinerary");
  assert.ok(Array.isArray(out.json.actions) && out.json.actions.length === 1, "prepare_quote action not queued");
  const act = out.json.actions[0];
  assert.equal(act.action, "prepare_quote");
  assert.equal(act.data.client, "Ali Khan");
  assert.equal(act.data.phone, "03001234567");
  assert.equal(act.data.from, "KHI");
  assert.equal(act.data.to, "JED");
  assert.equal(act.data.date, "2027-03-15");
  assert.equal(act.data.trip, "one");
  assert.equal(act.data.adults, 2);
  assert.equal(act.data.markup, 3000);
  assert.equal(act.data.fare.amount, 170000);
  assert.equal(act.data.fare.legs[0].segments[0].flight, "PA 801");
  const actJson = JSON.stringify(act);
  assert.ok(!actJson.includes("SECRET-SUPPLIER") && !actJson.includes("meezab_base_total") && !actJson.includes("meezab_markup"),
    "internal supplier/markup fields leaked into app quote action");
  assert.ok(firstTool.content.indexOf("170000") >= 0 && firstTool.content.indexOf("185000") > 0, "fare comparison data missing");
}

/* No fresh search_fares in the same turn -> prepare_quote rejected (no invented fare). */
{
  context.mezRunSearch = async () => { throw new Error("search should not be called"); };
  let turn = 0;
  fetchReply = () => {
    turn++;
    if (turn === 1) return { choices: [{ message: { content: null, tool_calls: [{ id: "q2", type: "function", function: { name: "app_action", arguments: JSON.stringify({ action: "prepare_quote", data: { client: "Ali Khan", fare_index: 1 } }) } }] } }] };
    return { choices: [{ message: { content: "Pehle fares search karein." } }] };
  };
  const out = await callChat({ messages: [{ role: "user", content: "quote banao" }] });
  assert.equal(out.status, 200);
  assert.equal(out.json.actions, undefined, "prepare_quote must need a fresh search_fares result");
  const tool = calls[calls.length - 1].body.messages.find(m => m.role === "tool");
  assert.ok(tool && tool.content.includes("Invalid or unsupported app action"), "rejected quote action not explained to model");
}

/* ---- App: approval-gated quote flow, app markup, safe customer text, resume/cancel ---- */
function grab(start, end) {
  const a = html.indexOf(start);
  const b = html.indexOf(end, a);
  assert.ok(a > 0 && b > a, "missing quote source block: " + start);
  return html.slice(a, b);
}
const quoteSrc = grab("function faMoney(", "function faDateTime(")
  + "\n" + grab("function mezDate(", "function mezCardHtml(")
  + "\n" + grab("function mezPaxText(", "function mezApply(");

function mkEl(id, registry, tag) {
  const el = {
    tagName: String(tag || "DIV").toUpperCase(),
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
function allEls(root, out = []) {
  if (!root) return out;
  for (const c of root.children || []) { out.push(c); allEls(c, out); }
  return out;
}
function textOf(root) {
  let s = root && root.textContent ? root.textContent : "";
  for (const c of (root && root.children) || []) s += " " + textOf(c);
  return s.replace(/\s+/g, " ").trim();
}
function buttons(root, label) {
  return allEls(root).filter(e => e.tagName === "BUTTON" && e.textContent === label);
}
function tick() { return new Promise(r => setTimeout(r, 0)); }

const store = {};
const els = {};
["abBotBtn", "abBotPanel", "abBotMsgs", "abBotForm", "abBotInput", "abBotSend", "abBotClose", "abBotClear",
  "abBotStatus", "abBotPane", "abBotResume", "abQuoteFlow", "abBotHistory", "abBotMemory", "abBotHistSearch"].forEach(id => { els[id] = mkEl(id, els); });
els.abBotPanel.hidden = true;
const openCalls = [], copied = [], toasts = [], confirms = [];
let providerReply = null;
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
  navigator: { clipboard: { writeText: t => { copied.push(t); return Promise.resolve(); } } },
  window: null,
  confirm: msg => { confirms.push(msg); return true; },
  today: () => "2027-02-01",
  S: { settings: { invCompany: "AB Travels", invPhone1: "0310-3311199", invPhone2: "0314-3178560", mezCommission: 1000 }, tickets: [], invoices: [], fileTickets: [], clients: [] },
  MEZ: { fares: [], info: null },
  IGN_STATE: { form: null },
  currentTab: "tickets",
  APP_VER: "4.52",
  tgRelayUrl: () => "https://worker.test",
  appToast: msg => toasts.push(msg),
  switchTab: () => {},
  faCaptureForm: () => ({ from: "", to: "", date: "", trip: "one", adults: "1", children: "0", lap: "0", seat: "0", cls: "", airline: "", flex: false, nonstop: false, extra: [] }),
  fetch: () => Promise.resolve({ ok: true, status: 200, text: async () => JSON.stringify(providerReply) })
};
sandbox.window = sandbox;
sandbox.window.open = url => { openCalls.push(url); return { closed: false }; };
const ctx = vm.createContext(sandbox);
vm.runInContext(quoteSrc, ctx);
vm.runInContext(assistant, ctx);
const api = sandbox.abAssistantDebug;

const appFare = {
  amount: 170000, currency: "PKR", airline: "Airblue", airline_code: "PA", flight: "PA 801",
  platform: "SECRET-SUPPLIER",
  stops: 0, stops_at: "", duration_min: 180,
  departure: "2027-03-15T10:00:00", arrival: "2027-03-15T13:00:00",
  trip_type: "oneway", baggage: "30KG", baggage_ret: "", refundable: false, changeable: true,
  legs: [{
    from: "KHI", to: "JED", from_city: "Karachi", to_city: "Jeddah",
    departure: "2027-03-15T10:00:00", arrival: "2027-03-15T13:00:00",
    duration_min: 180, stops: 0, stops_at: "", segments: [segRich]
  }]
};
const actionData = {
  client: "Ali Khan", phone: "03001234567", from: "KHI", to: "JED", date: "2027-03-15", ret: "",
  trip: "one", adults: 2, children: 0, lap: 0, seat: 0, cls: "economy", airline: "", nonstop: true,
  markup: 3000, fare: appFare
};

/* Missing client/date/fare are rejected by app builder. */
assert.throws(() => api.quoteBuild({ fare: appFare, from: "KHI", to: "JED", date: "2027-03-15", adults: 2 }), /Client/, "missing client accepted");
assert.throws(() => api.quoteBuild({ client: "Ali", from: "KHI", to: "JED", date: "2027-03-15" }), /fare/, "missing fare accepted");

els.abBotBtn.onclick();
els.abBotInput.value = "Ali Khan ko KHI se JED 15 March 2027 2 adults non-stop sasta quote banao, markup 3000";
providerReply = { ok: true, reply: "Fares compare ho gaye — quotation aur WhatsApp draft neeche confirm karein.", actions: [{ action: "prepare_quote", data: actionData }] };
els.abBotForm.onsubmit({ preventDefault() {} });
await tick();

let chat = JSON.parse(store.ab_ai_chat_v1);
let lastMsg = chat[chat.length - 1];
assert.ok(lastMsg.actions && lastMsg.actions[0].action === "prepare_quote" && lastMsg.actions[0].state === "pending", "prepare_quote action should wait for Confirm");
assert.equal(store.ab_ai_quote_flow_v1, undefined, "nothing should be prepared before Confirm");
assert.equal(openCalls.length, 0, "no WhatsApp window before approval");
assert.equal(copied.length, 0, "no clipboard side effect before approval");

let confirmBtn = buttons(els.abBotMsgs, "Confirm")[0];
assert.ok(confirmBtn, "Confirm button missing for prepare_quote");
confirmBtn.onclick();
await tick();

const flow = JSON.parse(store.ab_ai_quote_flow_v1);
assert.equal(flow.client, "Ali Khan");
assert.equal(flow.request.from, "KHI");
assert.equal(flow.request.to, "JED");
assert.equal(flow.request.date, "2027-03-15");
assert.equal(flow.request.pax.adults, 2);
assert.equal(flow.step, 2);
assert.equal(flow.done, false);
assert.equal(flow.calc.base, 170000, "base fare should come from live fare");
assert.equal(flow.calc.markupPerPerson, 3000, "explicit markup should be used");
assert.equal(flow.calc.party, 2);
assert.equal(flow.calc.total, 176000, "app must calculate fare + markup × party");
chat = JSON.parse(store.ab_ai_chat_v1);
lastMsg = chat[chat.length - 1];
assert.ok(lastMsg.content.includes("AB Travels — fare quote (One-way)"), "quotation message missing");
assert.ok(lastMsg.content.includes("Total price: PKR 176,000 (2 adults)"), "app-calculated selling price missing");
assert.ok(lastMsg.content.includes("Airblue (PA 801)"), "quotation missing airline/flight");
assert.ok(!/170,000|170000|3,000|3000|6,000|6000|markup|cost|tax|SECRET-SUPPLIER/i.test(lastMsg.content),
  "customer quotation leaked internal cost/markup/supplier");
assert.ok(lastMsg.actions && lastMsg.actions.length === 1 && lastMsg.actions[0].action === "whatsapp_draft", "WhatsApp draft action missing");
assert.equal(lastMsg.actions[0].state, "pending", "WhatsApp draft must require explicit approval");
assert.equal(lastMsg.actions[0].data.text, lastMsg.content.slice(lastMsg.content.indexOf("\n\n") + 2), "WhatsApp draft should contain the quotation");
assert.equal(openCalls.length, 0, "opening WhatsApp must wait for Confirm");
assert.equal(textOf(els.abQuoteFlow).includes("Step 2/3"), true, "flow banner should show step 2/3");
assert.equal(textOf(els.abQuoteFlow).includes("Internal only"), true, "internal calculation should be visible only in flow banner");
assert.ok(els.abFlowResume && els.abFlowCancel, "flow resume/cancel controls missing");

/* Pausing/cancelling the draft action, then Resume restores a pending approval. */
const cancelBtn = buttons(els.abBotMsgs, "Cancel")[0];
assert.ok(cancelBtn, "draft Cancel button missing");
cancelBtn.onclick();
let pausedFlow = api.flow();
assert.equal(pausedFlow.paused, true, "canceling draft approval should pause the quote flow");
assert.ok(textOf(els.abQuoteFlow).includes("Paused"), "paused flow banner missing");
els.abFlowResume.onclick();
await tick();
pausedFlow = api.flow();
assert.equal(pausedFlow.paused, false, "Resume should un-pause the flow");
chat = JSON.parse(store.ab_ai_chat_v1);
lastMsg = chat[chat.length - 1];
assert.ok(lastMsg.actions && lastMsg.actions[0].action === "whatsapp_draft" && lastMsg.actions[0].state === "pending", "Resume should restore a pending WhatsApp draft action");
assert.equal(openCalls.length, 0, "Resume must not open WhatsApp automatically");

/* Approving the WhatsApp draft opens compose + copies the customer-safe text. */
confirmBtn = buttons(els.abBotMsgs, "Confirm")[0];
assert.ok(confirmBtn, "WhatsApp Confirm button missing after Resume");
confirmBtn.onclick();
await tick();
assert.equal(openCalls.length, 1, "WhatsApp draft should open only after Confirm");
assert.ok(openCalls[0].startsWith("https://wa.me/03001234567?text="), "WhatsApp link phone missing");
const waText = decodeURIComponent(openCalls[0].split("?text=")[1]);
assert.equal(waText, lastMsg.actions[0].data.text, "WhatsApp draft text mismatch");
assert.ok(waText.includes("PKR 176,000") && !/170,000|3,000|6,000|markup|cost|tax|SECRET-SUPPLIER/i.test(waText), "WhatsApp draft leaked internal cost");
assert.equal(copied[copied.length - 1], waText, "quote text should be copied for convenience");
let doneFlow = api.flow();
assert.equal(doneFlow.done, true, "flow should complete after WhatsApp draft approval");
assert.equal(doneFlow.step, 3);
els.abBotBtn.onclick();
assert.ok(textOf(els.abQuoteFlow).includes("Step 3/3"), "completed flow should show step 3/3");
els.abFlowDismiss.onclick();
assert.equal(api.flow(), null, "Dismiss should clear completed flow");

/* Second quote flow: Cancel quote clears flow and cancels pending approvals without sending. */
els.abBotInput.value = "Sara Khan ko KHI se JED 15 March 2027 2 adults ka quote banao";
providerReply = { ok: true, reply: "Quotation ready — review and confirm.", actions: [{ action: "prepare_quote", data: Object.assign({}, actionData, { client: "Sara Khan", phone: "03110000000", markup: "" }) }] };
els.abBotForm.onsubmit({ preventDefault() {} });
await tick();
confirmBtn = buttons(els.abBotMsgs, "Confirm")[0];
assert.ok(confirmBtn, "second quote Confirm missing");
confirmBtn.onclick();
await tick();
let flow2 = api.flow();
assert.equal(flow2.client, "Sara Khan");
assert.equal(flow2.calc.markupPerPerson, 1000, "when no explicit markup, app setting markup should be used");
assert.equal(flow2.calc.total, 172000);
const beforeCancelOpen = openCalls.length;
els.abFlowCancel.onclick();
await tick();
assert.equal(api.flow(), null, "Cancel quote should clear active flow");
assert.equal(openCalls.length, beforeCancelOpen, "Cancel quote must not open WhatsApp");
chat = JSON.parse(store.ab_ai_chat_v1);
const cancelledAction = chat.flatMap(m => m.actions || []).find(a => a.action === "whatsapp_draft" && a.data && a.data.flowId === flow2.id);
assert.ok(cancelledAction && cancelledAction.state === "cancelled", "pending WhatsApp approval should be cancelled");
assert.ok(chat.some(m => /Quote flow cancelled/.test(m.content || "")), "cancel confirmation message missing");

/* Typed cancel command clears the active flow without calling AI. */
els.abBotInput.value = "Sara Khan quote";
providerReply = { ok: true, reply: "Ready.", actions: [{ action: "prepare_quote", data: Object.assign({}, actionData, { client: "Hamza" }) }] };
els.abBotForm.onsubmit({ preventDefault() {} });
await tick();
confirmBtn = buttons(els.abBotMsgs, "Confirm")[0];
confirmBtn.onclick();
await tick();
assert.ok(api.flow(), "third flow should exist");
let fetchCalled = false;
const oldFetch = sandbox.fetch;
sandbox.fetch = () => { fetchCalled = true; return oldFetch(); };
els.abBotInput.value = "cancel";
els.abBotForm.onsubmit({ preventDefault() {} });
await tick();
assert.equal(api.flow(), null, "typed cancel should clear quote flow");
assert.equal(fetchCalled, false, "typed cancel should not call AI");
sandbox.fetch = oldFetch;

console.log("Assistant quote command checks passed (live compare -> app markup -> safe quote/WhatsApp draft -> approval -> resume/cancel)");
