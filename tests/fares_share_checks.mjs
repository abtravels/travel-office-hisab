/* v3.86: fare card → screenshot share + iOS keyboard dropdown fix.
   Run: node tests/fares_share_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");

/* ---- 1. Screenshot share (ek flight ka ss, PC jaisi 640px chaurai) ---- */
assert.ok(/function faShareCard\(/.test(html), "faShareCard missing");
assert.ok(/function faDownloadBlob\(/.test(html), "faDownloadBlob missing");
assert.ok(html.includes('class="btn small fa-ss"'), "Ignav fare card has no SS share button");
assert.ok(html.includes('faShareCard(this.closest(".fa-offer"), this)'), "Ignav SS button is not wired");
assert.ok(html.includes("data-mez-ss="), "Meezab fare card has no SS share button");
assert.ok(html.includes("faShareCard(mcard, this)"), "Meezab SS button is not wired");
/* Client ko sirf flight dikhe — action buttons / booking links tasveer se hat jayein. */
assert.ok(html.includes(".fa-act,.fa-links,.mez-card-act,.mez-pax-toggle"), "screenshot does not strip the action buttons");
assert.ok(/node\.style\.width = "640px"/.test(html), "screenshot is not rendered at PC width");
/* Phone par PNG file as a file share hoti he (koi caption nahi). */
assert.ok(html.includes("navigator.share({ files:[file] })"), "screenshot must go through the file-only share");
/* v3.96: bani hui SS yaad rehti he — iPhone Safari share sirf usi tap ke andar
   chalta he, is liye doosri dafa cache se foran (bina html2canvas) share ho. */
assert.ok(html.includes("var FA_SHOT_CACHE = { key:\"\", blob:null, name:\"\" };"), "screenshot cache missing");
assert.ok(html.includes("function faShareBlob("), "screenshot share helper missing");
assert.ok(html.includes("FA_SHOT_CACHE.blob && FA_SHOT_CACHE.key === key"), "a cached screenshot is not reused");
assert.ok(html.includes("FA_SHOT_CACHE = { key:key, blob:blob, name:name };"), "generated screenshot is not cached");
assert.ok(html.includes("function ensureShotLib(") && html.includes("ensureShotLib().then("),
  "SS share still waits for the PDF library");

/* ---- 2. Mobile dropdown: list input ke neeche flow mein (v3.88) ----
   v3.86 ka fixed overlay iOS keyboard par ulta pad jata tha aur airport names
   input ke oper chadh jate thay. Ab list fixed nahi — input ke foran baad
   flow mein lagti he, is liye hamesha box ke neeche rehti he. */
assert.ok(/function abDropMount\(/.test(html), "shared dropdown mount helper missing");
assert.ok(html.includes('drop.style.position = "static";'), "dropdown must sit in the flow under the input");
assert.ok(html.includes("input.parentNode.insertBefore(drop, input.nextSibling)"),
  "dropdown is not inserted right after the input");
assert.ok(/querySelectorAll\('div\[data-ab-drop\]'\)/.test(html),
  "stale dropdowns in the card are not cleaned up");
assert.ok(!/vTop = r\.top - offT/.test(html), "fixed-overlay viewport math is back");
assert.ok(!/drop\.style\.top = \(top \+ offT\) \+ "px"/.test(html), "dropdown is positioned as a fixed overlay again");

console.log("fares_share_checks: OK");
