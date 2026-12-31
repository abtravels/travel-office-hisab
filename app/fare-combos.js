/* ---------- Alag flights ka sasta jor (v3.89) ----------
   Meezab portal ka round trip ek hi ticket ke jor deta he — outbound aur return
   same flight/airline wale. Domestic (Pakistan ke andar) return mein aksar do
   alag tickets sab se saste hote hain, is liye dono taraf ki one-way search
   (sirf pehla page = sab se saste fares, 1 + 1 budget unit) chalti he aur sab se
   sasta outbound + sab se sasta return jod kar list mein daal diya jata he.
   Teesri baar dobara search na ho: jor 15 minute tak cache mein rehta he. */
var MEZ_MIX_CACHE = {};            /* key → { at, fare } */
var MEZ_MIX_TTL = 15 * 60000;
/* Pakistan ke airports (fallback) — airport list load na hui ho to bhi domestic
   pata chale; warna alag tickets wala jor kabhi nazar hi nahi aata. */
var MEZ_PK_CODES = ("KHI LHE ISB PEW MUX SKT PSH GWD KDU UET LYP BHV RYK SDT CJW HDD DSK TUK GIL "
  + "MJD WNS PJG ORW ZZB ATG SGI BHW KCF SWN").split(" ");
function mezDomestic(a, b){
  var pk = function(z){
    var code = String(z || "").toUpperCase();
    if(!/^[A-Z]{3}$/.test(code)) return false;
    var found = airportFind(code);
    if(found) return String(found.country || "").toLowerCase() === "pakistan";
    /* List load nahi hui (ya us mein ye code nahi) — built-in PK list. */
    return !airportList() && MEZ_PK_CODES.indexOf(code) >= 0;
  };
  return pk(a) && pk(b);
}
function mezMixedKey(p){
  p = p || {};
  return [p.origin || "", p.destination || "", p.departure_date || "", p.return_date || "",
    p.adults || 1, p.children || 0, p.infants_on_lap || 0, p.infants_in_seat || 0,
    String(p.cabin_class || "").toLowerCase(), Number(p.max_stops) === 0 ? 0 : "", p.airline || ""].join("|");
}
/* Alag tickets (2 airlines) wale jor ke dono legs ke carrier. */
function mezFareCarriers(f){
  var list = [];
  ((f && f.legs) || []).forEach(function(g){
    (g.segments || []).forEach(function(s){
      var c = String(s.carrier || "").toUpperCase();
      if(c && list.indexOf(c) < 0) list.push(c);
    });
  });
  var own = String((f && f.airline_code) || "").toUpperCase();
  if(own && list.indexOf(own) < 0) list.push(own);
  return list;
}
/* Do one-way fares (outbound + return) → ek round-trip card ka data. */
function mezMixedFare(out, ret){
  var ol = mezQuoteLegs(out)[0] || {}, rl = mezQuoteLegs(ret)[0] || {};
  var both = function(a, b){
    return (Number(a) > 0 && Number(b) > 0) ? (Number(a) + Number(b)) : 0;
  };
  var seats = function(a, b){
    a = Number(a) || 0; b = Number(b) || 0;
    return (a && b) ? Math.min(a, b) : (a || b || 0);
  };
  var codes = mezFareCarriers(out);
  mezFareCarriers(ret).forEach(function(c){ if(codes.indexOf(c) < 0) codes.push(c); });
  return {
    amount: (Number(out.amount) || 0) + (Number(ret.amount) || 0),
    currency: out.currency || ret.currency || "PKR",
    trip_type: "round", mixed: true, mixed_at: Date.now(),
    pax: out.pax || ret.pax || null,
    /* Breakdown sirf tab jab dono tickets ka per-person fare mila ho. */
    per_adult: both(out.per_adult, ret.per_adult),
    per_child: both(out.per_child, ret.per_child),
    per_infant: both(out.per_infant, ret.per_infant),
    /* Do tickets ek hi airline ke ho to naam ek dafa — "PIA + PIA" nahi. */
    airline: (function(){
      var names = [out.airline || out.airline_code || "", ret.airline || ret.airline_code || ""].filter(Boolean);
      return (names.length === 2 && names[0] === names[1]) ? names[0] : names.join(" + ");
    })(),
    airline_code: String(out.airline_code || "").toUpperCase(),
    airline_codes: codes,
    platform: "",
    refundable: !!(out.refundable && ret.refundable),
    changeable: !!(out.changeable && ret.changeable),
    /* Baggage dono tickets ka alag — card/quote dono alag dikhate hain. */
    baggage: out.baggage || "", baggage_ret: ret.baggage || "",
    baggage_child: "", baggage_infant: "",
    departure: ol.departure || out.departure || "",
    arrival: rl.arrival || ret.arrival || "",
    duration_min: (Number(out.duration_min) || 0) + (Number(ret.duration_min) || 0),
    stops: Math.max(Number(out.stops) || 0, Number(ret.stops) || 0),
    stops_at: [out.stops_at, ret.stops_at].filter(Boolean).join(" · "),
    cabin: out.cabin || ret.cabin || "",
    seats: seats(out.seats, ret.seats),
    legs: [ol, rl],
    segments: ol.segments || [],
    /* Note ke liye: dono one-way tickets ka apna fare/flight (v3.94) — is se
       user ko "kaunsa jaane, kaunsa wapsi, kitna" saaf pata chalta he. */
    out_amount: Number(out.amount) || 0,
    out_airline: out.airline || out.airline_code || "",
    out_flight: (((out.segments || [])[0]) || {}).flight || "",
    ret_amount: Number(ret.amount) || 0,
    ret_airline: ret.airline || ret.airline_code || "",
    ret_flight: (((ret.segments || [])[0]) || {}).flight || ""
  };
}
/* Header ka chhota note — alag flights ke jor ka haal (v3.90). Chalte waqt bhi
   dikhta he ("dhoonda ja raha he"), warna user ko lagta he kuch hua hi nahi. */
function mezNote(text){
  MEZ.mixNote = String(text || "");
  if(!MEZ.fares || !MEZ.fares.length) return;
  if(!document.getElementById("mezHead")) return;
  mezRender();
}
/* Tab switch / reload ke baad bhi jor wapas aaye — cache se list mein daal dein. */
function mezMixedRestore(){
  if(!MEZ.info || MEZ.info.trip !== "round" || MEZ.flex || MEZ.info.airline) return;
  if(!MEZ.fares || !MEZ.fares.length) return;
  if(MEZ.fares.some(function(f){ return f.mixed; })) return;
  var p = mezMixPayload();
  if(!p) return;
  var key = mezMixedKey(p);
  var c = MEZ_MIX_CACHE[key];
  if(!c || !c.fare) return;
  /* Cache ki muddat — 15 min se purana jor wapas na aaye. */
  if(Date.now() - Number(c.at || 0) >= MEZ_MIX_TTL) return;
  MEZ.fares.push(Object.assign({}, c.fare, { mixed_key:key, mixed_at:c.at }));
}
/* Jor ke liye payload — MEZ.payload gayab ho jaye to MEZ.info se bana lein
   (button dabane par "kuch na hona" ka yehi ek sabab tha, v3.93). */
function mezMixPayload(){
  var info = MEZ.info;
  if(!info || info.trip !== "round" || !info.ret) return null;
  if(MEZ.payload && MEZ.payload.trip_type === "round") return MEZ.payload;
  var pax = info.pax || {};
  return { origin:info.origin, destination:info.destination, departure_date:info.date,
    return_date:info.ret, trip_type:"round",
    adults:Number(pax.adults) || 1, children:Number(pax.children) || 0,
    infants_on_lap:Number(pax.infants_on_lap) || 0, infants_in_seat:Number(pax.infants_in_seat) || 0,
    /* info.cabin pehle se label he ("Economy") — payload lowercase leta he. */
    cabin_class:String(info.cabin || "economy").toLowerCase() };
}
/* Jor list mein daalein — purana jor hat kar naya lagta he. */
function mezMixedApply(fare, at, payload, run){
  if(run !== MEZ_RUN_SEQ) return;
  if(!fare || !MEZ.info) return;
  fare.mixed_key = mezMixedKey(payload);
  fare.mixed_at = at || Date.now();
  MEZ.fares = (MEZ.fares || []).filter(function(f){ return !f.mixed; });
  var cheapest = MEZ.fares.reduce(function(m, f){
    var a = Number(f.amount) || 0;
    return (m === null || a < m) ? a : m;
  }, null);
  MEZ.fares.push(fare);
  /* Sab se sasta jor he to pehla page dikhayein, warna user jahan he wahin. */
  if(cheapest === null || fare.amount <= cheapest) MEZ.page = 1;
  /* Filter laga ho to card list se chhup bhi sakta he, aur hamesha sab se sasta
     bhi nahi hota — saaf bata dein ke kahan he (v3.93), aur dono one-way ka
     apna fare/flight bhi (v3.94) — warna "kuch nahi hua" lagta tha. */
  var view = mezView();
  var shown = view.some(function(f){ return f.mixed; });
  var first = shown && view[0] && view[0].mixed;
  var money = function(n){ return faMoney(Number(n) || 0, "PKR").trim(); };
  var diff = (cheapest === null) ? null : (Number(fare.amount) - cheapest);
  MEZ.mixNote = "✓ Separate flights — outbound " + money(fare.out_amount)
    + (fare.out_flight ? " (" + (fare.out_airline || "") + " " + fare.out_flight + ")" : "")
    + " · return " + money(fare.ret_amount)
    + (fare.ret_flight ? " (" + (fare.ret_airline || "") + " " + fare.ret_flight + ")" : "")
    + " · total " + money(fare.amount)
    + (diff === null ? ""
        : (diff < 0 ? " — " + money(Math.abs(diff)) + " cheaper than the cheapest round trip."
          : (diff > 0 ? " — " + money(diff) + " more expensive than the cheapest round trip."
                      : " — same as the cheapest round trip.")))
    + (first ? " Cheapest option, shown as the first card at the top (2 tickets · separate flights)."
             : (shown ? " Shown in the card list (cheaper combinations exist, so it appears below)."
                      : " Hidden by the card filter (airline / stops / baggage) — clear the filter to see it."));
  /* Fares store ho gaye — tab switch par bhi restore se wapas aayenge. */
  if(document.getElementById("faMeezabResults")) mezShowResults();
  mezScrollToResults();
}
/* Do one-way search (EK SAATH) — jor ka raw data. Round trip ke sath hi shuru
   ho jati he, is liye jor results ke sath hi tayyar rehta he (v3.95). */
async function mezMixedFetch(p, run){
  p = p || mezMixPayload();
  if(!p || p.trip_type !== "round" || !p.return_date) return { err:"no round trip (return date)" };
  if(p.airline) return { err:"airline filter (" + p.airline + ")" };
  if(MEZ.budget && Number(MEZ.budget.left) < 2) return { err:"budget" };
  var base = { adults:p.adults || 1, children:p.children || 0,
    infants_on_lap:p.infants_on_lap || 0, infants_in_seat:p.infants_in_seat || 0,
    cabin_class:p.cabin_class || "economy", trip_type:"oneway" };
  if(Number(p.max_stops) === 0) base.max_stops = 0;
  var pOut = Object.assign({}, base, { origin:p.origin,
    destination:p.destination, departure_date:p.departure_date });
  var pRet = Object.assign({}, base, { origin:p.destination,
    destination:p.origin, departure_date:p.return_date });
  /* Sirf pehla page (= sab se saste fares) — jor ke liye poora portal nahi,
     is liye worker par bhi bojh nahi. */
  var both = await Promise.all([
    mezFetchSearch(pOut, { pages:1 }).catch(function(e){ return { __err:e }; }),
    mezFetchSearch(pRet, { pages:1 }).catch(function(e){ return { __err:e }; })
  ]);
  var a = both[0] || {}, b = both[1] || {};
  var err = (a.__err && (a.__err.message || String(a.__err)))
    || (b.__err && (b.__err.message || String(b.__err))) || "";
  if(err) return { err:String(err).slice(0, 70) };
  if(run !== MEZ_RUN_SEQ) return { err:"purani search" };
  var out = (a.fares || [])[0] || null;
  var ret = (b.fares || [])[0] || null;
  if(!out || !ret) return { err:"no fare returned for " + (out ? "return" : (ret ? "outbound" : "both")) };
  return { out:out, ret:ret };
}
/* Jor ke nateeje ko list mein daalein, warna saaf wajah bata dein. */
function mezMixedFinish(res, payload, run){
  if(run !== MEZ_RUN_SEQ || !MEZ.info) return;
  if(MEZ.payload && mezMixedKey(payload) !== mezMixedKey(MEZ.payload)) return;
  if(!res || res.err){
    var why = String((res && res.err) || "no response");
    if(why === "purani search") return;
    if(why === "budget") why = "Meezab's searches for today are used up (2 needed)";
    else if(/^airline filter/.test(why)) why = why + " is active";
    mezNote("Separate-flight combination not found — " + why + ".");
    return;
  }
  var fare = mezMixedFare(res.out, res.ret);
  var key = mezMixedKey(payload);
  MEZ_MIX_CACHE[key] = { at:Date.now(), fare:fare };
  mezMixedApply(fare, MEZ_MIX_CACHE[key].at, payload, run);
}
async function mezMixedRun(payload, run){
  /* Flexible dates par jor nahi banta (har tareekh apni alag search he) — manual
     ↻ aur button se bhi na chale (v3.96). */
  if(MEZ.flex){ MEZ.mixNote = ""; return; }
  payload = payload || mezMixPayload();
  if(payload && (payload.airline || payload.trip_type !== "round")) return;
  if(!payload || payload.trip_type !== "round" || !payload.return_date){
    mezNote("Could not build separate-flight combination — search round trip again with a return date.");
    return;
  }
  if(!MEZ.info){
    mezNote("Could not build separate-flight combination — results are not available, search again.");
    return;
  }
  if(!mezDomestic(payload.origin, payload.destination)){ MEZ.mixNote = ""; return; }
  var key = mezMixedKey(payload);
  var cached = MEZ_MIX_CACHE[key];
  if(cached && (Date.now() - cached.at) < MEZ_MIX_TTL){
    mezMixedApply(cached.fare, cached.at, payload, run);
    return;
  }
  MEZ.mixBusy = true;
  mezNote("Separate flights: looking up one-way prices for outbound and return (2 tickets) — takes 20–40 seconds…");
  var res = null;
  try{ res = await mezMixedFetch(payload, run); }
  finally{ if(run === MEZ_RUN_SEQ && payload === MEZ.payload) MEZ.mixBusy = false; }
  mezMixedFinish(res, payload, run);
}
