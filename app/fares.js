function viewFares(){
  var configured = !!(ignavProxy() || ignavKey());
  /* Pichhli dafa ka route yaad rakhein — roz wahi sector search hota he. */
  var last = mezLastRead();
  var lastDate = (last.date && last.date >= today()) ? last.date : today();
  var html = '<div class="card"><h2>Price Lookup</h2>';
  /* Lambi hidayat chhup gayi — tab compact rahe, zaroorat par tap kar ke kholein */
  html += '<details class="fa-help"><summary>' + "Setup / help" + '</summary>'
        + '<div class="hint" style="margin-top:6px;">'
        + '<b>Meezab</b> = live PKR fares (Worker ka <code>/meezab/search</code>, wahi Worker jo Telegram bot chalata he) — '
        + 'one-way, round trip aur multi-city (2–5 legs), cabin Economy/Premium/Business/First. '
        + '<b>Ignav</b> ke liye Settings → “Flight prices — Ignav” mein Worker URL save karein. '
        + 'Country search: “To” mein IATA code ki jagah country likhein (UAE, Saudi Arabia) — one-way, round trip aur multi-city teeno mein chalta he; har airport par alag search hoti he. '
        + '<b>Meezab rozana budget:</b> 4000 search/din (country search har airport par ek leta he) — practically koi rukawat nahi. '
        + 'Jo airline API mein nahi (kuch LCCs) wo result mein nahi aati — har fare ke sath Sasta / Google Flights / Skyscanner / Kayak links bhi milte hain. '
        + 'Prices <b>indicative</b> hain; Ignav ki pehli 1,000 requests one-time free, uske baad $2/1,000.'
        + '</div></details>';
  html += '<div class="row" style="margin-top:8px; align-items:flex-start;">'
        + '<div><label for="faFrom">From</label><input id="faFrom" value="'+esc(last.from || "")+'" placeholder="KHI / Karachi" autocomplete="off" style="text-transform:uppercase; font-size:18px; font-weight:600; letter-spacing:.12em;"><div class="hint airport-info" style="margin-top:2px;"></div></div>'
        + '<div class="fa-arrow" style="flex:0 0 26px; min-width:0; align-self:stretch; display:flex; align-items:center; justify-content:center; font-size:20px;">→</div>'
        + '<div><label for="faTo">To</label><input id="faTo" value="'+esc(last.to || "")+'" placeholder="DXB / Dubai" autocomplete="off" style="text-transform:uppercase; font-size:18px; font-weight:600; letter-spacing:.12em;"><div class="hint airport-info" style="margin-top:2px;"></div></div>'
        + '</div>';
  html += '<div style="display:flex; justify-content:flex-end; margin-top:4px;"><button type="button" class="btn small" id="faSwap" title="From aur To badal dein" style="margin:0; padding:4px 10px; font-size:12px;">⇄ Swap</button></div>';
  html += '<div id="faLeg2Wrap" style="display:none; border:1px dashed var(--line); border-radius:12px; padding:10px; margin-top:8px;">'
        + '<div style="font-weight:600; font-size:13px; margin-bottom:2px;">Second leg — multi-city</div>'
        + '<div class="hint" style="margin-top:0;">Add up to 5 flights. Each departure can be a different airport.</div>'
        + '<div class="row" style="margin-top:8px; align-items:flex-start;">'
        + '<div><label for="faFrom2">From (leg 2)</label><input id="faFrom2" placeholder="DXB / Dubai" autocomplete="off" style="text-transform:uppercase; font-weight:600;"><div class="hint airport-info" style="margin-top:2px;"></div></div>'
        + '<div class="fa-arrow" style="flex:0 0 26px; min-width:0; align-self:stretch; display:flex; align-items:center; justify-content:center; font-size:20px;">→</div>'
        + '<div><label for="faTo2">To (leg 2)</label><input id="faTo2" placeholder="LHR / London" autocomplete="off" style="text-transform:uppercase; font-weight:600;"><div class="hint airport-info" style="margin-top:2px;"></div></div>'
        + '</div>'
        + '<div class="row" style="margin-top:8px;"><div><label for="faDate2">Leg 2 departure date</label><input id="faDate2" type="date" value="'+today()+'"></div></div>'
        + '<div id="extraLegs"></div><button type="button" class="btn small" id="addLeg">+ Add flight</button>'
        + '</div>';
  /* Trip / class / poore passengers ek hi summary line mein — default band, tap par
     khulti he. Isi se form chhota lagta he (v2.98). */
  html += '<details class="fa-more" id="faMore"><summary><span id="faMoreText">One-way · Any class · 1 adult</span>'
        + '<span class="fa-more-edit">change</span></summary><div class="fa-more-body">'
        + '<div class="row fa-compact">'
        + '<div><label for="faTrip">Trip</label><select id="faTrip" class="fa-sm"><option value="one">One-way</option><option value="round">Round trip</option><option value="multi">Multi-city</option></select></div>'
        + '<div><label for="faClass">Class</label><select id="faClass" class="fa-sm"><option value="">Any</option><option value="economy">Economy</option><option value="premium_economy">Premium economy</option><option value="business">Business</option><option value="first">First</option></select></div>'
        + '<div><label for="faAdults">Adults</label><select id="faAdults" class="fa-sm">'+[1,2,3,4,5,6,7,8,9,10].map(function(n){ return '<option value="'+n+'">'+n+'</option>'; }).join('')+'</select></div>'
        + '<div><label for="faChildren">Children</label><select id="faChildren" class="fa-sm">'+[0,1,2,3,4,5,6,7,8,9,10].map(function(n){ return '<option value="'+n+'">'+n+'</option>'; }).join('')+'</select></div>'
        + '<div><label for="faInfantsLap">Infants lap</label><select id="faInfantsLap" class="fa-sm">'+[0,1,2,3,4,5,6,7,8,9,10].map(function(n){ return '<option value="'+n+'">'+n+'</option>'; }).join('')+'</select></div>'
        + '<div><label for="faInfantsSeat">Infants seat</label><select id="faInfantsSeat" class="fa-sm">'+[0,1,2,3,4,5,6,7,8,9,10].map(function(n){ return '<option value="'+n+'">'+n+'</option>'; }).join('')+'</select></div>'
        + '</div></div></details>';
  html += '<div class="row" style="margin-top:8px;">'
        + '<div><label for="faDate">Departure date</label><input id="faDate" type="date" value="'+lastDate+'"></div>'
        + '<div><label for="faRet">Return date</label><input id="faRet" type="date" value="'+today()+'" disabled></div>'
        + '</div>';
  html += '<div class="row" style="margin-top:8px;"><div><label for="faAirline">Airline (sirf is airline ki flights)</label><select id="faAirline" class="fa-sm"><option value="">Sab airlines</option>'
        + MEZ_AIRLINE_OPTIONS.map(function(a){ return '<option value="'+a[0]+'">'+esc(a[1])+' ('+a[0]+')</option>'; }).join('')
        + '</select></div></div>';
  html += '<label class="fa-nonstop"><input type="checkbox" id="faNonStop" style="width:auto;"> Non-stop only</label>';
  html += '<label class="fa-nonstop" title="One-way, round trip aur multi-city (ek airport) ki search par. Har tareekh ek alag Meezab search he. Multi-city mein saari legs ki dates ek sath shift hoti hein. Patti ko side se scroll karein to aage peeche ki aur tareekhein khud load hoti hein."><input type="checkbox" id="faFlex" style="width:auto;"> Meri dates flexible hain (±3 din — scroll par aur, sab se sasti hari)</label>';
  /* Tax (pehle "commission") — price mein hi shamil, aur arrow se minimise (v3.05) */
  var taxNow = mezComm();
  html += '<details class="fa-more" id="faTax"><summary><span id="faTaxText">Tax / person (Rs)</span>'
        + '<span class="fa-more-edit" id="faTaxState">' + (taxNow ? "✓ set" : "add") + '</span></summary>'
        + '<div class="fa-more-body">'
        + '<label for="mezComm">Tax per person (Rs)</label>'
        + '<input id="mezComm" class="fa-comm" type="number" min="0" step="500" inputmode="numeric" value="' + (taxNow ? esc(String(taxNow)) : "") + '" placeholder="0">'
        + '<div class="hint" style="margin-top:6px;">Tax is already added to every price below - it is never shown as a separate line, so a screenshot does not reveal it.</div>'
        + '</div></details>';
  var faBusyNow = (typeof MEZ !== "undefined" && (MEZ.busy || (MEZ.flex && MEZ.flex.busy) || (MEZ.country && MEZ.country.busy)));
  var mezBusyNow = (typeof MEZ !== "undefined" && !!MEZ.busy);
  html += '<div class="fa-actions">'
        + '<button class="btn primary" id="faMeezab"'+(mezBusyNow ? ' disabled aria-busy="true"' : '')+'>'+(mezBusyNow ? 'Meezab ? search chal rahi he?' : 'Meezab Air ? live PKR fares')+'</button>'
        + '<button type="button" class="btn small mez-stop" id="faMeezabStop"'+(faBusyNow ? '' : ' hidden')+'>Stop search</button>'
        + (configured ? '<button class="btn" id="faSearch">Ignav search</button>' : '')
        + '</div>';
  html += '<div class="hint" style="margin-top:6px;">Meezab: PKR mein <b>saari</b> flights, total poore party ka. Fares portal ke Economy-class ke hote hain.</div>';
  html += '<div id="mezMsg" role="alert" class="hint" style="margin-top:6px; font-weight:600;"></div>';
  html += '<div id="faStatus" role="status" class="hint" style="margin-top:6px; font-weight:600;"></div>';
  html += '</div>';

  /* Results form card ke BAHAR — pehle andar nested cards banti thin. */
  html += '<div id="fareDesk"></div><div id="faMeezabCountry"></div>';
  html += '<div id="faMeezabFlex"></div>';
  html += '<div id="faMeezabResults"></div>';
  html += '<div id="faResults"></div>';
  html += '<div id="faSastaResults"></div>';
  return html;
}
/* ---------- Fare card → screenshot (PNG) → share (v3.86) ----------
   Ek flight card ki tasveer bana kar share sheet se bhejti he — jaise PC par
   screenshot li ho. Client ko sirf flight nazar aati he: action buttons,
   booking links aur breakdown-toggle tasveer mein nahi aate. Phone par
   navigator.share (PNG file), PC/purane browser par PNG download. */
function faDownloadBlob(blob, name){
  try{
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = name || "fare.png";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 5000);
  }catch(e){}
}
/* Aakhri bani hui SS yaad rehti he (v3.96): iPhone Safari share sirf usi tap
   ke andar allow karta he — html2canvas mein lagne wale 1–2 second ke baad
   NotAllowedError deta he. Pehli dafa SS banti he, doosri dafa wohi tasveer
   (cache se) foran, usi tap ke andar share hoti he. */
var FA_SHOT_CACHE = { key:"", blob:null, name:"" };
/* Tasveer share (phone) ya download (PC) — cache wale path par ye foran chalta he. */
function faShareBlob(blob, name, btn){
  var label = btn ? btn.textContent : "";
  function done(){ if(btn){ btn.disabled = false; btn.textContent = label; } }
  function toast(m){ try{ appToast(m); }catch(e){} }
  done();
  var file = null;
  try{ file = new File([blob], name, { type:"image/png" }); }catch(e){ file = null; }
  if(navigator.share && file && navigator.canShare && navigator.canShare({ files:[file] })){
    return navigator.share({ files:[file] }).catch(function(e){
      if(e && e.name === "AbortError") return;
      if(e && e.name === "NotAllowedError"){ toast("SS tayyar hai — dobara button dabayen."); return; }
      faDownloadBlob(blob, name);
      toast("SS download ho gayi — WhatsApp mein attach kar ke bhejein.");
    });
  }
  faDownloadBlob(blob, name);
  toast("SS download ho gayi — WhatsApp/Web mein attach kar ke bhejein.");
}
function faShareCard(card, btn){
  if(!card) return;
  var key = "";
  try{ key = card.outerHTML; }catch(e){}
  /* Pehle se bani SS — bina kisi intezar ke, usi tap ke andar share. */
  if(key && FA_SHOT_CACHE.blob && FA_SHOT_CACHE.key === key){
    return faShareBlob(FA_SHOT_CACHE.blob, FA_SHOT_CACHE.name, btn);
  }
  var label = btn ? btn.textContent : "";
  function done(){ if(btn){ btn.disabled = false; btn.textContent = label; } }
  function fail(msg){ done(); try{ appToast(msg || "SS nahi ban saka."); }catch(e){} }
  if(btn){ btn.disabled = true; btn.textContent = "SS…"; }
  ensureShotLib().then(function(){
    if(!window.html2canvas) throw new Error("screenshot library load nahi hui");
    var node = card.cloneNode(true);
    var strip = node.querySelectorAll(".fa-act,.fa-links,.mez-card-act,.mez-pax-toggle");
    for(var i = 0; i < strip.length; i++){ if(strip[i].parentNode) strip[i].parentNode.removeChild(strip[i]); }
    /* PC jaisi chaurai — card 640px par render ho, mobile wali tang shape nahi. */
    var cardBg = (getComputedStyle(document.body).getPropertyValue("--card") || "").trim() || "#ffffff";
    node.style.width = "640px"; node.style.margin = "0"; node.style.boxShadow = "none";
    var holder = document.createElement("div");
    holder.style.cssText = "position:fixed; left:-20000px; top:0; width:664px; z-index:-1; background:" + cardBg + "; padding:12px; box-sizing:border-box;";
    holder.appendChild(node);
    document.body.appendChild(holder);
    return window.html2canvas(node, { scale:2, backgroundColor:cardBg, useCORS:true, logging:false, windowWidth:664 })
      .then(function(canvas){
        if(holder.parentNode) holder.parentNode.removeChild(holder);
        return new Promise(function(res, rej){
          try{ canvas.toBlob(function(b){ if(b) res(b); else rej(new Error("PNG nahi bani")); }, "image/png"); }
          catch(e){ rej(e); }
        });
      }, function(err){
        if(holder.parentNode) holder.parentNode.removeChild(holder);
        throw err;
      });
  }).then(function(blob){
    var d = new Date(), p2 = function(n){ return (n < 10 ? "0" : "") + n; };
    var name = "fare-" + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + "-" + p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds()) + ".png";
    /* Card ke content se bandha he — fares badle to nayi SS banti he. */
    FA_SHOT_CACHE = { key:key, blob:blob, name:name };
    done();
    return faShareBlob(blob, name, btn);
  }).catch(function(e){
    fail("SS nahi ban saka" + (e && e.message ? " — " + e.message : ""));
  });
}
function faOfferCard(o, curr){
  var rawLegs = [];
  if(o.outbound) rawLegs.push({ label:"Outbound", d:o.outbound });
  if(o.inbound) rawLegs.push({ label:"Return", d:o.inbound });
  if(!rawLegs.length && o.legs){
    o.legs.forEach(function(l, i){ rawLegs.push({ label:"Leg " + (i + 1), d:l }); });
  }
  rawLegs = rawLegs.filter(function(x){ return x.d && x.d.segments && x.d.segments.length; });
  if(!rawLegs.length) return "";
  var firstLeg = rawLegs[0].d;
  var first = firstLeg.segments[0] || {};
  var code = String(first.marketing_carrier_code || "").toUpperCase();
  var price = faMoney(o.price && o.price.amount, (o.price && o.price.currency) || curr);
  /* Commission (agar set ho) — copy text mein bhi selling price jaye */
  var ignCommPax = { adults: Math.max(1, Number((IGN_STATE.form || {}).adults) || 1) };
  var ignSell = mezComm() > 0 ? mezSellAmount(o.price && o.price.amount, ignCommPax) : 0;
  var priceOut = ignSell ? faMoney(ignSell, (o.price && o.price.currency) || curr) : price;
  var unverified = !!(o.price && o.price.status && o.price.status !== "verified");
  var cabin = String(o.cabin_class || "").replace(/_/g, " ");
  var airlineName = faAirlineName(code, firstLeg.carrier);
  var copyParts = rawLegs.map(function(x){
    var segs = x.d.segments, a = segs[0], z = segs[segs.length - 1];
    return a.departure_airport + "→" + z.arrival_airport + " " + faDateTime(a.departure_time_local);
  });
  var copyTxt = copyParts.join(" | ") + " — " + priceOut + (cabin ? (" (" + cabin + ")") : "");
  var legsHtml = rawLegs.map(function(x){
    var segs = x.d.segments, a = segs[0], z = segs[segs.length - 1];
    var stops = Math.max(0, segs.length - 1);
    var via = segs.slice(0, -1).map(function(s){ return s.arrival_airport; }).filter(Boolean).join(", ");
    var dur = faDurMins(x.d.duration_minutes);
    return '<div style="margin-top:7px; padding-top:6px; border-top:1px solid var(--line-soft);">'
      + (rawLegs.length > 1 ? '<div style="font-size:9.5px; font-weight:600; letter-spacing:1.3px; color:var(--muted); margin-bottom:2px;">'+esc(x.label)+'</div>' : '')
      + '<div style="font-size:13px; font-weight:600;">'+esc(a.departure_airport)+' '+esc(faTimeOnly(a.departure_time_local))+' → '+esc(z.arrival_airport)+' '+esc(faTimeOnly(z.arrival_time_local))+'</div>'
      + '<div style="font-size:11.5px; color:var(--muted); margin-top:2px;">'
      +   esc(a.departure_airport)+' → '+esc(z.arrival_airport)
      +   ' · '+(stops === 0 ? 'Direct' : (stops + ' stop' + (stops > 1 ? 's' : '')))
      +   (via ? (' · via '+esc(via)) : '')
      +   (dur ? (' · ' + esc(dur)) : '')
      + '</div>'
      + '</div>';
  }).join("");
  var firstSegs = firstLeg.segments;
  var firstSeg = firstSegs[0], lastSeg = firstSegs[firstSegs.length - 1];
  var firstDate = String(firstSeg.departure_time_local || "").slice(0, 10);
  var searchForm = IGN_STATE.form || {};
  var pax = Math.max(1, Number(searchForm.adults) || 1);
  var cabinCode = String(searchForm.cls || "economy");
  if(cabinCode === "premium_economy") cabinCode = "premiumeconomy";
  var skyFrom = String(firstSeg.departure_airport || "").toLowerCase();
  var skyTo = String(lastSeg.arrival_airport || "").toLowerCase();
  var skyDate = firstDate.replace(/-/g, "").slice(2);
  var sky = "https://www.skyscanner.net/transport/flights/" + skyFrom + "/" + skyTo + "/" + skyDate + "/";
  if(searchForm.trip === "round" && searchForm.ret){
    sky += String(searchForm.ret).replace(/-/g, "").slice(2) + "/?adultsv2=" + pax + "&cabinclass=" + cabinCode + "&rtn=1";
  } else {
    sky += "?adultsv2=" + pax + "&cabinclass=" + cabinCode + "&rtn=0";
  }
  var kayak = "https://www.kayak.com/flights/" + String(firstSeg.departure_airport || "") + "-" + String(lastSeg.arrival_airport || "") + "/" + firstDate;
  if(searchForm.trip === "round" && searchForm.ret) kayak += "/" + searchForm.ret;
  kayak += "?sort=bestflight_a";
  var sastaUrl = "https://www.sastaticket.pk/flights/" + String((firstSeg.departure_airport || "") + (lastSeg.arrival_airport || "")).toLowerCase();
  var googleQuery = "Flights from " + (firstSeg.departure_airport || "") + " to " + (lastSeg.arrival_airport || "") + (firstDate ? " on " + firstDate : "");
  if(searchForm.trip === "round" && searchForm.ret) googleQuery += " through " + searchForm.ret;
  var googleUrl = "https://www.google.com/travel/flights?q=" + encodeURIComponent(googleQuery);
  return '<div class="fa-offer" style="border:1px solid var(--line); border-radius:12px; padding:12px; margin-bottom:10px;">'
    + '<div style="display:flex; gap:12px; align-items:center;">'
    +   '<img src="airlines/'+esc(code)+'.png" alt="'+esc(code)+'" onerror="this.style.display=\'none\'" style="width:42px; height:42px; object-fit:contain; flex:0 0 auto; background:var(--tone-white); border-radius:8px;">'
    +   '<div style="flex:1; min-width:0;">'
    +     '<div style="display:flex; justify-content:space-between; gap:8px; align-items:baseline; flex-wrap:wrap;">'
    +       '<div><b>'+esc(code)+(first.flight_number ? ' '+esc(first.flight_number) : '')+'</b> <span style="color:var(--muted); font-size:12px;">'+esc(airlineName)+(rawLegs.length > 2 ? ' · '+rawLegs.length+' legs' : '')+'</span></div>'
    +       '<div style="font-size:19px; font-weight:600; color:var(--blue); white-space:nowrap;">'+esc(priceOut)+'</div>'
    +     '</div>'
    +     legsHtml
    +     '<div style="font-size:11.5px; color:var(--muted); margin-top:3px;">'
    +       (cabin ? esc(cabin) : '')
    +       (unverified ? (cabin ? ' · ' : '') + 'price unverified' : '')
    +     '</div>'
    +   '</div>'
    + '</div>'
    + '<div class="fa-act" style="display:flex; gap:8px; flex-wrap:wrap; margin-top:8px;">'
    +   '<button class="btn small fa-copy" data-fa="'+esc(copyTxt)+'" style="margin:0; background:var(--blue-bg); color:var(--blue);">Copy fare</button>'
    +   '<button class="btn small fa-ss" style="margin:0;">SS share</button>'
    +   '<button class="btn small fa-book" data-id="'+esc(o.ignav_id || "")+'" style="margin:0; color:var(--on-accent);">Book / links</button>'
    +   '<a class="btn small" href="'+esc(sastaUrl)+'" target="_blank" rel="noopener noreferrer" style="margin:0; background:var(--gold-bg); color:var(--gold); text-decoration:none;">Sasta Ticket ↗</a>'
    +   '<a class="btn small" href="'+esc(googleUrl)+'" target="_blank" rel="noopener noreferrer" style="margin:0; background:var(--field); color:var(--ink); text-decoration:none;">Google Flights ↗</a>'
    +   '<a class="btn small" href="'+esc(sky)+'" target="_blank" rel="noopener noreferrer" style="margin:0; background:var(--blue-bg); color:var(--blue); text-decoration:none;">Skyscanner ↗</a>'
    +   '<a class="btn small" href="'+esc(kayak)+'" target="_blank" rel="noopener noreferrer" style="margin:0; background:var(--green-bg); color:var(--green); text-decoration:none;">Kayak ↗</a>'
    + '</div>'
    + '<div class="fa-links" id="faLinks_'+esc(o.ignav_id || "")+'" style="margin-top:8px;"></div>'
    + '</div>';
}
function faFieldVal(id){ return (document.getElementById(id)||{}).value || ""; }
function faPaxCounts(){
  var adults = Math.max(1, Number(faFieldVal("faAdults")) || 1);
  var children = Math.max(0, Number(faFieldVal("faChildren")) || 0);
  var lap = Math.max(0, Number(faFieldVal("faInfantsLap")) || 0);
  var seat = Math.max(0, Number(faFieldVal("faInfantsSeat")) || 0);
  return { adults:adults, children:children, lap:lap, seat:seat, seated:adults + children + seat };
}
function faPartyText(p){
  if(!p) return "";
  if(p.adults === 1 && !p.children && !p.lap && !p.seat) return "";
  var parts = [p.adults + (p.adults === 1 ? " adult" : " adults")];
  if(p.children) parts.push(p.children + (p.children === 1 ? " child" : " children"));
  if(p.seat) parts.push(p.seat + " infant" + (p.seat === 1 ? "" : "s") + " in seat");
  if(p.lap) parts.push(p.lap + " infant" + (p.lap === 1 ? "" : "s") + " on lap");
  return parts.join(" + ");
}
function faCaptureForm(){
  return {
    from:faFieldVal("faFrom"), to:faFieldVal("faTo"), date:faFieldVal("faDate"),
    trip:faFieldVal("faTrip") || "one", ret:faFieldVal("faRet"),
    from2:faFieldVal("faFrom2"), to2:faFieldVal("faTo2"), date2:faFieldVal("faDate2"),
    extra:FareDesk.legs(),
    adults:faFieldVal("faAdults") || "1", children:faFieldVal("faChildren") || "0",
    lap:faFieldVal("faInfantsLap") || "0", seat:faFieldVal("faInfantsSeat") || "0",
    cls:faFieldVal("faClass") || "",
    airline:faFieldVal("faAirline"), flex:!!(document.getElementById("faFlex")||{}).checked,
    market:faFieldVal("faMarket") || "PK", max:faFieldVal("faMax") || "50",
    nonstop:!!((document.getElementById("faNonStop")||{}).checked)
  };
}
function faApplyForm(f){
  if(!f) return;
  function set(id, v){ var el=document.getElementById(id); if(el) el.value = (v == null ? "" : v); }
  set("faFrom", f.from); set("faTo", f.to); set("faDate", f.date);
  set("faChildren", f.children != null ? f.children : "0");
  set("faInfantsLap", f.lap != null ? f.lap : "0");
  set("faInfantsSeat", f.seat != null ? f.seat : "0");
  set("faAdults", f.adults); set("faClass", f.cls); set("faMarket", f.market); set("faMax", f.max);
  set("faFrom2", f.from2); set("faTo2", f.to2); set("faDate2", f.date2);
  FareDesk.setLegs(f.extra);
  set("faAirline", f.airline);
  var fx=document.getElementById("faFlex"); if(fx) fx.checked = !!f.flex;
  var ns=document.getElementById("faNonStop"); if(ns) ns.checked = !!f.nonstop;
  var trip=document.getElementById("faTrip");
  if(trip){
    trip.value = f.trip || "one";
    mezTripUI(true);
    mezFormSummary();
  }
  // Return date ko trip change handler ke baad set karein (handler non-round par clear karta hai)
  set("faRet", f.ret);
  refreshDateDisplays(document.getElementById("app"));
}
function faRestore(){
  if(!IGN_STATE.form) return;
  faApplyForm(IGN_STATE.form);
  if(IGN_STATE.last) faRenderOffers(IGN_STATE.last, IGN_STATE.req || { __max: Number(IGN_STATE.form.max) || 50 });
  faRenderSasta();
  if(IGN_STATE.status) faSetStatus(IGN_STATE.status, IGN_STATE.bad);
  if(faBusy){
    var loading = document.getElementById('faResults'); if(loading) loading.innerHTML=abSkeleton(3);
    var btn=document.getElementById("faSearch");
    if(btn){ btn.textContent="Loading…"; btn.disabled=true; }
  }
}
function faAgeText(iso){
  var t = Date.parse(String(iso || ""));
  if(!isFinite(t)) return "";
  var sec = Math.max(0, Math.round((Date.now() - t) / 1000));
  if(sec < 60) return "just now";
  if(sec < 3600) return Math.round(sec / 60) + " min ago";
  if(sec < 86400) return Math.round(sec / 3600) + " hr ago";
  return Math.round(sec / 86400) + " day(s) ago";
}
function faSastaClear(){
  IGN_STATE.sasta = null;
  IGN_STATE.seq++;
  faRenderSasta();
}
function faRenderSasta(){
  var host = document.getElementById("faSastaResults");
  if(!host) return;
  var st = IGN_STATE.sasta;
  if(st && st.status === 'loading'){host.innerHTML=abSkeleton(1);return;}
  if(!st || st.status !== "ok" || !st.data || !(Number(st.data.amount) > 0)){ host.innerHTML = ""; return; }
  var d = st.data;
  var amount = faMoney(d.amount, d.currency || "PKR");
  var age = faAgeText(d.observed_at);
  var src = faSafeUrl(d.source_url || "");
  host.innerHTML = '<div class="card"><div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">'
    + '<h2 style="margin:0; flex:1;">Sasta Ticket — route price</h2>'
    + '<span class="pill" style="background:var(--gold-bg); color:var(--gold);">External / indicative</span>'
    + '<button class="del" id="faSastaClear" title="Clear Sasta result" style="background:var(--red-bg); color:var(--red); padding:4px 9px;">✕</button>'
    + '</div>'
    + '<div style="font-size:22px; font-weight:600; color:var(--blue); margin-top:8px;">'+esc(amount)+'</div>'
    + '<div class="hint" style="margin-top:2px;">'+esc(d.origin || "")+' → '+esc(d.destination || "")
    + (age ? ' · updated '+esc(age) : '')+' · route-level price, not date-specific</div>'
    + (src ? '<a href="'+esc(src)+'" target="_blank" rel="noopener noreferrer" class="btn small" style="margin-top:8px; display:inline-block; background:var(--gold-bg); color:var(--gold); text-decoration:none;">Open Sasta Ticket ↗</a>' : '')
    + '<div class="hint">Sasta public route page se cached price hai. Booking se pehle Sasta par date/availability confirm karein. Manual Sasta link har fare par bhi mojood hai.</div>'
    + '</div>';
  var xb = document.getElementById("faSastaClear");
  if(xb) xb.onclick = faSastaClear;
}
function faLoadSasta(from, to, seq){
  if(seq !== IGN_STATE.seq) return;
  IGN_STATE.sasta = { status:"loading" };
  faRenderSasta();
  var file = "data/sasta/" + String(from || "").toLowerCase() + "-" + String(to || "").toLowerCase() + ".json";
  fetch(file + "?t=" + Date.now(), { cache:"no-store" })
    .then(function(r){ if(!r.ok) throw new Error("no file"); return r.json(); })
    .then(function(d){
      if(seq !== IGN_STATE.seq) return;
      if(!d || !(Number(d.amount) > 0)){ IGN_STATE.sasta = null; }
      else { IGN_STATE.sasta = { status:"ok", data:d }; }
      faRenderSasta();
    })
    .catch(function(){
      if(seq !== IGN_STATE.seq) return;
      IGN_STATE.sasta = null;
      faRenderSasta();
    });
}
function faClearResults(){
  IGN_STATE.last = null; IGN_STATE.req = null; IGN_STATE.status = ""; IGN_STATE.bad = false;
  IGN_STATE.sasta = null; IGN_STATE.seq++;
  var host=document.getElementById("faResults"); if(host) host.innerHTML="";
  faRenderSasta();
  faSetStatus("");
}
function faRenderOffers(j, req){
  var host = document.getElementById("faResults"); if(!host) return;
  var list = (j && j.itineraries) || [];
  var max = Number((req && req.__max) || 50);
  list = list.slice(0, max);
  if(!list.length){
    host.innerHTML = '<div class="card"><div style="display:flex; align-items:center; gap:8px;"><h2 style="margin:0; flex:1;">No flights found</h2><button class="del" id="faClearResults" title="Clear results" style="background:var(--red-bg); color:var(--red); padding:4px 9px;">✕</button></div><div class="empty">Koi flight nahi mili — date/route change karke dobara try karein. Sasta ticket/Google Flights links neeche hain.</div></div>';
    var xe = host.querySelector("#faClearResults"); if(xe) xe.onclick = faClearResults;
    return;
  }
  var curr = (list[0].price && list[0].price.currency) || "";
  var html = '<div class="card"><div style="display:flex; align-items:center; gap:8px;"><h2 style="margin:0; flex:1;">Results — '+list.length+' fare(s)</h2><button class="del" id="faClearResults" title="Clear results" style="background:var(--red-bg); color:var(--red); padding:4px 9px;">✕</button></div>';
  if(req && req.__party) html += '<div class="hint" style="margin-top:0;">Party: <b>'+esc(req.__party)+'</b> · har fare poore party ka <b>total</b> hai (per-person breakdown API nahi deta). Sasta/Google/Skyscanner/Kayak links par passengers khud set karein.</div>';
  if(j && j.observed_at) html += '<div class="hint" style="margin-top:0;">Prices fetched: '+esc(String(j.observed_at).replace("T"," ").replace("Z"," UTC"))+'</div>';
  list.forEach(function(o){ html += faOfferCard(o, curr); });
  html += '</div>';
  host.innerHTML = html;
  var xc = host.querySelector("#faClearResults"); if(xc) xc.onclick = faClearResults;
  var btns = host.querySelectorAll(".fa-copy");
  for(var i=0;i<btns.length;i++){
    btns[i].onclick = function(){ faCopy(this.getAttribute("data-fa")); this.textContent = "✓"; var b = this; setTimeout(function(){ b.textContent = "Copy fare"; }, 1200); };
  }
  var books = host.querySelectorAll(".fa-book");
  for(var k=0;k<books.length;k++){
    books[k].onclick = function(){ faLoadBookingLinks(this.getAttribute("data-id"), this); };
  }
  var ssBs = host.querySelectorAll(".fa-ss");
  for(var s2=0;s2<ssBs.length;s2++){
    ssBs[s2].onclick = function(){ faShareCard(this.closest(".fa-offer"), this); };
  }
}
function faLoadBookingLinks(ignavId, btn){
  var box = document.getElementById("faLinks_" + ignavId);
  if(!ignavId){ if(box) box.innerHTML = '<div class="hint" style="color:var(--red);">Booking links nahi mil sakte (ID missing).</div>'; return; }
  if(btn) btn.disabled = true;
  if(box) box.innerHTML = '<div class="hint" role="status">Booking links dhoonde ja rahe hain…</div>'+abSkeleton(2);
  ignavBookingLinks(ignavId).then(function(j){
    var opts = (j && j.booking_options) || [];
    var rows = [];
    opts.forEach(function(op){
      (op.links || []).forEach(function(l){
        var u = faSafeUrl(l.url);
        if(!u) return;
        var priceTxt = (l.price && l.price.amount) ? faMoney(l.price.amount, l.price.currency) : "";
        rows.push('<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer" style="display:flex; justify-content:space-between; gap:8px; padding:8px 10px; border:1px solid var(--line); border-radius:10px; text-decoration:none; color:inherit; margin-bottom:6px;">'
          + '<span><b>'+esc(l.provider_name || "Seller")+'</b>'+(l.provider_type ? ' <span style="color:var(--muted); font-size:11px;">'+esc(l.provider_type)+'</span>' : '')+(l.fare_name ? '<div style="font-size:11.5px; color:var(--muted);">'+esc(l.fare_name)+'</div>' : '')+'</span>'
          + '<span style="font-weight:600; white-space:nowrap;">'+esc(priceTxt)+' ↗</span></a>');
      });
    });
    if(box) box.innerHTML = rows.length ? rows.join("") : '<div class="hint" style="margin:0;">Is fare ke liye abhi koi booking link nahi mila — seller site par khud dekh lein.</div>';
  }).catch(function(e){
    if(box) box.innerHTML = '<div class="hint" style="margin:0; color:var(--red);">Booking links nahi mile: '+esc((e && e.message) || e)+'</div>';
  }).then(function(){ if(btn) btn.disabled = false; });
}
