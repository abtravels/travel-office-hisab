/* ================= TABS ================= */
var currentTab = "tickets";
var invPaxCount = 1;
var lastInv = null;
var invCache = {};
/* ---------- Invoice draft (v3.36) ----------
   iPhone par (home screen wali app) WhatsApp dekhne ke liye app switch karein to
   iOS page dobara load kar deta he, aur wapas aane par sync ka render form ko
   khali kar deta tha — aadhi likhi invoice ur jati thi. Ab form ka har harf isi
   device ke localStorage mein rehta he aur wapas aane par khud bhar jata he.
   Generate / Close par draft khatam; 12 ghante purana draft nahi aata. */
var INV_DRAFT_KEY = "ab_inv_draft";
var INV_DRAFT_MAX_AGE = 12 * 3600000;
var invDraftOff = false;
var invDraftTimer = null;
function invDraftRead(){
  try{
    var d = JSON.parse(localStorage.getItem(INV_DRAFT_KEY) || "null");
    if(!d || !d.f || !d.at || Date.now() - Number(d.at) > INV_DRAFT_MAX_AGE) return null;
    return d;
  }catch(e){ return null; }
}
function invDraftClear(){
  invDraftOff = true;
  if(invDraftTimer){ clearTimeout(invDraftTimer); invDraftTimer = null; }
  try{ localStorage.removeItem(INV_DRAFT_KEY); }catch(e){}
}
/* Expenses ka card bhi "inv-form" class rakhta he — draft sirf invoice ke card
   (inv-card) ka he, warna Expenses tab adhoori invoice ka draft mita deta tha. */
function invDraftSave(){
  var card = document.querySelector(".card.inv-card");
  if(!card || invDraftOff) return;
  var f = {}, typed = false;
  [].forEach.call(card.querySelectorAll("input, select, textarea"), function(x){
    if(!x.id || x.type === "file") return;
    if(x.type === "checkbox"){ f[x.id] = !!x.checked; return; }
    f[x.id] = x.value;
    /* Sirf likha hua text "draft" banata he — default date / 0 / dropdown nahi */
    if(x.tagName !== "SELECT" && x.type !== "date" && x.type !== "time" && x.type !== "number" && String(x.value).trim()) typed = true;
  });
  try{
    if(!typed){ localStorage.removeItem(INV_DRAFT_KEY); return; }
    localStorage.setItem(INV_DRAFT_KEY, JSON.stringify({ f:f, pax:invPaxCount, link:invLinkId || "", at:Date.now() }));
  }catch(e){}
}
function invDraftApply(d){
  if(!d || !d.f) return;
  Object.keys(d.f).forEach(function(id){
    var x = document.getElementById(id);
    if(!x || x.type === "file") return;
    if(x.type === "checkbox") x.checked = !!d.f[id];
    else x.value = d.f[id];
  });
  ["invTrip","invAir","invDoc","invChild"].forEach(function(id){
    var el = document.getElementById(id);
    if(el) el.dispatchEvent(new Event("change"));
  });
  try{ refreshDateDisplays(document.getElementById("app")); }catch(e){}
}
/* Form mein kuch bhi likha / badla jaye -> draft (thori der ruk kar) */
["input","change"].forEach(function(ev){
  document.addEventListener(ev, function(e){
    var t = e.target;
    if(!t || !t.closest || !t.closest(".card.inv-card")) return;
    if(e.isTrusted) invDraftOff = false;
    if(invDraftTimer) clearTimeout(invDraftTimer);
    invDraftTimer = setTimeout(function(){ invDraftTimer = null; invDraftSave(); }, 250);
  }, true);
});
/* App peeche jaye (WhatsApp kholna) -> foran save, timer ka intezar nahi */
document.addEventListener("visibilitychange", function(){ if(document.hidden) invDraftSave(); });
window.addEventListener("pagehide", function(){ invDraftSave(); });
var invLinkId = null;
var invPrefill = null;
var invAutoGen = false;
var airUnlocked = false;
var airShow = {};
function closeNav(){ document.body.classList.remove("nav-open"); navAutoStop(); }
/* Desktop sidebar: chhupne par upar, kholne par neeche; 5.5s baad khud band.
   Mobile drawer bhi kuch seconds baad khud band hota he. */
var SIDE_HIDE_MS = 5500, sideHideTimer = null, navAutoTimer = null;
function navAutoStop(){ if(navAutoTimer){ clearTimeout(navAutoTimer); navAutoTimer = null; } }
function navAutoLater(ms){
  navAutoStop();
  navAutoTimer = setTimeout(function(){ closeNav(); }, ms);
}
function sideDesktop(){ try{ return window.matchMedia("(min-width:861px)").matches; }catch(e){ return false; } }
function sideTimer(ms){
  if(sideHideTimer){ clearTimeout(sideHideTimer); sideHideTimer = null; }
  if(ms > 0) sideHideTimer = setTimeout(function(){
    if(sideDesktop()) sidePanelSet(false);
  }, ms);
}
function sidePanelSet(open){
  if(!sideDesktop()) return;
  document.body.classList.toggle("side-min", !open);
  var b = document.getElementById("menuBtn");
  if(b) b.setAttribute("aria-expanded", open ? "true" : "false");
  sideTimer(open ? SIDE_HIDE_MS : 0);
}
function openNav(){
  document.body.classList.add("nav-open");
  var b = document.getElementById("menuBtn");
  if(b) b.setAttribute("aria-expanded", "true");
  navAutoLater(SIDE_HIDE_MS);
  /* Drawer khulte hi jo tab khula hai wo beech mein nazar aaye */
  setTimeout(function(){
    var nav = document.getElementById("tabs");
    if(!nav) return;
    var act = nav.querySelector("button.active");
    if(!act) return;
    nav.scrollTop = Math.max(0, act.offsetTop - nav.clientHeight / 2 + act.offsetHeight / 2);
  }, 80);
}
/* Neeche ki quick bar — jo tab khula hai wo highlight (baqi pages par koi nahi) */
function syncBottomNav(){
  var bn = document.getElementById("bottomNav");
  if(!bn) return;
  var btns = bn.querySelectorAll("button[data-tab]");
  for(var i = 0; i < btns.length; i++) btns[i].classList.remove("active");
  var hit = bn.querySelector('button[data-tab="' + currentTab + '"]');
  if(hit) hit.classList.add("active");
}
/* Tab badalne par page upar se shuru ho — warna agla tab beech mein khulta hai.
   Wapsi par wahi jagah khule (aur Price Lookup ka typed text / results bache rahein). */
function scrollTopApp(){ try{ window.scrollTo(0, 0); }catch(e){} }
var TAB_SCROLL = {};
function switchTab(k){
  if(!k) return;
  /* Tab badalne par khuli suggestion list chhoot na jaye. */
  try{ abDropCloseAll(); }catch(e){}
  if(currentTab === "fares" && k !== "fares" && document.getElementById("faFrom")){
    try{ IGN_STATE.form = faCaptureForm(); }catch(e){}
  }
  if(currentTab === "invoice" && k !== "invoice"){
    try{ invDraftSave(); }catch(e){}
  }
  if(currentTab === "tracker" && k !== "tracker" && document.getElementById("trkFrom")){
    try{ TRK.form = trkFormCapture(); }catch(e){}
  }
  try{ TAB_SCROLL[currentTab] = window.scrollY || window.pageYOffset || 0; }catch(e){}
  var back = arguments[1] === 'locate' ? 0 : TAB_SCROLL[k] || 0;
  if(k === "tracker" && currentTab !== "tracker") TRK.formSet = true;
  currentTab = k;
  try{ localStorage.setItem("ab_last_tab", k); }catch(e){}
  if(k !== "airids") airUnlocked = false;
  if(k !== "agent" && typeof agentOnHide === "function") agentOnHide();
  /* Sale / fare se khulne wali invoice (invPrefill) apna link khud set karti he —
     v2.63 se ye line us link ko bhi mita deti thi aur invoice sale se judti hi nahi thi. */
  if(k === "invoice" && !invPrefill) invLinkId = null;
  if(k === "files") filesSyncedAt = 0;
  if(k === "month" || k === "dash" || k === "pA" || k === "pB" || k === "charity"){
    try{ reconcileAppliedMonths(); }catch(e){}
  }
  document.querySelectorAll("#tabs button[data-tab]").forEach(function(x){ x.classList.toggle("active", x.getAttribute("data-tab") === k); });
  syncBottomNav();
  closeNav();
  abEnterPending = true;
  abTabRender(function(){
    if(back > 0){
      /* Render ke baad height poori banti he — is liye agle frame mein scroll wapas. */
      setTimeout(function(){ if(currentTab === k){ try{ window.scrollTo(0, back); }catch(e){} } }, 0);
    } else scrollTopApp();
  });
}
document.getElementById("tabs").addEventListener("click", function(e){
  var b = e.target.closest("button"); if(!b) return;
  if(b.id === "navClose"){ closeNav(); return; }
  switchTab(b.getAttribute("data-tab"));
});
(function(){
  var bn = document.getElementById("bottomNav");
  if(bn) bn.addEventListener("click", function(e){
    var b = e.target.closest("button"); if(!b) return;
    if(b.id === "bnMenu"){ closeNav(); openNav(); return; }
    switchTab(b.getAttribute("data-tab"));
  });
}());
(function(){
  var mb = document.getElementById("menuBtn");
  if(mb) mb.onclick = function(){
    if(sideDesktop()){
      sidePanelSet(document.body.classList.contains("side-min"));
      return;
    }
    document.body.classList.contains("nav-open") ? closeNav() : openNav();
  };
  var side = document.getElementById("tabs");
  if(side){
    side.addEventListener("mouseenter", function(){ if(sideDesktop()) sideTimer(0); });
    side.addEventListener("mouseleave", function(){ if(sideDesktop() && !document.body.classList.contains("side-min")) sideTimer(1800); });
    side.addEventListener("focusin", function(){ if(sideDesktop()) sideTimer(0); });
    side.addEventListener("focusout", function(){ if(sideDesktop() && !document.body.classList.contains("side-min")) sideTimer(1800); });
    side.addEventListener("pointerdown", navAutoStop);
    side.addEventListener("pointerup", function(){ if(!sideDesktop()) navAutoLater(2600); });
    side.addEventListener("scroll", function(){ if(!sideDesktop()) navAutoLater(2600); });
  }
  var nc = document.getElementById("navClose");
  if(nc) nc.onclick = closeNav;
  var bd = document.getElementById("navBackdrop");
  if(bd) bd.onclick = closeNav;
  document.addEventListener("keydown", function(e){ if(e.key === "Escape") closeNav(); });
}());
/* Plane ka nishan (header + mobile ki neeche wali bar) — 3 options ka chhota menu:
   Price Lookup, Price Tracker, Booking alerts (v3.27). */
function flyGo(where){
  flyMenuClose();
  closeNav();
  if(where === "fares"){
    if(currentTab === "fares"){ scrollTopApp(); return; }
    switchTab("fares");
    return;
  }
  if(currentTab !== "tracker") switchTab("tracker");
  if(where === "alerts"){
    setTimeout(function(){
      var el = document.getElementById("bkExpCardEl");
      if(!el) return;
      try{ el.scrollIntoView({ behavior:"smooth", block:"start" }); }catch(e){ el.scrollIntoView(); }
      el.classList.add("fly-flash");
      setTimeout(function(){ el.classList.remove("fly-flash"); }, 1400);
    }, 60);
  } else {
    scrollTopApp();
  }
}
function flyMenuClose(){
  var m = document.getElementById("flyMenu");
  if(m) m.remove();
  document.removeEventListener("keydown", flyMenuKey, true);
}
function flyMenuKey(e){ if(e.key === "Escape") flyMenuClose(); }
function flyMenuOpen(anchor){
  if(document.getElementById("flyMenu")){ flyMenuClose(); return; }
  var trk = (typeof TRK !== "undefined" && TRK.list) ? TRK.list.length : 0;
  var now = Date.now();
  var bk = (S.bookExps || []).filter(function(e){ return Date.parse(e.expAt + ":00") > now; }).length;
  var wrap = document.createElement("div");
  wrap.id = "flyMenu";
  wrap.innerHTML = '<div class="fly-back"></div>'
    + '<div class="fly-pop" role="menu" aria-label="Flights">'
    + '<button type="button" role="menuitem" data-fly="fares"><svg class="fly-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-price"></use></svg><span class="fly-t"><b>Price Lookup</b><small>Search fares</small></span></button>'
    + '<button type="button" role="menuitem" data-fly="tracker"><svg class="fly-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-chart"></use></svg><span class="fly-t"><b>Flight Tracker</b><small>Alert when price drops</small></span>' + (trk ? '<span class="fly-n">' + trk + '</span>' : '') + '</button>'
    + '<button type="button" role="menuitem" data-fly="alerts"><svg class="fly-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-bell"></use></svg><span class="fly-t"><b>Booking alerts</b><small>PNR expiry reminder</small></span>' + (bk ? '<span class="fly-n">' + bk + '</span>' : '') + '</button>'
    + '</div>';
  document.body.appendChild(wrap);
  var pop = wrap.querySelector(".fly-pop");
  /* Button ke paas khulein — header mein neeche, bottom bar mein upar */
  var r = anchor.getBoundingClientRect();
  var w = 240;
  var left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
  pop.style.left = left + "px";
  if(r.top > window.innerHeight / 2){
    pop.style.bottom = (window.innerHeight - r.top + 10) + "px";
    pop.classList.add("up");
  } else {
    pop.style.top = (r.bottom + 8) + "px";
  }
  wrap.querySelector(".fly-back").onclick = flyMenuClose;
  wrap.querySelectorAll("[data-fly]").forEach(function(b){
    b.onclick = function(){ flyGo(b.getAttribute("data-fly")); };
  });
  document.addEventListener("keydown", flyMenuKey, true);
  try{ pop.querySelector("button").focus(); }catch(e){}
  if(typeof trackerMaybeLoad === "function" && !(TRK && TRK.ready)) try{ trackerMaybeLoad(); }catch(e){}
}
(function(){
  var bf = document.getElementById("brandFares");
  if(bf) bf.addEventListener("click", function(e){
    e.preventDefault(); e.stopPropagation();
    flyMenuOpen(bf);
  });
  /* Bottom bar ka plane bhi wohi menu (capture — bar ka apna switchTab na chale) */
  var bn = document.getElementById("bnFares");
  if(bn) bn.addEventListener("click", function(e){
    e.preventDefault(); e.stopPropagation();
    flyMenuOpen(bn);
  }, true);
}());

/* ---------- Collapsible cards (arrow to minimize / expand) ---------- */
var CARD_STATE_KEY = "ab_card_state";
function cardState(){
  try{ return JSON.parse(localStorage.getItem(CARD_STATE_KEY) || "{}") || {}; }catch(e){ return {}; }
}
function saveCardState(id, open){
  var s = cardState();
  s[id] = !!open;
  try{ localStorage.setItem(CARD_STATE_KEY, JSON.stringify(s)); }catch(e){}
}
function setCardOpen(id, open){
  var cards = document.querySelectorAll('.card[data-collapse="' + id + '"]');
  for(var i = 0; i < cards.length; i++){
    var card = cards[i];
    card.classList.toggle("collapsed", !open);
    var head = card.querySelector(".card-head");
    if(!head) continue;
    head.title = open ? "Minimize" : "Expand";
    var b = head.querySelector(".collapse-arrow");
    if(b){
      b.setAttribute("aria-expanded", open ? "true" : "false");
      b.setAttribute("aria-label", open ? "Minimize" : "Expand");
    }
  }
  saveCardState(id, open);
}
function setupCollapsibleCards(root){
  var state = cardState();
  var cards = root.querySelectorAll(".card[data-collapse]");
  for(var i = 0; i < cards.length; i++){
    var card = cards[i];
    var id = card.getAttribute("data-collapse");
    var open = state[id] === undefined ? (card.getAttribute("data-open") === "1") : !!state[id];

    var h2 = null;
    for(var c = 0; c < card.children.length; c++){
      if(card.children[c].tagName === "H2"){ h2 = card.children[c]; break; }
    }
    if(!h2){ h2 = document.createElement("h2"); h2.textContent = "Details"; }
    else { h2.parentNode.removeChild(h2); }

    var head = document.createElement("div");
    head.className = "card-head";
    head.title = open ? "Minimize" : "Expand";
    head.appendChild(h2);

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "collapse-arrow";
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "Minimize" : "Expand");
    btn.innerHTML = "&#9660;";
    head.appendChild(btn);

    var body = document.createElement("div");
    body.className = "card-body";
    body.id = "card-body-" + id;
    btn.setAttribute("aria-controls", body.id);
    while(card.firstChild) body.appendChild(card.firstChild);

    card.appendChild(head);
    card.appendChild(body);
    card.classList.add("collapsible");
    card.classList.toggle("collapsed", !open);
    (function(cardEl, cardId){
      head.onclick = function(){
        setCardOpen(cardId, cardEl.classList.contains("collapsed"));
      };
    }(card, id));
  }
}

/* Mobile par tables card se bahar na niklein — horizontal scroll wrapper.
   Warna `.card{overflow-x:hidden}` icons/buttons ko chhupa/clip kar deta tha. */
function wrapTables(root){
  var tables = root.querySelectorAll("table");
  for(var i = 0; i < tables.length; i++){
    var tb = tables[i];
    // Invoice print/preview apne fixed layout mein rehne dein (PDF capture ke liye zaroori)
    if(tb.closest && tb.closest("#invPrint")) continue;
    // Sales register (Google-Sheets style) apna grid + scroll container khud rakhta hai
    if(tb.hasAttribute("data-sheet")) continue;
    if(tb.parentNode && tb.parentNode.classList && tb.parentNode.classList.contains("table-wrap")) continue;
    // Header row ke label utha kar har cell ko data-label dein — mobile stacked view ke liye
    var rows = tb.querySelectorAll("tr");
    var labels = [];
    if(rows.length && rows[0].querySelector("th")){
      rows[0].classList.add("tbl-head");
      rows[0].querySelectorAll("th").forEach(function(th){ labels.push(String(th.textContent||"").trim()); });
    }
    for(var r = 0; r < rows.length; r++){
      if(rows[r].classList.contains("tbl-head")) continue;
      rows[r].querySelectorAll("td").forEach(function(td, c){
        var lab = labels[c] || "";
        if(lab) td.setAttribute("data-label", lab);
        // Aakhri column (actions) — icons hamesha dikhein, flex-wrap karein
        if(!lab && c === rows[r].querySelectorAll("td").length - 1) td.classList.add("act-cell");
        else if(!lab && !labels.length && c === rows[r].querySelectorAll("td").length - 1) td.classList.add("act-cell");
      });
    }
    tb.classList.add("stack-mobile");
    var w = document.createElement("div");
    w.className = "table-wrap";
    tb.parentNode.insertBefore(w, tb);
    w.appendChild(tb);
  }
}

/* Motion: sirf tab badalne par content animate ho, list refresh par nahi. */
var abEnterPending = false;
function render(){
  _monthAgg = null; // data may have changed since the last calculation
  /* app.innerHTML dobara banti he — body par khuli suggestion list bhi saaf karein. */
  try{ abDropCloseAll(); }catch(e){}
  var app = document.getElementById("app");
  if(document.getElementById("bkExpClient")) bkExpDraftCapture();
  /* Price Lookup ka form rebuild se pehle snapshot — typed text zinda rahe. */
  if(currentTab === "fares" && document.getElementById("faFrom")){
    try{ IGN_STATE.form = faCaptureForm(); }catch(e){}
  }
  /* Tracker: form mein likha hua re-render se pehle yaad (formSet = abhi kisi ne
     jaan boojh kar form set / khali kiya he). */
  if(currentTab === "tracker"){
    if(!TRK.formSet && document.getElementById("trkFrom")){
      try{ TRK.form = trkFormCapture(); }catch(e){}
    }
    TRK.formSet = false;
  }
  /* Invoice: dobara banne se pehle jo likha he wo mehfooz, aur passengers ki ginti draft se */
  if(currentTab === "invoice"){
    if(document.querySelector(".card.inv-card")) invDraftSave();
    if(!invPrefill){
      var drPre = invDraftRead();
      if(drPre){
        invPaxCount = Math.max(1, Number(drPre.pax) || 1);
        if(!invLinkId && drPre.link) invLinkId = drPre.link;
      }
    }
  }
  /* Sales register aur Price Lookup laptop par poori width lein - baqi tabs ki width waisi hi rahe */
  document.body.classList.toggle("wide-register", currentTab === "tickets" || currentTab === "fares");
  document.body.classList.toggle("tab-tracker", currentTab === "tracker");
  syncBottomNav();
  if(currentTab==="dash") app.innerHTML = viewDash();
  else if(currentTab==="month") app.innerHTML = viewMonth();
  else if(currentTab==="tickets") app.innerHTML = viewTickets();
  else if(currentTab==="pA" || currentTab==="pB") app.innerHTML = viewPartner(currentTab);
  else if(currentTab==="abbu") app.innerHTML = viewAbbu();
  else if(currentTab==="waseem") app.innerHTML = viewWaseem();
  else if(currentTab==="qarza") app.innerHTML = viewQarza();
  else if(currentTab==="exp") app.innerHTML = viewExpenses();
  else if(currentTab==="invoice") app.innerHTML = viewInvoice();
  else if(currentTab==="files") app.innerHTML = viewFiles();
  else if(currentTab==="bakaya") app.innerHTML = viewBakaya();
  else if(currentTab==="clients") app.innerHTML = viewClients();
  else if(currentTab==="fares") app.innerHTML = viewFares();
  else if(currentTab==="tracker") app.innerHTML = viewTracker();
  else if(currentTab==="agent") app.innerHTML = viewAgent();
  else if(currentTab==="pdftoword") app.innerHTML = viewPdfToWord();
  else if(currentTab==="airids") app.innerHTML = viewAirIds();
  else if(currentTab === "lookup") app.innerHTML = "";
  else app.innerHTML = viewSettings();
  enhanceDateInputs(app);
  wrapTables(app);
  setupCollapsibleCards(app);
  bind();
  if(currentTab === "agent" && typeof agentBind === "function") agentBind();
  // Sale se aayi invoice values form mein bhar dein
  if(currentTab === "invoice" && invPrefill){
    var pf = invPrefill; invPrefill = null;
    Object.keys(pf).forEach(function(id){
      var x = document.getElementById(id);
      if(!x) return;
      var pv = pf[id];

      if(x.type === "checkbox") x.checked = !!pf[id];
      else x.value = pv;
    });
    /* Connection date prefill mein na ho to khali karein — warna form banne par
       likhi "aaj" ki tareekh manual samjhi jati aur flight date ke saath nahi chalti. */
    ["invCxDate","invRetCxDate"].forEach(function(id){
      var cdx = document.getElementById(id);
      if(cdx && !pf[id]){ cdx.value = ""; cdx.removeAttribute("data-manual"); }
    });
    var td2 = document.getElementById("invTrip"); if(td2) td2.dispatchEvent(new Event("change"));
    var ad2 = document.getElementById("invAir"); if(ad2) ad2.dispatchEvent(new Event("change"));
    var dd2 = document.getElementById("invDoc"); if(dd2) dd2.dispatchEvent(new Event("change"));
    var cd2 = document.getElementById("invChild"); if(cd2) cd2.dispatchEvent(new Event("change"));
    refreshDateDisplays(app);
    /* Sale / saved invoice se bhara hua form ab naya draft he (purana draft upar na aaye) */
    invDraftOff = false; invDraftSave();
    if(invAutoGen){ invAutoGen = false; var gb2 = document.getElementById("genInv"); if(gb2) gb2.click(); }
  } else if(currentTab === "invoice"){
    var drNow = invDraftRead();
    if(drNow) invDraftApply(drNow);
  }
  if(currentTab === "fares"){
    /* Har render se pehle jo kuch type hua he wo snapshot kar lein — warna
       app.innerHTML rebuild par adhoora text gum ho jata he. */
    faRestore();
    /* Meezab results DOM dobara banti he — wahi fares/filters wapas dikhadein.
       Search chal rahi ho to progress card bhi state se wapas banta he (v2.82). */
    var mezHost = document.getElementById("faMeezabResults");
    if(mezHost && MEZ.busy && !MEZ.fares.length && !MEZ.country){
      mezHost.innerHTML = mezPanelHtml();
      mezWaitStart();
      mezBindPanel();
    } else if(!MEZ.country || MEZ.fares.length || MEZ.error) mezRender();
    if(MEZ.country) mezRenderCountry();
    mezRenderFlex();
    var mezBtn = document.getElementById("faMeezab");
    if(mezBtn && MEZ.busy) mezSetBtnBusy(true);
    if(typeof mezSyncStopBtn === "function") mezSyncStopBtn();
  }
  /* Price Tracker: tab khulte hi server se list le aayein (max 15 sec mein ek dafa). */
  if(currentTab === "tracker") trackerMaybeLoad();
  // Ticket Files tab khulte hi latest shared list GitHub se le aayein (max 20 sec mein ek dafa).
  // Upload chal rahi ho to auto-refresh rok dein — warna pehli upload ke saath render/merge
  // takra kar list adhoori lag sakti he (v4.13).
  if(currentTab === "files" && githubSyncConfigured() && Date.now() - filesSyncedAt > 20000){
    filesSyncedAt = Date.now();
    setTimeout(function(){
      if(currentTab !== "files" || (typeof fileUploading !== "undefined" && fileUploading)) return;
      fileRefreshList(function(){ if(currentTab === "files" && !(typeof fileUploading !== "undefined" && fileUploading)) render(); });
    }, 600);
  }
  applyStatPrivacy();
  abStatBump(app);
  OfficeUI.rendered(app);
  document.querySelectorAll("#tabs button[data-tab]").forEach(function(x){
    x.classList.toggle("active", x.getAttribute("data-tab") === currentTab);
  });
  syncBottomNav();
  var t1 = document.querySelector("#tabPA .lbl"), t2 = document.querySelector("#tabPB .lbl");
  if(t1) t1.textContent = S.settings.partnerA;
  if(t2) t2.textContent = S.settings.partnerB;
  ["dash","month","tickets","exp","invoice","bakaya","settings","waseem","qarza"].forEach(function(k){
    var el = document.querySelector('#tabs [data-tab="'+k+'"] .lbl');
    if(el) el.textContent = T(k);
  });
  var vb = document.getElementById("verBadge");
  if(vb) vb.textContent = "v"+APP_VER;
  applyAyat();
  applyTheme();
  document.body.classList.toggle("btn-sleek", S.settings.btnStyle !== "classic");
  measureHeader();
  fitSheetScrollers();
  /* Motion: tab badalne par content ek dafa upar se aata he (har render par nahi,
     warna list refresh par hilta rehta he). */
  if(abEnterPending){
    abEnterPending = false;
    app.classList.remove("ab-enter");
    void app.offsetWidth;
    app.classList.add("ab-enter");
    setTimeout(function(){ try{ app.classList.remove("ab-enter"); }catch(e){} }, 700);
  }
  try{ a11yEnhance(app); }catch(e){}
}
/* Header ki asli height naap kar --header-h set karein — is se scroll-into-view
   aur sticky sidebar ka hisaab theek rehta hai (mobile par header 2 lines ka hota hai). */
function measureHeader(){
  var h = document.querySelector("header");
  if(!h) return;
  var hh = Math.round(h.getBoundingClientRect().height);
  if(hh > 0) document.documentElement.style.setProperty("--header-h", hh + "px");
}
/* Sales register: rows kam hon to andar ka scroll box hi na bane —
   warna mouse wheel pehle us box par "atak" jata hai aur page neeche nahi jata. */
function fitSheetScrollers(){
  var boxes = document.querySelectorAll(".sheet-scroll");
  for(var i = 0; i < boxes.length; i++){
    var b = boxes[i];
    b.classList.remove("fit");
    if(b.scrollHeight <= b.clientHeight + 2) b.classList.add("fit");
  }
}
window.addEventListener("resize", function(){ setTimeout(measureHeader, 80); setTimeout(fitSheetScrollers, 80); });
window.addEventListener("orientationchange", function(){ setTimeout(measureHeader, 260); });
