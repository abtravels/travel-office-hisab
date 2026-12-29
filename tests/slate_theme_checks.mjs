/* v4.28: Slate / Teal light theme (inspired by modern CRM dashboards).
   Run: node tests/slate_theme_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const css = fs.readFileSync(new URL("../app/base.css", import.meta.url), "utf8");

/* theme CSS tokens + teal chrome */
assert.ok(/:root\[data-theme="slate"\]\{/.test(css), "slate theme token block missing");
assert.ok(css.includes("--bg:#eef3f7") && css.includes("--blue:#1a6f84") && css.includes("--card:#ffffff"), "slate palette tokens missing");
assert.ok(css.includes(":root[data-theme=\"slate\"] nav#tabs"), "slate sidebar styling missing");
assert.ok(css.includes(":root[data-theme=\"slate\"] header"), "slate header styling missing");
assert.ok(html.includes(":root[data-theme=\"slate\"]{"), "deployed bundle lacks slate theme");

/* settings button + wiring */
assert.ok(html.includes('id="thSlate"') && html.includes(">Slate</button>"), "Slate theme button missing");
assert.ok(/if\(ths\) ths\.onclick = function\(\)\{ themeSet\("slate"\); \};/.test(html), "Slate button not wired");

/* pre-paint script supports slate without dark/oled classes */
assert.ok(/t==="light"\|\|t==="slate"\|\|t==="dark"\|\|t==="oled"/.test(html), "pre-paint theme validation missing slate");
assert.ok(/var d=\(t==="dark"\|\|t==="oled"\)/.test(html), "pre-paint dark class logic wrong for slate");

/* theme helpers: slate allowed, treated as light, cycle includes slate */
const a = html.indexOf('var THEME_KEY = "ab_theme";');
const b = html.indexOf("function ayatCard(){");
const store = new Map();
const classes = new Set();
const attrs = {};
const ctx = vm.createContext({
  S: { settings: { theme: "slate" } },
  localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) },
  document: {
    documentElement: { setAttribute: (k, v) => { attrs[k] = v; } },
    body: { classList: { toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) } },
    getElementById: () => null
  },
  render: () => {}
});
vm.runInContext(html.slice(a, b), ctx);
assert.equal(ctx.themeMode(), "slate");
ctx.themeSet("slate");
assert.equal(ctx.themeMode(), "slate");
assert.equal(attrs["data-theme"], "slate");
assert.ok(!classes.has("dark") && !classes.has("oled"), "slate must not enable dark/oled body classes");
assert.equal(ctx.themeDark(), false, "slate is a light theme");

/* contrast sanity for key slate pairs (WCAG ratios) */
function lum(hex){
  const c = hex.replace("#", "").match(/../g).map((x) => parseInt(x, 16) / 255).map((v) => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b){ const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
assert.ok(ratio("#14283a", "#eef3f7") >= 4.5, "ink on slate bg contrast too low");
assert.ok(ratio("#516b7a", "#ffffff") >= 4.5, "muted on white contrast too low");
assert.ok(ratio("#1a6f84", "#e5f2f7") >= 4.5, "teal accent on blue-bg contrast too low");
assert.ok(ratio("#ffffff", "#155a6c") >= 4.5, "white on primary button contrast too low");

console.log("Slate theme checks passed (tokens, teal chrome, settings button, light-mode behavior, contrast)");
