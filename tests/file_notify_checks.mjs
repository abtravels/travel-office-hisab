/* v4.12: file add / invoice / fare quote notifications restored + OFF-trap fixed.
   Run: node tests/file_notify_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const files = fs.readFileSync(new URL("../app/files.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const invoice = fs.readFileSync(new URL("../app/invoice-view.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const cards = fs.readFileSync(new URL("../app/fare-cards.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const events = fs.readFileSync(new URL("../app/events.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");

function block(src, a, b) {
  const i = src.indexOf(a), j = src.indexOf(b, i + a.length);
  assert.ok(i >= 0 && j > i, "block missing: " + a);
  return src.slice(i, j);
}

/* ---- file upload (normal + pasted) notifies after a successful upload ---- */
const upAll = block(files, "function fileUploadAll(){", "/* ---------- row / view ---------- */");
assert.ok(upAll.includes('tgSend("New ticket file"'), "normal file upload does not notify");
assert.ok(upAll.includes("okCount > 0 && !meta.silent"), "failed uploads must not notify");
assert.ok(upAll.indexOf("saveNow(function(){});") < upAll.indexOf('tgSend("New ticket file"'), "file notification goes after save");
const pasted = block(files, "function fileSilentUpload(file){", "function filePasteSave(){");
assert.ok(pasted.includes('tgSend("New ticket file (pasted)"'), "pasted document upload does not notify");
assert.ok(pasted.indexOf("saveNow(function(){});") < pasted.indexOf('tgSend("New ticket file (pasted)"'), "paste notification goes after save");
assert.ok(html.includes('tgSend("New ticket file"'), "deployed bundle lacks file notification");
assert.ok(html.includes('tgSend("New ticket file (pasted)"'), "deployed bundle lacks paste notification");

/* ---- invoice saved to Ticket Files notifies ---- */
const inv = block(invoice, "function invSaveToFiles(){", "\n}\n");
assert.ok(inv.includes('tgSend("Invoice saved to Ticket Files"'), "invoice save does not notify");
assert.ok(html.includes('tgSend("Invoice saved to Ticket Files"'), "deployed bundle lacks invoice notification");

/* ---- fare quote Add to file notifies ---- */
assert.ok(cards.includes('tgSend("Fare quote saved to Ticket Files"'), "fare quote add-to-file does not notify");
assert.ok(html.includes('tgSend("Fare quote saved to Ticket Files"'), "deployed bundle lacks fare quote notification");

/* ---- OFF trap: test save auto-enables notifications, checkbox persists onchange ---- */
const saveHandler = block(events, 'var tgSaveBtn = document.getElementById("tgSave");', "var tgRemoveBtn = document.getElementById(\"tgRemove\");");
assert.ok(saveHandler.includes("if(tgOnEl && !tgOnEl.checked) tgOnEl.checked = true;"),
  "Save & send test must not leave real notifications silently OFF");
assert.ok(saveHandler.includes("S.settings.tgNotifyOn = !!(tgOnEl || {}).checked;"), "auto-enabled checkbox is not persisted");
const chkHandler = block(events, "var tgOnChk = document.getElementById(\"setTgOn\");", "var tgRemoveBtn");
assert.ok(chkHandler.includes("S.settings.tgNotifyOn = !!this.checked;"), "unchecking the toggle does not save OFF");
assert.ok(chkHandler.includes("save();"), "toggle change is not persisted immediately");

/* ---- skipped notification is recorded in Settings instead of vanishing ---- */
assert.ok(files.includes('S.settings.tgLastMsg = "Notifications OFF hain'), "skipped notifications are not recorded");
const offSkip = block(files, "function tgSend(title, message, opts){", "/* ---------- Kharche aur nikasi");
assert.ok(offSkip.includes('S.settings.tgLastOk = false;'), "skip status not marked failed");
assert.ok(offSkip.includes('var offBox = document.getElementById("tgStatus");'), "Settings status is not refreshed on skip");

console.log("File/invoice/quote notification checks passed (upload, paste, invoice, quote notify; OFF trap fixed)");
