/* ================= TICKETS ================= */
var ticketFilter = null; /* null = auto: khud current month chun lein */
function viewTickets(){
  var all = S.tickets || [];
  var ms = {}, mc = {};
  all.forEach(function(t){
    var m = String(t.date||"").slice(0,7);
    if(/^\d{4}-\d{2}$/.test(m)){ ms[m] = true; mc[m] = (mc[m] || 0) + 1; }
  });
  var months = Object.keys(ms).sort();
  /* Pehli dafa: current month khud khule. Us mahine koi sale na ho to latest month. */
  if(ticketFilter === null){
    var nowMid = String(today()).slice(0,7);
    if(ms[nowMid]) ticketFilter = nowMid;
    else if(months.length) ticketFilter = months[months.length - 1];
    else ticketFilter = "all";
  }
  if(ticketFilter !== "all" && months.indexOf(ticketFilter) === -1) ticketFilter = "all";
  var list = (ticketFilter === "all") ? all : all.filter(function(t){ return String(t.date||"").slice(0,7) === ticketFilter; });

  var tc = 0, ts = 0, personsTotal = 0, tcGross = 0, tsGross = 0, tp = 0, tpSkip = 0;
  list.forEach(function(t){
    tc += ticketCost(t);
    ts += ticketNet(t);
    tcGross += Number(t.cost) || 0;
    tsGross += Number(t.sale) || 0;
    personsTotal += Math.max(1, Number(t.persons) || 1);
    /* gross margin — adj se azad; cost/sale 0 wali sale profit mein nahi */
    if(ticketProfitReady(t)) tp += ticketProfit(t); else tpSkip++;
  });

  var html = "";

  /* ---- Upar patli patti: month + search (Google Sheets ke toolbar jaisa) ---- */
  var opts = '<option value="all"'+(ticketFilter==="all"?" selected":"")+'>All months ('+all.length+')</option>';
  months.forEach(function(m){
    opts += '<option value="'+m+'"'+(m===ticketFilter?" selected":"")+'>'+esc(monthLabel(m))+' ('+(mc[m]||0)+')</option>';
  });
  html += '<div class="card sheet-bar">'
        + '<div class="sheet-bar-row">'
        + '<div class="sb-month"><label for="tkMonthFilter">Month</label><select id="tkMonthFilter">'+opts+'</select></div>'
        + '<div class="sb-search"><label for="tkSearch">Search</label><input type="search" id="tkSearch" placeholder="Name, phone, detail" autocomplete="off"></div>'
        + '</div>'
        + '<div class="hint" id="tkSearchCount" role="status" style="margin-top:6px;"></div>'
        + '</div>';

  /* ---- Sheet: header + stat strip + grid ---- */
  html += '<div class="card sheet-card">';
  html += '<div class="sheet-top">'
        + '<div class="sheet-title"><span class="sheet-dot">▦</span><span>Sales register'+(ticketFilter==="all"?"":' <span class="sheet-sub-title">— '+esc(monthLabel(ticketFilter))+'</span>')+'</span><span class="sheet-count">'+list.length+'</span></div>'
        + '<div class="sheet-tools">'
        + '<button class="btn small green" id="tkNewBtn">＋ New sale</button>'
        + '<button class="btn small" id="tkCsv" title="Download these rows as a CSV file (opens in Google Sheets / Excel)">CSV</button>'
        + '</div></div>';

  if(!list.length){
    /* Khaali register: form khud neeche he, is liye khaali jagah bata deti he —
       alag "New sale" button na dein (upar wala button aur form barabar hain). */
    html += abEmpty("ticket", ticketFilter==="all"
      ? esc(T("emptytk")) + " Sale form neeche khula he."
      : "No sales in " + esc(monthLabel(ticketFilter)) + ". Filter mein &lsquo;All months&rsquo; chunein ya neeche form se sale likhein.");
    html += '</div>';
  } else {
    if(tpSkip) html += '<div class="sheet-note">⚠ '+tpSkip+' sale(s) mein cost ya sale price khali he — in ka profit total mein nahi gina gaya. <button type="button" class="btn small" id="tkShowMissing" style="margin:0 0 0 6px; padding:2px 8px; font-size:11px;">Ye sales dikhayein</button></div>';
    html += '<div class="sheet-scroll"><table id="tkList" class="sheet-grid" data-sheet="1">';
    html += '<thead><tr>'
          + '<th class="rn">#</th><th class="c-date">Date</th><th>Client</th><th class="num">Cost</th>'
          + '<th class="num">Sale</th><th class="num" title="Sales ka gross profit — monthly Net profit se alag hai (charity, loan, Father aur commission ke baad)">Gross profit</th><th>Status</th><th>Type</th>'
          + '<th class="c-detail">Detail</th><th class="num">Pax</th><th class="c-phone">Phone</th>'
          + '<th class="c-act" title="Actions">⋯</th>'
          + '</tr></thead><tbody>';
    var order = {};
    all.forEach(function(x, xi){ order[x.id] = xi; });
    var sorted = list.slice().sort(function(a,b){
      var byDate = String(b.date||"").localeCompare(String(a.date||""));
      if(byDate) return byDate;
      return (order[b.id] || 0) - (order[a.id] || 0);   // ek hi date: jo baad mein add hua wo pehle
    });
    var dayOnly = (ticketFilter !== "all");
    function dayNum(s){
      var m = String(s||"").match(/^\d{4}-\d{2}-(\d{2})/);
      return m ? String(Number(m[1])) : String(s||"");
    }
    sorted.forEach(function(t, i){
      var netSale = ticketNet(t), adjAmt = ticketAdj(t);
      var effCost = ticketCost(t);
      var p = ticketProfit(t);
      var refS = ticketRefSup(t), refC = ticketRefCli(t);
      var dedTxt = function(ref, res){
        return '<span class="cell-sub">'+(adjAmt ? 'adj −'+esc(money(adjAmt))+' ' : '')+(ref ? 'refund −'+esc(money(ref))+' ' : '')+'= '+esc(money(res))+'</span>';
      };
      var costPending = !(Number(t.cost) > 0) && (netSale > 0);
      var tkPaid = 0; (t.payments||[]).forEach(function(x){ tkPaid += Number(x.amount)||0; });
      var tkRem = Math.max(0, netSale - tkPaid);
      var phone = clientPhoneFor(t.client, t.phone);
      var hay = ((t.client||"") + " " + (t.detail||"") + " " + (t.kind||"Ticket") + " " + (t.persons||"") + " " + (phone||"") + " " + (t.prevRef||"") + (adjAmt ? " adj " + adjAmt : "")).toLowerCase();
      var st = (t.paid === false)
        ? '<span class="pill pending">'+esc(T("unpaid"))+'</span>'+(tkRem > 0 ? '<span class="cell-sub">due '+money(tkRem)+'</span>' : '')
        : '<span class="pill done">'+esc(T("paidp"))+'</span>'+(tkPaid > 0 ? '<span class="cell-sub">'+money(tkPaid)+'</span>' : '');
      if(ticketRefund(t)) st += '<span class="cell-sub" style="display:block; margin-left:0;">'+esc(refundStatusText(t))+'</span>';
      html += '<tr data-search="'+esc(hay)+'" data-id="'+esc(t.id)+'" data-cost="'+(Number(t.cost)||0)+'" data-sale="'+(Number(t.sale)||0)+'" data-adj="'+adjAmt+'" data-net="'+netSale+'" data-eff="'+effCost+'" data-profit="'+p+'">'
            + '<td class="rn">'+(i+1)+'</td>'
            + '<td class="c-date" data-label="Date" title="'+esc(dmy(t.date))+'">'+(dayOnly ? esc(dayNum(t.date)) : esc(dmy(t.date)))+'</td>'
            + '<td class="c-client" data-label="Client" title="'+esc(t.client)+'"><span class="cell-clip"><b>'+esc(t.client)+'</b>'
            + (t.doubleEntry ? ' <span class="cell-flag" title="Possible duplicate">⚠</span>' : '')
            + (t.commission ? ' <span class="cell-sub">'+esc(T("wscomm"))+money(t.commission)+'</span>' : '')
            + '</span></td>'
            + '<td class="num c-cost" data-label="Cost">'+(costPending ? '<span class="cell-warn" title="Cost price missing">—</span>' : money(t.cost)+((adjAmt || refS) ? dedTxt(refS, effCost) : ''))+'</td>'
            + '<td class="num c-sale" data-label="Sale">'+(!(Number(t.sale) > 0) ? '<span class="cell-warn" title="Sale price missing">—</span>' : money(t.sale))+((adjAmt || refC) ? dedTxt(refC, netSale) : '')+'</td>'
            + (ticketProfitReady(t)
                ? '<td class="num c-profit '+(p>=0?"pos":"neg")+'" data-label="Profit">'+money(p)+'</td>'
                : '<td class="num c-profit" data-label="Profit"><span class="cell-muted" title="Cost ya sale 0 he — profit mein nahi gina gaya">—</span></td>')
            + '<td class="c-status" data-label="Status">'+st+'</td>'
            + '<td class="c-type" data-label="Type">'+(t.kind ? '<span class="cell-chip">'+esc(t.kind)+'</span>' : '<span class="cell-muted">—</span>')+'</td>'
            + '<td class="c-detail" data-label="Detail" title="'+esc((t.detail||"")+(adjAmt && t.prevRef ? " · previous " + t.prevRef : ""))+'">'+(t.detail ? '<span class="cell-clip">'+esc(t.detail)+'</span>' : '<span class="cell-muted">—</span>')
            + (adjAmt && t.prevRef ? '<span class="cell-sub">⇄ '+esc(t.prevRef)+'</span>' : '')
            + '</td>'
            + '<td class="num c-pax" data-label="Pax">'+Math.max(1, Number(t.persons)||1)+'</td>'
            + '<td class="c-phone" data-label="Phone">'+(phone
                ? (/\d/.test(phone)
                    ? '<a href="tel:'+esc(phone)+'">'+esc(phone)+'</a>'
                    : '<span class="cell-clip" title="Contact: '+esc(phone)+'">'+esc(phone)+'</span>')
                : '<span class="cell-muted">—</span>')+'</td>'
            + '<td class="c-act" data-label="">'
            + '<button class="del ia ia-more js-row-menu" data-id="'+esc(t.id)+'" title="Actions — Edit / Invoice / Detail / Date / Delete">⋯</button>'
            + '<span class="row-actions" hidden>'
            + (t.paid === false ? '<button class="del ia ia-gold tk-toggle" data-id="'+esc(t.id)+'" title="Mark as paid">✔</button>' : '')
            + (t.doubleEntry ? '<button class="del ia ia-green" data-unflagTk="'+esc(t.id)+'" title="Remove duplicate flag">✓</button>' : '')
            + '<button class="del ia '+(t.inv?'ia-green':'ia-blue')+' tk-inv" data-id="'+esc(t.id)+'" title="'+(t.inv?'View invoice':'Create invoice')+'"><svg class="ib" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg></button>'
            + '<button class="del ia ia-blue tk-edit" data-id="'+esc(t.id)+'" title="Edit sale"><svg class="ib" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l10-10-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></button>'
            + '<button class="del ia ia-gray tk-datedit" data-id="'+esc(t.id)+'" title="Change date"><svg class="ib" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/></svg></button>'
            + '<button class="del ia ia-red" data-type="ticket" data-id="'+esc(t.id)+'" title="Delete">✕</button>'
            + '</span>'
            + '</td></tr>';
    });
    html += '</tbody><tfoot><tr>'
          + '<td class="rn">Σ</td><td class="c-date"></td>'
          + '<td><b id="tkSumCount">'+list.length+' sales</b></td>'
          + '<td class="num" id="tkSumCost">'+money(tcGross)+(tcGross !== tc ? '<span class="cell-sub" id="tkSumCostSub">adj / refund −'+esc(money(tcGross - tc))+' = '+esc(money(tc))+'</span>' : '')+'</td>'
          + '<td class="num" id="tkSumSale">'+money(tsGross)+(tsGross !== ts ? '<span class="cell-sub" id="tkSumSaleSub">adj / refund −'+esc(money(tsGross - ts))+' = '+esc(money(ts))+'</span>' : '')+'</td>'
          + '<td class="num '+(tp>=0?"pos":"neg")+'" id="tkSumProfit">'+money(tp)+'</td>'
          + '<td></td><td></td><td class="c-detail"></td>'
          + '<td class="num" id="tkSumPersons">'+personsTotal+'</td><td class="c-phone"></td><td class="c-act"></td>'
          + '</tr></tfoot></table></div>';
    html += '<div class="sheet-foot-hint">⋯ button (ya row par tap) se Edit / Invoice / Detail / Date / Delete</div>';
    html += '</div>';
  }
  html += undoBanner();

  /* ---- Naya sale: form (sales mojood hon to band) ---- */
  html += '<div class="card" data-collapse="tknew" data-open="'+(all.length ? "0" : "1")+'"><h2>'+esc(T("newtk"))+'</h2>';
  html += '<label for="tkDate">'+esc(T("tareekh"))+'</label><input id="tkDate" type="date" value="'+today()+'">';
  html += '<div class="row" style="margin-top:8px;"><div><label for="tkKind">Sale type</label><select id="tkKind"><option>Ticket</option><option>Change</option><option>Umrah</option><option>Hajj</option></select></div></div>';
  html += '<div class="row" style="margin-top:8px;">'
        + '<div><label for="tkClient">Client name</label><input id="tkClient" placeholder="Full name"></div>'
        + '<div><label for="tkPhone">Contact number / name</label><input id="tkPhone" type="text" inputmode="text" autocomplete="off" placeholder="03xx-xxxxxxx ya naam"></div>'
        + '</div>';
  html += '<label for="tkDetail" style="margin-top:8px;">Detail — route / PNR / note</label><input id="tkDetail" placeholder="e.g. KHI-DXB EK601">';
  html += '<div class="row" style="margin-top:8px;">'
        + '<div><label for="tkCost">Cost price (Rs)</label><input id="tkCost" type="number" min="0" inputmode="decimal" placeholder="0"></div>'
        + '<div><label for="tkSale">Sale price (Rs)</label><input id="tkSale" type="number" min="0" inputmode="decimal" placeholder="0"></div>'
        + '</div>';
  /* Change sale — purani ticket ka refund credit client ki price se minus (v3.12) */
  html += '<div id="tkChangeBox" style="display:none; margin-top:8px; padding:10px; border:1px dashed var(--line); border-radius:12px;">'
        + '<div style="font-size:12.5px; font-weight:700; margin-bottom:6px;">⇄ Ticket change — purani ticket ka adj</div>'
        + '<div class="row" style="margin-top:0;">'
        + '<div><label for="tkPrev">Previous ticket (PNR / sale)</label><select id="tkPrev"><option value="">— purani sale chunein —</option></select>'
        + '<div class="hint" style="margin-top:2px;">Purani sale chunein to us ka baqi amount neeche total mein jud jayega.</div></div>'
        + '</div>'
        + '<div class="row" style="margin-top:8px;">'
        + '<div><label for="tkAdj">Previous Ticket Adj (Rs)</label><input id="tkAdj" type="number" min="0" inputmode="decimal" placeholder="0">'
        + '<div class="hint" style="margin-top:2px;">Purani ticket chunein to ye khud bhar jata he — badal sakte hain.</div></div>'
        + '<div><label for="tkPrevRef">Purani ticket ka PNR (agar list mein na ho)</label><input id="tkPrevRef" placeholder="e.g. EK601 · PNR 6XK2" autocomplete="off"></div>'
        + '</div>'
        + '<div class="hint" id="tkChangeHint" style="margin-top:6px;"></div>'
        + '<div class="hint" style="margin-top:4px; font-size:11.5px;">Cost price mein supplier ka poora price likhein — adj app khud sale aur cost dono se minus karti he, is liye profit sahi rehta he.</div>'
        + '</div>';
  html += '<div class="row" style="margin-top:8px;"><div style="flex:0 0 170px;"><label for="tkPersons">Number of persons</label><input id="tkPersons" type="number" min="1" max="99" step="1" inputmode="numeric" value="1"></div><div style="flex:1; display:flex; align-items:flex-end;"><div class="hint" style="margin:0 0 10px;">Only a count — cost and sale stay as entered and do not multiply.</div></div></div>';
  html += '<div class="hint" id="tkProfitHint">'+esc(T("profit"))+'<b>—</b> <span style="color:var(--muted);">(cost aur sale dono likhein)</span></div>';
  html += '<div class="row" style="margin-top:8px;"><label style="width:100%;">'+esc(T("payment"))+'</label>'
    + '<div><label for="tkPaid">Status</label><select id="tkPaid"><option value="paid">'+esc(T("paidopt"))+'</option><option value="unpaid">'+esc(T("unpaidopt"))+'</option></select></div>'
    + '<div><label for="tkPayMethod">Method</label><select id="tkPayMethod"><option>Cash</option><option>Online</option></select></div>'
    + '<div><label for="tkComm">'+esc(T("commph"))+'</label><input id="tkComm" type="number" min="0" inputmode="decimal" placeholder="0" value="0"></div></div>';
  /* Advance / abhi mila hua — baqi khud Pending Payments mein (v3.24) */
  html += '<div class="row" style="margin-top:8px;">'
    + '<div><label for="tkAdv">Advance received now (Rs)</label><input id="tkAdv" type="number" min="0" inputmode="decimal" placeholder="0">'
    + '<div class="hint" style="margin-top:2px;">Client ne abhi kitne diye — baqi raqam khud Pending Payments mein chali jayegi.</div></div>'
    + '<div><label for="tkAdvDate">Advance date</label><input id="tkAdvDate" type="date" value="'+today()+'"></div>'
    + '</div>';
  html += '<div class="hint" id="tkAdvHint">Advance likhein to baqi amount yahan nazar aayega.</div>';
  html += '<button class="btn green" id="addTicket">'+esc(T("savetk"))+'</button>';
  html += '<div class="hint">'+esc(T("tkhint"))+'</div>';
  html += '</div>';

  if(months.length){
    var shiftMids = Object.keys(S.months || {}).concat(months).filter(function(m,i,a){ return /^\d{4}-\d{2}$/.test(m) && a.indexOf(m) === i; }).sort();
    html += '<div class="card" data-collapse="tkmove" data-open="0"><h2>Move sales to another month</h2>';
    html += '<div class="hint" style="margin-top:0;">If an import brought sales with the wrong month, move all sales of one month to another month here (the day stays the same). To change a single sale&rsquo;s date, press the date button in the table.</div>';
    html += '<div class="row"><select id="tkFrom" aria-label="Move sales — from month">'+shiftMids.map(function(m){ return '<option value="'+m+'"'+(m===ticketFilter?" selected":"")+'>'+monthLabel(m)+' — from</option>'; }).join("")+'</select>'
          + '<select id="tkTo" aria-label="Move sales — to month">'+shiftMids.map(function(m){ return '<option value="'+m+'">'+monthLabel(m)+' — to</option>'; }).join("")+'</select></div>';
    html += '<button class="btn small" id="tkShift" style="width:100%;">Move sales</button>';
    html += '</div>';
  }

  /* Booking expiries ab Price Tracker tab mein hain (v3.23) — Sales tab saaf rakha gaya. */

  if(all.length){
    html += '<div class="card" data-collapse="tkdup" data-open="0"><h2>Clean up sales</h2>';
    html += '<div class="hint" style="margin-top:0;">If the same sale appears twice (same client + cost + sale), the oldest date is kept and the other copies are removed.</div>';
    html += '<button class="btn small green" id="dedupeTickets" style="width:100%;">Remove duplicate sales</button>';
    html += '<button class="btn btn-del" id="clearTickets">'+esc(T("cleartk"))+'</button>';
    html += '</div>';
  }
  return html;
}
