/* ---------- Fare card se seedha invoice (v3.43) ---------- */
function mezHM(iso){
  var m = String(iso||"").match(/T(\d{2}):(\d{2})/);
  return m ? (m[1] + ":" + m[2]) : "";
}
/* Ek leg (outbound ya return) ke invoice fields; pre = "inv" ya "invRet". */
function mezInvLegFields(g, pre, notes){
  var segs = (g && g.segments) || [];
  var o = {};
  o[pre + "From"] = String(g.from || "").toUpperCase();
  o[pre + "To"] = String(g.to || "").toUpperCase();
  o[pre + "FlightNo"] = segs.length ? String(segs[0].flight || "").trim().toUpperCase() : "";
  o[pre + "CxFlightNo"] = segs.length === 2 ? String(segs[1].flight || "").trim().toUpperCase() : "";
  o[pre + "Date"] = String(g.departure || "").slice(0, 10);
  o[pre + "Time"] = mezHM(g.departure);
  o[pre + "Arr"] = mezHM(g.arrival);
  o[pre + "CxFrom"] = ""; o[pre + "CxDate"] = ""; o[pre + "CxTime"] = ""; o[pre + "CxArr1"] = "";
  if(segs.length === 2){
    o[pre + "CxFrom"] = String(segs[0].to || "").toUpperCase();
    o[pre + "CxArr1"] = mezHM(segs[0].arrival);
    o[pre + "CxDate"] = String(segs[1].departure || "").slice(0, 10);
    o[pre + "CxTime"] = mezHM(segs[1].departure);
  } else if(segs.length > 2){
    notes.push((pre === "inv" ? "Outbound" : "Return") + " flight has " + (segs.length - 1)
      + " stops — please enter the connection manually");
  }
  return o;
}
function mezInvoiceFields(f, notes){
  var segs = f.segments || [];
  var legs = (f.legs && f.legs.length) ? f.legs : [{ from:(segs[0] || {}).from, to:(segs[segs.length - 1] || {}).to,
    departure:f.departure, arrival:f.arrival, segments:segs }];
  var round = f.trip_type === "round" && legs.length > 1;
  var code = String(f.airline_code || "").toUpperCase();
  var pf = { invDoc:"ticket", invTrip:round ? "round" : "one", invAir:invAirline(code) ? code : "other" };
  Object.assign(pf, mezInvLegFields(legs[0], "inv", notes));
  if(round) Object.assign(pf, mezInvLegFields(legs[1], "invRet", notes));
  else ["From","To","FlightNo","CxFrom","CxFlightNo","CxDate","CxTime","CxArr1"].forEach(function(s){ pf["invRet" + s] = ""; });
  if(f.trip_type === "multi" && legs.length > 1) notes.push("Multi-city: only the first leg was filled");
  /* Checked bag: sirf kg mein ho to bharein — pieces / pounds khud likhne honge. */
  var toks = mezBagTokens(f.baggage), counts = legs.map(function(g){ return Math.max(1, (g.segments || []).length); });
  var idx = 0, per = counts.map(function(c){
    var first = null;
    for(var i = 0; i < c && idx < toks.length; i++, idx++){ if(!first && toks[idx]) first = toks[idx]; }
    return first;
  });
  /* Do alag tickets: return ki baggage us ticket ki apni string se, warna
     outbound wala "30KG" return par NIL (0) chhap jata tha (v3.89). */
  var retToks = f.mixed ? mezBagTokens(f.baggage_ret) : null;
  if(retToks && retToks.length) per[1] = retToks[0] || null;
  if(f.mixed) notes.push("Separate tickets: please check the return airline/baggage manually");
  var bagKnown = String(f.baggage || "").trim() !== "" || (f.mixed && String(f.baggage_ret || "").trim() !== "");
  if(bagKnown && per.every(function(t){ return !t || t.unit === "kg"; })){
    pf.invBag = per[0] ? per[0].n : 0;
    pf.invBagRet = round ? String(per[1] ? per[1].n : 0) : "";
  } else if(bagKnown) notes.push("Baggage is not in kg — please enter it manually");
  var pax = f.pax || (MEZ.info && MEZ.info.pax) || {};
  pf.invPax = Math.max(1, (Number(pax.adults) || 1) + (Number(pax.children) || 0) + (Number(pax.infants) || 0));
  return pf;
}
function mezInvoiceFare(f){
  var notes = [];
  var pf = mezInvoiceFields(f, notes);
  /* Form mein pehle se likha naam / PNR rahe — sirf flight wala hissa badle. */
  var dr = invDraftRead();
  /* Pichle draft se sirf identity fields rakhein — doosre client ka NR stamp /
     meal / type naye invoice par na aaye. */
  var keepDraft = {};
  ["invClient","invNic1","invPnr","invPaxNames","invNicMulti","invSeat1","invSeats","invHand"].forEach(function(k){
    if(dr && dr.f && dr.f[k] != null) keepDraft[k] = dr.f[k];
  });
  invPrefill = Object.assign({}, keepDraft, pf);
  /* Ek passenger ka naam "Client name" box mein hota he, zyada hon to list mein —
     ginti badle to likha hua naam / NIC saath jaye. */
  if(pf.invPax > 1){
    if(!String(invPrefill.invPaxNames || "").trim()) invPrefill.invPaxNames = invPrefill.invClient || "";
    if(!String(invPrefill.invNicMulti || "").trim()) invPrefill.invNicMulti = invPrefill.invNic1 || "";
  } else {
    if(!String(invPrefill.invClient || "").trim()) invPrefill.invClient = String(invPrefill.invPaxNames || "").split("\n")[0] || "";
    if(!String(invPrefill.invNic1 || "").trim()) invPrefill.invNic1 = String(invPrefill.invNicMulti || "").split("\n")[0] || "";
  }
  invPaxCount = pf.invPax;
  invAutoGen = false;
  /* Draft mein jo sale chuni hui thi, link wohi rahe. */
  invLinkId = (dr && dr.link) || null;
  switchTab("invoice");
  appToast("Flight details filled in the invoice form — enter the name and PNR, then press Generate."
    + (notes.length ? " (" + notes.join("; ") + ")" : ""));
}
