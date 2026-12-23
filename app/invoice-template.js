function saleToCache(t){
  return {
    invDoc: (String(t.kind||"").toLowerCase() === "umrah") ? "umrah" : "ticket",
    invTrip: "one",
    invClient: t.client || "",
    invPax: Math.max(1, Number(t.persons) || 1),
    invPaxNames: t.client || "",
    invDate: t.date || ""
  };
}
function invToCache(d){
  return {
    invDoc: d.docType || "ticket",
    invTrip: d.trip || "one",
    invAir: d.air || "",
    invPnr: (d.pnr && d.pnr !== "UMRAH") ? d.pnr : "",
    invPax: d.pax || 1,
    invClient: d.name || "",
    invNic1: d.nic || "",
    invTk: d.tkNo || "",
    invPaxNames: (d.paxNames||[]).join("\n"),
    invNicMulti: (d.paxNics||[]).join("\n"),
    invSeat1: d.seat || "",
    invRetSeat1: d.retSeat || "",
    invSeats: (d.paxSeats||[]).join("\n"),
    invRetSeats: (d.paxRetSeats||[]).join("\n"),
    invFrom: (d.from === "—" ? "" : (d.from||"")),
    invTo: (d.to === "—" ? "" : (d.to||"")),
    invFlightNo: (d.out && d.out.flightNo) || d.flightNo || "",
    invDate: d.date || "",
    invTime: d.time || "",
    invArr: d.arr || "",
    invHand: d.hand || 0,
    invBag: d.bag || 0,
    /* Wapsi ka weight jaane jaisa ho to khana khali ("jaane jaisa") — warna dobara
       kholne par number jam jata aur jaane ka weight badalne par wapsi wala purana rehta. */
    invBagRet: (d.bagRet === "" || d.bagRet === null || d.bagRet === undefined
      || invBagKg(d.bagRet) === invBagKg(d.bag)) ? "" : String(d.bagRet),
    invNR: !!d.nr,
    invMeal: !!d.meal,
    invTmp: !!d.tmp,
    invBed: d.bed || "Single",
    invBeds: d.beds || 0,
    invFlightType: d.flightType || "Direct",
    invHotel: d.hotel || "",
    invNights: d.nights || 0,
    invMakkahDist: d.makkahDist || 0,
    invMadinahDist: d.madinahDist || 0,
    invShuttle: !!d.shuttle,
    invZiyarat: !!d.ziyarat,
    invChild: !!d.child,
    invChildPrice: d.childPrice || 0,
    invPkg: d.pkg || 0,
    invPaid: d.paid || 0,
    invCxFrom: (d.out && d.out.cx && d.out.cx.from) || "",
    invCxDate: (d.out && d.out.cx && d.out.cx.date) || "",
    invCxTime: (d.out && d.out.cx && d.out.cx.time) || "",
    invCxArr1: (d.out && d.out.cx && d.out.cx.arr1) || "",
    invCxFlightNo: (d.out && d.out.cx && d.out.cx.flightNo) || "",
    invRetFrom: (d.ret && d.ret.from) || "",
    invRetTo: (d.ret && d.ret.to) || "",
    invRetFlightNo: (d.ret && d.ret.flightNo) || d.retFlightNo || "",
    invRetDate: (d.ret && d.ret.date) || "",
    invRetTime: (d.ret && d.ret.time) || "",
    invRetArr: (d.ret && d.ret.arr) || "",
    invRetCxFrom: (d.ret && d.ret.cx && d.ret.cx.from) || "",
    invRetCxDate: (d.ret && d.ret.cx && d.ret.cx.date) || "",
    invRetCxTime: (d.ret && d.ret.cx && d.ret.cx.time) || "",
    invRetCxArr1: (d.ret && d.ret.cx && d.ret.cx.arr1) || "",
    invRetCxFlightNo: (d.ret && d.ret.cx && d.ret.cx.flightNo) || ""
  };
}
function openInvoiceForSale(id){
  var t = (S.tickets||[]).filter(function(x){ return x.id === id; })[0];
  if(!t) return;
  invLinkId = id;
  if(t.inv){
    invPaxCount = Math.max(1, Number(t.inv.pax) || 1);
    invPrefill = invToCache(t.inv);
    invAutoGen = true;
  } else {
    invPaxCount = Math.max(1, Number(t.persons) || 1);
    invPrefill = saleToCache(t);
    invAutoGen = false;
  }
  showTab("invoice");
}
function invTimeTxt(t){
  if(!t) return "";
  var h = +t.slice(0,2), m = t.slice(3,5);
  var ap = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return h + ":" + m + " " + ap;
}
/* Arrival date: agar flight raat ko utti hai (arrival time departure se chhota),
   to arrival agle din hoti hai — 23:05 (1 Dec) -> 02:05 (2 Dec). */
function invIsoAddDays(iso, n){
  var m = String(iso||"").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(!m) return "";
  var dt = new Date(Number(m[1]), Number(m[2])-1, Number(m[3]));
  if(isNaN(dt.getTime())) return "";
  dt.setDate(dt.getDate() + (Number(n)||0));
  return dt.getFullYear() + "-" + ("0"+(dt.getMonth()+1)).slice(-2) + "-" + ("0"+dt.getDate()).slice(-2);
}
function invArrDateInfo(leg){
  if(!leg) return null;
  var iso = String(leg.date||"").slice(0,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(iso)) iso = isoDate(leg.dateTxt);
  if(!iso) return null;
  var dep = parseTimeInput(leg.time || leg.timeTxt || "");
  var arr = parseTimeInput(leg.arr || leg.arrTxt || "");
  var days = 0;
  if(dep && arr){
    var t1 = Number(dep.slice(0,2))*60 + Number(dep.slice(3,5));
    var t2 = Number(arr.slice(0,2))*60 + Number(arr.slice(3,5));
    if(t2 < t1) days = 1;
  }
  return { iso: invIsoAddDays(iso, days), days: days };
}
var INV_NR_ALWAYS = [];   // airline auto non-refundable defaults removed (was ["9P","G9"])
function invCleanId(v){ v = String(v == null ? "" : v).trim(); return (v === "—" || v === "-") ? "" : v; }
function invAlwaysNR(code){ return INV_NR_ALWAYS.indexOf(String(code||"").toUpperCase()) >= 0; }
/* Checked-in baggage: 0 / empty / "nil" = NIL.
   Round trip me jaane aur aane ka weight alag ho to weight flight block ke
   neeche print hota he (v2.95) — ek common "Checked-in" line ki jagah. */
function invBagKg(v){
  if(v === "" || v === null || v === undefined) return 0;
  var n = Number(v);
  return isFinite(n) && n > 0 ? n : 0;
}
function invBagLabel(kg){ return invBagKg(kg) > 0 ? (invBagKg(kg) + " kg") : "NIL"; }
function invBagRetKg(d){
  var out = invBagKg(d && d.bag);
  var r = d && d.bagRet;
  return (r === "" || r === null || r === undefined) ? out : invBagKg(r);
}
function invBagSplit(d){ return !!(d && d.trip === "round" && invBagRetKg(d) !== invBagKg(d.bag)); }
function invBagForLeg(d, isRet){
  if(!invBagSplit(d)) return null;
  return isRet ? invBagRetKg(d) : invBagKg(d.bag);
}
function invFlightBlock(leg, title, seats, bagKg, direct){
  if(!leg || !leg.from || !leg.to) return "";
  var air = leg.air ? invAirline(leg.air) : null;
  function legDateTxt(l){
    if(l.date) return dmy(l.date);
    if(l.dateTxt) return dmy(isoDate(l.dateTxt) || l.dateTxt);
    return "";
  }
  function legTable(l){
    var fromCity = airportCity(l.from), toCity = airportCity(l.to);
    var fromAir = airportFind(l.from), toAir = airportFind(l.to);
    var fromTxt = fromAir ? (fromAir.name + " (" + l.from + ")") : (fromCity ? (fromCity + " (" + l.from + ")") : l.from);
    var toTxt = toAir ? (toAir.name + " (" + l.to + ")") : (toCity ? (toCity + " (" + l.to + ")") : l.to);
    var depDateTxt = legDateTxt(l);
    var arrInfo = invArrDateInfo(l);
    var arrDateTxt = (arrInfo && arrInfo.iso)
      ? (dmy(arrInfo.iso) + (arrInfo.days ? " (+1)" : ""))
      : depDateTxt;
    var depTime = l.timeTxt || invTimeTxt(l.time);
    var arrTime = l.arrTxt || invTimeTxt(l.arr);
    return '<table style="width:100%; border-collapse:collapse;"><tr>'
      + '<td style="width:41%; vertical-align:top; text-align:left; padding:0;">'
      + (depTime ? '<div style="font-size:20px; font-weight:700; line-height:1.15; color:var(--inv-ink); white-space:nowrap;">'+esc(depTime)+'</div>' : '')
      + (depDateTxt ? '<div style="font-size:11.5px; font-weight:700; color:var(--inv-ink-2); margin-top:2px;">'+esc(depDateTxt)+'</div>' : '')
      + '<div style="font-size:11.5px; font-weight:700; color:var(--inv-muted); margin-top:3px; line-height:1.35; text-transform:uppercase; word-break:break-word;">'+esc(fromTxt)+'</div>'
      + '</td>'
      + '<td style="width:18%; vertical-align:middle; text-align:center; padding:0 6px;">'
      +   '<div style="position:relative; border-top:1px dashed var(--inv-dash); height:1px; margin:6px 0;">'
      +     '<span style="position:absolute; left:50%; top:-10px; transform:translateX(-50%); background:var(--inv-paper); padding:0 5px; font-size:15px; line-height:1; color:var(--inv-ink);">&#9992;</span>'
      +   '</div>'
      +   (direct ? '<div style="font-size:8.5px; font-weight:700; letter-spacing:.8px; color:var(--inv-faint); text-transform:uppercase; margin-top:5px; line-height:1.1; white-space:nowrap;">Direct flight</div>' : '')
      + '</td>'
      + '<td style="width:41%; vertical-align:top; text-align:right; padding:0;">'
      + (arrTime ? '<div style="font-size:20px; font-weight:700; line-height:1.15; color:var(--inv-ink); white-space:nowrap;">'+esc(arrTime)+'</div>'
                    : (depTime ? '<div style="font-size:20px; font-weight:700; line-height:1.15;">&nbsp;</div>' : ''))
      + (arrDateTxt ? '<div style="font-size:11.5px; font-weight:700; color:var(--inv-ink-2); margin-top:2px;">'+esc(arrDateTxt)+'</div>' : '')
      + '<div style="font-size:11.5px; font-weight:700; color:var(--inv-muted); margin-top:3px; line-height:1.35; text-transform:uppercase; word-break:break-word;">'+esc(toTxt)+'</div>'
      + '</td>'
      + '</tr></table>';
  }
  var h = '<div style="border:1px solid var(--inv-line); border-radius:12px; padding:11px 14px 12px; margin-top:12px; page-break-inside:avoid;">';
  // Header: leg title on the left (prominent, colour-coded), airline logo + name on the right
  var _ret = /^RETURN/.test(String(title || ""));
  var _accent = _ret ? "var(--inv-return)" : "var(--inv-blue-deep)";
  var _accentBg = _ret ? "var(--inv-return-bg)" : "var(--inv-blue-bg)";
  var _accentBrd = _ret ? "var(--inv-return-border)" : "var(--inv-blue-border)";
  h += '<div style="display:flex; align-items:center; gap:8px; margin-bottom:9px;">'
     + '<div style="flex:1; min-width:0;">'
     +   '<span style="display:inline-block; font-size:11.5px; font-weight:700; letter-spacing:1.1px; color:'+_accent+'; background:'+_accentBg+'; border:1px solid '+_accentBrd+'; border-radius:6px; padding:3px 8px; text-transform:uppercase;">'+esc(title)+'</span>'
     +   (leg.flightNo ? ' <span style="display:inline-block; margin-left:6px; font-size:11.5px; font-weight:700; letter-spacing:.5px; color:var(--inv-body); vertical-align:middle; white-space:nowrap;">'+esc(String(leg.flightNo).toUpperCase())+'</span>' : '')
     + '</div>';
  if(air){
    h += '<img src="'+invAirLogo(air.c)+'" alt="" onerror="if(this.getAttribute(\'data-fb\')!==\'1\'){this.setAttribute(\'data-fb\',\'1\');this.src=\'https://images.kiwi.com/airlines/64/'+encodeURIComponent(air.c)+'.png\';}else{this.style.display=\'none\';var s=this.nextElementSibling;if(s)s.style.display=\'flex\';}" style="width:26px; height:26px; object-fit:contain; border:1px solid var(--inv-line); border-radius:6px; background:var(--inv-paper); flex:0 0 auto;">'
       + '<span style="display:none; width:26px; height:26px; border:1px solid var(--inv-line); border-radius:6px; background:var(--inv-soft); align-items:center; justify-content:center; font-size:9px; font-weight:700; color:var(--inv-blue); flex:0 0 auto;">'+esc(air.c)+'</span>'
       + '<div style="font-size:11px; font-weight:700; color:var(--inv-body); white-space:nowrap; flex:0 0 auto;">'+esc(air.n)+'</div>';
  }
  h += '</div>';
  h += legTable(leg);
  var seatList = (seats || []).map(function(s){ return String(s || "").trim().toUpperCase(); }).filter(Boolean);
  if(seatList.length){
    h += '<div style="margin-top:9px; padding-top:7px; border-top:1px solid var(--inv-line-2); display:flex; gap:8px; align-items:baseline;">'
       + '<span style="font-size:9.5px; font-weight:700; letter-spacing:1.4px; color:var(--inv-faint);">'+(seatList.length > 1 ? "SEATS" : "SEAT")+'</span>'
       + '<span style="font-size:11.5px; font-weight:700; color:var(--inv-body); letter-spacing:0.6px;">'+esc(seatList.join(" · "))+'</span>'
       + '</div>';
  }
  if(bagKg !== null && bagKg !== undefined){
    h += '<div style="margin-top:7px; padding-top:7px; border-top:1px solid var(--inv-line-2); display:flex; gap:8px; align-items:baseline;">'
       + '<span style="font-size:9.5px; font-weight:700; letter-spacing:1.4px; color:var(--inv-faint);">CHECKED-IN BAG</span>'
       + '<span style="font-size:11.5px; font-weight:700; color:var(--inv-body);">'+esc(invBagLabel(bagKg))+'</span>'
       + '</div>';
  }  if(leg.meal){
    h += '<div style="margin-top:9px; text-align:center;">'
       + '<span style="display:inline-block; background:var(--inv-line-2); color:var(--inv-muted); border:1px solid var(--inv-dash); border-radius:999px; padding:2px 10px; font-size:10.5px; font-weight:700;">Meal included</span>'
       + '</div>';
  }
  h += '</div>';
  return h;
}
/* Connecting flight — two segments + layover pill, like a real airline itinerary */
function invLayoverHtml(leg1, cx){
  var city = airportCity(cx.from) || "", code = cx.from || "";
  var place = (city && code) ? (city + " (" + code + ")") : (city || code || "connection");
  var txt = "Connection at " + place;
  if(leg1.arr && cx.time && leg1.date && cx.date){
    var aInfo = invArrDateInfo(leg1);
    var arrIso = (aInfo && aInfo.iso) ? aInfo.iso : leg1.date;
    var t1 = new Date(arrIso + "T" + leg1.arr + ":00").getTime();
    var t2 = new Date(cx.date + "T" + cx.time + ":00").getTime();
    var mins = Math.round((t2 - t1) / 60000);
    if(isFinite(mins) && mins >= 0 && mins <= 2880){
      var hh = Math.floor(mins / 60), mm = mins % 60;
      txt = ((hh ? hh + "h " : "") + mm + "m") + " layover in " + place;
    }
  }
  return '<div style="display:flex; align-items:center; gap:8px; margin:11px 0 10px;">'
     + '<div style="flex:1; border-top:1px dashed var(--inv-dash);"></div>'
     + '<div style="font-size:10px; font-weight:700; letter-spacing:0.8px; color:var(--inv-muted); background:var(--inv-soft); border:1px solid var(--inv-line); border-radius:999px; padding:3px 10px; white-space:nowrap; text-transform:uppercase;">'+esc(txt)+'</div>'
     + '<div style="flex:1; border-top:1px dashed var(--inv-dash);"></div>'
     + '</div>';
}
function invLegBlocks(d, seats, isRet){
  var leg = isRet ? d.ret : d.out;
  if(!leg) return "";
  var bagKg = invBagForLeg(d, isRet);
  var cx = (leg.cx && leg.cx.from) ? leg.cx : null;
  if(!cx) return invFlightBlock(leg, isRet ? "RETURN FLIGHT" : "DEPARTURE FLIGHT", seats, bagKg, true);
  var leg1 = { from:leg.from, to:cx.from, date:leg.date, time:leg.time, arr:cx.arr1, arrTxt:invTimeTxt(cx.arr1), dateTxt:leg.dateTxt, timeTxt:leg.timeTxt, meal:leg.meal, air:leg.air, flightNo:leg.flightNo };
  var leg2 = { from:cx.from, to:leg.to, date:cx.date, time:cx.time, arr:leg.arr, arrTxt:leg.arrTxt, dateTxt:cx.dateTxt, timeTxt:cx.timeTxt, meal:leg.meal, air:leg.air, flightNo:cx.flightNo || "" };
  return invFlightBlock(leg1, isRet ? "RETURN FLIGHT" : "DEPARTURE FLIGHT", seats, bagKg, false)
       + invLayoverHtml(leg1, cx)
       + invFlightBlock(leg2, isRet ? "RETURN — CONTINUING FLIGHT" : "DEPARTURE — CONTINUING FLIGHT", null, null, false);
}
function invHtml(d, bw){
  var logo = "";
  try{ logo = new URL("logo.png", location.href).href; }catch(e){ logo = "logo.png"; }
  var p1 = S.settings.invPhone1 || "0310-3311199", p2 = S.settings.invPhone2 || "0314-3178560";
  var company = (S.settings.invCompany || "AB Travels").trim();
  // B&W printer-friendly palette: white background, dark text, no ink-heavy fills
  var stampInk  = bw ? "var(--inv-bw-ink)" : "var(--inv-red)";
  var pnrBg     = bw ? "var(--inv-paper)" : "var(--inv-blue-bg)";
  var pnrBrd    = bw ? "2px dashed var(--inv-bw-ink)" : "1.5px dashed var(--inv-blue)";
  var pnrTx     = bw ? "var(--inv-bw-ink)" : "var(--inv-blue)";
  var warnBg    = bw ? "var(--inv-paper)" : "var(--inv-red-bg)";
  var warnBrd   = bw ? "2px solid var(--inv-bw-ink)" : "1px solid var(--inv-red-border)";
  var warnTx    = bw ? "var(--inv-bw-ink)" : "var(--inv-red)";
  var tmpBg     = bw ? "var(--inv-paper)" : "var(--inv-amber-bg)";
  var tmpBrd    = bw ? "2px solid var(--inv-bw-ink)" : "1.5px solid var(--inv-amber)";
  var tmpTx     = bw ? "var(--inv-bw-ink)" : "var(--inv-amber-ink)";
  var h = '<div id="invPrint" style="max-width:640px; margin:0 auto; background:var(--inv-paper); border:1px solid var(--inv-line); border-radius:16px; overflow:hidden; font-family:var(--font-sans); color:var(--inv-text); position:relative;">'
    + '<div class="inv-head" style="background:var(--inv-paper); padding:12px 18px; display:flex; align-items:center; gap:11px; border-bottom:1px solid var(--inv-line);">'
    + '<img src="'+logo+'" alt="'+esc(company)+'" onerror="this.style.display=\'none\';var s=this.nextElementSibling;if(s)s.style.display=\'flex\';" style="width:44px; height:44px; border-radius:50%; object-fit:cover; border:1px solid var(--inv-line); background:var(--inv-paper); flex:0 0 auto;">'
    + '<span style="display:none; width:44px; height:44px; border-radius:50%; border:1px solid var(--inv-line); background:var(--inv-ink); color:var(--inv-paper); align-items:center; justify-content:center; font-weight:700; font-size:13px; letter-spacing:.5px; flex:0 0 auto;">AB</span>'
    + '<div style="flex:1; min-width:0;">'
    + '<div style="color:var(--inv-ink); font-weight:700; font-size:19px; letter-spacing:1.6px; line-height:1.1; text-transform:uppercase; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">'+esc(company)+'</div>'
    + '</div>'
    + '<div style="text-align:right; font-size:11.5px; line-height:1.55; color:var(--inv-body); font-weight:700; flex:0 0 auto;">'
    + '<div>'+esc(p1)+'</div>'
    + '<div>'+esc(p2)+'</div>'
    + '</div></div>'
    + '<div style="padding:18px;">'
    + '<div style="display:flex; align-items:center; justify-content:flex-start; gap:10px;">'
    + '<div style="font-weight:700; letter-spacing:2px; font-size:12px; color:var(--inv-muted);">'+(d.docType === "umrah" ? "UMRAH PACKAGE — BOOKING CONFIRMATION" : "PNR / BOOKING REFERENCE NO:")+'</div>'
    + (d.trip === "round" && d.docType !== "umrah" ? '<span style="display:inline-block; background:var(--inv-paper); border:2px solid var(--inv-bw-ink); border-radius:7px; padding:2px; flex:0 0 auto;"><span style="display:block; border:1px solid var(--inv-bw-ink); border-radius:5px; padding:3px 9px 4px; color:var(--inv-bw-ink); font-weight:700; font-size:9px; letter-spacing:1.7px; line-height:1; white-space:nowrap;">ROUND TRIP</span></span>' : '')
    + '<div style="flex:1; min-width:0;"></div>'
    + (d.nr ? '<span style="display:inline-block; background:var(--inv-paper); border:2px solid '+stampInk+'; border-radius:7px; padding:2px; flex:0 0 auto;"><span style="display:block; border:1px solid '+stampInk+'; border-radius:5px; padding:3px 9px 4px; color:'+stampInk+'; font-weight:700; font-size:9px; letter-spacing:1.7px; line-height:1; white-space:nowrap;">NON-REFUNDABLE</span></span>' : '')
    + '</div>';
  if(d.docType === "umrah"){
    var uPax = Math.max(1, Number(d.pax)||1);
    var uPkg = Number(d.pkg)||0;
    var uChild = d.child ? (Number(d.childPrice)||0) : 0;
    var uTotal = uPkg * uPax + uChild;
    var uPaid = Number(d.paid)||0;
    h += '<div style="border:1px solid var(--inv-line); border-radius:12px; padding:12px 14px; margin-top:12px;">'
       + '<div style="font-size:10.5px; font-weight:700; letter-spacing:2px; color:var(--inv-faint); margin-bottom:8px;"> PACKAGE DETAILS</div>'
       + '<table style="width:100%; border-collapse:collapse; font-size:13.5px;">'
       + invRowAlways("Bed type", d.bed)
       + (d.beds ? invRowAlways("Beds (quantity)", String(d.beds)) : "")
       + invRowAlways("Flight", d.flightType)
       + (d.hotel ? invRow("Hotel", d.hotel) : "")
       + (d.shuttle ? invRowAlways("Shuttle service", "Included") : "")
       + (!d.shuttle && d.makkahDist ? invRowRaw("Makkah hotel distance", d.makkahDist + " m") : "")
       + (!d.shuttle && d.madinahDist ? invRowRaw("Madinah hotel distance", d.madinahDist + " m") : "")
       + (d.nights ? invRow("Nights", String(d.nights)) : "")
       + (d.ziyarat ? invRowAlways("Ziyarat", "Makkah & Madinah included") : "")
       + (d.child ? invRowAlways("Child without bed", uChild > 0 ? money(uChild) : "—") : "")
       + (uPkg ? invRow("Price per person", money(uPkg)) : "")
       + (uTotal ? invRow("Total ("+uPax+" person"+(uPax>1?"s":"")+")", money(uTotal)) : "")
       + (uPaid ? invRow("Advance paid", money(uPaid)) : "")
       + (uPaid ? invRowAlways("Remaining", money(Math.max(0, uTotal - uPaid))) : "")
       + '</table></div>';
    h += '<div style="border:1px solid var(--inv-line); border-radius:12px; padding:12px 14px; margin-top:12px;">'
       + '<div style="font-size:10.5px; font-weight:700; letter-spacing:2px; color:var(--inv-faint); margin-bottom:8px;">PASSENGERS ('+d.pax+')</div>';
    if(d.pax <= 1){
      h += '<table style="width:100%; border-collapse:collapse; font-size:13.5px;">'
         + invRow("Passenger", d.name)
         + (invCleanId(d.nic) ? invRowAlways("NIC / Passport", invCleanId(d.nic)) : "")
         + '</table>';
    } else {
      var names = (d.paxNames||[]), nics = (d.paxNics||[]);
      var n = Math.max(names.length, nics.length, Number(d.pax)||1);
      h += '<table style="width:100%; border-collapse:collapse; font-size:13px;">';
      for(var i = 0; i < n; i++){
        var nm = names[i]||"—", idn = invCleanId(nics[i]);
        h += '<tr><td style="padding:6px 4px; border-bottom:1px solid var(--inv-row); text-align:left; white-space:normal;"><b>'+up(nm)+'</b>'
           + (idn ? '<div style="font-size:11.5px; color:var(--inv-muted);">'+up(idn)+'</div>' : '')
           + '</td></tr>';
      }
      h += '</table>';
      if(!n) h += '<div class="hint" style="margin:0;">Passenger details missing — please fill the form.</div>';
    }
    h += '</div>';
  } else {
    var outSeats = (d.paxSeats && d.paxSeats.length) ? d.paxSeats : (d.seat ? [d.seat] : []);
    var retSeats = (d.paxRetSeats && d.paxRetSeats.length) ? d.paxRetSeats : (d.retSeat ? [d.retSeat] : []);
    h += '<div style="text-align:center; margin-top:8px;"><span style="display:inline-block; background:'+pnrBg+'; border:'+pnrBrd+'; border-radius:10px; padding:6px 18px; font-weight:700; font-size:22px; letter-spacing:3px; color:'+pnrTx+';">'+up(d.pnr)+'</span></div>'
    + invLegBlocks(d, outSeats, false)
    + invLegBlocks(d, retSeats, true);
    // Passengers
    h += '<div style="border:1px solid var(--inv-line); border-radius:12px; padding:12px 14px; margin-top:12px;">'
       + '<div style="font-size:10.5px; font-weight:700; letter-spacing:2px; color:var(--inv-faint); margin-bottom:8px;">PASSENGERS ('+d.pax+')</div>';
    if(d.pax <= 1){
      h += '<table style="width:100%; border-collapse:collapse; font-size:13.5px;">'
         + invRow("Passenger", d.name)
         + (invCleanId(d.nic) ? invRowAlways("NIC / Passport", invCleanId(d.nic)) : "")
         + (d.tkNo ? invRowAlways("Ticket number", d.tkNo) : "")
         + '</table>';
    } else {
      var names2 = (d.paxNames||[]), nics2 = (d.paxNics||[]);
      var n2 = Math.max(names2.length, nics2.length, Number(d.pax)||1);
      h += '<table style="width:100%; border-collapse:collapse; font-size:13px;">';
      for(var j = 0; j < n2; j++){
        var nm2 = names2[j]||"—", idn2 = invCleanId(nics2[j]);
        h += '<tr><td style="padding:6px 4px; border-bottom:1px solid var(--inv-row); text-align:left; white-space:normal;"><b>'+up(nm2)+'</b>'
           + (idn2 ? '<div style="font-size:11.5px; color:var(--inv-muted);">'+up(idn2)+'</div>' : '')
           + '</td></tr>';
      }
      h += '</table>';
      if(!n2) h += '<div class="hint" style="margin:0;">Passenger details missing — please fill the form.</div>';
    }
    h += '</div>';
    // Baggage — jaane aur aane ka weight alag ho to per-flight block mein print hota he
    var bag = invBagLabel(d.bag);
    var split = invBagSplit(d);
    h += '<div style="margin-top:10px; border:1px solid var(--inv-line); border-radius:10px; padding:7px 12px; display:flex; gap:14px; font-size:11.3px; color:var(--inv-body);">'
       + '<div style="flex:1;"><span style="color:var(--inv-faint); font-weight:700; letter-spacing:1px; font-size:9.5px;">HAND CARRY</span> &nbsp;<b>'+esc(d.hand)+' kg</b></div>'
       + (split ? '' : '<div style="flex:1;"><span style="color:var(--inv-faint); font-weight:700; letter-spacing:1px; font-size:9.5px;">CHECKED-IN</span> &nbsp;<b>'+esc(bag)+'</b></div>')
       + '</div>';
  }
  if(d.nr && d.docType !== "umrah") h += '<div style="margin-top:8px; font-size:11.3px; line-height:1.5; color:var(--inv-body);">⚠ Non-refundable — refund and change charges depend solely on the airline&rsquo;s policy.</div>';
  if(d.tmp && d.docType !== "umrah") h += '<div style="margin-top:4px; font-size:11.3px; line-height:1.5; color:var(--inv-body);">Temporary booking only — this booking can be cancelled at any time.</div>';
  if(d.docType !== "umrah"){
    h += '<div style="margin-top:12px; border:1px solid var(--inv-line); border-radius:12px; padding:10px 14px; background:var(--inv-soft);">'
       + '<div style="font-size:10.5px; font-weight:700; letter-spacing:2px; color:var(--inv-faint); margin-bottom:6px;">TRAVEL GUIDELINES</div>'
       + '<ul style="margin:0 0 0 16px; padding:0; font-size:11.3px; line-height:1.5; color:var(--inv-body);">'
       + '<li>Carry your original passport and valid visa (international) or original CNIC (domestic).</li>'
       + '<li>Arrive at the airport at least <b>4 hours</b> before international and <b>2 hours</b> before domestic departure.</li>'
       + '<li>Check-in closes about <b>60&ndash;90 minutes</b> before departure (international flights may close earlier).</li>'
       + '<li>Passport should normally be valid for at least <b>6 months</b> beyond the travel date.</li>'
       + '<li>Keep your ticket and documents ready at check-in, immigration and boarding; follow airline baggage rules.</li>'
       + '<li>Refund and change charges depend solely on the airline&rsquo;s policy.</li>'
       + '</ul></div>';
  } else {
    h += '<div style="margin-top:12px; border:1px solid var(--inv-line); border-radius:12px; padding:10px 14px; background:var(--inv-soft);">'
       + '<div style="font-size:10.5px; font-weight:700; letter-spacing:2px; color:var(--inv-faint); margin-bottom:6px;">TERMS &amp; CONDITIONS</div>'
       + '<ol style="margin:0 0 0 16px; padding:0; font-size:11.3px; line-height:1.5; color:var(--inv-body);">'
       + '<li>Send to embassy: visa charges will be charged separately.</li>'
       + '<li>No guarantee shall be provided for any decision, delay, objection, restriction, or any other matter arising from any concerned authority or airport-related authority.</li>'
       + '<li>Tickets are refundable / non-refundable subject to applicable airline policy and charges.</li>'
       + '<li>Hotel bookings are non-refundable and non-changeable under any circumstances.</li>'
       + '<li>Any delay / fee caused due to late payment or delayed submission of documents or any requirements such as &ldquo;send to embassy&rdquo; will be borne by the client.</li>'
       + '</ol></div>';
  }
  h += '</div>';
  return h;
}
