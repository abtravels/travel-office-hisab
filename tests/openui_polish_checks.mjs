/* v4.27: UI polish from OpenUI references — custom prompt dialog for sale
   actions, sheet handle drag + focus return, trend chart scrub, toast stacking.
   Run: node tests/openui_polish_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const app = (f) => fs.readFileSync(new URL("../app/" + f, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const shared = app("shared.js");
const accounting = app("accounting.js");
const events = app("events.js");
const officeUi = app("office-ui.js");
const dashboard = app("dashboard.js");
const workspace = app("workspace.css");

/* ---- 1. appPrompt: native prompt() ki jagah app ka apna dialog ---- */
assert.ok(shared.includes("function appPrompt("), "appPrompt helper missing");
assert.ok(shared.includes('window.showAppPrompt = appPrompt'), "appPrompt not exposed");
assert.ok(shared.includes('kind:"prompt"'), "prompt dialog kind missing");
assert.ok(shared.includes('appDialogInput'), "prompt input missing");
assert.ok(shared.includes('close(kind === "prompt" ? null : false)'), "prompt cancel must resolve null");

const pay = accounting.slice(accounting.indexOf("async function receiveTicketPayment"), accounting.indexOf("function receiptOffer"));
assert.ok(pay.startsWith("async function receiveTicketPayment"), "payment handler is not async");
assert.ok(pay.includes("await appPrompt("), "payment does not use appPrompt");
assert.ok(!/\bprompt\(/.test(pay), "payment still uses native prompt");

assert.ok(accounting.includes("async function askRupees("), "askRupees is not async");
assert.ok(accounting.includes("async function askPayDate("), "askPayDate is not async");
const refund = accounting.slice(accounting.indexOf("async function refundStart"), accounting.indexOf("function refundRemove"));
assert.ok(refund.includes("await askRupees(") && refund.includes("await askPayDate("), "refund flow not awaiting the prompts");
assert.ok(accounting.includes("async function refundSupReceive(") && accounting.includes("async function refundCliGive("), "refund payouts are not async");
const detail = accounting.slice(accounting.indexOf('add("Detail"'), accounting.indexOf('add("Date"'));
assert.ok(detail.includes("await appPrompt("), "sale detail edit does not use appPrompt");

const del = events.slice(events.indexOf("app.querySelectorAll(\".del[data-type='ticket']\")"), events.indexOf('app.querySelectorAll(".tk-datedit")'));
assert.ok(del.startsWith("app.querySelectorAll(\".del[data-type='ticket']\").forEach(function(b){\n    b.onclick = async function(){"), "ticket delete handler is not async");
assert.ok(del.includes("await appConfirm("), "ticket delete does not use appConfirm");
assert.ok(!/\bconfirm\(/.test(del), "ticket delete still uses native confirm");
const datedit = events.slice(events.indexOf('app.querySelectorAll(".tk-datedit")'), events.indexOf('app.querySelectorAll(".tk-inv")'));
assert.ok(datedit.includes("await appPrompt("), "ticket date edit does not use appPrompt");

/* ---- 2. sheets: drag handle, modal semantics, focus trap + return ---- */
const rowSheet = accounting.slice(accounting.indexOf("function openRowSheet"), accounting.indexOf("function appToast"));
assert.ok(accounting.includes("bar.setAttribute('aria-modal','true')"), "row sheet is not aria-modal");
assert.ok(accounting.includes("var _rsOpener = null;"), "row sheet does not remember its opener");
assert.ok(rowSheet.includes("setAttribute('tabindex','-1')"), "row is not focusable for focus return");
assert.ok(accounting.includes("opener.focus({ preventScroll:true })"), "focus does not return to the opener");
assert.ok(rowSheet.includes("e.key !== 'Tab'"), "row sheet does not trap Tab");
assert.ok(rowSheet.includes("rsa-handle"), "row sheet drag handle missing");
assert.ok(rowSheet.includes("setPointerCapture"), "row sheet handle is not draggable");
assert.ok(rowSheet.includes("moved > 70"), "row sheet drag threshold missing");

assert.ok(officeUi.includes('class="sheet-handle"'), "office sheet real handle missing");
assert.ok(officeUi.includes("sheetDragEnd") && officeUi.includes("moved>80"), "office sheet drag-to-close missing");
assert.ok(workspace.includes(".sheet-handle,.rsa-handle{" ), "handle styles missing");
assert.ok(!workspace.includes("::before{content:\"\";display:block;margin:0 auto 12px"), "old fake handle CSS still present");
assert.ok(html.includes('class="sheet-handle"'), "handle missing from built index.html");

/* ---- 3. profit trend chart: tap/drag/arrow months ---- */
assert.ok(dashboard.includes("function trendBind("), "trendBind missing");
assert.ok(dashboard.includes('data-points="'), "chart points not embedded");
assert.ok(dashboard.includes("ArrowLeft") && dashboard.includes("ArrowRight"), "keyboard month select missing");
assert.ok(dashboard.includes("pointerdown") && dashboard.includes("pointermove"), "chart pointer scrub missing");
assert.ok(officeUi.includes("trendBind(app)"), "trendBind not called after render");
assert.ok(html.includes(".trend-cursor{pointer-events:none;}"), "trend cursor CSS missing");
assert.ok(html.includes(".trend-wrap svg[data-points]{"), "trend scrub CSS missing");

/* ---- 4. toast stacking: appToast above undo toast ---- */
assert.ok(accounting.includes('" above-undo"'), "appToast does not know about the undo toast");
assert.ok(accounting.includes('liveToast.classList.add("above-undo")'), "undo toast does not raise a live toast");
assert.ok(html.includes(".app-toast.above-undo{"), "above-undo CSS missing");

console.log("OpenUI polish checks passed (custom prompt dialogs, sheet drag + focus, chart scrub, toast stacking)");
