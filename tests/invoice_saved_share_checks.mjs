/* v4.16: saved invoice list se direct Share (open kiye baghair).
   Run: node tests/invoice_saved_share_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const view = fs.readFileSync(new URL("../app/invoice-view.js", import.meta.url), "utf8");
const events = fs.readFileSync(new URL("../app/events.js", import.meta.url), "utf8");

/* saved list row: Share button before Open and ✕ */
const rowLine = view.split("\n").find((l) => l.includes("inv-share") && l.includes("data-id")) || "";
const openLine = view.split("\n").find((l) => l.includes('class="btn small inv-open"')) || "";
assert.ok(rowLine.includes('class="btn small inv-share"'), "Share button missing in saved invoice list");
assert.ok(rowLine.includes(">Share</button>"), "Share button label missing");
assert.ok(view.indexOf('class="btn small inv-share"') < view.indexOf('class="btn small inv-open"'), "Share must come before Open");
assert.ok(view.indexOf('class="btn small inv-open"') < view.indexOf('class="del inv-del"'), "Open must stay before delete");
assert.ok(html.includes('class="btn small inv-share"'), "deployed bundle lacks saved Share button");

/* direct PDF from saved data, no preview needed */
assert.ok(view.includes("function invPdfBlob(d){"), "invPdfBlob must accept saved invoice data");
const pdfBlock = view.slice(view.indexOf("function invPdfBlob(d){"), view.indexOf("var invPdfCache"));
assert.ok(pdfBlock.includes("holder.innerHTML = invHtml(d);"), "saved invoice PDF is not rendered from data");
assert.ok(pdfBlock.includes("if(!src) throw new Error(\"Generate the invoice first.\")"), "preview path should still work");

/* shareSavedInvoice: render PDF → native share sheet / download+WhatsApp */
const share = view.slice(view.indexOf("function shareSavedInvoice("), view.indexOf("/* Generated invoice ko seedha shared Ticket Files"));
assert.ok(share.includes("invPdfBlob(d)"), "saved share does not build the PDF");
assert.ok(share.includes('invDoShare(blob, d, "wa")'), "saved share does not use the share sheet / WhatsApp");
assert.ok(share.includes('btn.textContent = "PDF…"'), "Share button has no busy state");

/* v4.24: iPhone share sheet sirf usi tap ke andar chalta he — PDF cache hoti he aur
   doosra tap usi PDF ko foran share karta he (pehle NotAllowedError chup ho jata tha). */
assert.ok(share.includes("if(invPdfCache && invPdfCache.key === key) return send(invPdfCache.blob);"), "saved share does not reuse the cached PDF on the next tap");
assert.ok(share.includes("invPdfCache = { key:key, blob:blob };"), "saved share does not cache the built PDF");
assert.ok(share.includes('if(err && err.name === "NotAllowedError"){ appToast("PDF tayyar hai — Share dobara dabayen."); return; }'), "NotAllowedError is swallowed silently");
assert.ok(html.includes("PDF tayyar hai — Share dobara dabayen."), "deployed bundle lacks the second-tap hint");

/* events wiring */
assert.ok(events.includes('app.querySelectorAll(".inv-share").forEach'), "Share button is not wired");
assert.ok(events.includes("shareSavedInvoice(b.getAttribute(\"data-id\"), b);"), "Share click does not pass the saved invoice");

console.log("Saved invoice direct Share checks passed (before Open, PDF from saved data, share sheet)");
