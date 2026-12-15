/* ================= PARTNERS ================= */
/* Mahine ke mutabiq filter — partner, Abbu, Waseem ke liye */
var monthFilter = { DASH:"all", A:"all", B:"all", ABBU:"all", WS:"all", BAK:"all" };
function filterMonths(){
  var set = {};
  Object.keys(S.months || {}).forEach(function(m){ if(m) set[m] = 1; });
  (S.tickets||[]).forEach(function(t){ var m = String(t.date||"").slice(0,7); if(/^\d{4}-\d{2}$/.test(m)) set[m] = 1; });
  (S.draws||[]).forEach(function(d){ var m = String(d.date||"").slice(0,7); if(/^\d{4}-\d{2}$/.test(m)) set[m] = 1; });
  (S.waseem||[]).forEach(function(w){ var m = String(w.date||"").slice(0,7); if(/^\d{4}-\d{2}$/.test(m)) set[m] = 1; });
  (S.receivables||[]).forEach(function(r){ var m = String(r.date||"").slice(0,7); if(/^\d{4}-\d{2}$/.test(m)) set[m] = 1; });
  return Object.keys(set).filter(function(m){ return /^\d{4}-\d{2}$/.test(m); }).sort();
}
function monthFilterCard(key, hint){
  var months = filterMonths();
  var cur = monthFilter[key] || "all";
  if(cur !== "all" && months.indexOf(cur) === -1) cur = monthFilter[key] = "all";
  var opts = '<option value="all"'+(cur==="all"?" selected":"")+'>All months (overall)</option>';
  months.forEach(function(m){
    opts += '<option value="'+m+'"'+(m===cur?" selected":"")+'>'+esc(monthLabel(m))+'</option>';
  });
  return { cur:cur, months:months,
    html: '<div class="card" style="padding-bottom:10px;"><label for="'+key+'MonthFilter">Month filter</label><select id="'+key+'MonthFilter">'+opts+'</select>'
        + '<div class="hint">'+hint+'</div></div>' };
}
function viewPartner(which){
  var key = which==="pB" ? "B" : "A";
  var st = S.settings, pb = partnerBalances();
  var pname = key==="A" ? st.partnerA : st.partnerB;
  var mf = monthFilterCard(key, "Pick a month to see only that month&rsquo;s share and withdrawals. <b>All months</b> shows the full account.");

  var earned = pb.earned[key], drawn = pb.drawn[key];
  var bal = (key==="A" ? pb.balA : pb.balB);

  var rows = mf.months.map(function(mid){
    var c = monthCalc(mid), liya = 0;
    S.draws.forEach(function(d){
      if(d.partner===key && String(d.date||"").slice(0,7)===mid) liya += Number(d.amount)||0;
    });
    return { mid:mid, applied:!!c.applied, bana:(c.applied ? c.each : 0), liya:liya, net:c.net };
  });
  var shown = (mf.cur==="all") ? rows : rows.filter(function(r){ return r.mid===mf.cur; });
  var sB = 0, sL = 0;
  shown.forEach(function(r){ sB += r.bana; sL += r.liya; });

  var topBana  = (mf.cur==="all") ? earned : sB;
  var topLiya  = (mf.cur==="all") ? drawn  : sL;
  var topBaqi  = topBana - topLiya;

  var html = mf.html;
  html += '<div class="card"><h2>'+esc(pname)+' — '+esc(T("apnahissa"))+(mf.cur==="all"?"":' ('+esc(monthLabel(mf.cur))+')')+'</h2><div class="grid2">';
  html += '<div class="stat"><div class="t">'+esc(T("bana"))+'</div><div class="v pos">'+money(topBana)+'</div></div>';
  html += '<div class="stat"><div class="t">'+esc(T("liya"))+'</div><div class="v">'+money(topLiya)+'</div></div>';
  html += '<div class="stat"><div class="t">'+esc(T("bakayalbl"))+'</div><div class="v '+(topBaqi>=0?"pos":"neg")+'">'+money(topBaqi)+'</div></div>';
  if(mf.cur!=="all"){
    html += '<div class="stat"><div class="t">Overall balance (to date)</div><div class="v '+(bal>=0?"pos":"neg")+'">'+money(bal)+'</div></div>';
  }
  html += '</div>';
  if(mf.cur!=="all"){
    html += '<div class="hint">Overall: Earned <b>'+money(earned)+'</b> • Taken <b>'+money(drawn)+'</b> • Balance <b>'+money(bal)+'</b></div>';
  }
  html += '</div>';

  html += '<div class="card"><h2>Month-wise breakdown</h2>';
  if(shown.length){
    html += '<table><tr><th>Month</th><th>Earned</th><th>Taken</th><th>Difference</th></tr>';
    shown.forEach(function(r){
      html += '<tr><td><b>'+esc(monthLabel(r.mid))+'</b>'+(!r.applied?(r.net<=0?' <span class="pill" style="background:var(--red-bg); color:var(--red);">'+esc(T("aploss"))+'</span>':' <span class="pill pending">'+esc(T("append"))+'</span>'):'')+'</td>'
            + '<td class="pos">'+(r.applied?money(r.bana):'—')+'</td>'
            + '<td>'+money(r.liya)+'</td>'
            + '<td class="'+((r.bana-r.liya)>=0?"pos":"neg")+'">'+money(r.bana-r.liya)+'</td></tr>';
    });
    html += '<tr><th>Total'+(mf.cur==="all"?"":' ('+esc(monthLabel(mf.cur))+')')+'</th><th class="pos">'+money(sB)+'</th><th>'+money(sL)+'</th><th class="'+((sB-sL)>=0?"pos":"neg")+'">'+money(sB-sL)+'</th></tr>';
    html += '</table>';
    html += '<div class="hint">Pending = that month&rsquo;s split has not been applied yet, so the share is 0. It is applied automatically when the month ends.</div>';
  } else {
    html += '<div class="empty">No months found.</div>';
  }
  html += '</div>';

  html += '<div class="card"><h2>'+esc(T("nikrec"))+'</h2>';
  html += '<div class="row"><div><label for="drawAmt">Amount (Rs)</label><input id="drawAmt" type="number" min="0" inputmode="decimal" placeholder="'+esc(T("raqamph"))+'"></div><div><label for="drawDate">Withdrawal date</label><input id="drawDate" type="date" aria-label="Withdrawal date" value="'+today()+'" style="max-width:160px;"></div></div>';
  html += '<div style="margin-top:8px;"><label for="drawNote">Reason / note</label><input id="drawNote" placeholder="'+esc(T("noteph"))+'"></div>';
  html += '<button class="btn primary" id="addDraw" data-p="'+key+'">'+esc(T("savek"))+'</button></div>';

  var mine = S.draws.filter(function(d){ return d.partner===key; });
  if(mf.cur!=="all") mine = mine.filter(function(d){ return String(d.date||"").slice(0,7)===mf.cur; });
  mine.sort(function(a,b){ return (b.date||"").localeCompare(a.date||""); });
  if(mine.length){
    html += '<div class="card"><h2>'+esc(T("nikhist"))+(mf.cur==="all"?"":' — '+esc(monthLabel(mf.cur)))+'</h2><table><tr><th>'+esc(T("thdate"))+'</th><th>'+esc(T("thw"))+'</th><th>'+esc(T("raqamh"))+'</th><th></th></tr>';
    mine.forEach(function(d){
      html += '<tr><td>'+esc(dmy(d.date))+'</td><td>'+esc(d.note||"—")+'</td><td class="neg">'+money(d.amount)+'</td><td><button class="del" data-type="draw" data-id="'+esc(d.id)+'">✕</button></td></tr>';
    });
    html += '</table></div>';
  } else {
    html += '<div class="card"><div class="empty">'+esc(T("emptynik"))+'</div></div>';
  }
  return html;
}

function viewAbbu(){
  var mf = monthFilterCard("ABBU", "Pick a month to see that month&rsquo;s withdrawals. <b>All months</b> shows the full record.");
  var all = (S.draws||[]).filter(function(d){ return d.partner==="ABBU"; });
  var total = 0;
  all.forEach(function(d){ total += Number(d.amount)||0; });

  var rows = mf.months.map(function(mid){
    var liya = 0;
    all.forEach(function(d){ if(String(d.date||"").slice(0,7)===mid) liya += Number(d.amount)||0; });
    return { mid:mid, liya:liya };
  });
  var shown = (mf.cur==="all") ? rows : rows.filter(function(r){ return r.mid===mf.cur; });
  var sL = 0; shown.forEach(function(r){ sL += r.liya; });

  var html = mf.html;
  html += '<div class="card"><h2>'+esc(T("abbu"))+(mf.cur==="all"?"":' — '+esc(monthLabel(mf.cur)))+'</h2><div class="grid2">'
        + '<div class="stat"><div class="t">'+(mf.cur==="all" ? "Total taken (to date)" : "Taken this month")+'</div><div class="v neg">'+money(sL)+'</div></div>';
  if(mf.cur!=="all"){
    html += '<div class="stat"><div class="t">Total taken (to date)</div><div class="v neg">'+money(total)+'</div></div>';
  }
  html += '</div>';
  html += '<div class="hint">'+esc(T("abbuyhint"))+'</div></div>';

  html += '<div class="card"><h2>Month-wise withdrawals</h2>';
  if(shown.length){
    html += '<table><tr><th>Month</th><th>Taken</th></tr>';
    shown.forEach(function(r){
      html += '<tr><td><b>'+esc(monthLabel(r.mid))+'</b></td><td class="neg">'+money(r.liya)+'</td></tr>';
    });
    html += '<tr><th>Total'+(mf.cur==="all"?"":' ('+esc(monthLabel(mf.cur))+')')+'</th><th class="neg">'+money(sL)+'</th></tr></table>';
  } else {
    html += '<div class="empty">No months found.</div>';
  }
  html += '</div>';

  html += '<div class="card"><h2>'+esc(T("abbunik"))+'</h2>';
  html += '<div class="row"><div><label for="abbuAmt">Amount (Rs)</label><input id="abbuAmt" type="number" min="0" inputmode="decimal" placeholder="Amount (Rs)"></div><div><label for="abbuDate">Withdrawal date</label><input id="abbuDate" type="date" aria-label="Withdrawal date" value="'+today()+'" style="max-width:160px;"></div></div>';
  html += '<div style="margin-top:8px;"><label for="abbuNote">Reason / note</label><input id="abbuNote" placeholder="Reason / note"></div>';
  html += '<button class="btn primary" id="addAbbu">Save</button></div>';

  var mine = (mf.cur==="all") ? all.slice() : all.filter(function(d){ return String(d.date||"").slice(0,7)===mf.cur; });
  mine.sort(function(a,b){ return (b.date||"").localeCompare(a.date||""); });
  if(mine.length){
    html += '<div class="card"><h2>'+esc(T("abbuhist"))+(mf.cur==="all"?"":' — '+esc(monthLabel(mf.cur)))+'</h2><table><tr><th>'+esc(T("thdate"))+'</th><th>'+esc(T("thw"))+'</th><th>'+esc(T("raqamh"))+'</th><th></th></tr>';
    mine.forEach(function(d){
      html += '<tr><td>'+esc(dmy(d.date))+'</td><td>'+esc(d.note||"—")+'</td><td class="neg">'+money(d.amount)+'</td><td><button class="del" data-type="draw" data-id="'+esc(d.id)+'">✕</button></td></tr>';
    });
    html += '</table></div>';
  }
  return html;
}

/* ================= WASEEM (STAFF) ================= */
function viewWaseem(){
  var mf = monthFilterCard("WS", "Pick a month to see that month&rsquo;s commission and salary. <b>All months</b> shows the full record.");
  var kam = 0, diya = 0, sal = 0;
  S.tickets.forEach(function(t){ kam += Number(t.commission)||0; });
  (S.waseem||[]).forEach(function(w){
    if(w.kind === "commission") diya += Number(w.amount)||0;
    else sal += Number(w.amount)||0;
  });
  var rows = mf.months.map(function(mid){
    var bana = 0, dada = 0, sala = 0;
    S.tickets.forEach(function(t){ if(String(t.date||"").slice(0,7)===mid) bana += Number(t.commission)||0; });
    (S.waseem||[]).forEach(function(w){
      if(String(w.date||"").slice(0,7)!==mid) return;
      if(w.kind === "commission") dada += Number(w.amount)||0; else sala += Number(w.amount)||0;
    });
    return { mid:mid, bana:bana, dada:dada, sala:sala };
  });
  var shown = (mf.cur==="all") ? rows : rows.filter(function(r){ return r.mid===mf.cur; });
  var sB = 0, sD = 0, sS = 0;
  shown.forEach(function(r){ sB += r.bana; sD += r.dada; sS += r.sala; });
  var topKam = (mf.cur==="all") ? kam : sB;
  var topDiya = (mf.cur==="all") ? diya : sD;
  var topSal = (mf.cur==="all") ? sal : sS;
  var topBaq = topKam - topDiya;
  var mine = (S.waseem||[]).slice();
  if(mf.cur!=="all") mine = mine.filter(function(w){ return String(w.date||"").slice(0,7)===mf.cur; });
  mine.sort(function(a,b){ return (b.date||"").localeCompare(a.date||""); });
  var html = mf.html;
  html += '<div class="card"><h2>'+esc(T("wsh2"))+(mf.cur==="all"?"":' — '+esc(monthLabel(mf.cur)))+'</h2><div class="grid2">';
  html += '<div class="stat"><div class="t">'+esc(T("wsbana"))+'</div><div class="v pos">'+money(topKam)+'</div></div>';
  html += '<div class="stat"><div class="t">'+esc(T("wsdiya"))+'</div><div class="v">'+money(topDiya)+'</div></div>';
  html += '<div class="stat"><div class="t">'+esc(T("wsbaq2"))+'</div><div class="v '+(topBaq>=0?"pos":"neg")+'">'+money(topBaq)+'</div></div>';
  html += '<div class="stat"><div class="t">'+esc(T("saldi"))+'</div><div class="v">'+money(topSal)+'</div></div>';
  html += '</div>';
  if(mf.cur!=="all"){
    html += '<div class="hint">Overall: Commission earned <b>'+money(kam)+'</b> • Paid <b>'+money(diya)+'</b> • Due <b>'+money(kam-diya)+'</b> • Salary <b>'+money(sal)+'</b></div>';
  }
  html += '</div>';

  html += '<div class="card"><h2>Month-wise breakdown</h2>';
  if(shown.length){
    html += '<table><tr><th>Month</th><th>Commission earned</th><th>Paid</th><th>Due</th><th>Salary</th></tr>';
    shown.forEach(function(r){
      html += '<tr><td><b>'+esc(monthLabel(r.mid))+'</b></td>'
            + '<td class="pos">'+money(r.bana)+'</td>'
            + '<td>'+money(r.dada)+'</td>'
            + '<td class="'+((r.bana-r.dada)>=0?"pos":"neg")+'">'+money(r.bana-r.dada)+'</td>'
            + '<td>'+money(r.sala)+'</td></tr>';
    });
    html += '<tr><th>Total'+(mf.cur==="all"?"":' ('+esc(monthLabel(mf.cur))+')')+'</th><th class="pos">'+money(sB)+'</th><th>'+money(sD)+'</th><th class="'+((sB-sD)>=0?"pos":"neg")+'">'+money(sB-sD)+'</th><th>'+money(sS)+'</th></tr></table>';
  } else {
    html += '<div class="empty">No months found.</div>';
  }
  html += '</div>';

  html += '<div class="card"><h2>'+esc(T("payrec"))+'</h2>';
  html += '<div class="row"><div><label for="wsKind">Payment type</label><select id="wsKind" aria-label="Payment type" style="max-width:200px;"><option value="commission">'+esc(T("kcomm"))+'</option><option value="salary">'+esc(T("ksal"))+'</option></select></div><div><label for="wsAmt">Amount (Rs)</label><input id="wsAmt" type="number" min="0" inputmode="decimal" placeholder="'+esc(T("raqamph"))+'"></div><div><label for="wsDate">Payment date</label><input id="wsDate" type="date" aria-label="Payment date" value="'+today()+'" style="max-width:160px;"></div></div>';
  html += '<div style="margin-top:8px;"><label for="wsNote">Note</label><input id="wsNote" placeholder="'+esc(T("wsnote"))+'"></div>';
  html += '<button class="btn primary" id="addWs">'+esc(T("savek"))+'</button></div>';

  if(mine.length){
    html += '<div class="card"><h2>'+esc(T("payhist"))+(mf.cur==="all"?"":' — '+esc(monthLabel(mf.cur)))+'</h2><table><tr><th>'+esc(T("thdate"))+'</th><th>'+esc(T("thkism"))+'</th><th>'+esc(T("thw"))+'</th><th>'+esc(T("raqamh"))+'</th><th></th></tr>';
    mine.forEach(function(w){
      html += '<tr><td>'+esc(dmy(w.date))+'</td><td>'+esc(w.kind === "commission" ? T("kcomm") : T("ksal"))+'</td><td>'+esc(w.note||"—")+'</td><td class="neg">'+money(w.amount)+'</td><td><button class="del" data-type="waseem" data-id="'+esc(w.id)+'">✕</button></td></tr>';
    });
    html += '</table></div>';
  } else {
    html += '<div class="card"><div class="empty">'+esc(T("emptyws"))+'</div></div>';
  }
  return html;
}

/* ================= QARZA (LOAN) ================= */
function viewQarza(){
  var html = "";
  var paid = 0;
  (S.qarzaPaid||[]).forEach(function(x){ paid += Number(x.amount)||0; });
  var mine = (S.qarzaPaid||[]).slice().sort(function(a,b){ return (b.date||"").localeCompare(a.date||""); });
  html += '<div class="card"><h2>'+esc(T("qarzah"))+'</h2><div class="grid2">';
  html += '<div class="stat"><div class="t">'+esc(T("qzbaqi"))+'</div><div class="v neg">'+money(S.settings.loanBalance)+'</div></div>';
  html += '<div class="stat"><div class="t">'+esc(T("qzpaid"))+'</div><div class="v pos">'+money(paid)+'</div></div>';
  html += '</div></div>';

  html += '<div class="card"><h2>'+esc(T("qzadd"))+'</h2>';
  html += '<div class="row"><div><label for="qzAmt">Amount (Rs)</label><input id="qzAmt" type="number" min="0" inputmode="decimal" placeholder="'+esc(T("raqamph"))+'"></div><div><label for="qzDate">Date</label><input id="qzDate" type="date" aria-label="Loan entry date" value="'+today()+'" style="max-width:160px;"></div></div>';
  html += '<div style="margin-top:8px;"><label for="qzNote">Note</label><input id="qzNote" placeholder="'+esc(T("qznote"))+'"></div>';
  html += '<button class="btn primary" id="addQz">'+esc(T("savek"))+'</button></div>';

  if(mine.length){
    html += '<div class="card"><h2>'+esc(T("qzhist"))+'</h2><table><tr><th>'+esc(T("thdate"))+'</th><th>'+esc(T("thw"))+'</th><th>'+esc(T("raqamh"))+'</th><th></th></tr>';
    mine.forEach(function(x){
      html += '<tr><td>'+esc(dmy(x.date))+'</td><td>'+esc(x.note||"—")+(x.auto?' <span class="pill done">auto</span>':'')+'</td><td class="pos">'+money(x.amount)+'</td><td>'
            + (x.auto
                ? '<span class="hint" style="margin:0; font-size:11px;" title="Yeh entry mahine ki taqseem se khud bani hai — ise alag se delete na karein">🔒</span>'
                : '<button class="del" data-type="qz" data-id="'+esc(x.id)+'">✕</button>')
            + '</td></tr>';
    });
    html += '</table>';
    if(mine.some(function(x){ return x.auto; })){
      html += '<div class="hint"><b>auto</b> entries mahine ki taqseem (split) ke saath khud banti hain. Inhein hatane ke liye Monthly Accounts mein us mahine ki <b>Re-apply split</b> karein ya mahina delete karein — warna loan balance ghalat ho jayega.</div>';
    }
    html += '</div>';
  } else {
    html += '<div class="card"><div class="empty">'+esc(T("emptynik"))+'</div></div>';
  }
  return html;
}
