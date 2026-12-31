/* ================= PRICE TRACKER =================
   Route + date (aur chaho to flight number / target price) save karein — Worker
   har 5 minute (ya jo interval chunein) Meezab se price check karta he aur
   Telegram par alert bhejta he. Poora hisaab Worker ke tracker store mein
   rehta he, is liye app band ho to bhi tracking chalti rehti he. */
var TRK = { list:[], ready:false, busy:false, err:"", at:0, budget:null, def:5, min:5, max:12, taxSupport:false };

function trkApiUrl(){
  return tgRelayUrl() + "/track";
}
async function trkFetch(body){
  var r = await fetch(trkApiUrl(), {
    method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body),
    signal:AbortSignal.timeout(120000)
  });
  var j = null;
  try{ j = await r.json(); }catch(e){ j = null; }
  if(!r.ok || (j && j.error)) {
    var err = new Error((j && typeof j.error === "string") ? j.error : ("Tracker " + r.status));
    throw err;
  }
  return j || {};
}
/* Badge/nav ke liye — render ke bahar se bhi chalta he. */
function trkApply(j){
  if(!j) return;
  TRK.taxSupport = !!j.tax_support;
  if(Array.isArray(j.trackers)) TRK.list = j.trackers;
  if(j.budget) TRK.budget = j.budget;
  if(j.every_default) TRK.def = Number(j.every_default) || 5;
  if(j.every_min) TRK.min = Number(j.every_min) || 5;
  if(j.max) TRK.max = Number(j.max) || 12;
  TRK.ready = true;
  TRK.err = "";
  TRK.at = Date.now();
  /* Purane tracker (v3.77 se pehle bane) mein tax nahi hota — naya worker
     ek dafa save kar ke unhein bhi Price Lookup jaisa kar deta he. */
  trkMigrateTax();
}
/* Tracker mein party (adults + children + infants) — tax per person ke liye. */
function trkParty(t){
  var n = (Number(t.adults) || 1) + (Number(t.children) || 0)
    + (Number(t.infants_on_lap) || 0) + (Number(t.infants_in_seat) || 0);
  return n > 0 ? n : 1;
}
/* Tracker ka price — naya worker tax shamil karta he. Purane tracker/worker par
   tax field hi nahi hota, is liye display mein wahin se jodte hain taake raqam
   Price Lookup se mel khaye (alert worker ke hisaab se hi rahenge). */
function trkAmountOf(t){
  if(!t || !t.last) return 0;
  var amt = Number(t.last.amount) || 0;
  if(!(amt > 0)) return 0;
  var cm = mezComm();
  if(!(cm > 0)) return amt;
  /* Worker kabhi taxIncluded true bhejta tha jabke tax 0 tha — is liye sirf tab
     "shamil" maanein jab tax waqai record mein ho (naya last.tax ya tax_per_person). */
  var lastTax = Number(t.last && t.last.tax) || 0;
  var taxSaved = Number(t.tax_per_person) || 0;
  if(t.taxIncluded && (lastTax > 0 || taxSaved > 0)) return amt;
  return amt + cm * trkParty(t);
}
/* Ek dafa: purane trackers ko tax ke saath save karein (naya worker hi karta he). */
function trkMigrateTax(){
  if(!TRK.taxSupport) return;
  var cm = mezComm();
  if(!(cm > 0)) return;
  var pending = (TRK.list || []).filter(function(t){
    return t && t.id && t.tax_per_person === undefined;
  });
  pending.forEach(function(t){
    var key = "ab_taxfix_" + t.id;
    try{ if(localStorage.getItem(key)) return; localStorage.setItem(key, "1"); }catch(e){}
    var body = Object.assign({}, t, { tax_per_person: cm });
    trkFetch({ action:"save", tracker:body, check:false }).then(function(j){
      var nt = j && j.tracker;
      if(!nt) return;
      TRK.list = (TRK.list || []).map(function(x){ return x.id === nt.id ? nt : x; });
      if(currentTab === "tracker") render();
    }).catch(function(){});
  });
}
/* Tab khulte hi ek dafa list le aayein (15 sec ka cache). */
var trkTimer = null;
/* Tracker tab khula ho to "Check: … · agla check: …" har 30 sec par live update ho
   (poora render nahi — sirf in do text nodes). Tab badalte hi band. */
function trkLiveStart(){
  if(trkTimer || typeof setInterval !== "function") return;
  trkTimer = setInterval(function(){
    if(currentTab !== "tracker"){ trkLiveStop(); return; }
    (TRK.list || []).forEach(function(t){
      var a = document.querySelector('[data-trk-ago="' + t.id + '"]');
      if(a) a.textContent = trkAgoText(t.lastCheckDoneAt || t.lastCheckAt);
      var n = document.querySelector('[data-trk-next="' + t.id + '"]');
      if(n) n.textContent = trkNextText(t);
    });
    /* Server-side list bhi refresh karein (15 sec cache) — warna prices aur
       "agla check" waqt ke sath jam jate hain. */
    trackerMaybeLoad();
  }, 30000);
}
function trkLiveStop(){
  if(trkTimer){ clearInterval(trkTimer); trkTimer = null; }
}
function trackerMaybeLoad(force){
  if(TRK.busy) return;
  if(!force && TRK.ready && Date.now() - TRK.at < 15000) return;
  TRK.busy = true;
  trkFetch({ action:"list" })
    .then(function(j){
      trkApply(j);
      TRK.busy = false;
      if(currentTab === "tracker") render();
    })
    .catch(function(e){
      TRK.busy = false;
      TRK.err = String((e && e.message) || e);
      TRK.ready = true;
      TRK.at = Date.now();
      if(currentTab === "tracker") render();
    });
}
function trkMoney(n, cur){
  var v = Number(n) || 0;
  return (cur || "PKR") + " " + (function(){
    try{ return new Intl.NumberFormat("en-PK", { maximumFractionDigits:0 }).format(v); }
    catch(e){ return String(Math.round(v)); }
  }());
}
/* Interval insaan ki zubaan mein — 120 → "2 ghante". */
function trkEveryLabel(mins){
  var m = Math.max(1, Math.floor(Number(mins) || TRK.def));
  if(m % 60 === 0) return (m / 60) + (m === 60 ? " hour" : " hours");
  return m + " min";
}
/* Agla check kab — "4 min baad" style. */
function trkNextText(t){
  if(t.paused) return "paused";
  var every = Math.max(TRK.min, Number(t.every) || TRK.def);
  var last = Number(t.lastCheckAt) || 0;
  if(!last) return "now";
  var left = Math.round((last + every * 60000 - Date.now()) / 60000);
  if(left <= 0) return "now";
  if(left === 1) return "in 1 min";
  if(left < 60) return "in " + left + " min";
  var hrs = Math.round(left / 60);
  return "in " + hrs + (hrs === 1 ? " hour" : " hours");
}
function trkAgoText(ms){
  if(!ms) return "never";
  var m = Math.floor((Date.now() - Number(ms)) / 60000);
  if(m < 1) return "just now";
  if(m < 60) return m + " min ago";
  var h = Math.floor(m / 60);
  if(h < 24) return h + " hours ago";
  return Math.floor(h / 24) + " days ago";
}
/* "Kab tak" ko readable tareen — "aaj 11:00 pm", "kal 3:00 pm", warna 24/12/26 9:00 pm. */
function trkUntilText(ms){
  var d = new Date(Number(ms));
  var t0 = new Date(); t0.setHours(0, 0, 0, 0);
  var u0 = new Date(d); u0.setHours(0, 0, 0, 0);
  var diff = Math.round((u0.getTime() - t0.getTime()) / 86400000);
  var tm = d.getHours();
  var ap = tm >= 12 ? "pm" : "am";
  var h12 = tm % 12; if(h12 === 0) h12 = 12;
  var tstr = h12 + ":" + String(d.getMinutes()).padStart(2, "0") + " " + ap;
  if(diff === 0) return "today " + tstr;
  if(diff === 1) return "tomorrow " + tstr;
  return dmy(trkLocalDateIso(d.getTime())) + " " + tstr;
}
/* Clicked flight ka waqt — "02:10 pm" (same number ki do flights mein farq). */
function trkFlightWhen(iso){
  var d = new Date(String(iso || ""));
  if(!isFinite(d.getTime())) return String(iso || "").slice(11, 16);
  var h = d.getHours(), ap = h >= 12 ? "pm" : "am";
  var h12 = h % 12; if(h12 === 0) h12 = 12;
  return h12 + ":" + String(d.getMinutes()).padStart(2, "0") + " " + ap;
}
/* Form ke neeche live khulasa — "har 30 min · 3 din tak · ~144 checks". */
function trkPlanText(every, until, departure){
  var ev = Math.max(TRK.min || 5, Number(every) || TRK.def || 5);
  var perDay = Math.round(1440 / ev);
  var s = "Every " + trkEveryLabel(ev) + " = ~" + perDay + " checks/day";
  var end = Number(until) || 0;
  var depMs = departure ? Date.parse(departure + "T23:59:59") : 0;
  if(end > Date.now()){
    var total = Math.max(1, Math.round((end - Date.now()) / (ev * 60000)));
    s += " · until " + trkUntilText(end) + " (~" + total + " checks)";
  } else {
    s += " · until you turn it off";
  }
  if(depMs && end && end > depMs) s += " · ⚠ tracking after the flight date has no benefit";
  if(perDay > 150) s += " · frequent checks use up the Meezab budget sooner";
  return s + ".";
}
function trkLocalDateIso(ms){
  var d = new Date(Number(ms));
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
/* Price history ka chhota sparkline (SVG) — kuch na ho to khaali. */
function trkSpark(t){
  var h = (Array.isArray(t.history) ? t.history : []).filter(function(x){ return Number(x.amount) > 0; });
  if(h.length < 2) return "";
  var vals = h.slice(-30).map(function(x){ return Number(x.amount); });
  var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
  var span = (hi - lo) || 1;
  var w = 120, ht = 30;
  var pts = vals.map(function(v, i){
    var x = (i / (vals.length - 1)) * w;
    var y = ht - ((v - lo) / span) * (ht - 4) - 2;
    return x.toFixed(1) + "," + y.toFixed(1);
  }).join(" ");
  var falling = vals[vals.length - 1] <= vals[0];
  var col = falling ? "var(--green)" : "var(--red)";
  return '<svg viewBox="0 0 ' + w + ' ' + ht + '" width="120" height="30" aria-hidden="true" style="display:block;">'
    + '<polyline points="' + pts + '" fill="none" stroke="' + col + '" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>'
    + '</svg>';
}
function trackerRow(t){
  var last = t.last || null;
  var amt = trkAmountOf(t);
  var cur = (last && last.currency) || "PKR";
  var hist = (Array.isArray(t.history) ? t.history : []).filter(function(x){ return Number(x.amount) > 0; });
  var first = hist.length ? Number(hist[0].amount) : 0;
  var delta = (first && amt) ? amt - first : 0;
  var target = Number(t.target) || 0;
  var hit = target > 0 && amt > 0 && amt <= target;
  var pct = (first && delta) ? " (" + (delta < 0 ? "▼ " : "▲ ") + Math.abs((delta / first) * 100).toFixed(1) + "%)" : "";
  var low = hist.length > 1 ? Math.min.apply(null, hist.map(function(x){ return Number(x.amount); })) : 0;
  /* Purane tracker par history base fare ki hoti he — low bhi tax ke saath dikhayein. */
  if(low > 0 && amt > 0 && Number(last && last.amount) > 0 && amt !== Number(last.amount)) low += amt - Number(last.amount);
  var endingSoon = t.until && Number(t.until) > Date.now() && Number(t.until) - Date.now() < 6 * 3600000;
  var html = '<div class="trk-row' + (t.paused ? ' paused' : '') + (endingSoon ? ' expiring' : '') + '" data-trk="' + esc(t.id) + '">';
  html += '<div class="trk-head">'
        + '<div class="trk-route"><b>' + esc(t.origin) + '</b><span class="trk-arrow">→</span><b>' + esc(t.destination) + '</b>'
        + '<span class="trk-date">' + esc(dmy(t.departure)) + (t.return_date ? ' ↔ ' + esc(dmy(t.return_date)) : '') + '</span>'
        + '</div>'
        + '<div class="trk-price">' + (amt > 0 ? esc(trkMoney(amt, cur)) : '<span class="trk-muted">—</span>')
        + (delta ? '<span class="trk-delta ' + (delta < 0 ? "down" : "up") + '">' + esc(pct.trim()) + '</span>' : '')
        + '</div></div>';
  html += '<div class="trk-meta">';
  if(t.flight) html += '<span class="trk-chip">' + esc(String(t.flight).toUpperCase()) + (t.flight_departure ? ' · ' + esc(trkFlightWhen(t.flight_departure)) : '') + '</span>';
  if(last && last.flight && !t.flight) html += '<span class="trk-chip">' + esc(String(last.flight).toUpperCase()) + '</span>';
  html += '<span class="trk-chip">every ' + esc(trkEveryLabel(Math.max(TRK.min, Number(t.every) || TRK.def))) + '</span>';
  if(target > 0) html += '<span class="trk-chip' + (hit ? ' ok' : '') + '">' + esc(trkMoney(target, cur)) + (hit ? ' ✓' : '') + '</span>';
  if(t.until && Number(t.until) > Date.now()) html += '<span class="trk-chip' + (endingSoon ? ' warn' : '') + '">until ' + esc(trkUntilText(t.until)) + '</span>';
  if(low > 0 && low < amt) html += '<span class="trk-chip" title="Lowest price so far">low ' + esc(trkMoney(low, cur)) + '</span>';
  if(t.paused) html += '<span class="trk-chip warn">paused</span>';
  html += '</div>';
  html += '<div class="trk-foot">'
        + '<span>Check: <span data-trk-ago="' + esc(t.id) + '">' + esc(trkAgoText(t.lastCheckDoneAt || t.lastCheckAt)) + '</span> · next check: <span data-trk-next="' + esc(t.id) + '">' + esc(trkNextText(t)) + '</span></span>'
        + trkSpark(t)
        + '</div>';
  if(t.lastError) html += '<div class="trk-err">⚠ ' + esc(String(t.lastError).slice(0, 140)) + '</div>';
  /* Aakhri alert ka nateeja — "alert kyun nahi aaya" ka jawab yahin mil jaye. */
  var ln = t.lastNotify;
  if(ln && ln.kind && ln.kind !== "manual"){
    var lnWhat = ln.kind === "down" ? "Price drop" : ln.kind === "target" ? "Target" : ln.kind === "baseline" ? "Tracking on" : ln.kind;
    var lnTxt = lnWhat + " alert " + trkAgoText(ln.at) + ": ";
    if(Number(ln.failed) > 0){
      lnTxt += (Number(ln.sent) > 0 ? "sent to " + ln.sent + " chat, " : "") + "failed to reach " + ln.failed + " chat"
        + (t.pendingAlert ? " — retrying every minute" : "");
      html += '<div class="trk-err">' + esc(lnTxt) + '</div>';
    } else {
      lnTxt += "✓ Telegram " + (Number(ln.sent) || 0) + " chat" + (ln.discord ? " + Discord" : "");
      html += '<div class="trk-foot" style="justify-content:flex-start;">' + esc(lnTxt) + '</div>';
    }
  }
  html += '<div class="trk-actions">'
        + '<button class="btn small" data-trk-check="' + esc(t.id) + '">↻ Check now</button>'
        + '<button class="btn small" data-trk-edit="' + esc(t.id) + '">Edit</button>'
        + '<button class="btn small" data-trk-pause="' + esc(t.id) + '">' + (t.paused ? 'Resume' : 'Pause') + '</button>'
        + '<button class="btn small btn-del" data-trk-del="' + esc(t.id) + '">✕ Stop</button>'
        + '</div>';
  html += '</div>';
  return html;
}
var trkEditId = null;
function viewTracker(){
  var f = TRK.form || {};
  var list = TRK.list || [];
  var html = '<div class="trk-grid"><div><div class="card"><h2>Price Tracker</h2>'
    + '<div class="hint" style="margin-top:0;">Price is checked with Meezab at your chosen interval; Telegram alerts on price drops or target hits, even when the app is closed.</div>';

  if(TRK.err){
    html += '<div class="trk-banner">⚠ ' + esc(TRK.err) + '</div>';
  } else if(!TRK.busy && TRK.budget && TRK.budget.left != null){
    html += '<div class="hint" style="margin-top:6px;">Today\'s Meezab searches: <b>' + esc(String(TRK.budget.used))
      + '</b> / ' + esc(String(TRK.budget.cap)) + ' — <b>' + esc(String(TRK.budget.left)) + '</b> left.</div>';
  }

  /* Form */
  html += '<div class="trk-form">';
  html += '<div style="font-weight:600; font-size:13.5px; margin-bottom:6px;">' + (trkEditId ? "Edit tracker" : "＋ New tracker") + '</div>';
  html += '<div class="row" style="align-items:flex-start;">'
        + '<div><label for="trkFrom">From *</label><input id="trkFrom" value="' + esc(f.origin || "") + '" autocomplete="off" style="text-transform:uppercase; font-weight:600; letter-spacing:.1em;"><div class="hint airport-info" style="margin-top:2px;"></div></div>'
        + '<div><label for="trkTo">To *</label><input id="trkTo" value="' + esc(f.destination || "") + '" autocomplete="off" style="text-transform:uppercase; font-weight:600; letter-spacing:.1em;"><div class="hint airport-info" style="margin-top:2px;"></div></div>'
        + '</div>';
  html += '<div class="row" style="margin-top:8px; align-items:flex-start;">'
        + '<div><label for="trkDate">Departure *</label><input type="date" id="trkDate" value="' + esc(f.departure || today()) + '"></div>'
        + '<div><label for="trkTrip">Trip</label><select id="trkTrip"><option value="oneway"' + ((f.trip_type || "oneway") === "oneway" ? " selected" : "") + '>One way</option><option value="round"' + (f.trip_type === "round" ? " selected" : "") + '>Round trip</option></select></div>'
        + '<div><label for="trkRet">Return</label><input type="date" id="trkRet" value="' + esc(f.return_date || "") + '"></div>'
        + '</div>';
  html += '<div class="row" style="margin-top:8px; align-items:flex-start;">'
        + '<div><label for="trkFlight">Flight (optional)</label><input id="trkFlight" value="' + esc(f.flight || "") + '" autocomplete="off" style="text-transform:uppercase;"><div class="hint" style="margin-top:2px;" id="trkFlightHint">' + (f.flight_departure ? 'This flight: <b>' + esc(trkFlightWhen(f.flight_departure)) + '</b> — another flight with the same number will not be tracked.' : 'Blank = cheapest fare for the whole route.') + '</div></div>'
        + '<input type="hidden" id="trkFlightDep" value="' + esc(f.flight_departure || "") + '">'
        + '<input type="hidden" id="trkFlightArr" value="' + esc(f.flight_arrival || "") + '">'
        + '<div><label for="trkTarget">Target price (Rs)</label><input id="trkTarget" type="number" min="0" inputmode="numeric" value="' + esc(f.target ? String(f.target) : "") + '" placeholder="0"><div class="hint" style="margin-top:2px;">Alert immediately when the target is reached.</div></div>'
        + '</div>';
  html += '<div class="row" style="margin-top:8px; align-items:flex-start;">'
        + '<div><label for="trkAdults">Adults</label><input id="trkAdults" type="number" min="1" max="10" value="' + esc(String(f.adults || 1)) + '"></div>'
        + '<div><label for="trkCabin">Cabin</label><select id="trkCabin">'
        + [["economy","Economy"],["premium_economy","Premium Economy"],["business","Business"],["first","First"]].map(function(c){
            return '<option value="' + c[0] + '"' + ((f.cabin_class || "economy") === c[0] ? " selected" : "") + '>' + c[1] + '</option>';
          }).join("")
        + '</select></div>'
        + '</div>';
  html += '<div class="row" style="margin-top:8px; align-items:flex-start;">'
        + '<div><label for="trkChildren">Children</label><input id="trkChildren" type="number" min="0" max="10" value="' + esc(String(f.children || 0)) + '"></div>'
        + '<div><label for="trkLap">Infants (lap)</label><input id="trkLap" type="number" min="0" max="10" value="' + esc(String(f.infants_on_lap || 0)) + '"></div>'
        + '<div><label for="trkSeat">Infants (seat)</label><input id="trkSeat" type="number" min="0" max="10" value="' + esc(String(f.infants_in_seat || 0)) + '"></div>'
        + '</div>';
  /* Interval + "kab tak" hamesha saamne — har tracker par ye do sawal poochhe jate hain. */
  var up = String(f.until_preset || "");
  html += '<div class="trk-sec">How often and until when?</div>';
  html += '<div id="trkPane1">';
  html += '<div class="row" style="margin-top:6px; align-items:flex-start;">'
        + '<div><label for="trkEvery">Check every</label><select id="trkEvery">'
        + [[5,"5 min"],[10,"10 min"],[15,"15 min"],[30,"30 min"],[60,"1 hour"],[120,"2 hours"],[180,"3 hours"],[300,"5 hours"],[1440,"24 hours"]].map(function(o){
            return '<option value="' + o[0] + '"' + (Number(f.every || TRK.def) === o[0] ? " selected" : "") + '>' + o[1] + '</option>';
          }).join("")
        + '</select></div>'
        + '<div><label for="trkUntil">Track until?</label><select id="trkUntil">'
        + '<option value=""' + (up === "" ? " selected" : "") + '>Until I turn it off</option>'
        + '<option value="1"' + (up === "1" ? " selected" : "") + '>For 1 day</option>'
        + '<option value="date"' + (up === "date" ? " selected" : "") + '>Custom (date and time)…</option>'
        + '</select><div class="hint" style="margin-top:2px;">Tracking stops automatically after this time (max 60 days).</div></div>'
        + '<div id="trkUntilDateWrap"' + (up === "date" ? '' : ' style="display:none;"') + '><label for="trkUntilDate">Date and time</label><input type="datetime-local" id="trkUntilDate" value="' + esc(f.until_date || "") + '"><div class="hint" style="margin-top:2px;">Tracking stops after this time.</div></div>'

        + '</div>';
  html += '<div class="hint" id="trkPlanHint"></div>';
  html += '</div>';
  html += '<div class="trk-actions" style="margin-top:10px;">'
        + '<button class="btn green" id="trkSave" style="flex:2;">' + (trkEditId ? "Save changes" : "Start tracking") + '</button>'
        + (trkEditId ? '<button class="btn" id="trkCancel">Cancel</button>' : '')
        + '</div>';
  html += '</div>';
  html += '</div>';

  /* List */
  html += '<div class="card"><div class="trk-list-head"><h2 style="margin:0;">Tracked routes</h2>'
        + '<button class="btn small" id="trkTest" title="Send a test message on Telegram" style="margin:0 0 0 auto; padding:5px 9px; font-size:11.5px;">Telegram test</button>'
        + '<span class="trk-count">' + list.length + (TRK.max ? " / " + TRK.max : "") + '</span></div>';
  if(TRK.busy && !list.length){
    html += abSkeleton(3);
  } else if(!list.length){
    html += abEmpty("chart", 'No routes tracked yet. Add a route from the form — or press “Track this flight price” on a fare in Price Lookup.');
  } else {
    list.forEach(function(t){ html += trackerRow(t); });
    html += '<div class="hint">Alerts arrive on Telegram (enable in Settings → Telegram). An alert fires when the price drops by at least <b>Rs 100</b> from the last check or the target is hit; failed Telegram deliveries are retried every minute.</div>';
  }
  html += '</div>';
  html += '</div><div>';

  /* Booking expiry reminders — Price Tracker ka hissa (v3.23) */
  html += bkExpCard();

  html += '</div></div>';
  return html;
}
function trkFormRead(){
  var o = {
    id: trkEditId || "",
    origin:(document.getElementById("trkFrom") || {}).value || "",
    destination:(document.getElementById("trkTo") || {}).value || "",
    departure:(document.getElementById("trkDate") || {}).value || "",
    trip_type:(document.getElementById("trkTrip") || {}).value || "oneway",
    return_date:(document.getElementById("trkRet") || {}).value || "",
    flight:(((document.getElementById("trkFlight") || {}).value) || "").toUpperCase().replace(/\s/g, ""),
    /* Clicked fare ka exact departure — same flight number ki doosri flight na aaye. */
    flight_departure:(((document.getElementById("trkFlightDep") || {}).value) || ""),
    flight_arrival:(((document.getElementById("trkFlightArr") || {}).value) || ""),
    target:(document.getElementById("trkTarget") || {}).value || 0,
    every:(document.getElementById("trkEvery") || {}).value || TRK.def,
    adults:(document.getElementById("trkAdults") || {}).value || 1,
    children:Number((document.getElementById("trkChildren") || {}).value) || 0,
    infants_on_lap:Number((document.getElementById("trkLap") || {}).value) || 0,
    infants_in_seat:Number((document.getElementById("trkSeat") || {}).value) || 0,
    cabin_class:(document.getElementById("trkCabin") || {}).value || "economy",
    /* Price Lookup jaisa total: tracker ko bhi tax (per person) ke saath bhejein. */
    tax_per_person: mezComm() || 0
  };
  /* "Kab tak" — preset ko millisecond timestamp mein badlein (worker 60 din cap karta he). */
  var up = (document.getElementById("trkUntil") || {}).value || "";
  var untilMs = 0;
  if(up === "1"){ untilMs = Date.now() + 86400000; }
  else if(up === "date"){
    var ud = ((document.getElementById("trkUntilDate") || {}).value || "").trim();
    if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(ud)){
      var dd = new Date(ud);
      if(isFinite(dd.getTime())) untilMs = dd.getTime();
    }
  }
  o.until = untilMs;
  o.until_date = (up === "date") ? ((document.getElementById("trkUntilDate") || {}).value || "") : "";
  return o;
}
/* Form mein jo likha he wo re-render se pehle yaad — list load / fail hui save /
   "Check now" par form khali ho jata tha. */
function trkFormCapture(){
  var o = trkFormRead();
  o.until_preset = (document.getElementById("trkUntil") || {}).value || "";
  o.until_date = (document.getElementById("trkUntilDate") || {}).value || "";
  o.target = Number(o.target) || 0;
  return o;
}
function trkBind(){
  var root = document.getElementById("app");
  if(!root) return;
  trkLiveStart();
  ["trkFrom","trkTo"].forEach(function(id){
    var el = document.getElementById(id);
    if(el) el.addEventListener("input", function(){ this.value = this.value.toUpperCase(); });
    bindAirportField(id);
  });
  var trip = document.getElementById("trkTrip");
  if(trip) trip.onchange = function(){
    var ret = document.getElementById("trkRet");
    if(!ret) return;
    ret.disabled = trip.value !== "round";
    if(trip.value !== "round") ret.value = "";
  };
  if(trip){ var ret0 = document.getElementById("trkRet"); if(ret0) ret0.disabled = trip.value !== "round"; }

  /* "Kab tak" — 'Kisi din tak' par date input nazar aaye + live plan hint. */
  var untilSel = document.getElementById("trkUntil");
  var everySel = document.getElementById("trkEvery");
  var planEl = document.getElementById("trkPlanHint");
  var untilWrap = document.getElementById("trkUntilDateWrap");
  var untilDate = document.getElementById("trkUntilDate");
  if(untilDate){
    untilDate.min = today() + "T00:00";
    var depEl = document.getElementById("trkDate");
    if(depEl && depEl.value) untilDate.max = depEl.value + "T23:59";
  }
  var syncUntil = function(){
    if(untilWrap) untilWrap.style.display = (untilSel && untilSel.value === "date") ? "" : "none";
    if(planEl){
      var f0 = trkFormRead();
      planEl.innerHTML = esc(trkPlanText(f0.every, f0.until, f0.departure));
    }
  };
  if(untilSel) untilSel.onchange = syncUntil;
  if(everySel) everySel.onchange = syncUntil;
  if(untilDate) untilDate.oninput = syncUntil;
  var depIn = document.getElementById("trkDate");
  if(depIn) depIn.addEventListener("change", function(){ if(untilDate) untilDate.max = depIn.value ? depIn.value + "T23:59" : ""; syncUntil(); });
  syncUntil();

  var ff = document.getElementById("trkFlight");
  if(ff) ff.oninput = function(){
    var dep = document.getElementById("trkFlightDep");
    if(dep) dep.value = "";   // flight badla to purana exact waqt hata dein
    var hint = document.getElementById("trkFlightHint");
    if(hint) hint.innerHTML = "Blank = cheapest fare for the whole route.";
  };
  var sv = document.getElementById("trkSave");
  if(sv) sv.onclick = function(){
    var f = trkFormRead();
    f.origin = String(f.origin || "").trim().toUpperCase();
    f.destination = String(f.destination || "").trim().toUpperCase();
    if(!/^[A-Z]{3}$/.test(f.origin) || !/^[A-Z]{3}$/.test(f.destination)){
      appToast("Enter a 3-letter IATA code for From and To (e.g. KHI, UET).", true); return;
    }
    if(!f.departure){ appToast("Choose a departure date.", true); return; }
    if(f.trip_type === "round" && !f.return_date){ appToast("Choose a return date for round trip.", true); return; }
    var untilMode = (document.getElementById("trkUntil") || {}).value || "";
    if(untilMode === "date" && !f.until){ appToast("Choose a date and time — or select 'Until I turn it off'.", true); return; }
    if(f.until && f.until <= Date.now()){ appToast("Tracking end time must be in the future — choose a new time.", true); return; }
    TRK.busy = true;
    sv.disabled = true;
    sv.textContent = "Checking price…";
    trkFetch({ action:"save", tracker:f, check:true })
      .then(function(j){
        var t = j && j.tracker;
        if(t){
          /* Save ke jawab mein sirf ek tracker aata he — list mein usi jagah rakhein. */
          var hit = false;
          TRK.list = (TRK.list || []).map(function(x){
            if(x.id === t.id){ hit = true; return t; }
            return x;
          });
          if(!hit) TRK.list.push(t);
        }
        if(j && j.budget) TRK.budget = j.budget;
        TRK.ready = true;
        TRK.at = Date.now();
        TRK.form = null;
        TRK.formSet = true;
        trkEditId = null;
        TRK.busy = false;
        render();
        var ok = j && j.checked;
        appToast(ok ? "✓ Tracker started — first price received." : "✓ Tracker started — first price will arrive on the next check.");
      })
      .catch(function(e){
        TRK.busy = false;
        if(currentTab === "tracker") render();
        appToast("⚠ " + String((e && e.message) || e), true);
      });
  };
  var cx = document.getElementById("trkCancel");
  if(cx) cx.onclick = function(){ trkEditId = null; TRK.form = null; TRK.formSet = true; render(); };

  root.querySelectorAll("[data-trk-check]").forEach(function(b){
    b.onclick = function(){
      var id = b.getAttribute("data-trk-check");
      b.disabled = true; b.textContent = "checking…";
      trkFetch({ action:"check", id:id, tax_per_person: mezComm() || 0 })
        .then(function(j){
          trkApply({ trackers: (TRK.list||[]).map(function(x){ return x.id === (j.tracker||{}).id ? j.tracker : x; }) });
          render();
          var t = j && j.tracker;
          var n = (j && j.notify) || (t && t.lastNotify) || null;
          if(t && t.lastError){
            appToast("⚠ Checked but: " + String(t.lastError).slice(0, 80), true);
          } else if(n && Number(n.sent) > 0){
            appToast("✓ Check done — sent to Telegram " + n.sent + " chat.");
          } else if(n && Number(n.failed) > 0){
            appToast("⚠ Telegram failed: " + String((n.errors && n.errors[0]) || "unknown").slice(0, 90), true);
          } else if(n){
            appToast("⚠ Telegram not sent — no allowed chat found (send /start to the bot).", true);
          } else {
            appToast("✓ Price checked (a Telegram message is sent only when the tracker triggers an alert).");
          }
        })
        .catch(function(e){ render(); appToast("⚠ " + String((e && e.message) || e), true); });
    };
  });
  /* Telegram test — ek tap par asli delivery check (v3.20). */
  var trkTestBtn = document.getElementById("trkTest");
  if(trkTestBtn) trkTestBtn.onclick = function(){
    trkTestBtn.disabled = true; trkTestBtn.textContent = "sending…";
    trkFetch({ action:"test" })
      .then(function(j){
        trkTestBtn.disabled = false; trkTestBtn.textContent = "Telegram test";
        var d = j && j.discord;
        if(j && Number(j.sent) > 0) appToast("✓ Telegram test message delivered to " + j.sent + " chat." + (d && d.ok ? " Discord ✓" : ""));
        else if(d && d.ok) appToast("✓ Sent to Discord (Telegram not responding).");
        else if(j && Number(j.failed) > 0) appToast("⚠ Telegram failed: " + String((j.errors && j.errors[0]) || "unknown").slice(0, 80) + (d && d.error ? (" · Discord: " + String(d.error).slice(0, 60)) : ""), true);
        else appToast("⚠ No allowed chat found (" + ((j && j.chats) || 0) + ") — send /start to the bot." + (d ? "" : " Discord webhook not set (DISCORD_WEBHOOK)."), true);
      })
      .catch(function(e){
        trkTestBtn.disabled = false; trkTestBtn.textContent = "Telegram test";
        appToast("⚠ " + String((e && e.message) || e), true);
      });
  };
  root.querySelectorAll("[data-trk-pause]").forEach(function(b){
    b.onclick = function(){
      var id = b.getAttribute("data-trk-pause");
      var cur = (TRK.list||[]).filter(function(x){ return x.id === id; })[0] || {};
      trkFetch({ action:"pause", id:id, paused:!cur.paused })
        .then(function(j){
          trkApply({ trackers: (TRK.list||[]).map(function(x){ return x.id === (j.tracker||{}).id ? j.tracker : x; }) });
          render();
          appToast(cur.paused ? "▶ Tracking resumed." : "⏸ Tracking paused.");
        })
        .catch(function(e){ appToast("⚠ " + String((e && e.message) || e), true); });
    };
  });
  root.querySelectorAll("[data-trk-del]").forEach(function(b){
    b.onclick = function(){
      var id = b.getAttribute("data-trk-del");
      var t = (TRK.list||[]).filter(function(x){ return x.id === id; })[0] || {};
      appConfirm((t.origin||"") + " → " + (t.destination||"") + " · " + dmy(t.departure||"") + "\n\nTracking for this route will stop.",
        "Stop this tracker?", { okText:"Yes, stop", cancelText:"No", type:"warning" }).then(function(ok){
        if(!ok) return;
        trkFetch({ action:"remove", id:id })
          .then(function(){
            TRK.list = (TRK.list||[]).filter(function(x){ return x.id !== id; });
            if(trkEditId === id){ trkEditId = null; TRK.form = null; TRK.formSet = true; }
            render();
            appToast("🗑 Tracker stopped.");
          })
          .catch(function(e){ appToast("⚠ " + String((e && e.message) || e), true); });
      });
    };
  });
  root.querySelectorAll("[data-trk-edit]").forEach(function(b){
    b.onclick = function(){
      var id = b.getAttribute("data-trk-edit");
      var t = (TRK.list||[]).filter(function(x){ return x.id === id; })[0];
      if(!t) return;
      trkEditId = id;
      TRK.form = { origin:t.origin, destination:t.destination, departure:t.departure,
        trip_type:t.trip_type || "oneway", return_date:t.return_date || "",
        flight:t.flight || "", flight_departure:t.flight_departure || "", flight_arrival:t.flight_arrival || "",
        target:t.target || 0, every:t.every || TRK.def,
        adults:t.adults || 1, children:t.children || 0, infants_on_lap:t.infants_on_lap || 0,
        infants_in_seat:t.infants_in_seat || 0, cabin_class:t.cabin_class || "economy",
        tax_per_person:(t.tax_per_person === undefined ? (mezComm() || 0) : (Number(t.tax_per_person) || 0)) };
      TRK.formSet = true;
      /* "Kab tak" edit karte waqt — server par sirf timestamp rehta he, is liye date par map karein. */
      if(Number(t.until) > Date.now()){
        var ud = new Date(Number(t.until));
        var p2 = function(n){ return String(n).padStart(2, "0"); };
        TRK.form.until_preset = "date";
        TRK.form.until_date = trkLocalDateIso(t.until) + "T" + p2(ud.getHours()) + ":" + p2(ud.getMinutes());
      }
      render();
      scrollTopApp();
    };
  });

  /* Booking expiry reminders card (v3.23) */
  bkExpBind();
}
