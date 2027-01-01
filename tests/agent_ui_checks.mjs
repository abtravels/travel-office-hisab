/* v4.46: PC Agent tab in app — status, search form, queue + poll results, save note to Ticket Files, history. */
import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const src = fs.readFileSync(new URL("../app/agent-ui.js", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../app/base.css", import.meta.url), "utf8");
const nav = fs.readFileSync(new URL("../app/navigation.js", import.meta.url), "utf8");
const shell = fs.readFileSync(new URL("../app/shell.html", import.meta.url), "utf8");

assert.ok(shell.includes('data-tab="agent"') && shell.includes('>PC Agent</span>'), "PC Agent nav tab missing");
assert.ok(nav.includes('else if(currentTab==="agent") app.innerHTML = viewAgent();'), "agent tab not rendered");
assert.ok(nav.includes('if(currentTab === "agent" && typeof agentBind === "function") agentBind();'), "agent bind not called");
assert.ok(nav.includes('if(k !== "agent" && typeof agentOnHide === "function") agentOnHide();'), "agent timers not cleared on tab change");
assert.ok(html.includes('data-tab="agent"') && html.includes("function viewAgent(") && html.includes("function agentBind("), "deployed bundle lacks agent UI");

assert.ok(src.includes('tgRelayUrl() + "/agent/status"'), "status endpoint missing");
assert.ok(src.includes('tgRelayUrl() + "/agent/enqueue"'), "enqueue endpoint missing");
assert.ok(src.includes('tgRelayUrl() + "/agent/result?id="'), "result polling endpoint missing");
assert.ok(src.includes("Search with PC Agent") && src.includes("agtSiteMeezab") && src.includes("agtSiteSasta"), "search form/sites missing");
assert.ok(src.includes("agtSchedulePoll") && src.includes("2500"), "result polling missing");
assert.ok(src.includes("localStorage.getItem(AGT_STORE)") && src.includes("localStorage.setItem(AGT_STORE"), "history not saved locally");
assert.ok(src.includes("fileAddLinkNote(") && src.includes("data-agt-save"), "save offer note to Ticket Files missing");
assert.ok(src.includes("From and To need 3-letter airport codes") && src.includes("Tick at least one site"), "client validation missing");
assert.ok(src.includes("results appear here") && src.includes("PC Agent"), "usage note missing");
assert.ok(src.includes("[data-agt-view]") && src.includes("agtSetTaskDone"), "history view / result handling missing");
assert.ok(css.includes(".agt-badge.on") && css.includes(".agt-progress") && css.includes("prefers-reduced-motion"), "agent styles/motion guard missing");
assert.ok(!src.includes("X-Agent-Key") && !/localStorage[^;]*agentKey/i.test(src), "app UI must never hold the PC agent key");

console.log("PC Agent UI checks passed (nav tab, status, enqueue, poll results, history, save note, no agent key in app)");
