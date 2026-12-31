/* ---------- Search flow: ek airport ya poora country ---------- */
/* User "Stop search" dabaye to har live request ka signal abort karein. */
var MEZ_ABORTS = [];
function mezAbortNew(){
  try{
    if(typeof AbortController !== "undefined"){
      var ac = new AbortController();
      MEZ_ABORTS.push(ac);
      return ac;
    }
  }catch(e){}
  return null;
}
function mezAbortAll(){
  var list = MEZ_ABORTS.slice();
  MEZ_ABORTS = [];
  for(var i = 0; i < list.length; i++){ try{ list[i].abort(); }catch(e){} }
}
function mezFetchSignal(){
  var sigs = [];
  try{ if(typeof AbortSignal !== "undefined" && AbortSignal.timeout) sigs.push(AbortSignal.timeout(300000)); }catch(e){}
  for(var i = 0; i < MEZ_ABORTS.length; i++){
    try{ var s = MEZ_ABORTS[i] && MEZ_ABORTS[i].signal; if(s && !s.aborted) sigs.push(s); }catch(e){}
  }
  if(!sigs.length) return undefined;
  if(sigs.length === 1) return sigs[0];
  try{ if(typeof AbortSignal !== "undefined" && typeof AbortSignal.any === "function") return AbortSignal.any(sigs); }catch(e){}
  return sigs[sigs.length - 1];
}
/* Ek POST — network fail ("Failed to fetch") par ek dafa dobara try (v3.39). */
function mezPostSearch(body){
  var opts = { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body) };
  var sig = mezFetchSignal();
  if(sig) opts.signal = sig;
  return fetch(tgRelayUrl() + "/meezab/search", opts);
}
async function mezFetchSearch(payload, opts){
  var body = Object.assign({}, payload);
  if(opts && opts.fresh) body.fresh = true;
  if(opts && opts.pages) body.pages = opts.pages;
  var r = null;
  try{ r = await mezPostSearch(body); }
  catch(e1){
    /* 5 minute ka timeout network ka masla nahi — dobara chalane se ek aur poori
       search lagti he aur phir bhi "Failed to fetch" likha aata tha. */
    if(e1 && (e1.name === "TimeoutError" || e1.name === "AbortError"))
      throw new Error("Meezab ne 5 minute mein jawab nahi diya — portal slow he. Thori der baad dobara try karein.");
    /* "Failed to fetch" = browser ko jawab hi nahi mila (worker memory/network).
       Ek dafa 1.5 second baad dobara — phir saaf message. */
    await new Promise(function(res){ setTimeout(res, 1500); });
    body = Object.assign({}, body, { pages:1, light:true });
    try{ r = await mezPostSearch(body); }
    catch(e2){
      /* Worker kabhi bojh/memory se connection band kar deta he — 3 second
         baad ek aur halki koshish (v4.35), phir saaf message. */
      await new Promise(function(res){ setTimeout(res, 3000); });
      try{ r = await mezPostSearch(Object.assign({}, body, { pages:1, light:true })); }
      catch(e3){
        throw new Error("Meezab/Worker se connection nahi bana (Failed to fetch) — internet ya worker ka masla he. Dubara try karein.");
      }
    }
  }
  /* Worker ka resource limit (502/503/504 aur jawab HTML) — round trip aur
     flexible dates ki aadhi searches pehle isi wajah se "fail" hoti thin.
     Ek dafa halki search (sirf pehla page = sab se saste fares) se dobara
      koshish karein; light mode dobara nahi. */
  if(r && !r.ok && (r.status === 502 || r.status === 503 || r.status === 504) && !body.light){
    await new Promise(function(res){ setTimeout(res, 1200); });
    try{ r = await mezPostSearch(Object.assign({}, body, { pages:1, light:true })); }catch(e3){ /* neeche saaf message */ }
  }
  var j = null;
  try{ j = await r.json(); }catch(e){ j = null; }
  if(!r.ok){
    var msg = (j && typeof j.error === "string") ? j.error : "";
    if(!msg){
      msg = (r.status === 502 || r.status === 503 || r.status === 504)
        ? "Meezab ka jawab worker ki limit par ruk gaya (Error " + (r.status === 503 ? "1102" : r.status) + ") — kam pages wali search bhi fail hui. Thori der baad dobara try karein."
        : "Meezab request failed (HTTP " + r.status + ")";
    }
    var err = new Error(msg);
    /* Rozana limit (429) — cap aur reset waqt app tak pohanchayein, taake card
       mein saaf likha ja sake ke kab dobara chalega. */
    err.code = (j && j.code) || (r.status === 429 ? "budget" : "");
    err.cap = (j && j.cap) || 0;
    err.resetAt = (j && j.reset_at) || "";
    throw err;
  }
  if(j && j.error && !((j.fares || []).length)) throw new Error(String(j.error));
  if(!j || !Array.isArray(j.fares)) throw new Error("Incomplete fare response. Please retry.");
  if(typeof FareDesk !== "undefined"){
    try{ FareDesk.record(payload,j); }catch(e){ appToast("Price history unavailable",true); }
  }
  if(j && j.budget) MEZ.budget = j.budget;
  return j || {};
}
function mezPaxFromPayload(p){
  p = p || {};
  var lap = Number(p.infants_on_lap) || 0, seat = Number(p.infants_in_seat) || 0;
  return { adults:Number(p.adults) || 1, children:Number(p.children) || 0,
    infants:lap + seat, infants_on_lap:lap, infants_in_seat:seat };
}
/* "2 adults + 1 child + 1 infant" — header aur card par. */
function mezPaxText(p){
  if(!p) return "";
  var n = Number(p.adults) || 1, c = Number(p.children) || 0, i = Number(p.infants) || 0;
  if(n === 1 && !c && !i) return "1 adult";
  var parts = [n + (n === 1 ? " adult" : " adults")];
  if(c) parts.push(c + (c === 1 ? " child" : " children"));
  if(i) parts.push(i + (i === 1 ? " infant" : " infants"));
  return parts.join(" + ");
}
function mezApply(j, payload, keep){
  var page = keep ? MEZ.page : 1, air = keep ? MEZ.airline : "";
  var country = (keep && MEZ.info && MEZ.info.country) || "";
  var trip = (j && j.trip) || {};
  var tripType = trip.type || payload.trip_type || "oneway";
  var cabin = trip.cabin || mezCabinClass(payload.cabin_class);
  /* Refresh naye fares laata he — same route/dates ka "alag flights" (2 tickets)
     jor bachaye rakhein, warna wo har auto-refresh par ghayab ho jata he. */
  var mixKey = mezMixedKey(payload);
  var keepMix = (MEZ.fares || []).filter(function(f){
    return !MEZ.flex && !payload.airline && f.mixed && f.mixed_key === mixKey && Date.now() - f.mixed_at < MEZ_MIX_TTL;
  });
  MEZ.fares = Array.isArray(j.fares) ? j.fares.slice() : [];
  keepMix.forEach(function(f){ MEZ.fares.push(f); });
  MEZ.info = { origin:payload.origin, destination:payload.destination, date:payload.departure_date,
    total:j.total, complete:!!j.complete, observed_at:j.observed_at, cached:!!j.cached,
    stale:!!j.stale, staleReason:j.stale_reason || "", capped:!!j.capped,
    trip:tripType, cabin:cabin, ret:payload.return_date || "", airline:payload.airline || "",
    legs:trip.legs || payload.legs || null,
    pax:j.pax || mezPaxFromPayload(payload), age:keep ? Date.now() : 0 };
  if(country) MEZ.info.country = country;
  MEZ.page = page;
  MEZ.airline = air;
  MEZ.lastRunAt = Date.now();
}
function mezShowResults(){
  var liveHost = document.getElementById("faMeezabResults");
  if(!liveHost) return;
  if(!MEZ.fares.length){
    if(!MEZ.busy && !MEZ.country && !MEZ.error) mezClearStage();
    liveHost.innerHTML = mezPanelHtml();
    if(!liveHost.innerHTML && MEZ.info){
      var zi = MEZ.info || {};
      liveHost.innerHTML = '<div class="card">'
        + '<div class="empty">' + (zi.total ? 'Meezab ne ' + esc(String(zi.total)) + ' option bataye magar koi fare wapas nahi aaya.' : 'Is search mein koi fare nahi mila.') + '</div>'
        + '<div class="hint" style="text-align:center;">' + (zi.complete === false
            ? 'Suppliers abhi load ho rahe thay — ↻ se dobara try karein.'
            : 'Doosri date ya route try karein.') + '</div>'
        + '</div>';
    }
    mezBindPanel();
    return;
  }
  mezRender();
}
function mezWaitCard(title, note){
  return '<div class="card"><b>' + esc(title) + '</b><div class="hint" style="margin-top:4px;">' + note + '</div></div>';
}
/* Compact loading card — chalti hui patli bar + guzra hua waqt (v3.00). */
function mezLoadingCard(note){
  return '<div class="card mez-loading">'
    + '<div class="mez-load-top"><b>Meezab — live fares</b>'
    + '<span id="mezWaitSec" class="mez-load-sec">0s</span>'
    + '<button type="button" class="btn small mez-stop" id="mezStopBtn" aria-label="Stop Meezab search">Stop</button></div>'
    + '<div class="mez-load-bar"><i></i></div>'
    + (typeof abSkeleton === 'function' ? abSkeleton(2) : '')
    + (note ? '<div role="status" class="hint mez-load-note">' + note + '</div>' : '')
    + '</div>';
}
/* Form ke andar chhoti message line — validation/limit ki baatein wahin dikhein
   (pehle results host mein jati thin, jo ab form ke neeche alag card he). */
function mezMsg(text){
  var el = document.getElementById("mezMsg");
  if(!el) return;
  el.textContent = text || "";
  el.style.color = text ? "var(--red)" : "";
  if(text && el.scrollIntoView){ try{ el.scrollIntoView({ block:"nearest" }); }catch(e){} }
}
/* Naya search mukammal hone par results tak le jayein — warna user ko lagta he
   kuch hua hi nahi (form itna lamba he ke results screen se neeche hote hain). */
function mezScrollToResults(){
  var el = document.getElementById("mezHead") || document.getElementById("mezCountryHead");
  if(!el) return;
  try{ el.scrollIntoView({ block:"start" }); }catch(e){}
}
/* Aakhri search yaad rakhein — roz wahi sector dobara search hota he. */
function mezLastRead(){
  try{ return JSON.parse(localStorage.getItem("ab_mez_last") || "null") || {}; }catch(e){ return {}; }
}
function mezLastSave(p){
  if(!p) return;
  try{
    localStorage.setItem("ab_mez_last", JSON.stringify({
      from:p.origin || "", to:p.destination || "", date:p.departure_date || "",
      trip:p.trip_type || "oneway", ret:p.return_date || "",
      legs:p.legs || [],
      cls:p.cabin_class || "", adults:p.adults || 1, children:p.children || 0,
      lap:p.infants_on_lap || 0, seat:p.infants_in_seat || 0, at:Date.now()
    }));
  }catch(e){}
}
/* ---------- Price Lookup form ka haal (v2.98) ----------
   Pehle sirf From/To/date yaad rehte thay — tab switch ya reload par trip,
   class aur passengers default ho jate thay. Ab poora form sessionStorage
   mein rehta he (aakhri search se pehle wohi bharosa mand he). */
var MEZ_FORM_KEY = "ab_mez_form";
function mezFormFields(){
  return ["faFrom","faTo","faDate","faRet","faTrip","faClass",
    "faAdults","faChildren","faInfantsLap","faInfantsSeat","faFrom2","faTo2","faDate2"];
}
function mezFormRead(){
  var o = {};
  mezFormFields().forEach(function(id){ var el = document.getElementById(id); if(el) o[id] = el.value; });
  var ns = document.getElementById("faNonStop");
  if(ns) o.faNonStop = !!ns.checked;
  var fx = document.getElementById("faFlex");
  if(fx) o.faFlex = !!fx.checked;
  var fa = document.getElementById("faAirline");
  if(fa) o.faAirline = String(fa.value || "");
  o.extra = FareDesk.legs();
  return o;
}
function mezFormSave(){
  try{ sessionStorage.setItem(MEZ_FORM_KEY, JSON.stringify(mezFormRead())); }catch(e){}
}
/* Trip ke hisab se form: return date chalu/band, leg 2 nazar aaye/chhupe. */
function mezTripUI(keepRet){
  var sel = document.getElementById("faTrip");
  var trip = sel ? String(sel.value || "one") : "one";
  var ret = document.getElementById("faRet");
  if(ret){
    ret.disabled = trip !== "round";
    if(trip !== "round" && !keepRet) ret.value = "";
  }
  var leg2 = document.getElementById("faLeg2Wrap");
  if(leg2) leg2.style.display = (trip === "multi") ? "block" : "none";
  /* Flexible dates one-way, round trip aur multi-city — teeno mein (multi mein
     poori trip ki dates ek sath shift hoti hein). */
  var flexible = document.getElementById("faFlex");
  if(flexible){
    flexible.disabled = false;
    if(flexible.parentNode) flexible.parentNode.style.display = "";
  }
  refreshDateDisplays(document.getElementById("app"));
}
/* "Round trip · Business · 2 adults + 1 child" — summary line. */
function mezFormSummary(){
  var el = document.getElementById("faMoreText");
  if(!el) return;
  var v = function(id){ return (document.getElementById(id)||{}).value || ""; };
  var cls = v("faClass");
  var pax = mezPaxText({ adults:Number(v("faAdults")) || 1, children:Number(v("faChildren")) || 0,
    infants:(Number(v("faInfantsLap")) || 0) + (Number(v("faInfantsSeat")) || 0) });
  el.textContent = mezTripLabel(v("faTrip") || "one") + " · "
    + (cls ? mezCabinLabel(mezCabinClass(cls)) : "Any class") + " · " + pax;
}
/* Pichhli dafa ka form wapas — sessionStorage pehle, warna aakhri search. */
function mezFormApply(){
  var saved = null;
  try{ saved = JSON.parse(sessionStorage.getItem(MEZ_FORM_KEY) || "null"); }catch(e){ saved = null; }
  var last = mezLastRead();
  var src = saved || {};
  if(!saved && last.trip==='multi' && last.legs?.length>=2){
    src.faFrom2=last.legs[1].origin; src.faTo2=last.legs[1].destination; src.faDate2=last.legs[1].date;
    src.extra=last.legs.slice(2);
  }
  var pick = function(a, b, c){
    if(a !== undefined && a !== null && a !== "") return a;
    if(b !== undefined && b !== null && b !== "") return b;
    return c;
  };
  var setv = function(id, v){ var el = document.getElementById(id); if(el && v != null && v !== "") el.value = String(v); };
  setv("faFrom", pick(src.faFrom, last.from, ""));
  setv("faTo", pick(src.faTo, last.to, ""));
  var d = pick(src.faDate, last.date, "");
  if(d && d >= today()) setv("faDate", d);
  setv("faTrip", pick(src.faTrip, last.trip === "round" ? "round" : last.trip === "multi" ? "multi" : "", "one"));
  setv("faClass", pick(src.faClass, last.cls, ""));
  setv("faAdults", pick(src.faAdults, last.adults, "1"));
  setv("faChildren", pick(src.faChildren, last.children, "0"));
  setv("faInfantsLap", pick(src.faInfantsLap, last.lap, "0"));
  setv("faInfantsSeat", pick(src.faInfantsSeat, last.seat, "0"));
  var ret = pick(src.faRet, last.ret, "");
  if(ret && ret >= today()) setv("faRet", ret);
  var ns = document.getElementById("faNonStop");
  if(ns && typeof src.faNonStop === "boolean") ns.checked = src.faNonStop;
  var fx = document.getElementById("faFlex");
  if(fx && typeof src.faFlex === "boolean") fx.checked = src.faFlex;
  var fa = document.getElementById("faAirline");
  if(fa && typeof src.faAirline === "string") fa.value = src.faAirline;
  setv("faFrom2", src.faFrom2); setv("faTo2", src.faTo2);
  FareDesk.setLegs(src.extra);
  if(src.faDate2 && src.faDate2 >= today()) setv("faDate2", src.faDate2);
  mezTripUI(true);
  mezFormSummary();
}
/* Results host ka woh hissa jo fares ke baghair bhi dikhana he — tab switch par
   app.innerHTML dobara banti he, is liye "search chal rahi he" aur error message
   state se wapas banaye jate hain (v2.82). */
function mezPanelHtml(){
  if(MEZ.stage === "loading" || MEZ.busy){
    return mezLoadingCard(MEZ.busy && MEZ.stage !== "loading"
      ? 'Search chal rahi he — results aate hi yahin dikhenge.'
      : (MEZ.stageNote || "Search chal rahi he…"));
  }
  var pd = mezPendRead();
  var resumeBtn = '<button class="btn primary" id="mezResumeBtn" style="margin:0;">Dobara search karein</button>';
  var dropBtn = '<button class="btn" id="mezResumeDrop" style="margin:0;">Hata dein</button>';
  /* Search beech mein ruk gayi (tab switch / phone sleep / reload) — ek tap se resume. */
  if(pd && !MEZ.fares.length){
    var head = MEZ.error
      ? '<div class="hint" style="color:var(--red); font-weight:600; margin-bottom:4px;">Meezab: ' + esc(MEZ.error) + '</div>'
      : '<b>Adhoori search mili</b>';
    var sub = esc(pd.from) + ' → ' + esc(pd.to) + ' · ' + esc(mezTripLabel(pd.trip));
    if(pd.trip === "round" && pd.ret) sub += ' · ' + esc(mezDate(pd.date)) + ' – ' + esc(mezDate(pd.ret));
    else if(pd.trip === "multi" && pd.leg2)
      sub += ' · ' + esc(mezDate(pd.date)) + ' · ' + esc(pd.leg2.from || "") + ' → ' + esc(pd.leg2.to || "") + ' ' + esc(mezDate(pd.leg2.date));
    else sub += ' · ' + esc(mezDate(pd.date));
    if(pd.trip==='multi' && Array.isArray(pd.extra)) pd.extra.forEach(function(l){sub+=' · '+esc(l.origin)+' → '+esc(l.destination)+' '+esc(mezDate(l.date));});
    return '<div class="card" id="mezResumeCard">' + head
      + '<div class="hint" style="margin-top:4px;">' + sub
      + ' — pichli dafa mukammal nahi hui.</div>'
      + '<div style="display:flex; gap:8px; margin-top:8px; flex-wrap:wrap;">' + resumeBtn + dropBtn + '</div></div>';
  }
  if(MEZ.error){
    var over = MEZ.budget && Number(MEZ.budget.left) === 0 && MEZ.budget.cap;
    return '<div class="card"><div class="hint" style="color:var(--red); font-weight:600;">Meezab: '
      + esc(MEZ.error) + '</div>'
      + (over ? '<div class="hint" style="margin-top:6px;">Ye app ka apna rozana budget he — Meezab account bachane ke liye. '
        + 'Aaj naye routes search nahi ho sakte; reset ke baad (05:00 PKT) sab kuch khud chalu ho jayega.</div>'
        + (MEZ.budget.reset_at ? '<div class="hint">Reset: <b>' + esc(String(MEZ.budget.reset_at).slice(0, 16).replace("T", " "))
          + ' UTC</b> (05:00 PKT)</div>' : '') : '')
      + '</div>';
  }
  return "";
}
/* Resume card ke buttons jodna — panel jab bhi bane, unhein chalu kar dein. */
function mezBindPanel(){
  var sb = document.getElementById("mezStopBtn");
  if(sb) sb.onclick = function(){ mezStopSearch(); };
  var b = document.getElementById("mezResumeBtn");
  if(b) b.onclick = function(){
    var pd = mezPendRead();
    if(!pd) return;
    var set = function(id, v){ var e = document.getElementById(id); if(e){ e.value = v; e.dispatchEvent(new Event("change", { bubbles:true })); } };
    /* Trip pehle — uske onchange se Return/Leg 2 fields ka haal set hota he. */
    set("faTrip", pd.trip || "one");
    set("faFrom", pd.from); set("faTo", pd.to); set("faDate", pd.date);
    if(pd.cls) set("faClass", pd.cls);
    if(pd.trip === "round" && pd.ret) set("faRet", pd.ret);
    if(pd.trip === "multi" && pd.leg2){
      set("faFrom2", pd.leg2.from || ""); set("faTo2", pd.leg2.to || ""); set("faDate2", pd.leg2.date || "");
    }
    if(pd.adults) set("faAdults", pd.adults);
    set("faChildren", pd.children != null ? pd.children : "0");
    set("faInfantsLap", pd.lap != null ? pd.lap : "0");
    set("faInfantsSeat", pd.seat != null ? pd.seat : "0");
    var ns = document.getElementById("faNonStop"); if(ns) ns.checked = !!pd.nonstop;
    if(typeof pd.airline === "string") set("faAirline", pd.airline);
    FareDesk.setLegs(pd.extra);
    var fx = document.getElementById("faFlex"); if(fx && typeof pd.flex === "boolean") fx.checked = pd.flex;
    meezabLookup();
  };
  var d = document.getElementById("mezResumeDrop");
  if(d) d.onclick = function(){
    mezPendClear();
    var host = document.getElementById("faMeezabResults");
    if(host) host.innerHTML = mezPanelHtml();
  };
}
function mezSetStage(note){
  MEZ.stage = "loading";
  MEZ.stageNote = note || "";
  MEZ.error = "";
  MEZ.stageAt = Date.now();
  mezWaitStart();
}
function mezClearStage(){
  MEZ.stage = ""; MEZ.stageNote = ""; MEZ.error = "";
  mezWaitStop();
}
/* Validation fail / beech mein ruk jane par loading card hata dein — warna
   spinner hamesha chalta rehta he aur error kabhi nazar nahi aata (v3.01). */
function mezAbortStage(){
  mezClearStage();
  var h = document.getElementById("faMeezabResults");
  if(!h) return;
  if(MEZ.fares.length) mezRender();
  else { h.innerHTML = mezPanelHtml(); mezBindPanel(); }
}
/* Search ke dauran guzra hua waqt dikhayein — 40-70 second par user ko lagta he
   kuch hua hi nahi. Timer sirf jab wait card screen par ho. */
var MEZ_WAIT_TIMER = null;
function mezWaitStop(){
  if(MEZ_WAIT_TIMER){ clearInterval(MEZ_WAIT_TIMER); MEZ_WAIT_TIMER = null; }
}
function mezWaitStart(){
  if(MEZ_WAIT_TIMER || typeof setInterval !== "function") return;
  MEZ_WAIT_TIMER = setInterval(function(){
    var el = document.getElementById("mezWaitSec");
    if(!el){ mezWaitStop(); return; }
    var sec = Math.max(0, Math.round((Date.now() - (MEZ.stageAt || Date.now())) / 1000));
    el.textContent = sec + "s";
  }, 1000);
}
/* Search ke dauran button ka haal dono jagah se ek jaisa rakhein. */
function mezSyncStopBtn(){
  var stop = document.getElementById("faMeezabStop");
  if(!stop) return;
  var busy = !!(MEZ.busy || (MEZ.country && MEZ.country.busy) || (MEZ.flex && MEZ.flex.busy));
  stop.hidden = !busy;
}
function mezSetBtnBusy(on){
  var b = document.getElementById("faMeezab");
  if(b){
    b.disabled = !!on;
    b.setAttribute("aria-busy", String(!!on));
    b.textContent = on ? "Meezab — search chal rahi he…" : MEZAB_BTN_LABEL;
  }
  mezSyncStopBtn();
}
/* ---------- Adhoori search yaad rakhna (v2.82) ----------
   Tab badalne, phone sleep hone ya page reload hone par chal rahi search ka
   nateeja kho jata tha. Ab request ke inputs sessionStorage mein rakhe jate hain —
   wapsi par ek tap se wahi search dobara chal jati he. */
var MEZ_PEND_KEY = "ab_mez_pending";
function mezPendSave(o){
  try{ sessionStorage.setItem(MEZ_PEND_KEY, JSON.stringify(o)); }catch(e){}
}
function mezPendRead(){
  try{
    var o = JSON.parse(sessionStorage.getItem(MEZ_PEND_KEY) || "null");
    return (o && o.from && o.to && o.date) ? o : null;
  }catch(e){ return null; }
}
function mezPendClear(){
  try{ sessionStorage.removeItem(MEZ_PEND_KEY); }catch(e){}
}
/* Busy atak na jaye — client timeout (5 minute) se thora pehle button wapas
   chalu kar dein, warna state adhoori reh jati he. Pehle ye 210s par chalta tha
   jab ke request 300s tak zinda rehti thi (v3.01). */
function mezWatchdog(){
  if(!MEZ.busy || !MEZ.runStart) return;
  if(Date.now() - MEZ.runStart < 285000) return;
  MEZ_RUN_SEQ++;   // purani run ab is state ko haath na lagaye
  MEZ.busy = false;
  MEZ.mixBusy = false;
  MEZ.stage = "";
  MEZ.error = "Search bohat lambi chal gayi — dobara try karein (neeche se resume bhi kar sakte hain).";
  MEZ.country = MEZ.country && MEZ.country.busy ? Object.assign({}, MEZ.country, { busy:false }) : MEZ.country;
  mezSetBtnBusy(false);
  mezRender();
  if(MEZ.country) mezRenderCountry();
}
if(typeof document !== "undefined" && document.addEventListener){
  document.addEventListener("visibilitychange", function(){ if(!document.hidden) mezWatchdog(); });
}
/* Country/city search ka har airport leg-1 ka destination banata he — leg 2 ka
   origin bhi wohi hona chahiye, warna KHI→SHJ + AUH→LHR jaisa unconnected
   itinerary search ho jata he. Normal multi-city search ise use nahi karti
   (wahan user ka leg-2 origin waisa hi rehta he). */
function mezLegsForCountry(legs, dest){
  return (legs || []).map(function(l, i){
    if(i === 0) return Object.assign({}, l, { destination:dest });
    if(i === 1) return Object.assign({}, l, { origin:dest });
    return Object.assign({}, l);
  });
}
/* Ek airport ki poori fare list — country list se row click par. */
function mezPickDestination(code){
  var c = MEZ.country; if(!c) return;
  var row = null;
  for(var i = 0; i < (c.rows || []).length; i++) if(c.rows[i].destination === code) row = c.rows[i];
  if(!row || !row.fares || !row.fares.length) return;
  MEZ.fares = row.fares;
  /* Payload wohi shape rakhein jo asli search banati he — warna ↻ / auto-refresh
     cabin (Business/First), non-stop, round trip ya multi-city chup-chaap kho deta tha. */
  var baseC = c.base || null;
  if(baseC){
    var bp = Object.assign({}, baseC, { destination:row.destination });
    if(Array.isArray(bp.legs) && bp.legs.length){
      bp.legs = mezLegsForCountry(bp.legs, row.destination);
    }
    MEZ.payload = bp;
  } else {
    MEZ.payload = { origin:c.origin, destination:row.destination, departure_date:c.date,
      adults:(c.pax && c.pax.adults) || 1, children:(c.pax && c.pax.children) || 0,
      infants_on_lap:(c.pax && c.pax.infants_on_lap) || 0, infants_in_seat:(c.pax && c.pax.infants_in_seat) || 0,
      trip_type:"oneway", cabin_class:mezCabinClass(c.cabin || "economy") };
    if(c.nonstop) MEZ.payload.max_stops = 0;
  }
  var tripC = (MEZ.payload && MEZ.payload.trip_type) || "oneway";
  MEZ.info = { origin:c.origin, destination:row.destination, date:c.date, total:row.total || row.fares.length,
    capped:!!row.capped, complete:row.complete !== false, observed_at:row.observed_at || c.observed_at || "", cached:!!row.cached,
    stale:!!row.stale, staleReason:row.staleReason || "", country:c.label, age:0,
    trip:tripC, cabin:mezCabinClass(c.cabin || MEZ.payload.cabin_class),
    airline:(MEZ.payload && MEZ.payload.airline) || "",
    ret:(MEZ.payload && MEZ.payload.return_date) || "",
    legs:(MEZ.payload && Array.isArray(MEZ.payload.legs)) ? MEZ.payload.legs : null,
    pax: c.pax || mezPaxFromPayload(MEZ.payload || {}) };
  MEZ.lastRunAt = Date.now();
  MEZ.page = 1; MEZ.airline = "";
  mezAutoStart();
  mezRenderCountry();
  mezRender();
  /* Domestic round trip: us airport ka "alag flights" (2 tickets) jor bhi laayein —
     country list se row dabane par bhi sab se sasta jor nazar aaye (v3.90). */
  if(tripC === "round" && MEZ.payload) mezMixedRun(MEZ.payload, MEZ_RUN_SEQ);
  var head = document.getElementById("mezHead");
  if(head && head.scrollIntoView) head.scrollIntoView({ block:"start" });
}
function mezCountryRows(){
  var c = MEZ.country;
  var rows = (c.rows || []).slice();
  rows.sort(function(a, b){
    var ap = a.cheapest == null ? Infinity : a.cheapest, bp = b.cheapest == null ? Infinity : b.cheapest;
    if(ap !== bp) return ap - bp;
    return String(a.destination).localeCompare(String(b.destination));
  });
  return rows;
}
/* Country / city panel: har airport ka sab se sasta fare, price-wise. */
function mezRenderCountry(){
  var host = document.getElementById("faMeezabCountry"); if(!host) return;
  var c = MEZ.country;
  if(!c){ host.innerHTML = ""; return; }
  var rows = mezCountryRows();
  /* Kis trip ka search hua — tareekh/legs aur party saaf dikhein (v3.38). */
  var cWhen = mezDate(c.date);
  if(c.trip === "round" && c.ret) cWhen = mezDate(c.date) + " – " + mezDate(c.ret);
  else if(c.trip === "multi" && c.base && Array.isArray(c.base.legs) && c.base.legs.length > 1){
    cWhen = esc(c.origin) + " → " + esc(c.label) + " · " + mezDate(c.date) + " · "
      + esc(c.label) + " → " + esc(c.base.legs[1].destination) + " · " + mezDate(c.base.legs[1].date)
      + c.base.legs.slice(2).map(function(l){ return " · "+esc(l.origin)+" → "+esc(l.destination)+" · "+mezDate(l.date); }).join("");
  }
  var h = '<div class="card" id="mezCountryHead"><div style="display:flex; align-items:center; gap:8px;">'
    + '<h2 style="margin:0; flex:1;">' + esc(c.label) + ' — sab se saste fares</h2>'
    + (c.busy ? '<button type="button" class="btn small mez-stop" id="mezCountryStop" aria-label="Stop Meezab search">Stop</button>' : '')
    + '<button class="del" id="mezCountryClose" title="Close country list" aria-label="Close country list">✕</button></div>'
    + '<div class="hint" style="margin-top:2px;">' + esc(mezTripLabel(c.trip || "oneway")) + ' · '
    + cWhen + ' · ' + esc(mezPaxText(c.pax)) + ' · ' + c.codes.length + ' airport' + (c.codes.length === 1 ? '' : 's')
    + (c.total > c.codes.length ? ' (' + esc(String(c.total)) + ' mein se bade)' : '')
    + ' · price-wise · kisi bhi row par click karein to us airport ki poori fare list khul jayegi';
  if(c.busy) h += ' · <b>' + (c.done || 0) + '/' + c.codes.length + '</b> ho chuke';
  if(c.trip && c.trip !== "oneway") h += ' · har airport par ' + esc(mezTripLabel(c.trip).toLowerCase()) + ' search (40–70 second)';
  h += '</div>';
  if(c.codes.length){
    var done = c.done || 0, total = c.codes.length;
    var previous = host.querySelector(".route-meter");
    var before = previous ? Number(previous.getAttribute("aria-valuenow")) : done;
    h += '<div class="route-meter" role="progressbar" aria-label="Airports checked" aria-valuemin="0" aria-valuemax="'+total+'" aria-valuenow="'+done+'">'
      + '<i style="--previous:'+Math.min(done,before)/total+';--done:'+done/total+'"></i></div>';
  }
  rows.forEach(function(r){
    if(r.state === "err"){
      h += '<div class="mez-country-row err"><span class="cc">' + esc(r.destination) + '</span>'
        + '<span class="cs">' + esc(r.error || "search fail") + '</span>'
        + (!c.busy && !c.exhausted ? '<button type="button" class="btn small" style="margin:0 0 0 auto;width:auto" data-retry-airport="'+esc(r.destination)+'">Retry '+esc(r.destination)+'</button>' : '') + '</div>';
      return;
    }
    if(r.cheapest == null){
      h += '<div class="mez-country-row err"><span class="cc">' + esc(r.destination) + '</span>'
        + '<span class="cs">' + (/pending|searching/.test(String(r.state)) ? 'search ho rahi he…' : 'koi fare nahi mila') + '</span></div>';
      return;
    }
    var on = MEZ.info && MEZ.info.destination === r.destination;
    h += '<button class="mez-country-row' + (on ? ' on' : '') + '" data-mez-dest="' + esc(r.destination) + '">'
      + mezAirIcon(r.airline_code)
      + '<span><span class="cc">' + esc(r.destination) + '</span><br><span class="cs">' + esc(mezCity(r.city) || r.destination)
      + ' · ' + esc(r.airline || "") + '</span><br><span class="mez-kid">' + esc(mezStopsText(r)) + ' · '
      + esc(faDurMins(r.duration_min) || "—") + '</span></span>'
      + '<span class="cp">'
      + esc(faMoney(mezComm() > 0 ? mezSellAmount(r.cheapest, c.pax) : r.cheapest, "PKR"))
      + '<small>' + (r.count || r.fares.length) + ' fares' + (r.stale ? ' · Stale' : r.capped || !r.complete ? ' · Partial' : '') + '</small></span>'
      + '</button>';
  });
  if(c.busy) h += '<div class="hint" style="margin-top:8px;">Har airport ek alag search he — 20–60 second lag sakte hain. '
    + 'Aap tab badal sakte hain, list wahin milegi.</div>';
  h += '</div>';
  host.innerHTML = h;
  host.querySelectorAll("[data-retry-airport]").forEach(function(button){
    button.onclick = function(){ mezRetryAirport(c, button.getAttribute("data-retry-airport")); };
  });
  var stop = host.querySelector("#mezCountryStop");
  if(stop) stop.onclick = function(){ mezStopSearch(); };
  var close = host.querySelector("#mezCountryClose");
  if(close) close.onclick = function(){
    MEZ.country = null;
    mezCancelRun();
    host.innerHTML = "";
    /* payload bhi saaf — warna auto-refresh band ki hui list wapas le aata tha. */
    MEZ.fares = []; MEZ.info = null; MEZ.airline = ""; MEZ.payload = null;
    MEZ.error = ""; MEZ.autoErr = "";
    var r2 = document.getElementById("faMeezabResults"); if(r2) r2.innerHTML = "";
  };
  var btns = host.querySelectorAll("[data-mez-dest]");
  for(var i = 0; i < btns.length; i++){
    btns[i].onclick = function(){ mezPickDestination(this.getAttribute("data-mez-dest")); };
  }
}
/* Country ke airports ek saath 3 chal kar search — app side, taake worker timeout
   na ho aur 8 airports bhi 1–2 minute mein ho jayen. */
var MEZ_COUNTRY_PAR = 3;
/* Ek airport ke jawab se country row bharna — pehli search aur ↻ refresh dono. */
function mezRowFill(row, j){
  var fares = Array.isArray(j.fares) ? j.fares : [];
  row.fares = fares;
  row.count = fares.length;
  row.cached = !!j.cached;
  row.stale = !!j.stale;
  row.staleReason = j.stale_reason || "";
  row.complete = j.complete !== false;
  row.capped = !!j.capped;
  row.total = Number(j.total) || fares.length;
  row.observed_at = j.observed_at || "";
  row.state = "ok";
  row.cheapest = null;
  if(fares.length){
    var cheapest = fares.reduce(function(x, y){ return y.amount < x.amount ? y : x; });
    row.cheapest = cheapest.amount; row.airline = cheapest.airline;
    row.airline_code = cheapest.airline_code; row.stops = mezFareStops(cheapest);
    row.duration_min = cheapest.duration_min; row.departure = cheapest.departure;
  }
}
/* Chalti hui search chhor dein (Stop / ✕ dabane par) — button foran wapas chalu. */
function mezCancelRun(){
  MEZ_RUN_SEQ++;
  MEZ.busy = false;
  MEZ.mixBusy = false;
  MEZ.runStart = 0;
  mezWaitStop();
  mezAbortAll();
  mezPendClear();
  if(MEZ.flex && MEZ.flex.busy){ MEZ.flex.stop = true; MEZ.flex.busy = false; }
  if(MEZ.country && MEZ.country.busy){ MEZ.country.busy = false; }
  mezSetBtnBusy(false);
  mezSyncStopBtn();
}
/* "Stop search" — single search, refresh, country list aur flexible dates sab rok dein. */
function mezStopSearch(){
  var F = MEZ.flex, C = MEZ.country;
  var was = !!(MEZ.busy || (F && F.busy) || (C && C.busy));
  if(!was) return;
  if(F && F.busy){
    F.stop = true;
    F.busy = false;
    (F.strips || []).forEach(function(s){
      (s.days || []).forEach(function(d){
        if(d.state === "pending" || d.state === "searching"){ d.state = "err"; d.error = "Search stopped"; }
      });
    });
  }
  if(C && C.busy) C.stopped = true;
  mezCancelRun();
  MEZ.stage = ""; MEZ.stageNote = ""; MEZ.error = ""; MEZ.mixNote = "";
  if(C){
    C.busy = false; C.stopped = true;
    (C.rows || []).forEach(function(r){
      if(r.state === "pending" || r.state === "searching"){ r.state = "err"; r.error = "Search stopped"; }
    });
    C.done = (C.rows || []).filter(function(r){ return r.state === "ok"; }).length;
  }
  var hostR = document.getElementById("faMeezabResults");
  if(hostR && !MEZ.fares.length) hostR.innerHTML = "";
  if(C) mezRenderCountry();
  if(F) mezRenderFlex();
  mezSyncStopBtn();
  try{ if(typeof appToast === "function") appToast("Meezab search rok di gayi."); }catch(e){}
}
function mezAirportPayload(base, a){
  var perPayload = Object.assign({}, base, { destination:a.iata });
  if((base.trip_type || "oneway") !== "oneway") perPayload.pages = 6;
  if(Array.isArray(base.legs) && base.legs.length){
    perPayload.legs = mezLegsForCountry(perPayload.legs, a.iata);
  }
  return perPayload;
}
async function mezRetryAirport(c, code){
  if(MEZ.country !== c || MEZ.busy || c.busy || c.exhausted) return;
  var row = c.rows.find(function(r){ return r.destination === code && r.state === "err"; });
  if(!row) return;
  var run = ++MEZ_RUN_SEQ;
  c.busy = MEZ.busy = true; c.stopped = false;
  MEZ.runStart = Date.now();
  row.state = "searching"; c.done--;
  mezAbortNew();
  mezSetBtnBusy(true); mezRenderCountry();
  try{
    var response = await mezFetchSearch(mezAirportPayload(c.base, { iata:code }));
    if(MEZ.country !== c || run !== MEZ_RUN_SEQ || c.stopped) return;
    mezRowFill(row, response);
    MEZ.error = ""; mezPendClear();
    if(!MEZ.payload && row.fares.length) mezPickDestination(code);
    else if(!MEZ.payload){ var h = document.getElementById("faMeezabResults"); if(h) h.innerHTML = ""; }
  }catch(e){
    if(MEZ.country !== c || run !== MEZ_RUN_SEQ || c.stopped) return;
    row.state = "err"; row.error = e.message || "Search failed";
    c.exhausted = e.code === "budget";
  }finally{
    if(MEZ.country === c && run === MEZ_RUN_SEQ){
      c.busy = MEZ.busy = false; c.done++; MEZ.runStart = 0;
      mezSetBtnBusy(false); mezRenderCountry();
    }
  }
}
async function mezCountryRun(plan, base, picks){
  var hostR = document.getElementById("faMeezabResults");
  MEZ.fares = []; MEZ.info = null; MEZ.payload = null;
  MEZ.flex = null; mezRenderFlex();
  /* "Airports ki list load ho rahi he" wala stage yahan khatam — warna tab badalne
     par wohi loading card hamesha ke liye wapas aa jata tha. */
  mezClearStage();
  var C = MEZ.country = { label:plan.label, code:plan.code || "", total:plan.total || picks.length,
    codes:picks.map(function(a){ return a.iata; }), rows:[], done:0, busy:true, stopped:false,
    origin:base.origin, date:base.departure_date, observed_at:"", cabin:base.cabin_class,
    nonstop: base.max_stops === 0, base: Object.assign({}, base),
    trip: base.trip_type || "oneway", ret: base.return_date || "",
    pax: mezPaxFromPayload(base) };
  mezAbortNew();
  if(hostR) hostR.innerHTML = "";
  C.rows = picks.map(function(a){
    return { destination:a.iata, city:a.city || "", name:a.name || "", fares:[], cheapest:null,
      airline:"", airline_code:"", stops:null, duration_min:null, count:0, state:"pending" };
  });
  mezSyncStopBtn();
  mezRenderCountry();
  var next = 0;
  async function worker(){
    while(true){
      /* List band ho gayi, search stop hui ya nayi search shuru ho gayi — ye lane ruk jaye. */
      if(MEZ.country !== C || C.stopped) return;
      var idx = next++;
      if(idx >= picks.length) return;
      var a = picks[idx], row = C.rows[idx];
      row.state = "searching";
      mezRenderCountry();
      try{
        var perPayload = mezAirportPayload(base, a);
        var j = await mezFetchSearch(perPayload);
        if(MEZ.country !== C || C.stopped) return;
        mezRowFill(row, j);
        if(j.observed_at) C.observed_at = j.observed_at;
      }catch(e){
        if(MEZ.country !== C || C.stopped) return;
        row.state = "err";
        row.error = (e && e.message) || "search fail";
        if(e && e.code === "budget"){
          MEZ.budget = { cap:e.cap || 0, used:e.cap || 0, left:0, reset_at:e.resetAt || "" };
          row.error = "aaj ki Meezab searches khatam — kal 05:00 PKT par reset";
          C.exhausted = true;
          C.rows.forEach(function(pending){
            if(pending.state === "pending"){ pending.state = "err"; pending.error = row.error; }
          });
          next = picks.length;
        }
      }
      /* Watchdog har airport ke baad reset (fail hone par bhi) — poora country run
         285s se lamba ho jaye to bhi search beech mein "fail" na dikhe. */
      MEZ.runStart = Date.now();
      C.done = C.rows.filter(function(r){ return r.state !== "pending" && r.state !== "searching"; }).length;
      mezRenderCountry();
    }
  }
  var lanes = [];
  /* One-way halka he (3 saath); round trip/multi ka har airport bhara search he,
     is liye 2 saath — warna worker ka limit toot jata he (v3.39). */
  var parLanes = ((base.trip_type || "oneway") === "oneway") ? MEZ_COUNTRY_PAR : 2;
  for(var k = 0; k < Math.min(parLanes, picks.length); k++) lanes.push(worker());
  await Promise.all(lanes);
  if(MEZ.country !== C || C.stopped) return;
  C.busy = false;
  mezSyncStopBtn();
  /* Sab airports fail hon to resume ka record rahe aur wajah saaf dikhe. */
  var okRows = C.rows.filter(function(r){ return r.state === "ok"; });
  if(okRows.length) mezPendClear();
  else MEZ.error = "Kisi bhi airport ki search nahi ho saki — " + ((C.rows[0] && C.rows[0].error) || "dobara try karein");
  mezRenderCountry();
  var best = mezCountryRows().filter(function(r){ return r.cheapest != null; })[0];
  if(!MEZ.payload){
    mezScrollToResults();
    if(best) mezPickDestination(best.destination);
  }
}
