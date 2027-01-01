/* syncPull behaviour checks (v2.92, v3.49 merge) — asli function, fake GitHub.
   Regression: PC par upload hui ticket file mobile par nahi aati thi, kyunki
   pull "local is newer" keh kar poora data chhor deta tha aur fileTickets
   last-writer-wins the. Ab files ka union hota he + tombstones. */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
function grab(start, end) {
  const a = html.indexOf(start);
  const b = html.indexOf(end, a);
  assert.ok(a > 0 && b > a, "missing block: " + start);
  return html.slice(a, b);
}

const src =
  grab("function fileIdMap(", "function fileTypeOf(") +
  grab("/* ================= SYNC MERGE (v3.49)", "/* ===== Password-protected GitHub token setup link");

function b64(obj) {
  return Buffer.from(JSON.stringify(obj), "utf8").toString("base64");
}
function unb64(s) {
  return Buffer.from(String(s || "").replace(/\n/g, ""), "base64").toString("utf8");
}

function makeCtx(local, remote) {
  const state = { puts: [], status: "", store: new Map() };
  const ctx = vm.createContext({
    S: local,
    KEY: "k",
    GH_SYNC_PATH: "HisabData.json",
    ghSyncSha: null,
    syncTimer: null,
    selectedMonth: null,
    currentTab: "tickets",
    _monthAgg: null,
    Date, JSON, console, Math, Number, String, Object, Array, Promise,
    setTimeout, clearTimeout,
    document: { activeElement: null },
    localStorage: {
      setItem: (k, v) => { state.store.set(k, String(v)); },
      getItem: (k) => (state.store.has(k) ? state.store.get(k) : null),
      removeItem: (k) => { state.store.delete(k); }
    },
    ghSyncBase64Decode: unb64,
    ghSyncBase64Encode: (t) => Buffer.from(t, "utf8").toString("base64"),
    ghStripSecretsForSave: (s) => { const c = JSON.parse(JSON.stringify(s)); if (c.settings) delete c.settings.githubPat; return c; },
    ghApi: (path, method, body) => {
      if (method === "PUT") { state.puts.push(JSON.parse(unb64(body.content))); return Promise.resolve({ content: { sha: "sha" + (state.puts.length + 2) } }); }
      return Promise.resolve({ content: b64(remote), sha: "sha2" });
    },
    setSyncStatus: (m) => { state.status = String(m || ""); },
    ensureSettings: () => {},
    mergeMissingAppData: () => {},
    mergeEditedTickets: () => {},
    migrateAutoQarza: () => {},
    render: () => {}
  });
  vm.runInContext(src, ctx);
  return { ctx, state, run: (code) => vm.runInContext(code, ctx) };
}

const f = (id, name, uploadedAt) => ({ id, name, file: "tickets/" + name, uploadedAt: uploadedAt || 1 });
const baseState = (files, ts, tombstones) => ({
  __ts: ts,
  settings: { githubPat: "ghp_fake", githubRepo: "abtravels/fake" },
  months: { "2026-11": { incomes: [], expenses: [], applied: false } },
  tickets: [],
  draws: [],
  receivables: [],
  bills: [],
  invoices: [],
  airlineIds: [],
  clients: [],
  waseem: [],
  charityPaid: [],
  qarzaPaid: [],
  qarzaPayments: [],
  fileTickets: files,
  fileTombstones: tombstones || []
});
const wait = () => new Promise((r) => setTimeout(r, 60));
const ids = (list) => list.map((x) => x.id).sort().join(",");

async function pull(local, remote) {
  const { ctx, state, run } = makeCtx(local, remote);
  let cbOk = null;
  ctx.__cb = (ok) => { cbOk = ok; };
  run("syncPull(__cb)");
  await wait();
  return { state, run, S: run("S"), cbOk };
}

/* ---- A: local newer (mobile-jaise), remote mein nayi file — file aani chahiye + push ---- */
{
  const { state, S, cbOk } = await pull(
    baseState([f("loc", "local.pdf")], 5000),
    baseState([f("pc", "from-pc.pdf")], 1000)
  );
  assert.equal(ids(S.fileTickets), "loc,pc", "A: remote file must merge");
  assert.equal(state.puts.length, 1, "A: merged list must be pushed back");
  assert.equal(ids(state.puts[0].fileTickets), "loc,pc", "A: GitHub gets both files");
  assert.equal(cbOk, true, "A: this device got new data");
}

/* ---- B: remote newer + local-only file — dono, aur union push ho ---- */
{
  const { state, S } = await pull(
    baseState([f("loc", "local.pdf")], 1000),
    baseState([f("pc", "from-pc.pdf")], 5000)
  );
  assert.equal(ids(S.fileTickets), "loc,pc", "B: both lists kept");
  assert.equal(state.puts.length, 1, "B: local-only file pushed back");
  assert.equal(ids(state.puts[0].fileTickets), "loc,pc");
}

/* ---- C: local ne delete kiya (tombstone) — remote wapas na laaye ---- */
{
  const { S } = await pull(
    baseState([f("loc", "local.pdf")], 5000, [{ id: "gone", at: 2 }]),
    baseState([f("gone", "deleted.pdf"), f("pc", "from-pc.pdf")], 1000)
  );
  assert.equal(ids(S.fileTickets), "loc,pc", "C: tombstoned file stays dead");
}

/* ---- D: doosre device ne delete kiya (remote tombstone) — local se bhi hat jaye ---- */
{
  const { S } = await pull(
    baseState([f("loc", "local.pdf"), f("x", "x.pdf")], 1000),
    baseState([f("pc", "from-pc.pdf")], 5000, [{ id: "x", at: 3 }])
  );
  assert.equal(ids(S.fileTickets), "loc,pc", "D: remote tombstone wins");
}

/* ---- E: dono taraf same data — bekaar push na ho ---- */
{
  const { state, cbOk } = await pull(
    baseState([f("loc", "local.pdf")], 1000),
    baseState([f("loc", "local.pdf")], 5000)
  );
  assert.equal(state.puts.length, 0, "E: no needless push");
  assert.equal(cbOk, false, "E: nothing new on this device");
  assert.ok(/latest|up to date/i.test(state.status), "E: status says it is already up to date");
}

/* ---- F: source level guards ---- */
assert.ok(/out\.fileTickets = fileUnionLists\(remote\.fileTickets, L\.fileTickets, out\.fileTombstones\)/.test(html), "sync merge must union both file lists");
assert.ok(/fileAddTombstone\(f\.id, f\.file\)/.test(html), "delete must record a tombstone");

console.log("syncPull checks passed: remote file merges even when local is newer, union push, tombstones both ways, no needless push.");
