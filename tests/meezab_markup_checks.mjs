/* v4.17: Meezab markup "M" chip — click par markup, 10 second baad khud chhup jaye.
   Run: node tests/meezab_markup_checks.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const workerSource = fs.readFileSync(new URL("../pricebot-worker.js", import.meta.url), "utf8")
  .replace("export class WatchIndex", "class WatchIndex").replace("export default", "const worker =");
const context = vm.createContext({ console, Date, URL, Response, Request, AbortSignal, setTimeout, crypto, btoa,
  TextDecoder, TextEncoder, ReadableStream });
vm.runInContext(workerSource, context);

/* ---- worker: raw WithPM total minus pre-markup agent total ---- */
const dep = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
const q = { origin:"KHI", destination:"ISB", departure_date:dep };
context.q = q;
context.res = {
  SearchUpdateResult:{isSearchCompleted:true},
  Flight_Result:{totalResultCount:2, flightDataSet:{
    FlightOption:[
      { ID:1, Agent_Currency:"PKR", OptionTotal_WithPM_Agent_Currency_Amount:43350,
        OptionTotal_Agent_Currency_Amount:43050, PerAdultTotal_WithPM_Agent_Currency_Amount:43350,
        PerAdult_PM_Markup_Agent_Currency_Amount:300, PM_Agent_AdultMarkupAmount:300,
        PM_Agent_Domestic_Markup_Value:300, isDomestic:true,
        ValidatingCarrier:"PF", ValidatingCarrierName:"AirSial", Sys_SupplierID:101 },
      { ID:2, Agent_Currency:"PKR", OptionTotal_WithPM_Agent_Currency_Amount:50500,
        OptionTotal_Agent_Currency_Amount:50000, PerAdult_PM_Markup_Agent_Currency_Amount:500,
        isDomestic:false, ValidatingCarrier:"EK", ValidatingCarrierName:"Emirates" }
    ],
    FlightData:[{ ID:10, FlightOptionID:1, FlightDuration:120 }, { ID:20, FlightOptionID:2, FlightDuration:300 }],
    FlightSegment:[
      { ID:11, FlightDataID:10, DepartureIata:"KHI", ArrivalIata:"ISB",
        DepartureDate:dep+"T09:00:00", ArrivalDate:dep+"T11:00:00",
        MarketingAirline:"PF", FlightNumber:"101", AirCraft:"320", FlightMinutes:120 },
      { ID:21, FlightDataID:20, DepartureIata:"KHI", ArrivalIata:"ISB",
        DepartureDate:dep+"T10:00:00", ArrivalDate:dep+"T14:00:00",
        MarketingAirline:"EK", FlightNumber:"601", AirCraft:"772", FlightMinutes:300 }
    ]
  }}
};
const out = vm.runInContext("mezNormalize(res, mezQuery(q))", context);
assert.equal(out.fares.length, 2);
const airsial = out.fares.find((f) => f.airline_code === "PF");
const intl = out.fares.find((f) => f.airline_code === "EK");
assert.equal(airsial.meezab_markup, 300, "domestic markup should be WithPM - agent total (300)");
assert.equal(airsial.meezab_markup_adt, 300);
assert.equal(airsial.meezab_base_total, 43050);
assert.equal(airsial.meezab_domestic, true);
assert.equal(intl.meezab_markup, 500, "international markup should be 500");
assert.equal(intl.meezab_domestic, false);

/* ---- app: M chip, markup text, 10 second auto-hide ---- */
const cards = fs.readFileSync(new URL("../app/fare-cards.js", import.meta.url), "utf8");
const results = fs.readFileSync(new URL("../app/fare-results.js", import.meta.url), "utf8");
assert.ok(cards.includes('class="mez-chip mez-m" data-mez-m="'), "M chip missing on fare cards");
assert.ok(cards.includes(">M</button>"), "M chip label missing");
assert.ok(cards.includes('class="mez-minfo" data-mez-minfo="'), "markup info box missing");
assert.ok(cards.includes("function mezMarkupText(f)"), "markup text helper missing");
assert.ok(cards.includes("Meezab markup: "), "markup text label missing");
assert.ok(cards.includes("before markup "), "pre-markup base not shown");
assert.ok(results.includes('data-mez-m') && results.includes("mezMarkupTimers"), "M click handler missing");
assert.ok(results.includes("}, 10000);"), "markup should hide after 10 seconds");
assert.ok(results.includes("box.textContent = mezMarkupText(f);"), "click does not show markup");
assert.ok(html.includes('class="mez-chip mez-m" data-mez-m="'), "deployed bundle lacks M chip");
assert.ok(html.includes("}, 10000);"), "deployed bundle lacks 10-second hide");

/* client quote must never contain Meezab markup */
const quoteFn = cards.slice(cards.indexOf("function mezQuoteText("), cards.indexOf("function mezQuoteTitle("));
assert.ok(!/meezab_markup|meezab_base/.test(quoteFn), "Meezab markup leaked into the client quote");
assert.ok(!/meezab_markup/.test(fs.readFileSync(new URL("../app/invoice-template.js", import.meta.url), "utf8")),
  "Meezab markup leaked into the invoice");

console.log("Meezab markup checks passed (worker fields, M chip, 10s auto-hide, quote privacy)");
