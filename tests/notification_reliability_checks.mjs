/* v4.11: notification reliability — clearer relay errors, Discord status, worker fixes.
   Run: node tests/notification_reliability_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const worker = fs.readFileSync(new URL("../pricebot-worker.js", import.meta.url), "utf8");

/* ---- app wiring ---- */
assert.ok(html.includes('id="setTgDiscord"'), "Discord webhook input missing in Settings");
assert.ok(html.includes("tgDiscordUrl()"), "Discord webhook helper missing");
assert.ok(html.includes("if(discord) body.discord = discord;"), "Discord webhook is not sent to relay");
assert.ok(html.includes("tgResultSummary(S.settings && S.settings.tgLastInfo)"), "test result does not show Telegram/Discord detail");
assert.ok(html.includes("tgMark(true, \"\", _tgLastResp)"), "successful result details are not stored");

/* ---- clearer relay error mapping ---- */
const relaySrc = html.slice(html.indexOf("function tgWhyText("), html.indexOf("function tgResultSummary("))
  + "\n" + html.slice(html.indexOf("function tgResultSummary("), html.indexOf("function tgLastHTML("))
  + "\n" + html.slice(html.indexOf("var _tgLastResp = null;"), html.indexOf("function tgPostOnce("));
const ctx = vm.createContext({});
vm.runInContext(relaySrc, ctx);
assert.ok(ctx.tgRelayWhy({ status: 400 }, JSON.stringify({ ok: false, error: "no_chats" })).includes("allowed chat"),
  "no_chats error is not explained");
assert.ok(ctx.tgRelayWhy({ status: 500 }, JSON.stringify({ ok: false, error: "no_token" })).includes("token"),
  "no_token error is not explained");
assert.ok(ctx.tgRelayWhy({ status: 403 }, JSON.stringify({ ok: false, error: "origin" })).includes("origin"),
  "origin error is not explained");
assert.equal(ctx.tgRelayWhy({ status: 200 }, JSON.stringify({ ok: true })), "", "ok response should not be an error");
assert.ok(ctx.tgRelayWhy({ status: 200 }, JSON.stringify({ ok: false, sent: [], failed: [], errors: [], discord: { ok: false, error: "Discord HTTP 401" } })).includes("Discord HTTP 401"),
  "Discord error is swallowed");
const sum = ctx.tgResultSummary({ sent: ["1"], failed: ["2"], errors: ["Telegram sendMessage failed"], discord: { ok: false, error: "Discord HTTP 401" } });
assert.ok(sum.includes("Telegram: 1 sent, 1 failed"), "Telegram result summary missing");
assert.ok(sum.includes("Discord: ✗ Discord HTTP 401"), "Discord result summary missing");
assert.ok(ctx.tgResultSummary({ sent: ["1"], failed: [], errors: [], discord: { ok: true } }).includes("Discord: ✓"),
  "Discord success summary missing");

/* ---- worker: Discord URL validation + explicit chats not silently dropped ---- */
const urlSrc = worker.slice(worker.indexOf("function discordWebhookUrl("), worker.indexOf("async function discordSend("));
const wctx = vm.createContext({ String });
vm.runInContext(urlSrc, wctx);
assert.ok(wctx.discordWebhookUrl("https://discord.com/api/webhooks/123456789/abc-DEF_123").startsWith("https://discord.com/api/webhooks/"),
  "valid Discord webhook rejected");
assert.equal(wctx.discordWebhookUrl("https://evil.example/api/webhooks/1/x"), "", "non-Discord URL accepted");
assert.equal(wctx.discordWebhookUrl("javascript:alert(1)"), "", "javascript URL accepted");
assert.ok(worker.includes("discordWebhookUrl(env.DISCORD_WEBHOOK) || discordWebhookUrl(body.discord)"),
  "worker does not fall back to the app-provided Discord webhook");
assert.ok(worker.includes("discordSend(env, \"<b>\" + title + \"</b>\\n\" + text, discordUrl)"),
  "worker does not pass the resolved Discord URL");
assert.ok(!/chats = \[\.\.\.new Set\(chats\)\]\.filter\(c => allowed\.includes\(c\)\)/.test(worker),
  "worker still drops explicit chat IDs not present in KV allowlist");
assert.ok(worker.includes("if (!chats.length) chats = await allowedChats(env);"), "worker no longer falls back to allowed team chats");
assert.ok(worker.includes("allowed_mentions: { parse: [] }"), "Discord payload should suppress mass mentions");
assert.ok(worker.includes("if (!env.TELEGRAM_BOT_TOKEN && !discordUrl)"), "worker does not accept Discord-only configuration");
assert.ok(worker.includes("if (env.TELEGRAM_BOT_TOKEN) {"), "Telegram send is not guarded when the token is missing");
assert.ok(worker.includes("Discord webhook:"), "worker status page does not show Discord config state");

/* ---- v4.25: Telegram fail ho to ok:false, retry Telegram-only (Discord duplicate nahi) ---- */
assert.ok(worker.includes("const tgOk = failed.length === 0 && (sent.length > 0 || !env.TELEGRAM_BOT_TOKEN || chats.length === 0);"),
  "worker still reports ok when Telegram chats failed");
assert.ok(worker.includes("const okAll = tgOk && (sent.length > 0 || !!(discord && discord.ok));"),
  "worker ok no longer requires Telegram delivery when Telegram is configured");
assert.ok(worker.includes("if (discordUrl && !body.tg_only) {"), "worker resends Discord on a Telegram retry");
assert.ok(html.includes("chats:e.failed, tg_only:true"), "app retry is not marked Telegram-only");
assert.ok(html.includes("if(j && j.ok === true && !(Array.isArray(j.failed) && j.failed.length)) return \"\";"),
  "app still trusts ok:true with failed chats");

console.log("Notification reliability checks passed (relay errors, Discord detail, worker URL validation, explicit chats)");
