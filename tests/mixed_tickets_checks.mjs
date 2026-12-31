/* v3.89: domestic round trip — alag flights (2 tickets) ka sab se sasta jor.
   Run: node tests/mixed_tickets_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");
function grab(start, end) {
  const a = html.indexOf(start);
  const b = html.indexOf(end, a);
  assert.ok(a > 0 && b > a, "missing block: " + start);
  return html.slice(a, b);
}

/* ---- 1. Wiring: kaun kab chalta he ---- */
assert.ok(html.includes("function mezMixedRun("), "mixed run helper missing");
assert.ok(html.includes("? mezMixedFetch(payload, run) : null;"),
  "the mixed fetch is not started alongside the round-trip search");
assert.ok(html.includes("(!flexOn && mezDomestic(payload.origin, payload.destination))"),
  "flexible dates or an international route must not start the mixed fetch");
assert.ok(html.includes("if(!auto) await mezMixedRun(payload, MEZ_RUN_SEQ);"),
  "manual refresh does not refresh the mixed combo");
assert.ok(html.includes("mezFetchSearch(pOut, { pages:1 })") && html.includes("mezFetchSearch(pRet, { pages:1 })"),
  "the two one-way searches must only read the cheapest page");
assert.ok(html.includes('trip_type:"oneway"'), "one-way searches are not marked as one-way");
assert.ok(html.includes("function mezDomestic("), "domestic check missing");
assert.ok(html.includes("if(!mezDomestic(payload.origin, payload.destination)){"),
  "mixed combo is not limited to domestic routes");
assert.ok(html.includes("if(p.airline) return { err:\"airline filter ("),
  "an airline-filtered search should not add a mixed combo");
assert.ok(html.includes("MEZ_MIX_CACHE") && html.includes("MEZ_MIX_TTL"), "mixed combo cache missing");
assert.ok(html.includes("if(MEZ.budget && Number(MEZ.budget.left) < 2) return { err:\"budget\" };"),
  "mixed combo must be skipped when the budget is short");
assert.ok(html.includes("function mezMixedRestore(") && html.includes("mezMixedRestore();"),
  "a tab switch would lose the mixed combo");
assert.ok(html.includes("function mezNote(") && html.includes("MEZ.mixNote) h += "),
  "the results header does not say what happened to the mixed combo");
assert.ok(html.includes("mezNote(\"Separate flights: looking up one-way prices for outbound and return (2 tickets) — takes 20–40 seconds…\")"),
  "the mixed searches run silently");
assert.ok(html.includes("Promise.all(["), "the two one-way searches must run in parallel");
assert.ok(html.includes('if(why === "budget") why = "Meezab\'s searches for today are used up (2 needed)";'),
  "a short budget is not explained");
assert.ok(html.includes("if(tripC === \"round\" && MEZ.payload) mezMixedRun(MEZ.payload, MEZ_RUN_SEQ);"),
  "picking a country row does not fetch the mixed combo");
/* v3.96: flexible dates par jor nahi — button bhi chhupa rahe aur manual ↻ bhi na chalaye. */
assert.ok(html.includes("&& mezDomestic(info.origin, info.destination) && !MEZ.flex)"),
  "the manual button shows on flexible-date searches");
assert.ok(html.includes("if(MEZ.flex){ MEZ.mixNote = \"\"; return; }"),
  "flexible-date searches still spend 2 extra searches on manual refresh");
assert.ok(html.includes("MEZ.mixBusy = true;") && html.includes("mixJob = mixJob.then(function(res){"),
  "the prefetch does not disable the manual button while it runs");
/* v3.91: automatic run kisi wajah se reh jaye to button se dhoonda ja sake —
   aur button ka dikhna hi naya version chalne ki nishani he. */
assert.ok(html.includes('id="mezMixBtn"'), "no manual button for the mixed combo");
assert.ok(html.includes('var mixB = el("mezMixBtn");'), "the manual mixed button is not wired");
/* v3.93: button kabhi "kuch na kare" nahi — payload MEZ.info se banta he, aur
   jor mile to note batata he ke card kahan he (filter ki wajah se chhupa ho to bhi). */
assert.ok(html.includes("function mezMixPayload("), "the button cannot rebuild a payload without MEZ.payload");
assert.ok(html.includes("mezMixedRun(mezMixPayload(), MEZ_RUN_SEQ);"), "the button does not use the rebuilt payload");
assert.ok(html.includes("✓ Separate flights — outbound "), "no success note saying where the card is");
assert.ok(html.includes("cheaper than the cheapest round trip"), "the note does not compare with the cheapest round trip");
assert.ok(html.includes("Hidden by the card filter (airline / stops / baggage)"));
assert.ok(html.includes("!list.some(function(f){ return f.mixed; })"),
  "the button hides even when the combo is filtered out of the list");
assert.ok(html.includes("keepMix"), "a refresh would drop the mixed combo");
assert.ok(html.includes("2 tickets · separate flights"), "the mixed card has no 2-ticket chip");
assert.ok(html.includes("Two separate tickets"), "the mixed card does not explain the two tickets");
assert.ok(html.includes("2 separate tickets — outbound and return are on different flights/airlines."),
  "the WhatsApp quote does not say two tickets");

/* ---- 2. Funkshan: do one-way fares → ek round-trip card ---- */
const src = grab("function mezQuoteLegs(", "function mezQuotePlace(")
  + grab("var MEZ_PK_CODES", "function mezMixedKey(")
  + grab("function mezMixedKey(", "function mezFareCarriers(")
  + grab("function mezFareCarriers(", "function mezMixedFare(")
  + grab("function mezMixedFare(", "function mezMixedApply(");
const ctx = vm.createContext({ Date, Number, String, Math, Object, Array, JSON,
  airportList: () => null,
  airportFind: (c) => ({
  KHI: { iata: "KHI", country: "Pakistan" }, LHE: { iata: "LHE", country: "Pakistan" },
  DXB: { iata: "DXB", country: "United Arab Emirates" }
})[c] || null });
vm.runInContext(src, ctx);

const seg = (o) => Object.assign({ flight: "PA 401", carrier: "PA", from: "KHI", to: "LHE", from_city: "Karachi",
  to_city: "Lahore", departure: "2026-12-20T08:00:00", arrival: "2026-12-20T10:00:00" }, o);
const out = { amount: 12000, currency: "PKR", airline: "Airblue", airline_code: "PA", per_adult: 12000,
  refundable: true, baggage: "30KG", seats: "4", stops: 0, duration_min: 105,
  departure: "2026-12-20T08:00:00", arrival: "2026-12-20T10:00:00", segments: [seg()] };
const ret = { amount: 9500, currency: "PKR", airline: "PIA", airline_code: "PK", per_adult: 9500,
  refundable: false, baggage: "20KG", seats: "2", stops: 1, duration_min: 180,
  departure: "2026-12-25T18:00:00", arrival: "2026-12-25T21:00:00",
  segments: [seg({ flight: "PK 302", carrier: "PK", from: "LHE", to: "KHI", from_city: "Lahore",
    to_city: "Karachi", departure: "2026-12-25T18:00:00", arrival: "2026-12-25T19:45:00" })] };

const f = ctx.mezMixedFare(out, ret);
assert.equal(f.amount, 21500, "price must be the sum of both tickets");
assert.equal(f.mixed, true);
assert.equal(f.trip_type, "round");
assert.equal(f.legs.length, 2, "the card must show outbound and return as separate legs");
assert.equal(f.legs[0].segments[0].flight, "PA 401");
assert.equal(f.legs[1].segments[0].flight, "PK 302", "the return leg must keep its own flight");
assert.equal(f.airline, "Airblue + PIA");
/* Ek hi airline dono taraf ho to naam ek dafa (PIA + PIA nahi). */
assert.equal(ctx.mezMixedFare(out, out).airline, "Airblue", "same airline must not repeat");
assert.equal(f.airline_codes.join(","), "PA,PK");
assert.equal(f.baggage, "30KG");
assert.equal(f.baggage_ret, "20KG", "each ticket keeps its own baggage");
assert.equal(f.refundable, false, "both tickets must be refundable");
assert.equal(f.seats, 2);
assert.equal(f.stops, 1);
assert.equal(f.duration_min, 285);
assert.equal(f.per_adult, 21500, "per-person fares add up");
assert.equal(f.per_child, 0, "a missing per-person fare gives no breakdown, not a wrong one");
assert.equal(f.departure, "2026-12-20T08:00:00");
assert.equal(f.arrival, "2026-12-25T21:00:00");
assert.ok(Number(f.mixed_at) > 0);
assert.equal(ctx.mezFareCarriers(f).join(","), "PA,PK", "the airline filter must see both airlines");

/* Domestic hi — KHI–LHE he, KHI–DXB nahi. */
assert.equal(ctx.mezDomestic("KHI", "LHE"), true);
assert.equal(ctx.mezDomestic("KHI", "DXB"), false);
assert.equal(ctx.mezDomestic("KHI", "XXX"), false);
assert.equal(ctx.mezDomestic("", ""), false);

/* Airport list load na hui ho to bhi domestic pata chale (built-in PK list). */
const fctx = vm.createContext({ Date, Number, String, Math, Object, Array, JSON,
  airportList: () => null, airportFind: () => null });
vm.runInContext(grab("var MEZ_PK_CODES", "function mezMixedKey("), fctx);
assert.equal(fctx.mezDomestic("KHI", "LHE"), true, "domestic must work before the airport list loads");
assert.equal(fctx.mezDomestic("KHI", "DXB"), false, "an unknown code is not domestic");
assert.equal(fctx.mezDomestic("khi", "lhe"), true, "codes are compared in upper case");

/* Cache key: route + dates + party, warna purana jor nayi search par chipak jaye. */
const k1 = ctx.mezMixedKey({ origin: "KHI", destination: "LHE", departure_date: "2026-12-20",
  return_date: "2026-12-25", adults: 1, cabin_class: "economy" });
const k2 = ctx.mezMixedKey({ origin: "KHI", destination: "LHE", departure_date: "2026-12-20",
  return_date: "2026-12-26", adults: 1, cabin_class: "economy" });
const k3 = ctx.mezMixedKey({ origin: "KHI", destination: "LHE", departure_date: "2026-12-20",
  return_date: "2026-12-25", adults: 1, cabin_class: "economy" });
assert.equal(k1, k3, "the same search must reuse the cached combo");
assert.notEqual(k1, k2, "a different return date must not reuse the old combo");
assert.notEqual(k1, ctx.mezMixedKey({ origin:"KHI", destination:"LHE", departure_date:"2026-12-20",
  return_date:"2026-12-25", adults:1, cabin_class:"economy", airline:"PK" }), "filtered search inherited another airline's combo");

/* ---- 3. WhatsApp quote: do tickets ka price aur baggage saaf ---- */
const quoteSrc = grab("function faMoney(", "function faDateTime(")
  + grab("function mezDate(", "function mezCardHtml(")
  + grab("function mezPaxText(", "function mezApply(");
const qctx = vm.createContext({ S: { settings: { invCompany: "AB Travels", mezCommission: 1000 } },
  MEZ: { info: null }, Intl, Number, String, Math, JSON, Date, airportFind: () => null });
vm.runInContext(quoteSrc, qctx);
const q = qctx.mezQuoteText(f);
assert.ok(q.includes("fare quote (Round trip — 2 tickets)"), "the quote must say two tickets");
assert.ok(q.includes("2 separate tickets"), "the quote must warn about the separate tickets");
assert.ok(q.includes("Baggage: outbound 30 kg · return 20 kg"), "each ticket's baggage is listed separately");
assert.ok(q.includes("Price: PKR 22,500 (1 adult)"), "the quote price is both tickets plus tax, like the card");

console.log("mixed_tickets_checks: OK");
