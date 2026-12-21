/* ---------- Flexible dates (v3.43) ----------
   "Meri dates flexible hain" tick ho to chuni hui tareekh ke 3 din aage peeche ki
   bhi search hoti he aur sab se sasti tareekh hari dikhti he. Meezab ek waqt mein
   ek hi tareekh deta he, is liye har tareekh ek alag (halki, 2 pages) search he. */
var MEZ_FLEX_SPAN = 3;
function mezFlexStay(p){
  if(p.trip_type !== "round" || !p.return_date) return 0;
  return Math.round((Date.parse(p.return_date) - Date.parse(p.departure_date)) / 86400000) || 0;
}
function mezFlexKey(p){
  return [p.origin, p.destination, p.trip_type || "oneway", mezFlexStay(p), p.cabin_class || "",
    p.adults || 1, p.children || 0, p.infants_on_lap || 0, p.infants_in_seat || 0,
    p.max_stops === 0 ? "ns" : "", p.airline || ""].join("|");
}
function mezCheapest(j){
  var fares = (j && Array.isArray(j.fares)) ? j.fares : [];
  var best = null;
  fares.forEach(function(f){ var a = Number(f.amount); if(a > 0 && (best === null || a < best)) best = a; });
  return best;
}
function mezFlexDay(F, date){
  for(var i = 0; i < F.days.length; i++) if(F.days[i].date === date) return F.days[i];
  return null;
}
/* Poori search (ya refresh) ka nateeja patti ki usi tareekh par likh dein. */
function mezFlexNote(payload, j){
  var F = MEZ.flex;
  if(!F || !payload || F.key !== mezFlexKey(payload)) return;
  var day = mezFlexDay(F, payload.departure_date);
  if(!day) return;
  day.state = "ok"; day.error = "";
  day.cheapest = mezCheapest(j);
  mezRenderFlex();
}
function mezFlexDates(date){
  var out = [], t = today();
  for(var n = -MEZ_FLEX_SPAN; n <= MEZ_FLEX_SPAN; n++){
    var d = invIsoAddDays(date, n);
    if(d && d >= t) out.push(d);
  }
  return out;
}
/* v3.70: sirf ek fail tareekh dobara search karein — baqi tareekhon ki price aur
   list screen par waisi hi rahe. Naya jawab aaye to sirf us din ka cheapest badle. */
function mezFlexRetry(date){
  var F = MEZ.flex;
  if(!F || F.busy || !date) return;
  var day = mezFlexDay(F, date);
  if(!day || day.state !== "err") return;
  var p = Object.assign({}, F.base, { departure_date:date });
  if(F.base.max_stops !== 0) p.pages = 2;
  if(day.ret) p.return_date = day.ret;
  day.state = "searching";
  mezAbortNew();
  mezRenderFlex();
  mezFetchSearch(p).then(function(r){
    if(MEZ.flex !== F) return;
    day.cheapest = mezCheapest(r);
    day.state = "ok"; day.error = "";
    mezRenderFlex();
  }, function(e){
    if(MEZ.flex !== F) return;
    day.state = "err";
    day.error = (e && e.message) || "search fail";
    mezRenderFlex();
  });
}
function mezFlexStart(payload, j){
  var key = mezFlexKey(payload), old = MEZ.flex;
  /* Patti ki kisi tareekh par tap — wohi patti rahe, sirf nishan badle. */
  if(old && old.key === key && mezFlexDay(old, payload.departure_date)){
    old.sel = payload.departure_date;
    mezFlexNote(payload, j);
    mezRenderFlex();
    return;
  }
  var stay = mezFlexStay(payload);
  var F = MEZ.flex = { key:key, base:Object.assign({}, payload), stay:stay, sel:payload.departure_date,
    pax:mezPaxFromPayload(payload), busy:true, stop:false,
    days:mezFlexDates(payload.departure_date).map(function(d){
      return { date:d, ret:(payload.trip_type === "round") ? invIsoAddDays(d, stay) : "",
        state:"pending", cheapest:null, error:"" };
    }) };
  mezFlexNote(payload, j);
  var todo = F.days.filter(function(d){ return d.state === "pending"; });
  var next = 0;
  mezAbortNew();
  async function lane(){
    while(true){
      if(MEZ.flex !== F || F.stop) return;
      var day = todo[next++];
      if(!day) return;
      day.state = "searching";
      mezRenderFlex();
      try{
        var p = Object.assign({}, F.base, { departure_date:day.date });
        /* Sab se sasta fare pehle 2 pages mein hota he; non-stop filter worker par
           pages ke baad lagta he, is liye wahan poori search. */
        if(F.base.max_stops !== 0) p.pages = 2;
        if(day.ret) p.return_date = day.ret;
        var r = await mezFetchSearch(p);
        if(MEZ.flex !== F || F.stop) return;
        day.cheapest = mezCheapest(r);
        day.state = "ok";
      }catch(e){
        if(MEZ.flex !== F || F.stop) return;
        day.state = "err";
        day.error = (e && e.message) || "search fail";
        if(e && e.code === "budget") F.stop = true;   // aaj ki limit khatam — baqi na chalayein
      }
      mezRenderFlex();
    }
  }
  mezSyncStopBtn();
  mezRenderFlex();
  Promise.all([lane(), lane()]).then(function(){
    if(MEZ.flex !== F || F.stop) return;
    F.busy = false;
    F.days.forEach(function(d){ if(d.state === "pending"){ d.state = "err"; d.error = "aaj ki Meezab limit khatam"; } });
    mezSyncStopBtn();
    mezRenderFlex();
  });
}
function mezFlexLabel(iso){
  var m = String(iso||"").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(!m) return "";
  var wd = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getDay()];
  var mon = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][Number(m[2]) - 1];
  return wd + " " + Number(m[3]) + " " + mon;
}
function mezRenderFlex(){
  var host = document.getElementById("faMeezabFlex"); if(!host) return;
  var F = MEZ.flex;
  if(!F){ host.innerHTML = ""; return; }
  var best = null;
  F.days.forEach(function(d){ if(d.cheapest != null && (best === null || d.cheapest < best)) best = d.cheapest; });
  var h = '<div class="card" id="mezFlexCard"><div style="font-weight:700; font-size:13px;">Flexible dates — '
    + esc(F.base.origin) + ' → ' + esc(F.base.destination)
    + (F.stay ? ' · ' + F.stay + ' din ka safar' : '') + '</div><div class="mez-flex">';
  F.days.forEach(function(d){
    var price;
    if(d.cheapest != null) price = esc(faMoney(mezComm() > 0 ? mezSellAmount(d.cheapest, F.pax) : d.cheapest, "PKR"));
    else if(d.state === "ok") price = "fare nahi";
    else if(d.state === "err") price = "fail";
    else price = "…";
    h += '<button type="button" class="mez-flex-day' + (best !== null && d.cheapest === best ? ' best' : '')
      + (d.date === F.sel ? ' sel' : '') + '" data-mez-flex="' + esc(d.date) + '"'
      + (d.error ? ' title="' + esc(d.error) + '"' : '') + '>' + esc(mezFlexLabel(d.date))
      + (d.ret ? '<small>– ' + esc(mezFlexLabel(d.ret)) + '</small>' : '')
      + '<b>' + price + '</b></button>';
  });
  var failed = F.days.filter(function(d){ return d.state === "err"; });
  h += '</div>';
  if(F.busy) h += '<div style="margin-top:8px;"><button type="button" class="btn small mez-stop" id="mezFlexStop" aria-label="Stop flexible dates search">Stop flexible dates</button></div>';
  if(failed.length && !F.busy) h += '<div class="hint" style="margin-top:6px; color:var(--red); font-weight:600;">'
    + failed.length + ' tareekh ki search nahi ho saki: ' + esc(failed[0].error) + '</div>'
    + '<div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:6px;">'
    + failed.map(function(d){ return '<button type="button" class="btn small" data-mez-flex-retry="' + esc(d.date) + '" style="margin-top:0;">↻ ' + esc(mezFlexLabel(d.date)) + ' dobara</button>'; }).join("")
    + '</div>';
  h += '<div class="hint" style="margin-top:6px;">'
    + (F.busy ? 'Baqi tareekhein search ho rahi hain… ' : '')
    + 'Hari tareekh sab se sasti he. Kisi tareekh par tap karein to us din ki poori fare list khul jayegi.</div></div>';
  host.innerHTML = h;
  var btns = host.querySelectorAll("[data-mez-flex]");
  for(var i = 0; i < btns.length; i++){
    btns[i].onclick = function(){
      var F2 = MEZ.flex; if(!F2 || MEZ.busy) return;
      var day = mezFlexDay(F2, this.getAttribute("data-mez-flex"));
      if(!day || day.date === F2.sel) return;
      var set = function(id, v){
        var el = document.getElementById(id); if(!el) return;
        el.value = v;
        try{ syncDateDisplay(el); }catch(e){}
      };
      set("faDate", day.date);
      if(day.ret) set("faRet", day.ret);
      meezabLookup();
    };
  }
  var fstop = host.querySelector("#mezFlexStop");
  if(fstop) fstop.onclick = function(){ mezStopSearch(); };
  var rbtns = host.querySelectorAll("[data-mez-flex-retry]");
  for(var k = 0; k < rbtns.length; k++){
    rbtns[k].onclick = function(e){
      if(e){ e.stopPropagation(); }
      mezFlexRetry(this.getAttribute("data-mez-flex-retry"));
    };
  }
}
