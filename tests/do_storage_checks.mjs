/* DO storage checks (v3.56): tracker records and the Meezab daily counter live
   in the Durable Object, not in Workers KV. Runs the real WatchIndex class with
   an in-memory storage stub, so a migration or key-prefix mistake is caught. */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync(new URL("../pricebot-worker.js", import.meta.url), "utf8")
  .replace("export class WatchIndex", "class WatchIndex")
  .replace("export default", "const worker =");
const context = vm.createContext({
  console, Date, Math, JSON, URL, Response, Request, Headers, AbortSignal,
  setTimeout, clearTimeout, crypto, btoa, TextDecoder, TextEncoder, ReadableStream
});
vm.runInContext(source + "\nglobalThis.__WatchIndex = WatchIndex;", context);
const WatchIndex = context.__WatchIndex;

class Storage {
  constructor() { this.map = new Map(); }
  async get(k) { return this.map.has(k) ? this.map.get(k) : undefined; }
  async put(k, v) { this.map.set(k, v); return this; }
  async delete(k) { return this.map.delete(k); }
  async list(opts) {
    const prefix = (opts && opts.prefix) || "";
    return new Map([...this.map].filter(([k]) => k.indexOf(prefix) === 0));
  }
}

function fakeKV(records) {
  const map = new Map(Object.entries(records || {}));
  const ops = { get: 0, put: 0, list: 0, delete: 0 };
  return {
    map, ops,
    async get(k) { ops.get++; return map.has(k) ? map.get(k) : null; },
    async put(k, v) { ops.put++; map.set(k, v); },
    async delete(k) { ops.delete++; map.delete(k); },
    async list(opts) {
      ops.list++;
      const prefix = (opts && opts.prefix) || "";
      return { keys: [...map.keys()].filter(k => k.indexOf(prefix) === 0).map(name => ({ name })), list_complete: true };
    }
  };
}

function namespace(env) {
  const storage = new Storage();
  let boot = Promise.resolve();
  let instance = null;
  let chain = Promise.resolve();
  const state = {
    storage,
    blockConcurrencyWhile(fn) { boot = boot.then(fn); return boot; }
  };
  const ns = {
    storage,
    idFromName: (n) => n,
    get() {
      return {
        fetch(url, init) {
          const run = chain.then(async () => {
            if (!instance) instance = new WatchIndex(state, env);
            await boot;
            return instance.fetch(new Request(url, init));
          });
          chain = run.catch(() => {});
          return run;
        }
      };
    }
  };
  return ns;
}

async function call(ns, body) {
  const stub = ns.get(ns.idFromName("team-watches"));
  const r = await stub.fetch("https://watch-index/", {
    method: "POST", body: JSON.stringify(body)
  });
  assert.equal(r.ok, true);
  return r.json();
}

/* ---- tracker migration and record store ---- */
{
  const legacy = { id: "old1", origin: "KHI", destination: "DXB", departure: "2027-01-10",
    history: [{ at: 1, amount: 50000 }], createdAt: 1 };
  const kv = fakeKV({ "tr:old1": JSON.stringify(legacy) });
  const env = { KV: kv };
  env.WATCH_INDEX_DO = namespace(env);

  const listed = await call(env.WATCH_INDEX_DO, { action: "track-list" });
  assert.equal(listed.length, 1, "legacy KV tracker was not migrated");
  assert.equal(listed[0].id, "old1");
  assert.ok(env.WATCH_INDEX_DO.storage.map.has("tracker:tr:old1"), "record key not in DO");
  assert.ok(kv.ops.put === 0, "migration wrote to KV");

  const fresh = { id: "new2", origin: "LHE", destination: "JED", departure: "2027-02-10",
    history: [], createdAt: 2 };
  await call(env.WATCH_INDEX_DO, { action: "track-save", payload: { tracker: fresh } });
  const both = await call(env.WATCH_INDEX_DO, { action: "track-list" });
  assert.equal(both.length, 2, "new tracker not listed");
  assert.ok(both.some(t => t.id === "new2"));

  await call(env.WATCH_INDEX_DO, { action: "track-remove", payload: { id: "new2" } });
  const left = await call(env.WATCH_INDEX_DO, { action: "track-list" });
  assert.equal(left.length, 1, "removed tracker still listed");
  assert.equal(kv.ops.put, 0, "tracker operations wrote to KV");
  assert.equal(kv.ops.delete, 0, "tracker removal touched KV");
}

/* ---- Meezab daily counter: migrate today's KV count once, then DO only ---- */
{
  const day = new Date().toISOString().slice(0, 10);
  const resetAt = Date.parse(new Date().toISOString().slice(0, 10) + "T00:00:00Z") + 86400000;
  const kv = fakeKV({ ["meezab:budget:" + day]: "9" });
  const env = { KV: kv };
  env.WATCH_INDEX_DO = namespace(env);
  const payload = { key: "meezab:budget:" + day, cap: 12, resetAt };

  const before = await call(env.WATCH_INDEX_DO, { action: "mez-budget", payload });
  assert.equal(before.used, 9, "today's KV count was not imported");
  const once = await call(env.WATCH_INDEX_DO, { action: "mez-budget", payload: Object.assign({}, payload, { consume: true }) });
  assert.equal(once.used, 10, "spend not serialized in DO");
  const twice = await call(env.WATCH_INDEX_DO, { action: "mez-budget", payload: Object.assign({}, payload, { consume: true }) });
  assert.equal(twice.used, 11);
  const readOnly = await call(env.WATCH_INDEX_DO, { action: "mez-budget", payload });
  assert.equal(readOnly.used, 11, "a read must not spend a search");
  await call(env.WATCH_INDEX_DO, { action: "mez-budget", payload: Object.assign({}, payload, { consume: true }) });
  const over = await call(env.WATCH_INDEX_DO, { action: "mez-budget", payload: Object.assign({}, payload, { consume: true }) });
  assert.equal(over.ok, false, "cap not enforced in DO");
  assert.equal(over.used, 12);
  assert.equal(kv.ops.put, 0, "the daily counter wrote to KV");
}

/* ---- source-level guarantees ---- */
const trackerCall = source.slice(source.indexOf("async function trackCheck("), source.indexOf("/* Alert bhejein"));
assert.ok(trackerCall.indexOf("mezRunSearch(env, mezQuery(trackQuery(t)), { fresh: true })") > 0,
  "tracker no longer forces a live search");
assert.ok(source.indexOf("if (output.complete && !output.capped && writeCache) {") > 0,
  "manual cache write was lost");
assert.ok(source.indexOf("const writeCache = !fresh;") > 0,
  "automatic tracker would still write a result cache");

console.log("DO storage checks passed: tracker migration/store and Meezab budget stay out of KV.");
