/* ---------- Meezab results: friendly cards + paging (v2.76) ---------- */
/* stage/error DOM se alag rakhe jate hain — tab badalne par app.innerHTML dobara banti he,
   is liye "search chal rahi he" / error ka message state se wapas banaya jata he (v2.82). */
var MEZ = { fares: [], info: null, page: 1, size: 10, sort: "price", stops: "all", baggage: "all", airline: "",
  busy: false, payload: null, lastRunAt: 0, autoErr: "", country: null, auto: 5,
  budget: null,
  stage: "", stageNote: "", error: "", stageAt: 0,
  /* Tab switch / phone sleep par chal rahi search adhoori reh jati he — ye fields
     usay wapas chalane ke liye hain (v2.82). */
  pending: null, retry: 0, runStart: 0, countryRun: null,
  /* Alag flights (2 tickets) ka jor — header mein haal dikhane ke liye (v3.90). */
  mixNote: "", mixBusy: false };
/* Har nayi search ka number — purani run (watchdog ke baad bhi zinda) nayi ka haal na chhede. */
var MEZ_RUN_SEQ = 0;
var MEZAB_BTN_LABEL = "Meezab Air — live PKR fares";
/* Portal jaisa poora party — ads portal bhi 10/10/10 tak search karta he. */
var MEZ_MAX_ADULTS = 10, MEZ_MAX_CHILDREN = 10, MEZ_MAX_INFANTS = 10;
try{
  var _mezAuto = localStorage.getItem("ab_mez_auto");
  if(_mezAuto !== null && _mezAuto !== "") MEZ.auto = Number(_mezAuto) || 0;
}catch(e){}
function mezDate(s){
  var m = String(s||"").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(!m) return "";
  var months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return m[3] + " " + months[Number(m[2])-1] + " " + m[1];
}
function mezTime(s){
  var m = String(s||"").match(/T(\d{2}):(\d{2})/);
  if(!m) return "";
  var hh = Number(m[1]);
  var ampm = hh >= 12 ? "pm" : "am";
  var h12 = hh % 12; if(h12 === 0) h12 = 12;
  return h12 + ":" + m[2] + " " + ampm;
}
function mezStamp(iso){
  var d = new Date(String(iso||""));
  if(isNaN(d.getTime())) return "";
  try{
    return new Intl.DateTimeFormat("en-GB", { timeZone:"Asia/Karachi", day:"2-digit", month:"short",
      hour:"2-digit", minute:"2-digit", hour12:true }).format(d) + " PKT";
  }catch(e){ return d.toISOString().slice(0,16).replace("T"," ") + " UTC"; }
}
function mezAircraft(code){
  var c = String(code||"").toUpperCase();
  var map = { "320":"Airbus A320", "32N":"Airbus A320neo", "321":"Airbus A321", "32Q":"Airbus A321neo", "319":"Airbus A319",
    "333":"Airbus A330-300", "332":"Airbus A330-200", "359":"Airbus A350-900", "351":"Airbus A350-1000", "388":"Airbus A380",
    "738":"Boeing 737-800", "73H":"Boeing 737-800", "73V":"Boeing 737-800", "7M8":"Boeing 737 MAX 8", "7M9":"Boeing 737 MAX 9",
    "772":"Boeing 777-200", "773":"Boeing 777-300", "77W":"Boeing 777-300ER", "788":"Boeing 787-8", "789":"Boeing 787-9",
    "78X":"Boeing 787-10", "AT7":"ATR 72", "ATR":"ATR 72", "E90":"Embraer E190", "E95":"Embraer E195",
    "32A":"Airbus A320", "32B":"Airbus A321", "32S":"Airbus A320", "BUS":"Bus" };
  return map[c] || c;
}
function mezCity(name){
  var s = String(name||"").trim();
  return /^unknown$/i.test(s) ? "" : s;
}
/* Portal ka baggage string har SEGMENT ka ek token hota he, outbound pehle
   phir return: "25KG-25KG", "50Pounds-50Pounds-50Pounds", "1Pieces-1Pieces",
   "0NA-0NA-30KG-30KG". Har direction ka allowance us leg ka pehla token he
   (portal bhi ek direction par ek hi weight likhta he). */
function mezBagTokens(b){
  return String(b||"").split("-").map(function(raw){
    var m = String(raw||"").trim().match(/^(\d+)\s*([A-Za-z]+)?$/);
    if(!m) return null;
    var n = Number(m[1]) || 0;
    if(!n) return null;
    var u = String(m[2]||"").toLowerCase();
    var unit = /pound|lb/.test(u) ? "lb" : (/piece|pc/.test(u) ? "pc" : "kg");
    return { n:n, unit:unit };
  });
}
function mezBagUnit(n, unit){
  if(unit === "pc") return n + (n === 1 ? " piece" : " pieces");
  if(unit === "lb") return n + " lb";
  return n + " kg";
}
/* legs: [{segments:[...]}, ...] — token count per leg se direction pata chalta he. */
function mezBagSummary(b, legs){
  var toks = mezBagTokens(b);
  if(!toks.some(Boolean)) return null;
  var counts = (legs && legs.length)
    ? legs.map(function(g){ return Math.max(1, (g && g.segments && g.segments.length) || 1); })
    : [1];
  var idx = 0, perLeg = [];
  counts.forEach(function(c){
    var first = null;
    for(var i = 0; i < c && idx < toks.length; i++, idx++){ if(!first && toks[idx]) first = toks[idx]; }
    perLeg.push(first);
  });
  if(!perLeg.some(Boolean)) return null;
  var used = perLeg.filter(Boolean);
  var unit = used[0].unit;
  var same = used.every(function(t){ return t.unit === unit; });
  var all = perLeg.every(Boolean);
  var total = (same && all && used.length > 1) ? used.reduce(function(s,t){ return s + t.n; }, 0) : 0;
  var parts = perLeg.map(function(t){ return t ? mezBagUnit(t.n, t.unit) : "no bag"; });
  var text = parts.join(" + ") + (total ? " = " + mezBagUnit(total, unit) : "");
  var dirs = parts.map(function(p, i){
    return (perLeg.length > 1 ? (i === 0 ? "outbound" : (i === 1 ? "return" : "leg " + (i+1))) + " " : "") + p;
  }).join(" · ");
  return { text:text, dirs:dirs, total:total, unit:unit, parts:parts };
}
/* "checked" / "none" / "unknown" — filter ke liye. */
function mezBagState(b){
  var raw = String(b||"").trim();
  if(!raw) return "unknown";
  if(mezBagTokens(b).some(Boolean)) return "checked";
  if(/(^|-)0|nil/i.test(raw)) return "none";
  return "checked";
}
function mezBaggageLabel(b, legs){
  var s = mezBagSummary(b, legs);
  if(s) return "Baggage " + s.text;
  var raw = String(b||"").trim();
  if(!raw) return "";
  return /(^|-)0|nil/i.test(raw) ? "No checked bag" : "";
}
/* Baggage string ("30KG-30KG" / "0Nil" / "0Kilograms-0Kilograms") se pehla
   checked-bag weight. -1 ka matlab portal ne kuch nahi bataya. */
function mezBagKg(b){
  var s = String(b||"");
  var m = s.match(/(\d+)\s*kg/i) || s.match(/^(\d+)/) || s.match(/(\d+)/);
  return m ? Number(m[1]) : -1;
}
/* Har airline ka sab se sasta fare (stops/baggage filter ke baad, airline filter se pehle). */
function mezAirlineStats(list){
  var map = {}, order = [];
  list.forEach(function(f){
    var code = String(f.airline_code || "").toUpperCase() || "?";
    if(!map[code]){ map[code] = { code:code, name:f.airline || code, cheapest:f.amount, count:0 }; order.push(code); }
    map[code].count++;
    if(f.amount < map[code].cheapest) map[code].cheapest = f.amount;
  });
  return order.map(function(c){ return map[c]; }).sort(function(a, b){ return a.cheapest - b.cheapest; });
}
/* Booking ID par ye supplier available nahi (view-only ID se aata he) —
   card aur suppliers list par chhota "view-only" tag lagta he. */
var MEZ_VIEW_ONLY_PLATFORMS = { "Airblue direct": true };
function mezIsViewOnlyPlatform(name){
  return !!MEZ_VIEW_ONLY_PLATFORMS[String(name || "").trim()];
}
/* Har supplier/platform ka sab se sasta fare + count (suppliers list ke liye). */
function mezSupplierStats(list){
  var map = {}, order = [];
  list.forEach(function(f){
    var p = String(f.platform || "").trim();
    if(!p) return;
    if(!map[p]){ map[p] = { name:p, cheapest:f.amount, count:0 }; order.push(p); }
    map[p].count++;
    if(f.amount < map[p].cheapest) map[p].cheapest = f.amount;
  });
  return order.map(function(p){ return map[p]; }).sort(function(a, b){ return a.cheapest - b.cheapest; });
}
function mezLogoHtml(code, name){
  var c = String(code||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,3);
  if(!/^[A-Z0-9]{2,3}$/.test(c)){
    return '<div class="mez-logo"><span>' + esc(String(name||"?").slice(0,2).toUpperCase()) + '</span></div>';
  }
  return '<div class="mez-logo"><img src="' + esc(absAsset("airlines/" + encodeURIComponent(c) + ".png")) + '"'
    + ' alt="' + esc(c) + '" data-code="' + esc(c) + '" data-step="1" onerror="mezLogoFail(this)"></div>';
}
function mezLogoFail(img){
  var code = img.getAttribute("data-code") || "";
  if(img.getAttribute("data-step") !== "2"){
    img.setAttribute("data-step","2");
    img.src = "https://images.kiwi.com/airlines/64/" + encodeURIComponent(code) + ".png";
    return;
  }
  var box = img.parentNode;
  if(box) box.innerHTML = '<span>' + esc(code.slice(0,3)) + '</span>';
}
/* Chhoti airline strip ke liye sirf icon (onerror par naam wala text nahi hatta). */
function mezAirIcon(code){
  var c = String(code||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,3);
  if(!/^[A-Z0-9]{2,3}$/.test(c)) return "";
  return '<img src="' + esc(absAsset("airlines/" + encodeURIComponent(c) + ".png")) + '" alt="" data-code="' + esc(c)
    + '" data-step="1" onerror="mezAirIconFail(this)">';
}
function mezAirIconFail(img){
  var code = img.getAttribute("data-code") || "";
  if(img.getAttribute("data-step") !== "2"){
    img.setAttribute("data-step","2");
    img.src = "https://images.kiwi.com/airlines/64/" + encodeURIComponent(code) + ".png";
    return;
  }
  img.style.display = "none";
}
function mezStopsText(f){
  var n = Number(f.stops) || 0;
  return n ? (n + " stop" + (n > 1 ? "s" : "")) : "Non-stop";
}
/* Round trip / multi-city: sab se zyada stops wali leg ginti he — warna "Non-stop only"
   mein wo fare bhi aa jata he jis ki wapsi 1 stop ki ho. */
function mezFareStops(f){
  var legs = (f && f.legs) || [];
  if(legs.length < 2) return Number(f && f.stops) || 0;
  return legs.reduce(function(m, g){ return Math.max(m, Number(g && g.stops) || 0); }, 0);
}
/* "Layover (lowest first)" ke liye — itinerary ka kul connection wait (minute).
   Round trip / multi-city mein har leg ka layover jod dete hain; non-stop par 0. */
function mezFareLayover(f){
  var groups = (f && f.legs && f.legs.length) ? f.legs : [f || {}];
  var total = 0;
  groups.forEach(function(g){
    (g.segments || []).forEach(function(s, i){
      if(i) total += Number(s.layover_min) || 0;
    });
  });
  return total;
}
/* Multi-city ka route: legs judi hon to "KHI → DXB → LHR", warna har leg alag. */
function mezLegsRoute(legs){
  var chain = legs.every(function(l, i){ return !i || legs[i - 1].destination === l.origin; });
  if(chain) return legs.map(function(l){ return l.origin; }).concat([legs[legs.length - 1].destination]).join(" → ");
  return legs.map(function(l){ return l.origin + " → " + l.destination; }).join(" · ");
}
/* Agli subah pahunchne par "+1" — warna 03:45 dekh kar lagega wohi din he. */
function mezDayShift(from, to){
  var a = String(from||"").slice(0,10).split("-"), b = String(to||"").slice(0,10).split("-");
  if(a.length !== 3 || b.length !== 3) return "";
  var d1 = Date.UTC(+a[0], +a[1] - 1, +a[2]), d2 = Date.UTC(+b[0], +b[1] - 1, +b[2]);
  var n = Math.round((d2 - d1) / 86400000);
  return n > 0 ? " +" + n : "";
}
/* Round trip / multi-city mein ek option ke andar kai legs hoti hain. */
function mezLegLabel(trip, i){
  if(trip === "round") return i === 0 ? "Outbound" : (i === 1 ? "Return" : "Leg " + (i + 1));
  return "Leg " + (i + 1);
}
function mezTripLabel(t){
  return t === "round" ? "Round trip" : (t === "multi" ? "Multi-city" : "One-way");
}
/* Portal "PremiumEconomy" likhta he — app par saaf naam. */
function mezCabinLabel(c){
  var v = String(c || "Economy");
  return v === "PremiumEconomy" ? "Premium Economy" : v;
}
/* App ke dropdown ki value → portal ka cabin naam. */
function mezCabinClass(v){
  var s = String(v == null ? "" : v).toLowerCase().replace(/[\s_-]+/g, "");
  if(s === "business") return "Business";
  if(s === "first") return "First";
  if(s === "premiumeconomy" || s === "premium") return "PremiumEconomy";
  return "Economy";
}
/* ---------- Tax: fare + tax = price jo dikhta he (v3.03, naam v3.05) ---------- */
function mezComm(){
  var n = Number(S.settings.mezCommission);
  return isFinite(n) && n > 0 ? n : 0;
}
/* Collapsible panel ki summary — amount chhupa rehta he, sirf "set" dikhta he
   (screenshot mein tax ki raqam nazar na aaye). */
function mezTaxSummary(){
  var el = document.getElementById("faTaxState");
  if(el) el.textContent = mezComm() ? "✓ set" : "add";
}
function mezPaxParty(pax){
  if(!pax) return 1;
  var n = (Number(pax.adults) || 0) + (Number(pax.children) || 0) + (Number(pax.infants) || 0);
  return n > 0 ? n : 1;
}
function mezCommTotal(pax){ return mezComm() * mezPaxParty(pax); }
function mezSellAmount(amount, pax){ return (Number(amount) || 0) + mezCommTotal(pax); }
/* ---------- WhatsApp quote (v3.51) ----------
   Fare card se client ko bhejne wala message. Price wohi jo card par dikhta he
   (tax / munafa shamil). Supplier / platform ka naam aur asal cost kabhi nahi jati. */
function mezQuoteLegs(f){
  var segs = f.segments || [];
  var legs = (f.legs && f.legs.length > 1) ? f.legs : null;
  if(legs) return legs;
  var first = segs[0] || {}, last = segs[segs.length - 1] || {};
  return [{ from:first.from, to:last.to, from_city:first.from_city, to_city:last.to_city,
    departure:f.departure, arrival:f.arrival, duration_min:f.duration_min,
    stops:f.stops, stops_at:f.stops_at, segments:segs }];
}
function mezQuotePlace(code, city){
  var c = mezCity(city), k = String(code || "").trim();
  return c ? (k ? c + " (" + k + ")" : c) : k;
}
function mezQuoteText(f){
  var st = (S && S.settings) || {};
  var pax = f.pax || (MEZ.info && MEZ.info.pax) || null;
  var legs = mezQuoteLegs(f);
  var many = legs.length > 1;
  var L = [String(st.invCompany || "AB Travels").trim() + " — fare quote ("
    + mezTripLabel(f.trip_type) + (f.mixed ? " — 2 tickets" : "") + ")", ""];
  legs.forEach(function(g, i){
    var gs = g.segments || [];
    var flights = gs.map(function(s){ return s.flight; }).filter(Boolean).join(" / ");
    var via = String(g.stops_at || "").split(",").map(function(v){ return v.trim(); }).filter(Boolean).join(", ");
    var dur = faDurMins(g.duration_min);
    L.push((many ? mezLegLabel(f.trip_type, i) + ": " : "") + mezQuotePlace(g.from, g.from_city) + " → " + mezQuotePlace(g.to, g.to_city));
    if(i === 0 || flights) L.push("Airline: " + (f.airline || f.airline_code || "") + (flights ? " (" + flights + ")" : ""));
    if(g.departure) L.push("Departure: " + mezDate(g.departure) + ", " + mezTime(g.departure));
    if(g.arrival) L.push("Arrival: " + mezDate(g.arrival) + ", " + mezTime(g.arrival));
    L.push(mezStopsText(g) + (via ? " (via " + via + ")" : "") + (dur ? " · " + dur : ""));
    L.push("");
  });
  /* Do alag tickets (alag flights/airlines): baggage har ticket ka apna he —
     "25KG-20KG" jaisi ek string se dono legs ka hisaab ghalat lagta he. */
  if(f.mixed){
    L.push("2 separate tickets — outbound aur return alag flights/airlines ke.");
    L.push("Baggage: outbound " + (mezBaggageLabel(f.baggage, null).replace(/^Baggage /, "") || "—")
      + " · return " + (mezBaggageLabel(f.baggage_ret, null).replace(/^Baggage /, "") || "—"));
  } else {
    var bagSum = mezBagSummary(f.baggage, f.legs);
    var bag = bagSum ? bagSum.text : (mezBaggageLabel(f.baggage, f.legs) || "");
    if(bag) L.push(bagSum ? "Baggage: " + bag : bag);
  }
  L.push(f.refundable ? "Refundable" : "Non-refundable");
  L.push("");
  var party = mezPaxParty(pax);
  L.push((party > 1 ? "Total price: " : "Price: ") + faMoney(mezSellAmount(f.amount, pax), f.currency).trim()
    + " (" + (mezPaxText(pax) || "1 adult") + ")");
  L.push("", "Ye rate abhi ka he — booking confirm hone tak badal sakta he.");
  var phones = [st.invPhone1, st.invPhone2].map(function(p){ return String(p || "").trim(); }).filter(Boolean).join(" / ");
  if(phones) L.push(phones);
  return L.join("\n");
}
/* ---------- Fare quote → Ticket Files (v4.11) ----------
   Fare card ka quote pehle WhatsApp par khola jata tha. Ab "Add to file" usay
   Ticket Files mein note ke tor par save karta he; PC par save karein aur
   mobile app khol kar Ticket Files se WhatsApp bhej dein. Text wahi rehta he —
   price card jaisa, tax/supplier ka naam kabhi nahi. */
function mezQuoteTitle(f){
  var legs = mezQuoteLegs(f);
  if(!legs.length) return "Fare quote";
  var first = legs[0], last = legs[legs.length - 1];
  return "Fare quote — " + mezQuotePlace(first.from, first.from_city) + " → " + mezQuotePlace(last.to, last.to_city)
    + (legs.length > 1 ? " (" + legs.length + " legs)" : "");
}
function mezQuoteAddToFile(f){
  if(!f) return false;
  if(typeof githubSyncConfigured === "function" && !githubSyncConfigured()){
    try{ appToast("GitHub sync off hai — Settings → GitHub Sync mein token save karein, phir quote mobile par jayega.", true); }catch(e){}
    return false;
  }
  if(typeof fileAddLinkNote !== "function"){
    try{ appToast("Ticket Files abhi tayyar nahi — thori der baad try karein.", true); }catch(e){}
    return false;
  }
  try{
    var e = fileAddLinkNote("note", mezQuoteTitle(f), "", mezQuoteText(f), "", "");
    try{ saveNow(function(){}); }catch(e1){ save(); }
    try{ if(typeof tgSend === "function") tgSend("Fare quote saved to Ticket Files", mezQuoteTitle(f)); }catch(e0){}
    try{ appToast("✓ Fare quote Ticket Files mein save ho gaya — mobile se WhatsApp bhej dein."); }catch(e2){}
    return !!e;
  }catch(err){
    try{ appToast("Fare quote save nahi hua — " + ((err && err.message) || err), true); }catch(e3){}
    return false;
  }
}
var mezMarkupTimers = {};
/* "M" chip (internal): Meezab ka apna markup — sirf screen par, 10 second baad khud chhup jata he. */
function mezMarkupText(f){
  if(f && f.meezab_markup != null && isFinite(Number(f.meezab_markup))){
    var cur = f.currency || "PKR";
    var mk = Number(f.meezab_markup) || 0;
    var adt = Number(f.meezab_markup_adt) || 0;
    var pax = f.pax || (MEZ.info && MEZ.info.pax) || {};
    var adults = Number(pax.adults) || 1;
    var people = adults + (Number(pax.children) || 0) + (Number(pax.infants) || 0);
    var s = "Meezab markup: " + String(faMoney(mk, cur)).trim();
    if(people > 1 && adt > 0) s += " (" + String(faMoney(adt, cur)).trim() + " per adult)";
    else if(adt > 0 && Math.abs(adt - mk) > 0.5) s += " (" + String(faMoney(adt, cur)).trim() + "/adult)";
    if(Number(f.meezab_base_total) > 0) s += " · bina markup " + String(faMoney(Number(f.meezab_base_total), cur)).trim();
    s += f.meezab_domestic ? " · domestic" : " · international";
    return s;
  }
  return "Meezab markup is search mein nahi — dobara search karein.";
}
function mezCardHtml(f, idx){
  var segs = f.segments || [];
  var multi = segs.length > 1;
  var legs = (f.legs && f.legs.length) ? f.legs : [];
  var tripLegs = legs.length > 1;
  var first = segs[0] || {}, last = segs[segs.length - 1] || {};
  var pax = f.pax || (MEZ.info && MEZ.info.pax) || null;
  var party = pax ? (Number(pax.adults) || 1) + (Number(pax.children) || 0) + (Number(pax.infants) || 0) : 1;
  var commTot = mezCommTotal(pax);
  var hasBreak = party > 1 && (f.per_adult || f.per_child || f.per_infant);
  /* Card ke andar har leg apni row leti he — round trip mein outbound aur
     return alag, multi-city mein Leg 1/2/3. Warna dono mil kar ek jaisi
     "journey" lagti hain aur layover ghalat lagta he. */
  var groups = tripLegs ? legs : [{ from:first.from, to:last.to,
    from_city:first.from_city, to_city:last.to_city,
    departure:f.departure, arrival:f.arrival, duration_min:f.duration_min,
    stops:f.stops, stops_at:f.stops_at, segments:segs }];
  var allSegs = [];
  groups.forEach(function(g){ (g.segments || []).forEach(function(s){ allSegs.push(s); }); });
  /* Alag tickets wale jor mein dono airlines ke code dikhein (ek hi nahi). */
  var codeTxt = (f.mixed && (f.airline_codes || []).length) ? f.airline_codes.join(" + ") : (f.airline_code || "");
  var h = '<div class="mez-card"><div class="mez-top">' + mezLogoHtml(f.airline_code, f.airline)
    + '<div class="mez-main"><div class="mez-airline">' + esc(f.airline || f.airline_code || "Airline")
    + (codeTxt ? '<span class="mez-code">' + esc(codeTxt) + '</span>' : '') + '</div>'
    + '<div class="mez-sub">' + esc(allSegs.map(function(s){ return s.flight; }).filter(Boolean).join(" · "))
    + (f.overnight ? ' · overnight' : '') + '</div></div>'
    + '<div class="mez-price"><b>'
    + esc(faMoney((Number(f.amount) || 0) + commTot, f.currency)) + '</b><small>'
    + (party > 1 ? esc("total · " + mezPaxText(pax)) : "per adult") + '</small></div></div>';
  groups.forEach(function(g, gi){
    var gs = g.segments || [];
    h += '<div class="mez-trip">';
    if(tripLegs){
      h += '<div class="mez-leg-tag">' + esc(mezLegLabel(f.trip_type, gi))
        + (g.from || g.to ? ' · ' + esc(g.from || "") + ' → ' + esc(g.to || "") : '') + '</div>';
    }
    h += '<div class="mez-when">'
      + '<div class="mez-end"><b>' + esc(mezTime(g.departure)) + '</b><span>' + esc(mezDate(g.departure)) + '</span><span>' + esc(g.from || "") + '</span>'
      + '<span style="font-weight:500;">' + esc(mezCity(g.from_city)) + '</span></div>'
      + '<div class="mez-mid"><div class="mez-rail"></div><div>' + esc(faDurMins(g.duration_min) || "—") + ' · ' + esc(mezStopsText(g)) + '</div></div>'
      + '<div class="mez-end" style="text-align:right;"><b>' + esc(mezTime(g.arrival))
      + '<span style="display:inline; font-size:11px; color:var(--gold); font-weight:700;">' + esc(mezDayShift(g.departure, g.arrival)) + '</span></b>'
      + '<span>' + esc(mezDate(g.arrival)) + '</span><span>' + esc(g.to || "") + '</span>'
      + '<span style="font-weight:500;">' + esc(mezCity(g.to_city)) + '</span></div>'
      + '</div>';
    /* Connection wali leg ke segments — single segment row se hi saaf he. */
    if(gs.length > 1){
      h += '<div class="mez-legs">';
      gs.forEach(function(s, i){
        if(i && Number(s.layover_min) > 0) h += '<div class="mez-lay">Layover ' + esc(faDurMins(s.layover_min)) + ' in ' + esc(s.from) + '</div>';
        h += '<div class="mez-leg"><b>' + esc(mezTime(s.departure)) + '</b> ' + esc(mezDate(s.departure)) + ' · ' + esc(s.from)
          + ' → <b>' + esc(mezTime(s.arrival)) + '</b> ' + esc(mezDate(s.arrival)) + ' · ' + esc(s.to)
          + ' <span class="m">· ' + esc(s.flight || "") + (s.minutes ? ' · ' + esc(faDurMins(s.minutes)) : '')
          + (s.aircraft && !s.bus ? ' · ' + esc(mezAircraft(s.aircraft)) : '')
          + (s.cls ? ' · class ' + esc(s.cls) : '') + '</span>'
          + (s.bus ? ' <span class="mez-chip warn">Bus</span>' : '') + '</div>';
      });
      h += '</div>';
    }
    h += '</div>';
  });
  /* Outbound aur return dono AUH se ja rahe hon to "via AUH · AUH" na likhein. */
  var viaSeen = {}, viaList = [];
  groups.forEach(function(g){
    String(g.stops_at || "").split(",").forEach(function(v){
      v = v.trim();
      if(v && !viaSeen[v]){ viaSeen[v] = 1; viaList.push(v); }
    });
  });
  var viaAll = viaList.join(" · ");
  h += '<div class="mez-chips">';
  if(f.trip_type === "round") h += '<span class="mez-chip info">Round trip</span>';
  else if(f.trip_type === "multi") h += '<span class="mez-chip info">Multi-city</span>';
  h += f.refundable ? '<span class="mez-chip ok">Refundable</span>' : '<span class="mez-chip">Non-refundable</span>';
  if(f.platform) h += '<span class="mez-chip plat" title="Kis platform/supplier se fare aaya">' + esc(f.platform)
    + (mezIsViewOnlyPlatform(f.platform) ? ' <span class="mez-vo">view-only</span>' : '') + '</span>';
  /* Alag tickets: dono taraf ka baggage apna apna he — "25KG-20KG" jaisi ek
     string se dono legs ka jod banana ghalat hota he (v3.89). */
  if(f.mixed){
    h += '<span class="mez-chip warn" title="'
      + esc("Do alag tickets — outbound aur return alag flights/airlines ke. Jor "
        + mezStamp(new Date(Number(f.mixed_at) || Date.now()).toISOString()) + " par dhoonda gaya.") + '">'
      + '2 tickets · alag flights</span>';
    var bagOut = mezBaggageLabel(f.baggage, null), bagRet = mezBaggageLabel(f.baggage_ret, null);
    if(bagOut) h += '<span class="mez-chip" title="Outbound ticket ka baggage">Out: ' + esc(bagOut.replace(/^Baggage /, "")) + '</span>';
    if(bagRet) h += '<span class="mez-chip" title="Return ticket ka baggage">Ret: ' + esc(bagRet.replace(/^Baggage /, "")) + '</span>';
  } else {
    var bagSum = mezBagSummary(f.baggage, f.legs);
    var bag = bagSum ? ("Baggage " + bagSum.text) : mezBaggageLabel(f.baggage, f.legs);
    if(bag){
      h += '<span class="mez-chip' + (/^No checked/.test(bag) ? ' warn' : '') + '"'
        + (bagSum && bagSum.dirs ? ' title="' + esc(bagSum.dirs) + '"' : '')
        + '>' + esc(bag) + '</span>';
    }
  }
  if(f.changeable) h += '<span class="mez-chip ok">Changeable</span>';
  if(viaAll) h += '<span class="mez-chip info">via ' + esc(viaAll) + '</span>';
  if(allSegs.some(function(s){ return s.bus; })) h += '<span class="mez-chip warn">Bus connection</span>';
  if(Number(f.seats) > 0 && Number(f.seats) <= 5) h += '<span class="mez-chip warn">' + esc(String(f.seats)) + ' seats left</span>';
  h += '<button type="button" class="mez-chip mez-m" data-mez-m="' + esc(String(idx == null ? "" : idx)) + '" title="Meezab markup dekhein (10 second baad khud chhup jayega)" aria-label="Meezab markup dekhein">M</button>';
  h += '</div>';
  h += '<div class="mez-minfo" data-mez-minfo="' + esc(String(idx == null ? "" : idx)) + '" hidden></div>';
  /* Alag tickets: client ko saaf bata dein ke ye do tickets ka jor he. */
  if(f.mixed){
    h += '<div class="mez-pax-note">Do alag tickets ka jor — outbound aur return alag flights/airlines ke he. '
      + 'Baggage, refund aur seat har ticket ka apna hota he; price dono tickets ka jod he.</div>';
  }
  /* Poore party ka breakdown — dabane par khulta he (v2.86). */
  if(hasBreak){
    var uid = "mezPax" + (idx == null ? "" : idx);
    h += '<button type="button" class="mez-pax-toggle" data-mez-pax="' + esc(uid) + '">'
      + '<span>Per-passenger breakdown</span><span class="mez-pax-arrow">▾</span></button>'
      + '<div class="mez-pax-box" id="' + esc(uid) + '" hidden>' + mezPaxBreakdownHtml(f, pax) + '</div>';
  }
  /* Is fare ko tracker mein daal dein — route/date/flight khud bhar jate hain. */
  h += '<div class="mez-card-act">'
    + '<button type="button" class="btn small" data-mez-file="' + esc(String(idx == null ? "" : idx)) + '" title="Ticket Files mein save karein — mobile se WhatsApp bhejein">Add to file</button>'
    + '<button type="button" class="btn small" data-mez-ss="' + esc(String(idx == null ? "" : idx)) + '">SS share</button>'
    + '<button type="button" class="btn small" data-mez-inv="' + esc(String(idx == null ? "" : idx)) + '">Invoice banayein</button>'
    /* Tracker sirf one-way / round trip janta he — multi-city par ye button pehli
       leg ka one-way price track karta tha, jo wo fare nahi jo dabaya gaya. Do
       alag tickets (mixed) ka jor bhi ek ticket nahi, is liye wahan button nahi. */
    + ((f.trip_type === "multi" || f.mixed) ? '' : '<button type="button" class="btn small" data-mez-track="' + esc(String(idx == null ? "" : idx)) + '">Track this flight price</button>')
    + '</div>';
  return h + '</div>';
}
/* Per adult / per child / per infant fare + count — portal jaisa. */
function mezPaxBreakdownHtml(f, pax){
  pax = pax || {};
  var rows = [];
  function row(label, n, per, bag){
    n = Number(n) || 0;
    if(!n) return;
    var each = (Number(per) || 0) + mezComm();          // commission price mein hi shamil
    var tot = each * n;
    rows.push('<tr><td>' + esc(label) + '<span class="mez-pax-n">× ' + n + '</span></td>'
      + '<td>' + (Number(per) ? esc(faMoney(each, f.currency)) : '<span class="mez-pax-na">—</span>') + '</td>'
      + '<td>' + (tot ? esc(faMoney(tot, f.currency)) : '<span class="mez-pax-na">—</span>') + '</td>'
      /* Alag tickets: baggage ek hi ticket ka na jodein — card par "Out/Ret" chips hain. */
      + (bag === undefined ? '' : '<td>' + esc(mezBaggageLabel(bag, f.mixed ? null : f.legs) || "—") + '</td>') + '</tr>');
  }
  row("Adult", pax.adults, f.per_adult, f.baggage);
  row("Child", pax.children, f.per_child, f.baggage_child);
  row("Infant", pax.infants, f.per_infant, f.baggage_infant);
  if(!rows.length) return "";
  var sum = ((Number(f.per_adult) || 0) + mezComm()) * (Number(pax.adults) || 0)
    + ((Number(f.per_child) || 0) + mezComm()) * (Number(pax.children) || 0)
    + ((Number(f.per_infant) || 0) + mezComm()) * (Number(pax.infants) || 0);
  var partyTotal = mezSellAmount(f.amount, pax);
  return '<table class="mez-pax-table"><thead><tr><th>Passenger</th><th>Per person</th><th>Total</th><th>Baggage</th></tr></thead>'
    + '<tbody>' + rows.join("") + '</tbody>'
    + '<tfoot><tr><td>Party total</td><td></td><td>' + esc(faMoney(partyTotal, f.currency)) + '</td><td></td></tr></tfoot></table>'
    + (sum && Math.abs(sum - partyTotal) > 1
      ? '<div class="mez-pax-note">Note: per-passenger fares ka jod portal ke total se thora mukhtalif he — '
        + 'portal ka total hi bharosa mand he.</div>' : '')
    + '<div class="mez-pax-note">Per-person fares markup ke baad ke agent fares hain (PKR), sirf reference ke liye.</div>';
}
/* Stops + baggage filter — airline strip yahi list se banti he (airline filter ke baghair). */
function mezBase(){
  var list = MEZ.fares.slice();
  if(MEZ.stops !== "all"){
    var want = Number(MEZ.stops);
    list = list.filter(function(f){
      var n = mezFareStops(f);
      return want === 2 ? n >= 2 : n === want;
    });
  }
  if(MEZ.baggage !== "all"){
    list = list.filter(function(f){
      var st = mezBagState(f.baggage);
      if(st === "unknown") return false;             // baggage maloom nahi
      return MEZ.baggage === "checked" ? st === "checked" : st === "none";
    });
  }
  return list;
}
function mezView(){
  var list = mezBase();
  if(MEZ.airline){
    /* Alag tickets (2 airlines) wale jor mein dono legs ke carrier dekhein —
       warna filter lagane par wo jor list se ghayab ho jata he (v3.89). */
    list = list.filter(function(f){
      if(!f.mixed) return String(f.airline_code || "").toUpperCase() === MEZ.airline;
      return mezFareCarriers(f).indexOf(MEZ.airline) >= 0;
    });
  }
  var mode = MEZ.sort;
  list.sort(function(a, b){
    if(mode === "layover") return mezFareLayover(a) - mezFareLayover(b) || a.amount - b.amount;
    if(mode === "duration") return (a.duration_min || 1e9) - (b.duration_min || 1e9) || a.amount - b.amount;
    if(mode === "departure") return String(a.departure).localeCompare(String(b.departure)) || a.amount - b.amount;
    return a.amount - b.amount || (a.duration_min || 0) - (b.duration_min || 0);
  });
  return list;
}
/* Header par chhota sa note: kaun se filters lage hue hain. */
function mezFilterNote(){
  var p = [];
  if(MEZ.airline) p.push(MEZ.airline);
  if(MEZ.stops !== "all") p.push(MEZ.stops === "0" ? "non-stop" : MEZ.stops === "1" ? "1 stop" : "2+ stops");
  if(MEZ.baggage !== "all") p.push(MEZ.baggage === "checked" ? "checked bag" : "cabin only");
  return p.join(" · ");
}
