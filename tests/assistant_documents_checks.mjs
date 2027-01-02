/* v4.53: AB Assistant document reader — permission before external processing,
   passport/ticket/payment parsing, highlighted unclear fields, editable invoice
   draft and payment draft that stays unpaid until explicit Confirm. */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const shell = fs.readFileSync(new URL("../app/shell.html", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../app/base.css", import.meta.url), "utf8");
const assistant = fs.readFileSync(new URL("../app/assistant.js", import.meta.url), "utf8");
const workerSrc = fs.readFileSync(new URL("../pricebot-worker.js", import.meta.url), "utf8");

/* ---- static wiring ---- */
assert.ok(html.includes('id="abDocBtn"') && shell.includes('id="abDocBtn"'), "Doc button missing");
assert.ok(html.includes('id="abDocFile"') && shell.includes('id="abDocFile"'), "Doc file input missing");
assert.ok(html.includes('id="verBadge">v4.53<'), "app version not bumped");
assert.ok(workerSrc.includes('const WORKER_VER = "4.35"') && workerSrc.includes('if (path === "/ai/extract") return aiExtractDocument(request, env, hdrs);'), "worker extract route/version missing");
assert.ok(workerSrc.includes("AI_DOC_FIELDS") && workerSrc.includes("A payment screenshot is only a draft"), "worker document prompt missing");
assert.ok(workerSrc.includes("aiDocCleanText") && workerSrc.includes("aiCleanDocResult"), "worker sanitizer missing");
assert.ok(assistant.includes('tgRelayUrl() + "/ai/extract"') && assistant.includes("function docAllowRead("), "app document reading missing");
assert.ok(assistant.includes("External processing permission") && assistant.includes("Allow & read"), "permission prompt missing");
assert.ok(assistant.includes("Gold-outlined fields unclear") && assistant.includes("docFieldChange"), "unclear highlight/edit wiring missing");
assert.ok(assistant.includes('a.action === "apply_payment"') && assistant.includes('takeAutoBackup("Sale payment", true)'), "reviewed payment approval missing");
assert.ok(css.includes(".ab-doc-field.unclear") && css.includes(".ab-doc-flag"), "unclear field CSS missing");
assert.ok(assistant.includes("Original file save nahi hoti") && !/docState[\s\S]{0,300}localStorage\.setItem/.test(assistant),
  "original document must not be persisted");

/* ---- Worker /ai/extract ---- */
const source = workerSrc.replace("export class WatchIndex", "class WatchIndex").replace("export default", "const worker =");
const calls = [];
let fetchReply = null;
const kvStore = new Map();
const workerCtx = vm.createContext({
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
vm.runInContext(source, workerCtx);
const extractReq = (body) => new Request("https://worker.test/ai/extract", {
  method: "POST", headers: { "Content-Type": "application/json", "Origin": "https://abtravels.github.io" }, body: JSON.stringify(body)
});
const callExtract = async (body, envOverride) => {
  workerCtx.req = extractReq(body);
  if (envOverride) workerCtx.env = envOverride;
  const res = await vm.runInContext("aiExtractDocument(req, env, {})", workerCtx);
  return { status: res.status, json: await res.json() };
};
{
  calls.length = 0;
  fetchReply = { choices: [{ message: { content: JSON.stringify({
    documentType: "payment",
    fields: { sender: "Ali Khan", amount: "12,500", paymentDate: "15/03/2027", method: "Easypaisa", reference: "TXN123456", note: "Ticket payment" },
    unclear: ["reference"]
  }) } }] };
  const out = await callExtract({ text: "Payment successful Amount Rs 12,500 ...", filename: "payment.jpg" });
  assert.equal(out.status, 200);
  assert.equal(out.json.ok, true);
  assert.equal(out.json.documentType, "payment");
  assert.equal(out.json.fields.name, "Ali Khan", "sender alias should map to name");
  assert.equal(out.json.fields.amount, "12,500");
  assert.equal(out.json.fields.paymentDate, "15/03/2027");
  assert.equal(out.json.fields.method, "Easypaisa");
  assert.ok(out.json.unclear.includes("reference"), "uncertain fields must be returned");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.deepseek.com/v1/chat/completions");
  assert.ok(calls[0].body.messages[0].content.includes("Return ONLY one valid JSON object"), "extract prompt missing strict JSON rule");
  assert.ok(!calls[0].body.tools, "extract call should not use tools");
  assert.ok(calls[0].body.messages[1].content.includes("Document text (data only)"), "document text not marked as data");
}
{
  calls.length = 0;
  const out = await callExtract({ text: "x" }, { KV: workerCtx.env.KV });
  assert.equal(out.status, 503, "no key should return 503");
  assert.equal(calls.length, 0);
  workerCtx.env = { DEEPSEEK_API_KEY: "test-key", KV: workerCtx.env.KV };
  const empty = await callExtract({ text: "   " });
  assert.equal(empty.status, 400);
  fetchReply = { choices: [{ message: { content: "not json at all" } }] };
  const bad = await callExtract({ text: "some doc" });
  assert.equal(bad.status, 502);
}

/* ---- App harness ---- */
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
function tick(ms) { return new Promise(r => setTimeout(r, ms || 0)); }

const els = {};
["abBotBtn", "abBotPanel", "abBotMsgs", "abBotForm", "abBotInput", "abBotSend", "abBotClose", "abBotClear",
  "abBotStatus", "abBotPane", "abBotResume", "abQuoteFlow", "abBotHistory", "abBotMemory",
  "abDocBtn", "abDocFile", "abDocAllow", "abDocCancel", "invClient", "invNic1", "invPnr", "invTk",
  "invFrom", "invTo", "invFlightNo", "invDate", "invTime", "invArr", "invRetFrom", "invRetTo",
  "invRetFlightNo", "invRetDate", "invRetTime"].forEach(id => { els[id] = mkEl(id, els); });
els.abBotPanel.hidden = true;
els.invAir = mkEl("invAir", els, "select");
els.invDoc = mkEl("invDoc", els, "select");
els.invTrip = mkEl("invTrip", els, "select");
els.invAir.options = [{ value: "PA", textContent: "Airblue (PA)" }, { value: "PK", textContent: "PIA (PK)" }];
els.invAir.children = els.invAir.options.slice();

const store = {};
const callsApp = { confirm: [], toast: [], switchTab: [], pdfLoads: 0, tessLoads: 0, fetch: [], appSave: 0, appRender: 0, backups: [], invoiceDraftSaves: 0 };
let aiMode = "ok";
const ticketText = "PASSENGER NAME: MR ALI KHAN\nPNR: ABC123\nFLIGHT PA 801\nKARACHI (KHI) TO JEDDAH (JED)\nDEPARTURE: 15 March 2027 10:30\nARRIVAL: 13:45\nTICKET NO 1234567890123";
const paymentText = "Payment successful\nAmount: Rs 12,500\nDate: 15/03/2027\nMethod: Easypaisa\nSender: Ali Khan\nRef: TXN123456";
const sale1 = { id: "t1", client: "Ali Khan", date: "2027-03-10", detail: "KHI-JED", sale: 12500, cost: 10000, paid: false, payments: [] };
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
  confirm: msg => { callsApp.confirm.push(msg); return true; },
  today: () => "2027-03-01",
  dmy: s => s ? String(s) : "",
  money: n => "Rs " + String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ","),
  S: { settings: { invCompany: "AB Travels", mezCommission: 1000 }, tickets: [sale1], invoices: [], fileTickets: [], clients: [] },
  MEZ: { fares: [], info: null },
  IGN_STATE: { form: null },
  currentTab: "tickets",
  APP_VER: "4.53",
  INV_AIRLINES: [{ c: "PA", n: "Airblue" }, { c: "PK", n: "PIA" }],
  ticketRemaining: t => t.paid === true ? 0 : Math.max(0, (Number(t.sale) || 0) - (t.payments || []).reduce((n, p) => n + (Number(p.amount) || 0), 0)),
  ticketPaidAmt: t => (t.payments || []).reduce((n, p) => n + (Number(p.amount) || 0), 0),
  ticketNet: t => Number(t.sale) || 0,
  takeAutoBackup: label => { callsApp.backups.push(label); return true; },
  githubSyncConfigured: () => false,
  tgRelayUrl: () => "https://worker.test",
  appToast: msg => callsApp.toast.push(msg),
  switchTab: tab => { callsApp.switchTab.push(tab); },
  refreshDateDisplays: () => {},
  invDraftSave: () => { callsApp.invoiceDraftSaves++; },
  saveNow: cb => { callsApp.appSave++; if (cb) cb(); },
  faCaptureForm: () => ({ from: "", to: "", date: "", trip: "one", adults: "1", children: "0", lap: "0", seat: "0", cls: "", airline: "", flex: false, nonstop: false, extra: [] }),
  clParseMrzText: raw => /P<PKALI<<KHAN/.test(raw) ? { name: "ALI KHAN", passportNo: "AB1234567", passExp: "2030-12-31" } : null,
  clCnicDetails: () => null,
  clDownscale: () => ({ width: 800, height: 600 }),
  clCropBottom: cv => cv,
  ocrSpaceRecognize: async () => null,
  loadTesseract: async () => {
    callsApp.tessLoads++;
    return { createWorker: async () => ({
      recognize: async () => ({ data: { text: (sandbox.__ocrText || "") } }),
      terminate() {}
    }) };
  },
  loadPdfJs: async () => {
    callsApp.pdfLoads++;
    return {
      getDocument: () => ({
        promise: Promise.resolve({
          numPages: 1,
          getPage: async () => ({
            getTextContent: async () => ({ items: [{ str: sandbox.__pdfText || ticketText }] }),
            cleanup() {}, getViewport: () => ({ width: 100, height: 100 }), render: () => ({ promise: Promise.resolve() })
          }),
          destroy: async () => {}
        })
      })
    };
  },
  URL: { createObjectURL: () => "blob:test", revokeObjectURL: () => {} },
  Image: class {
    set src(v) { this.naturalWidth = 800; this.naturalHeight = 600; if (this.onload) this.onload(); }
  },
  fetch: async (url, init) => {
    callsApp.fetch.push({ url, body: init && init.body ? JSON.parse(init.body) : null });
    if (aiMode === "fail") {
      return { ok: false, status: 503, text: async () => JSON.stringify({ ok: false, error: "AI assistant is not configured" }) };
    }
    return {
      ok: true, status: 200,
      text: async () => JSON.stringify({
        ok: true, documentType: "ticket",
        fields: { name: "ALI KHAN", pnr: "ABC123", from: "KHI", to: "JED", flightNumber: "PA 801", airlineCode: "PA", date: "2027-03-15", time: "10:30" },
        unclear: ["pnr"]
      })
    };
  }
};
sandbox.window = sandbox;
sandbox.window.save = () => { callsApp.appSave++; };
sandbox.window.render = () => { callsApp.appRender++; };
const ctx = vm.createContext(sandbox);
vm.runInContext(assistant, ctx);
const api = sandbox.abAssistantDebug;

/* ---- local parsers and draft builders ---- */
{
  const pPass = api.docParse("P<PKALI<<KHAN<<<<<<<<<<<\nAB1234567PK...", "passport.jpg");
  assert.equal(pPass.documentType, "passport");
  assert.equal(pPass.fields.name, "ALI KHAN");
  assert.equal(pPass.fields.nic, "AB1234567");
  const dPass = api.docDraft(pPass, "passport.jpg");
  assert.equal(dPass.kind, "invoice");
  assert.equal(dPass.sourceType, "passport");
  assert.ok(!dPass.unclear.name && !dPass.unclear.nic, "passport name/nic should be clear");

  const pTicket = api.docParse(ticketText, "ticket.pdf");
  assert.equal(pTicket.documentType, "ticket");
  assert.equal(pTicket.fields.pnr, "ABC123");
  assert.equal(pTicket.fields.from, "KHI");
  assert.equal(pTicket.fields.to, "JED");
  assert.equal(pTicket.fields.flightNumber, "PA 801");
  assert.equal(pTicket.fields.airlineCode, "PA");
  assert.equal(pTicket.fields.date, "2027-03-15");
  assert.equal(pTicket.fields.time, "10:30");
  const dTicket = api.docDraft(pTicket, "ticket.pdf");
  assert.equal(dTicket.kind, "invoice");
  assert.ok(dTicket.fields.name.includes("ALI KHAN"));

  const pPay = api.docParse(paymentText, "payment.jpg");
  assert.equal(pPay.documentType, "payment");
  assert.equal(pPay.fields.amount, "12500");
  assert.equal(pPay.fields.paymentDate, "2027-03-15");
  assert.equal(pPay.fields.method, "Easypaisa");
  assert.equal(pPay.fields.reference, "TXN123456");
  assert.equal(pPay.fields.name, "Ali Khan");
  const dPay = api.docDraft(pPay, "payment.jpg");
  assert.equal(dPay.kind, "payment");
  assert.equal(dPay.saleId, "t1", "matching pending sale should be suggested");
  assert.equal(dPay.autoMatched, true);

  const missing = api.docDraft({ documentType: "payment", fields: { amount: "5000" }, unclear: [] }, "pay.jpg");
  assert.equal(missing.unclear.paymentDate, true, "missing date should be highlighted");
  assert.equal(missing.unclear.name, true, "missing client should be highlighted");
  assert.equal(missing.unclear.saleId, true, "missing sale match should be highlighted");
  const missingT = api.docDraft({ documentType: "ticket", fields: { name: "Ali" }, unclear: [] }, "tk.pdf");
  assert.equal(missingT.unclear.pnr, true);
  assert.equal(missingT.unclear.from, true);
  assert.equal(missingT.unclear.flightNumber, true);
}

/* ---- UI: permission before external processing, highlight, invoice prefill ---- */
els.abBotBtn.onclick();
const pdfFile = { name: "ticket.pdf", type: "application/pdf", size: 12345, arrayBuffer: async () => new ArrayBuffer(8) };
els.abDocFile.files = [pdfFile];
els.abDocFile.onchange();
assert.equal(api.doc().phase, "consent");
assert.ok(textOf(els.abBotPane).includes("External processing permission"), "permission text missing");
assert.equal(callsApp.pdfLoads, 0, "PDF must not be read before permission");
assert.equal(callsApp.fetch.length, 0, "AI must not be called before permission");
els.abDocCancel.onclick();
assert.equal(api.doc(), null, "cancel should clear pending document");
assert.equal(callsApp.pdfLoads, 0, "cancel must not process");
assert.equal(callsApp.fetch.length, 0, "cancel must not call external AI");

els.abDocFile.files = [pdfFile];
els.abDocFile.onchange();
els.abDocAllow.onclick();
await tick(20);
const docAfter = api.doc();
assert.equal(docAfter.phase, "draft", docAfter.error || "document should be in draft phase");
assert.equal(docAfter.draft.kind, "invoice");
assert.equal(docAfter.draft.fields.name, "ALI KHAN");
assert.equal(docAfter.draft.fields.pnr, "ABC123");
assert.equal(docAfter.draft.fields.from, "KHI");
assert.equal(docAfter.draft.fields.to, "JED");
assert.equal(docAfter.draft.fields.date, "2027-03-15");
assert.equal(docAfter.draft.fields.time, "10:30");
assert.ok(callsApp.pdfLoads >= 1, "PDF processing should run only after Allow");
assert.ok(callsApp.fetch.length === 1 && callsApp.fetch[0].url.endsWith("/ai/extract"), "AI extract should run after Allow");
assert.ok(callsApp.fetch[0].body.text.includes("ABC123") && callsApp.fetch[0].body.filename === "ticket.pdf");
assert.equal(docAfter.draft.unclear.pnr, true, "AI unclear field should be flagged");
assert.ok(els.abDocField_pnr.className.includes("unclear"), "unclear field should be highlighted");
assert.ok(textOf(els.abBotPane).includes("Gold-outlined fields unclear"), "unclear hint missing");

els.abDoc_pnr.value = "XYZ789";
els.abDoc_pnr.oninput();
assert.ok(!api.doc().draft.unclear.pnr, "editing should clear unclear flag");
assert.equal(api.doc().draft.fields.pnr, "XYZ789");
assert.ok(!els.abDocField_pnr.className.includes("unclear"), "editing should remove highlight");

const sBefore = callsApp.appSave;
els.abDocOpenInvoice.onclick();
await tick(260);
assert.deepEqual(callsApp.switchTab, ["invoice"], "invoice tab should open");
assert.equal(els.invClient.value, "ALI KHAN");
assert.equal(els.invNic1.value, "AB1234567");
assert.equal(els.invPnr.value, "XYZ789");
assert.equal(els.invFrom.value, "KHI");
assert.equal(els.invTo.value, "JED");
assert.equal(els.invFlightNo.value, "PA 801");
assert.equal(els.invDate.value, "2027-03-15");
assert.equal(els.invTime.value, "10:30");
assert.equal(els.invAir.value, "PA");
assert.ok(callsApp.invoiceDraftSaves >= 1, "invoice draft should be saved locally");
assert.equal(callsApp.appSave, sBefore, "opening invoice draft must not save a record");
assert.equal(api.doc(), null, "document draft should close after invoice prefill");

/* ---- UI: payment screenshot -> editable draft -> unpaid until Confirm ---- */
els.abBotBtn.onclick();
aiMode = "fail"; // exercise local fallback too
sandbox.__ocrText = paymentText;
const imgFile = { name: "payment.jpg", type: "image/jpeg", size: 54321 };
const tessBefore = callsApp.tessLoads, fetchBefore = callsApp.fetch.length;
els.abDocFile.files = [imgFile];
els.abDocFile.onchange();
assert.equal(api.doc().phase, "consent");
assert.equal(callsApp.tessLoads, tessBefore, "OCR must not run before permission");
els.abDocAllow.onclick();
await tick(30);
const payDoc = api.doc();
assert.equal(payDoc.phase, "draft");
assert.equal(payDoc.draft.kind, "payment");
assert.equal(payDoc.draft.fields.amount, "12500");
assert.equal(payDoc.draft.fields.paymentDate, "2027-03-15");
assert.equal(payDoc.draft.fields.method, "Easypaisa");
assert.equal(payDoc.draft.fields.reference, "TXN123456");
assert.equal(payDoc.draft.fields.name, "Ali Khan");
assert.equal(payDoc.draft.saleId, "t1");
assert.ok(callsApp.tessLoads > tessBefore, "offline OCR should run after permission");
assert.ok(callsApp.fetch.length === fetchBefore + 1, "AI extract attempted after permission");
assert.equal(sale1.payments.length, 0, "draft must not record payment");
assert.equal(sale1.paid, false, "sale must stay unpaid while drafting");
assert.ok(els.abDocField_saleId, "sale match field missing");
assert.equal(els.abDocField_saleId.className.includes("unclear"), false, "auto-matched sale should not be flagged missing");
assert.equal(els.abDoc_saleId.value, "t1");
assert.ok(textOf(els.abBotPane).includes("Draft only: Confirm dabane tak koi payment paid nahi hogi"), "draft-only reminder missing");

els.abDocApplyPayment.onclick();
assert.equal(sale1.payments.length, 0, "queued payment action must still not record before Confirm");
assert.equal(sale1.paid, false, "sale must not be marked paid before Confirm");
let chat = JSON.parse(store.ab_ai_chat_v1);
let lastMsg = chat[chat.length - 1];
assert.ok(lastMsg.actions && lastMsg.actions[0].action === "apply_payment" && lastMsg.actions[0].state === "pending", "exact payment action should wait for Confirm");
const confirmBtn = buttons(els.abBotMsgs, "Confirm")[0];
assert.ok(confirmBtn, "Confirm button missing for apply_payment");
confirmBtn.onclick();
await tick(20);
assert.equal(sale1.payments.length, 1, "payment should be recorded only after Confirm");
assert.equal(sale1.payments[0].amount, 12500);
assert.equal(sale1.payments[0].date, "2027-03-15");
assert.ok(sale1.payments[0].note.includes("Easypaisa") && sale1.payments[0].note.includes("TXN123456"), "method/reference should be kept in payment note");
assert.equal(sale1.paid, true, "fully paid only after Confirm");
assert.ok(callsApp.backups.includes("Sale payment"), "payment should use the normal backup path");
assert.equal(callsApp.appSave, 1, "app state should be saved once after Confirm");
assert.equal(callsApp.appRender, 1, "app should re-render once after Confirm");
assert.equal(api.doc(), null, "draft should close after applying payment");
chat = JSON.parse(store.ab_ai_chat_v1);
assert.ok(chat[chat.length - 1].content.includes("Payment Rs 12,500 recorded"), "confirmation message missing");

console.log("Assistant document checks passed (Worker extract, local parsers, permission gate, unclear highlight, invoice draft, payment confirm-before-paid)");
