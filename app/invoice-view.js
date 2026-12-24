function viewInvoice(){
  var st = S.settings;
  try{ airportsCache(function(){}); }catch(e){}
  var airOpts = '<option value="">— Select airline (logo + name) —</option>'
              + INV_AIRLINES.map(function(a){ return '<option value="'+esc(a.c)+'">'+esc(a.n)+' ('+esc(a.c)+')</option>'; }).join("")
              + '<option value="other">Other / none</option>';
  var html = "";
  html += '<div class="card inv-form inv-card"><h2>Invoice / Ticket — for the client</h2>';
  html += '<div class="sec-head">Type &amp; airline</div>';
  html += '<div class="row"><div><label for="invDoc">Invoice type</label><select id="invDoc"><option value="ticket">Ticket (flight)</option><option value="umrah">Umrah package</option></select></div>'
        + '<div class="umrah-hide"><label for="invTrip">Trip type</label><select id="invTrip"><option value="one">One-way</option><option value="round">Round trip (return flight)</option></select></div>'
        + '<div class="umrah-hide"><label for="invAir">Airline</label><select id="invAir">'+airOpts+'</select></div></div>';
  var saleOpts = '<option value="">— Not linked to any sale —</option>';
  (S.tickets||[]).slice().sort(function(a,b){ return String(b.date||"").localeCompare(String(a.date||"")); }).slice(0,300).forEach(function(t){
    saleOpts += '<option value="'+esc(t.id)+'"'+(t.id===invLinkId?' selected':'')+'>'+esc(dmy(t.date))+' — '+esc(t.client||"")+' — '+money(ticketNet(t))+(ticketAdj(t)?' (adj −'+esc(money(ticketAdj(t)))+')':'')+(t.kind?' ('+esc(t.kind)+')':'')+'</option>';
  });
  html += '<div class="row" style="margin-top:8px;"><div><label for="invLinkSale">Link this invoice to a sale (optional)</label><select id="invLinkSale">'+saleOpts+'</select>'
        + '<div class="hint" id="invLinkStatus">'+(invLinkId?'This invoice will be saved with the selected sale.':'Not every client needs an invoice — leave this empty if not needed.')+'</div></div></div>';
  html += '<label style="display:flex; gap:8px; align-items:center; margin-top:8px;"><input type="checkbox" id="invSaveIt" style="width:auto" checked> Save this invoice (default) — uncheck karein to sirf generate hogi, save nahi hogi</label>';
  html += '<div id="invUmrahWrap" style="display:none; border:1px dashed var(--line); border-radius:12px; padding:10px; margin-top:10px;">'
        + '<div style="font-weight:700; font-size:13px; margin-bottom:6px;">Umrah package details</div>'
        + '<div class="row"><div><label for="invBed">Bed type</label><select id="invBed"><option>Single</option><option>Double</option><option>Triple</option><option>Quad</option><option>Sharing</option></select></div>'
        + '<div><label for="invBeds">Beds (quantity)</label><input type="number" id="invBeds" min="0" value="1" inputmode="numeric"></div>'
        + '<div><label for="invFlightType">Flight</label><select id="invFlightType"><option>Direct</option><option>Connecting</option></select></div></div>'
        + '<div class="row" style="margin-top:8px;"><div><label for="invHotel">Hotel (optional)</label><input id="invHotel" placeholder="Hotel name, Makkah/Madinah" autocomplete="off"></div>'
        + '<div><label for="invNights">Nights (optional)</label><input type="number" id="invNights" min="0" inputmode="numeric" placeholder="e.g. 14"></div></div>'
        + '<div class="row" style="margin-top:8px;"><div><label for="invMakkahDist">Makkah hotel distance (meters)</label><input type="number" id="invMakkahDist" min="0" inputmode="numeric" placeholder="e.g. 300"></div>'
        + '<div><label for="invMadinahDist">Madinah hotel distance (meters)</label><input type="number" id="invMadinahDist" min="0" inputmode="numeric" placeholder="e.g. 500"></div></div>'
        + '<div class="row" style="margin-top:8px; align-items:center;">'
        + '<label style="display:flex; gap:8px; align-items:center; margin:0;"><input type="checkbox" id="invShuttle" style="width:auto"> Shuttle service (hide hotel distance)</label>'
        + '<label style="display:flex; gap:8px; align-items:center; margin:0;"><input type="checkbox" id="invZiyarat" style="width:auto"> Makkah &amp; Madinah Ziyarat included</label>'
        + '</div>'
        + '<label style="margin-top:8px; display:flex; gap:8px; align-items:center;"><input type="checkbox" id="invChild" style="width:auto"> Child without bed (alag price ke saath)</label>'
        + '<div class="row" id="invChildPriceRow" style="margin-top:8px; display:none;"><div><label for="invChildPrice">Child without bed — price (Rs)</label><input type="number" id="invChildPrice" min="0" inputmode="decimal" placeholder="e.g. 75000"></div></div>'
        + '<div class="row" style="margin-top:8px;"><div><label for="invPkg">Price per person (Rs)</label><input type="number" id="invPkg" min="0" inputmode="decimal" placeholder="e.g. 250000"></div>'
        + '<div><label for="invPaid">Advance paid (Rs)</label><input type="number" id="invPaid" min="0" inputmode="decimal" placeholder="e.g. 100000"></div></div>'
        + '<div class="hint">Total and remaining are calculated from the number of passengers.</div>'
        + '</div>';
  html += '<div class="sec-head">Passengers</div>';
  html += '<div class="row" style="margin-top:8px;"><div class="umrah-hide"><label for="invPnr">PNR / Booking ref</label><input id="invPnr" maxlength="8" placeholder="ABC123" autocomplete="off" style="text-transform:uppercase; letter-spacing:2px; font-weight:700;"></div>'
        + '<div><label for="invPax">Number of passengers</label><input type="number" id="invPax" min="1" value="'+invPaxCount+'" inputmode="numeric"></div></div>';
  html += '<div class="row" style="margin-top:8px;'+(invPaxCount>1?' display:none;':'')+'" id="invTkRow"><div><label for="invClient" id="invClientLabel">Client name</label><input id="invClient" placeholder="Passenger name" autocomplete="off" style="text-transform:uppercase;"></div>'
        + '<div class="umrah-hide"><label for="invTk">Ticket number</label><input id="invTk" placeholder="Ticket number" autocomplete="off" style="text-transform:uppercase;"></div></div>';
  html += '<div class="row" style="margin-top:8px;'+(invPaxCount>1?' display:none;':'')+'" id="invNicRow"><div><label for="invNic1">NIC / Passport</label><input id="invNic1" placeholder="NIC or Passport number" autocomplete="off" style="text-transform:uppercase;"></div>'
        + '<div class="umrah-hide"><label for="invSeat1">Outbound seat (optional)</label><input id="invSeat1" placeholder="e.g. 12A" autocomplete="off" style="text-transform:uppercase;"></div></div>';
  if(invPaxCount <= 1){
    html += '<div class="row retseat" style="margin-top:8px; display:none;"><div><label for="invRetSeat1">Return seat (optional)</label><input id="invRetSeat1" placeholder="e.g. 14C" autocomplete="off" style="text-transform:uppercase;"></div></div>';
  }
  html += '<div class="grid2" id="invPaxListRow" style="margin-top:8px;'+(invPaxCount>1?'':' display:none;')+'">'
        + '<div><label for="invPaxNames">Passengers (one name per line — press Enter)</label><textarea id="invPaxNames" rows="'+Math.max(3, invPaxCount)+'" placeholder="Ali Khan&#10;Sana Khan&#10;Bilal Ahmed" style="text-transform:uppercase;"></textarea></div>'
        + '<div><label for="invNicMulti">NIC / Passport (same order — one per line)</label><textarea id="invNicMulti" rows="'+Math.max(3, invPaxCount)+'" placeholder="42101-1234567-1&#10;AB1234567&#10;42201-7654321-9" style="text-transform:uppercase;"></textarea></div>'
        + '<div class="umrah-hide" style="grid-column:1/-1;"><label for="invSeats">Outbound seats (optional — same order, one per line)</label><textarea id="invSeats" rows="'+Math.max(2, invPaxCount)+'" placeholder="12A&#10;12B&#10;14C" style="text-transform:uppercase;"></textarea></div>'
        + '<div class="retseat" style="grid-column:1/-1; display:none;"><label for="invRetSeats">Return seats (optional — same order, one per line)</label><textarea id="invRetSeats" rows="'+Math.max(2, invPaxCount)+'" placeholder="14C&#10;14D&#10;16A" style="text-transform:uppercase;"></textarea></div>'
        + '<div style="grid-column:1/-1;"><div class="hint">Names, NIC/Passport and seats match line by line (first line = first passenger). Press Enter for a new line. Any seat left empty is hidden on the invoice.</div></div></div>';
  html += '<div class="sec-head umrah-hide">Flight details</div>';
  html += '<div id="invFlightWrap">';
  html += '<div class="row" style="margin-top:8px; align-items:flex-start;"><div><label for="invFrom">From (airport)</label><input id="invFrom" placeholder="Country / city / code (KHI ya Karachi)" style="text-transform:uppercase;" autocomplete="off"><div class="hint airport-info" style="margin-top:2px;"></div></div>'
        + '<div class="inv-arrow" style="flex:0 0 auto; text-align:center; color:var(--muted);">→</div>'
        + '<div><label for="invTo">To (airport)</label><input id="invTo" placeholder="Country / city / code (DXB ya Dubai)" style="text-transform:uppercase;" autocomplete="off"><div class="hint airport-info" style="margin-top:2px;"></div></div></div>';
  html += '<div class="row" style="margin-top:8px;"><div><label for="invFlightNo">Flight number (optional)</label><input id="invFlightNo" placeholder="e.g. PA 110" style="text-transform:uppercase;" autocomplete="off"><div class="hint">Leave empty to hide on invoice.</div></div></div>';
  html += '<div class="row dt-row" style="margin-top:8px; align-items:flex-start;"><div><label for="invDate">Departure date</label><input type="date" id="invDate" value="'+today()+'"><div class="hint"></div></div>'
        + '<div><label for="invTime">Departure time</label><input type="time" id="invTime"><div class="hint"></div></div>'
        + '<div><label for="invArr">Arrival time (optional)</label><input type="time" id="invArr"><div class="hint">Local time at destination — leave empty to hide.</div></div></div>';
  html += '<div style="margin-top:8px;"><button type="button" class="btn small" id="invCxToggle">＋ Add connection / layover (optional)</button>'
        + '<div id="invCxWrap" class="inv-sub" style="display:none; border:1px dashed var(--line); border-radius:10px; padding:9px; margin-top:6px;">'
        + '<div class="row" style="margin-top:0; align-items:flex-end;"><div><label for="invCxFrom">Connecting from (airport)</label><input id="invCxFrom" placeholder="e.g. DXB — where you change planes" style="text-transform:uppercase;" autocomplete="off"><div class="hint airport-info" style="margin-top:2px;"></div></div></div>'
        + '<div class="row dt-row" style="margin-top:8px; align-items:flex-start;"><div><label for="invCxDate">Connection date</label><input type="date" id="invCxDate"><div class="hint">Follows the departure date — change only if next day.</div></div>'
        + '<div><label for="invCxArr1">First flight arrival (at connection)</label><input type="time" id="invCxArr1"><div class="hint">Layover is calculated from this.</div></div>'
        + '<div><label for="invCxTime">Connection departure time</label><input type="time" id="invCxTime"><div class="hint"></div></div></div>'
        + '<div class="row" style="margin-top:8px;"><div><label for="invCxFlightNo">Connecting flight number (optional)</label><input id="invCxFlightNo" placeholder="e.g. EK 601" style="text-transform:uppercase;" autocomplete="off"><div class="hint">Second flight (connection to destination). Leave empty to hide.</div></div></div>'
        + '<div class="hint">Second leg flies from the connection airport to the main destination — its arrival time is the main arrival. Both legs and the layover print like a real airline itinerary.</div>'
        + '</div></div>';
  html += '</div>';
  html += '<div id="invRetWrap" class="inv-sub" style="display:none; border:1px dashed var(--line); border-radius:12px; padding:10px; margin-top:10px;">'
        + '<div style="font-weight:700; font-size:13px; margin-bottom:6px;">Return flight</div>'
        + '<div class="row"><div><label for="invRetFrom">From (airport)</label><input id="invRetFrom" placeholder="Country / city / code" style="text-transform:uppercase;" autocomplete="off"><div class="hint airport-info" style="margin-top:2px;"></div></div>'
        + '<div class="inv-arrow" style="flex:0 0 auto; text-align:center; color:var(--muted);">→</div>'
        + '<div><label for="invRetTo">To (airport)</label><input id="invRetTo" placeholder="Country / city / code" style="text-transform:uppercase;" autocomplete="off"><div class="hint airport-info" style="margin-top:2px;"></div></div></div>'
        + '<div class="row" style="margin-top:8px;"><div><label for="invRetFlightNo">Return flight number (optional)</label><input id="invRetFlightNo" placeholder="e.g. PA 111" style="text-transform:uppercase;" autocomplete="off"><div class="hint">Leave empty to hide on invoice.</div></div></div>'
        + '<div class="row dt-row" style="margin-top:8px; align-items:flex-start;"><div><label for="invRetDate">Return date</label><input type="date" id="invRetDate"><div class="hint"></div></div>'
        + '<div><label for="invRetTime">Return time</label><input type="time" id="invRetTime"><div class="hint"></div></div>'
        + '<div><label for="invRetArr">Arrival time (optional)</label><input type="time" id="invRetArr"><div class="hint">Local time at destination — leave empty to hide.</div></div></div>'
        + '<div style="margin-top:8px;"><button type="button" class="btn small" id="invRetCxToggle">＋ Add return connection / layover (optional)</button>'
        + '<div id="invRetCxWrap" class="inv-sub" style="display:none; border:1px dashed var(--line); border-radius:10px; padding:9px; margin-top:6px;">'
        + '<div class="row" style="margin-top:0; align-items:flex-end;"><div><label for="invRetCxFrom">Connecting from (airport)</label><input id="invRetCxFrom" placeholder="e.g. DXB — where you change planes" style="text-transform:uppercase;" autocomplete="off"><div class="hint airport-info" style="margin-top:2px;"></div></div></div>'
        + '<div class="row dt-row" style="margin-top:8px; align-items:flex-start;"><div><label for="invRetCxDate">Connection date</label><input type="date" id="invRetCxDate"><div class="hint">Follows the return date — change only if next day.</div></div>'
        + '<div><label for="invRetCxArr1">First flight arrival (at connection)</label><input type="time" id="invRetCxArr1"><div class="hint">Layover is calculated from this.</div></div>'
        + '<div><label for="invRetCxTime">Connection departure time</label><input type="time" id="invRetCxTime"><div class="hint"></div></div></div>'
        + '<div class="row" style="margin-top:8px;"><div><label for="invRetCxFlightNo">Connecting flight number (optional)</label><input id="invRetCxFlightNo" placeholder="e.g. EK 602" style="text-transform:uppercase;" autocomplete="off"><div class="hint">Second return flight (connection to destination). Leave empty to hide.</div></div></div>'
        + '<div class="hint">Second leg flies from the connection airport to the main destination — its arrival time is the return arrival. Both legs and the layover print like a real airline itinerary.</div>'
        + '</div></div></div>';
  html += '<div class="sec-head umrah-hide">Baggage &amp; options</div>';
  html += '<div class="row umrah-hide" style="margin-top:8px;"><div><label for="invHand">Hand carry (kg)</label><input type="number" id="invHand" min="0" value="7" inputmode="decimal"></div>'
        + '<div><label for="invBag">Checked-in bag - going (kg)</label><input type="number" id="invBag" min="0" value="0" inputmode="decimal"><div class="hint">0 = NIL (no checked bag)</div></div><div class="retbag umrah-hide" style="display:none;"><label for="invBagRet">Checked-in bag - return (kg)</label><input type="number" id="invBagRet" min="0" inputmode="decimal"><div class="hint">Empty = same as going / 0 = NIL. Different weights print under each flight.</div></div></div>';
  html += '<div class="row umrah-hide" style="margin-top:8px; align-items:center;">'
        + '<label style="display:flex; gap:8px; align-items:center; margin:0;"><input type="checkbox" id="invNR" style="width:auto"'+(st.invNR?' checked':'')+'> Non-refundable (adds the NON-REFUNDABLE stamp)</label>'
        + '<label style="display:flex; gap:8px; align-items:center; margin:0;"><input type="checkbox" id="invMeal" style="width:auto"> Meal included (show on invoice)</label>'
        + '<label style="display:flex; gap:8px; align-items:center; margin:0;"><input type="checkbox" id="invTmp" style="width:auto"> Temporary booking (adds the &ldquo;temporary booking only&rdquo; notice)</label>'
        + '</div>';
  html += '<div class="hint umrah-hide" id="nrHint" style="margin-top:2px;"></div>';
  html += '<button class="btn primary" id="genInv">Generate Invoice</button>';
  html += '<div class="hint" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">Jo likhte hain wo is device par khud mehfooz rehta he — WhatsApp dekh kar wapas aayein to form wahin se milega.'
        + '<button type="button" class="btn small" id="invDraftReset" style="margin-top:0;">Form khali karein</button></div>';
  html += '<button class="btn" id="invPrintBtn" style="display:none; background:var(--blue); color:var(--on-accent);">Print / Save as PDF (A4)</button>';
  html += '<div id="invShareRow" style="display:none; gap:6px; margin-top:8px; flex-wrap:nowrap;">'
        + '<button class="btn small" id="invShareWa" data-label="WhatsApp" style="flex:1 1 0; min-width:0; margin-top:0; background:var(--wa-bg); color:var(--wa-ink); padding:8px 3px; font-size:11.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">WhatsApp</button>'
        + '<button class="btn small" id="invShareEmail" data-label="Email" style="flex:1 1 0; min-width:0; margin-top:0; background:var(--blue); color:var(--on-accent); padding:8px 3px; font-size:11.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">Email</button>'
        + '<button class="btn small" id="invShareFile" data-label="Files" title="Save this invoice to the shared Ticket Files" style="flex:1 1 0; min-width:0; margin-top:0; background:var(--file-bg); color:var(--wa-ink); padding:8px 3px; font-size:11.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">Files</button>'
        + '<button class="btn small" id="invShareBlip" data-label="Blip" style="flex:1 1 0; min-width:0; margin-top:0; background:var(--blip-bg); color:var(--on-accent); padding:8px 3px; font-size:11.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">Blip</button>'
        + '</div>';
  html += '<button class="btn" id="invCloseBtn" style="display:none; background:var(--red); color:var(--on-accent);">✕ Close invoice — naya banayein</button>';
  html += '<div class="hint" id="invShareStatus" style="color:var(--green);"></div>';
  html += '<div class="hint" id="invShareHint" style="display:none;">Phone par PDF share sheet khulti hai — WhatsApp / Email / Blip choose karein. Computer par PDF download hoti hai. <b>Files</b> button invoice ko shared Ticket Files mein save karta hai — phir mobile, Sarmad ya staff kisi bhi device se WhatsApp/Share kar sakta hai (LocalSend ki zaroorat nahi). <b>Email</b> button Gmail compose kholta hai (PDF manually attach karni hoti hai — browser auto-attach allow nahi karta). Blip ko browser direct nahi khol sakta; PDF download karke app mein file select karein.</div>';
  html += '<div class="hint">To send it to the client: press Generate, then use the share buttons or Print / Save as PDF. The non-refundable stamp is manual — tick it only when needed.</div>';
  html += '</div>';
  html += '<div id="invOut"></div>';
  var invs = (S.invoices||[]).slice().sort(function(a,b){ return (b.savedAt||0)-(a.savedAt||0); });
  if(invs.length){
    html += '<div class="card" data-collapse="invlist"><h2>Saved invoices ('+invs.length+')</h2>';
    html += '<div class="hint" style="margin-top:0;">Sale se link ki gayi invoices us sale ke sath save hoti hain (Tickets tab ka Invoice button). Ye list un invoices ki hai jo kisi sale se link nahi thin.</div>';
    invs.slice(0, 80).forEach(function(x){
      var ix = x.d || {};
      html += '<div style="display:flex; gap:8px; align-items:center; border-bottom:1px solid var(--line); padding:7px 0;">'
            + '<div style="flex:1; min-width:0;"><b>'+esc(ix.name || (ix.paxNames||[])[0] || "")+'</b>'
            + '<div class="hint" style="margin:0;">'+esc(dmy(x.date))+(ix.pnr && ix.pnr !== "UMRAH" ? ' · PNR '+esc(ix.pnr) : '')+(ix.docType === "umrah" ? ' · Umrah' : '')+'</div></div>'
            + '<button class="btn small inv-share" data-id="'+esc(x.id)+'" data-label="Share" style="flex:0 0 auto;">Share</button>'
            + '<button class="btn small inv-open" data-id="'+esc(x.id)+'" style="flex:0 0 auto;">Open</button>'
            + '<button class="del inv-del" data-id="'+esc(x.id)+'">✕</button></div>';
    });
    html += '</div>';
  }
  return html;
}
function airLinkFix(u){
  u = String(u||"").trim();
  if(!u) return "";
  if(!/^https?:\/\//i.test(u)) u = "https://" + u;
  return u;
}
function airHash(s){
  var h1 = 5381, h2 = 52711, str = "abtravels:" + String(s||"");
  for(var i=0;i<str.length;i++){ var c = str.charCodeAt(i); h1 = ((h1*33) ^ c) >>> 0; h2 = ((h2*31) + c) >>> 0; }
  return ("00000000"+h1.toString(16)).slice(-8) + ("00000000"+h2.toString(16)).slice(-8);
}
function airNameOpts(){
  var o = '<option value="">- Select airline -</option>';
  INV_AIRLINES.forEach(function(a){ o += '<option value="'+esc(a.n)+'">'+esc(a.n)+' ('+esc(a.c)+')</option>'; });
  (S.airlineIds||[]).forEach(function(a){
    var found = false;
    INV_AIRLINES.forEach(function(x){ if(x.n === a.name) found = true; });
    if(!found) o += '<option value="'+esc(a.n)+'">'+esc(a.n)+'</option>';
  });
  return o;
}
function viewAirIds(){
  if(!S.settings.airPw){
    return '<div class="card" style="max-width:560px; margin:0 auto;"><h2>Airline IDs — set a password</h2>'
      + '<div class="hint">Save your airline login IDs and passwords here. Set a password now — it will be asked every time this section is opened. The data is saved with your backup and Google Sheet like the rest of the app.</div>'
      + '<label for="airPw1">New password</label><input type="password" id="airPw1" autocomplete="new-password">'
      + '<label for="airPw2" style="margin-top:8px;">Confirm password</label><input type="password" id="airPw2" autocomplete="new-password">'
      + '<button class="btn primary" id="airPwSave" style="margin-top:10px">Save password</button>'
      + '</div>';
  }
  if(!airUnlocked){
    return '<div class="card" style="max-width:560px; margin:0 auto;"><h2>Airline IDs — locked</h2>'
      + '<div class="hint">Enter the password to open your airline IDs.</div>'
      + '<label for="airPwIn">Password</label><input type="password" id="airPwIn" autocomplete="current-password">'
      + '<button class="btn primary" id="airPwGo" style="margin-top:10px">Unlock</button>'
      + '<div class="hint" id="airPwMsg" style="color:var(--red);"></div>'
      + '<button class="btn small" id="airPwForgot" style="margin-top:12px; background:var(--red); color:var(--on-accent);">Forgot password</button>'
      + '<div class="hint">Forgot password resets the lock and clears the saved airline IDs (they can be added again).</div>'
      + '</div>';
  }
  var list = S.airlineIds || [];
  var html = '<div class="card"><h2>Airline IDs &amp; passwords</h2>';
  html += '<div class="hint">Office use only. This section locks again as soon as you switch to another tab.</div>';
  html += '<div class="row" style="margin-top:8px;"><div><label for="airName">Airline</label><select id="airName">'+airNameOpts()+'</select></div>'
        + '<div><label for="airLogin">Login / ID</label><input id="airLogin" data-preserve-case autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Agent ID / email" autocomplete="off"></div></div>';
  html += '<div class="row" style="margin-top:8px;"><div><label for="airPass">Password</label><input id="airPass" type="password" data-preserve-case autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Password" autocomplete="off"></div>'
        + '<div><label for="airNote">Note (optional)</label><input id="airNote" placeholder="e.g. agent account" autocomplete="off"></div></div>';
  html += '<div class="row" style="margin-top:8px;"><div><label for="airLink">Login page link (optional — you add it yourself)</label><input id="airLink" type="url" data-preserve-case autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://www.airline.com/login" autocomplete="off"></div></div>';
  html += '<button class="btn green" id="airAdd">Add airline ID</button>';
  html += '</div>';
  if(list.length){
    html += '<div class="card"><h2>Saved IDs ('+list.length+')</h2><table><tr><th>Airline</th><th>Login / ID</th><th>Password</th><th></th></tr>';
    list.forEach(function(a){
      var shown = !!airShow[a.id];
      html += '<tr><td><b>'+esc(a.name)+'</b>'+(a.link?' <button class="del air-open" data-id="'+esc(a.id)+'" title="Open login page" style="background:var(--green-bg); color:var(--green);">↗</button>':'')+(a.note?'<div style="font-size:12px; color:var(--muted);">'+esc(a.note)+'</div>':'')+'</td>'
            + '<td data-preserve-case style="font-family:monospace; word-break:break-all;">'+esc(a.login)+' <button class="del air-copy" data-id="'+esc(a.id)+'" data-f="login" style="background:var(--blue-bg); color:var(--blue);" title="Copy">⧉</button></td>'
            + '<td data-preserve-case style="font-family:monospace; word-break:break-all;">'+(shown?esc(a.pass):'••••••••')+' <button class="del air-copy" data-id="'+esc(a.id)+'" data-f="pass" style="background:var(--blue-bg); color:var(--blue);" title="Copy">⧉</button>'
            + '<button class="del air-show" data-id="'+esc(a.id)+'" style="background:var(--tone-64748b); color:var(--on-accent); margin-left:4px;">'+(shown?'Hide':'Show')+'</button></td>'
            + '<td><button class="del air-edit" data-id="'+esc(a.id)+'" style="background:var(--blue-bg); color:var(--blue); margin-right:4px;"><svg class="ib" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l10-10-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></button><button class="del air-del" data-id="'+esc(a.id)+'">✕</button></td></tr>';
    });
    html += '</table><button class="btn small" id="airPwChange" style="margin-top:10px;">Change password</button></div>';
  } else {
    html += '<div class="card"><div class="empty">No airline IDs saved yet.</div></div>';
  }
  return html;
}
function applyInvDocType(){
  var dsel = document.getElementById("invDoc");
  var um = !!(dsel && dsel.value === "umrah");
  [].forEach.call(document.querySelectorAll(".umrah-hide"), function(x){ x.style.display = um ? "none" : ""; });
  var tsel = document.getElementById("invTrip");
  var round = !um && !!(tsel && tsel.value === "round");
  [].forEach.call(document.querySelectorAll(".retseat"), function(x){ x.style.display = round ? "" : "none"; });
  [].forEach.call(document.querySelectorAll(".retbag"), function(x){ x.style.display = round ? "" : "none"; });
  var rw = document.getElementById("invRetWrap");
  if(rw) rw.style.display = round ? "block" : "none";
  if(um){ var h = document.getElementById("nrHint"); if(h) h.textContent = ""; }
  var cl = document.getElementById("invClientLabel");
  if(cl) cl.textContent = um ? "Passenger name (first passenger — isi naam se invoice save hogi)" : "Client name";
  invCxAuto();
}
/* Connecting flight (2nd leg) — show/hide the extra fields */
function invCxSet(which, open){
  var isOut = which === "out";
  var t = document.getElementById(isOut ? "invCxToggle" : "invRetCxToggle");
  var w = document.getElementById(isOut ? "invCxWrap" : "invRetCxWrap");
  if(!t || !w) return;
  w.style.display = open ? "block" : "none";
  w.setAttribute("data-open", open ? "1" : "0");
  t.textContent = open
    ? "− Remove " + (isOut ? "" : "return ") + "connection"
    : "＋ Add " + (isOut ? "" : "return ") + "connection / layover (optional)";
}
function invCxAuto(){
  [["out","invCx","invDate"],["ret","invRetCx","invRetDate"]].forEach(function(p){
    var f = document.getElementById(p[1]+"From"), cd = document.getElementById(p[1]+"Date");
    if(f && String(f.value||"").trim()) invCxSet(p[0], true);
    if(cd){
      var autoIso = invCxDateFor(p[0]);
      if(!cd.value && autoIso){ cd.value = autoIso; syncDateDisplay(cd); }
      else if(cd.value && autoIso && isoDate(cd.value) !== autoIso) cd.setAttribute("data-manual","1");
    }
  });
}
/* Connection date = main departure/return date, +1 din agar pehli flight raat ke baad utarti hai */
function invCxDateFor(which){
  var pre = which === "out" ? "invCx" : "invRetCx";
  var md = document.getElementById(which === "out" ? "invDate" : "invRetDate");
  var mt = document.getElementById(which === "out" ? "invTime" : "invRetTime");
  var a1 = document.getElementById(pre + "Arr1");
  var ct = document.getElementById(pre + "Time");
  if(!md || !md.value) return "";
  var iso = isoDate(md.value);
  if(!iso) return "";
  var mins = function(t){ return Number(t.slice(0,2))*60 + Number(t.slice(3,5)); };
  var dep = parseTimeInput((mt && mt.value) || "");
  var arr = parseTimeInput((a1 && a1.value) || "");
  var cxt = parseTimeInput((ct && ct.value) || "");
  var days = 0;
  if(dep && arr && mins(arr) < mins(dep)) days = 1;
  /* Agli flight aadhi raat ke baad ho (22:30 utre, 01:15 par agli) to wo agle din he. */
  if(arr && cxt && mins(cxt) < mins(arr)) days += 1;
  return invIsoAddDays(iso, days);
}
/* Connection date follows the main departure/return date unless the user changed it */
function invCxSyncDate(which){
  var pre = which === "out" ? "invCx" : "invRetCx";
  var cd = document.getElementById(pre + "Date");
  if(!cd) return;
  if(cd.getAttribute("data-manual") === "1") return;
  var iso = invCxDateFor(which);
  if(!iso) return;
  cd.value = iso;
  syncDateDisplay(cd);
}
function readInvCx(prefix, mainLeg){
  var from = String(((document.getElementById(prefix+"From")||{}).value||"")).trim().toUpperCase();
  if(!from) return null;
  var dt = readDate(prefix+"Date", false); if(dt === null) return undefined;
  var tm = readTime(prefix+"Time"); if(tm === null) return undefined;
  if(!tm){
    alert("Please enter the connecting flight's departure time.");
    var te = document.getElementById(prefix+"Time"); if(te) te.focus();
    return undefined;
  }
  var a1 = readTime(prefix+"Arr1"); if(a1 === null) return undefined;
  if(!a1){
    alert("Please enter the first flight's arrival time at the connection airport — it is needed for the layover time.");
    var ae = document.getElementById(prefix+"Arr1"); if(ae) ae.focus();
    return undefined;
  }
  var to = (mainLeg && mainLeg.to) || "";
  var arr = (mainLeg && mainLeg.arr) || "";
  var date = dt || (mainLeg && mainLeg.date) || "";
  return { from:from, to:to, date:date, time:tm, arr:arr, arr1:a1,
           flightNo: String(((document.getElementById(prefix+"FlightNo")||{}).value||"")).trim().toUpperCase(),
           dateTxt: date ? dmy(date) : "", timeTxt: invTimeTxt(tm), arrTxt: invTimeTxt(arr), arr1Txt: invTimeTxt(a1) };
}
/* ---------- Print: halki lines gehri (v3.45) ----------
   Invoice ke boxes aur rows ki lines #e5e7eb / #f3f4f6 jaisi halki grey hain —
   screen par theek, magar printer par nazar nahi aatin (aur A4 par fit karne ke
   liye page chhota ho to 1px line aur patli ho jati he). Print ki copy mein har
   halki border gehri kar di jati he; screen wali invoice waisi hi rehti he. */
var INV_PRINT_BOX = "#111827", INV_PRINT_RULE = "#374151";
function invPrintInk(color, box){
  var s = String(color || "").trim().toLowerCase(), r, g, b, a = 1, m;
  if((m = s.match(/^#([0-9a-f]{3,8})$/))){
    var h = m[1];
    if(h.length === 3 || h.length === 4) h = h.replace(/./g, "$&$&");
    if(h.length !== 6 && h.length !== 8) return "";
    r = parseInt(h.slice(0,2), 16); g = parseInt(h.slice(2,4), 16); b = parseInt(h.slice(4,6), 16);
    if(h.length === 8) a = parseInt(h.slice(6,8), 16) / 255;
  } else if((m = s.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,\/]+([\d.]+%?))?\s*\)$/))){
    r = Number(m[1]); g = Number(m[2]); b = Number(m[3]);
    if(m[4] !== undefined) a = /%$/.test(m[4]) ? parseFloat(m[4]) / 100 : Number(m[4]);
  } else return "";
  if(!(a > 0)) return "";
  function lum(al){
    function ch(v){ return al * v + (1 - al) * 255; }
    return (0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)) / 255;
  }
  if(lum(a) < 0.62) return "";                                  // pehle se gehri
  if(a < 1 && lum(1) < 0.62) return "rgb(" + r + ", " + g + ", " + b + ")";   // rang wahi, bina transparency
  return box ? INV_PRINT_BOX : INV_PRINT_RULE;
}
function invPrintDarken(root, minPx){
  if(!root) return 0;
  var sides = ["Top", "Right", "Bottom", "Left"], changed = 0;
  var els = [root].concat([].slice.call(root.querySelectorAll("[style]")));
  els.forEach(function(el){
    if(!el.style || String(el.tagName || "").toUpperCase() === "IMG") return;
    var have = sides.filter(function(sd){
      var st = el.style["border" + sd + "Style"];
      return st && st !== "none" && st !== "hidden";
    });
    have.forEach(function(sd){
      var ink = invPrintInk(el.style["border" + sd + "Color"], have.length === 4);
      if(ink){ el.style["border" + sd + "Color"] = ink; changed++; }
      var w = parseFloat(el.style["border" + sd + "Width"]);
      if(minPx > 0 && w > 0 && w < minPx) el.style["border" + sd + "Width"] = minPx.toFixed(2) + "px";
    });
  });
  return changed;
}
function printInvoice(){
  if(!lastInv && !document.getElementById("invPrint")){ alert("Press Generate Invoice first."); return; }
  // Umrah invoice par PNR nahi hota — PDF filename "PassengerName-Umrah" banta hai
  var isUmrahPrint = (((document.getElementById("invDoc")||{}).value) === "umrah") || (((lastInv||{}).docType) === "umrah");
  var pnr = isUmrahPrint ? "" : (((document.getElementById("invPnr")||{}).value||"").toUpperCase() || ((lastInv||{}).pnr && (lastInv||{}).pnr !== "UMRAH" ? (lastInv||{}).pnr : ""));
  var paxName = ((document.getElementById("invClient")||{}).value||"").trim() || ((lastInv||{}).name||"") || ((lastInv||{}).paxNames||[])[0] || "";
  paxName = String(paxName).replace(/[\\/:*?"<>|]+/g,"").replace(/\s+/g,"-");
  var fileName = (paxName ? paxName + "-" : "") + (pnr || (isUmrahPrint ? "Umrah" : "ticket"));
  var oldTitle = document.title;
  // Black & White printer style (Settings > Invoice): ink bachane ke liye plain print
  var html = (S.settings.invBW && lastInv) ? invHtml(lastInv, true) : (document.getElementById("invPrint")||"").outerHTML;
  if(!html){ alert("Press Generate Invoice first."); return; }
  var f = document.createElement("iframe");
  f.style.cssText = "position:fixed; left:-10000px; top:0; width:703px; height:1200px; border:0;";
  document.body.appendChild(f);
  var doc = f.contentWindow.document;
  doc.open();
  // PDF ka suggested filename: PassengerName-PNR
  doc.open();
  doc.write('<!DOCTYPE html><html><head><title>'+esc(fileName)+'</title></head><body>'+html+'</body></html>');
  doc.close();
  /* Print iframe ke liye invoice tokens copy karein (CSS variables iframe mein inherit nahi hote). */
  try{
    var invTok = ["--font-sans","--inv-ink","--inv-text","--inv-ink-2","--inv-body","--inv-muted","--inv-faint","--inv-line","--inv-line-2","--inv-row","--inv-soft","--inv-dash","--inv-paper","--inv-blue","--inv-blue-bg","--inv-blue-deep","--inv-blue-border","--inv-return","--inv-return-bg","--inv-return-border","--inv-red","--inv-red-bg","--inv-red-border","--inv-amber","--inv-amber-bg","--inv-amber-ink","--inv-bw-ink"];
    var cs = getComputedStyle(document.documentElement), tokCss = "";
    for(var ti = 0; ti < invTok.length; ti++) tokCss += invTok[ti] + ":" + cs.getPropertyValue(invTok[ti]).trim() + ";";
    var pst = doc.createElement("style");
    pst.textContent = "@page{size:A4 portrait; margin:12mm;} :root{" + tokCss + "} body{margin:0; font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;}";
    doc.head.appendChild(pst);
  }catch(e){}
  // Auto-fit: shrink just enough so the invoice always prints on one A4 page
  try{
    var pg = doc.getElementById("invPrint");
    if(pg){
      var avail = 1020, z = 1;
      var fit = function(){
        for(var k = 0; k < 5; k++){
          var hh = pg.getBoundingClientRect().height;
          if(hh <= avail || z <= 0.55) break;
          z = Math.max(0.55, z * (avail / hh));
          pg.style.zoom = z.toFixed(3);
          pg.style.width = (100 / z).toFixed(2) + "%";
        }
      };
      pg.style.width = "100%";
      invPrintDarken(pg, 0);
      fit();
      /* Page chhota hua ho to line ki motai wapas 1px ke barabar, phir dobara fit */
      if(z < 1){ invPrintDarken(pg, 1 / z); fit(); }
    }
  }catch(e){}
  // Flight logo aur baaki images ke poora load hone ka intezar karein — warna PDF mein logo reh jata hai
  var done = false;
  function go(){
    if(done) return; done = true;
    var restored = false;
    function restoreTitle(){ if(restored) return; restored = true; document.title = oldTitle; }
    // Chrome/Edge suggest the PDF filename from the top-level page title
    document.title = fileName;
    try{ f.contentWindow.addEventListener("afterprint", restoreTitle); }catch(e){}
    try{ window.addEventListener("afterprint", restoreTitle, { once:true }); }catch(e){}
    f.contentWindow.focus();
    f.contentWindow.print();
    setTimeout(restoreTitle, 8000);
    setTimeout(function(){ if(f.parentNode) f.parentNode.removeChild(f); }, 800);
  }
  try{
    var imgs = doc.images, n = imgs.length, loaded = 0;
    if(!n){ go(); }
    else {
      for(var i = 0; i < n; i++){
        imgs[i].onload = imgs[i].onerror = function(){ loaded++; if(loaded >= n) go(); };
      }
      setTimeout(go, 6000); // failsafe: internet slow ho to 6 second baad bhi print
    }
  }catch(e){ go(); }
}

/* ---------- Invoice → PDF → WhatsApp / any app ---------- */
var INV_LIBS = [
  "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"
];
function loadScriptOnce(src){
  return new Promise(function(res, rej){
    var old = document.querySelector('script[data-src="'+src+'"]');
    if(old){ if(old.getAttribute("data-done") === "1") res(); else { old.addEventListener("load", res); old.addEventListener("error", rej); } return; }
    var s = document.createElement("script");
    s.src = src; s.async = true;
    s.setAttribute("data-src", src);
    s.onload = function(){ s.setAttribute("data-done", "1"); res(); };
    s.onerror = function(){ rej(new Error("Could not load " + src)); };
    document.head.appendChild(s);
  });
}
function ensureInvLibs(){
  if(window.html2canvas && window.jspdf) return Promise.resolve();
  return loadScriptOnce(INV_LIBS[0]).then(function(){ return loadScriptOnce(INV_LIBS[1]); });
}
/* SS share ko sirf html2canvas chahiye — PDF (jspdf) ka intezar nahi (v3.96). */
function ensureShotLib(){
  if(window.html2canvas) return Promise.resolve();
  return loadScriptOnce(INV_LIBS[0]);
}
function invPdfName(d){
  d = d || {};
  var nm = d.name || (d.paxNames||[])[0] || "invoice";
  nm = String(nm).replace(/[\\/:*?"<>|]+/g, "").trim().replace(/\s+/g, "-");
  // Umrah invoice ka PNR nahi hota — file ka naam "PassengerName-Umrah.pdf" banta hai (print path jaisa)
  var pnr = (d.docType === "umrah")
    ? "Umrah"
    : ((d.pnr && d.pnr !== "UMRAH") ? String(d.pnr) : "");
  return (nm || "invoice") + (pnr ? "-" + pnr : "") + ".pdf";
}
function invPdfBlob(d){
  return ensureInvLibs().then(function(){
    var holder = document.createElement("div");
    holder.style.cssText = "position:fixed; left:-20000px; top:0; width:640px; background:var(--inv-paper); z-index:-1;";
    var node;
    if(d){
      /* Saved invoice list se direct share: preview khole baghair PDF banao. */
      holder.innerHTML = invHtml(d);
      node = holder.firstElementChild;
      if(!node) throw new Error("Invoice render nahi hua.");
      node.style.margin = "0"; node.style.width = "640px"; node.style.borderRadius = "0";
    } else {
      var src = document.getElementById("invPrint");
      if(!src) throw new Error("Generate the invoice first.");
      node = src.cloneNode(true);
      node.style.margin = "0"; node.style.width = "640px"; node.style.borderRadius = "0";
      holder.appendChild(node);
    }
    document.body.appendChild(holder);
    return window.html2canvas(node, { scale: 2, backgroundColor:"#ffffff", useCORS:true, logging:false, windowWidth:640 })
      .then(function(canvas){
        var JS = window.jspdf.jsPDF;
        var pdf = new JS({ unit:"mm", format:"a4", orientation:"portrait" });
        var maxW = 194, maxH = 281;
        var w = maxW, h = canvas.height * (maxW / canvas.width);
        if(h > maxH){ w = canvas.width * (maxH / canvas.height); h = maxH; }
        pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", (210 - w) / 2, 8, w, h);
        if(holder.parentNode) holder.parentNode.removeChild(holder);
        return pdf.output("blob");
      }, function(err){ if(holder.parentNode) holder.parentNode.removeChild(holder); throw err; });
  });
}
var invPdfCache = null;
function invPdfKey(d){
  try{ return JSON.stringify(d || {}); }catch(e){ return ""; }
}
function prepareInvPdf(){
  if(!lastInv) return Promise.resolve(null);
  var key = invPdfKey(lastInv);
  if(invPdfCache && invPdfCache.key === key) return Promise.resolve(invPdfCache.blob);
  return invPdfBlob().then(function(b){ invPdfCache = { key:key, blob:b }; return b; });
}
var INV_SHARE_BTN = { wa:"invShareWa", email:"invShareEmail", blip:"invShareBlip" };
function invShareLabel(target){
  return target === "email" ? "Email" : target === "local" ? "LocalSend" : target === "blip" ? "Blip" : "WhatsApp";
}
function invDoShare(blob, d, target){
  var name = invPdfName(d), file = null;
  try{ file = new File([blob], name, { type:"application/pdf" }); }catch(e){ file = null; }
  var canFiles = !!(file && navigator.canShare && navigator.canShare({ files:[file] }));
  if(navigator.share && canFiles){
    // Phone share sheet: sirf PDF, koi extra caption/text nahi
    return navigator.share({ files:[file] });
  }
  // Desktop / old browser: PDF download + target-specific action
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(function(){ URL.revokeObjectURL(url); if(a.parentNode) a.parentNode.removeChild(a); }, 2000);
  if(target === "wa"){
    try{ window.open("https://wa.me/", "_blank", "noopener"); }catch(e){}
  } else if(target === "email"){
    var who = d && (d.name || (d.paxNames||[])[0]) ? " — " + (d.name || (d.paxNames||[])[0]) : "";
    var subject = (S.settings.invCompany || "AB Travels") + " — invoice" + who;
    var to = "";
    try{ to = window.prompt("Receiver email address (Gmail will open with this address):", "") || ""; }catch(e){}
    to = String(to).trim();
    if(!to){ return Promise.resolve({ downloaded:true, target:target }); }
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)){
      alert("Enter a valid email address.");
      return Promise.resolve({ downloaded:true, target:target });
    }
    var gmail = "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(to) +
      "&su=" + encodeURIComponent(subject);
    var w = null;
    try{ w = window.open(gmail, "_blank", "noopener"); }catch(e){}
    if(!w){ try{ window.location.href = gmail; }catch(e){} }
  }
  return Promise.resolve({ downloaded:true, target:target });
}
function shareInvoice(target){
  target = target || "wa";
  if(!lastInv && !document.getElementById("invPrint")){ alert("Press Generate Invoice first."); return; }
  var d = lastInv || {};
  var btn = document.getElementById(INV_SHARE_BTN[target] || INV_SHARE_BTN.wa);
  var label = btn ? (btn.getAttribute("data-label") || btn.textContent) : "";
  var finish = function(){ if(btn){ btn.disabled = false; btn.textContent = label || invShareLabel(target); } };
  var notify = function(msg){ var h = document.getElementById("invShareStatus"); if(h) h.textContent = msg; };
  var done = function(res){
    finish();
    if(res && res.downloaded){
      if(target === "email") notify("PDF download ho gayi — Gmail mein attach kar dein.");
      else if(target === "local" || target === "blip") notify("PDF download ho gayi — " + invShareLabel(target) + " mein file select karein (browser app direct nahi khol sakta).");
      else notify("PDF download ho gayi — WhatsApp Web mein attach kar dein.");
    } else {
      notify("");
    }
  };
  // PDF pehle se tayyar ho to foran share (iPhone Safari ke liye zaroori)
  if(invPdfCache && invPdfCache.key === invPdfKey(d)){
    return Promise.resolve(invDoShare(invPdfCache.blob, d, target)).then(done, function(err){
      finish();
      if(err && err.name === "AbortError") return;
      if(err && err.name === "NotAllowedError"){ notify("PDF tayyar hai — dobara button dabayen."); return; }
      notify("Share nahi ho saka — PDF download kar ke bhej dein.");
    });
  }
  if(btn){ btn.disabled = true; btn.textContent = "PDF…"; }
  notify("PDF ban rahi hai…");
  prepareInvPdf().then(function(blob){
    return invDoShare(blob, d, target);
  }).then(done, function(err){
    finish();
    if(err && err.name === "AbortError") return;
    if(err && err.name === "NotAllowedError"){ notify("PDF tayyar hai — dobara button dabayen."); return; }
    console.error(err);
    notify("");
    alert("PDF nahi ban saki (internet check karein).\nAap Print / Save as PDF se bhi invoice bhej sakte hain.");
  });
}

/* Saved invoices list se direct share — invoice kholne ki zaroorat nahi.
   v4.24: PDF cache hoti he. iPhone Safari share sheet sirf usi tap ke andar
   chalta he — pehli dafa PDF banti he (cache), doosre tap par wohi PDF foran
   share hoti he. Pehle har tap par nayi PDF banti thi aur NotAllowedError chup
   ho jata tha, is liye Share dabane par kuch hota hi nazar nahi aata tha. */
function shareSavedInvoice(id, btn){
  var rec = (S.invoices||[]).filter(function(x){ return x.id === id; })[0];
  if(!rec || !rec.d){ alert("Invoice nahi mili — page refresh karein."); return; }
  var d = rec.d;
  var key = invPdfKey(d);
  var label = btn ? (btn.getAttribute("data-label") || btn.textContent) : "Share";
  var finish = function(){ if(btn){ btn.disabled = false; btn.textContent = label || "Share"; } };
  var send = function(blob){
    return invDoShare(blob, d, "wa").then(function(res){
      finish();
      if(res && res.downloaded) appToast("PDF download ho gayi — WhatsApp mein attach kar dein.");
    }, function(err){
      finish();
      if(err && err.name === "AbortError") return;
      if(err && err.name === "NotAllowedError"){ appToast("PDF tayyar hai — Share dobara dabayen."); return; }
      console.error(err);
      appToast("Share nahi ho saka — internet check karein ya invoice khol kar try karein.", true);
    });
  };
  if(invPdfCache && invPdfCache.key === key) return send(invPdfCache.blob);
  if(btn){ btn.disabled = true; btn.textContent = "PDF…"; }
  invPdfBlob(d).then(function(blob){
    invPdfCache = { key:key, blob:blob };
    return send(blob);
  }).catch(function(err){
    finish();
    if(err && err.name === "AbortError") return;
    console.error(err);
    appToast("PDF nahi bani — internet check karein.", true);
  });
}

/* Generated invoice ko seedha shared Ticket Files mein daal dein — download/upload nahi karna */
function invSaveToFiles(){
  if(!lastInv && !document.getElementById("invPrint")){ alert("Press Generate Invoice first."); return; }
  var d = lastInv || {};
  var btn = document.getElementById("invShareFile");
  var notify = function(msg){ var h = document.getElementById("invShareStatus"); if(h) h.textContent = msg; };
  if(!githubSyncConfigured()){ notify("GitHub sync off hai — Settings → GitHub Sync mein token save karein."); return; }
  if(btn){ btn.disabled = true; btn.textContent = "Saving…"; }
  notify("Invoice Ticket Files mein save ho rahi hai…");
  prepareInvPdf().then(function(blob){
    var name = invPdfName(d);
    var file = null;
    try{ file = new File([blob], name, { type:"application/pdf" }); }catch(e){ file = null; }
    if(!file) throw new Error("PDF file ban nahi saki");
    return fileUploadOne(file, {
      client: d.name || (d.paxNames || [])[0] || "",
      pnr: d.pnr || "",
      note: "Invoice" + (d.docType === "umrah" ? " (Umrah)" : "")
    });
  }).then(function(){
    saveNow(function(){});
    try{
      tgSend("Invoice saved to Ticket Files",
        [d.name || (d.paxNames || [])[0] || "", d.pnr ? ("PNR " + d.pnr) : ""]
          .filter(Boolean).join(" · "));
    }catch(e){}
    if(btn){ btn.disabled = false; btn.textContent = "Files"; }
    notify("✓ Ticket Files mein save ho gayi — ab mobile/staff se WhatsApp bhej dein.");
    fileSetFlash("✓ Invoice Ticket Files mein save ho gayi.");
  }).catch(function(e){
    if(btn){ btn.disabled = false; btn.textContent = "Files"; }
    notify("Save nahi hua — " + ((e && e.message) || e));
  });
}
