/* ---------- Flexible dates (v3.43) ----------
   "Meri dates flexible hain" tick ho to chuni hui tareekh ke 3 din aage peeche ki
   bhi search hoti he aur sab se sasti tareekh hari dikhti he. Meezab ek waqt mein
   ek hi tareekh deta he, is liye har tareekh ek alag (halki, 2 pages) search he.
   v4.07: patti side se scroll hoti he — kinare tak jaate hi us taraf ki aur
   tareekhein khud load (aur search) ho jati hain, hadd ±MEZ_FLEX_MAX din. */
var MEZ_FLEX_SPAN = 3;    /* shuru mein ±3 din */
var MEZ_FLEX_STEP = 3;    /* ek scroll / ‹ › par ±3 din aur */
var MEZ_FLEX_MAX = 14;    /* hadd — us se aage load nahi (har din ek search he) */
function mezFlexStay(p){
  if(p.trip_type !== "round" || !p.return_date) return 0;
  return Math.round((Date.parse(p.return_date) - Date.parse(p.departure_date)) / 86400000) || 0;
}
function mezFlexKey(p){
  /* Multi-city: route (legs ke airports) key ka hissa he, dates nahi — kyunki
     flexible dates mein poori trip ki saari dates ek sath shift hoti hein. */
  var multi = (p.trip_type === "multi" && Array.isArray(p.legs) && p.legs.length)
    ? p.legs.map(function(l){ return l.origin + ">" + l.destination; }).join(",") : "";
  return [p.origin, p.destination, p.trip_type || "oneway", mezFlexStay(p), multi, p.cabin_class || "",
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
function mezFlexDateOk(d, t){
  if(!d || d < t) return false;
  /* Worker ek saal se aage ki date accept nahi karta. */
  var max = invIsoAddDays(t || today(), 364);
  return !max || d <= max;
}
function mezFlexDates(date, span){
  var out = [], t = today(), s = (span == null) ? MEZ_FLEX_SPAN : span;
  for(var n = -s; n <= s; n++){
    var d = invIsoAddDays(date, n);
    if(mezFlexDateOk(d, t)) out.push(d);
  }
  return out;
}
/* Multi-city: base trip ke saare legs ki dates utne hi din shift karein
   (stay lengths/leg gaps waisi hi rehti hein). */
function mezFlexShiftLegs(F, date){
  if(!F || !F.base || F.base.trip_type !== "multi" || !Array.isArray(F.base.legs)) return null;
  var delta = Math.round((Date.parse(date) - Date.parse(F.base.departure_date)) / 86400000) || 0;
  return F.base.legs.map(function(l){
    return Object.assign({}, l, { date: invIsoAddDays(l.date, delta) });
  });
}
function mezFlexNewDay(F, date){
  return { date:date, ret:(F.base.trip_type === "round") ? invIsoAddDays(date, F.stay) : "",
    legs:mezFlexShiftLegs(F, date), state:"pending", cheapest:null, error:"" };
}
/* v4.07: patti ke kinare par pahunchein to us taraf ki aur tareekhein jodein
   (aur un ki search bhi shuru karein). Had ±MEZ_FLEX_MAX din — har naya din ek
   alag Meezab search he, is liye hadd rakhi he. */
function mezFlexExtend(dir){
  var F = MEZ.flex, added = 0, t = today();
  if(!F || F.stop || !dir) return 0;
  if(F.spanL == null) F.spanL = MEZ_FLEX_SPAN;
  if(F.spanR == null) F.spanR = MEZ_FLEX_SPAN;
  if(dir > 0){
    while(added < MEZ_FLEX_STEP && F.spanR < MEZ_FLEX_MAX){
      F.spanR++;
      var d = invIsoAddDays(F.base.departure_date, F.spanR);
      if(!mezFlexDateOk(d, t)){ F.spanR = MEZ_FLEX_MAX; break; }
      if(!mezFlexDay(F, d)){ F.days.push(mezFlexNewDay(F, d)); added++; }
    }
  }else{
    while(added < MEZ_FLEX_STEP && F.spanL < MEZ_FLEX_MAX){
      F.spanL++;
      var b = invIsoAddDays(F.base.departure_date, -F.spanL);
      /* Pichhli tareekhein guzar chuki hain — aage koi din nahi. */
      if(!mezFlexDateOk(b, t)){ F.spanL = MEZ_FLEX_MAX; break; }
      if(!mezFlexDay(F, b)){ F.days.unshift(mezFlexNewDay(F, b)); added++; }
    }
  }
  if(!added) return 0;
  F.busy = true;
  mezRenderFlex();
  mezFlexPump(F);
  return added;
}
function mezFlexPending(F){
  for(var i = 0; i < F.days.length; i++) if(F.days[i].state === "pending") return F.days[i];
  return null;
}
/* Ek tareekh ki search: sab se sasta fare pehle 2 pages mein hota he; non-stop
   filter worker par pages ke baad lagta he, is liye wahan poori search. */
function mezFlexFetchDay(F, day){
  var p = Object.assign({}, F.base, { departure_date:day.date });
  if(F.base.max_stops !== 0) p.pages = 2;
  if(day.ret) p.return_date = day.ret;
  if(day.legs) p.legs = day.legs.map(function(l){ return Object.assign({}, l); });
  return mezFetchSearch(p);
}
function mezFlexSettle(F){
  if(MEZ.flex !== F) return;
  /* Lanes khatam — koi bhi "searching" tareekh atki reh gayi ho to usay fail likhein. */
  F.days.forEach(function(d){
    if(d.state === "searching"){
      d.state = "err";
      d.error = F.budgetStop ? "aaj ki Meezab limit khatam" : "search rok di gayi";
    }
  });
  var pend = F.days.filter(function(d){ return d.state === "pending"; });
  if(pend.length && !F.stop) return mezFlexPump(F);
  pend.forEach(function(d){
    d.state = "err";
    d.error = F.budgetStop ? "aaj ki Meezab limit khatam" : "search rok di gayi";
  });
  F.busy = false;
  mezSyncStopBtn();
  mezRenderFlex();
}
/* Do "lane" — ek waqt mein do tareekhein (portal par bhi zyada bojh nahi). Naye
   din aate rahen to wohi lanes unhein utha leti hain (v4.07). */
function mezFlexPump(F){
  if(!F || MEZ.flex !== F || F.stop) return;
  if(F.lanes) return;
  F.lanes = 0;
  /* Stop (✕) in lanes ko bhi rok sake — har run ka apna abort signal. */
  mezAbortNew();
  F.busy = true;
  function lane(){
    F.lanes++;
    (async function(){
      try{
        while(true){
          if(MEZ.flex !== F || F.stop) return;
          var day = mezFlexPending(F);
          if(!day) return;
          day.state = "searching";
          mezRenderFlex();
          try{
            day.cheapest = mezCheapest(await mezFlexFetchDay(F, day));
            day.state = "ok"; day.error = "";
          }catch(e){
            if(MEZ.flex !== F) return;
            if(F.stop){ day.state = "err"; day.error = "search rok di gayi"; return; }
            /* Nayi search (kisi tareekh par tap) ne is request ko abort kar diya —
               tareekh bewajah "fail" na dikhe, ek dafa dobara (v4.07). */
            if(!day.retried && /abort|5 minute mein jawab nahi/i.test(String((e && e.message) || ""))){
              day.retried = 1;
              day.state = "pending";
              mezRenderFlex();
              continue;
            }
            day.state = "err";
            day.error = (e && e.message) || "search fail";
            /* Aaj ki limit khatam — baqi tareekhein na chalayein. */
            if(e && e.code === "budget"){ F.stop = true; F.budgetStop = true; }
          }
          mezRenderFlex();
        }
      }finally{
        F.lanes--;
        if(!F.lanes) mezFlexSettle(F);
      }
    })();
  }
  lane(); lane();
  mezSyncStopBtn();
}
/* v3.70: sirf ek fail tareekh dobara search karein — baqi tareekhon ki price aur
   list screen par waisi hi rahe. */
function mezFlexRetry(date){
  var F = MEZ.flex;
  if(!F || !date) return;
  var day = mezFlexDay(F, date);
  if(!day || day.state !== "err") return;
  day.state = "pending"; day.cheapest = null; day.error = "";
  /* Lanes chal rahi hon to wohi ise utha lengi. */
  if(F.lanes){ mezRenderFlex(); return; }
  F.stop = false; F.budgetStop = false;
  mezRenderFlex();
  mezFlexPump(F);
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
    pax:mezPaxFromPayload(payload), busy:true, stop:false, budgetStop:false, lanes:0,
    spanL:MEZ_FLEX_SPAN, spanR:MEZ_FLEX_SPAN, days:[] };
  F.days = mezFlexDates(payload.departure_date).map(function(d){ return mezFlexNewDay(F, d); });
  mezFlexNote(payload, j);
  mezRenderFlex();
  mezFlexPump(F);
}
function mezFlexLabel(iso){
  var m = String(iso||"").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(!m) return "";
  var wd = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getDay()];
  var mon = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][Number(m[2]) - 1];
  return wd + " " + Number(m[3]) + " " + mon;
}
/* ‹ › : pehle patti scroll karein, kinare par hon to us taraf ki tareekhein load karein. */
function mezFlexNav(dir){
  var F = MEZ.flex, host = document.getElementById("faMeezabFlex");
  if(!F || !host || !dir) return;
  var strip = host.querySelector("#mezFlexStrip");
  if(!strip) return;
  var step = Math.max(96, Math.round(strip.clientWidth * 0.7));
  var room = dir < 0 ? (strip.scrollLeft > 2) : (strip.scrollLeft < strip.scrollWidth - strip.clientWidth - 2);
  if(!room && (dir < 0 ? F.spanL : F.spanR) < MEZ_FLEX_MAX) mezFlexExtend(dir);
  strip = host.querySelector("#mezFlexStrip");
  if(!strip) return;
  strip.scrollLeft = Math.max(0, Math.min(strip.scrollLeft + dir * step,
    strip.scrollWidth - strip.clientWidth));
  mezFlexNavState(host);
}
/* Kinare par aur tareekhein mojood hain to arrow chalu, warna halka (disabled). */
function mezFlexNavState(host){
  var strip = host && host.querySelector("#mezFlexStrip");
  if(!strip) return;
  var F = MEZ.flex;
  var navs = host.querySelectorAll("[data-mez-flex-more]");
  for(var i = 0; i < navs.length; i++){
    var dir = Number(navs[i].getAttribute("data-mez-flex-more"));
    var span = F ? (dir < 0 ? (F.spanL || 0) : (F.spanR || 0)) : MEZ_FLEX_MAX;
    var room = dir < 0 ? (strip.scrollLeft > 2) : (strip.scrollLeft < strip.scrollWidth - strip.clientWidth - 2);
    navs[i].disabled = !room && span >= MEZ_FLEX_MAX;
    navs[i].setAttribute("aria-disabled", navs[i].disabled ? "true" : "false");
  }
}
/* Swipe / scroll se kinare par pahunchein to aage ki tareekhein load karein. */
function mezFlexScrollCheck(F, strip){
  if(MEZ.flex !== F || !strip) return;
  var host = document.getElementById("faMeezabFlex");
  /* Snap scrolling kinare tak pahunchne se pehle hi ruk jati he, is liye hadd
     poori tarah kinare ki bajaye thori pehle — screen ke paanchve hisse par. */
  var near = Math.max(40, Math.round(strip.clientWidth * 0.2));
  if(strip.scrollLeft >= strip.scrollWidth - strip.clientWidth - near && F.spanR < MEZ_FLEX_MAX) mezFlexExtend(1);
  else if(strip.scrollLeft <= near && F.spanL < MEZ_FLEX_MAX) mezFlexExtend(-1);
  mezFlexNavState(host);
}
function mezRenderFlex(){
  var host = document.getElementById("faMeezabFlex"); if(!host) return;
  var F = MEZ.flex;
  if(!F){ host.innerHTML = ""; return; }
  /* Patti har update par dobara banti he — scroll ki jagah yaad rakhein, warna
     list apne aap shuru mein kud jati he (v4.07). */
  var old = host.querySelector("#mezFlexStrip"), anchor = null;
  if(old){
    var kids = old.children, sl = old.scrollLeft;
    for(var a = 0; a < kids.length; a++){
      if(!kids[a].getAttribute || !kids[a].getAttribute("data-mez-flex")) continue;
      if(kids[a].offsetLeft + kids[a].offsetWidth > sl + 1){
        anchor = { date:kids[a].getAttribute("data-mez-flex"), off:kids[a].offsetLeft - sl };
        break;
      }
    }
  }
  var best = null;
  F.days.forEach(function(d){ if(d.cheapest != null && (best === null || d.cheapest < best)) best = d.cheapest; });
  var isMulti = F.base.trip_type === "multi" && Array.isArray(F.base.legs) && F.base.legs.length > 1;
  var flexTitle = isMulti && typeof mezLegsRoute === "function"
    ? mezLegsRoute(F.base.legs)
    : (F.base.origin + ' → ' + F.base.destination);
  var h = '<div class="card" id="mezFlexCard"><div style="font-weight:600; font-size:13px;">Flexible dates — '
    + esc(flexTitle)
    + (F.stay ? ' · ' + F.stay + ' din ka safar' : (isMulti ? ' · poori trip shift hoti he' : '')) + '</div>'
    + '<div class="mez-flex-wrap">'
    + '<button type="button" class="mez-flex-nav" data-mez-flex-more="-1" aria-label="Pichhli tareekhein">‹</button>'
    + '<div class="mez-flex" id="mezFlexStrip">';
  F.days.forEach(function(d){
    var price;
    if(d.cheapest != null) price = esc(faMoney(mezComm() > 0 ? mezSellAmount(d.cheapest, F.pax) : d.cheapest, "PKR"));
    else if(d.state === "ok") price = "fare nahi";
    else if(d.state === "err") price = "fail";
    else price = "…";
    var tip = [];
    if(d.legs) tip.push(d.legs.map(function(l){ return l.origin + '→' + l.destination + ' ' + dmy(l.date); }).join(' · '));
    if(d.error) tip.push(d.error);
    h += '<button type="button" class="mez-flex-day' + (best !== null && d.cheapest === best ? ' best' : '')
      + (d.date === F.sel ? ' sel' : '') + '" data-mez-flex="' + esc(d.date) + '"'
      + (tip.length ? ' title="' + esc(tip.join(' — ')) + '"' : '') + '>' + esc(mezFlexLabel(d.date))
      + (d.ret ? '<small>– ' + esc(mezFlexLabel(d.ret)) + '</small>'
        : (d.legs && d.legs.length > 1 ? '<small>' + d.legs.length + ' legs</small>' : ''))
      + '<b>' + price + '</b></button>';
  });
  var failed = F.days.filter(function(d){ return d.state === "err"; });
  h += '</div>'
    + '<button type="button" class="mez-flex-nav" data-mez-flex-more="1" aria-label="Aage ki tareekhein">›</button>'
    + '</div>';
  if(F.busy) h += '<div style="margin-top:8px;"><button type="button" class="btn small mez-stop" id="mezFlexStop" aria-label="Stop flexible dates search">Stop flexible dates</button></div>';
  if(failed.length && !F.busy) h += '<div class="hint" style="margin-top:6px; color:var(--red); font-weight:600;">'
    + failed.length + ' tareekh ki search nahi ho saki: ' + esc(failed[0].error) + '</div>'
    + '<div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:6px;">'
    + failed.map(function(d){ return '<button type="button" class="btn small" data-mez-flex-retry="' + esc(d.date) + '" style="margin-top:0;">↻ ' + esc(mezFlexLabel(d.date)) + ' dobara</button>'; }).join("")
    + '</div>';
  var atEnd = F.spanL >= MEZ_FLEX_MAX && F.spanR >= MEZ_FLEX_MAX;
  h += '<div class="hint" style="margin-top:6px;">'
    + (F.busy ? 'Baqi tareekhein search ho rahi hain… ' : '')
    + 'Hari tareekh sab se sasti he. Kisi tareekh par tap karein to us din ki poori fare list khul jayegi.'
    + (isMulti ? ' Multi-city mein saari legs ki dates ek sath (utne hi din) shift hoti hein.' : '')
    + ' Patti ko side se (ya ‹ › se) scroll karein — us taraf ki aur tareekhein khud load ho jati hein'
    + ' (har nayi tareekh ek Meezab search he)'
    + (atEnd ? '. Aage ki hadd ±' + MEZ_FLEX_MAX + ' din tak he' : '') + '.</div></div>';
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
      if(day.legs && day.legs.length > 1){
        var legIds = ["faDate", "faDate2", "faDate3", "faDate4", "faDate5"];
        for(var li = 0; li < day.legs.length; li++){
          if(legIds[li]) set(legIds[li], day.legs[li].date);
        }
      }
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
  var navs = host.querySelectorAll("[data-mez-flex-more]");
  for(var n = 0; n < navs.length; n++){
    navs[n].onclick = function(){ mezFlexNav(Number(this.getAttribute("data-mez-flex-more")) || 0); };
  }
  var strip = host.querySelector("#mezFlexStrip");
  if(strip){
    strip.onscroll = function(){
      if(MEZ.flexScrollT) clearTimeout(MEZ.flexScrollT);
      var el = this;
      MEZ.flexScrollT = setTimeout(function(){ mezFlexScrollCheck(F, el); }, 160);
    };
    /* Pehli dafa chuni hui tareekh ke beech mein; baad mein wohi din jahan tha. */
    var keep = anchor ? strip.querySelector('[data-mez-flex="' + anchor.date + '"]')
      : strip.querySelector('[data-mez-flex="' + F.sel + '"]');
    if(keep){
      var left = anchor ? (keep.offsetLeft - anchor.off)
        : (keep.offsetLeft - Math.round((strip.clientWidth - keep.offsetWidth) / 2));
      strip.scrollLeft = Math.max(0, Math.min(left, strip.scrollWidth - strip.clientWidth));
    }
  }
  mezFlexNavState(host);
}
