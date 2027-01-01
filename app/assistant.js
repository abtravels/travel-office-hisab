/* ---------- AB Assistant (v4.43) ----------
   Bottom-left robot bubble -> chat panel. Browser + iOS app dono mein.
   AI key Worker secret mein rehti hai; app sirf /ai/chat endpoint call karta hai.
   Chat history is device par localStorage mein rehti hai.
   Phase 1: assistant app actions "prepare" karta hai (invoice/sale/tracker/fare form
   prefill, Ticket Files note, WhatsApp draft, tab open) — har action user ke
   Confirm dabane se pehle kuch save nahi karta. */
(function(){
  var KEY = "ab_ai_chat_v1";
  var GREETING = "Hi! I'm AB Assistant. Ask me about flights, fares, invoices, or say “make an invoice for Ali Khan, KHI-JED, 20 Jan, PKR 185,000” — I'll prepare the form for you to confirm.";
  var botBtn = document.getElementById("abBotBtn");
  var panel = document.getElementById("abBotPanel");
  var msgsEl = document.getElementById("abBotMsgs");
  var form = document.getElementById("abBotForm");
  var input = document.getElementById("abBotInput");
  var sendBtn = document.getElementById("abBotSend");
  var closeBtn = document.getElementById("abBotClose");
  var clearBtn = document.getElementById("abBotClear");
  var statusEl = document.getElementById("abBotStatus");
  if(!botBtn || !panel || !msgsEl || !form || !input) return;

  var messages = [];
  var busy = false;
  var TAB_LABELS = { tickets:"Sales", exp:"Expenses", invoice:"Invoice", files:"Ticket Files", clients:"Clients", bakaya:"Pending Payments", lookup:"PNR Lookup", fares:"Price Lookup", tracker:"Price Tracker", pdftoword:"PDF to Word", month:"Monthly Accounts", dash:"Summary", qarza:"Loan", abbu:"Father (Owner)", pA:"Partner A", pB:"Partner B", waseem:"Waseem", airids:"Airline IDs", settings:"Settings" };

  function load(){
    try{
      var a = JSON.parse(localStorage.getItem(KEY) || "[]");
      if(Array.isArray(a)) messages = a.filter(function(m){ return m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string"; }).slice(-40);
    }catch(e){ messages = []; }
    if(!messages.length){ messages = [{ role:"assistant", content:GREETING }]; save(); }
  }
  function save(){
    try{ localStorage.setItem(KEY, JSON.stringify(messages.slice(-40))); }catch(e){}
  }
  function bubble(role, text, extraClass){
    var d = document.createElement("div");
    d.className = "ab-bot-msg " + (role === "user" ? "user" : "bot") + (extraClass ? " " + extraClass : "");
    d.textContent = text;
    return d;
  }
  function scrollEnd(){ msgsEl.scrollTop = msgsEl.scrollHeight; }

  /* ---------- app snapshot (sent with each message so the assistant is screen-aware) ---------- */
  function hhmm(iso){ var m = String(iso || "").match(/T(\d{2}:\d{2})/); return m ? m[1] : ""; }
  function abAssistantContext(){
    var parts = [];
    try{
      var cur = today().slice(0, 7);
      var tickets = Array.isArray(S.tickets) ? S.tickets : [];
      var curT = tickets.filter(function(t){ return String(t.date || "").slice(0, 7) === cur; });
      var sum = function(a, k){ return a.reduce(function(n, t){ return n + (Number(t[k]) || 0); }, 0); };
      var unpaid = tickets.filter(function(t){ return t.paid === false; }).length;
      var pendingDue = 0;
      try{
        if(typeof ticketRemaining === "function") tickets.forEach(function(t){
          if(t.paid !== true) pendingDue += Number(ticketRemaining(t)) || 0;
        });
      }catch(e){}
      parts.push("App version " + (typeof APP_VER !== "undefined" ? APP_VER : "") + "; today " + today() + "; current tab " + (typeof currentTab !== "undefined" ? currentTab : ""));
      parts.push("Sales all-time: " + tickets.length + " (" + unpaid + " unpaid; unpaid remaining total PKR " + Math.round(pendingDue) + ")");
      parts.push("Sales this month (" + cur + "): " + curT.length + "; sale total PKR " + Math.round(sum(curT, "sale")) + "; cost total PKR " + Math.round(sum(curT, "cost")));
      parts.push("Saved invoices: " + ((S.invoices || []).length) + "; Ticket Files: " + ((S.fileTickets || []).length) + "; Clients: " + ((S.clients || []).length));
    }catch(e){}

    /* Current Price Lookup form */
    try{
      if(typeof faCaptureForm === "function"){
        var pf = faCaptureForm();
        if(pf && (pf.from || pf.to || pf.date)){
          var pbits = [];
          if(pf.from || pf.to) pbits.push((pf.from || "?") + " -> " + (pf.to || "?"));
          if(pf.trip && pf.trip !== "one") pbits.push("trip " + pf.trip);
          if(pf.date) pbits.push("date " + pf.date);
          if(pf.ret) pbits.push("return " + pf.ret);
          if(pf.from2 || pf.to2) pbits.push("leg2 " + (pf.from2 || "?") + "->" + (pf.to2 || "?") + " " + (pf.date2 || ""));
          if(Number(pf.adults) > 0 || Number(pf.children) > 0 || Number(pf.lap) > 0 || Number(pf.seat) > 0)
            pbits.push("pax " + (pf.adults || 1) + "A/" + (pf.children || 0) + "C/" + ((Number(pf.lap) || 0) + (Number(pf.seat) || 0)) + "I");
          if(pf.cls) pbits.push(String(pf.cls));
          if(pf.airline) pbits.push("airline " + pf.airline);
          if(pf.nonstop) pbits.push("non-stop only");
          if(pf.flex) pbits.push("flexible dates");
          parts.push("Price Lookup form: " + pbits.join("; "));
        }
      }
    }catch(e){}

    /* Last Meezab (or Ignav) results — lets the user say "the 1:20 flight" */
    try{
      var mf = (typeof MEZ !== "undefined" && Array.isArray(MEZ.fares)) ? MEZ.fares.slice() : [];
      if(mf.length && typeof MEZ !== "undefined" && MEZ.info){
        mf.sort(function(x, y){ return (Number(x.amount) || 0) - (Number(y.amount) || 0); });
        var info = MEZ.info;
        var route = info.trip === "multi" && Array.isArray(info.legs) && info.legs.length > 1
          ? info.legs.map(function(l){ return l.origin + "->" + l.destination + " " + l.date; }).join(" | ")
          : ((info.origin || "") + "->" + (info.destination || "") + " " + (info.date || "") + (info.ret ? " ret " + info.ret : ""));
        var rows = mf.slice(0, 12).map(function(f, i){
          var segs = Array.isArray(f.segments) ? f.segments : [];
          var leg0 = (Array.isArray(f.legs) && f.legs[0]) || null;
          var dep = hhmm((leg0 && leg0.departure) || f.departure);
          var arr = hhmm((leg0 && leg0.arrival) || f.arrival);
          var seg0 = segs[0] || {};
          var fno = String(seg0.carrier || seg0.marketing_carrier_code || f.airline_code || "").trim() + " " + String(seg0.flight_number || "").trim();
          var bits = [(i + 1) + ") " + (fno.trim() || f.airline_code || f.airline || "flight"), (f.airline || "")];
          bits.push("dep " + (dep || "?") + " arr " + (arr || "?"));
          bits.push((Number(f.stops) || 0) === 0 ? "non-stop" : (Number(f.stops) || 0) + " stop(s)" + (f.stops_at ? " at " + f.stops_at : ""));
          bits.push(f.currency + " " + Math.round(Number(f.amount) || 0));
          if(info.trip === "multi" && Array.isArray(f.legs)){
            bits.push("legs: " + f.legs.map(function(l){ return l.from + "->" + l.to + " " + String(l.departure || "").slice(0, 10) + " " + hhmm(l.departure); }).join(" | "));
          } else {
            bits.push("date " + String((leg0 && leg0.departure) || f.departure || info.date || "").slice(0, 10));
          }
          if(f.baggage) bits.push("bag " + f.baggage);
          return bits.filter(Boolean).join(" | ");
        });
        parts.push("Last Meezab search (" + route + "; trip " + (info.trip || "oneway") + "; pax " + (info.pax ? ((info.pax.adults || 1) + "A/" + (info.pax.children || 0) + "C/" + (info.pax.infants || 0) + "I") : "?") + "):");
        parts.push(rows.join("\n"));
      }
    }catch(e){}

    /* Current Invoice form / draft */
    try{
      var inv = {};
      var src = null;
      if(document.querySelector(".card.inv-card")){
        ["invClient","invPnr","invTk","invAir","invTrip","invFrom","invTo","invFlightNo","invDate","invTime","invArr","invRetFrom","invRetTo","invRetFlightNo","invRetDate","invRetTime","invRetArr","invPkg","invPaid","invBag","invHand"].forEach(function(id){
          var el = document.getElementById(id); if(el && String(el.value || "").trim()) inv[id] = String(el.value).trim();
        });
        if(Object.keys(inv).length) src = "Invoice form";
      }
      if(!src){
        try{
          if(typeof invDraftRead === "function"){
            var dr = invDraftRead();
            if(dr && dr.f){
              ["invClient","invPnr","invTk","invAir","invTrip","invFrom","invTo","invFlightNo","invDate","invTime","invArr","invPkg","invPaid","invBag","invHand"].forEach(function(id){
                if(String(dr.f[id] || "").trim()) inv[id] = String(dr.f[id]).trim();
              });
              if(Object.keys(inv).length) src = "Invoice draft";
            }
          }
        }catch(e2){}
      }
      if(src) parts.push(src + ": " + Object.keys(inv).map(function(k){ return k.replace(/^inv/, "").toLowerCase() + "=" + inv[k]; }).join("; "));
    }catch(e){}

    /* Current Sale form */
    try{
      var sale = {};
      ["tkClient","tkPhone","tkDetail","tkKind","tkDate","tkCost","tkSale","tkPaid","tkAdv"].forEach(function(id){
        var el = document.getElementById(id); if(el && String(el.value || "").trim()) sale[id] = String(el.value).trim();
      });
      if(Object.keys(sale).length) parts.push("Sale form: " + Object.keys(sale).map(function(k){ return k.replace(/^tk/, "").toLowerCase() + "=" + sale[k]; }).join("; "));
    }catch(e){}

    /* Saved clients directory (name + phone only; NIC/passport never sent to AI) */
    try{
      var cls = Array.isArray(S.clients) ? S.clients : [];
      if(cls.length){
        var names = cls.slice(0, 25).map(function(c){ return String(c.name || "").trim() + (c.phone ? " (" + c.phone + ")" : ""); }).filter(Boolean);
        if(names.length) parts.push("Saved clients (name, phone): " + names.join("; "));
      }
    }catch(e){}
    return parts.join("\n").slice(0, 7500);
  }
  function findClient(name){
    try{
      var low = String(name || "").trim().toLowerCase();
      if(!low) return null;
      var cls = Array.isArray(S.clients) ? S.clients : [];
      for(var i = 0; i < cls.length; i++) if(String(cls[i].name || "").trim().toLowerCase() === low) return cls[i];
      for(var j = 0; j < cls.length; j++) if(String(cls[j].name || "").trim().toLowerCase().indexOf(low) >= 0) return cls[j];
    }catch(e){}
    return null;
  }

  /* ---------- action cards ---------- */
  function actionTitle(a){
    var d = a.data || {};
    if(a.action === "open_tab") return "Open " + (TAB_LABELS[d.tab] || d.tab || "tab") + " tab";
    if(a.action === "prefill_invoice") return "Prefill Invoice form";
    if(a.action === "prefill_sale") return "Prefill Sale form";
    if(a.action === "prefill_tracker") return "Prefill Price Tracker";
    if(a.action === "prefill_fare_search") return "Fill Price Lookup form";
    if(a.action === "save_quote_to_files") return "Save note to Ticket Files";
    if(a.action === "whatsapp_draft") return "WhatsApp draft";
    return "Action";
  }
  function actionDetail(a){
    var d = a.data || {}, bits = [];
    if(a.action === "open_tab") bits.push(TAB_LABELS[d.tab] || d.tab || "");
    if(a.action === "prefill_invoice"){
      if(d.client) bits.push(d.client);
      if(d.pnr) bits.push("PNR " + d.pnr);
      if(d.from || d.to) bits.push((d.from || "?") + " → " + (d.to || "?"));
      if(d.date) bits.push(d.date);
      if(d.airline) bits.push(d.airline);
      if(d.price) bits.push("PKR " + d.price);
    }
    if(a.action === "prefill_sale"){
      if(d.client) bits.push(d.client);
      if(d.detail) bits.push(d.detail);
      if(d.sale) bits.push("sale PKR " + d.sale);
      if(d.cost) bits.push("cost PKR " + d.cost);
      if(d.date) bits.push(d.date);
    }
    if(a.action === "prefill_tracker"){
      if(d.from || d.to) bits.push((d.from || "?") + " → " + (d.to || "?"));
      if(d.departure) bits.push(d.departure);
      if(d.target) bits.push("target PKR " + d.target);
    }
    if(a.action === "prefill_fare_search"){
      if(d.from || d.to) bits.push((d.from || "?") + " → " + (d.to || "?"));
      if(d.date) bits.push(d.date);
      if(d.trip) bits.push(d.trip);
      if(d.return) bits.push("return " + d.return);
      if(d.adults) bits.push(d.adults + " adult(s)");
    }
    if(a.action === "save_quote_to_files"){
      bits.push(d.title || "Note");
      if(d.client) bits.push(d.client);
      if(d.pnr) bits.push("PNR " + d.pnr);
    }
    if(a.action === "whatsapp_draft"){
      if(d.phone) bits.push(d.phone);
      var t = String(d.text || "").replace(/\s+/g, " ");
      bits.push(t.length > 90 ? t.slice(0, 90) + "…" : t);
    }
    return bits.filter(Boolean).join(" · ");
  }
  function actionCard(msg, a){
    var card = document.createElement("div");
    card.className = "ab-bot-action";
    var head = document.createElement("div");
    head.className = "ab-bot-action-head";
    head.textContent = actionTitle(a);
    card.appendChild(head);
    var det = document.createElement("div");
    det.className = "ab-bot-action-det";
    det.textContent = actionDetail(a);
    card.appendChild(det);
    var row = document.createElement("div");
    row.className = "ab-bot-action-row";
    if(a.state === "done"){
      var ok = document.createElement("span");
      ok.className = "ab-bot-action-state";
      ok.textContent = "✓ Done";
      row.appendChild(ok);
    } else if(a.state === "cancelled"){
      var cc = document.createElement("span");
      cc.className = "ab-bot-action-state";
      cc.textContent = "Cancelled";
      row.appendChild(cc);
    } else {
      var bConf = document.createElement("button");
      bConf.type = "button";
      bConf.className = "btn primary small";
      bConf.textContent = a.state === "running" ? "Working…" : (a.state === "error" ? "Retry" : "Confirm");
      bConf.disabled = busy || a.state === "running";
      bConf.onclick = function(){ runAction(msg, a); };
      var bCan = document.createElement("button");
      bCan.type = "button";
      bCan.className = "btn small";
      bCan.textContent = "Cancel";
      bCan.disabled = busy || a.state === "running";
      bCan.onclick = function(){ a.state = "cancelled"; save(); render(); };
      row.appendChild(bConf); row.appendChild(bCan);
    }
    card.appendChild(row);
    return card;
  }
  function render(pending){
    msgsEl.innerHTML = "";
    messages.forEach(function(m){
      msgsEl.appendChild(bubble(m.role, m.content));
      if(m.role === "assistant" && Array.isArray(m.actions)){
        m.actions.forEach(function(a){ msgsEl.appendChild(actionCard(m, a)); });
      }
    });
    if(pending) msgsEl.appendChild(bubble("assistant", "…", "typing"));
    scrollEnd();
  }
  function setBusy(on){
    busy = !!on;
    if(sendBtn) sendBtn.disabled = busy;
    if(input) input.disabled = busy;
    if(statusEl) statusEl.textContent = busy ? "Thinking…" : "";
  }
  function openPanel(){
    panel.hidden = false;
    botBtn.setAttribute("aria-expanded", "true");
    botBtn.classList.add("open");
    render();
    setTimeout(function(){ try{ input.focus(); }catch(e){} }, 30);
  }
  function closePanel(){
    if(busy) return;
    panel.hidden = true;
    botBtn.setAttribute("aria-expanded", "false");
    botBtn.classList.remove("open");
  }
  function delay(ms){ return new Promise(function(res){ setTimeout(res, ms || 0); }); }

  /* ---------- action executor (only runs after user taps Confirm) ---------- */
  function setVal(id, v){
    var el = document.getElementById(id);
    if(!el) return false;
    if(el.type === "checkbox"){
      el.checked = (v === true || v === "true" || v === 1 || v === "1" || v === "yes");
    } else if(el.tagName === "SELECT"){
      var val = String(v == null ? "" : v);
      var has = false;
      for(var i = 0; i < el.options.length; i++) if(el.options[i].value === val) { has = true; break; }
      if(!has){
        var low = val.toLowerCase();
        for(var j = 0; j < el.options.length; j++){
          var ov = String(el.options[j].value || "").toLowerCase();
          var ot = String(el.options[j].textContent || "").toLowerCase();
          if(ov === low || ot === low || ot.indexOf(low) === 0 || (low && ov.indexOf(low) === 0)){ val = el.options[j].value; has = true; break; }
        }
      }
      if(has) el.value = val;
    } else {
      el.value = v == null ? "" : String(v);
    }
    try{ el.dispatchEvent(new Event("input", { bubbles:true })); }catch(e){}
    try{ el.dispatchEvent(new Event("change", { bubbles:true })); }catch(e){}
    return true;
  }
  function fillMapped(map, data, onlyKeys){
    var n = 0;
    Object.keys(data || {}).forEach(function(k){
      if(k === "tab") return;
      var id = map[k] || (/^(inv|tk|trk|fa)[A-Za-z0-9]+$/.test(k) ? k : "");
      if(!id) return;
      if(onlyKeys && onlyKeys.indexOf(id) < 0) return;
      if(setVal(id, data[k])) n++;
    });
    return n;
  }
  var INV_MAP = { doc:"invDoc", trip:"invTrip", airline:"invAir", air:"invAir", pnr:"invPnr", client:"invClient", name:"invClient", ticket:"invTk", tk:"invTk", nic:"invNic1", passport:"invNic1", from:"invFrom", to:"invTo", flightNo:"invFlightNo", flight:"invFlightNo", date:"invDate", time:"invTime", arrival:"invArr", arrivalTime:"invArr", seat:"invSeat1", retFrom:"invRetFrom", retTo:"invRetTo", retFlightNo:"invRetFlightNo", retDate:"invRetDate", retTime:"invRetTime", retArr:"invRetArr", retSeat:"invRetSeat1", price:"invPkg", paid:"invPaid", advance:"invPaid", bag:"invBag", hand:"invHand", bagRet:"invBagRet", hotel:"invHotel", nights:"invNights", makkahDist:"invMakkahDist", madinahDist:"invMadinahDist", childPrice:"invChildPrice", nr:"invNR", meal:"invMeal", tmp:"invTmp" };
  var SALE_MAP = { client:"tkClient", name:"tkClient", phone:"tkPhone", contact:"tkPhone", detail:"tkDetail", kind:"tkKind", type:"tkKind", date:"tkDate", cost:"tkCost", sale:"tkSale", paid:"tkPaid", status:"tkPaid", persons:"tkPersons", pax:"tkPersons", advance:"tkAdv", advDate:"tkAdvDate", comm:"tkComm", method:"tkPayMethod", prevRef:"tkPrevRef", prev:"tkPrev", adj:"tkAdj" };
  var TRK_MAP = { from:"trkFrom", origin:"trkFrom", to:"trkTo", destination:"trkTo", departure:"trkDate", date:"trkDate", trip:"trkTrip", return:"trkRet", ret:"trkRet", flight:"trkFlight", target:"trkTarget", adults:"trkAdults", cabin:"trkCabin", cls:"trkCabin", children:"trkChildren", lap:"trkLap", seat:"trkSeat", every:"trkEvery", until:"trkUntil" };
  var FARE_MAP = { from:"faFrom", origin:"faFrom", to:"faTo", destination:"faTo", date:"faDate", trip:"faTrip", return:"faRet", ret:"faRet", from2:"faFrom2", to2:"faTo2", date2:"faDate2", adults:"faAdults", children:"faChildren", lap:"faInfantsLap", seat:"faInfantsSeat", cls:"faClass", class:"faClass", airline:"faAirline", nonstop:"faNonStop", flex:"faFlex" };
  var TAB_IDS = ["tickets","exp","invoice","files","clients","bakaya","lookup","fares","tracker","pdftoword","month","dash","qarza","abbu","pA","pB","waseem","airids","settings"];

  async function runAction(msg, a){
    if(busy || !a || a.state === "running" || a.state === "done") return;
    if(typeof switchTab !== "function"){ a.state = "error"; render(); return; }
    a.state = "running"; render();
    var d = a.data || {};
    try{
      var out = "";
      if(a.action === "open_tab"){
        if(TAB_IDS.indexOf(d.tab) < 0) throw new Error("Unknown tab.");
        switchTab(d.tab);
        out = "Opened " + (TAB_LABELS[d.tab] || d.tab) + ".";
        closePanel();
      } else if(a.action === "prefill_invoice"){
        switchTab("invoice"); await delay(180);
        setVal("invDoc", d.doc || "ticket");
        setVal("invTrip", d.trip || "one");
        if(d.airline) setVal("invAir", String(d.airline).toUpperCase());
        fillMapped(INV_MAP, d, ["invPnr","invClient","invTk","invNic1","invFrom","invTo","invFlightNo","invDate","invTime","invArr","invSeat1","invRetFrom","invRetTo","invRetFlightNo","invRetDate","invRetTime","invRetArr","invRetSeat1","invPkg","invPaid","invBag","invHand","invBagRet","invHotel","invNights","invMakkahDist","invMadinahDist","invChildPrice","invNR","invMeal","invTmp"]);
        /* Saved client record se missing name/NIC auto-fill (NIC AI ko bheja nahi jata) */
        var cli = findClient(d.client || ((document.getElementById("invClient") || {}).value || ""));
        if(cli){
          if(!String(((document.getElementById("invClient") || {}).value || "").trim()) && cli.name) setVal("invClient", cli.name);
          if(cli.nic && !String(((document.getElementById("invNic1") || {}).value || "").trim())) setVal("invNic1", cli.nic);
        }
        try{ invDraftOff = false; refreshDateDisplays(document.getElementById("app")); invDraftSave(); }catch(e){}
        out = "Invoice form pre-filled — review the details and press Generate Invoice when ready.";
        closePanel();
      } else if(a.action === "prefill_sale"){
        switchTab("tickets"); await delay(180);
        fillMapped(SALE_MAP, d);
        var cli2 = findClient(d.client || ((document.getElementById("tkClient") || {}).value || ""));
        if(cli2){
          if(!String(((document.getElementById("tkClient") || {}).value || "").trim()) && cli2.name) setVal("tkClient", cli2.name);
          if(cli2.phone && !String(((document.getElementById("tkPhone") || {}).value || "").trim())) setVal("tkPhone", cli2.phone);
        }
        out = "Sale form pre-filled — review the details and press Add sale when ready.";
        closePanel();
      } else if(a.action === "prefill_tracker"){
        switchTab("tracker"); await delay(180);
        fillMapped(TRK_MAP, d);
        try{ if(typeof trkFormCapture === "function" && typeof TRK !== "undefined") TRK.form = trkFormCapture(); }catch(e){}
        out = "Price Tracker form pre-filled — review and press Start tracking when ready.";
        closePanel();
      } else if(a.action === "prefill_fare_search"){
        switchTab("fares"); await delay(180);
        if(typeof faCaptureForm !== "function" || typeof faApplyForm !== "function") throw new Error("Price Lookup form not found.");
        var cur = faCaptureForm();
        var f = Object.assign({}, cur, {
          from: d.from || cur.from, to: d.to || cur.to, date: d.date || cur.date,
          trip: d.trip || cur.trip, ret: (d.return || d.ret) || cur.ret,
          from2: d.from2 || cur.from2, to2: d.to2 || cur.to2, date2: d.date2 || cur.date2,
          adults: d.adults != null ? String(d.adults) : cur.adults,
          children: d.children != null ? String(d.children) : cur.children,
          lap: d.lap != null ? String(d.lap) : cur.lap,
          seat: d.seat != null ? String(d.seat) : cur.seat,
          cls: d.cls || d.class || cur.cls, airline: d.airline || cur.airline,
          nonstop: d.nonstop != null ? (d.nonstop === true || d.nonstop === "true" || d.nonstop === "1") : cur.nonstop,
          flex: d.flex != null ? (d.flex === true || d.flex === "true" || d.flex === "1") : cur.flex
        });
        faApplyForm(f);
        try{ if(typeof mezFormSave === "function") mezFormSave(); }catch(e){}
        out = "Price Lookup form filled — press “Meezab Air — live PKR fares” to search.";
        closePanel();
      } else if(a.action === "save_quote_to_files"){
        var title = String(d.title || "Fare quote").slice(0, 120);
        var text = String(d.text || d.note || "");
        if(!text.trim()) throw new Error("Note text is empty.");
        if(typeof fileAddLinkNote !== "function") throw new Error("Ticket Files is not ready.");
        var entry = fileAddLinkNote("note", title, "", text, d.client || "", d.pnr || "");
        try{
          if(typeof githubSyncConfigured === "function" && githubSyncConfigured() && typeof saveNow === "function") saveNow(function(){});
          else save();
        }catch(e){ try{ save(); }catch(e2){} }
        try{ if(typeof tgSend === "function") tgSend("Ticket Files note saved", title); }catch(e){}
        out = "Saved “" + title + "” to Ticket Files." + (entry ? "" : " (It may sync when GitHub sync is on.)");
      } else if(a.action === "whatsapp_draft"){
        var wtext = String(d.text || d.message || "");
        if(!wtext.trim()) throw new Error("Message text is empty.");
        var phone = String(d.phone || "").replace(/[^\d]/g, "");
        try{ if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(wtext).catch(function(){}); }catch(e){}
        var url = "https://wa.me/" + phone + "?text=" + encodeURIComponent(wtext);
        var w = null; try{ w = window.open(url, "_blank"); }catch(e){}
        out = (w ? "Opened WhatsApp with the draft" + (phone ? " for " + phone : "") : "Could not open WhatsApp automatically") + " — the message was also copied to the clipboard.";
        closePanel();
      } else {
        throw new Error("Unsupported action.");
      }
      a.state = "done"; a.result = out;
      messages.push({ role:"assistant", content: out });
      save(); render();
    }catch(e){
      a.state = "error";
      try{ render(); }catch(e2){}
      messages.push({ role:"assistant", content:"Could not complete the action: " + ((e && e.message) || e) });
      save(); render();
    }
  }

  function send(text){
    var msg = String(text || "").trim();
    if(!msg || busy) return;
    messages.push({ role:"user", content:msg.slice(0, 2000) });
    save(); render(true); setBusy(true);
    var hist = messages.slice(-16).filter(function(m){ return m.role === "user" || m.role === "assistant"; }).map(function(m){ return { role:m.role, content:m.content }; });
    var ctrl = null, timer = null;
    try{
      if(typeof AbortController !== "undefined"){
        ctrl = new AbortController();
        timer = setTimeout(function(){ try{ ctrl.abort(); }catch(e){} }, 75000);
      }
    }catch(e){}
    fetch(tgRelayUrl() + "/ai/chat", {
      method:"POST", headers:{ "Content-Type":"application/json" },
      body: JSON.stringify({ messages:hist, context:abAssistantContext() }), signal: ctrl ? ctrl.signal : undefined
    }).then(function(r){
      return r.text().then(function(t){
        var j = null; try{ j = JSON.parse(t); }catch(e){}
        if(!r.ok || !j || j.ok === false){
          var err = (j && j.error) || ("Assistant request failed (HTTP " + r.status + ").");
          if(r.status === 503 || /not configured|AI key/i.test(err))
            err = "AI assistant is not configured yet. Add an API key in Cloudflare Worker → Variables and Secrets (AI_GATEWAY_API_KEY for Vercel Token Pass, or DEEPSEEK_API_KEY / OPENAI_API_KEY / GEMINI_API_KEY), then try again.";
          throw new Error(err);
        }
        return j;
      });
    }).then(function(j){
      var acts = (j && Array.isArray(j.actions)) ? j.actions.slice(0, 3).filter(function(x){ return x && typeof x.action === "string"; }).map(function(x){ return { action:x.action, data:(x.data && typeof x.data === "object") ? x.data : {}, state:"pending" }; }) : [];
      var m = { role:"assistant", content:(j && j.reply) || "Sorry, I could not answer that." };
      if(acts.length) m.actions = acts;
      messages.push(m);
      save();
    }).catch(function(e){
      var out = (e && e.name === "AbortError") ? "Assistant took too long to answer. Please try again." : ((e && e.message) || "Connection failed — please try again.");
      messages.push({ role:"assistant", content: out });
      save();
    }).then(function(){
      if(timer) clearTimeout(timer);
      setBusy(false); render();
    });
  }

  load();
  render();

  botBtn.onclick = function(){ if(panel.hidden) openPanel(); else closePanel(); };
  if(closeBtn) closeBtn.onclick = closePanel;
  if(clearBtn) clearBtn.onclick = function(){
    if(busy) return;
    messages = [{ role:"assistant", content:GREETING }];
    save(); render();
    if(statusEl) statusEl.textContent = "";
    try{ input.focus(); }catch(e){}
  };
  form.onsubmit = function(e){
    if(e) e.preventDefault();
    var v = input.value;
    input.value = "";
    send(v);
  };
  document.addEventListener("keydown", function(e){
    if(e.key === "Escape" && !panel.hidden && !busy) closePanel();
  });
  /* Test/debug hooks (no secrets). */
  window.abAssistantActionSummary = actionTitle;
})();
