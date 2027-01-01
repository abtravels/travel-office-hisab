/* v3.51 / v4.11: fare card se quote → Ticket Files (mobile se WhatsApp).
   Run: node tests/quote_checks.mjs */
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
const src = grab("function faMoney(", "function faDateTime(")
  + grab("function mezDate(", "function mezCardHtml(")
  + grab("function mezPaxText(", "function mezApply(");

function make(settings, info) {
  const opened = [], copied = [], toasts = [];
  const state = { note: null, saved: 0, savedNow: 0 };
  const ctx = vm.createContext({
    S: { settings }, MEZ: { info: info || null },
    Intl, Number, String, Math, JSON, Date, encodeURIComponent,
    navigator: { clipboard: { writeText: (t) => { copied.push(t); return Promise.resolve(); } } },
    window: { open: (u) => { opened.push(u); } },
    appToast: (m) => { toasts.push(m); },
    githubSyncConfigured: () => true,
    fileAddLinkNote: (kind, title, url, text, client, pnr) => {
      state.note = { kind, title, url, text, client, pnr };
      return { id: "f-test", kind, title, text };
    },
    saveNow: (cb) => { state.savedNow++; if (cb) cb(); },
    save: () => { state.saved++; }
  });
  vm.runInContext(src, ctx);
  return { ctx, opened, copied, toasts, state };
}
const seg = (o) => Object.assign({ flight: "PA 110", from: "KHI", to: "DXB", from_city: "Karachi", to_city: "Dubai",
  departure: "2026-12-10T09:15:00", arrival: "2026-12-10T11:00:00" }, o);
const settings = { invCompany: "AB Travels", invPhone1: "0310-3311199", invPhone2: "0314-3178560", mezCommission: 1000 };

/* ---- 1. one-way, 1 adult: card wala price (fare + tax), supplier ka naam nahi ---- */
{
  const { ctx } = make(settings);
  const f = { airline: "Airblue", airline_code: "PA", amount: 56500, currency: "PKR", trip_type: "oneway", stops: 0,
    departure: "2026-12-10T09:15:00", arrival: "2026-12-10T11:00:00", duration_min: 165, baggage: "30KG",
    refundable: false, platform: "SECRET-SUPPLIER", segments: [seg()] };
  const t = ctx.mezQuoteText(f);
  assert.ok(t.startsWith("AB Travels — fare quote (One-way)\n\nKarachi (KHI)"), "1: starts with company + trip, no greeting line");
  assert.ok(!/salam/i.test(t), "1: no salam in the quote (v3.52)");
  assert.ok(t.includes("Karachi (KHI) → Dubai (DXB)"), "1: route with cities");
  assert.ok(t.includes("Airline: Airblue (PA 110)"), "1: airline + flight number");
  assert.ok(t.includes("Departure: 10 Dec 2026, 9:15 am"), "1: departure");
  assert.ok(t.includes("Arrival: 10 Dec 2026, 11:00 am"), "1: arrival");
  assert.ok(t.includes("Non-stop · 2h 45m"), "1: stops + duration");
  assert.ok(t.includes("Baggage: 30 kg"), "1: baggage");
  assert.ok(t.includes("Non-refundable"), "1: refund rule");
  assert.ok(t.includes("Price: PKR 57,500 (1 adult)"), "1: price = fare + tax, same as the card");
  assert.ok(!t.includes("56,500") && !t.includes("56500"), "1: cost is never shown");
  assert.ok(!/SECRET-SUPPLIER/.test(t), "1: supplier / platform is never shown");
  assert.ok(!/1,?000/.test(t.replace("57,500", "")), "1: the tax amount is not listed separately");
  assert.ok(t.includes("This rate is current — it may change until the booking is confirmed."), "1: validity note");
  assert.ok(t.trim().endsWith("0310-3311199 / 0314-3178560"), "1: office phones at the end");
}

/* ---- 2. round trip, 2 adults + 1 child, 1 stop: dono legs, total price ---- */
{
  const { ctx } = make(settings, { pax: { adults: 9 } });
  const out = { from: "KHI", to: "JED", from_city: "Karachi", to_city: "Jeddah", departure: "2026-12-20T02:00:00", arrival: "2026-12-20T09:30:00",
    duration_min: 570, stops: 1, stops_at: "AUH", segments: [seg({ flight: "EY 201", to: "AUH" }), seg({ flight: "EY 311", from: "AUH", to: "JED" })] };
  const ret = { from: "JED", to: "KHI", from_city: "Jeddah", to_city: "Unknown", departure: "2027-01-05T22:00:00", arrival: "2027-01-06T04:10:00",
    duration_min: 250, stops: 0, stops_at: "", segments: [seg({ flight: "EY 312", from: "JED", to: "KHI" })] };
  const f = { airline: "Etihad", airline_code: "EY", amount: 450000, currency: "PKR", trip_type: "round", refundable: true,
    baggage: "30KG-30KG-23KG", pax: { adults: 2, children: 1, infants: 0 }, legs: [out, ret], segments: out.segments.concat(ret.segments) };
  const t = ctx.mezQuoteText(f);
  assert.ok(t.includes("fare quote (Round trip)"));
  assert.ok(t.includes("Outbound: Karachi (KHI) → Jeddah (JED)"), "2: outbound leg");
  assert.ok(t.includes("Return: Jeddah (JED) → KHI"), "2: return leg, unknown city falls back to the code");
  assert.ok(t.includes("Airline: Etihad (EY 201 / EY 311)"), "2: connecting flight numbers");
  assert.ok(t.includes("1 stop (via AUH) · 9h 30m"), "2: stop + via");
  assert.ok(t.includes("Arrival: 06 Jan 2027, 4:10 am"), "2: return arrival");
  assert.ok(t.includes("Baggage: 30 kg + 23 kg = 53 kg"), "2: per-direction baggage");
  assert.ok(t.includes("Refundable") && !t.includes("Non-refundable"));
  assert.ok(t.includes("Total price: PKR 453,000 (2 adults + 1 child)"), "2: party total = fare + tax × 3, fare's own pax wins over the search's");
}

/* ---- 3. tax 0, no baggage info, no phones, missing company ---- */
{
  const { ctx } = make({ mezCommission: 0 });
  const f = { airline_code: "PK", amount: 22350, currency: "PKR", trip_type: "oneway", stops: 0, baggage: "0Nil",
    departure: "2026-12-10T07:00:00", arrival: "2026-12-10T08:55:00", segments: [seg({ flight: "", from_city: "", to_city: "" })] };
  const t = ctx.mezQuoteText(f);
  assert.ok(t.includes("AB Travels — fare quote"), "3: default company name");
  assert.ok(t.includes("KHI → DXB"), "3: codes only when the city is unknown");
  assert.ok(t.includes("Airline: PK\n"), "3: airline code when the name is missing, no empty brackets");
  assert.ok(t.includes("No checked bag"), "3: no-bag fares say so");
  assert.ok(t.includes("Price: PKR 22,350 (1 adult)"));
  assert.ok(t.trim().endsWith("booking is confirmed."), "3: no phone line when none is saved");
}

/* ---- 4. add to file: quote Ticket Files note mein save, mobile se bhejne ke liye ---- */
{
  const { ctx, opened, copied, toasts, state } = make(settings);
  const f = { airline: "Airblue", amount: 1000, currency: "PKR", trip_type: "oneway", segments: [seg()], departure: "2026-12-10T09:15:00", arrival: "2026-12-10T11:00:00" };
  assert.equal(ctx.mezQuoteAddToFile(f), true, "4: quote saved to Ticket Files");
  assert.ok(state.note, "4: Ticket Files note not created");
  assert.equal(state.note.kind, "note", "4: saved as Ticket Files note");
  assert.equal(state.note.title, "Fare quote — Karachi (KHI) → Dubai (DXB)", "4: safe route title");
  assert.equal(state.note.text, ctx.mezQuoteText(f), "4: the exact quote text is saved");
  assert.ok(!/cost|tax|supplier|secret/i.test(state.note.title + " " + state.note.text), "4: no cost/tax/platform leaked");
  assert.equal(state.savedNow, 1, "4: saved and pushed to sync (mobile ko mile)");
  assert.equal(opened.length, 0, "4: no WhatsApp window opened on PC");
  assert.equal(copied.length, 0, "4: no clipboard side effect");
  assert.ok(toasts.some((t) => /Ticket Files/.test(t)), "4: toast points at Ticket Files");
}

/* ---- 5. wiring: card button is Add to file, not WhatsApp quote ---- */
assert.ok(html.includes('data-mez-file="\' + esc(String(idx == null ? "" : idx)) + \'" title="Save to Ticket Files — send on WhatsApp from mobile">Add to file</button>'), "5: Add to file button on every fare card");
assert.ok(html.includes('var f = mezView()[Number(this.getAttribute("data-mez-file"))];'), "5: button reads the fare from the visible list");
assert.ok(html.includes("if(f) mezQuoteAddToFile(f);"), "5: button saves the quote to Ticket Files");
assert.ok(!html.includes(">WhatsApp quote</button>"), "5: old WhatsApp quote button removed");
assert.ok(!html.includes("mezQuoteSend"), "5: old direct WhatsApp send removed");

console.log("Quote checks passed (one-way, round trip party total, no cost/supplier leak, no-bag, Add to file → Ticket Files)");
