/* v3.50: contrast guard for the drawer headings and the green buttons.
   Run: node tests/contrast_checks.mjs

   The drawer is dark navy in every theme, so the section headings must stay
   light enough to read on it. The green buttons carry white text, so --green
   must stay dark enough for 4.5:1 (WCAG 2.2 AA, 1.4.3).
   v4.05: colours may come from :root tokens (var(--token)); they are resolved
   against the light token block before the ratio is measured.
   This is a value guard, not a full page audit: a browser is needed for that. */
import assert from "node:assert/strict";
import fs from "node:fs";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");

const NAVY = "#0f172a";   // .nav-head and .nav-group-title background (all themes)
const DARK = "#0a1120";   // body.dark page background
const BLACK = "#05070b";  // body.oled page background (tinted near-black)
const MIN = 4.5;          // normal-size text

function rgb(hex) {
  const h = String(hex).trim().replace("#", "");
  assert.match(h, /^[0-9a-f]{6}$/i, `not a 6-digit hex colour: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

function luminance(c) {
  const p = c.map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2];
}

function contrast(a, b) {
  const l1 = luminance(a);
  const l2 = luminance(b);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function rule(selector) {
  const at = html.indexOf(selector + "{");
  assert.ok(at > 0, `rule not found: ${selector}`);
  const end = html.indexOf("}", at);
  return html.slice(at, end);
}

// Tokens live in the first :root block (light values).
const rootBlock = rule(":root");
const tokens = {};
for (const m of rootBlock.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) tokens[m[1]] = m[2].trim();
function resolve(value) {
  let out = String(value).trim();
  for (let i = 0; i < 8; i++) {
    const next = out.replace(/var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)/g, (_, name) => tokens[name] || "");
    if (next === out) break;
    out = next;
  }
  return out.trim();
}
function hexOf(value) {
  const resolved = resolve(value);
  const m = resolved.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/);
  assert.ok(m, `no 6-digit hex colour in ${value} (resolved: ${resolved})`);
  let h = m[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return "#" + h;
}
function colourOf(selector) {
  const m = rule(selector).match(/(?:^|[;{\s])color\s*:\s*([^;]+)/);
  assert.ok(m, `no colour in ${selector}`);
  return hexOf(m[1]);
}

// 1. Drawer headings ("Menu", "Main", "Partners", "Staff", "App").
for (const selector of [".nav-head", ".nav-group-title"]) {
  const fg = rgb(colourOf(selector));
  for (const [name, bg] of [["navy", NAVY], ["dark page", DARK], ["oled page", BLACK]]) {
    const r = contrast(fg, rgb(bg));
    assert.ok(
      r >= MIN,
      `${selector} colour ${colourOf(selector)} on ${name} is ${r.toFixed(2)}:1, needs ${MIN}:1`
    );
  }
}

// 2. Green buttons: white text on --green.
const token = rootBlock.match(/--green:\s*(#[0-9a-fA-F]{6})/);
assert.ok(token, "--green token not found in :root");
const greenOnWhite = contrast(rgb(token[1]), rgb("#ffffff"));
assert.ok(
  greenOnWhite >= MIN,
  `white text on --green ${token[1]} is ${greenOnWhite.toFixed(2)}:1, needs ${MIN}:1`
);

// 3. The dark and OLED themes keep their own green for the soft green buttons.
const darkGreenRule = rule("body.dark .btn.green");
const darkGreenBgM = darkGreenRule.match(/background\s*:\s*([^;]+)/);
const darkGreenFgM = darkGreenRule.match(/color\s*:\s*([^;]+)/);
assert.ok(darkGreenBgM && darkGreenFgM, "body.dark .btn.green needs background and color");
const darkGreenBg = hexOf(darkGreenBgM[1]);
const darkGreenFg = hexOf(darkGreenFgM[1]);
assert.ok(
  contrast(rgb(darkGreenBg), rgb(darkGreenFg)) >= MIN,
  `body.dark green button ${darkGreenFg} on ${darkGreenBg} is below ${MIN}:1`
);
// Primary buttons use the ink fill in dark mode too, so their label stays readable.
const darkPrimaryRule = rule("body.dark .btn.primary");
const darkPrimaryBgM = darkPrimaryRule.match(/background\s*:\s*([^;]+)/);
const darkPrimaryFgM = darkPrimaryRule.match(/color\s*:\s*([^;]+)/);
assert.ok(darkPrimaryBgM && darkPrimaryFgM, "body.dark .btn.primary needs background and color");
assert.ok(
  contrast(rgb(hexOf(darkPrimaryBgM[1])), rgb(hexOf(darkPrimaryFgM[1]))) >= MIN,
  "body.dark primary button label contrast is below threshold"
);

console.log("contrast checks: ok");
