/* ---------- Country / city search (v2.79, v2.81: saare mulk) ---------- */
/* "UAE", "Saudi Arabia", "Dubai" jaisi search ke liye country code milate hain. */
var MEZ_COUNTRY_ALIAS = AB_COUNTRY_ALIAS;
function mezCountryCode(name){
  var q = String(name||"").trim().toLowerCase();
  if(!q) return "";
  var cands = countryCandidates(q, 1);
  return cands.length ? cands[0].code : "";
}
/* Bade airports pehle — airports.json mein size ka data nahi hota, is liye
   mashhoor codes ki list. Baqi "International" wale, phir naam ke hisab se. */
var MEZ_MAJOR = ("DXB AUH SHJ DWC RUH JED DMM MED DOH BAH KWI MCT AMM BEY IST SAW ESB AYT LHR LGW STN MAN "
  + "CDG ORY NCE FRA MUC BER AMS BRU ZRH GVA VIE MAD BCN LIS FCO MXP DEL BOM BLR MAA HYD CCU COK "
  + "DAC CMB KTM KHI LHE ISB PEW KDU MUX SKT BKK HKT KUL SIN CGK DPS MNL HAN SGN CAN PEK PVG SHA "
  + "HKG TPE NRT HND KIX ICN JFK EWR LGA LAX SFO ORD ATL MIA IAD BOS SEA YYZ YVR DFW IAH "
  + "SYD MEL BNE AKL JNB CPT NBO ADD CAI CMN TUN LOS ACC DAR ATH SVO DME LED WAW PRG BUD OTP "
  + "SOF BEG ZAG LJU TLV KBL MZR HRE LUN GRU GIG BSB CNF POA REC FOR SSA CWB VCP BEL MAO NAT "
  + "MEX CUN GDL MTY TIJ SJD PVR MID BOG MDE CTG BAQ PEI UIO GYE LIM CUZ SCL EZE AEP MDZ COR "
  + "TIA KFZ BEG SKP OHD PRN TGD TLV AMM BEY DAM BGW EBL NJF IKA THR MHD SYZ KIH TBZ "
  + "KEF AEY RKV TLL RIX VNO HEL ARN OSL CPH GOT BGO TRD SVG KRS "
  + "LIS OPO FAO AGP PMI VLC BIO SVQ MAD BCN GRO REU TFS LPA ACE TFN FUE "
  + "BCN IBZ ALC RMU VIT PNA BIO SDR VGO LCG OVD").split(" ");
var MEZ_MAJOR_IDX = {};
MEZ_MAJOR.forEach(function(c, i){ if(!(c in MEZ_MAJOR_IDX)) MEZ_MAJOR_IDX[c] = i; });
/* International airport, capital-city airport aur bade naam wale airports ko thora
   oper uthate hain — warna Brazil mein "ALQ" (chhota) "GRU" se pehle aa jata he. */
function mezAirportScore(a){
  var s = 0;
  if(/international/i.test(a.name || "")) s += 40;
  if(/intl\.?/i.test(a.name || "")) s += 40;
  if(/\b(international|regional|municipal)\b/i.test(a.name || "")) s += 5;
  // Chhote / military / private fields: kam score
  if(/\b(air base|airbase|air force|military|army|navy|private|glider|heliport|ultralight)\b/i.test(a.name || "")) s -= 60;
  // IATA code jismein digit ho (maslan "X1A") — chhota strip
  if(!/^[A-Z]{3}$/.test(a.iata || "")) s -= 40;
  return s;
}
function mezRankAirports(list){
  return list.slice().sort(function(a, b){
    var ia = (a.iata in MEZ_MAJOR_IDX) ? MEZ_MAJOR_IDX[a.iata] : 9000;
    var ib = (b.iata in MEZ_MAJOR_IDX) ? MEZ_MAJOR_IDX[b.iata] : 9000;
    if(ia !== ib) return ia - ib;
    var sa = mezAirportScore(a), sb = mezAirportScore(b);
    if(sa !== sb) return sb - sa;
    return String(a.city || a.name).localeCompare(String(b.city || b.name));
  });
}
/* Typed text se airports nikaalo: pehle country alias, phir IATA, phir country, phir city, phir naam. */
function mezLocateAirports(q){
  var qn = String(q||"").trim().toLowerCase();
  if(!qn) return null;
  var list = airportList() || [];
  var up = qn.toUpperCase();
  var i;
  /* "USA" / "KSA" asal mein airport codes bhi hote hain (Concord, Kassala) — lekin
     log in se mulk chahte hain, is liye alias pehle dekhte hain. */
  if(AB_COUNTRY_ALIAS[qn]){
    var aliasCc = AB_COUNTRY_ALIAS[qn], aliasName = countryName(aliasCc);
    var aliasIn = list.filter(function(a){ return a.country === aliasName; });
    if(aliasIn.length) return { kind:"country", label:aliasName, code:aliasCc, total:aliasIn.length, list:mezRankAirports(aliasIn) };
  }
  if(/^[A-Z]{3}$/.test(up)){
    for(i = 0; i < list.length; i++) if(list[i].iata === up) return { kind:"iata", label:up, list:[list[i]] };
  }
  // Country ke saare candidate codes (poora naam / shuru se / andar kahin bhi match).
  var cands = countryCandidates(qn, 4);
  for(i = 0; i < cands.length; i++){
    var cname = cands[i].name;
    var inC = list.filter(function(a){ return a.country === cname; });
    if(inC.length) return { kind:"country", label:cname, code:cands[i].code, total:inC.length, list:mezRankAirports(inC) };
  }
  var byCountry = list.filter(function(a){ return String(a.country||"").toLowerCase() === qn; });
  if(byCountry.length){
    return { kind:"country", label:String(byCountry[0].country || q.trim()), total:byCountry.length,
      list:mezRankAirports(byCountry) };
  }
  var byCity = list.filter(function(a){ return String(a.city||"").toLowerCase().indexOf(qn) >= 0; });
  if(byCity.length) return { kind:"city", label:String(q.trim()), total:byCity.length, list:mezRankAirports(byCity) };
  var byName = list.filter(function(a){ return String(a.name||"").toLowerCase().indexOf(qn) >= 0; });
  if(byName.length) return { kind:"name", label:String(q.trim()), total:byName.length, list:mezRankAirports(byName) };
  return null;
}
/* Airport list load na hui ho to pehle load karein — warna country search bekaar fail hoti he. */
function mezAirportsReady(){
  return new Promise(function(res){
    var have = airportList();
    if(have && have.length){ res(have); return; }
    try{
      airportsCache(function(list){ res(list || []); });
    }catch(e){ res([]); }
  });
}
var MEZ_COUNTRY_MAX = 8;
/* v3.71: Price Lookup ka airline filter — IATA code + naam (Meezab / Pakistan + Gulf). */
var MEZ_AIRLINE_OPTIONS = [["PA","Airblue"],["PF","AirSial"],["PK","PIA"],["FZ","Fly Dubai"],["9P","Fly Jinnah"],["ER","Serene Air"],["EK","Emirates"],["EY","Etihad"],["QR","Qatar Airways"],["SV","Saudia"],["G9","Air Arabia"],["XY","flynas"],["TK","Turkish Airlines"],["WY","Oman Air"]];
/* ---------- Auto-refresh (v2.79) ---------- */
var MEZ_AUTO_TIMER = null;
function mezAutoStart(){
  if(MEZ_AUTO_TIMER || typeof setInterval !== "function") return;
  MEZ_AUTO_TIMER = setInterval(mezAutoTick, 15000);
}
function mezAutoTick(){
  if(MEZ.auto <= 0 || MEZ.busy || !MEZ.payload) return;
  if(typeof currentTab !== "undefined" && currentTab !== "fares") return;
  if(typeof document !== "undefined" && document.hidden) return;
  if(!document.getElementById("faMeezabResults")) return;
  if(Date.now() - (MEZ.lastRunAt || 0) < MEZ.auto * 60000) return;
  mezRefresh(true);
}
if(typeof document !== "undefined" && document.addEventListener){
  document.addEventListener("visibilitychange", function(){ if(!document.hidden) mezAutoTick(); });
}
function mezPageButtons(cur, total){
  var list = [], i;
  if(total <= 7){
    for(i = 1; i <= total; i++) list.push(i);
  } else {
    list.push(1);
    var s = Math.max(2, cur - 1), e = Math.min(total - 1, cur + 1);
    if(s > 2) list.push("…");
    for(i = s; i <= e; i++) list.push(i);
    if(e < total - 1) list.push("…");
    list.push(total);
  }
  return list.map(function(p){
    if(p === "…") return '<span class="gap">…</span>';
    return '<button class="pg' + (p === cur ? ' on' : '') + '" data-mez-page="' + p + '">' + p + '</button>';
  }).join("");
}
function mezGo(p){
  var total = Math.max(1, Math.ceil(mezView().length / MEZ.size));
  MEZ.page = Math.min(Math.max(1, p), total);
  mezRender();
  var head = document.getElementById("mezHead");
  if(head && head.scrollIntoView) head.scrollIntoView({ block:"start" });
}
function mezRender(){
  var host = document.getElementById("faMeezabResults"); if(!host) return;
  var info = MEZ.info || {};
  /* Version var na mile (embed/test) to header ki version line chup rahe. */
  var appVer = (typeof APP_VER === "string" && APP_VER) ? APP_VER : "";
  /* Fares na hon: loading / resume / error card, ya "koi fare nahi mila" — tab
     badal kar wapas aane par bhi wohi dikhe. */
  if(!MEZ.fares.length){ mezShowResults(); return; }
  /* Alag flights ka jor cache mein ho (tab switch / reload ke baad) to wapas. */
  mezMixedRestore();
  var list = mezView();
  var totalPages = Math.max(1, Math.ceil(list.length / MEZ.size));
  if(MEZ.page > totalPages) MEZ.page = totalPages;
  var start = (MEZ.page - 1) * MEZ.size;
  var pageList = list.slice(start, start + MEZ.size);
  var legs = info.legs || [];
  var route = (info.trip === "multi" && legs.length > 1)
    ? mezLegsRoute(legs)
    : ((info.origin || "") + " → " + (info.destination || ""));
  var dateText = (info.trip === "multi" && legs.length > 1)
    ? legs.map(function(l){ return mezDate(l.date); }).join(" · ")
    : (info.trip === "round" && info.ret
        ? mezDate(info.date) + " – " + mezDate(info.ret) : mezDate(info.date));
  var h = '<div class="card" id="mezHead">';
  h += '<div style="display:flex; align-items:center; gap:8px;">'
    + '<h2 style="margin:0; flex:1;">Meezab — ' + esc(route)
    + (info.country ? ' <span class="mez-chip info" style="vertical-align:middle;">' + esc(info.country) + '</span>' : '') + '</h2>'
    + '<button class="del" id="mezRefresh" title="Naye prices laayein (cache skip)" style="padding:4px 9px;">↻</button>'
    + '<button class="del" id="mezClear" title="Clear results" style="padding:4px 9px;">✕</button></div>';
  h += '<div class="hint" style="margin-top:2px;">' + esc(mezTripLabel(info.trip)) + ' · ' + esc(dateText) + ' · '
    + esc(mezPaxText(info.pax)) + ' · ' + esc(mezCabinLabel(info.cabin))
    + (info.airline ? ' · <b>' + esc(info.airline) + ' sirf</b>' : '') + ' · <b>' + list.length + '</b> fare'
    + (list.length === 1 ? '' : 's') + (list.length !== MEZ.fares.length ? ' · filter: ' + esc(mezFilterNote()) : '')
    + ' · ' + esc(String(info.total || 0)) + ' options'
    + (info.capped ? ' · <span title="Portal ke paas is se zyada options hain. List price ke hisab se aati he, is liye jo reh gaye wo mehnge wale hain.">sirf sab se saste dekhe gaye</span>' : '')
    + (info.complete ? '' : ' · <b>partial</b> — suppliers abhi search kar rahe the')
    + (info.observed_at ? ' · fetched ' + esc(mezStamp(info.observed_at)) : '')
    + (info.cached ? ' · <span title="Worker cache se aaya — Meezab budget bacha">cached</span>' : '')
    + (info.stale ? ' · <b style="color:var(--red);" title="' + esc(info.staleReason || "") + '">purana data — live search fail hui</b>' : '')
    + (MEZ.budget && MEZ.budget.left != null ? ' · <span title="Meezab ka rozana search budget">budget ' + esc(String(MEZ.budget.left)) + '/' + esc(String(MEZ.budget.cap || 0)) + ' bache</span>' : '')
    + (info.auto ? ' · <b style="color:var(--green);">auto-refreshed</b>' : '')
    + (MEZ.autoErr ? ' · <span style="color:var(--red);font-weight:700;">refresh fail: ' + esc(MEZ.autoErr) + '</span>' : '')
    /* App version wahin jahan user he (Price Lookup results) — support mein
       "purana version chal raha he" ka pata foran chal jaye (v3.92). Version
       var na mil jaye to line chup rehti he (results kabhi khaali na hon). */
    + (appVer ? ' · <span style="color:var(--muted);" title="App version">v' + esc(appVer) + '</span>' : '')
    + '</div>';
  /* Alag flights (2 tickets) ka haal — dhoonda ja raha he / kyun nahi mila (v3.90). */
  if(MEZ.mixNote) h += '<div class="hint" style="margin-top:2px; font-weight:600;">' + esc(MEZ.mixNote) + '</div>';
  /* Jor list mein he magar filter ne chhupa diya — ye haal har render par taaza
     rehta he (v3.93), warna note purana reh jata he. */
  if(MEZ.fares.some(function(f){ return f.mixed; }) && !list.some(function(f){ return f.mixed; })){
    h += '<div class="hint" style="margin-top:2px; font-weight:600; color:var(--gold);">'
      + 'Alag flights ka jor list se chhupa he (' + esc(mezFilterNote() || "filter") + ') — filter hata kar dekhein.</div>';
  }
  /* Domestic round trip par "alag flights" ka jor daba kar bhi dhoonda ja sake
     (v3.91) — automatic run kisi wajah se reh jaye (budget, tab switch) to bhi
     button mojood rehta he. Filter ki wajah se card chhupa ho to button phir bhi
     dikhta he (v3.93: "daba kar kuch na hona" khatam). */
  if(info.trip === "round" && !info.airline && !list.some(function(f){ return f.mixed; })
      && mezDomestic(info.origin, info.destination) && !MEZ.flex){
    h += '<button type="button" class="btn small" id="mezMixBtn"' + (MEZ.mixBusy ? ' disabled' : '')
      + ' style="margin-top:6px;">'
      + (MEZ.mixBusy ? 'Alag flights dhoonde ja rahe hain…' : '＋ Alag flights (2 tickets) ka sasta jor dhoondein')
      + '</button>';
  }
  h += '<div class="mez-tools"><div><label for="mezSort">Sort</label><select id="mezSort">'
    + '<option value="price">Price (low → high)</option><option value="duration">Duration (shortest)</option>'
    + '<option value="departure">Departure (earliest)</option>'
    + '<option value="layover">Layover (lowest first)</option></select></div>'
    + '<div><label for="mezStops">Stops</label><select id="mezStops"><option value="all">Any</option>'
    + '<option value="0">Non-stop only</option><option value="1">1 stop</option><option value="2">2+ stops</option></select></div>'
    + '<div><label for="mezBag">Baggage</label><select id="mezBag"><option value="all">Any</option>'
    + '<option value="checked">Checked bag</option><option value="cabin">Cabin only</option></select></div>'
    + '<div><label for="mezAuto">Auto refresh</label><select id="mezAuto">'
    + '<option value="0">Off</option><option value="3">Har 3 min</option><option value="5">Har 5 min</option>'
    + '<option value="10">Har 10 min</option></select></div>'
    + '<div><label for="mezSize">Per page</label><select id="mezSize"><option value="10">10</option>'
    + '<option value="25">25</option><option value="50">50</option></select></div></div>';
  if(MEZ.auto > 0){
    h += '<div class="hint" style="margin-top:4px;">Auto refresh har ' + MEZ.auto + ' min (sirf is tab ke khule hone par). '
      + 'Aaj bache hue auto-refresh: <b>' + mezAutoBudgetLeft() + '</b>/' + MEZ_AUTO_CAP
      + ' — ↻ button se manual refresh hamesha chal jata he.</div>';
  }
  // Meezab portal jaisa airline strip: har airline + uska sab se sasta fare, click par filter.
  var stats = mezAirlineStats(mezBase());
  if(stats.length > 1){
    h += '<div class="mez-airlabel">Airlines — sab se sasta fare</div><div class="mez-airlines">';
    h += '<button class="mez-air-btn all' + (MEZ.airline ? '' : ' on') + '" data-mez-air=""><span class="nm">All airlines</span>'
      + '<span class="ct">' + mezBase().length + '</span></button>';
    stats.forEach(function(a){
      var sell = mezComm() > 0 ? mezSellAmount(a.cheapest, info.pax) : a.cheapest;
      h += '<button class="mez-air-btn' + (MEZ.airline === a.code ? ' on' : '') + '" data-mez-air="' + esc(a.code) + '" title="'
        + esc(a.name) + '">'
        + mezAirIcon(a.code)
        + '<span><span class="nm">' + esc(a.name) + '</span><br><span class="pr">' + esc(faMoney(sell, "PKR"))
        + '</span> <span class="ct">(' + a.count + ')</span></span></button>';
    });
    h += '</div>';
  }
  // Suppliers list — sab platforms + sab se sasta fare; jo booking ID par nahi wo "view-only".
  var sups = mezSupplierStats(mezBase());
  if(sups.length){
    h += '<div class="mez-airlabel">Suppliers — sab se sasta fare <span class="mez-vo">view-only</span> = booking ID par nahi</div><div class="mez-suppliers">';
    sups.forEach(function(s){
      var sell = mezComm() > 0 ? mezSellAmount(s.cheapest, info.pax) : s.cheapest;
      var vo = mezIsViewOnlyPlatform(s.name);
      h += '<span class="mez-sup-chip' + (vo ? ' vo' : '') + '" title="' + esc(vo ? "Booking ID par ye supplier nahi — sirf view-only ID par" : s.name) + '">'
        + esc(s.name) + (vo ? ' <span class="mez-vo">view-only</span>' : '')
        + ' · <b>' + esc(faMoney(sell, "PKR")) + '</b> <span class="ct">(' + s.count + ')</span></span>';
    });
    h += '</div>';
  }
  h += pageList.length ? pageList.map(function(f, i){ return mezCardHtml(f, start + i); }).join("")
    : '<div class="empty">Is filter par koi fare nahi mila — “Any” stops try karein.</div>';
  if(list.length){
    h += '<div class="mez-pager"><button id="mezPrev"' + (MEZ.page <= 1 ? ' disabled' : '') + '>‹ Prev</button>'
      + '<div class="mez-pages">' + mezPageButtons(MEZ.page, totalPages) + '</div>'
      + '<button id="mezNext"' + (MEZ.page >= totalPages ? ' disabled' : '') + '>Next ›</button></div>';
    h += '<div class="mez-count" style="margin-top:6px;">Page ' + MEZ.page + ' of ' + totalPages
      + ' · showing ' + (start + 1) + '–' + (start + pageList.length) + ' of ' + list.length + ' fares</div>';
  }
  h += '<div class="hint">Prices Meezab Air (B2B) se live aaye hain, PKR mein — 10 minute tak cache rehti hain. '
    + 'Booking se pehle Meezab portal par fare confirm karein.</div></div>';
  host.innerHTML = h;
  var el = function(id){ return host.querySelector("#" + id); };
  var sortSel = el("mezSort");
  if(sortSel){ sortSel.value = MEZ.sort; sortSel.onchange = function(){ MEZ.sort = this.value; MEZ.page = 1; mezRender(); }; }
  var stopSel = el("mezStops");
  if(stopSel){ stopSel.value = MEZ.stops; stopSel.onchange = function(){ MEZ.stops = this.value; MEZ.page = 1; mezRender(); }; }
  var bagSel = el("mezBag");
  if(bagSel){ bagSel.value = MEZ.baggage; bagSel.onchange = function(){ MEZ.baggage = this.value; MEZ.page = 1; mezRender(); }; }
  var sizeSel = el("mezSize");
  if(sizeSel){ sizeSel.value = String(MEZ.size); sizeSel.onchange = function(){ MEZ.size = Number(this.value) || 10; MEZ.page = 1; mezRender(); }; }
  var autoSel = el("mezAuto");
  if(autoSel){
    autoSel.value = String(MEZ.auto);
    autoSel.onchange = function(){
      MEZ.auto = Number(this.value) || 0;
      try{ localStorage.setItem("ab_mez_auto", String(MEZ.auto)); }catch(e){}
      if(MEZ.auto > 0) mezAutoStart();
      mezRender();
    };
  }
  var ref = el("mezRefresh");
  if(ref) ref.onclick = function(){ mezRefresh(false); };
  /* Alag flights (2 tickets) ka jor — dabane par wohi do one-way search (v3.91).
     Payload MEZ.info se bhi ban jata he, is liye button kabhi "kuch na karta" nahi. */
  var mixB = el("mezMixBtn");
  if(mixB) mixB.onclick = function(){
    this.disabled = true;
    this.textContent = "Alag flights dhoonde ja rahe hain…";
    mezMixedRun(mezMixPayload(), MEZ_RUN_SEQ);
  };
  var airBtns = host.querySelectorAll("[data-mez-air]");
  for(var a = 0; a < airBtns.length; a++){
    airBtns[a].onclick = function(){
      var code = this.getAttribute("data-mez-air") || "";
      MEZ.airline = (code && code !== MEZ.airline) ? code : "";
      MEZ.page = 1;
      mezRender();
      var head = document.getElementById("mezHead");
      if(head && head.scrollIntoView) head.scrollIntoView({ block:"start" });
    };
  }
  var clr = el("mezClear");
  if(clr) clr.onclick = function(){
    mezCancelRun();
    MEZ.flex = null; mezRenderFlex();
    MEZ.fares = []; MEZ.info = null; MEZ.airline = ""; MEZ.payload = null; MEZ.country = null;
    /* Purana refresh error / budget card bhi saaf — warna agli search tak
       header mein "refresh fail" chipka rehta he (v3.01). */
    MEZ.autoErr = ""; MEZ.error = ""; MEZ.stage = ""; MEZ.stageNote = "";
    MEZ.mixNote = ""; MEZ.mixBusy = false;
    MEZ.page = 1;
    host.innerHTML = "";
    var ch = document.getElementById("faMeezabCountry"); if(ch) ch.innerHTML = "";
  };
  var prev = el("mezPrev");
  if(prev) prev.onclick = function(){ mezGo(MEZ.page - 1); };
  var next = el("mezNext");
  if(next) next.onclick = function(){ mezGo(MEZ.page + 1); };
  var nums = host.querySelectorAll("[data-mez-page]");
  for(var i = 0; i < nums.length; i++){
    nums[i].onclick = function(){ mezGo(Number(this.getAttribute("data-mez-page"))); };
  }
  /* Per-passenger breakdown — default band, tap par khule. */
  var paxToggles = host.querySelectorAll("[data-mez-pax]");
  for(var p = 0; p < paxToggles.length; p++){
    paxToggles[p].onclick = function(){
      var box = document.getElementById(this.getAttribute("data-mez-pax"));
      if(!box) return;
      var open = !box.hidden;
      box.hidden = open;
      this.classList.toggle("on", !open);
    };
  }
  /* "M" chip — Meezab ka apna markup dikhata he, 10 second baad khud chhup jata he. */
  var mBtns = host.querySelectorAll("[data-mez-m]");
  for(var tm = 0; tm < mBtns.length; tm++){
    mBtns[tm].onclick = function(){
      var key = String(this.getAttribute("data-mez-m"));
      var f = mezView()[Number(key)];
      var mcard = this.closest(".mez-card");
      var box = mcard && mcard.querySelector('[data-mez-minfo="' + key + '"]');
      if(!box || !f) return;
      if(mezMarkupTimers[key]){ clearTimeout(mezMarkupTimers[key]); mezMarkupTimers[key] = null; }
      if(!box.hidden){ box.hidden = true; return; }
      box.textContent = mezMarkupText(f);
      box.hidden = false;
      mezMarkupTimers[key] = setTimeout(function(){ box.hidden = true; mezMarkupTimers[key] = null; }, 10000);
    };
  }
  /* "Add to file" — card ka fare quote Ticket Files (note) mein save hota he;
     PC par save karein, mobile app khol kar wahan se WhatsApp bhej dein. */
  var qBtns = host.querySelectorAll("[data-mez-file]");
  for(var t4 = 0; t4 < qBtns.length; t4++){
    qBtns[t4].onclick = function(){
      var f = mezView()[Number(this.getAttribute("data-mez-file"))];
      if(f) mezQuoteAddToFile(f);
    };
  }
  /* "SS share" — card ki screenshot bana kar share sheet / download (v3.86). */
  var ssBtns = host.querySelectorAll("[data-mez-ss]");
  for(var t5 = 0; t5 < ssBtns.length; t5++){
    ssBtns[t5].onclick = function(){
      var mcard = this.closest(".mez-card");
      faShareCard(mcard, this);
    };
  }
  /* "Invoice banayein" — card ki flight se invoice form bhar dein. */
  var invBtns = host.querySelectorAll("[data-mez-inv]");
  for(var t3 = 0; t3 < invBtns.length; t3++){
    invBtns[t3].onclick = function(){
      var f = mezView()[Number(this.getAttribute("data-mez-inv"))];
      if(f) mezInvoiceFare(f);
    };
  }
  /* "Track this fare" — card ki fare se tracker bana dein. */
  var trkBtns = host.querySelectorAll("[data-mez-track]");
  for(var t2 = 0; t2 < trkBtns.length; t2++){
    trkBtns[t2].onclick = function(){
      var idx = Number(this.getAttribute("data-mez-track"));
      var f = mezView()[idx];
      if(f) mezTrackFare(f);
    };
  }
}
/* Fare card se seedha tracker — route, date, flight aur party bhar jate hain. */
function mezTrackFare(f){
  var info = MEZ.info || {};
  var req = MEZ.req || MEZ.payload || {};
  var segs = f.segments || [];
  var flight = segs.length ? String(segs[0].flight || "").toUpperCase() : "";
  var pax = f.pax || info.pax || {};
  /* Fare ke pax mein sirf "infants" hota he — lap/seat ki taqseem search se aati he. */
  var split = info.pax || mezPaxFromPayload(req);
  TRK.form = {
    origin: String(info.origin || req.origin || "").toUpperCase(),
    destination: String(info.destination || req.destination || "").toUpperCase(),
    departure: String(req.departure_date || info.date || today()).slice(0, 10),
    trip_type: (f.trip_type === "round" || info.trip === "round") ? "round" : "oneway",
    return_date: String(info.ret || req.return_date || "").slice(0, 10),
    flight: flight,
    /* Same flight number ki do flights (aaj wali + kal ki delayed) mein se wohi
       track ho jo dabaya gaya — clicked fare ka asal departure/arrival waqt. */
    flight_departure: String(f.departure || ""),
    flight_arrival: String(f.arrival || ""),
    target: 0,
    every: TRK.def,
    adults: Number(pax.adults) || 1,
    children: Number(pax.children) || 0,
    infants_on_lap: Number(split.infants_on_lap) || 0,
    infants_in_seat: Number(split.infants_in_seat) || 0,
    cabin_class: String(req.cabin_class || "").toLowerCase() || "economy",
    /* Price Lookup jaisa total — tracker form mein bhi tax per person. */
    tax_per_person: mezComm() || 0
  };
  trkEditId = null;
  switchTab("tracker");
  appToast("Tracker form bhar diya — yehi flight (" + (flight || "route") +
    (f.departure ? " · " + trkFlightWhen(f.departure) : "") + ") track hogi. Target daal kar Start tracking dabayein.");
}
