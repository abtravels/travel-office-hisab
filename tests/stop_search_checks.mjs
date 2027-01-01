/* v4.06: Meezab search Stop button + compact button hierarchy.
   Run: node tests/stop_search_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");

/* ---- Stop controls exist in search form, loading card, country and flex cards ---- */
assert.ok(/id="faMeezabStop"[^>]*>Stop search<\/button>/.test(html), "form Stop button missing");
assert.ok(/id="mezStopBtn"[^>]*aria-label="Stop Meezab search"[^>]*>Stop<\/button>/.test(html), "loading-card Stop button missing");
assert.ok(/id="mezCountryStop"[^>]*aria-label="Stop Meezab search"[^>]*>Stop<\/button>/.test(html), "country list Stop button missing");
assert.ok(/id="mezFlexStop"[^>]*aria-label="Stop flexible dates search"[^>]*>Stop flexible dates<\/button>/.test(html), "flexible dates Stop button missing");
assert.ok(/function mezStopSearch\(\)/.test(html), "stop handler missing");
assert.ok(/function mezSyncStopBtn\(\)/.test(html), "stop button visibility helper missing");
assert.ok(/AbortController/.test(html) && /mezAbortAll\(\)/.test(html), "live requests are not abortable");
assert.ok(/getElementById\("faMeezabStop"\)[\s\S]{0,180}mezStopSearch\(\)/.test(html), "form Stop button is not wired");

/* ---- Behaviour: stop clears busy flags, marks pending work stopped and aborts ---- */
const helpers = html.slice(html.indexOf("var MEZ_ABORTS = [];"), html.indexOf("/* Ek POST"));
const stopFns = html.slice(html.indexOf("/* Chalti hui search chhor dein"), html.indexOf("function mezAirportPayload"));
assert.ok(helpers.includes("function mezAbortAll") && stopFns.includes("function mezStopSearch"), "stop helpers not found");

const ctx = vm.createContext({
  AbortController: globalThis.AbortController,
  AbortSignal: globalThis.AbortSignal,
  MEZ_ABORTS: [],
  MEZ_RUN_SEQ: 7,
  MEZ: {
    busy: true, mixBusy: false, runStart: 1234, stage: "loading", stageNote: "Search…", error: "",
    mixNote: "", fares: [], payload: null,
    country: { busy: true, stopped: false, done: 0, rows: [
      { state: "ok" }, { state: "searching" }, { state: "pending" }
    ] },
    flex: { busy: true, stop: false, strips: [{ days: [
      { state: "ok" }, { state: "searching" }, { state: "pending" }
    ] }] }
  },
  document: { getElementById: () => null },
  sessionStorage: { removeItem() {} },
  mezPendClear() { ctx.pendCleared = true; },
  mezWaitStop() { ctx.waitStopped = true; },
  mezSetBtnBusy(on) { ctx.btnBusy = !!on; },
  mezSyncStopBtn() { ctx.stopSync = (ctx.stopSync || 0) + 1; },
  mezRenderCountry() { ctx.countryRendered = true; },
  mezRenderFlex() { ctx.flexRendered = true; },
  appToast() { ctx.toast = true; }
});
vm.runInContext(helpers + "\n" + stopFns, ctx);
const ac = ctx.mezAbortNew();
assert.ok(ac && ac.signal, "abort controller was not created");
ctx.mezStopSearch();

assert.equal(ctx.MEZ.busy, false, "main search still busy after Stop");
assert.equal(ctx.MEZ.country.busy, false, "country search still busy after Stop");
assert.equal(ctx.MEZ.country.stopped, true, "country list not marked stopped");
assert.deepEqual([...ctx.MEZ.country.rows].map((r) => r.state), ["ok", "err", "err"], "country pending rows not stopped");
assert.equal(ctx.MEZ.flex.busy, false, "flexible dates still busy after Stop");
assert.equal(ctx.MEZ.flex.stop, true, "flexible dates lane stop flag missing");
assert.deepEqual([...ctx.MEZ.flex.strips[0].days].map((d) => d.state), ["ok", "err", "err"], "flex pending days not stopped");
assert.equal(ac.signal.aborted, true, "in-flight fetch signal was not aborted");
assert.equal(ctx.MEZ_RUN_SEQ, 8, "run sequence did not advance past the stopped run");
assert.equal(ctx.btnBusy, false, "search button did not return to idle");
assert.equal(ctx.waitStopped, true, "wait timer was not stopped");
assert.equal(ctx.countryRendered, true, "country panel was not re-rendered");
assert.equal(ctx.flexRendered, true, "flex panel was not re-rendered");
assert.ok(ctx.toast, "Stop confirmation toast missing");
assert.ok(ctx.stopSync >= 2, "stop button visibility not refreshed");

/* ---- Compact button hierarchy: outlined secondary, ink primary, soft green ---- */
const lightRootStart = html.indexOf(":root{");
const lightRoot = html.slice(lightRootStart, html.indexOf("}", lightRootStart));
assert.ok(/--btn-primary-bg:#1f2937;/.test(lightRoot), "ink primary token missing");
assert.ok(/--btn-primary-ink:#ffffff;/.test(lightRoot), "ink primary label token missing");
assert.ok(/\.btn\{display:inline-flex;[^}]*width:auto !important;/.test(html), "buttons are still full-width giant bars");
assert.ok(/\.btn\.primary\{background:var\(--btn-primary-bg\); color:var\(--btn-primary-ink\);/.test(html), "primary button is not ink-filled");
assert.ok(/\.btn\.green\{background:var\(--green-bg\); color:var\(--green\);/.test(html), "green action is not soft outlined");
assert.ok(/\.btn\[hidden\]\{display:none !important;\}/.test(html), "hidden Stop button can still render");

console.log("Stop search + button hierarchy checks passed");
