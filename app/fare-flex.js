/* ---------- Flexible dates (v3.43, v4.34 per-leg strips) ----------
   "Meri dates flexible hain" tick ho to chuni hui tareekh ke aage peeche ki
   bhi search hoti he aur sab se sasti tareekh hari dikhti he. Meezab ek waqt mein
   ek hi tareekh deta he, is liye har tareekh ek alag (halki, 2 pages) search he.
   v4.07: patti side se scroll hoti he — kinare tak jaate hi us taraf ki aur
   tareekhein khud load (aur search) ho jati hain, hadd ±MEZ_FLEX_MAX din.
   v4.34: har leg/date ki apni patti:
     - one-way: Departure
     - round trip: Going + Return (dono dates alag alag, stay fixed nahi)
     - multi-city: har leg ki apni patti (Leg 1, Leg 2, ...)
   Kisi ek patti ki date badalne par baqi dates wahi rehti hain aur poori
   trip ka naya fare aa jata he — user khud apna combo chunta he. */
var MEZ_FLEX_SPAN = 3;    /* one-way: shuru mein ±3 din */
var MEZ_FLEX_SPAN_MULTI = 2; /* round / multi: ±2 din (warna search budget jaldi khatam) */
var MEZ_FLEX_STEP = 3;    /* ek scroll / ‹ › par ±3 din aur */
var MEZ_FLEX_MAX = 14;    /* hadd — us se aage load nahi (har din ek search he) */
var MEZ_FLEX_AUTO_RETRY = 2; /* fail hui date kitni dafa khud dobara try ho (v4.36) */
function mezFlexStay(p){
  if(p.trip_type !== "round" || !p.return_date) return 0;
  return Math.round((Date.parse(p.return_date) - Date.parse(p.departure_date)) / 86400000) || 0;
}
function mezFlexKey(p){
  /* Dates key ka hissa nahi — flexible patti dates badalne par wahi rehti he.
     Multi-city mein legs ke airports (route) key ka hissa hain. */
  var multi = (p.trip_type === "multi" && Array.isArray(p.legs) && p.legs.length)
    ? p.legs.map(function(l){ return l.origin + ">" + l.destination; }).join(",") : "";
  return [p.origin, p.destination, p.trip_type || "oneway", multi, p.cabin_class || "",
    p.adults || 1, p.children || 0, p.infants_on_lap || 0, p.infants_in_seat || 0,
    p.max_stops === 0 ? "ns" : "", p.airline || ""].join("|");
}
function mezCheapest(j){
  var fares = (j && Array.isArray(j.fares)) ? j.fares : [];
  var best = null;
  fares.forEach(function(f){ var a = Number(f.amount); if(a > 0 && (best === null || a < best)) best = a; });
  return best;
}
/* Patti ke strips: kaunsi date kaunsi strip mein badalti he. */
function mezFlexStripsFor(p){
  if(p.trip_type === "multi" && Array.isArray(p.legs) && p.legs.length){
    return p.legs.map(function(l, i){
      return { kind:"leg", index:i, label:"Leg " + (i + 1) + " — " + l.origin + " → " + l.destination, sel:l.date };
    });
  }
  if(p.trip_type === "round" && p.return_date){
    return [
      { kind:"dep", label:"Going — " + p.origin + " → " + p.destination, sel:p.departure_date },
      { kind:"ret", label:"Return — " + p.destination + " → " + p.origin, sel:p.return_date }
    ];
  }
  return [{ kind:"dep", label:p.origin + " → " + p.destination, sel:p.departure_date }];
}
/* Ek strip ki date payload par lagayein (baqi dates waisi hi). */
function mezFlexApply(p, strip, date){
  var out = Object.assign({}, p);
  if(strip.kind === "dep"){ out.departure_date = date; }
  else if(strip.kind === "ret"){ out.return_date = date; }
  else if(strip.kind === "leg"){
    out.legs = (p.legs || []).map(function(l, i){
      return (i === strip.index) ? Object.assign({}, l, { date:date }) : Object.assign({}, l);
    });
    if(out.legs[0] && out.legs[0].date) out.departure_date = out.legs[0].date;
  }
  return out;
}
function mezFlexCloneBase(p){
  var b = Object.assign({}, p);
  if(Array.isArray(p.legs)) b.legs = p.legs.map(function(l){ return Object.assign({}, l); });
  return b;
}
function mezFlexDateOk(d, t){
  if(!d || d < t) return false;
  /* Worker ek saal se aage ki date accept nahi karta. */
  var max = invIsoAddDays(t || today(), 364);
  return !max || d <= max;
}
/* Ek strip ki date ki hadd: aaj se le kar ek saal, aur baqi legs/dates ke sath tarteeb. */
function mezFlexBounds(F, strip){
  var t = today(), max = invIsoAddDays(t, 364), lo = t, hi = max, b = F.base;
  if(strip.kind === "dep" && b.trip_type === "round" && b.return_date) hi = b.return_date;
  else if(strip.kind === "ret" && b.departure_date) lo = b.departure_date;
  else if(strip.kind === "leg" && Array.isArray(b.legs)){
    if(strip.index > 0 && b.legs[strip.index - 1]) lo = b.legs[strip.index - 1].date || t;
    if(strip.index < b.legs.length - 1 && b.legs[strip.index + 1]) hi = b.legs[strip.index + 1].date || max;
  }
  if(lo < t) lo = t;
  if(hi > max) hi = max;
  return { lo:lo, hi:hi };
}
function mezFlexDayValid(F, si, date){
  var strip = F.strips[si];
  if(!strip || !date) return false;
  var b = mezFlexBounds(F, strip);
  return mezFlexDateOk(date) && date >= b.lo && date <= b.hi;
}
function mezFlexDay(F, si, date){
  var strip = F && F.strips && F.strips[si];
  if(!strip) return null;
  for(var i = 0; i < strip.days.length; i++) if(strip.days[i].date === date) return strip.days[i];
  return null;
}
function mezFlexHasDate(F, date){
  return !!(F && F.strips && F.strips[0] && mezFlexDay(F, 0, date));
}
/* Poori search (ya refresh) ka nateeja har strip ke chune hue din par likh dein
   — base combo mein saari selected dates shamil hoti hain. */
function mezFlexNote(payload, j){
  var F = MEZ.flex;
  if(!F || !payload || F.key !== mezFlexKey(payload)) return;
  var price = mezCheapest(j);
  F.strips.forEach(function(strip, si){
    var day = mezFlexDay(F, si, strip.sel);
    if(!day) return;
    day.state = "ok"; day.error = "";
    day.cheapest = price;
  });
  mezRenderFlex();
}
function mezFlexSpan(F){
  return F.base.trip_type === "oneway" ? MEZ_FLEX_SPAN : MEZ_FLEX_SPAN_MULTI;
}
function mezFlexNewDay(F, strip, date){
  return { date:date, state:"pending", cheapest:null, error:"", autoTries:0 };
}
function mezFlexBuildDays(F, si, span){
  var strip = F.strips[si], s = (span == null) ? mezFlexSpan(F) : span, out = [];
  strip.spanL = s; strip.spanR = s;
  for(var n = -s; n <= s; n++){
    var d = invIsoAddDays(strip.sel, n);
    if(!mezFlexDayValid(F, si, d)) continue;
    out.push(mezFlexNewDay(F, strip, d));
  }
  strip.days = out;
}
function mezFlexDates(date, span){
  var out = [], t = today(), s = (span == null) ? MEZ_FLEX_SPAN : span;
  for(var n = -s; n <= s; n++){
    var d = invIsoAddDays(date, n);
    if(mezFlexDateOk(d, t)) out.push(d);
  }
  return out;
}
/* v4.07: patti ke kinare par pahunchein to us taraf ki aur tareekhein jodein
   (aur un ki search bhi shuru karein). Hadd ±MEZ_FLEX_MAX din. */
function mezFlexExtend(si, dir){
  var F = MEZ.flex, strip = F && F.strips && F.strips[si], added = 0, t = today();
  if(!F || !strip || F.stop || !dir) return 0;
  if(strip.spanL == null) strip.spanL = mezFlexSpan(F);
  if(strip.spanR == null) strip.spanR = mezFlexSpan(F);
  var bounds = mezFlexBounds(F, strip);
  if(dir > 0){
    while(added < MEZ_FLEX_STEP && strip.spanR < MEZ_FLEX_MAX){
      strip.spanR++;
      var d = invIsoAddDays(strip.sel, strip.spanR);
      if(!mezFlexDateOk(d, t) || d > bounds.hi){ strip.spanR = MEZ_FLEX_MAX; break; }
      if(d < bounds.lo) continue;
      if(!mezFlexDay(F, si, d)){ strip.days.push(mezFlexNewDay(F, strip, d)); added++; }
    }
  }else{
    while(added < MEZ_FLEX_STEP && strip.spanL < MEZ_FLEX_MAX){
      strip.spanL++;
      var b = invIsoAddDays(strip.sel, -strip.spanL);
      if(!mezFlexDateOk(b, t) || b < bounds.lo){ strip.spanL = MEZ_FLEX_MAX; break; }
      if(b > bounds.hi) continue;
      if(!mezFlexDay(F, si, b)){ strip.days.unshift(mezFlexNewDay(F, strip, b)); added++; }
    }
  }
  if(!added) return 0;
  F.busy = true;
  mezRenderFlex();
  mezFlexPump(F);
  return added;
}
function mezFlexPending(F){
  for(var si = 0; si < F.strips.length; si++){
    var strip = F.strips[si];
    for(var i = 0; i < strip.days.length; i++){
      var d = strip.days[i];
      if(!mezFlexDayValid(F, si, d.date)) continue;
      if(d.state === "pending") return { si:si, day:d };
    }
  }
  return null;
}
/* Ek date ki search: base trip mein sirf is strip ki date badalti he.
   Sab se sasta fare pehle 2 pages mein hota he; non-stop filter worker par
   pages ke baad lagta he, is liye wahan poori search. */
function mezFlexFetchDay(F, si, day){
  var strip = F.strips[si];
  var p = mezFlexApply(F.base, strip, day.date);
  /* v4.35: flex ki har date halki search — sirf pehla page (40 sab se saste
     fares, price ke hisab se sorted). Multi-city / round trip ki 2-page ya
     poori search worker ka memory/bojh tor deti thi aur "Failed to fetch"
     aata tha. Non-stop filter ko poora result chahiye, is liye wahan purani
     (bhari) search hi rehti he. */
  if(F.base.max_stops !== 0){ p.pages = 1; p.light = true; }
  return mezFetchSearch(p);
}
function mezFlexSettle(F){
  if(MEZ.flex !== F) return;
  /* Lanes khatam — koi bhi "searching" tareekh atki reh gayi ho to usay fail likhein. */
  F.strips.forEach(function(strip, si){
    strip.days.forEach(function(d){
      if(!mezFlexDayValid(F, si, d.date)){ d.state = "off"; return; }
      if(d.state === "searching"){
        d.state = "err";
        d.error = F.budgetStop ? "aaj ki Meezab limit khatam" : "search rok di gayi";
      }
    });
  });
  var pend = mezFlexPending(F);
  if(pend && !F.stop) return mezFlexPump(F);
  F.strips.forEach(function(strip){
    strip.days.forEach(function(d){
      if(d.state === "pending"){
        d.state = "err";
        d.error = F.budgetStop ? "aaj ki Meezab limit khatam" : "search rok di gayi";
      }
    });
  });
  F.busy = false;
  mezSyncStopBtn();
  mezRenderFlex();
}
/* Do "lane" — ek waqt mein do tareekhein (portal par bhi zyada bojh nahi). */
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
          var pend = mezFlexPending(F);
          if(!pend) return;
          var day = pend.day, si = pend.si;
          day.state = "searching";
          mezRenderFlex();
          try{
            day.cheapest = mezCheapest(await mezFlexFetchDay(F, si, day));
            day.state = "ok"; day.error = "";
          }catch(e){
            if(MEZ.flex !== F) return;
            if(F.stop){ day.state = "err"; day.error = "search rok di gayi"; return; }
            /* Nayi search (kisi tareekh par tap) ne is request ko abort kar di —
               tareekh bewajah "fail" na dikhe, ek dafa dobara (v4.07). */
            if(!day.retried && /abort|5 minute mein jawab nahi/i.test(String((e && e.message) || ""))){
              day.retried = 1;
              day.state = "pending";
              mezRenderFlex();
              continue;
            }
            /* v4.36: fail hui date khud dobara try ho — network/worker ki
               aarzi fail par 2s, phir 4s ruk kar (max 2 auto retries).
               Budget khatam, stop, ya validation wali ghalti retry nahi hoti. */
            var msg = (e && e.message) || "search fail";
            var permanent = /valid future date|tarteeb|alag hone|chahiye|invalid|budget|limit/i.test(msg);
            if(!permanent && !F.stop && (day.autoTries || 0) < MEZ_FLEX_AUTO_RETRY){
              day.autoTries = (day.autoTries || 0) + 1;
              day.state = "pending"; day.cheapest = null; day.error = "";
              mezRenderFlex();
              await new Promise(function(res){ setTimeout(res, 2000 * day.autoTries); });
              continue;
            }
            day.state = "err";
            day.error = msg;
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
/* Sirf ek fail tareekh dobara search karein. */
function mezFlexRetry(si, date){
  var F = MEZ.flex;
  if(!F || !date || !F.strips[si]) return;
  var day = mezFlexDay(F, si, date);
  if(!day || day.state !== "err") return;
  day.state = "pending"; day.cheapest = null; day.error = ""; day.autoTries = 0;
  if(F.lanes){ mezRenderFlex(); return; }
  F.stop = false; F.budgetStop = false;
  mezRenderFlex();
  mezFlexPump(F);
}
function mezFlexStart(payload, j){
  var key = mezFlexKey(payload), old = MEZ.flex;
  if(old && old.key === key){
    var cur = mezFlexStripsFor(payload), changed = -1;
    for(var i = 0; i < old.strips.length; i++){
      if(cur[i] && cur[i].sel !== old.strips[i].sel){ changed = i; break; }
    }
    old.base = mezFlexCloneBase(payload);
    if(changed < 0){
      /* Wahi combo dobara (refresh) — sirf selected days ka fare update. */
      mezFlexNote(payload, j);
      mezRenderFlex();
      return;
    }
    var strip = old.strips[changed];
    strip.sel = cur[changed].sel;
    if(!mezFlexDay(old, changed, strip.sel)) mezFlexBuildDays(old, changed);
    /* Pichhli search ke abort se "rok di gayi" wali days dobara pending. */
    strip.days.forEach(function(d){
      if(d.state === "searching" || (d.state === "err" && d.error === "search rok di gayi")){
        d.state = "pending"; d.cheapest = null; d.error = ""; d.retried = 0;
      }
    });
    /* Baqi strips ki prices purane combo ki hain — unhein dobara search karein.
       Chuni hui strip valid rehti he (baqi dates wahi hain). */
    old.strips.forEach(function(s, si){
      if(si === changed) return;
      s.days.forEach(function(d){
        if(d.date !== s.sel){ d.state = "pending"; d.cheapest = null; d.error = ""; d.retried = 0; }
      });
    });
    old.busy = true; old.stop = false; old.budgetStop = false;
    mezFlexNote(payload, j);
    mezRenderFlex();
    mezFlexPump(old);
    return;
  }
  var base = mezFlexCloneBase(payload);
  var strips = mezFlexStripsFor(base).map(function(s){
    return { kind:s.kind, index:s.index, label:s.label, sel:s.sel, spanL:0, spanR:0, days:[] };
  });
  var F = MEZ.flex = { key:key, base:base, pax:mezPaxFromPayload(payload), busy:true, stop:false,
    budgetStop:false, lanes:0, strips:strips };
  for(var si = 0; si < strips.length; si++) mezFlexBuildDays(F, si);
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
function mezFlexNav(si, dir){
  var F = MEZ.flex, host = document.getElementById("faMeezabFlex");
  if(!F || !host || !dir || !F.strips[si]) return;
  var stripEl = host.querySelector('[data-mez-flex-strip="' + si + '"]');
  if(!stripEl) return;
  var step = Math.max(96, Math.round(stripEl.clientWidth * 0.7));
  var room = dir < 0 ? (stripEl.scrollLeft > 2) : (stripEl.scrollLeft < stripEl.scrollWidth - stripEl.clientWidth - 2);
  var spans = F.strips[si];
  if(!room && (dir < 0 ? spans.spanL : spans.spanR) < MEZ_FLEX_MAX) mezFlexExtend(si, dir);
  stripEl = host.querySelector('[data-mez-flex-strip="' + si + '"]');
  if(!stripEl) return;
  stripEl.scrollLeft = Math.max(0, Math.min(stripEl.scrollLeft + dir * step,
    stripEl.scrollWidth - stripEl.clientWidth));
  mezFlexNavState(host, si);
}
/* Kinare par aur tareekhein mojood hain to arrow chalu, warna halka (disabled). */
function mezFlexNavState(host, si){
  if(!host) return;
  var F = MEZ.flex, stripEl = host.querySelector('[data-mez-flex-strip="' + si + '"]');
  if(!stripEl) return;
  var navs = host.querySelectorAll('[data-mez-flex-more][data-mez-strip="' + si + '"]');
  for(var i = 0; i < navs.length; i++){
    var dir = Number(navs[i].getAttribute("data-mez-flex-more"));
    var strip = F && F.strips && F.strips[si];
    var span = strip ? (dir < 0 ? (strip.spanL || 0) : (strip.spanR || 0)) : MEZ_FLEX_MAX;
    var room = dir < 0 ? (stripEl.scrollLeft > 2) : (stripEl.scrollLeft < stripEl.scrollWidth - stripEl.clientWidth - 2);
    navs[i].disabled = !room && span >= MEZ_FLEX_MAX;
    navs[i].setAttribute("aria-disabled", navs[i].disabled ? "true" : "false");
  }
}
/* Swipe / scroll se kinare par pahunchein to aage ki tareekhein load karein. */
function mezFlexScrollCheck(F, si, stripEl){
  if(MEZ.flex !== F || !stripEl) return;
  var host = document.getElementById("faMeezabFlex");
  var near = Math.max(40, Math.round(stripEl.clientWidth * 0.2));
  var strip = F.strips[si];
  if(!strip) return;
  if(stripEl.scrollLeft >= stripEl.scrollWidth - stripEl.clientWidth - near && strip.spanR < MEZ_FLEX_MAX) mezFlexExtend(si, 1);
  else if(stripEl.scrollLeft <= near && strip.spanL < MEZ_FLEX_MAX) mezFlexExtend(si, -1);
  mezFlexNavState(host, si);
}
function mezFlexTitle(F){
  var b = F.base;
  if(b.trip_type === "multi" && Array.isArray(b.legs) && b.legs.length > 1 && typeof mezLegsRoute === "function")
    return mezLegsRoute(b.legs);
  if(b.trip_type === "round") return b.origin + ' ⇄ ' + b.destination;
  return b.origin + ' → ' + b.destination;
}
function mezRenderFlex(){
  var host = document.getElementById("faMeezabFlex"); if(!host) return;
  var F = MEZ.flex;
  if(!F || !F.strips){ host.innerHTML = ""; return; }
  /* Patti har update par dobara banti he — har strip ki scroll jagah yaad rakhein. */
  var anchors = {};
  var oldStrips = host.querySelectorAll("[data-mez-flex-strip]");
  for(var oi = 0; oi < oldStrips.length; oi++){
    var osi = oldStrips[oi].getAttribute("data-mez-flex-strip");
    var kids = oldStrips[oi].children, sl = oldStrips[oi].scrollLeft;
    for(var a = 0; a < kids.length; a++){
      if(!kids[a].getAttribute || !kids[a].getAttribute("data-mez-flex")) continue;
      if(kids[a].offsetLeft + kids[a].offsetWidth > sl + 1){
        anchors[osi] = { date:kids[a].getAttribute("data-mez-flex"), off:kids[a].offsetLeft - sl };
        break;
      }
    }
  }
  var h = '<div class="card" id="mezFlexCard"><div style="font-weight:600; font-size:13px;">Flexible dates — '
    + esc(mezFlexTitle(F)) + ' · dates alag alag choose karein</div>';
  F.strips.forEach(function(strip, si){
    var best = null;
    strip.days.forEach(function(d){
      if(!mezFlexDayValid(F, si, d.date)) return;
      if(d.cheapest != null && (best === null || d.cheapest < best)) best = d.cheapest;
    });
    h += '<div class="mez-flex-sec">'
      + '<div class="mez-flex-h">' + esc(strip.label) + '</div>'
      + '<div class="mez-flex-wrap">'
      + '<button type="button" class="mez-flex-nav" data-mez-flex-more="-1" data-mez-strip="' + si + '" aria-label="Pichhli tareekhein">‹</button>'
      + '<div class="mez-flex" id="mezFlexStrip-' + si + '" data-mez-flex-strip="' + si + '">';
    strip.days.forEach(function(d){
      if(!mezFlexDayValid(F, si, d.date)) return;
      var price;
      if(d.cheapest != null) price = esc(faMoney(mezComm() > 0 ? mezSellAmount(d.cheapest, F.pax) : d.cheapest, "PKR"));
      else if(d.state === "ok") price = "fare nahi";
      else if(d.state === "err") price = "fail";
      else price = "…";
      h += '<button type="button" class="mez-flex-day' + (best !== null && d.cheapest === best ? ' best' : '')
        + (d.date === strip.sel ? ' sel' : '') + '" data-mez-flex="' + esc(d.date) + '" data-mez-strip="' + si + '"'
        + (d.error ? ' title="' + esc(d.error) + '"' : '') + '>' + esc(mezFlexLabel(d.date))
        + '<b>' + price + '</b></button>';
    });
    h += '</div>'
      + '<button type="button" class="mez-flex-nav" data-mez-flex-more="1" data-mez-strip="' + si + '" aria-label="Aage ki tareekhein">›</button>'
      + '</div>';
    var failed = strip.days.filter(function(d){ return mezFlexDayValid(F, si, d.date) && d.state === "err"; });
    if(failed.length && !F.busy) h += '<div class="hint" style="margin-top:4px; color:var(--red); font-weight:600;">'
      + failed.length + ' tareekh ki search nahi ho saki: ' + esc(failed[0].error) + '</div>'
      + '<div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;">'
      + failed.map(function(d){ return '<button type="button" class="btn small" data-mez-flex-retry="' + esc(d.date) + '" data-mez-strip="' + si + '" style="margin-top:0;">↻ ' + esc(mezFlexLabel(d.date)) + ' dobara</button>'; }).join("")
      + '</div>';
    h += '</div>';
  });
  if(F.busy) h += '<div style="margin-top:8px;"><button type="button" class="btn small mez-stop" id="mezFlexStop" aria-label="Stop flexible dates search">Stop flexible dates</button></div>';
  var anyAtEnd = F.strips.every(function(s){ return s.spanL >= MEZ_FLEX_MAX && s.spanR >= MEZ_FLEX_MAX; });
  h += '<div class="hint" style="margin-top:6px;">'
    + (F.busy ? 'Baqi tareekhein search ho rahi hain… ' : '')
    + 'Har patti apni date alag badalti he — baqi dates wahi rehti hain aur poori trip ka naya fare aata he.'
    + ' Hari = us patti ki sab se sasti date. Kisi date par tap karein to wohi date form mein lag kar search ho jayegi.'
    + ' Patti ko side se (ya ‹ › se) scroll karein — us taraf ki aur tareekhein khud load hoti hein'
    + ' (har nayi tareekh ek Meezab search he)'
    + (anyAtEnd ? '. Aage ki hadd ±' + MEZ_FLEX_MAX + ' din tak he' : '') + '.</div></div>';
  host.innerHTML = h;
  var btns = host.querySelectorAll("[data-mez-flex]");
  for(var i = 0; i < btns.length; i++){
    btns[i].onclick = function(){
      var F2 = MEZ.flex; if(!F2 || MEZ.busy) return;
      var si = Number(this.getAttribute("data-mez-strip")) || 0;
      var strip = F2.strips[si]; if(!strip) return;
      var day = mezFlexDay(F2, si, this.getAttribute("data-mez-flex"));
      if(!day || day.date === strip.sel) return;
      var set = function(id, v){
        var el = document.getElementById(id); if(!el) return;
        el.value = v;
        try{ syncDateDisplay(el); }catch(e){}
      };
      if(strip.kind === "dep") set("faDate", day.date);
      else if(strip.kind === "ret") set("faRet", day.date);
      else if(strip.kind === "leg"){
        var legIds = ["faDate", "faDate2", "faDate3", "faDate4", "faDate5"];
        if(legIds[strip.index]) set(legIds[strip.index], day.date);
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
      mezFlexRetry(Number(this.getAttribute("data-mez-strip")) || 0, this.getAttribute("data-mez-flex-retry"));
    };
  }
  var navs = host.querySelectorAll("[data-mez-flex-more]");
  for(var n = 0; n < navs.length; n++){
    navs[n].onclick = function(){
      mezFlexNav(Number(this.getAttribute("data-mez-strip")) || 0, Number(this.getAttribute("data-mez-flex-more")) || 0);
    };
  }
  F.strips.forEach(function(strip, si){
    var stripEl = host.querySelector('[data-mez-flex-strip="' + si + '"]');
    if(!stripEl) return;
    stripEl.onscroll = function(){
      if(MEZ.flexScrollT) clearTimeout(MEZ.flexScrollT);
      var el = this;
      MEZ.flexScrollT = setTimeout(function(){ mezFlexScrollCheck(F, si, el); }, 160);
    };
    var anchor = anchors[si];
    var keep = anchor ? stripEl.querySelector('[data-mez-flex="' + anchor.date + '"]')
      : stripEl.querySelector('[data-mez-flex="' + strip.sel + '"]');
    if(keep){
      var left = anchor ? (keep.offsetLeft - anchor.off)
        : (keep.offsetLeft - Math.round((stripEl.clientWidth - keep.offsetWidth) / 2));
      stripEl.scrollLeft = Math.max(0, Math.min(left, stripEl.scrollWidth - stripEl.clientWidth));
    }
    mezFlexNavState(host, si);
  });
}
