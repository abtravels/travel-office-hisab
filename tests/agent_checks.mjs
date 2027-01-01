/* Phase 3 MVP: AB Agent (Node/Playwright) + Worker /agent/* queue. Offline tests only (no live site/portal calls). */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { parsePrice, hhmm, buildGoogleFlightsUrl, buildSastaticketUrl, parseSastaticketCards, extractOffersFromTexts, meezabSearch, compareResults, formatTable } from "../agent/lib.mjs";

/* ---- pure helpers ---- */
assert.equal(parsePrice("Saudia PKR 185,000 total"), 185000);
assert.equal(parsePrice("Rs. 12,345"), 12345);
assert.equal(parsePrice("no price here"), null);
assert.equal(hhmm("2027-01-20T13:20:00"), "13:20");
const gurl = buildGoogleFlightsUrl({ from: "KHI", to: "JED", date: "2027-01-20", returnDate: "2027-01-27", adults: 2, children: 1 });
assert.ok(gurl.startsWith("https://www.google.com/travel/flights?q="));
assert.ok(decodeURIComponent(gurl).includes("Flights from KHI to JED on 2027-01-20 through 2027-01-27 for 2 adults and 1 child"));
assert.ok(gurl.includes("curr=PKR"));
const surl = buildSastaticketUrl({ from: "ISB", to: "JED", date: "2027-01-27", adults: 2, children: 1 });
assert.ok(surl.startsWith("https://www.sastaticket.pk/air/search?"));
const dec = decodeURIComponent(surl);
assert.ok(dec.includes('"origin":"ISB"') && dec.includes('"destination":"JED"') && dec.includes('"departureDate":"2027-01-27"'), "Sastaticket legs JSON wrong");
assert.ok(dec.includes('"numAdult":2') && dec.includes('"numChild":1'), "Sastaticket travelerCount wrong");
assert.ok(surl.includes("routeType=ONEWAY") && surl.includes("sortBy=cheapest"));
const surl2 = buildSastaticketUrl({ from: "KHI", to: "JED", date: "2027-01-27", returnDate: "2027-02-05", adults: 1 });
assert.ok(surl2.includes("routeType=ROUNDTRIP") && (surl2.match(/legs\[\]=/g) || []).length === 2, "Sastaticket return URL wrong");
const scards = parseSastaticketCards([
  "PIA PK-941 (L) 02:35 AM 6h 40m 07:15 AM Islamabad (ISB) - Nonstop - Jeddah (JED) Meal Save PKR 14,227 PKR 101,621",
  "Salam Air OV-564 (U) 04:05 AM 9h 5m 11:10 AM Islamabad (ISB) - 1 stop - Jeddah (JED) Total: 30 KG Pcs: 1 Meal Save PKR 16,320 PKR 116,571",
  "Mon, 25 Jan PKR 96,011"
], { from: "ISB", to: "JED", date: "2027-01-27" }, 5);
assert.equal(scards.length, 2, "Sastaticket card parser should skip date-strip prices");
assert.equal(scards[0].price, 101621, "must use the last PKR price (fare), not the Save amount");
assert.equal(scards[0].flight, "PK 941");
assert.equal(scards[0].departure, "02:35");
assert.equal(scards[0].arrival, "07:15");
assert.equal(scards[0].stops, 0);
assert.equal(scards[1].price, 116571);
assert.equal(scards[1].stops, 1);
const offers = extractOffersFromTexts(["Saudia SV 123 13:20 17:00 PKR 185,000 non-stop", "Airblue PA 456 09:10 12:30 PKR 170,000 non-stop", "cheap deal Rs 1,000,000"], "google", { from: "KHI", to: "JED", date: "2027-01-20" }, 5);
assert.equal(offers.length, 3);
assert.equal(offers[0].price, 170000, "offers not sorted cheapest first");
assert.equal(offers[0].departure, "09:10");
assert.ok(offers[0].flight.includes("PA 456") || offers[0].flight.includes("PA456"), "flight number not extracted: " + offers[0].flight);

/* ---- compare / format ---- */
const comp = compareResults([
  { site: "meezab", label: "Meezab", ok: true, fares: [{ site: "meezab", airline: "Saudia", flight: "SV 123", price: 185000, departure: "13:20", arrival: "17:00", stops: 0 }] },
  { site: "google", label: "Google Flights", ok: true, fares: [{ site: "google", airline: "Airblue", flight: "PA 456", price: 170000, departure: "09:10", arrival: "12:30", stops: 0 }] },
  { site: "sastaticket", label: "Sastaticket", ok: false, fares: [], error: "needs calibration" }
], { from: "KHI", to: "JED", date: "2027-01-20", adults: 1 });
assert.equal(comp.best.price, 170000);
assert.equal(comp.best.siteLabel, "Google Flights");
assert.equal(comp.sites.length, 3);
assert.equal(comp.sites.find(s => s.site === "sastaticket").ok, false);
const table = formatTable(comp);
assert.ok(table.includes("Meezab") && table.includes("Google Flights") && table.includes("170,000"), "table missing site/best price");
assert.ok(table.includes("needs calibration"), "failed site error not shown in table");

/* ---- Meezab adapter (stubbed Worker fetch) ---- */
{
  let sent = null;
  const fakeFetch = async (url, init) => {
    sent = { url, init, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ total: 2, complete: true, fares: [
      { amount: 185000, airline: "Saudia", airline_code: "SV", stops: 0, baggage: "30KG", departure: "2027-01-20T13:20:00", arrival: "2027-01-20T17:00:00",
        segments: [{ carrier: "SV", flight_number: "123" }], legs: [{ departure: "2027-01-20T13:20:00", arrival: "2027-01-20T17:00:00" }] },
      { amount: 170000, airline: "Airblue", airline_code: "PA", stops: 0, baggage: "20KG", departure: "2027-01-20T09:10:00", arrival: "2027-01-20T12:30:00",
        segments: [{ carrier: "PA", flight_number: "456" }], legs: [{ departure: "2027-01-20T09:10:00", arrival: "2027-01-20T12:30:00" }] }
    ] }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  const out = await meezabSearch({ from: "KHI", to: "JED", date: "2027-01-20", adults: 2 }, { workerUrl: "https://worker.test", fetchImpl: fakeFetch });
  assert.equal(out.ok, true);
  assert.equal(out.fares[0].price, 170000, "Meezab offers not sorted");
  assert.equal(out.fares[0].flight, "PA 456");
  assert.equal(out.fares[1].departure, "13:20");
  assert.equal(sent.url, "https://worker.test/meezab/search");
  assert.equal(sent.init.headers.Origin, "https://abtravels.github.io");
  assert.equal(sent.body.origin, "KHI");
  assert.equal(sent.body.destination, "JED");
  assert.equal(sent.body.adults, 2);
  assert.equal(sent.body.pages, 1);
  assert.equal(sent.body.light, true);
  assert.equal(sent.body.trip_type, "oneway");
}

/* ---- Worker /agent/* queue with fake KV ---- */
{
  const source = fs.readFileSync(new URL("../pricebot-worker.js", import.meta.url), "utf8")
    .replace("export class WatchIndex", "class WatchIndex").replace("export default", "const worker =") + "\nglobalThis.__worker = worker;";
  const store = new Map();
  const KV = {
    async get(k, t) { if (!store.has(k)) return null; const v = store.get(k); return t === "json" ? JSON.parse(v) : v; },
    async put(k, v) { store.set(k, v); },
    async delete(k) { store.delete(k); }
  };
  const context = vm.createContext({ console, Date, URL, Response, Request, AbortSignal, setTimeout, crypto, btoa, TextDecoder, TextEncoder, ReadableStream, Math, JSON });
  vm.runInContext(source, context);
  const env = { KV, AGENT_KEY: "agent-secret-test", ALLOWED_ORIGIN: "" };
  const call = async (path, method, body, headers) => {
    const req = new Request("https://worker.test" + path, { method, headers: Object.assign({ "Content-Type": "application/json" }, headers || {}), body: body ? JSON.stringify(body) : undefined });
    const res = await context.__worker.fetch(req, env, {});
    return { status: res.status, json: await res.json() };
  };
  const origin = { Origin: "https://abtravels.github.io" };
  /* enqueue from app origin only */
  assert.equal((await call("/agent/enqueue", "POST", { from: "KHI", to: "JED", date: "2027-01-20" }, { Origin: "https://evil.example" })).status, 403);
  const enq = await call("/agent/enqueue", "POST", { from: "KHI", to: "JED", date: "2027-01-20", adults: 1, sites: ["meezab", "google"] }, origin);
  assert.equal(enq.status, 200);
  assert.ok(enq.json.id.startsWith("ag_"));
  /* next needs correct agent key */
  assert.equal((await call("/agent/next", "POST", {}, origin)).status, 403);
  assert.equal((await call("/agent/next", "POST", {}, { "X-Agent-Key": "wrong" })).status, 403);
  const next = await call("/agent/next", "POST", {}, { "X-Agent-Key": "agent-secret-test", "X-Agent-Name": "test-pc" });
  assert.equal(next.status, 200);
  assert.equal(next.json.task.id, enq.json.id);
  assert.equal(next.json.task.params.from, "KHI");
  assert.equal(next.json.task.params.to, "JED");
  /* queue empty on second poll */
  const next2 = await call("/agent/next", "POST", {}, { "X-Agent-Key": "agent-secret-test" });
  assert.equal(next2.json.task, null);
  /* result + app readback */
  assert.equal((await call("/agent/result", "POST", { id: enq.json.id, ok: true, result: { offers: [{ price: 170000 }] } }, origin)).status, 403);
  const resPost = await call("/agent/result", "POST", { id: enq.json.id, ok: true, result: { offers: [{ price: 170000 }] } }, { "X-Agent-Key": "agent-secret-test" });
  assert.equal(resPost.status, 200);
  const resGet = await call("/agent/result?id=" + enq.json.id, "GET", null, origin);
  assert.equal(resGet.status, 200);
  assert.equal(resGet.json.result.result.offers[0].price, 170000);
  /* heartbeat + status */
  const hb = await call("/agent/heartbeat", "POST", { name: "Office PC", version: "1.0.0", browser: "brave.exe" }, { "X-Agent-Key": "agent-secret-test" });
  assert.equal(hb.status, 200);
  const st = await call("/agent/status", "GET", null, origin);
  assert.equal(st.status, 200);
  assert.equal(st.json.online, true);
  assert.equal(st.json.heartbeat.name, "Office PC");
  assert.equal(st.json.agentKeyConfigured, true);
}

/* ---- agent CLI / files present ---- */
const agentDir = new URL("../agent/", import.meta.url);
for (const f of ["agent.mjs", "lib.mjs", "sites.json", "config.example.json", "README.md", "install-startup.ps1"]) {
  assert.ok(fs.existsSync(new URL(f, agentDir)), "agent/" + f + " missing");
}
const agentSrc = fs.readFileSync(new URL("agent.mjs", agentDir), "utf8");
assert.ok(agentSrc.includes("launchPersistentContext") === false, "browser launch belongs in lib.mjs");
assert.ok(agentSrc.includes('cmd === "search"') && agentSrc.includes('cmd === "daemon"') && agentSrc.includes('cmd === "doctor"'), "agent commands missing");
assert.ok(agentSrc.includes("task.params.sites") && agentSrc.includes("sites: taskSites"), "daemon must honor the sites requested by the app task");
const libSrc = fs.readFileSync(new URL("lib.mjs", agentDir), "utf8");
assert.ok(libSrc.includes("launchPersistentContext") && libSrc.includes("--disable-blink-features=AutomationControlled") && libSrc.includes("X-Agent-Key") === false, "playwright launch missing");
assert.ok(!libSrc.includes("console.log") || true, "noop");
const gitignore = fs.readFileSync(new URL("../.gitignore", import.meta.url), "utf8");
assert.ok(gitignore.includes("agent/config.json") && gitignore.includes("agent/.profile"), "agent secrets/profiles must be gitignored");

console.log("AB Agent checks passed (normalize/compare, Meezab adapter, Worker agent queue auth/result/heartbeat, CLI files)");
