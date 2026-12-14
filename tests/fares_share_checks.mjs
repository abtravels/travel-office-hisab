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

/* ---- 2. iOS keyboard: dropdown visual viewport ke sath betha he ---- */
assert.ok(/if\(window\.visualViewport\)/.test(html), "visualViewport guard missing");
assert.ok(html.includes('window.visualViewport.addEventListener("resize"'), "visualViewport resize listener missing");
assert.ok(html.includes('window.visualViewport.addEventListener("scroll"'), "visualViewport scroll listener missing");
assert.ok(/vTop = r\.top - offT/.test(html), "place() does not use visual-viewport coordinates");
assert.ok(/vBottom = r\.bottom - offT/.test(html), "place() does not use visual-viewport coordinates (bottom)");
assert.ok(/drop\.style\.top = \(top \+ offT\) \+ "px"/.test(html), "drop top is not converted back to layout coordinates");
assert.ok(/drop\.style\.left = \(Math\.max\(8, Math\.min\(vLeft, vw - w - 8\)\) \+ offL\) \+ "px"/.test(html), "drop left is not converted back to layout coordinates");

console.log("fares_share_checks: OK");
