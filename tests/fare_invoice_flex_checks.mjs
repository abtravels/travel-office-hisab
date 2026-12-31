/* v3.43: fare card se invoice form, flexible dates ki patti, aur Meezab search ke fixes.
   Run: node tests/fare_invoice_flex_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const worker = fs.readFileSync(new URL("../pricebot-worker.js", import.meta.url), "utf8");
function grab(start, end) {
  const a = html.indexOf(start);
  const b = html.indexOf(end, a);
  assert.ok(a > 0 && b > a, "missing block: " + start);
  return html.slice(a, b);
}

const source =
  grab("var INV_AIRLINES = [", "/* Airline logos") +
  grab("function invIsoAddDays(", "function invArrDateInfo(") +
  grab("function mezBagTokens(", "function mezBagUnit(") +
  grab("function mezPaxFromPayload(", "/* \"2 adults + 1 child") +
  grab("var MEZ_FLEX_SPAN = 3;", "function mezFlexStart(") +
  grab("function mezFlexLabel(", "function mezRenderFlex(") +
  grab("function mezHM(", "function mezInvoiceFare(");
const ctx = vm.createContext({
  MEZ: { flex: null, info: null },
  today: () => "2026-12-20",
  mezRenderFlex() {},
  mezSyncStopBtn() {},
  mezAbortNew: () => null,
  mezFetchSearch: async () => ({ fares: [{ amount: 1000 }] })
});
vm.runInContext(source, ctx);
const run = (code) => vm.runInContext(code, ctx);

/* ---------- Invoice fields from a fare ---------- */
const seg = (from, to, dep, arr) => ({ from, to, departure: dep, arrival: arr });
ctx.fare = {
  trip_type: "round", airline_code: "EK", baggage: "30KG-30KG-25KG",
  pax: { adults: 2, children: 1, infants: 1 },
  legs: [
    { from: "KHI", to: "LHR", departure: "2026-12-27T23:05:00", arrival: "2026-12-28T13:20:00",
      segments: [seg("KHI", "DXB", "2026-12-27T23:05:00", "2026-12-28T00:40:00"),
                 seg("DXB", "LHR", "2026-12-28T03:10:00", "2026-12-28T13:20:00")] },
    { from: "LHR", to: "KHI", departure: "2027-01-20T09:00:00", arrival: "2027-01-20T22:30:00",
      segments: [seg("LHR", "KHI", "2027-01-20T09:00:00", "2027-01-20T22:30:00")] }
  ]
};
ctx.notes = [];
const pf = JSON.parse(run("JSON.stringify(mezInvoiceFields(fare, notes))"));
assert.equal(pf.invTrip, "round");
assert.equal(pf.invAir, "EK");
assert.equal(pf.invFrom + ">" + pf.invTo, "KHI>LHR");
assert.equal(pf.invDate + " " + pf.invTime + " " + pf.invArr, "2026-12-27 23:05 13:20");
assert.equal(pf.invCxFrom, "DXB", "one-stop leg fills the connection airport");
assert.equal(pf.invCxArr1 + " " + pf.invCxDate + " " + pf.invCxTime, "00:40 2026-12-28 03:10");
assert.equal(pf.invRetFrom + ">" + pf.invRetTo, "LHR>KHI");
assert.equal(pf.invRetDate + " " + pf.invRetTime + " " + pf.invRetArr, "2027-01-20 09:00 22:30");
assert.equal(pf.invRetCxFrom, "", "direct return has no connection");
assert.equal(pf.invBag, 30, "going bag = first token of the outbound leg");
assert.equal(pf.invBagRet, "25", "return bag = first token of the return leg");
assert.equal(pf.invPax, 4);
assert.equal(run("notes.length"), 0);

/* one-way, unknown airline, pieces, 2 stops */
ctx.fare2 = { trip_type: "oneway", airline_code: "ZZ", baggage: "1Pieces-1Pieces-1Pieces",
  departure: "2026-12-27T08:00:00", arrival: "2026-12-28T02:00:00",
  segments: [seg("KHI", "DOH", "2026-12-27T08:00:00", "2026-12-27T09:30:00"),
             seg("DOH", "IST", "2026-12-27T12:00:00", "2026-12-27T16:00:00"),
             seg("IST", "LHR", "2026-12-27T22:00:00", "2026-12-28T02:00:00")] };
ctx.notes2 = [];
const pf2 = JSON.parse(run("JSON.stringify(mezInvoiceFields(fare2, notes2))"));
assert.equal(pf2.invTrip, "one");
assert.equal(pf2.invAir, "other", "airline without a logo falls back to Other");
assert.equal(pf2.invFrom + ">" + pf2.invTo, "KHI>LHR");
assert.equal(pf2.invCxFrom, "", "two stops cannot fit the single connection block");
assert.ok(!("invBag" in pf2), "pieces are not written as kg");
assert.equal(pf2.invRetFrom, "", "one-way clears a stale return block");
assert.equal(run("notes2.length"), 2, "user is told about the stops and the baggage");
assert.equal(pf2.invPax, 1);

/* no checked bag = NIL */
ctx.fare3 = { trip_type: "oneway", airline_code: "PK", baggage: "0KG",
  departure: "2026-12-27T08:00:00", arrival: "2026-12-27T10:00:00",
  segments: [seg("KHI", "DXB", "2026-12-27T08:00:00", "2026-12-27T10:00:00")] };
ctx.notes3 = [];
assert.equal(JSON.parse(run("JSON.stringify(mezInvoiceFields(fare3, notes3))")).invBag, 0);

/* ---------- Flexible dates ---------- */
assert.equal(run("mezFlexDates('2026-12-27').join(',')"),
  "2026-12-24,2026-12-25,2026-12-26,2026-12-27,2026-12-28,2026-12-29,2026-12-30");
assert.equal(run("mezFlexDates('2026-12-21').join(',')"),
  "2026-12-20,2026-12-21,2026-12-22,2026-12-23,2026-12-24", "past dates are skipped");
assert.equal(run("mezFlexStay({ trip_type:'round', departure_date:'2026-12-27', return_date:'2027-01-20' })"), 24);
assert.equal(run("mezFlexStay({ trip_type:'oneway', departure_date:'2026-12-27' })"), 0);
assert.equal(run("mezCheapest({ fares:[{amount:90000},{amount:0},{amount:61000}] })"), 61000);
assert.equal(run("mezCheapest({ fares:[] })"), null);
assert.equal(run("mezFlexLabel('2026-12-27')"), "Sun 27 Dec");
const k1 = run("mezFlexKey({ origin:'KHI', destination:'DXB', trip_type:'round', departure_date:'2026-12-27', return_date:'2027-01-06', adults:1 })");
const k2 = run("mezFlexKey({ origin:'KHI', destination:'DXB', trip_type:'round', departure_date:'2026-12-29', return_date:'2027-01-08', adults:1 })");
const k3 = run("mezFlexKey({ origin:'KHI', destination:'DXB', trip_type:'round', departure_date:'2026-12-29', return_date:'2027-01-20', adults:1 })");
assert.equal(k1, k2, "same route/trip on another day keeps the strips");
assert.equal(k1, k3, "date/stay changes keep the strips (dates are not part of the key)");

/* ---------- v4.34: per-leg/date strips ---------- */
assert.equal(run(`MEZ.flex = { base:{ departure_date:'2026-12-27', trip_type:'oneway' },
  strips:[{ kind:'dep', label:'x', sel:'2026-12-27', spanL:0, spanR:0, days:[] }] };
  mezFlexBuildDays(MEZ.flex, 0);
  MEZ.flex.strips[0].days.length;`), 7, "one-way strip starts with ±3 days");
assert.equal(run("mezFlexExtend(0, 1)"), 3, "scrolling right adds three days");
assert.equal(run("MEZ.flex.strips[0].spanR"), 6, "the right edge did not move");
assert.equal(run("MEZ.flex.strips[0].days[MEZ.flex.strips[0].days.length-1].date"), "2027-01-02", "the last loaded date is wrong");
assert.equal(run("mezFlexExtend(0, -1)"), 3, "scrolling left adds three days");
assert.equal(run("MEZ.flex.strips[0].days[0].date"), "2026-12-21", "the first loaded date is wrong");
assert.equal(run("MEZ.flex.strips[0].days.length"), 13, "days were duplicated or lost");
run("MEZ.flex.strips[0].spanR = MEZ_FLEX_MAX;");
assert.equal(run("mezFlexExtend(0, 1)"), 0, "dates load past the ±14 day limit");

/* guzri hui tareekhein dobara nahi aatin — left side band ho jata he */
assert.equal(run("mezFlexDates('2026-12-21').length"), 5, "past dates are skipped when the strip is built");
run(`MEZ.flex = { base:{ departure_date:'2026-12-21', trip_type:'oneway' },
  strips:[{ kind:'dep', label:'x', sel:'2026-12-21', spanL:0, spanR:0, days:[] }] };
  mezFlexBuildDays(MEZ.flex, 0);`);
assert.equal(run("MEZ.flex.strips[0].days.length"), 5, "days before today are not built");
assert.equal(run("mezFlexExtend(0, -1)"), 0, "a date before today was loaded");
assert.equal(run("MEZ.flex.strips[0].spanL"), 14, "the left side is not marked finished");

/* round trip: Going aur Return ki apni apni strips, dates alag */
assert.equal(run(`MEZ.flex = { base:{ origin:'KHI', destination:'DXB', trip_type:'round',
  departure_date:'2026-12-27', return_date:'2027-01-06', adults:1 },
  strips: mezFlexStripsFor({ origin:'KHI', destination:'DXB', trip_type:'round',
    departure_date:'2026-12-27', return_date:'2027-01-06' }).map(function(s){ s.spanL=0; s.spanR=0; s.days=[]; return s; }) };
  mezFlexBuildDays(MEZ.flex, 0); mezFlexBuildDays(MEZ.flex, 1);
  MEZ.flex.strips.length + '|' + MEZ.flex.strips[0].label + '|' + MEZ.flex.strips[1].label;`),
  "2|Going — KHI → DXB|Return — DXB → KHI", "round trip gets Going and Return strips");
assert.equal(run("MEZ.flex.strips[0].days.map(function(d){ return d.date; }).join(',')"),
  "2026-12-25,2026-12-26,2026-12-27,2026-12-28,2026-12-29", "going strip starts ±2 days");
assert.equal(run("MEZ.flex.strips[1].days.map(function(d){ return d.date; }).join(',')"),
  "2027-01-04,2027-01-05,2027-01-06,2027-01-07,2027-01-08", "return strip starts ±2 days");
assert.equal(run("mezFlexDayValid(MEZ.flex, 0, '2027-01-07')"), false, "going date after return date is not valid");
assert.equal(run("mezFlexDayValid(MEZ.flex, 1, '2026-12-26')"), false, "return date before departure is not valid");
const roundRet = JSON.parse(run("JSON.stringify(mezFlexApply(MEZ.flex.base, MEZ.flex.strips[1], '2027-01-08'))"));
assert.equal(roundRet.return_date, "2027-01-08", "return strip changes only the return date");
assert.equal(roundRet.departure_date, "2026-12-27", "return strip keeps departure date fixed");
const roundDep = JSON.parse(run("JSON.stringify(mezFlexApply(MEZ.flex.base, MEZ.flex.strips[0], '2026-12-25'))"));
assert.equal(roundDep.departure_date, "2026-12-25", "going strip changes only the departure date");
assert.equal(roundDep.return_date, "2027-01-06", "going strip keeps return date fixed");

/* multi-city: har leg ki apni strip; ek leg badalne par baqi legs wahi */
assert.equal(run(`MEZ.flex = { base:{ origin:'KHI', destination:'MED', trip_type:'multi',
  departure_date:'2026-12-27', return_date:'', adults:1,
  legs:[{origin:'KHI',destination:'MED',date:'2026-12-27'},{origin:'JED',destination:'KHI',date:'2027-01-06'}] },
  strips: mezFlexStripsFor({ origin:'KHI', destination:'MED', trip_type:'multi',
    legs:[{origin:'KHI',destination:'MED',date:'2026-12-27'},{origin:'JED',destination:'KHI',date:'2027-01-06'}] })
    .map(function(s){ s.spanL=0; s.spanR=0; s.days=[]; return s; }) };
  mezFlexBuildDays(MEZ.flex, 0); mezFlexBuildDays(MEZ.flex, 1);
  MEZ.flex.strips.length + '|' + MEZ.flex.strips[0].label + '|' + MEZ.flex.strips[1].label;`),
  "2|Leg 1 — KHI → MED|Leg 2 — JED → KHI", "multi-city gets one strip per leg");
assert.equal(run("mezFlexDayValid(MEZ.flex, 0, '2027-01-07')"), false, "leg 1 after leg 2 is not valid");
assert.equal(run("mezFlexDayValid(MEZ.flex, 1, '2026-12-26')"), false, "leg 2 before leg 1 is not valid");
assert.equal(run("mezFlexDayValid(MEZ.flex, 1, '2027-01-08')"), true, "leg 2 can move later independently");
assert.deepEqual(JSON.parse(await run(`(async function(){
  var got = null; var old = mezFetchSearch;
  mezFetchSearch = async function(p){ got = p; return { fares: [] }; };
  await mezFlexFetchDay(MEZ.flex, 1, { date:'2027-01-08' });
  var p2 = { departure_date:got.departure_date, ret:got.return_date, legs:got.legs, pages:got.pages, light:got.light };
  await mezFlexFetchDay(MEZ.flex, 0, { date:'2026-12-28' });
  mezFetchSearch = old;
  return JSON.stringify({ first:p2, second:{ departure_date:got.departure_date, legs:got.legs } });
})()`)), {
  first: { departure_date: "2026-12-27", ret: "", pages: 1, light: true, legs: [
    { origin: "KHI", destination: "MED", date: "2026-12-27" },
    { origin: "JED", destination: "KHI", date: "2027-01-08" }
  ] },
  second: { departure_date: "2026-12-28", legs: [
    { origin: "KHI", destination: "MED", date: "2026-12-28" },
    { origin: "JED", destination: "KHI", date: "2027-01-06" }
  ] }
}, "each multi-city strip changes only its own leg date, and flex day searches are light (1 page)");

/* wiring: scroll + ‹ › arrows */
assert.ok(html.includes('data-mez-flex-strip="') && html.includes('data-mez-flex-more="-1"') && html.includes('mez-flex-sec'),
  "the per-leg dates strips have no scroll containers and arrows");
assert.ok(/\.mez-flex\{[^}]*overflow-x:auto/.test(html), "the dates strip does not scroll sideways");
assert.ok(/\.mez-flex-nav\[disabled\]/.test(html), "the arrows have no disabled state");
assert.ok(html.includes("function mezFlexScrollCheck("), "reaching the edge does not load more dates");

/* wiring */
assert.ok(html.includes('id="faFlex"') && html.includes('id="faMeezabFlex"'), "flexible dates checkbox + strip host");
assert.ok(html.includes('var flexOn = flexRequested && picks.length === 1 && flexMultiOk;'),
  "flexible dates only on a single-airport search (one-way / round / multi-city)");
assert.ok(html.includes('var flexMultiOk = trip !== "multi" || (Array.isArray(payload.legs) && payload.legs.length >= 2);'),
  "multi-city flexible dates require complete legs");
assert.ok(!html.includes('flexible.disabled = trip === "multi";'),
  "flexible dates checkbox must stay enabled for multi-city");
assert.ok(html.includes("if(strip.kind === \"ret\") set(\"faRet\", day.date);")
  && html.includes("if(legIds[strip.index]) set(legIds[strip.index], day.date);"),
  "tapping a date must update the matching date field for round / multi-city");
assert.ok(html.includes("var MEZ_FLEX_AUTO_RETRY = 2;") && html.includes("day.autoTries = (day.autoTries || 0) + 1;")
  && html.includes("permanent = /valid future date|tarteeb|alag hone|chahiye|invalid|budget|limit/i.test(msg);"),
  "failed flexible dates must auto-retry (limited, not budget/validation errors)");
assert.ok(html.includes("d.state === \"pending\"") && html.includes("Baqi tareekhein search ho rahi hain"), "auto-retry pending state wiring");
assert.ok(html.includes('data-mez-inv="'), "fare card has the invoice button");
assert.ok(html.indexOf('id="faTrip"') < html.indexOf('id="faDate"'), "trip box sits above the dates");

/* Meezab fixes */
assert.ok(html.includes("else if(!MEZ.fares.length && !MEZ.country) mezShowResults();"), "zero fares shows the empty card, not a spinner");
assert.ok(/if\(MEZ\.country !== C(?: \|\| C\.stopped)?\) return;/.test(html), "a closed or stopped country list stops its lanes");
assert.ok(html.includes("if(okRows.length) mezPendClear();"), "all-failed country run keeps the resume record");
assert.ok(html.includes('"korea":"KR"'), "Korea means South Korea");
assert.ok(html.includes('e1.name === "TimeoutError"'), "a timeout is not retried as a network failure");
assert.ok(worker.includes("if (lostPages) {") && worker.includes("complete = false;"), "a lost page is never reported complete");

/* Invoice + tracker fixes */
assert.ok(html.includes('if(k === "invoice" && !invPrefill) invLinkId = null;'), "an invoice opened from a sale keeps its link");
assert.ok(!html.includes('querySelector(".card.inv-form")') && !html.includes('closest(".card.inv-form")'),
  "the draft only watches the invoice card, not Expenses");
assert.ok(html.includes('<div class="card inv-form inv-card"><h2>Invoice / Ticket'), "invoice card carries its own class");
assert.ok(html.includes('if(dtx && tk.date && (!dtx.value || dtx.value === today())){'), "linking a sale does not overwrite a typed flight date");
assert.ok(html.includes('id="trkChildren"') && html.includes('id="trkLap"') && html.includes('id="trkSeat"'), "tracker form has children and infants");
assert.ok(/children:Number\(\(document\.getElementById\("trkChildren"\)/.test(html), "tracker save sends children");
assert.ok(html.includes("function trkFormCapture()"), "tracker form survives a re-render");
assert.ok(html.includes("((f.trip_type === \"multi\" || f.mixed) ? '' : '<button type=\"button\" class=\"btn small\" data-mez-track="), "no Track button on multi-city or 2-ticket cards");

/* v3.44: saved invoice dobara kholne par wapsi ka bag "jaane jaisa" rahe */
const c2 = vm.createContext({});
vm.runInContext(grab("function invBagKg(", "function invBagLabel(") + grab("function invToCache(", "function openInvoiceForSale("), c2);
const bagRet = (d) => vm.runInContext("invToCache(" + JSON.stringify(d) + ").invBagRet", c2);
assert.equal(bagRet({ trip: "round", bag: 30, bagRet: 30 }), "", "same weight reopens as empty = same as going");
assert.equal(bagRet({ trip: "round", bag: 30, bagRet: 25 }), "25", "a different return weight is kept");
assert.equal(bagRet({ trip: "round", bag: 30, bagRet: 0 }), "0", "an explicit NIL return is kept");
assert.equal(bagRet({ trip: "round", bag: 0, bagRet: 0 }), "");
assert.equal(bagRet({ trip: "one", bag: 20 }), "");
/* v3.44: pages ki hadd se zyada options hon to jawab bata de */
assert.ok(worker.includes("if (total > jobCount * PAGE) output.capped = true;"), "worker flags a capped result");
assert.ok(html.includes("capped:!!j.capped") && html.includes("sirf sab se saste dekhe gaye"), "app shows the capped note");

/* v3.54: worker 1102 (memory limit) par app khud ek dafa halki search kare —
   flexible dates / round trip ki "aadhi fail" searches isi se bachti hain. */
const fetchSrc = grab("async function mezFetchSearch(", "function mezPaxFromPayload(");
assert.ok(/r\.status === 502 \|\| r\.status === 503 \|\| r\.status === 504/.test(fetchSrc), "app does not detect the worker resource limit");
assert.ok(/Object\.assign\(\{\}, body, \{ pages:1, light:true \}\)/.test(fetchSrc), "app does not request smaller pages on retry");
assert.ok(/Error " \+ \(r\.status === 503 \? "1102"/.test(fetchSrc), "the failure message does not explain the worker limit");
assert.ok(/const st = await mezPoll\(cookie, pageBody\(1, 1\)\);/.test(worker), "worker poll loop is not streaming");
assert.ok(!/PAGE_BATCH/.test(worker), "worker still fetches pages in a batch (memory limit)");

console.log("Fare-to-invoice + flexible dates checks passed (legs, connection, baggage, pax; date strip, trip length, edge loading; Meezab state fixes)");
