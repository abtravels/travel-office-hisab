async function meezabLookup(){
  var btn = document.getElementById("faMeezab"), host = document.getElementById("faMeezabResults");
  if(!host || MEZ.busy || (btn && btn.disabled)) return;
  /* Har naye search par purana refresh-error chip saaf karein (v3.01) —
     warna header mein "refresh fail: …" chipka rehta he. */
  MEZ.autoErr = "";
  var val = function(id){ return (document.getElementById(id)||{}).value || ""; };
  var pax = faPaxCounts();
  /* Portal (aur airlines) mein har infant ke liye ek adult chahiye — warna
     search ya to fail hoti he ya bewajah lambi. */
  if((pax.lap + pax.seat) > pax.adults){
    mezMsg("Each infant needs one adult — infants (lap + seat combined) cannot exceed adults.");
    return;
  }
  /* Meezab portal jaisa poora party — 10 adult / 10 child / 10 infant tak. */
  if(pax.adults > MEZ_MAX_ADULTS || pax.children > MEZ_MAX_CHILDREN || (pax.lap + pax.seat) > MEZ_MAX_INFANTS){
    mezMsg("Meezab supports up to 10 adults, 10 children and 10 infants (lap + seat combined)."); return;
  }
  /* One-way, round trip aur multi-city (2–5 legs) — teeno portal se.
     Cabin bhi portal jaisa (Economy / Premium / Business / First). */
  var trip = (val("faTrip") || "one").toLowerCase();
  if(trip !== "one" && trip !== "round" && trip !== "multi") trip = "one";
  var cls = String(val("faClass") || "").toLowerCase();
  var origin = val("faFrom").trim().toUpperCase(), toRaw = val("faTo").trim(), date = val("faDate");
  if(!/^[A-Z]{3}$/.test(origin) || !date){
    mezMsg("Enter the From IATA code (e.g. KHI) and departure date."); return;
  }
  var ret = val("faRet");
  if(trip === "round" && !ret){
    mezMsg("Choose a Return date for round trip."); return;
  }
  if(trip === "round" && ret < date){
    mezMsg("Return date cannot be before departure."); return;
  }
  var leg2From = "", leg2To = "", leg2Date = "";
  var extra = trip === "multi" ? FareDesk.legs() : [];
  if(trip === "multi"){
    leg2From = val("faFrom2").trim().toUpperCase();
    leg2To = val("faTo2").trim().toUpperCase();
    leg2Date = val("faDate2");
    if(!/^[A-Z]{3}$/.test(leg2From) || !/^[A-Z]{3}$/.test(leg2To) || !leg2Date){
      mezMsg("Enter From, To and a date for Leg 2 in multi-city."); return;
    }
    if(leg2From === leg2To){
      mezMsg("Leg 2 From and To must be different."); return;
    }
    if(leg2Date < date){
      mezMsg("Leg 2 date cannot be before leg 1."); return;
    }
    var problem = FareDesk.validate(extra, leg2Date);
    if(problem){ mezMsg(problem); return; }
  }
  var toUp = toRaw.toUpperCase();
  /* Country search ab teeno trip types mein — one-way, round trip aur multi-city.
     "UAE"/"USA" jaise 3-letter alias bhi country hi hain (airport code nahi). */
  /* Country/city search ke liye airport list zaroori he — pehle load karwa lein. */
  if(!toRaw){ mezMsg("Enter a destination airport, city or country."); return; }
  if(date < today()){ mezMsg("Choose a departure date today or later."); return; }
  var nonStop = !!(document.getElementById("faNonStop")||{}).checked;
  var airline = val("faAirline");
  var flexRequested = !!(document.getElementById("faFlex")||{}).checked;
  mezFormSave();
  var seq0 = MEZ_RUN_SEQ;
  MEZ.busy = true;
  mezSetBtnBusy(true);
  mezSetStage("Loading airport list…");
  host.innerHTML = mezPanelHtml();
  mezBindPanel();
  try{ await mezAirportsReady(); }
  catch(e){ if(seq0 !== MEZ_RUN_SEQ) return; MEZ.busy = false; mezAbortStage(); mezMsg("Could not load airport list. Try again."); return; }
  finally{ if(seq0 === MEZ_RUN_SEQ){ MEZ.busy = false; mezSetBtnBusy(false); } }
  if(seq0 !== MEZ_RUN_SEQ) return;
  var plan = null;
  /* "USA" / "KSA" / "UAE" airport codes bhi hain (Concord, Kassala) — lekin log in se
     mulk chahte hain. Alias pehle, phir asli IATA airport, warna country/city naam. */
  var aliasCc = /^[A-Z]{2,3}$/.test(toUp) ? AB_COUNTRY_ALIAS[toUp.toLowerCase()] : "";
  if(aliasCc){
    plan = mezLocateAirports(toRaw);
  } else if(/^[A-Z]{3}$/.test(toUp)){
    var known = airportFind(toUp);
    if(known) plan = { kind:"iata", label:toUp, total:1, list:[known] };
    else if(!airportList()) plan = { kind:"iata", label:toUp, total:1, list:[{ iata:toUp }] }; // list load nahi hui
  }
  if(!plan) plan = mezLocateAirports(toRaw);
  if(!plan || !plan.list.length){
    mezAbortStage();
    mezMsg("Enter an IATA code (DXB) or country/city name (UAE, Dubai) in To."); return;
  }
  var mainTo = plan.list[0].iata;
  var payload = { origin:origin, destination:mainTo, departure_date:date,
    adults:pax.adults, children:pax.children, infants_on_lap:pax.lap, infants_in_seat:pax.seat,
    cabin_class: cls || "economy" };
  if(trip === "round"){ payload.trip_type = "round"; payload.return_date = ret; }
  else if(trip === "multi"){
    payload.trip_type = "multi";
    payload.legs = [ { origin:origin, destination:mainTo, date:date },
      { origin:leg2From, destination:leg2To, date:leg2Date } ];
    payload.legs = payload.legs.concat(extra);
  } else payload.trip_type = "oneway";
  if(nonStop) payload.max_stops = 0;
  if(airline) payload.airline = airline;
  /* Round trip / multi-city ka har airport bhaari search he (10 pages, 40–70s) —
     is liye wahan 5 airports, one-way par poori list (8). */
  var pickCap = (trip === "one") ? MEZ_COUNTRY_MAX : Math.min(MEZ_COUNTRY_MAX, 5);
  var connect = trip === "multi" && (plan.kind === "country" || plan.kind === "city" || plan.list.length > 1);
  var picks = plan.list.filter(function(a){ return a.iata && a.iata !== origin && (!connect || a.iata !== leg2To); })
    .slice(0, pickCap).map(function(a){
      return { iata:a.iata, city:a.city || "", name:a.name || "" };
    });
  if(!picks.length){ mezAbortStage(); mezMsg("From and To must be different. Choose another airport."); return; }
  payload.destination = picks[0].iata;
  if(connect) payload.legs = mezLegsForCountry(payload.legs, payload.destination);
  mezLastSave(payload);
  /* Flexible dates: ek airport ki search par (one-way / round trip / multi-city).
     Multi-city mein poori trip ki saari legs ki dates ek sath shift hoti hein.
     Country/city (ek se zyada airport) par flex nahi chalta. */
  var flexMultiOk = trip !== "multi" || (Array.isArray(payload.legs) && payload.legs.length >= 2);
  var flexOn = flexRequested && picks.length === 1 && flexMultiOk;
  if(!flexOn || !MEZ.flex || MEZ.flex.key !== mezFlexKey(Object.assign({}, payload, { destination:picks[0].iata }))
      || !mezFlexHasDate(MEZ.flex, date)){
    MEZ.flex = null;
    mezRenderFlex();
  }
  var run = ++MEZ_RUN_SEQ;
  /* Nayi search se pehle purani flexible lanes band karein — warna purani
     multi-city / round searches worker par jama ho kar nayi search ko bhi
     "Failed to fetch" kar deti thin (v4.35). */
  if(MEZ.flex && MEZ.flex.busy){ MEZ.flex.stop = true; MEZ.flex.busy = false; }
  mezAbortAll();
  mezAbortNew();
  MEZ.busy = true;
  MEZ.runStart = Date.now();
  MEZ.error = "";
  MEZ.mixNote = "";
  MEZ.mixBusy = false;
  MEZ.stageAt = Date.now();
  mezWaitStart();
  mezMsg("");
  /* Search ke inputs yaad rakhein — tab switch / reload ke baad resume ke liye. */
  mezPendSave({ from:origin, to:toRaw, date:date,
    trip:trip, ret:ret || "", cls:payload.cabin_class,
    leg2:(trip === "multi") ? { from:leg2From, to:leg2To, date:leg2Date } : null,
    nonstop:nonStop, airline:airline, flex:flexOn, extra:extra,
    adults:pax.adults, children:pax.children, lap:pax.lap, seat:pax.seat, at:Date.now() });
  mezSetBtnBusy(true);
  try{
    if(picks.length === 1){
      payload.destination = picks[0].iata;
      /* Normal multi-city search — user ka leg-2 origin (open-jaw) waisa hi rahe.
         Sirf country/city search leg-2 ko leg-1 se connect karti he (v3.76). */
      if(Array.isArray(payload.legs) && payload.legs.length)
        payload.legs[0] = Object.assign({}, payload.legs[0], { destination:picks[0].iata });
      /* Nayi search purani list ki jagah leti he — warna fail hone par purane
         results wapas aa jate thay aur error kabhi nazar nahi aata tha. */
      MEZ.fares = []; MEZ.info = null; MEZ.payload = null;
      MEZ.country = null;
      var ch = document.getElementById("faMeezabCountry"); if(ch) ch.innerHTML = "";
      mezSetStage("Logging in, then loading all flights. Round trip takes a little longer — you can switch to another tab.");
      host = document.getElementById("faMeezabResults");
      if(host){ host.innerHTML = mezPanelHtml(); mezBindPanel(); }
      /* Domestic round trip: alag flights (2 tickets) ka jor bhi ISI WAQT —
         do one-way search round trip ke sath sath (parallel) chalti hain, is liye
         jor results ke sath hi tayyar hota he (v3.95). */
      var mixJob = trip === "round" && !payload.airline && (!flexOn && mezDomestic(payload.origin, payload.destination))
        ? mezMixedFetch(payload, run) : null;
      if(mixJob){
        /* Jor chal raha he — button disabled rahe taake dabane par wohi 2 search
           dobara na chalein (budget zaya). */
        MEZ.mixBusy = true;
        mixJob = mixJob.then(function(res){
          if(run === MEZ_RUN_SEQ) MEZ.mixBusy = false;
          return res;
        }, function(e){
          if(run === MEZ_RUN_SEQ) MEZ.mixBusy = false;
          return { err:e.message || "Combo unavailable" };
        });
      }
      var j = await mezFetchSearch(payload);
      if(run !== MEZ_RUN_SEQ) return;
      MEZ.payload = payload;
      mezApply(j, payload);
      if(flexOn) mezFlexStart(payload, j);
      mezClearStage();
      mezPendClear();
      mezShowResults();
      var live = document.getElementById("faMeezabResults");
      if(live && live.animate && window.matchMedia("(prefers-reduced-motion:no-preference)").matches){
        live.animate([{opacity:.45,transform:"translateY(6px)"},{opacity:1,transform:"none"}],{duration:180,easing:"ease-out"});
      }
      mezScrollToResults();
      /* Domestic round trip: portal sirf same flight ke jor deta he — alag
         flights (2 tickets) ka sab se sasta jor bhi list mein daalein. Jor
         aksar results ke sath hi tayyar hota he; agar abhi chal raha ho to
         note dikha kar intezar karein. Flexible dates par nahi (wahan har
         tareekh ki apni search hoti he). */
      if(mixJob){
        var quick = await Promise.race([mixJob, new Promise(function(res){ setTimeout(res, 150, null); })]);
        if(quick === null){
          mezNote("Separate flights: looking up one-way prices for outbound and return (2 tickets)…");
          quick = await mixJob;
        }
        if(run === MEZ_RUN_SEQ) mezMixedFinish(quick, payload, run);
      }
      if(run !== MEZ_RUN_SEQ) return;
      mezAutoStart();
    } else {
      await mezCountryRun(plan, payload, picks);
    }
  }catch(e){
    if(run === MEZ_RUN_SEQ){
      MEZ.stage = "";
      MEZ.error = (e && e.message) || "Search failed";
      if(e && e.code === "budget") MEZ.budget = { cap:e.cap || 0, used:e.cap || 0, left:0, reset_at:e.resetAt || "" };
    }
  }
  finally{
    /* Purani run (✕ ya watchdog ke baad) nayi search ka button/haal na chhede. */
    if(run === MEZ_RUN_SEQ){
      MEZ.busy = false;
      MEZ.runStart = 0;
      mezWaitStop();
      mezSetBtnBusy(false);
      /* Error aaya ho to panel yahan (busy false hone ke baad) hamesha naya bane.
         Catch mein banaya gaya panel load ho raha hota he (busy abhi true tha), is
         liye wahan se loading card hi banta tha aur error kabhi nazar nahi aata. */
      if(MEZ.error && !MEZ.fares.length){
        var h3 = document.getElementById("faMeezabResults");
        if(h3){ h3.innerHTML = mezPanelHtml(); mezBindPanel(); }
      }
      /* Zero fares: "koi fare nahi mila" card ab bane — pehle busy ki wajah se
         loading card hi reh jata tha. */
      else if(!MEZ.fares.length && !MEZ.country) mezShowResults();
    }
  }
}
/* Manual ya auto refresh — dono live hain (v2.90: cache opt-in, app kabhi
   cache nahi maangta). Meezab ka daily cap worker mein he; auto-refresh din
   mein 40 tak mehdood he (localStorage counter). */
var MEZ_AUTO_CAP = 240;
function mezAutoBudgetLeft(){
  try{
    var d = new Date().toISOString().slice(0, 10);
    var o = JSON.parse(localStorage.getItem("ab_mez_auto_used") || "null");
    if(!o || o.d !== d) return MEZ_AUTO_CAP;
    return Math.max(0, MEZ_AUTO_CAP - (Number(o.n) || 0));
  }catch(e){ return MEZ_AUTO_CAP; }
}
function mezAutoBudgetUse(){
  try{
    var d = new Date().toISOString().slice(0, 10);
    var o = JSON.parse(localStorage.getItem("ab_mez_auto_used") || "null");
    if(!o || o.d !== d) o = { d:d, n:0 };
    o.n = (Number(o.n) || 0) + 1;
    localStorage.setItem("ab_mez_auto_used", JSON.stringify(o));
  }catch(e){}
}
async function mezRefresh(auto){
  if(MEZ.busy || !MEZ.payload) return;
  if(auto && MEZ.auto <= 0) return;
  if(MEZ.budget && Date.parse(MEZ.budget.reset_at) <= Date.now()) MEZ.budget = null;
  /* Budget khatam ho to auto-refresh na chale — warna har dafa 429 aayega. */
  if(auto && MEZ.budget && Number(MEZ.budget.left) === 0){
    MEZ.autoErr = "today's Meezab searches are used up — auto-refresh will resume after reset tomorrow";
    mezRender();
    return;
  }
  if(auto && mezAutoBudgetLeft() <= 0){
    MEZ.autoErr = "today's auto-refreshes are used up — refresh manually with ↻";
    mezRender();
    return;
  }
  MEZ.busy = true;
  mezAbortNew();
  mezSetBtnBusy(true);
  if(auto) mezAutoBudgetUse();
  var payload = MEZ.payload, refreshRun = MEZ_RUN_SEQ;
  MEZ.lastRunAt = MEZ.runStart = Date.now();
  try{
    var j = await mezFetchSearch(payload, { fresh: true });
    if(refreshRun !== MEZ_RUN_SEQ || MEZ.payload !== payload) return;
    mezApply(j, payload, true);
    MEZ.info.auto = !!auto;
    MEZ.autoErr = "";
    MEZ.lastRunAt = Date.now();
    mezFlexNote(payload, j);
    /* Country list ki row bhi naye fares le — warna row par purana price rehta
       aur dobara click par purani list wapas aa jati. */
    if(MEZ.country){
      (MEZ.country.rows || []).forEach(function(r){
        if(r.destination === payload.destination && r.state === "ok") mezRowFill(r, j);
      });
      mezRenderCountry();
    }
    mezShowResults();
    /* Manual ↻ par "alag flights" (2 tickets) ka jor bhi naya ho jaye —
       auto-refresh par purana jor hi rehta he (budget bachta he), warna har
       5 minute mein 2 extra searches chalti rehti thin. Jor 15 min cache se
       aata he to budget kharch nahi hota. */
    if(!auto) await mezMixedRun(payload, MEZ_RUN_SEQ);
  }catch(e){
    if(refreshRun !== MEZ_RUN_SEQ || MEZ.payload !== payload) return;
    MEZ.autoErr = (e && e.message) || "refresh failed";
    /* Fares memory mein hain to list screen par barqarar rahe — sirf header
       mein laal "refresh fail" chip aata he. Pehle poori list mit jati thi
       aur user ko lagta tha search hi khatam ho gayi (v3.01). */
    if(MEZ.fares.length){
      mezRender();
    } else if(!auto){
      var errHost = document.getElementById("faMeezabResults");
      if(errHost) errHost.innerHTML = '<div class="card"><div class="hint" style="color:var(--red); font-weight:600;">Meezab refresh: '
        + esc(MEZ.autoErr) + '</div></div>';
    } else mezRender();
  }
  finally{
    if(refreshRun !== MEZ_RUN_SEQ) return;
    MEZ.busy = false;
    MEZ.runStart = 0;
    mezSetBtnBusy(false);
    /* Refresh par zero fares: loading card ki jagah "koi fare nahi mila". */
    if(!MEZ.fares.length && !MEZ.autoErr) mezShowResults();
  }
}
function ignavSearch(){
  var key = ignavKey();
  var proxy = ignavProxy();
  var f = ((document.getElementById("faFrom")||{}).value || "").trim().toUpperCase();
  var t = ((document.getElementById("faTo")||{}).value || "").trim().toUpperCase();
  var date = (document.getElementById("faDate")||{}).value || "";
  var trip = (document.getElementById("faTrip")||{}).value || "one";
  var ret = (document.getElementById("faRet")||{}).value || "";
  var f2 = ((document.getElementById("faFrom2")||{}).value || "").trim().toUpperCase();
  var t2 = ((document.getElementById("faTo2")||{}).value || "").trim().toUpperCase();
  var date2 = (document.getElementById("faDate2")||{}).value || "";
  var extra = trip === "multi" ? FareDesk.legs() : [];
  var problem = FareDesk.validate(extra,date2);
  if(problem){ faSetStatus(problem,true); return; }
  if(!key && !proxy){ faSetStatus("⚠ Setup missing — save a proxy URL (or key) in Settings → “Flight prices — Ignav”.", true); return; }
  if(!/^[A-Z]{3}$/.test(f) || !/^[A-Z]{3}$/.test(t)){ faSetStatus("From/To are 3-letter IATA codes (KHI, LHE, DXB…).", true); return; }
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){ faSetStatus("Select a departure date.", true); return; }
  if(trip === "round" && !/^\d{4}-\d{2}-\d{2}$/.test(ret)){ faSetStatus("Select a return date for round trip.", true); return; }
  if(trip === "multi"){
    if(!/^[A-Z]{3}$/.test(f2) || !/^[A-Z]{3}$/.test(t2)){ faSetStatus("Enter leg 2 From/To IATA codes for multi-city.", true); return; }
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date2)){ faSetStatus("Select leg 2 date for multi-city.", true); return; }
  }
  if(f === t || (trip === "multi" && f2 === t2)){ faSetStatus("From and To must be different.", true); return; }
  if(date < today() || (trip === "round" && ret < date) || (trip === "multi" && date2 < date)){
    faSetStatus("Departure must be today or later, and the second flight cannot be before departure.", true); return;
  }
  var pax = faPaxCounts();
  if(pax.lap > pax.adults){ faSetStatus("Infants on lap cannot exceed adults — each lap infant needs one adult.", true); return; }
  if(pax.seated > 9){ faSetStatus("Total seated passengers cannot exceed 9 (adults + children + infants in seat = " + pax.seated + ").", true); return; }
  var partyText = faPartyText(pax);
  if(faBusy) return;
  faBusy = true;
  IGN_STATE.form = faCaptureForm();
  IGN_STATE.last = null; IGN_STATE.req = null; IGN_STATE.status = ""; IGN_STATE.bad = false;
  IGN_STATE.sasta = null; IGN_STATE.seq++;
  var sastaSeq = IGN_STATE.seq;
  var resultHost = document.getElementById("faResults");
  if(resultHost) resultHost.innerHTML = abSkeleton(3);
  faRenderSasta();
  var btn = document.getElementById("faSearch"); if(btn){ btn.textContent = "Loading…"; btn.disabled = true; }
  /* PKR hamesha — market box hata diya; results ki koi limit nahi (jo aayen sab dikhein) */
  var maxResults = 50;
  var adults = pax.adults;
  var cls = (document.getElementById("faClass")||{}).value || "";
  var nonStop = !!((document.getElementById("faNonStop")||{}).checked);
  var market = "PK";
  var payload, endpoint;
  if(trip === "multi"){
    var leg1 = { origin:f, destination:t, departure_date:date };
    var leg2 = { origin:f2, destination:t2, departure_date:date2 };
    if(nonStop){ leg1.max_stops = 0; leg2.max_stops = 0; }
    payload = { legs:[leg1, leg2], market:market };
    extra.forEach(function(l){
      var leg = { origin:l.origin, destination:l.destination, departure_date:l.date };
      if(nonStop) leg.max_stops = 0;
      payload.legs.push(leg);
    });
    endpoint = "/search";
  } else {
    payload = { origin:f, destination:t, departure_date:date, market:market };
    if(trip === "round"){ payload.return_date = ret; endpoint = "/round-trip"; }
    else endpoint = "/fares";
    if(nonStop) payload.max_stops = 0;
  }
  if(adults > 1) payload.adults = adults;
  if(pax.children > 0) payload.children = pax.children;
  if(pax.lap > 0) payload.infants_on_lap = pax.lap;
  if(pax.seat > 0) payload.infants_in_seat = pax.seat;
  if(cls) payload.cabin_class = cls;
  payload.__max = maxResults;
  if(partyText) payload.__party = partyText;
  var searchMsg = trip === "multi"
    ? ("Searching multi-city " + mezLegsRoute(payload.legs) + "…")
    : ("Searching " + f + " → " + t + " on " + date + (trip === "round" ? (" (return " + ret + ")") : "") + "…");
  if(partyText) searchMsg += " · " + partyText + " (1 request)";
  IGN_STATE.status = searchMsg;
  faSetStatus(searchMsg);
  if(trip === "one") faLoadSasta(f, t, sastaSeq);
  ignavApi(endpoint, payload).then(function(j){
    var n = ((j && j.itineraries) || []).length;
    var msg = n ? ("✓ " + Math.min(n, maxResults) + " fare(s) found — cheapest first") : "No fares found.";
    IGN_STATE.last = j || {}; IGN_STATE.req = payload; IGN_STATE.status = msg; IGN_STATE.bad = !n;
    if(currentTab === "fares"){
      faRenderOffers(IGN_STATE.last, payload);
      faSetStatus(msg, !n);
    }
  }).catch(function(e){
    var m = String((e && e.message) || e);
    if(m === "NO_KEY") m = "Ignav key missing — save a key or proxy URL in Settings.";
    else if(trip === "multi" && /not found|404/i.test(m)) m = "Multi-city worker support missing — copy the new worker code from Settings and redeploy on Cloudflare.";
    else if(e && e.code === "unsupported_search") m = "No airline results available for this route/date — try a nearby date.";
    else if(e && (e.status === 424 || e.status === 503 || e.code === "unable_to_complete_request")) m = "Airline data temporarily unavailable — retry or try a nearby date.";
    else if(/Failed to fetch/i.test(m)) m = "Could not connect — is the proxy URL correct? Check your internet.";
    IGN_STATE.status = "✗ " + m; IGN_STATE.bad = true;
    var failedHost = document.getElementById("faResults"); if(failedHost) failedHost.innerHTML = "";
    if(currentTab === "fares") faSetStatus(IGN_STATE.status, true);
  }).then(function(){
    faBusy = false;
    btn = document.getElementById("faSearch");
    if(btn){ btn.textContent = "Ignav search"; btn.disabled = false; }
  });
}
