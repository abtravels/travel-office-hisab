/* v4.25: worker /notify — Telegram fail + Discord ok ho to ok:false (app retry kare),
   aur tg_only retry par Discord dobara nahi jata.
   Run: node tests/telegram_worker_ok_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const worker = fs.readFileSync(new URL("../pricebot-worker.js", import.meta.url), "utf8");
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const src = worker.slice(worker.indexOf("async function notifyRelay("), worker.indexOf("\nfunction page("));
assert.ok(src.includes("const tgOk = failed.length === 0"), "notifyRelay tgOk missing");
assert.ok(html.includes("const tgOk = failed.length === 0"), "deployed bundle lacks the worker tgOk fix");

function make(opts) {
  opts = opts || {};
  const state = { tg: 0, discord: 0, tgFail: !!opts.tgFail };
  const ctx = vm.createContext({
    NOTIFY_RATE: 120,
    state,
    jres(obj, status) { return { status: status, obj: obj }; },
    async secretEqual() { return false; },
    notifyOriginOk() { return true; },
    discordWebhookUrl(v) { return String(v || "").trim(); },
    async allowedChats() { return ["507"]; },
    async send() { state.tg++; if (state.tgFail) throw new Error("The operation was aborted due to timeout"); },
    async discordSend() { state.discord++; }
  });
  vm.runInContext(src, ctx);
  const env = {
    TELEGRAM_BOT_TOKEN: opts.token === false ? undefined : "TOKEN",
    DISCORD_WEBHOOK: opts.discord === false ? "" : "https://discord.com/api/webhooks/123/abc",
    KV: { async get() { return "0"; }, async put() {} }
  };
  const request = function(body) {
    return { method: "POST", headers: { get: function() { return ""; } }, async json() { return body; } };
  };
  async function notify(body) {
    ctx.env = env; ctx.req = request(body);
    return vm.runInContext("notifyRelay(req, env, {})", ctx);
  }
  return { notify, state };
}

/* Telegram fail, Discord ok → ok:false (502) taake app failed chats dobara bheje */
const h = make({ tgFail: true });
const first = await h.notify({ title: "QA", text: "qa sale", chats: ["507"] });
assert.equal(first.obj.ok, false, "Telegram fail ke baad bhi worker ok:true kehta he");
assert.equal(first.status, 502, "Telegram fail par 502 nahi");
assert.deepEqual(Array.from(first.obj.failed), ["507"]);
assert.equal(first.obj.discord.ok, true, "Discord delivery not reported");
assert.equal(h.state.discord, 1, "Discord pehli koshish mein bhej diya");

/* Telegram retry (tg_only) ab kamyab → ok:true, Discord dobara nahi */
h.state.tgFail = false;
const retry = await h.notify({ title: "QA", text: "qa sale", chats: ["507"], tg_only: true });
assert.equal(retry.obj.ok, true, "Telegram retry success did not clear ok");
assert.equal(retry.status, 200);
assert.equal(h.state.discord, 1, "tg_only retry ne Discord dobara bhej diya");
assert.equal(h.state.tg, 2, "Telegram attempts unexpected");

/* Discord-only worker: Telegram token nahi to ok:true jab Discord chala jaye */
const d = make({ token: false });
const donly = await d.notify({ title: "QA", text: "qa sale", chats: [] });
assert.equal(donly.obj.ok, true, "Discord-only worker reports failure");
assert.equal(d.state.discord, 1);

/* v4.26: Telegram lamba ho (15-40s / timeout) to bhi Discord us ka intezar na kare —
   dono ek saath jate hain, warna Discord late/missing lagta tha. */
assert.ok(src.includes("const tgJob = (async () => {"), "Telegram job wrapper missing");
assert.ok(src.indexOf("if (discordUrl && !body.tg_only) {") < src.indexOf("await tgJob;"),
  "Discord is still blocked behind Telegram");
assert.ok(html.includes("const tgJob = (async () => {"), "deployed bundle lacks the parallel notify fix");
{
  let releaseTg = null;
  const seen = [];
  const pctx = vm.createContext({
    NOTIFY_RATE: 120,
    jres(obj, status) { return { status: status, obj: obj }; },
    async secretEqual() { return false; },
    notifyOriginOk() { return true; },
    discordWebhookUrl(v) { return String(v || "").trim(); },
    async allowedChats() { return ["507635993"]; },
    send() { return new Promise(function(res){ releaseTg = res; }); },
    async discordSend() { seen.push("discord"); }
  });
  vm.runInContext(src, pctx);
  pctx.env = {
    TELEGRAM_BOT_TOKEN: "TOKEN",
    DISCORD_WEBHOOK: "https://discord.com/api/webhooks/123/abc",
    KV: { async get() { return "0"; }, async put() {} }
  };
  pctx.req = { method: "POST", headers: { get: function() { return ""; } },
    async json() { return { title: "QA", text: "qa sale", chats: [] }; } };
  const pending = vm.runInContext("notifyRelay(req, env, {})", pctx);
  await new Promise(function(r){ setTimeout(r, 10); });
  assert.deepEqual(seen, ["discord"], "Discord waits for Telegram before sending");
  assert.ok(typeof releaseTg === "function", "Telegram send was not started");
  releaseTg();
  const done = await pending;
  assert.equal(done.obj.ok, true, "parallel notify should still succeed");
}

console.log("Worker notify ok semantics checks passed (Telegram fail → ok:false, tg_only skips Discord)");
