(function(){
  "use strict";

  var AIRLINES = [
    { c:"PK", n:"PIA",              m:"https://www.piac.com.pk/manage-booking",           s:"https://www.piac.com.pk/flight-status" },
    { c:"PA", n:"AirBlue",          m:"https://www.airblue.com/manage-booking",           s:"https://www.airblue.com/flight-status" },
    { c:"ER", n:"Serene Air",       m:"https://www.sereneair.com/manage-booking",         s:"https://www.sereneair.com/flight-status" },
    { c:"EK", n:"Emirates",         m:"https://www.emirates.com/manage-booking",          s:"https://www.emirates.com/flight-status" },
    { c:"QR", n:"Qatar Airways",    m:"https://www.qatarairways.com/managebooking",       s:"https://www.qatarairways.com/flight-status" },
    { c:"EY", n:"Etihad",           m:"https://www.etihad.com/manage",                    s:"https://www.etihad.com/flight-status" },
    { c:"TK", n:"Turkish Airlines", m:"https://www.turkishairlines.com/manage-booking",   s:"https://www.turkishairlines.com/flight-status" },
    { c:"SV", n:"Saudia",           m:"https://www.saudia.com/manage-booking",            s:"https://www.saudia.com/flight-status" },
    { c:"FZ", n:"flydubai",         m:"https://www.flydubai.com/manage-booking",          s:"https://www.flydubai.com/flight-status" },
    { c:"NL", n:"Flynas",           m:"https://www.flynas.com/en/manage-booking",         s:"https://www.flynas.com/en/flight-status" },
    { c:"XF", n:"Flyadeal",         m:"https://www.flyadeal.com/en/manage-booking",       s:"https://www.flyadeal.com/en/flight-status" },
    { c:"G9", n:"Air Arabia",       m:"https://www.airarabia.com/manage-booking",         s:"https://www.airarabia.com/flight-status" },
    { c:"BA", n:"British Airways",  m:"https://www.britishairways.com/travel/managebooking", s:"https://www.britishairways.com/travel/flightstatus" },
    { c:"SQ", n:"Singapore Air",    m:"https://www.singaporeair.com/manage-booking",      s:"https://www.singaporeair.com/flight-status" },
    { c:"TG", n:"Thai Airways",     m:"https://www.thaiairways.com/manage-booking",       s:"https://www.thaiairways.com/flight-status" },
    { c:"MH", n:"Malaysia Air",     m:"https://www.malaysiaairlines.com/manage-booking",  s:"https://www.malaysiaairlines.com/flight-status" },
    { c:"ME", n:"MEA",              m:"https://www.mea.com.lb/english/manage-booking",    s:"https://www.mea.com.lb/english/flight-status" },
    { c:"RJ", n:"Royal Jordanian",  m:"https://www.rj.com/en/manage-booking",             s:"https://www.rj.com/en/flight-status" },
    { c:"ET", n:"Ethiopian",        m:"https://www.ethiopianairlines.com/aa/manage-booking", s:"https://www.ethiopianairlines.com/aa/flight-status" },
    { c:"MS", n:"EgyptAir",         m:"https://www.egyptair.com/en/fly/Pages/manage-booking.aspx", s:"https://www.egyptair.com/en/fly/Pages/flight-status.aspx" },
    { c:"GF", n:"Gulf Air",         m:"https://www.gulfair.com/manage-booking",           s:"https://www.gulfair.com/flight-status" },
    { c:"KU", n:"Kuwait Airways",   m:"https://www.kuwaitairways.com/en/manage-booking",  s:"https://www.kuwaitairways.com/en/flight-status" },
    { c:"WY", n:"Oman Air",         m:"https://www.omanair.com/en/manage-booking",        s:"https://www.omanair.com/en/flight-status" },
    { c:"UL", n:"SriLankan",        m:"https://www.srilankan.com/en_uk/manage-booking",   s:"https://www.srilankan.com/en_uk/flight-status" },
    { c:"BG", n:"Biman BD",         m:"https://www.biman-airlines.com/manage-booking",    s:"https://www.biman-airlines.com/flight-status" },
    { c:"9P", n:"Fly Jinnah",       m:"https://www.flyjinnah.com/manage-bookings",        s:"https://www.flyjinnah.com/en/manage/flight-status" },
    { c:"PF", n:"AirSial",          m:"https://www.airsial.com/manage-reservation",       s:"https://www.airsial.com/flight-status" },
    { c:"OV", n:"Salam Air",        m:"https://www.salamair.com/",                        s:"https://www.salamair.com/" }
  ];

  var KEY = "travelOfficeLookups";
  var last = { code:"", pnr:"", name:"" };
  var flash = "";

  function recent(){
    try{ return JSON.parse(localStorage.getItem(KEY) || "[]"); }catch(e){ return []; }
  }
  function addRecent(x){
    var a = recent().filter(function(y){ return !(y.code===x.code && y.pnr===x.pnr); });
    a.unshift(x);
    localStorage.setItem(KEY, JSON.stringify(a.slice(0,20)));
  }
  function clean(s){ return String(s||"").trim().toUpperCase().replace(/[^A-Z0-9]/g,""); }

  /* ---------- Airline / B2B portals: ek hi jagah (v3.08) ---------- */
  var PORTALS_KEY = "portals";
  function portalDefaults(){
    return [
      { n:"Meezab B2B",  u:"https://b2b.meezabair.com.pk/" },
      { n:"Fly Jinnah",  u:"https://www.flyjinnah.com/" },
      { n:"AirBlue",     u:"https://www.airblue.com/" },
      { n:"AirSial",     u:"https://www.airsial.com/" },
      { n:"Salam Air",   u:"https://www.salamair.com/" },
      { n:"PIA",         u:"https://www.piac.com.pk/" },
      { n:"Serene Air",  u:"https://www.sereneair.com/" }
    ];
  }
  function portals(){
    var list = (S.settings || {})[PORTALS_KEY];
    return Array.isArray(list) ? list : portalDefaults();
  }
  function portalsSave(list){
    S.settings[PORTALS_KEY] = list;
    save();
  }
  function portalsCard(){
    var h = '<div class="card"><h2>Airline portals</h2>'
      + '<div class="hint" style="margin-top:0;">Sab portals ek hi jagah se khul jayen. Apne agent login ka pata badalna ho to ✎ dabayein. '
      + 'Agar koi site mobile par na khule to browser ke menu se <b>Request desktop website</b> karein.</div>'
      + '<div class="lk-ports">';
    var list = portals();
    if(!list.length) h += '<p class="hint">Koi portal save nahi he. Add portal se naya portal banayein ya Reset list se default portals wapas layein.</p>';
    list.forEach(function(p, i){
      h += '<div class="lk-port">'
        + '<button class="lk-port-go" data-url="' + esc(p.u) + '" title="' + esc(p.u) + '">' + esc(p.n) + '</button>'
        + '<button class="lk-port-ed" data-i="' + i + '" title="Edit" aria-label="Edit ' + esc(p.n) + '">✎</button>'
        + '<button class="lk-port-del" data-i="' + i + '" title="Remove" aria-label="Remove ' + esc(p.n) + '">✕</button>'
        + '</div>';
    });
    h += '</div>'
      + '<button class="btn small" id="lkPortAdd" style="margin-top:8px;">＋ Add portal</button>'
      + '<button class="btn small" id="lkPortReset" style="margin-top:8px; margin-left:6px;">Reset list</button>'
      + '</div>';
    return h;
  }

  function view(){
    var h = "";
    h += portalsCard();
    h += '<div class="card"><h2>PNR / Booking Lookup</h2>';
    h += '<div class="hint" style="margin-top:0;">Choose the airline, then enter the PNR and last name. Pressing the button opens the airline page and copies the PNR + name to the clipboard — just paste it there.</div>';
    h += '<label for="lkAir">Airline</label><select id="lkAir"><option value="">— Choose airline —</option>';
    AIRLINES.forEach(function(a){
      h += '<option value="'+esc(a.c)+'"'+(a.c===last.code?" selected":"")+'>'+esc(a.n)+' ('+esc(a.c)+')</option>';
    });
    h += '</select>';
    h += '<div class="row" style="margin-top:8px;">'
       + '<div><label for="lkPnr">PNR / Booking reference</label><input id="lkPnr" maxlength="8" placeholder="ABC123" autocomplete="off" style="text-transform:uppercase;" value="'+esc(last.pnr)+'"></div>'
       + '<div><label for="lkName">Last name</label><input id="lkName" placeholder="KHAN" autocomplete="off" style="text-transform:uppercase;" value="'+esc(last.name)+'"></div>'
       + '</div>';
    h += '<button class="btn primary" id="lkGo">Open Manage Booking</button>';
    h += '<button class="btn small green" id="lkSt" style="margin-top:8px; width:100%;">Open Flight Status</button>';
    h += '<div class="hint" id="lkMsg">'+flash+'</div></div>';

    var r = recent();
    if(r.length){
      h += '<div class="card"><h2>Recent lookups</h2><table><tr><th>Airline</th><th>PNR</th><th></th></tr>';
      r.forEach(function(x,i){
        var nm = (AIRLINES.filter(function(a){ return a.c===x.code; })[0]||{}).n || x.code;
        h += '<tr><td>'+esc(nm)+'</td><td><b>'+esc(x.pnr)+'</b>'
           + (x.name?'<div style="font-size:12px;color:var(--muted);">'+esc(x.name)+'</div>':'')
           + '</td><td><button class="btn small lkAgain" data-i="'+i+'" style="margin:0 4px 0 0;padding:5px 9px;">Open</button>'
           + '<button class="del lkDel" data-i="'+i+'">✕</button></td></tr>';
      });
      h += '</table></div>';
    }

    h += '<div class="card"><div class="hint" style="margin-top:0;">No server request is made — the browser goes directly to the airline site, so there is no risk of an IP ban. If an airline changes its URL, fix that line in the <b>AIRLINES</b> list above.</div></div>';
    return h;
  }

  function go(kind){
    var code = (document.getElementById("lkAir")||{}).value || "";
    var pnr  = clean((document.getElementById("lkPnr")||{}).value);
    var nm   = clean((document.getElementById("lkName")||{}).value);
    var msg  = document.getElementById("lkMsg");
    if(!code){ if(msg) msg.textContent = "Choose an airline first."; return; }
    if(pnr.length < 5){ if(msg) msg.textContent = "A PNR is at least 5 characters."; return; }
    var a = AIRLINES.filter(function(x){ return x.c===code; })[0];
    if(!a) return;
    last = { code:code, pnr:pnr, name:nm };
    addRecent({ code:code, pnr:pnr, name:nm, ts:Date.now() });
    var txt = pnr + (nm ? " " + nm : "");
    if(navigator.clipboard) navigator.clipboard.writeText(txt).catch(function(){});
    var url = (kind==="s") ? a.s : a.m;
    var w = window.open(url, "_blank");
    if(!w) location.href = url;
    flash = "&#10003; Opened — <b>"+esc(pnr)+"</b> is in the clipboard.";
    window.render();
  }

  function bindView(){
    var app = document.getElementById("app");
    var g = document.getElementById("lkGo"); if(g) g.onclick = function(){ go("m"); };
    var s = document.getElementById("lkSt"); if(s) s.onclick = function(){ go("s"); };
    var p = document.getElementById("lkPnr");
    if(p) p.oninput = function(){ last.pnr = clean(p.value); };
    app.querySelectorAll(".lkDel").forEach(function(b){
      b.onclick = function(){
        var a = recent(); a.splice(Number(b.getAttribute("data-i")),1);
        localStorage.setItem(KEY, JSON.stringify(a)); window.render();
      };
    });
    app.querySelectorAll(".lkAgain").forEach(function(b){
      b.onclick = function(){
        var x = recent()[Number(b.getAttribute("data-i"))]; if(!x) return;
        last = { code:x.code, pnr:x.pnr, name:x.name||"" };
        window.render(); go("m");
      };
    });
    /* Portal buttons — seedha browser mein khulein (koi server request nahi). */
    app.querySelectorAll(".lk-port-go").forEach(function(b){
      b.onclick = function(){
        var u = b.getAttribute("data-url") || "";
        if(!u) return;
        var w = window.open(u, "_blank");
        if(!w) location.href = u;
      };
    });
    app.querySelectorAll(".lk-port-ed").forEach(function(b){
      b.onclick = function(){
        var i = Number(b.getAttribute("data-i"));
        var list = portals().slice(), p = list[i];
        if(!p) return;
        var n = prompt("Portal ka naam:", p.n);
        if(n == null) return;
        var u = prompt("Portal ka pata (https://…):", p.u);
        if(u == null) return;
        list[i] = { n: String(n).trim() || p.n, u: String(u).trim() || p.u };
        portalsSave(list); window.render();
      };
    });
    app.querySelectorAll(".lk-port-del").forEach(function(b){
      b.onclick = function(){
        var list = portals().slice();
        list.splice(Number(b.getAttribute("data-i")), 1);
        portalsSave(list); window.render();
      };
    });
    var pAdd = document.getElementById("lkPortAdd");
    if(pAdd) pAdd.onclick = function(){
      var n = prompt("Naye portal ka naam (misal Sabre):");
      if(n == null || !String(n).trim()) return;
      var u = prompt("Portal ka pata (https://…):");
      if(u == null || !String(u).trim()) return;
      var list = portals().slice();
      list.push({ n: String(n).trim(), u: String(u).trim() });
      portalsSave(list); window.render();
    };
    var pRst = document.getElementById("lkPortReset");
    if(pRst) pRst.onclick = function(){
      if(!confirm("Portal list default par wapas le aayen?")) return;
      S.settings[PORTALS_KEY] = portalDefaults();
      save(); window.render();
    };
  }

  // nav mein button jodein
  function addTab(){
    var nav = document.getElementById("tabs");
    if(!nav || nav.querySelector('[data-tab="lookup"]')) return;
    var grp = document.getElementById("navMain") || nav;
    var b = document.createElement("button");
    b.setAttribute("data-tab","lookup");
    b.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#i-lookup"></use></svg><span class="lbl">PNR Lookup</span>';
    grp.appendChild(b);
  }

  // render ko wrap karein — jab lookup tab ho to apna view dikhayein
  var orig = window.render;
  window.render = function(){
    orig.apply(this, arguments);
    if(typeof currentTab !== "undefined" && currentTab === "lookup"){
      var app = document.getElementById("app");
      if(app){ app.innerHTML = view(); wrapTables(app); bindView(); }
    }
  };

  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", addTab);
  else addTab();
})();
