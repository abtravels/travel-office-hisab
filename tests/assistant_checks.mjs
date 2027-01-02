/* v4.41: AB Assistant — bottom-left bubble, in-app chat, Worker /ai/chat (AI key server-side, live Meezab search tool). */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../app/base.css", import.meta.url), "utf8");
const shell = fs.readFileSync(new URL("../app/shell.html", import.meta.url), "utf8");
const assistant = fs.readFileSync(new URL("../app/assistant.js", import.meta.url), "utf8");
const workerSrc = fs.readFileSync(new URL("../pricebot-worker.js", import.meta.url), "utf8");

/* ---- UI wiring ---- */
assert.ok(html.includes('id="abBotBtn"') && html.includes('id="abBotPanel"') && html.includes('id="abBotMsgs"')
  && html.includes('id="abBotForm"') && html.includes('id="abBotInput"'), "assistant bubble/panel markup missing from deployed app");
assert.ok(css.includes("#abBotBtn{position:fixed") && css.includes("left:18px") && css.includes("bottom:18px"),
  "assistant bubble is not fixed at bottom-left");
assert.ok(/@media \(max-width: 860px\)\{[\s\S]*?#abBotBtn\{bottom:78px/.test(css), "mobile bubble does not clear the bottom nav");
assert.ok(assistant.includes('tgRelayUrl() + "/ai/chat"'), "assistant does not call the Worker /ai/chat endpoint");
assert.ok(assistant.includes('localStorage.getItem(KEY)') && assistant.includes('localStorage.setItem(KEY'), "chat history is not kept on the device");
assert.ok(assistant.includes("AI assistant is not configured yet") && assistant.includes("DEEPSEEK_API_KEY"), "missing-key message not explained in app");
assert.ok(!assistant.includes("apiKey") && !assistant.includes("Bearer "), "assistant UI must never hold an AI key");
assert.ok(shell.indexOf('id="abBotBtn"') < shell.indexOf("// @app"), "assistant markup must exist before app scripts run");

/* ---- Worker endpoint + provider selection ---- */
assert.ok(workerSrc.includes('if (path === "/ai/chat") return aiChat(request, env, hdrs);'), "/ai/chat route missing");
for (const k of ["AI_API_KEY", "AI_GATEWAY_API_KEY", "VERCEL_API_KEY", "DEEPSEEK_API_KEY", "OPENAI_API_KEY", "GEMINI_API_KEY"]) {
  assert.ok(workerSrc.includes(k), k + " not supported by worker");
}
assert.ok(workerSrc.includes("function aiExecTool(") && workerSrc.includes('name: "search_fares"'), "live fare search tool missing");
assert.ok(workerSrc.includes('"prepare_quote"') && workerSrc.includes("function aiCleanQuoteFare("), "one-command quote action missing");
assert.ok(workerSrc.includes('if (!notifyOriginOk(env, request)) return jres({ error: "origin" }, 403, hdrs);'), "assistant endpoint is not origin-protected");
assert.ok(workerSrc.includes("AI_RATE") && workerSrc.includes("Too many assistant messages this hour"), "assistant rate limit missing");
assert.ok(workerSrc.includes("Never ask for or reveal secrets"), "system prompt does not protect secrets");
assert.ok(workerSrc.includes('name: "app_action"') && workerSrc.includes("aiSanitizeAppAction"), "Phase 1 app_action tool missing");
assert.ok(assistant.includes("function runAction(") && assistant.includes('a.action === "prefill_invoice"') && assistant.includes('a.action === "prefill_sale"')
  && assistant.includes('a.action === "prefill_tracker"') && assistant.includes('a.action === "prefill_fare_search"')
  && assistant.includes('a.action === "save_quote_to_files"') && assistant.includes('a.action === "whatsapp_draft"'), "app action executor missing");
assert.ok(assistant.includes("function abAssistantContext(") && assistant.includes("abAssistantContext(msg, { accounts: acctCtx })") && assistant.includes("context:aiCtx"), "app snapshot context not sent");
assert.ok(assistant.includes("Confirm") && assistant.includes("bConf.onclick = function(){ runAction(msg, a); }"), "actions are not gated behind a Confirm button");
assert.ok(!assistant.includes("saveNow(") || assistant.includes("if(typeof githubSyncConfigured === \"function\" && githubSyncConfigured() && typeof saveNow === \"function\")"), "save only after confirm + sync guard");
assert.ok(css.includes(".ab-bot-action") && css.includes(".ab-bot-action-head"), "action card styles missing");
assert.ok(assistant.includes("Last Meezab search") && assistant.includes("Price Lookup form:") && assistant.includes("Saved clients (name, phone)"),
  "smart screen context (last fares / forms / client directory) missing");
assert.ok(assistant.includes("function findClient(") && assistant.includes('setVal("invNic1", cli.nic)') && assistant.includes('setVal("tkPhone", cli2.phone)'),
  "saved client auto-fill for invoice NIC / sale phone missing");
assert.ok(workerSrc.includes("Last Meezab search results") && workerSrc.includes("1:20 wali flight"), "system prompt does not teach flight reference resolution");
assert.ok(workerSrc.includes(".slice(0, 8000)"), "context limit not raised for screen context");

/* ---- Behaviour with a stubbed AI provider (no real network / portal calls) ---- */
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
const callChat = async (body, envOverride) => {
  context.req = req(body);
  if (envOverride) context.env = envOverride;
  const res = await vm.runInContext("aiChat(req, env, {})", context);
  return { status: res.status, json: await res.json() };
};

/* No key -> clear 503, never calls provider. */
{
  calls.length = 0;
  const out = await callChat({ messages: [{ role: "user", content: "hi" }] }, { KV: context.env.KV });
  assert.equal(out.status, 503);
  assert.match(out.json.error, /DEEPSEEK_API_KEY/);
  assert.equal(calls.length, 0, "no provider call without a key");
  context.env = { DEEPSEEK_API_KEY: "test-key", KV: context.env.KV };
}

/* Normal chat reply. */
{
  calls.length = 0;
  fetchReply = { choices: [{ message: { content: "Assalam-o-Alaikum! How can I help?" } }] };
  const out = await callChat({ messages: [{ role: "user", content: "hello" }] });
  assert.equal(out.status, 200);
  assert.equal(out.json.ok, true);
  assert.equal(out.json.reply, "Assalam-o-Alaikum! How can I help?");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.deepseek.com/v1/chat/completions");
  assert.equal(calls[0].body.model, "deepseek-chat");
  assert.equal(calls[0].body.messages[0].role, "system");
  assert.ok(calls[0].body.messages[0].content.includes("AB Travels"));
  assert.equal(calls[0].body.tools[0].function.name, "search_fares");
}

/* Vercel AI Gateway / Token Pass key: base URL + featured model default. */
{
  calls.length = 0;
  fetchReply = { choices: [{ message: { content: "Gateway reply" } }] };
  const out = await callChat({ messages: [{ role: "user", content: "hello" }] }, { AI_GATEWAY_API_KEY: "gw-test-key", KV: kvStoreEnv() });
  assert.equal(out.status, 200);
  assert.equal(out.json.reply, "Gateway reply");
  assert.equal(calls[0].url, "https://ai-gateway.vercel.sh/v1/chat/completions");
  assert.equal(calls[0].body.model, "deepseek/deepseek-v4.1-flash-1214");
  assert.equal(calls[0].headers.Authorization, "Bearer gw-test-key");
  context.env = { DEEPSEEK_API_KEY: "test-key", KV: kvStoreEnv() };
}
function kvStoreEnv() {
  return { get: async (k) => kvStore.has(k) ? kvStore.get(k) : null, put: async (k, v) => { kvStore.set(k, v); } };
}

/* Tool calling: model asks for live fares -> worker runs Meezab tool (stubbed) -> model answers. */
{
  calls.length = 0;
  let toolPayload = null;
  context.mezRunSearch = async (env, q) => {
    toolPayload = q;
    return { total: 12, complete: true, fares: [
      { amount: 185000, currency: "PKR", airline: "Saudia", airline_code: "SV", stops: 1, duration_min: 600 },
      { amount: 170000, currency: "PKR", airline: "Airblue", airline_code: "PA", stops: 0, duration_min: 540 }
    ] };
  };
  let turn = 0;
  fetchReply = () => {
    turn++;
    if (turn === 1) return { choices: [{ message: { content: null, tool_calls: [{ id: "call_1", type: "function", function: { name: "search_fares", arguments: JSON.stringify({ origin: "KHI", destination: "JED", departure_date: "2027-02-10", adults: 2 }) } }] } }] };
    return { choices: [{ message: { content: "Cheapest is PKR 170,000 (Airblue, non-stop)." } }] };
  };
  const out = await callChat({ messages: [{ role: "user", content: "KHI se JED 10 Feb 2027, 2 adults" }] });
  assert.equal(out.status, 200);
  assert.equal(out.json.reply, "Cheapest is PKR 170,000 (Airblue, non-stop).");
  assert.equal(calls.length, 2, "tool round-trip did not happen");
  assert.equal(toolPayload.origin, "KHI");
  assert.equal(toolPayload.destination, "JED");
  assert.equal(toolPayload.adults, 2);
  assert.equal(toolPayload.trip_type, "oneway");
  const toolMsg = calls[1].body.messages.find((m) => m.role === "tool");
  assert.ok(toolMsg, "tool result not sent back to the model");
  assert.ok(toolMsg.content.includes("170000") && toolMsg.content.includes("Airblue"), "tool result lacks fares");
  const summary = JSON.parse(toolMsg.content);
  assert.equal(summary.fares[0].amount, 170000, "fares not sorted cheapest first");
}

/* Phase 1: app_action tool -> queued actions returned to app (nothing executed in Worker). */
{
  calls.length = 0;
  let turn = 0;
  fetchReply = () => {
    turn++;
    if (turn === 1) return { choices: [{ message: { content: null, tool_calls: [{ id: "call_a1", type: "function", function: { name: "app_action", arguments: JSON.stringify({ action: "prefill_invoice", data: { client: "Ali Khan", pnr: "ABC123", from: "KHI", to: "JED", price: 185000, airline: "SV" } }) } }] } }] };
    return { choices: [{ message: { content: "Invoice form is ready below — review and confirm." } }] };
  };
  const out = await callChat({ messages: [{ role: "user", content: "Make an invoice for Ali Khan KHI-JED PKR 185000" }], context: "Saved invoices: 3; Clients: 7" });
  assert.equal(out.status, 200);
  assert.equal(out.json.reply, "Invoice form is ready below — review and confirm.");
  assert.ok(Array.isArray(out.json.actions) && out.json.actions.length === 1, "prepared action not returned to the app");
  assert.equal(out.json.actions[0].action, "prefill_invoice");
  assert.equal(out.json.actions[0].data.client, "Ali Khan");
  assert.equal(out.json.actions[0].data.pnr, "ABC123");
  assert.ok(calls[0].body.messages[0].content.includes("Clients: 7"), "app snapshot context not sent to model");
  assert.ok(calls[0].body.messages[0].content.includes("Last Meezab search results"), "system prompt lacks screen-context rules");
  const toolMsg = calls[1].body.messages.find((m) => m.role === "tool");
  assert.ok(toolMsg && toolMsg.content.includes("queued_for_user_confirmation"), "tool result should tell the model it awaits confirmation");
}

/* Invalid/unknown action rejected; no side effect actions returned. */
{
  calls.length = 0;
  let turn = 0;
  fetchReply = () => {
    turn++;
    if (turn === 1) return { choices: [{ message: { content: null, tool_calls: [{ id: "call_a2", type: "function", function: { name: "app_action", arguments: JSON.stringify({ action: "delete_everything", data: { x: 1 } }) } }] } }] };
    return { choices: [{ message: { content: "I cannot do that." } }] };
  };
  const out = await callChat({ messages: [{ role: "user", content: "delete all" }] });
  assert.equal(out.status, 200);
  assert.equal(out.json.actions, undefined, "invalid action must not be returned");
  const toolMsg = calls[1].body.messages.find((m) => m.role === "tool");
  assert.ok(toolMsg && toolMsg.content.includes("Invalid or unsupported app action"), "invalid action not rejected");
}

/* Origin protection + validation. */
{
  context.req = new Request("https://worker.test/ai/chat", { method: "POST", headers: { "Origin": "https://evil.example", "Content-Type": "application/json" }, body: JSON.stringify({ messages: [{ role: "user", content: "hi" }] }) });
  const res = await vm.runInContext("aiChat(req, env, {})", context);
  assert.equal(res.status, 403);
  const bad = await callChat({ messages: [] });
  assert.equal(bad.status, 400);
}

console.log("AB Assistant checks passed (bubble/panel, Worker /ai/chat, provider keys, rate limit, live fare tool round-trip)");
