/* v3.49: do devices ka sync ab ek doosre ka data nahi dhakta.
   1 Dec 2026 ka asli masla: mobile par purana data tha, 1 tareekh ko mahine ki taqseem
   chali -> us ka waqt naya ho gaya -> us ne PC ki nayi sale aur paid marks GitHub se mita diye.
   Run: node tests/sync_merge_checks.mjs */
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
const clone = (o) => JSON.parse(JSON.stringify(o));
const unb64 = (s) => Buffer.from(String(s || "").replace(/\n/g, ""), "base64").toString("utf8");
const b64 = (o) => Buffer.from(JSON.stringify(o), "utf8").toString("base64");
const wait = (ms) => new Promise((r) => setTimeout(r, ms || 60));

/* Ek "GitHub" jis par kai devices likhte hain; sha badle to PUT 409 deta he (asli GitHub ki tarah) */
function makeGitHub(initial) {
  const gh = { file: initial ? clone(initial) : null, sha: initial ? 1 : 0, puts: 0, conflicts: 0 };
  gh.api = (path, method, body) => {
    if (method === "PUT") {
      if ((gh.file && body.sha !== "s" + gh.sha) || (!gh.file && body.sha)) { gh.conflicts++; return Promise.reject(new Error("HisabData.json does not match s" + gh.sha)); }
      gh.file = JSON.parse(unb64(body.content)); gh.sha++; gh.puts++;
      return Promise.resolve({ content: { sha: "s" + gh.sha } });
    }
    if (!gh.file) return Promise.reject(new Error("Not Found"));
    return Promise.resolve({ content: b64(gh.file), sha: "s" + gh.sha });
  };
  return gh;
}
const tk = (id, client, paid, extra) => Object.assign({ id, date: "2026-11-20", client, cost: 100, sale: 150, paid }, extra || {});
const start = () => ({
  __ts: 1000,
  settings: { githubPat: "ghp_fake", githubRepo: "abtravels/fake", loanBalance: 800000, mezCommission: 0, theme: "light" },
  months: { "2026-11": { incomes: [], expenses: [{ id: "e1", desc: "Rent", amount: 70000 }], applied: false, appliedInfo: null } },
  tickets: [tk("t1", "Yasir", true), tk("t2", "Hamza", false), tk("t3", "Elahi", false)],
  draws: [], receivables: [], waseem: [], charityPaid: [], qarzaPaid: [], qarzaPayments: [],
  bills: [], invoices: [], airlineIds: [], clients: [{ id: "c1", name: "Yasir", phone: "" }], bookExps: [],
  fileTickets: [], fileTombstones: []
});
const byId = (S, id) => (S.tickets || []).filter((t) => t.id === id)[0];
const tids = (S) => (S.tickets || []).map((t) => t.id).sort().join(",");

/* Asli Date chahiye (toISOString / toLocaleTimeString) — sirf now() ko ghari se chalayein */
function device(gh, state, clock) {
  const store = new Map();
  const dev = { status: "" };
  class FakeDate extends Date { static now() { return clock.t++; } }
  const ctx = vm.createContext({
    S: clone(state), KEY: "k", GH_SYNC_PATH: "HisabData.json", ghSyncSha: null, syncTimer: null,
    selectedMonth: null, currentTab: "tickets", _monthAgg: null,
    Date: FakeDate, JSON, console, Math, Number, String, Object, Array, Promise, setTimeout, clearTimeout,
    document: { activeElement: null },
    localStorage: { setItem: (k, v) => store.set(k, String(v)), getItem: (k) => (store.has(k) ? store.get(k) : null), removeItem: (k) => store.delete(k) },
    ghSyncBase64Decode: unb64,
    ghSyncBase64Encode: (t) => Buffer.from(t, "utf8").toString("base64"),
    ghStripSecretsForSave: (s) => { const c = clone(s); if (c.settings) delete c.settings.githubPat; return c; },
    ghApi: gh.api,
    setSyncStatus: (m) => { dev.status = String(m || ""); },
    ensureSettings: () => {}, mergeMissingAppData: () => {}, mergeEditedTickets: () => {}, migrateAutoQarza: () => {}, render: () => {}
  });
  vm.runInContext(src, ctx);
  dev.run = (code) => vm.runInContext(code, ctx);
  dev.S = () => dev.run("S");
  dev.store = store;
  dev.pull = async () => { let r; ctx.__cb = (ok, info) => { r = { ok, info }; }; dev.run("syncPull(__cb)"); await wait(); return r; };
  dev.push = async () => { let ok = null; ctx.__after = (v) => { ok = v; }; dev.run("doPush(__after)"); await wait(); return ok; };
  dev.edit = async (fn) => { fn(dev.S()); dev.S().__ts = clock.t++; return dev.push(); };
  return dev;
}

{
  const good=start(); good.tickets=Array.from({length:426},(_,i)=>tk('sale'+i,'Client',true));
  const gh=makeGitHub(good), pc=device(gh,good,{t:2000});
  await pc.pull();
  assert.equal(await pc.edit(s=>s.tickets=[]),false);
  assert.equal(gh.file.tickets.length,426);
  const stale=clone(good);
  stale.tickets=[['Alpha',100,140,2],['Alpha',0,200,3],['Beta',100,0,5]].map(([client,cost,sale,persons],i)=>({id:'t'+i,client,cost,sale,persons}));
  stale.clients=['Alpha','Beta'].map(name=>({id:name,name}));
  stale.tickets.push(tk('offline','New',false));
  const other=device(gh,stale,{t:3000});
  other.store.set('ab_sync_base',JSON.stringify(good));
  await other.pull();
  assert.equal(other.S().tickets.length,427);
  assert.equal(other.S().clients.length,1);
  assert.ok(byId(other.S(),'offline'));
  assert.ok(!byId(other.S(),'t0'));
}

// Test offline writes, damaged pulls, equal-count replacements and a production save.
{
  const good=start();good.clients=Array.from({length:10},(_,i)=>({id:'c'+i}));
  const gh=makeGitHub(good), dev=device(gh,good,{t:3000});
  dev.run('var OFFICE_TEST=true');
  assert.equal(await dev.push(),false);
  assert.equal(gh.puts,0);
  dev.run('OFFICE_TEST=false');await dev.pull();
  gh.file.clients=[];gh.sha++;
  assert.equal((await dev.pull()).ok,false);
  assert.equal(dev.S().clients.length,10);
  assert.equal(JSON.parse(dev.store.get('ab_sync_base')).clients.length,10);
  dev.store.set('k',JSON.stringify(good));
  dev.run('var window={},alert=()=>{};'+grab('function saveLocal(){','function save(){'));
  dev.S().tickets=good.tickets.map(t=>({...t,id:'replacement'+t.id}));
  assert.throws(()=>dev.run('saveLocal()'),/sales would disappear/);
  assert.equal(tids(dev.S()),tids(good));
  assert.equal(tids(JSON.parse(dev.store.get('k'))),tids(good));
  assert.equal(gh.puts,0);
}

/* ================= 1. Aaj wala masla: purana mobile PC ka kaam na mitaye ================= */
{
  const clock = { t: 2000 };
  const gh = makeGitHub(start());
  const pc = device(gh, start(), clock), mob = device(gh, start(), clock);
  await pc.pull(); await mob.pull();                       // dono ne ek hi data dekha
  await pc.edit((S) => { S.tickets.push(tk("t4", "Muneeb", true, { date: "2026-12-01" })); });   // PC: December ki nayi sale
  await pc.edit((S) => { byId(S, "t2").paid = true; });    // PC: Hamza ko Paid mark kiya
  assert.equal(tids(gh.file), "t1,t2,t3,t4");
  /* Mobile ne ye sab nahi dekha. 1 tareekh ko app khula -> mahine ki taqseem (save) -> waqt naya */
  await mob.edit((S) => {
    S.months["2026-11"].applied = true;
    S.months["2026-11"].appliedInfo = { date: "2026-12-01", charity: 10, loan: 40, each: 25 };
    S.settings.loanBalance = 799960;
    S.qarzaPaid.push({ id: "q-mob", date: "2026-12-01", amount: 40, note: "November 2026", auto: true, mid: "2026-11" });
  });
  assert.equal(tids(gh.file), "t1,t2,t3,t4", "1: the new December sale survives the phone's push");
  assert.equal(byId(gh.file, "t2").paid, true, "1: the Paid mark survives the phone's push");
  assert.equal(gh.file.months["2026-11"].applied, true, "1: the phone's own change is kept too");
  assert.equal(gh.file.settings.loanBalance, 799960);
  assert.equal(tids(mob.S()), "t1,t2,t3,t4", "1: the phone itself now has the December sale");
  assert.ok(gh.conflicts >= 1, "1: the phone hit a conflict and merged instead of overwriting");
  await pc.pull();
  assert.equal(pc.S().months["2026-11"].applied, true, "1: PC receives the phone's change");
  assert.equal(byId(pc.S(), "t2").paid, true);
  assert.equal(tids(pc.S()), "t1,t2,t3,t4");
}

/* ================= 2. Alag alag sales par kaam: dono rahen; ek hi sale ki alag fields: dono ================= */
{
  const clock = { t: 2000 };
  const gh = makeGitHub(start());
  const pc = device(gh, start(), clock), mob = device(gh, start(), clock);
  await pc.pull(); await mob.pull();
  await pc.edit((S) => { byId(S, "t3").paid = true; });
  await mob.edit((S) => { byId(S, "t3").sale = 175; byId(S, "t1").detail = "KHI-DXB"; });
  assert.equal(byId(gh.file, "t3").paid, true, "2: PC's paid mark kept");
  assert.equal(byId(gh.file, "t3").sale, 175, "2: phone's price edit on the same sale kept");
  assert.equal(byId(gh.file, "t1").detail, "KHI-DXB");
}

/* ================= 3. Delete: ek device par delete -> doosre par bhi; doosre ki nayi sale bache ================= */
{
  const clock = { t: 2000 };
  const gh = makeGitHub(start());
  const pc = device(gh, start(), clock), mob = device(gh, start(), clock);
  await pc.pull(); await mob.pull();
  await pc.edit((S) => { S.tickets = S.tickets.filter((t) => t.id !== "t1"); });
  await mob.edit((S) => { S.tickets.push(tk("t9", "Naveed", false)); });
  assert.equal(tids(gh.file), "t2,t3,t9", "3: deleted sale stays deleted, new sale kept");
  assert.equal(tids(mob.S()), "t2,t3,t9", "3: phone drops the sale deleted on the PC");
  await pc.pull();
  assert.equal(tids(pc.S()), "t2,t3,t9");
}

/* ================= 4. Mahine ke kharche (months.expenses) aur settings ================= */
{
  const clock = { t: 2000 };
  const gh = makeGitHub(start());
  const pc = device(gh, start(), clock), mob = device(gh, start(), clock);
  await pc.pull(); await mob.pull();
  await pc.edit((S) => { S.months["2026-11"].expenses.push({ id: "e2", desc: "Tanker", amount: 3000 }); S.settings.mezCommission = 1000; });
  await mob.edit((S) => { S.months["2026-11"].expenses.push({ id: "e3", desc: "Chai", amount: 500 }); S.months["2026-12"] = { incomes: [], expenses: [], applied: false }; });
  assert.equal(gh.file.months["2026-11"].expenses.map((e) => e.id).sort().join(","), "e1,e2,e3", "4: both devices' expenses kept");
  assert.ok(gh.file.months["2026-12"], "4: new month from the phone kept");
  assert.equal(gh.file.settings.mezCommission, 1000, "4: PC's setting not reverted by the phone");
  assert.ok(!("githubPat" in gh.file.settings), "4: token never goes to GitHub");
  assert.equal(mob.S().settings.githubPat, "ghp_fake", "4: this device keeps its own token");
}

/* ================= 5. Dono ne ek hi mahina taqseem kiya (offline): qarza do dafa na kate ================= */
{
  const clock = { t: 2000 };
  const gh = makeGitHub(start());
  const pc = device(gh, start(), clock), mob = device(gh, start(), clock);
  await pc.pull(); await mob.pull();
  const apply = (loan, qid) => (S) => {
    S.months["2026-11"].applied = true;
    S.months["2026-11"].appliedInfo = { date: "2026-12-01", charity: 1, loan, each: 2 };
    S.settings.loanBalance = 800000 - loan;
    S.qarzaPaid.push({ id: qid, date: "2026-12-01", amount: loan, note: "November 2026", auto: true, mid: "2026-11" });
  };
  await pc.edit(apply(117454, "q-pc"));       // PC: poore data par
  await mob.edit(apply(64057, "q-mob"));      // mobile: purane data par (kam munafa)
  assert.equal(gh.file.qarzaPaid.length, 1, "5: one auto loan record for the month");
  assert.equal(gh.file.qarzaPaid[0].id, "q-pc", "5: the one already on GitHub wins");
  assert.equal(gh.file.settings.loanBalance, 800000 - 117454, "5: loan deducted once");
  assert.equal(gh.file.months["2026-11"].appliedInfo.loan, 117454);
  assert.equal(mob.S().settings.loanBalance, 800000 - 117454, "5: phone's balance corrected");
}

/* ================= 6. Koi tabdeeli nahi: push nahi, aur "pehle se latest" error nahi ================= */
{
  const clock = { t: 2000 };
  const gh = makeGitHub(start());
  const pc = device(gh, start(), clock);
  const r1 = await pc.pull();
  assert.equal(gh.puts, 0, "6: nothing to push");
  assert.equal(r1.ok, false);
  assert.ok(r1.info, "6: info is given, so the UI can tell 'up to date' from an error");
  assert.ok(/latest|up to date/i.test(pc.status), "6: status says up to date");
  /* GitHub band: info nahi aata */
  const down = { api: () => Promise.reject(new Error("Failed to fetch")) };
  const off = device(down, start(), clock);
  const r2 = await off.pull();
  assert.equal(r2.ok, false);
  assert.equal(r2.info, undefined, "6: a real failure has no info");
  assert.ok(/Could not load/i.test(off.status));
  assert.equal(await off.push(), false, "6: push fails cleanly when GitHub is unreachable");
  assert.ok(/Sync failed/i.test(off.status));
}

/* ================= 7. Pehli dafa (base nahi): kuch delete nahi hota, naya waqt jeet-ta he ================= */
{
  const clock = { t: 9000 };
  const remote = start(); remote.__ts = 5000; remote.tickets.push(tk("t7", "Remote only", true));
  const local = start(); local.__ts = 1000; local.tickets.push(tk("t8", "Local only", false)); byId(local, "t2").paid = true;
  const gh = makeGitHub(remote);
  const dev = device(gh, local, clock);
  await dev.pull();
  assert.equal(tids(dev.S()), "t1,t2,t3,t7,t8", "7: union on first sync, nothing dropped");
  assert.equal(byId(dev.S(), "t2").paid, false, "7: without a base the newer side (GitHub) wins a conflict");
  assert.equal(tids(gh.file), "t1,t2,t3,t7,t8", "7: the local-only sale is pushed");
  assert.ok(dev.store.has("ab_sync_base"), "7: base remembered for next time");
}

/* ================= 8. GitHub khali / file nahi ================= */
{
  const clock = { t: 2000 };
  const gh = makeGitHub(null);
  const dev = device(gh, start(), clock);
  await dev.pull();
  assert.equal(tids(gh.file), "t1,t2,t3", "8: first upload when the repo has no file");
}

/* ================= 9. wiring ================= */
assert.ok(html.includes("if(hasTokenSetupLink || !githubSyncConfigured()) autoDistribute();"), "9: month split waits for the pull when sync is on");
assert.ok(!/cacheAirLogos\(\);\s*autoDistribute\(\);/.test(html), "9: no unconditional split before the pull");
assert.ok(html.includes("syncPull(function(){ render(); autoDistribute(); });"), "9: split runs after the pull");
assert.ok(html.includes('if(shaMismatch(e) && tries < 3){ ghSyncSha = null; return doPush(after, tries + 1); }'), "9: a conflict re-merges instead of overwriting");
assert.ok(!html.includes("GitHub had older data — your newer data was sent to GitHub"), "9: old 'newer timestamp wins everything' path is gone");
assert.ok(html.includes('(info ? syncStatusMsg : "✗ Could not load data from GitHub'), "9: Pull now tells 'up to date' from a failure");
assert.ok(html.includes('else init.cache = "no-store";'), "9: GitHub reads are never served from the browser cache");

console.log("Sync merge checks passed (stale phone keeps PC's new sale + paid mark, field merge, deletes, expenses, one month split, up-to-date vs error, first sync, empty repo)");

