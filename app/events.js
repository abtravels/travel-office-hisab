/* ================= EVENTS ================= */
function runUpdateCheck(statusEl){
  if(statusEl) statusEl.innerHTML = "Checking…"+abSkeleton(1);
  fetch(location.pathname + "?_upd=" + Date.now(), { cache:"no-store" })
    .then(function(r){ return r.text(); })
    .then(async function(txt){
      var m = txt.match(/APP_VER = "([0-9.]+)"/);
      var live = m ? m[1] : null;
      if(!live){
        if(statusEl) statusEl.textContent = "Version not found.";
        appAlert("Could not check for a new version — the website could not be reached (internet?).", "Update check failed", "error");
        return;
      }
      if(!verNewer(live, APP_VER)){
        if(statusEl) statusEl.textContent = "You have the latest version (v"+APP_VER+").";
        appAlert("You have the latest version: v"+APP_VER+"\n\nIf the header still shows an old number, clear the browser cache.", "You're up to date", "success");
        return;
      }
      if(statusEl) statusEl.textContent = "Update available: v"+live;
      var go = await appConfirm("A new version is live: v"+live+" (yours: v"+APP_VER+")\n\nReload the app to the new version now?", "Update available", { okText:"Reload now", cancelText:"Later", type:"info" });
      if(go){
        // Cache-busted URL — GitHub Pages can keep the old index.html in the browser cache.
        try{ invDraftSave(); }catch(e){}
        try{ location.replace(_updReloadUrl(live)); }
        catch(e){ location.reload(); }
      }
    })
    .catch(function(){
      if(statusEl) statusEl.textContent = "Check failed.";
      appAlert("Could not check for updates — check your internet.", "Update check failed", "error");
    });
}
/* ===== Automatic update check (v3.66) =====
   App khulte hi, tab wapas aane par aur har 15 minute mein live version check hota he.
   Naya version mile to "Update now" ka prompt; accept karne par cache-busted reload. */
/* Update reload — query string (?sync=/ssid=) ko chhod kar v add karein. */
function _updReloadUrl(v){
  try{
    var u = new URL(location.href);
    u.searchParams.set("v", v);
    return u.pathname + u.search + u.hash;
  }catch(e){ return location.pathname + "?v=" + encodeURIComponent(v); }
}
function verNewer(a, b){
  var A = String(a || "").split("."), B = String(b || "").split(".");
  var n = Math.max(A.length, B.length);
  for(var i = 0; i < n; i++){
    var x = Number(A[i]) || 0, y = Number(B[i]) || 0;
    if(x > y) return true;
    if(x < y) return false;
  }
  return false;
}
var _updLastCheck = 0, _updPrompting = "";
function autoUpdateCheck(opts){
  opts = opts || {};
  var now = Date.now();
  if(!opts.force && now - _updLastCheck < 10 * 60 * 1000) return;
  /* Form bhar rahe hain to beech mein prompt na aaye (throttle bhi zaya na ho). */
  var ae = document.activeElement;
  if(ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" || ae.tagName === "SELECT")) return;
  _updLastCheck = now;
  fetch(location.pathname + "?_upd=" + now, { cache:"no-store" })
    .then(function(r){ return r.text(); })
    .then(function(txt){
      var m = txt.match(/APP_VER = "([0-9.]+)"/);
      if(!m) return;
      var live = m[1];
      if(!verNewer(live, APP_VER)) return;      // same ya purana — kuch na karein
      if(_updPrompting === live) return;
      /* Network round-trip ke dauran user form bharne laga ho to prompt na dikhayein. */
      var ae2 = document.activeElement;
      if(ae2 && (ae2.tagName === "INPUT" || ae2.tagName === "TEXTAREA" || ae2.tagName === "SELECT")) return;
      var skip = null;
      try{ skip = JSON.parse(localStorage.getItem("ab_upd_skip") || "null"); }catch(e){}
      /* "Later" dabaya ho to usi version ke liye 12 ghante chup rahein. */
      if(skip && skip.v === live && now - Number(skip.at || 0) < 12 * 60 * 60 * 1000) return;
      _updPrompting = live;
      appConfirm("A new version is available: v" + live + " (you have v" + APP_VER + ").\n\nUpdate now? The app will reload with the latest version.", "Update available", { okText:"Update now", cancelText:"Later", type:"info" })
        .then(function(go){
          _updPrompting = "";
          if(go){
            try{ invDraftSave(); }catch(e){}
            try{ location.replace(_updReloadUrl(live)); }
            catch(e){ location.reload(); }
          } else {
            try{ localStorage.setItem("ab_upd_skip", JSON.stringify({ v:live, at:Date.now() })); }catch(e){}
          }
        });
    })
    .catch(function(){}); // offline / file:// — chup rehne do
}
function bind(){
  var app = document.getElementById("app");

  /* Settings search — lambi Settings page par sirf matching cards dikhayein */
  var setSearch = document.getElementById("setSearch");
  if(setSearch) setSearch.oninput = function(){
    var q = this.value.trim().toLowerCase();
    var cards = app.querySelectorAll(".card");
    var shown = 0;
    for(var i = 0; i < cards.length; i++){
      var c = cards[i];
      if(c.contains(setSearch)) continue;
      var hit = !q || c.textContent.toLowerCase().indexOf(q) !== -1;
      c.style.display = hit ? "" : "none";
      if(hit && q) shown++;
    }
    var hint = document.getElementById("setSearchHint");
    if(hint){
      hint.textContent = !q
        ? "Ye page lamba hai — type karein to sirf milte julte cards nazar aayenge."
        : (shown ? shown + " card mila — box khali karein to sab wapas aa jayenge." : "Kuch nahi mila — doosra lafz try karein.");
    }
    app.querySelectorAll("[data-set-q]").forEach(function(b){
      b.classList.toggle("on", !!q && b.getAttribute("data-set-q") === q);
    });
  };
  app.querySelectorAll("[data-set-q]").forEach(function(b){
    b.onclick = function(){
      if(!setSearch) return;
      setSearch.value = b.getAttribute("data-set-q");
      setSearch.oninput();
    };
  });

  var sel = document.getElementById("monthSel");
  if(sel) sel.onchange = function(){ selectedMonth = sel.value; reconcileAppliedMonths(); render(); };

  var tmf = document.getElementById("tkMonthFilter");
  if(tmf) tmf.onchange = function(){ ticketFilter = tmf.value; render(); };
  var tkNewBtn = document.getElementById("tkNewBtn");
  if(tkNewBtn) tkNewBtn.onclick = function(){
    setCardOpen("tknew", true);
    var card = document.querySelector('.card[data-collapse="tknew"]');
    if(card && card.scrollIntoView) card.scrollIntoView({behavior:"smooth", block:"start"});
    var c = document.getElementById("tkClient");
    if(c) setTimeout(function(){ try{ c.focus(); }catch(e){} }, 350);
  };
  app.querySelectorAll(".js-row-menu").forEach(function(b){
    b.onclick = function(ev){
      if(ev) ev.stopPropagation();
      var tr = b.closest ? b.closest("tr") : null;
      if(tr) openRowSheet(tr);
    };
  });
  app.querySelectorAll("#tkList tbody tr[data-id]").forEach(function(tr){
    tr.onclick = function(ev){
      var el = ev.target;
      if(el && el.closest && el.closest("button, a")) return;   // buttons/links apna kaam karein
      openRowSheet(tr);
    };
  });
  if(!window.__rowSheetEsc){
    window.__rowSheetEsc = true;
    document.addEventListener("keydown", function(ev){
      if(ev.key === "Escape") closeRowSheet();
    });
  }
  var tkCsvBtn = document.getElementById("tkCsv");
  if(tkCsvBtn) tkCsvBtn.onclick = function(){
    var src = (S.tickets || []);
    if(ticketFilter !== "all") src = src.filter(function(t){ return String(t.date||"").slice(0,7) === ticketFilter; });
    var visible = new Set();
    document.querySelectorAll("#tkList tbody tr[data-search]").forEach(function(row){
      if(row.style.display !== "none") visible.add(row.getAttribute("data-id"));
    });
    src = src.filter(function(t){ return visible.has(String(t.id)); });
    src = src.slice().sort(function(a,b){ return String(a.date||"").localeCompare(String(b.date||"")); });
    if(!src.length){ appToast("Is list mein koi sale nahi hai.", true); return; }
    var rows = [];
    function line(arr){ rows.push(arr.map(csvVal).join(",")); }
    line(["Date","Client","Type","Detail","Persons","Phone","Cost","Sale","Profit","Payment","Received","Remaining","Sale price","Adj","Cost price","Previous ticket"]);
    src.forEach(function(t){
      var paid = ticketReceived(t);
      var adj = ticketAdj(t), sale = ticketNet(t);
      line([dmy(t.date), t.client||"", t.kind||"Ticket", t.detail||"", Math.max(1, Number(t.persons)||1),
            clientPhoneFor(t.client, t.phone), ticketCost(t), sale, (ticketProfitReady(t) ? ticketProfit(t) : ""),
            (t.paid === false ? "Unpaid" : "Paid"), paid, Math.max(0, sale - paid),
            Number(t.sale)||0, adj, Number(t.cost)||0, t.prevRef||""]);
    });
    downloadCsv(rows, "abtravels-sales-" + (ticketFilter === "all" ? "all" : ticketFilter) + ".csv");
    appToast("✓ CSV download ho gayi — Google Sheets / Excel mein khol lein.");
  };

  ["DASH","A","B","ABBU","WS","BAK"].forEach(function(k){
    var fm = document.getElementById(k+"MonthFilter");
    if(fm) fm.onchange = function(){ monthFilter[k] = fm.value; render(); };
  });

  var addM = document.getElementById("addMonth");
  if(addM) addM.onclick = function(){
    downloadBackup(); // naya mahina shuru hone se pehle apne aap backup
    autoDistribute(); // pichhle mahine ka profit hisaab khud baant do
    var d = new Date(), i = d.getMonth(), y = d.getFullYear();
    // pehli khali mahina dhoondein (current se aage)
    var mid;
    for(var k=0;k<24;k++){
      var m2 = i+k, y2 = y + Math.floor(m2/12);
      mid = y2+"-"+String((m2%12)+1).padStart(2,"0");
      if(!S.months[mid]) break;
    }
    S.months[mid] = { incomes:[], expenses:[], applied:false };
    addFixesToMonth(mid);
    save(); selectedMonth = mid; render();
  };

  var delM = document.getElementById("delMonth");
  if(delM) delM.onclick = function(){
    var mid = selectedMonth;
    if(!mid) return;
    var m = S.months[mid];
    if(!m){ alert(monthLabel(mid)+" has no data."); return; }
    var ne = (m.expenses||[]).length, ni = (m.incomes||[]).length;
    var aiLo = (m.applied && m.appliedInfo) ? (Number(m.appliedInfo.loan)||0) : 0;
    if(!confirm("Delete the month "+monthLabel(mid)+"?\n\nIncome entries: "+ni+" — Expense entries: "+ne
        + (aiLo > 0 ? "\n\n⚠ Is mahine ki taqseem lag chuki hai: loan balance "+money(aiLo)+" wapas barha diya jayega aur uska automatic qarza record bhi hat jayega." : "")
        + "\n\n(Tickets are separate and will not be deleted. Use this to remove a month that was imported by mistake.)\n\nPehle automatic backup liya jayega.")) return;
    if(!takeAutoBackup("Month deleted: " + monthLabel(mid))){ alert("Backup nahi ban saka — delete rok diya gaya."); return; }
    // Applied month delete ho raha hai to uski loan katrai bhi wapas karein (warna loan hamesha kam dikhega)
    if(aiLo > 0){
      S.settings.loanBalance = (Number(S.settings.loanBalance)||0) + aiLo;
      removeAutoQarza(mid);
    }
    delete S.months[mid];
    selectedMonth = null;
    save(); render();
  };

  var expShift = document.getElementById("expShift");
  if(expShift) expShift.onclick = function(){
    var from = (document.getElementById("expFrom")||{}).value;
    var to = (document.getElementById("expTo")||{}).value;
    if(!from || !to) return;
    if(from === to){ alert("Choose different months for &lsquo;from&rsquo; and &lsquo;to&rsquo;."); return; }
    if(!S.months[from]) return;
    var mv = (S.months[from].expenses||[]).slice();
    if(!mv.length){ alert(monthLabel(from)+" has no expenses."); return; }
    var tot = mv.reduce(function(a,b){ return a + (Number(b.amount)||0); }, 0);
    if(!confirm("Move "+mv.length+" expenses ("+money(tot)+") from "+monthLabel(from)+" to "+monthLabel(to)+"?")) return;
    if(!S.months[to]) S.months[to] = { incomes:[], expenses:[], applied:false };
    S.months[to].expenses = (S.months[to].expenses||[]).concat(mv);
    S.months[from].expenses = [];
    save(); selectedMonth = to; render();
  };

  var saveMR = document.getElementById("saveMRates");
  if(saveMR) saveMR.onclick = function(){
    var mid = selectedMonth; if(!mid) return;
    if(!S.months[mid]) S.months[mid] = { incomes:[], expenses:[], applied:false };
    var cv = (document.getElementById("mCharity")||{}).value;
    var lv = (document.getElementById("mLoan")||{}).value;
    if(cv === "" || cv === null) delete S.months[mid].charityRate;
    else { var cn = Number(cv); if(isNaN(cn) || cn < 0) cn = S.settings.charityRate; if(cn > 100) cn = 100; S.months[mid].charityRate = cn; }
    if(lv === "" || lv === null) delete S.months[mid].loanRate;
    else { var ln = Number(lv); if(isNaN(ln) || ln < 0) ln = S.settings.loanRate; if(ln > 100) ln = 100; S.months[mid].loanRate = ln; }
    save(); render();
    alert("Rates saved for "+monthLabel(mid)+" — the split now uses these rates.");
  };

  var reApplyBtn = document.getElementById("reapplyMonthBtn");
  if(reApplyBtn) reApplyBtn.onclick = function(){
    var mid = selectedMonth; if(!mid) return;
    if(!confirm("The split for "+monthLabel(mid)+" will be calculated again with the new rates.\n\nThe previous loan deduction is added back and re-deducted using the new calculation. Partners&rsquo; shares will also change. Continue?")) return;
    if(reapplyMonth(mid)){
      render();
      alert("Split applied again — charity, loan and partner balances are updated.");
    } else {
      render();
      alert("Could not re-apply — this month&rsquo;s profit is now 0 or below, so the rates stay unchanged.");
    }
  };

  function addItem(type){
    var dEl = document.getElementById(type==="income"?"inDesc":"exDesc");
    var aEl = document.getElementById(type==="income"?"inAmt":"exAmt");
    var desc = dEl.value.trim(), amt = Number(aEl.value);
    if(!desc || !(amt>0)) return;
    if(!S.months[selectedMonth]) S.months[selectedMonth] = { incomes:[], expenses:[], applied:false };
    S.months[selectedMonth][type==="income"?"incomes":"expenses"].push({ id:uid(), desc:desc, amount:amt });
    reapplyIfApplied(selectedMonth);
    save(); render();
  }
  var ai = document.getElementById("addIncome"); if(ai) ai.onclick = function(){ addItem("income"); };
  var ae = document.getElementById("addExpense"); if(ae) ae.onclick = function(){ addItem("expense"); };
  var ia = document.getElementById("inAmt"); if(ia) ia.onkeydown = function(e){ if(e.key==="Enter") addItem("income"); };
  var ea = document.getElementById("exAmt"); if(ea) ea.onkeydown = function(e){ if(e.key==="Enter") addItem("expense"); };

  app.querySelectorAll(".del[data-type='income'], .del[data-type='expense']").forEach(function(b){
    b.onclick = function(){
      var isInc = b.getAttribute("data-type") === "income";
      var type = isInc ? "incomes" : "expenses";
      var i = Number(b.getAttribute("data-i"));
      var arr = (S.months[selectedMonth] || {})[type] || [];
      var it = arr[i];
      if(!it) return;
      var nm = it.desc || it.label || it.src || (isInc ? "income" : "expense");
      if(!confirm("Delete this " + (isInc ? "income" : "expense") + "?\n\n" + nm + " — " + money(it.amount||0) + "\n\nAuto-backup ban jayega — ↩ Undo se wapas aa sakta hai.")) return;
      if(!takeAutoBackup(isInc ? "1 income deleted" : "1 expense deleted", true)){ alert("Backup nahi ban saka — delete rok diya gaya."); return; }
      S.months[selectedMonth][type].splice(i,1);
      reapplyIfApplied(selectedMonth);
      save(); render();
    };
  });
  // "shayad double-entry" ka mark hata dein (kharcha waisa hi rahega)
  app.querySelectorAll(".del[data-unflag]").forEach(function(b){
    b.onclick = function(){
      var i = Number(b.getAttribute("data-unflag"));
      var m = S.months[selectedMonth];
      if(m && m.expenses[i]){ delete m.expenses[i].doubleEntry; save(); render(); }
    };
  });
  // ticket ka "shayad double-entry" mark hata dein
  app.querySelectorAll(".del[data-unflagTk]").forEach(function(b){
    b.onclick = function(){
      var id = b.getAttribute("data-unflagTk");
      var t = (S.tickets||[]).filter(function(x){ return x.id === id; })[0];
      if(t){ delete t.doubleEntry; save(); render(); }
    };
  });

  /* Manual "split this month now" — sirf tab dikhta he jab mahina abhi taqseem
     nahi hua aur munafa positive ho. Loan balance aur auto-qarza record badalta
     he, is liye pehle tasdeeq lein. */
  var ap = document.getElementById("applyMonth");
  if(ap) ap.onclick = function(){
    var c = monthCalc(selectedMonth);
    /* Preview: har hissa ek line mein, taake apply se pehle saaf dikhe */
    var msg = "Split " + monthLabel(selectedMonth) + " now?\n\n"
      + "Gross income (sales profit + income): " + money(c.income) + "\n"
      + "Expenses: " + money(c.expenses) + "\n"
      + "Father withdrawal: " + money(c.abbu) + (c.commission ? "\nWaseem commission: " + money(c.commission) : "") + "\n"
      + "= Net profit: " + money(c.net) + "\n\n"
      + "Charity (" + c.charityRate + "%): " + money(c.charity) + "\n"
      + "Loan payment (" + c.loanRate + "%): " + money(c.loanPay) + " (loan balance kam hoga)\n"
      + S.settings.partnerA + " ka hissa: " + money(c.each) + "\n"
      + S.settings.partnerB + " ka hissa: " + money(c.each);
    if(!confirm(msg)) return;
    if(applyMonthNow(selectedMonth)) render();
    else alert("Is mahine ki taqseem nahi ho saki — munafa (net profit) 0 ya kam he, ya mahina pehle hi apply ho chuka he.");
  };

  app.querySelectorAll(".del[data-type='draw']").forEach(function(b){
    b.onclick = function(){
      var id = b.getAttribute("data-id");
      var dr = (S.draws||[]).filter(function(x){ return x.id === id; })[0];
      if(!dr) return;
      if(!confirm("Delete this withdrawal?\n\n" + (dr.partner||"") + " — " + money(dr.amount||0) + " — " + dmy(dr.date||"") + "\n\nAuto-backup ban jayega — ↩ Undo se wapas aa sakta hai.")) return;
      if(!takeAutoBackup("1 withdrawal deleted", true)){ alert("Backup nahi ban saka — delete rok diya gaya."); return; }
      S.draws = S.draws.filter(function(d){ return d.id !== id; });
      save(); render();
    };
  });
  var ad = document.getElementById("addDraw");
  if(ad) ad.onclick = function(){
    var amt = Number(document.getElementById("drawAmt").value);
    if(!(amt>0)) return;
    var dd = readDate("drawDate", true); if(!dd) return;
    var drNote = (document.getElementById("drawNote")||{}).value||"";
    var drP = ad.getAttribute("data-p")||"A";
    S.draws.push({ id:uid(), partner:drP, amount:amt,
                   note:drNote,
                   date:dd });
    monthFilter[drP] = String(dd).slice(0,7); // nayi entry foran nazar aaye
    save(); render();
    try{ tgSend("Raqam nikali gayi", drawNotifyText(drP, amt, dd, drNote)); }catch(e){}
  };
  var ab = document.getElementById("addAbbu");
  if(ab) ab.onclick = function(){
    var amt = Number(document.getElementById("abbuAmt").value);
    if(!(amt>0)) return;
    var dd = readDate("abbuDate", true); if(!dd) return;
    S.draws.push({ id:uid(), partner:"ABBU", amount:amt,
                   note:(document.getElementById("abbuNote")||{}).value||"",
                   date:dd });
    monthFilter.ABBU = String(dd).slice(0,7);
    save(); render();
  };

  var arv = document.getElementById("addRv");
  if(arv) arv.onclick = function(){
    var name = document.getElementById("rvClient").value.trim();
    var total = Number(document.getElementById("rvTotal").value);
    if(!name || !(total>0)) return;
    var dd = readDate("rvDate", true); if(!dd) return;
    S.receivables.push({ id:uid(), client:name, note:document.getElementById("rvNote").value.trim(), total:total, date:dd,
                         phone:((document.getElementById("rvPhone")||{}).value||"").trim(), payments:[] });
    monthFilter.BAK = String(dd).slice(0,7);
    save(); render();
    setCardOpen("rvlist", true);
  };
  app.querySelectorAll(".rv-paybtn").forEach(function(b){
    b.onclick = function(){
      var id = b.getAttribute("data-id");
      var r = S.receivables.find(function(x){ return x.id===id; }); if(!r) return;
      var amtEl = app.querySelector(".rv-pay[data-id='"+id+"']");
      var dateEl = app.querySelector(".rv-date[data-id='"+id+"']");
      var amt = Number(amtEl.value);
      if(!(amt>0)) return;
      var payDt = readDateEl(dateEl, true); if(!payDt) return;
      if(!takeAutoBackup("Payment received",true)) return;
      r.payments.push({ amount:amt, date:payDt });
      save(); render();
      var rvTotal = Number(r.total) || 0, rvGot = payListSum(r.payments), rvLeft = Math.max(0, rvTotal - rvGot);
      receiptOffer("\u2713 " + money(amt) + " jama — baqi " + money(rvLeft) + ".",
        receiptText({ client:r.client, amount:amt, date:payDt, detail:r.note, total:rvTotal, received:rvGot, remaining:rvLeft }),
        clientPhoneFor(r.client, r.phone));
    };
  });
  /* Refunds card: airline se mila / client ko diya (v3.45) */
  [["rf-sup", refundSupReceive], ["rf-cli", refundCliGive]].forEach(function(p){
    app.querySelectorAll("." + p[0]).forEach(function(b){
      b.onclick = function(){
        var t = (S.tickets || []).filter(function(x){ return x.id === b.getAttribute("data-id"); })[0];
        if(t) p[1](t);
      };
    });
  });
  app.querySelectorAll(".del[data-type='receivable']").forEach(function(b){
    b.onclick = function(){
      var id = b.getAttribute("data-id");
      var rr = (S.receivables||[]).filter(function(x){ return x.id === id; })[0];
      if(!rr) return;
      if(!confirm("Delete this client entry?\n\n" + (rr.client||"") + " — " + money(rr.total||0) + "\n\nAuto-backup ban jayega — ↩ Undo se wapas aa sakta hai.")) return;
      if(!takeAutoBackup("1 client entry deleted", true)){ alert("Backup nahi ban saka — delete rok diya gaya."); return; }
      S.receivables = S.receivables.filter(function(x){ return x.id !== id; });
      save(); render();
    };
  });

  var tcs = document.getElementById("tkCost"), tsa = document.getElementById("tkSale");
  /* ---- Change sale: purani ticket ka refund credit (v3.12) ---- */
  var kKind = document.getElementById("tkKind"), kBox = document.getElementById("tkChangeBox");
  var kPrev = document.getElementById("tkPrev"), kAdj = document.getElementById("tkAdj");
  var kHint = document.getElementById("tkChangeHint");
  function tkIsChange(){ return !!(kKind && kKind.value === "Change"); }
  function tkAdjNow(){
    var sale = Number(tsa && tsa.value) || 0;
    if(!tkIsChange()) return 0;
    return Math.min(sale, Math.max(0, Number(kAdj && kAdj.value) || 0));
  }
  function updTickHint(){
    var hint = document.getElementById("tkProfitHint");
    if(!hint) return;
    var sale = Number(tsa && tsa.value) || 0;
    var cost = Number(tcs && tcs.value) || 0;
    var adj = tkAdjNow();
    /* Adj sale aur supplier cost dono se minus hota he, is liye profit wohi
       rehta he jo gross sale − gross cost deta he (helper se match). */
    if(!(sale > 0) || !(cost > 0)){
      hint.innerHTML = 'Profit: <b>—</b> <span style="color:var(--muted);">(cost aur sale dono likhein — tab tak profit mein nahi gina jayega)</span>';
      updAdvHint();
      return;
    }
    var p = sale - cost;
    hint.innerHTML = 'Profit: <b>'+money(p)+'</b>'+(p<0?' <span style="color:var(--red);">(loss)</span>':'')
      + (adj ? ' <span style="color:var(--muted);">(adj profit par asar nahi karta)</span>' : '');
    updAdvHint();
  }
  /* Advance hint — sale/advance badalte hi baqi amount (v3.24) */
  var kAdv = document.getElementById("tkAdv");
  function updAdvHint(){
    var el = document.getElementById("tkAdvHint");
    if(!el) return;
    var sale = Number(tsa && tsa.value) || 0;
    var advRaw = Number(kAdv && kAdv.value) || 0;
    var sp = ticketAdvanceSplit(sale, tkAdjNow(), advRaw, true);
    if(!sale && !advRaw){ el.innerHTML = 'Advance likhein to baqi amount yahan nazar aayega.'; return; }
    if(sp.adv > advRaw) el.innerHTML = '⚠ Advance net ' + money(sp.net) + ' se bara he — ' + money(sp.adv) + ' count hoga.';
    else if(!sp.adv) el.innerHTML = 'Poora ' + money(sp.net) + ' abhi tak baqi — Pending Payments mein jayega.';
    else if(sp.left > 0) el.innerHTML = '✓ Abhi mila: <b>' + money(sp.adv) + '</b> · baqi <b>' + money(sp.left) + '</b> Pending Payments mein jayega.';
    else el.innerHTML = '✓ Poora ' + money(sp.net) + ' mil gaya — kuch baqi nahi.';
  }
  if(kAdv) kAdv.oninput = updAdvHint;
  updAdvHint();
  if(tcs) tcs.oninput = function(){ updTickHint(); tkChangeUpdate(); };
  if(tsa) tsa.oninput = updTickHint;
  function tkPrevList(){
    if(!kPrev) return;
    var cq = String(((document.getElementById("tkClient")||{}).value)||"").trim().toLowerCase();
    var list = (S.tickets||[]).slice().sort(function(a,b){ return String(b.date||"").localeCompare(String(a.date||"")); });
    /* Client ka naam likha he to usi ke tickets; warna sab (taze pehle) —
       taake purani ticket har surat mein mil jaye. */
    var only = cq ? list.filter(function(t){ return String(t.client||"").toLowerCase().indexOf(cq) >= 0; }) : list;
    list = only.slice(0, 40);
    var keep = kPrev.value;
    kPrev.innerHTML = '<option value="">— purani sale chunein —</option>' + list.map(function(t){
      /* Pehle se kisi change se juri hui ticket dobara link na ho */
      var linkedTo = (S.tickets||[]).filter(function(x){ return x.prevId === t.id; })[0];
      return '<option value="'+esc(t.id)+'"'+(linkedTo?' title="Already linked to a change sale"':'')+'>'
        + esc(dmy(t.date))+' · '+esc(t.client||"")+(t.detail?' · '+esc(t.detail):'')
        + ' · baqi '+money(ticketRemaining(t))+(t.paid === true ? ' (paid)' : '')
        + (linkedTo ? ' ⚠ already linked' : '')+'</option>';
    }).join("");
    if(keep) kPrev.value = keep;
  }
  /* Adj khud-ba-khud nahi bharta: adj airline ka refund credit hota he, jo aksar
     purani ticket ke baqi se mukhtalif hota he (misal: baqi 32,000, adj 19,500).
     Hint mein chhota button he — user chahe to baqi amount adj mein daal de. */
  function tkPrevFill(){
    tkChangeUpdate(); updTickHint();
  }
  function tkUsePrevDue(){
    if(!kPrev || !kAdj || !kPrev.value) return;
    var pt = (S.tickets||[]).filter(function(t){ return t.id === kPrev.value; })[0];
    if(!pt) return;
    kAdj.value = Math.max(0, Math.round(ticketRemaining(pt)));
    tkChangeUpdate(); updTickHint();
  }
  function tkChangeUpdate(){
    if(!kBox) return;
    var isCh = tkIsChange();
    kBox.style.display = isCh ? "" : "none";
    if(!isCh || !kHint) return;
    var sale = Number(tsa && tsa.value) || 0;
    var rawAdj = Math.max(0, Number(kAdj && kAdj.value) || 0);
    var adj = tkAdjNow();
    var prev = (kPrev && kPrev.value) ? (S.tickets||[]).filter(function(t){ return t.id === kPrev.value; })[0] : null;
    var oldDue = prev ? ticketRemaining(prev) : 0;
    var net = Math.max(0, sale - adj);
    var cost = Number(tcs && tcs.value) || 0;
    var out = ['Client ko dena he: <b>'+money(net)+'</b>'+(adj ? ' ('+money(sale)+' − '+money(adj)+' adj)' : '')];
    if(adj){
      var effCost = Math.max(0, cost - adj);
      out.push('Supplier cost: '+money(cost)+' − '+money(adj)+' adj = <b>'+money(effCost)+'</b>');
    }
    if(prev){
      out.push('Purani ticket ka baqi: <b>'+money(oldDue)+'</b> · client ka total pending: <b>'+money(oldDue + net)+'</b>'
        + ' <button type="button" class="btn small" id="tkUseDue" style="margin:0 0 0 6px; padding:2px 8px; font-size:11px;">adj = baqi</button>');
      var dupLink = (S.tickets||[]).filter(function(t){ return t.prevId === prev.id; })[0];
      if(dupLink) out.push('<span style="color:var(--red);">Ye purani ticket pehle se ek change sale ('+esc(dmy(dupLink.date))+') se juri hui he.</span>');
      if(prev.paid === true) out.push('<span style="color:var(--muted);">Purani ticket paid ho chuki he — us ka baqi 0 he.</span>');
    }
    else out.push('Purani sale link nahi — sirf is ticket ka amount count hoga.');
    if(rawAdj > sale && sale > 0) out.push('<span style="color:var(--red);">Adj sale price se bara nahi ho sakta — '+money(sale)+' tak mehdood kar diya jayega.</span>');
    kHint.innerHTML = out.join('<br>');
    updAdvHint();
  }
  if(kKind) kKind.onchange = function(){ tkPrevList(); tkChangeUpdate(); updTickHint(); };
  if(kPrev) kPrev.onchange = tkPrevFill;
  if(kAdj) kAdj.oninput = function(){ tkChangeUpdate(); updTickHint(); };
  /* Hint har update par dobara banta he — is liye click delegate karte hain. */
  if(kHint) kHint.onclick = function(ev){
    var el = ev.target;
    if(el && el.id === "tkUseDue"){ ev.preventDefault(); tkUsePrevDue(); }
  };
  var kClientEl = document.getElementById("tkClient");
  if(kClientEl) kClientEl.oninput = function(){ tkPrevList(); tkChangeUpdate(); };
  if(tsa && tsa.oninput){
    var tkSalePrevInput = tsa.oninput;
    tsa.oninput = function(){ tkSalePrevInput.call(this); tkChangeUpdate(); };
  }
  if(tkIsChange()){ tkPrevList(); tkChangeUpdate(); }
  var at = document.getElementById("addTicket");
  if(at) at.onclick = function(){
    var client = document.getElementById("tkClient").value.trim();
    var cost = Number(document.getElementById("tkCost").value) || 0;
    var sale = Number(document.getElementById("tkSale").value) || 0;
    if(!client || !(sale>0 || cost>0)){ alert("Client name and at least one amount (cost or sale) are required."); return; }
    var kind = (document.getElementById("tkKind")||{}).value || "Ticket";
    var tkDate = readDate("tkDate", true); if(!tkDate) return;
    /* Change sale: adj tabhi lagta he jab client price maujood ho. Bina sale
       ke adj clamp ho kar 0 ho jata tha, is liye pehle hi rok dete hain. */
    if(kind === "Change" && !(sale > 0)){
      appToast("Change sale ke liye Sale price zaroori he (adj usi se minus hota he).", true);
      try{ document.getElementById("tkSale").focus(); }catch(e){}
      return;
    }
    var detailTxt = ((document.getElementById("tkDetail")||{}).value||"").trim();
    var persons = Math.min(99, Math.max(1, Math.floor(Number((document.getElementById("tkPersons")||{}).value) || 1)));
    /* Change: adj client ki sale price se minus hota he */
    var adj = 0, prevId = "", prevRef = "";
    if(kind === "Change"){
      var rawAdj = Number((document.getElementById("tkAdj")||{}).value) || 0;
      adj = Math.min(sale, Math.max(0, rawAdj));
      if(rawAdj > sale) appToast("Adj sale price se bara tha — "+money(sale)+" tak mehdood kar diya.", true);
      prevId = (document.getElementById("tkPrev")||{}).value || "";
      prevRef = ((document.getElementById("tkPrevRef")||{}).value||"").trim();
      /* Ek purani ticket sirf ek hi change se jur sakti he — warna us ka
         outstanding do dafa count hota he. */
      var alreadyLinked = prevId ? (S.tickets||[]).filter(function(x){ return x.prevId === prevId; })[0] : null;
      if(alreadyLinked){
        appToast("Ye purani ticket pehle se " + dmy(alreadyLinked.date) + " ki change sale se juri hui he.", true);
        return;
      }
      if(!prevRef && prevId){
        var pt = (S.tickets||[]).filter(function(x){ return x.id === prevId; })[0];
        if(pt) prevRef = (pt.detail || ("Sale " + dmy(pt.date))) + (pt.kind ? " ("+pt.kind+")" : "");
      }
    }
    S.tickets.push({
                     id:uid(), date:tkDate, client:client, kind:kind,
                     payMethod:((document.getElementById("tkPayMethod")||{}).value||"Cash"),
                     nic:((document.getElementById("tkNic")||{}).value||"").trim(),
                     phone:((document.getElementById("tkPhone")||{}).value||"").trim(),
                     detail:detailTxt, cost:cost, sale:sale, persons:persons,
                     adj:adj, prevId:prevId, prevRef:prevRef,
                     paid:(function(){
                       var advRaw = Number((document.getElementById("tkAdv")||{}).value) || 0;
                       var wantPaid = (document.getElementById("tkPaid").value !== "unpaid");
                       return ticketAdvanceSplit(sale, adj, advRaw, wantPaid).paid;
                     })(),
                     commission:Number(document.getElementById("tkComm").value) || 0 });
    /* Advance abhi mila hua -> payments[] mein, taake baqi amount khud
       Pending Payments mein count ho (v3.24). */
    (function(){
      var advRaw = Number((document.getElementById("tkAdv")||{}).value) || 0;
      if(!(advRaw > 0)) return;
      var sp = ticketAdvanceSplit(sale, adj, advRaw, true);
      if(!(sp.adv > 0)) return;
      var advDateEl = document.getElementById("tkAdvDate");
      var advDate = ((advDateEl && advDateEl.value) || "") || tkDate;
      if(!/^\d{4}-\d{2}-\d{2}$/.test(advDate)) advDate = tkDate;
      var nt = S.tickets[S.tickets.length - 1];
      nt.payments = [{ amount:sp.adv, date:advDate, note:"advance" }];
    })();
    ensureClientRecord(client, ((document.getElementById("tkNic")||{}).value||"").trim(), ((document.getElementById("tkPhone")||{}).value||"").trim());
    ticketFilter = String(tkDate).slice(0,7); // naya ticket foran nazar aaye
    save(); render();
    /* Team ko khabar — nayi sale (v4.08). Sheet import aur staff booking par
       nahi jati, ye sirf yahan se dali gayi sale par he.
       v4.10: koi toast nahi (user ne kaha app ke andar message na aaye) aur text
       banane mein koi ghalti ho to bhi notification chhorte nahi — sada text chala
       dete hain, taake message zaroor jaye. */
    (function(){
      var t = S.tickets[S.tickets.length - 1];
      var text = "";
      try{ text = saleNotifyText(t); }
      catch(e){ text = String((t && t.client) || "Nayi sale") + " — nayi sale " + (t && t.date ? dmy(t.date) : ""); }
      try{ tgSend("Nayi sale", text); }catch(e){ try{ tgMark(false, String((e && e.message) || e)); }catch(e2){} }
    })();
    setCardOpen("tknew", false);
    if(!window.__saveWarned) appToast("✓ Sale saved");
    var sheetEl = document.getElementById("tkList");
    if(sheetEl && sheetEl.scrollIntoView) setTimeout(function(){ sheetEl.scrollIntoView({behavior:"smooth", block:"start"}); }, 80);
  };
  // Sales search — client ke naam se tickets/umrah dhoondein
  var tks = document.getElementById("tkSearch");
  /* Cost ya sale khali wali sales ki list — sirf wahi rows dikhen */
  var tkMiss = document.getElementById("tkShowMissing");
  if(tkMiss) tkMiss.onclick = function(){
    var on = tkMiss.getAttribute("data-on") !== "1";
    tkMiss.setAttribute("data-on", on ? "1" : "0");
    tkMiss.textContent = on ? "Sab sales dikhayein" : "Ye sales dikhayein";
    tkMiss.setAttribute("aria-pressed", String(on));
    if(tks) tks.oninput();
  };
  if(tks) tks.oninput = function(){
    var q = this.value.trim().toLowerCase();
    var cnt = document.getElementById("tkSearchCount");
    var rowsAll = document.querySelectorAll("#tkList tbody tr[data-search]");
    var missingOnly = tkMiss && tkMiss.getAttribute("data-on") === "1";
    var shown = 0, sc = 0, ss = 0, sn = 0, seff = 0, sp = 0, persons = 0;
    rowsAll.forEach(function(r){
      var hay = r.getAttribute("data-search") || "";
      var missing = !(Number(r.getAttribute("data-cost")) > 0 && Number(r.getAttribute("data-sale")) > 0);
      var ok = (!q || hay.indexOf(q) >= 0) && (!missingOnly || missing);
      r.style.display = ok ? "" : "none";
      if(ok){
        shown++;
        sc += Number(r.getAttribute("data-cost"))||0;
        ss += Number(r.getAttribute("data-sale"))||0;
        sn += Number(r.getAttribute("data-net"))||0;
        seff += Number(r.getAttribute("data-eff"))||0;
        sp += Number(r.getAttribute("data-profit"))||0;
        persons += Number(r.querySelector(".c-pax").textContent) || 1;
      }
    });
    var eC = document.getElementById("tkSumCost"), eS = document.getElementById("tkSumSale"), eP = document.getElementById("tkSumProfit");
    if(eC) eC.innerHTML = money(sc) + (sc !== seff ? '<span class="cell-sub" id="tkSumCostSub">adj / refund −'+esc(money(sc - seff))+' = '+esc(money(seff))+'</span>' : '');
    if(eS) eS.innerHTML = money(ss) + (ss !== sn ? '<span class="cell-sub" id="tkSumSaleSub">adj / refund −'+esc(money(ss - sn))+' = '+esc(money(sn))+'</span>' : '');
    if(eP){ eP.innerHTML = money(sp); eP.className = "num " + (sp >= 0 ? "pos" : "neg"); }
    var count = document.getElementById("tkSumCount"), pax = document.getElementById("tkSumPersons");
    if(count) count.textContent = shown + (shown === 1 ? " sale" : " sales");
    var badge = document.querySelector(".sheet-title .sheet-count");
    if(badge) badge.textContent = shown;
    if(pax) pax.textContent = persons;
    if(cnt) cnt.textContent = q || missingOnly ? shown + " of " + rowsAll.length + " sales" + (missingOnly ? " · Missing prices" : "") : "";
  };
  // Invoice generator
  var gi = document.getElementById("genInv");
  // One entry per line, keeping blank lines so names and NICs stay aligned.
  function invPaxLines(id){
    var a = String(((document.getElementById(id)||{}).value||"")).replace(/\r/g, "").split("\n").map(function(x){ return x.trim(); });
    while(a.length && !a[a.length-1]) a.pop();
    return a;
  }
  if(gi) gi.onclick = function(){
    var invDt = readDate("invDate", true); if(!invDt) return;
    var invTm = readTime("invTime"); if(invTm === null) return;
    var invAr = readTime("invArr"); if(invAr === null) return;
    var retDt = readDate("invRetDate", false); if(retDt === null) return;
    var retTm = readTime("invRetTime"); if(retTm === null) return;
    var retAr = readTime("invRetArr"); if(retAr === null) return;
    var d = {
      pnr: ((document.getElementById("invPnr")||{}).value||"").trim().toUpperCase(),
      name: ((document.getElementById("invClient")||{}).value||"").trim(),
      nic: ((document.getElementById("invNic1")||{}).value||"").trim(),
      air: ((document.getElementById("invAir")||{}).value||""),
      pax: Math.max(1, Number((document.getElementById("invPax")||{}).value) || 1),
      tkNo: ((document.getElementById("invTk")||{}).value||"").trim(),
      paxNames: invPaxLines("invPaxNames"),
      paxNics: invPaxLines("invNicMulti"),
      from: ((document.getElementById("invFrom")||{}).value||"").trim().toUpperCase(),
      to: ((document.getElementById("invTo")||{}).value||"").trim().toUpperCase(),
      flightNo: ((document.getElementById("invFlightNo")||{}).value||"").trim().toUpperCase(),
      retFlightNo: ((document.getElementById("invRetFlightNo")||{}).value||"").trim().toUpperCase(),
      date: invDt,
      time: invTm,
      hand: Number((document.getElementById("invHand")||{}).value) || 0,
      bag: Number((document.getElementById("invBag")||{}).value) || 0,
      bagRetRaw: String((document.getElementById("invBagRet")||{}).value||"").trim(),
      nr: !!((document.getElementById("invNR")||{}).checked),
      tmp: !!((document.getElementById("invTmp")||{}).checked),
      docType: ((document.getElementById("invDoc")||{}).value||"ticket"),
      bed: ((document.getElementById("invBed")||{}).value||""),
      beds: Number((document.getElementById("invBeds")||{}).value)||0,
      flightType: ((document.getElementById("invFlightType")||{}).value||"Direct"),
      hotel: ((document.getElementById("invHotel")||{}).value||"").trim(),
      nights: Number((document.getElementById("invNights")||{}).value)||0,
      child: !!((document.getElementById("invChild")||{}).checked),
      childPrice: Number((document.getElementById("invChildPrice")||{}).value)||0,
      pkg: Number((document.getElementById("invPkg")||{}).value)||0,
      paid: Number((document.getElementById("invPaid")||{}).value)||0,
      makkahDist: Number((document.getElementById("invMakkahDist")||{}).value)||0,
      madinahDist: Number((document.getElementById("invMadinahDist")||{}).value)||0,
      shuttle: !!((document.getElementById("invShuttle")||{}).checked),
      ziyarat: !!((document.getElementById("invZiyarat")||{}).checked),
      meal: !!((document.getElementById("invMeal")||{}).checked),
      seat: ((document.getElementById("invSeat1")||{}).value||"").trim().toUpperCase(),
      paxSeats: (function(){
        var a = String(((document.getElementById("invSeats")||{}).value||"")).replace(/\r/g, "").split("\n").map(function(x){ return x.trim().toUpperCase(); });
        while(a.length && !a[a.length-1]) a.pop();
        return a;
      })(),
      arr: invAr,
      retArr: retAr,
      retSeat: ((document.getElementById("invRetSeat1")||{}).value||"").trim().toUpperCase(),
      paxRetSeats: (function(){
        var a = String(((document.getElementById("invRetSeats")||{}).value||"")).replace(/\r/g, "").split("\n").map(function(x){ return x.trim().toUpperCase(); });
        while(a.length && !a[a.length-1]) a.pop();
        return a;
      })(),
      trip: ((document.getElementById("invTrip")||{}).value||"one")
    };
    // Checked-in bag: khali return box = jaane jaisa; 0 = NIL
    d.bagRet = d.bagRetRaw === "" ? d.bag : (Number(d.bagRetRaw) || 0);
    // One-way: ignore any stale return-seat / return-bag values
    if(d.trip !== "round"){ d.retSeat = ""; d.paxRetSeats = []; d.bagRet = d.bag; }
    // Umrah invoice: koi PNR/airline nahi — pehle passenger ke naam se save hoti hai
    if(d.docType === "umrah"){ d.pnr = ""; d.air = ""; d.nr = false; d.from = d.from || "—"; d.to = d.to || "—"; }
    // Multi-passenger form: pehla passenger hi invoice ka naam hai (single client box hidden hota hai)
    if(d.pax > 1){
      d.name = d.paxNames[0] || "";
      d.nic = d.paxNics[0] || "";
      d.seat = ""; d.retSeat = "";   // single-seat boxes chhupe hote hain — purani value na chhape
    } else {
      if(!d.name && d.paxNames.length) d.name = d.paxNames[0];
      if(!d.nic && d.paxNics.length) d.nic = d.paxNics[0];
    }
    if(d.docType !== "umrah"){
      if(!d.pnr || !d.name){ alert("PNR and passenger name are both required."); return; }
      if(!d.from || !d.to){ alert("Please enter both From and To airports."); return; }
    } else if(!d.name){ alert("Passenger name is required."); return; }
    ensureClientRecord(d.name, d.nic || (d.paxNics||[])[0] || "");
    var dt = new Date(d.date + "T00:00:00");
    d.dateTxt = d.date ? dmy(d.date) : "";
    d.timeTxt = invTimeTxt(d.time);
    d.arrTxt = invTimeTxt(d.arr);
    if(invAlwaysNR(d.air)) d.nr = true;
    d.out = { from:d.from, to:d.to, date:d.date, time:d.time, arr:invAr, flightNo:d.flightNo || "", dateTxt:d.dateTxt, timeTxt:d.timeTxt, arrTxt:d.arrTxt, meal:d.meal, air:d.air };
    if(d.docType !== "umrah"){
      var ocx = readInvCx("invCx", d.out);
      if(ocx === undefined) return;
      if(ocx) d.out.cx = ocx;
    }
    if(d.trip === "round" && d.docType !== "umrah"){
      d.ret = {
        from: ((document.getElementById("invRetFrom")||{}).value||"").trim().toUpperCase(),
        to: ((document.getElementById("invRetTo")||{}).value||"").trim().toUpperCase(),
        date: retDt,
        time: retTm,
        arr: retAr,
        flightNo: d.retFlightNo || "",
        meal: d.meal,
        air: d.air
      };
      if(d.ret.date){
        var rt = new Date(d.ret.date + "T00:00:00");
        d.ret.dateTxt = dmy(d.ret.date);
      }
      d.ret.timeTxt = invTimeTxt(d.ret.time);
      d.ret.arrTxt = invTimeTxt(d.retArr);
      if(!d.ret.from || !d.ret.to){ alert("Please enter the return airports too (or choose One-way)."); return; }
      var rcx = readInvCx("invRetCx", d.ret);
      if(rcx === undefined) return;
      if(rcx) d.ret.cx = rcx;
    } else { d.ret = null; }
    lastInv = d;
    invDraftClear();   // invoice ban gayi — adhoora draft ab nahi chahiye
    // Invoice save karein (default ON) — sale se link ho to sale ke sath, warna "Saved invoices" mein
    var saveChk = document.getElementById("invSaveIt");
    var saveIt = saveChk ? !!saveChk.checked : true;
    var lkSt = document.getElementById("invLinkStatus");
    if(saveIt){
      if(invLinkId){
        var lk = (S.tickets||[]).filter(function(x){ return x.id === invLinkId; })[0];
        if(lk){ if(lk.inv && !takeAutoBackup("Linked invoice edit", true)) return; lk.inv = d; }
        save();
        if(lkSt) lkSt.textContent = lk ? ("✓ Invoice saved with the sale of "+(lk.client||"")+" ("+dmy(lk.date)+").") : "Linked sale not found.";
      } else {
        if(!S.invoices) S.invoices = [];
        var exist = null;
        var isUmrah = (d.docType === "umrah");
        for(var ii = 0; ii < S.invoices.length; ii++){
          var cx = S.invoices[ii].d || {};
          if(isUmrah){
            // Umrah: PNR nahi hoti — pehle passenger (name) + date se pehchaan
            if((cx.docType||"ticket") === "umrah" && cx.name === d.name && cx.date === d.date){ exist = S.invoices[ii]; break; }
          } else if(cx.name === d.name && cx.pnr === d.pnr && cx.date === d.date && (cx.docType||"ticket") === "ticket"){ exist = S.invoices[ii]; break; }
        }
        if(exist){ if(!takeAutoBackup("Invoice edit", true)) return; exist.d = d; exist.date = d.date; exist.savedAt = Date.now(); }
        else S.invoices.push({ id: uid(), date: d.date, savedAt: Date.now(), d: d });
        save();
        if(lkSt) lkSt.textContent = "✓ Invoice saved in “Saved invoices”.";
      }
    } else {
      if(lkSt) lkSt.textContent = "Invoice save nahi hui (aap ne Save hata diya tha).";
    }
    var out = document.getElementById("invOut");
    if(out){ out.innerHTML = invHtml(d); out.scrollIntoView({behavior:"smooth", block:"start"}); }
    var pb = document.getElementById("invPrintBtn");
    if(pb) pb.style.display = "block";
    var srow = document.getElementById("invShareRow");
    if(srow) srow.style.display = "flex";
    var sh = document.getElementById("invShareHint");
    if(sh) sh.style.display = "block";
    var cb = document.getElementById("invCloseBtn");
    if(cb) cb.style.display = "block";
    // PDF background mein tayyar kar lein taake share foran ho (iPhone par zaroori)
    invPdfCache = null;
    setTimeout(function(){ try{ prepareInvPdf().catch(function(){}); }catch(e){} }, 400);
  };
  var invAirSel = document.getElementById("invAir");
  if(invAirSel){
    var applyNR = function(){
      var nr = document.getElementById("invNR"), hint = document.getElementById("nrHint");
      var isNR = invAlwaysNR(invAirSel.value);
      if(nr){
        if(isNR){ nr.checked = true; nr.disabled = true; nr.setAttribute("data-auto", "1"); }
        else {
          nr.disabled = false;
          if(nr.getAttribute("data-auto") === "1"){ nr.checked = false; nr.removeAttribute("data-auto"); }
        }
      }
      if(hint) hint.textContent = isNR ? "This airline's tickets are always non-refundable — the stamp is applied automatically." : "";
    };
    invAirSel.onchange = applyNR;
    applyNR();
  }
  var tripEl = document.getElementById("invTrip");
  if(tripEl) tripEl.onchange = function(){
    var w = document.getElementById("invRetWrap");
    if(w) w.style.display = (this.value === "round") ? "block" : "none";
    var isRound = this.value === "round";
    [].forEach.call(document.querySelectorAll(".retseat"), function(x){ x.style.display = isRound ? "" : "none"; });
    [].forEach.call(document.querySelectorAll(".retbag"), function(x){ x.style.display = isRound ? "" : "none"; });
    if(this.value === "round"){
      var rf = document.getElementById("invRetFrom"), rt2 = document.getElementById("invRetTo");
      var f0 = (document.getElementById("invFrom")||{}).value||"", t0 = (document.getElementById("invTo")||{}).value||"";
      if(rf && !rf.value) rf.value = t0;
      if(rt2 && !rt2.value) rt2.value = f0;
    }
    applyInvDocType();
  };
  // Flight block chhupao jab Umrah invoice ban rahi ho
  var docSel = document.getElementById("invDoc");
  if(docSel) docSel.onchange = function(){
    var um = (this.value === "umrah");
    var uw = document.getElementById("invUmrahWrap");
    var fw = document.getElementById("invFlightWrap");
    if(uw) uw.style.display = um ? "block" : "none";
    if(fw) fw.style.display = um ? "none" : "block";
    applyInvDocType();
  };
  var ch = document.getElementById("invChild");
  if(ch) ch.onchange = function(){
    var pr = document.getElementById("invChildPriceRow");
    if(pr) pr.style.display = this.checked ? "block" : "none";
  };
  var paxEl = document.getElementById("invPax");
  if(paxEl) paxEl.oninput = function(){
    // Keep whatever the user already typed when the form re-renders
    var card = this.closest(".card");
    if(card) [].forEach.call(card.querySelectorAll("input, select, textarea"), function(x){
      if(!x.id) return;
      invCache[x.id] = (x.type === "checkbox") ? x.checked : x.value;
    });
    invPaxCount = Math.max(1, Number(this.value) || 1);
    /* 1 passenger ka naam / NIC / seat alag boxes mein hote hain, zyada hon to list
       mein — ginti badle to likha hua saath jaye (warna chhupe box mein reh jata). */
    var c1 = function(k){ return String(invCache[k] == null ? "" : invCache[k]).trim(); };
    [["invClient","invPaxNames"],["invNic1","invNicMulti"],["invSeat1","invSeats"],["invRetSeat1","invRetSeats"]].forEach(function(p){
      if(invPaxCount > 1){ if(!c1(p[1]) && c1(p[0])){ invCache[p[1]] = invCache[p[0]]; invCache[p[0]] = ""; } }
      else if(!c1(p[0]) && c1(p[1])){ invCache[p[0]] = c1(p[1]).split("\n")[0]; }
    });
    render();
    Object.keys(invCache).forEach(function(id){
      var x = document.getElementById(id);
      if(!x) return;
      if(x.type === "checkbox") x.checked = invCache[id];
      else x.value = invCache[id];
    });
    var tr2 = document.getElementById("invTrip");
    if(tr2) tr2.dispatchEvent(new Event("change"));
    var ar2 = document.getElementById("invAir");
    if(ar2) ar2.dispatchEvent(new Event("change"));
    var dc2 = document.getElementById("invDoc");
    if(dc2) dc2.dispatchEvent(new Event("change"));
    var px = document.getElementById("invPax");
    if(px){ try{ px.focus({preventScroll:true}); px.setSelectionRange(px.value.length, px.value.length); }catch(e){ px.focus(); } }
  };
  // Airports — country/city/code se dhoondein (internet se list)
  ["invFrom","invTo","invCxFrom","invRetFrom","invRetTo","invRetCxFrom"].forEach(function(id){ bindAirportField(id); });
  // Connecting flight toggles
  [["out","invCx"],["ret","invRetCx"]].forEach(function(p){
    var k = p[0], pre = p[1];
    var t = document.getElementById(pre + "Toggle");
    if(!t) return;
    t.onclick = function(){
      var w = document.getElementById(pre + "Wrap");
      var open = !(w && w.style.display === "block");
      invCxSet(k, open);
      if(open){
        var cd0 = document.getElementById(pre + "Date"), md0 = document.getElementById(k === "out" ? "invDate" : "invRetDate");
        if(cd0 && !cd0.value && md0 && md0.value){ cd0.value = md0.value; syncDateDisplay(cd0); }
      } else {
        ["From","To","Date","Time","Arr","Arr1"].forEach(function(s){
          var el = document.getElementById(pre + s);
          if(el){ el.value = ""; if(s === "Date"){ el.removeAttribute("data-manual"); syncDateDisplay(el); } }
        });
      }
    };
  });
  invCxAuto();
  // Connection date live-follows departure/return date unless user changed it manually
  var idt = document.getElementById("invDate");
  if(idt) idt.onchange = function(){ invCxSyncDate("out"); };
  var rdt = document.getElementById("invRetDate");
  if(rdt) rdt.onchange = function(){ invCxSyncDate("ret"); };
  [["invTime","invCxArr1","out","invCxTime"],["invRetTime","invRetCxArr1","ret","invRetCxTime"]].forEach(function(p){
    [p[0], p[1], p[3]].forEach(function(id){
      var el = document.getElementById(id);
      if(el) el.onchange = function(){ invCxSyncDate(p[2]); };
    });
  });
  var icd = document.getElementById("invCxDate");
  if(icd) icd.onchange = function(){
    if(this.value === invCxDateFor("out")) this.removeAttribute("data-manual"); else this.setAttribute("data-manual","1");
  };
  var rcd = document.getElementById("invRetCxDate");
  if(rcd) rcd.onchange = function(){
    if(this.value === invCxDateFor("ret")) this.removeAttribute("data-manual"); else this.setAttribute("data-manual","1");
  };
  var ipb = document.getElementById("invPrintBtn");
  if(ipb) ipb.onclick = printInvoice;
  ["wa","email","blip"].forEach(function(t){
    var b = document.getElementById(INV_SHARE_BTN[t]);
    if(b) b.onclick = function(){ shareInvoice(t); };
  });
  var isf = document.getElementById("invShareFile");
  if(isf) isf.onclick = invSaveToFiles;
  var idr = document.getElementById("invDraftReset");
  if(idr) idr.onclick = function(){
    invDraftClear();
    invPaxCount = 1; invLinkId = null; lastInv = null;
    render();
    appToast("🧹 Invoice form khali kar diya.");
  };
  var icb = document.getElementById("invCloseBtn");
  if(icb) icb.onclick = function(){
    var out = document.getElementById("invOut"); if(out) out.innerHTML = "";
    ["invPrintBtn","invShareRow","invCloseBtn","invShareHint"].forEach(function(id){
      var b = document.getElementById(id); if(b) b.style.display = "none";
    });
    var ss2 = document.getElementById("invShareStatus"); if(ss2) ss2.textContent = "";
    lastInv = null;
    invDraftClear();
  };
  app.querySelectorAll(".inv-share").forEach(function(b){
    b.onclick = function(){
      shareSavedInvoice(b.getAttribute("data-id"), b);
    };
  });
  app.querySelectorAll(".inv-open").forEach(function(b){
    b.onclick = function(){
      var id = b.getAttribute("data-id");
      var rec = (S.invoices||[]).filter(function(x){ return x.id === id; })[0];
      if(!rec) return;
      invLinkId = null;
      invPaxCount = Math.max(1, Number(rec.d && rec.d.pax) || 1);
      invPrefill = invToCache(rec.d || {});
      invAutoGen = true;
      showTab("invoice");
    };
  });
  app.querySelectorAll(".inv-del").forEach(function(b){
    b.onclick = function(){
      var id = b.getAttribute("data-id");
      var rec = (S.invoices||[]).filter(function(x){ return x.id === id; })[0];
      if(!rec) return;
      var dd = rec.d || {};
      if(!confirm("Delete this saved invoice?\n\n" + (dd.name || "") + (dd.pnr ? " — " + dd.pnr : ""))) return;
      if(!takeAutoBackup("1 saved invoice deleted", true)){ alert("Backup nahi ban saka — delete rok diya gaya."); return; }
      S.invoices = (S.invoices||[]).filter(function(x){ return x.id !== id; });
      save(); render();
    };
  });
  // Invoice ko sale ke sath link karein
  var ls = document.getElementById("invLinkSale");
  if(ls) ls.onchange = function(){
    invLinkId = this.value || null;
    var stt = document.getElementById("invLinkStatus");
    if(invLinkId){
      var tk = (S.tickets||[]).filter(function(x){ return x.id === invLinkId; })[0];
      if(stt) stt.textContent = tk ? ("This invoice will be saved with the sale of "+(tk.client||"")+" ("+dmy(tk.date)+").") : "Sale not found.";
      if(tk){
        var cn = document.getElementById("invClient");
        if(cn && !cn.value) cn.value = tk.client || "";
        /* Sale ki tareekh sirf tab jab flight date abhi chheri na gayi ho (aaj / khali) —
           warna likhi hui flight date chup-chaap booking date ban jati thi. */
        var dtx = document.getElementById("invDate");
        if(dtx && tk.date && (!dtx.value || dtx.value === today())){
          dtx.value = tk.date; syncDateDisplay(dtx); invCxSyncDate("out");
        }
      }
    } else if(stt) stt.textContent = "Not every client needs an invoice — leave this empty if not needed.";
  };
  // Invoice settings save
  var an = document.getElementById("ayatNext");
  if(an) an.onclick = function(){
    var cur = Number(S.settings.ayatIdx);
    if(!(cur >= 0 && cur < AYAT.length)) cur = Math.floor(Date.now()/86400000) % AYAT.length;
    S.settings.ayatIdx = (cur + 1) % AYAT.length;
    save(); render();
  };
  var anr = document.getElementById("ayatReset");
  if(anr) anr.onclick = function(){
    S.settings.ayatIdx = -1;
    save(); render();
  };
  // Appearance — light / dark
  var thl = document.getElementById("thLight");
  if(thl) thl.onclick = function(){ themeSet("light"); };
  var thd = document.getElementById("thDark");
  if(thd) thd.onclick = function(){ themeSet("dark"); };
  var tho = document.getElementById("thOled");
  if(tho) tho.onclick = function(){ themeSet("oled"); };
  var pinS = document.getElementById("pinSet");
  if(pinS) pinS.onclick = function(){
    if(totalsPinOk()){ alert("✓ Passcode set ho gaya."); render(); }
  };
  var pinC = document.getElementById("pinChange");
  if(pinC) pinC.onclick = function(){
    var old = String(S.settings.totalsPin || "");
    var cur = prompt("Purana passcode likhein:");
    if(cur == null) return;
    if(String(cur).trim() !== old){ alert("Ghalat passcode."); return; }
    var p1 = prompt("Naya passcode (kam az kam 4 characters):");
    if(p1 == null) return;
    p1 = String(p1).trim();
    if(p1.length < 4){ alert("Kam az kam 4 characters."); return; }
    S.settings.totalsPin = p1; save(); render(); alert("✓ Passcode badal gaya.");
  };
  var pinR = document.getElementById("pinRemove");
  if(pinR) pinR.onclick = function(){
    if(!confirm("Passcode hata dein? Phir totals bina passcode khulengay.")) return;
    S.settings.totalsPin = ""; save(); render();
  };
  var bsSl = document.getElementById("btnStyleSleek");
  if(bsSl) bsSl.onclick = function(){ S.settings.btnStyle = "sleek"; save(); render(); };
  var bsCl = document.getElementById("btnStyleClassic");
  if(bsCl) bsCl.onclick = function(){ S.settings.btnStyle = "classic"; save(); render(); };
  var sis = document.getElementById("saveInvSet");
  if(sis) sis.onclick = function(){
    S.settings.invCompany = ((document.getElementById("setInvCompany")||{}).value||"").trim() || "AB Travels";
    S.settings.invPhone1 = ((document.getElementById("setInvPhone1")||{}).value||"").trim() || "0310-3311199";
    S.settings.invPhone2 = ((document.getElementById("setInvPhone2")||{}).value||"").trim() || "0314-3178560";
    S.settings.invNR = !!((document.getElementById("setInvNR")||{}).checked);
    S.settings.invBW = !!((document.getElementById("setInvBW")||{}).checked);
    save(); render();
    alert("Invoice settings saved.");
  };
  // Day-to-day expenses tab
  var exs = document.getElementById("expTabSel");
  if(exs) exs.onchange = function(){ selectedMonth = exs.value; render(); setCardOpen("explist", true); };
  var exa = document.getElementById("expTabAdd");
  if(exa) exa.onclick = function(){
    var desc = (document.getElementById("expTabDesc")||{}).value||"";
    var amt = Number((document.getElementById("expTabAmt")||{}).value)||0;
    if(!desc.trim() || !(amt>0)){ alert("Description aur amount dono likhein."); return; }
    var dd = readDate("expTabDate", true); if(!dd) return;
    var mid = String(dd).slice(0,7);
    if(!S.months[mid]) S.months[mid] = { incomes:[], expenses:[], applied:false };
    selectedMonth = mid;
    S.months[mid].expenses.push({ id:uid(), desc:desc.trim(), amount:amt, added:dd });
    save(); render();
    try{ tgSend("Naya kharcha", expenseNotifyText(desc, amt, dd)); }catch(e){}
    if(reapplyIfApplied(mid)) render();
    var st = document.getElementById("expTabStatus");
    if(st) st.textContent = "✓ "+desc.trim()+" ("+money(amt)+") add ho gaya";
    if(!window.__saveWarned) appToast("✓ Expense saved");
    setCardOpen("explist", true);
  };
  app.querySelectorAll(".del[data-type='ticket']").forEach(function(b){
    b.onclick = async function(){
      var id = b.getAttribute("data-id");
      var tk = (S.tickets||[]).filter(function(x){ return x.id === id; })[0];
      if(!tk) return;
      /* Koi change sale isi ticket se juri ho to us ka link toot jayega —
         user ko pehle bata dein. */
      var linked = (S.tickets||[]).filter(function(x){ return x.prevId === id; });
      var extra = linked.length
        ? "\n\n\u26a0 " + linked.length + " change sale is ticket se juri hui he/gain: "
          + linked.map(function(x){ return (x.client||"") + " " + dmy(x.date||""); }).join(", ")
          + ".\nLink hat jayega, adj aur amounts jaisay he rehenge."
        : "";
      if(!(await appConfirm("Delete this ticket?\n\n" + (tk.client||"") + " — " + dmy(tk.date||"") + " — " + money(tk.sale||0) + extra + "\n\nAuto-backup ban jayega — ↩ Undo se wapas aa sakta hai.",
        "Delete this ticket?", { okText:"Haan, delete karo", cancelText:"Nahi", type:"warning" }))) return;
      if(!takeAutoBackup("1 ticket deleted", true)){ alert("Backup nahi ban saka — delete rok diya gaya."); return; }
      S.tickets = S.tickets.filter(function(t){ return t.id !== id; });
      /* Orphan prevId na chhodein — warna hint mein hamesha "sale not found" aata rehta he */
      linked.forEach(function(x){ delete x.prevId; });
      var delMid = String(tk.date||"").slice(0,7);
      save();
      if(delMid) reapplyIfApplied(delMid);
      render();
    };
  });
  app.querySelectorAll(".tk-datedit").forEach(function(b){
    b.onclick = async function(){
      var id = b.getAttribute("data-id");
      var tk = (S.tickets||[]).filter(function(x){ return x.id === id; })[0];
      if(!tk) return;
      var ans = await appPrompt("Client: "+(tk.client||"")+"\nCurrent date: "+dmy(tk.date||""),
        { title:"Fix the ticket date", label:"Date (dd/mm/yy, e.g. " + dmy(today()) + ")", value:dmy(tk.date||"") || dmy(today()) });
      if(ans == null) return;
      var nd = sheetDate(ans, "");
      if(!/^\d{4}-\d{2}-\d{2}$/.test(nd)){ alert("Could not understand the date. Example: " + dmy(today())); return; }
      var oldTkMid = String(tk.date||"").slice(0,7), newTkMid = nd.slice(0,7);
      if(!takeAutoBackup("Sale date", true)) return;
      tk.date = nd; tk.__edited = Date.now();
      ticketFilter = newTkMid;
      save();
      if(oldTkMid && oldTkMid !== newTkMid) reapplyIfApplied(oldTkMid);
      reapplyIfApplied(newTkMid);
      render();
    };
  });
  /* Booking expiries card ab Price Tracker tab mein he (v3.23) */
  // Invoice for a sale (🧾) — invoice form kholo, sale ke sath link
  app.querySelectorAll(".tk-inv").forEach(function(b){
    b.onclick = function(){ openInvoiceForSale(b.getAttribute("data-id")); };
  });
  // Airline IDs (password protected)
  var apsv = document.getElementById("airPwSave");
  if(apsv) apsv.onclick = function(){
    var p1 = (document.getElementById("airPw1")||{}).value||"";
    var p2 = (document.getElementById("airPw2")||{}).value||"";
    if(p1.length < 4){ alert("Password must be at least 4 characters."); return; }
    if(p1 !== p2){ alert("The two passwords do not match."); return; }
    S.settings.airPw = airHash(p1); airUnlocked = true; save(); render();
  };
  var apgo = document.getElementById("airPwGo");
  if(apgo) apgo.onclick = function(){
    var p = (document.getElementById("airPwIn")||{}).value||"";
    if(airHash(p) === S.settings.airPw){ airUnlocked = true; render(); }
    else { var m = document.getElementById("airPwMsg"); if(m) m.textContent = "Wrong password — try again."; }
  };
  var apin = document.getElementById("airPwIn");
  if(apin) apin.onkeydown = function(e){ if(e.key === "Enter"){ e.preventDefault(); var g = document.getElementById("airPwGo"); if(g) g.click(); } };
  var apfo = document.getElementById("airPwForgot");
  if(apfo) apfo.onclick = function(){
    if(!confirm("Forgot password reset will clear the saved airline IDs. Continue?")) return;
    if(!confirm("Are you sure? The saved IDs and passwords will be deleted.")) return;
    S.airlineIds = []; delete S.settings.airPw; airUnlocked = false; save(); render();
  };
  var aadd = document.getElementById("airAdd");
  if(aadd) aadd.onclick = function(){
    var nm = (document.getElementById("airName")||{}).value||"";
    var lg = (document.getElementById("airLogin")||{}).value||"";
    var ps = (document.getElementById("airPass")||{}).value||"";
    var nt = (document.getElementById("airNote")||{}).value||"";
    var lk = (document.getElementById("airLink")||{}).value||"";
    if(!nm.trim() || !lg.trim()){ alert("Airline name and login/ID are required."); return; }
    S.airlineIds.push({ id:uid(), name:nm.trim(), login:lg.trim(), pass:ps, note:nt.trim(), link:airLinkFix(lk) });
    save(); render();
  };
  app.querySelectorAll(".air-open").forEach(function(b){
    b.onclick = function(){
      var a = (S.airlineIds||[]).filter(function(x){ return x.id === b.getAttribute("data-id"); })[0];
      if(a && a.link) window.open(a.link, "_blank", "noopener");
    };
  });
  app.querySelectorAll(".air-show").forEach(function(b){
    b.onclick = function(){ var id = b.getAttribute("data-id"); airShow[id] = !airShow[id]; render(); };
  });
  app.querySelectorAll(".air-copy").forEach(function(b){
    b.onclick = function(){
      var id = b.getAttribute("data-id"), f = b.getAttribute("data-f");
      var a = (S.airlineIds||[]).filter(function(x){ return x.id === id; })[0]; if(!a) return;
      var v = f === "pass" ? a.pass : a.login;
      if(navigator.clipboard) navigator.clipboard.writeText(v).catch(function(){});
      b.textContent = "✓";
      setTimeout(function(){ b.textContent = "⧉"; }, 1200);
    };
  });
  app.querySelectorAll(".air-del").forEach(function(b){
    b.onclick = function(){
      if(!confirm("Delete this airline ID?")) return;
      var id = b.getAttribute("data-id");
      S.airlineIds = (S.airlineIds||[]).filter(function(x){ return x.id !== id; });
      delete airShow[id]; save(); render();
    };
  });
  app.querySelectorAll(".air-edit").forEach(function(b){
    b.onclick = function(){
      var id = b.getAttribute("data-id");
      var a = (S.airlineIds||[]).filter(function(x){ return x.id === id; })[0]; if(!a) return;
      var nm = prompt("Airline name:", a.name); if(nm === null) return;
      var lg = prompt("Login / ID:", a.login); if(lg === null) return;
      var ps = prompt("Password:", a.pass); if(ps === null) return;
      var lk = prompt("Login page link (optional):", a.link||""); if(lk === null) return;
      var nt = prompt("Note (optional):", a.note||""); if(nt === null) return;
      a.name = nm.trim() || a.name; a.login = lg.trim(); a.pass = ps; a.note = nt.trim(); a.link = airLinkFix(lk);
      save(); render();
    };
  });
  var apc = document.getElementById("airPwChange");
  if(apc) apc.onclick = function(){
    var p1 = prompt("New password (at least 4 characters):"); if(p1 === null) return;
    if(String(p1).length < 4){ alert("Password must be at least 4 characters."); return; }
    var p2 = prompt("Confirm new password:"); if(p2 === null) return;
    if(p1 !== p2){ alert("The two passwords do not match."); return; }
    S.settings.airPw = airHash(p1); save(); alert("Password changed.");
  };
  // Sale edit (✏) — cost / sale / client, khali = purana rahega
  app.querySelectorAll(".tk-edit").forEach(function(b){
    b.onclick = function(){
      var id = b.getAttribute("data-id");
      var t = (S.tickets||[]).filter(function(x){ return x.id === id; })[0];
      if(!t) return;
      var c = prompt("Cost price (Rs) — khali chhod dein to purani raqam rahegi:", t.cost > 0 ? t.cost : "");
      if(c === null) return;
      var s = prompt("Sale price (Rs) — khali chhod dein to purani raqam rahegi:", t.sale > 0 ? t.sale : "");
      if(s === null) return;
      var adjIn = null, prevIn = null;
      if((t.kind || "") === "Change"){
        adjIn = prompt("Previous Ticket Adj (Rs) — khali chhod dein to purana rahega:", ticketAdj(t) || "");
        if(adjIn === null) return;
        prevIn = prompt("Purani ticket ka PNR / reference — khali chhod dein to purana rahega:", t.prevRef || "");
        if(prevIn === null) return;
      }
      var cn = prompt("Client name — khali chhod dein to purana rahega:", t.client || "");
      if(cn === null) return;
      var pn = prompt("Number of persons — khali chhod dein to purana rahega:", Math.max(1, Number(t.persons) || 1));
      if(pn === null) return;
      var ph = prompt("Contact number — khali chhod dein to purana rahega:", t.phone || clientPhoneFor(t.client, ""));
      if(ph === null) return;
      var nCost = numFromText(c), nSale = numFromText(s), nAdj = numFromText(adjIn);
      /* Comma / Rs / space wali raqam bhi samjhein — pehle Number("150,000") NaN tha
         aur purani raqam (151,000) hi reh jati thi. */
      var bad = [];
      if(c !== "" && !isFinite(nCost)) bad.push("cost");
      if(s !== "" && !isFinite(nSale)) bad.push("sale");
      if(adjIn !== null && adjIn !== "" && !isFinite(nAdj)) bad.push("adj");
      if(bad.length){
        appToast("Raqam samajh nahi aayi (" + bad.join(", ") + ") — sirf digits likhein, misal 150000. Purani raqam waisi hi he.", true);
        return;
      }
      if(!takeAutoBackup("Sale edit", true)) return;
      if(isFinite(nCost) && nCost >= 0) t.cost = nCost;
      if(isFinite(nSale) && nSale >= 0) t.sale = nSale;
      if((t.kind || "") === "Change"){
        if(isFinite(nAdj) && nAdj >= 0) t.adj = nAdj;
        t.adj = Math.min(Number(t.sale) || 0, Math.max(0, Number(t.adj) || 0));
        if(prevIn !== null && prevIn.trim()) t.prevRef = prevIn.trim();
      }
      if(cn.trim()) t.client = cn.trim();
      if(pn !== "" && !isNaN(Number(pn)) && Number(pn) >= 1) t.persons = Math.min(99, Math.floor(Number(pn)));
      if(ph.trim()){ t.phone = ph.trim(); ensureClientRecord(t.client, "", t.phone); }
      /* Edit foran GitHub par bhejen (debounce nahi) — warna pull purani raqam wapas la deta tha. */
      var tkEditMid = String(t.date||"").slice(0,7);
      t.__edited = Date.now();
      saveNow(function(){});
      if(tkEditMid) reapplyIfApplied(tkEditMid);
      render();
      appToast("✓ Sale update: cost " + money(t.cost) + " · sale " + money(t.sale)
        + (ticketAdj(t) ? " · adj " + money(ticketAdj(t)) : "") + ".");
    };
  });
  var tkShift = document.getElementById("tkShift");
  if(tkShift) tkShift.onclick = function(){
    var from = (document.getElementById("tkFrom")||{}).value;
    var to = (document.getElementById("tkTo")||{}).value;
    if(!from || !to) return;
    if(from === to){ alert("Choose different months."); return; }
    var mv = (S.tickets||[]).filter(function(t){ return String(t.date||"").slice(0,7) === from; });
    if(!mv.length){ alert("No tickets in "+monthLabel(from)+"."); return; }
    if(!confirm("Move "+mv.length+" tickets from "+monthLabel(from)+" to "+monthLabel(to)+"?\n\n(The day stays the same: e.g. 05 Jan → 05 Feb)")) return;
    var maxD = new Date(Number(to.slice(0,4)), Number(to.slice(5,7)), 0).getDate();
    mv.forEach(function(t){
      var day = Number(String(t.date||"").slice(8,10)) || 1;
      if(day > maxD) day = maxD;
      t.date = to + "-" + String(day).padStart(2,"0");
    });
    ticketFilter = to;
    save();
    reapplyIfApplied(from);
    reapplyIfApplied(to);
    render();
  };
  var ddT = document.getElementById("dedupeTickets");
  if(ddT) ddT.onclick = function(){
    var seen = {}, rm = [];
    (S.tickets||[]).slice().sort(function(a,b){ return String(a.date||"").localeCompare(String(b.date||"")); }).forEach(function(t){
      var k = String(t.client||"").trim().toLowerCase()+"|"+Number(t.cost)+"|"+Number(t.sale)+"|"+ticketAdj(t);
      if(seen[k]) rm.push(t.id); else seen[k] = 1;
    });
    if(!rm.length){ alert("No duplicate tickets found."); return; }
    if(!confirm(rm.length+" duplicate tickets found (same client + same cost/sale).\n\nThe one with the oldest date is kept and the rest are removed. Remove them?\n\nPehle automatic backup liya jayega.")) return;
    if(!takeAutoBackup(rm.length + " duplicate tickets removed")){ alert("Backup nahi ban saka — delete rok diya gaya."); return; }
    var ddMids = {};
    S.tickets.forEach(function(t){ if(rm.indexOf(t.id) >= 0){ var m = String(t.date||"").slice(0,7); if(m) ddMids[m] = 1; } });
    S.tickets = S.tickets.filter(function(t){ return rm.indexOf(t.id) === -1; });
    /* Hatayi gayi ticket se koi change sale juri thi to link saaf kar dein */
    S.tickets.forEach(function(t){ if(t.prevId && rm.indexOf(t.prevId) >= 0) delete t.prevId; });
    save();
    Object.keys(ddMids).forEach(function(m){ reapplyIfApplied(m); });
    render();
  };
  var ctk = document.getElementById("clearTickets");
  if(ctk) ctk.onclick = function(){
    if(!S.tickets.length){ alert("There are no tickets."); return; }
    var n = S.tickets.length;
    if(!confirm("Delete all "+n+" tickets (including manual ones)?\n\nPehle automatic backup liya jayega — file download + in-app Undo.")) return;
    if(!takeAutoBackup(n + " tickets deleted")){ alert("Backup nahi ban saka — delete rok diya gaya."); return; }
    var ctMids = {};
    S.tickets.forEach(function(t){ var m = String(t.date||"").slice(0,7); if(m) ctMids[m] = 1; });
    S.tickets = [];
    save();
    Object.keys(ctMids).forEach(function(m){ reapplyIfApplied(m); });
    render();
    alert("✓ "+n+" tickets delete ho gaye.\n\n" + ((undoInfo && undoInfo.canUndo) ? "Backup save ho gaya — ↩ Undo dabayen (ya backup file se restore karein)." : "Backup file download ho gayi — us file se restore karein."));
  };
  var ulb = document.getElementById("undoLast");
  if(ulb) ulb.onclick = restoreLastSnapshot;

  /* Fixed expenses ke fields — change hote hi save (Save button dhoondna na pade). */
  function readFixesFromSettings(){
    var changed = false;
    app.querySelectorAll("[data-f-id]").forEach(function(el){
      var id = el.getAttribute("data-f-id");
      var f = (S.settings.fixes||[]).filter(function(x){ return x.id === id; })[0];
      if(!f) return;
      if(el.classList.contains("f-label")){
        var lbl = el.value.trim() || f.label;
        if(lbl !== f.label){ f.label = lbl; changed = true; }
      } else if(el.classList.contains("f-amt")){
        var amt = Number(el.value) || 0;
        if(amt !== Number(f.amount)){ f.amount = amt; changed = true; }
      } else if(el.type === "checkbox"){
        if(!!el.checked !== !!f.on){ f.on = !!el.checked; changed = true; }
      }
    });
    return changed;
  }
  app.querySelectorAll(".f-label, .f-amt, .f-on").forEach(function(el){
    el.addEventListener("change", function(){
      if(readFixesFromSettings()){
        save();
        var fs = document.getElementById("fixStatus");
        if(fs) fs.textContent = "✓ Fixed expenses saved. Existing month update karne ke liye Monthly Accounts mein 'Add / fix fixed monthly expenses' dabayen.";
      }
    });
  });
  var sf = document.getElementById("saveFixes");
  if(sf) sf.onclick = function(){
    readFixesFromSettings();
    save();
    var fs = document.getElementById("fixStatus");
    if(fs) fs.textContent = "✓ Fixed expenses saved. Existing month update karne ke liye Monthly Accounts mein 'Add / fix fixed monthly expenses' dabayen.";
    appToast("✓ Fixed expenses saved.");
  };

  var ss = document.getElementById("saveSettings");
  if(ss) ss.onclick = function(){
    S.settings.partnerA = document.getElementById("setA").value.trim() || "Partner 1";
    S.settings.partnerB = document.getElementById("setB").value.trim() || "Partner 2";
    S.settings.charityRate = Number(document.getElementById("setCharity").value) || 0;
    S.settings.loanRate = Number(document.getElementById("setLoan").value);
    if(isNaN(S.settings.loanRate) || S.settings.loanRate < 0) S.settings.loanRate = 40;
    S.settings.loanBalance = Number(document.getElementById("setLoanBal").value) || 0;
    readFixesFromSettings();
    S.settings.syncUrl = document.getElementById("setSyncUrl").value.trim();
    S.settings.importId = document.getElementById("setImportId").value.trim();
    var okEl = document.getElementById("setOcrKey");
    if(okEl) S.settings.ocrApiKey = okEl.value.trim();
    save(); render();
    // Google link update ke baad GAS se GitHub bootstrap bhi try karein (trusted link par token auto-setup ho jayega)
    ghAutoFromSyncUrl().then(function(ok){ if(ok) syncPull(function(){ render(); autoDistribute(); }); });
    alert("Settings saved.\n\nMain app data continues syncing to GitHub.\nGoogle File ID is only used for monthly Google Sheet imports.\n\nFixed expense amount change ko kisi mojooda month par lagane ke liye Monthly Accounts → 'Add / fix fixed monthly expenses' dabayen.");
  };

  var fx = document.getElementById("fixBtn");
  if(fx) fx.onclick = function(){
    if(confirm("The fixed monthly expenses (rent, tanker, etc.) for this month will be re-added according to Settings. OK?")){
      var fixRes = refreshFixes(selectedMonth);
      if(!fixRes.count){
        appToast("Koi fixed expense add nahi hua — Settings mein amount 0 se zyada karein aur 'Add' tick rakhein.", true);
      } else if(fixRes.wasApplied && !fixRes.reapplied){
        appToast("✓ " + fixRes.count + " fixed expense add ho gaye (total " + money(fixRes.total) + "), lekin is mahine ka profit 0/loss he — split hata diya gaya.", true);
      } else {
        appToast("✓ " + fixRes.count + " fixed expense add/update ho gaye — total " + money(fixRes.total) + (fixRes.reapplied ? " · charity aur partners ka split bhi recalculate ho gaya." : "."));
      }
    }
  };
  app.querySelectorAll(".bill-paid").forEach(function(b){
    b.onclick = function(){
      var x = (S.bills||[]).filter(function(y){ return y.id === b.getAttribute("data-id"); })[0];
      if(!x) return;
      if(!takeAutoBackup("Bill paid",true)) return;
      x.paid = true;
      save(); render();
    };
  });
  app.querySelectorAll(".bill-del").forEach(function(b){
    b.onclick = function(){
      if(!takeAutoBackup("Bill deleted",true)) return;
      S.bills = (S.bills||[]).filter(function(y){ return y.id !== b.getAttribute("data-id"); });
      save(); render();
    };
  });
  var afx = document.getElementById("addFix");
  if(afx) afx.onclick = function(){
    var lbl = prompt("Name of the fixed expense? (e.g. Generator fuel)");
    if(!lbl) return;
    var amt = prompt("Monthly amount (Rs)?", "0");
    var amtN = numFromText(amt);
    if(amt !== null && !isFinite(amtN)){ appToast("Raqam samajh nahi aayi — sirf digits likhein, misal 70000. Kuch add nahi hua.", true); return; }
    S.settings.fixes.push({ id:uid(), label:lbl.trim(), amount:isFinite(amtN) ? Math.max(0, amtN) : 0, on:true });
    save(); render();
  };
  app.querySelectorAll(".tk-toggle").forEach(function(b){
    b.onclick = function(){
      var t = S.tickets.filter(function(x){ return x.id === b.getAttribute("data-id"); })[0];
      if(!t) return;
      if(!takeAutoBackup("Sale paid",true)) return;
      t.paid = true;
      save(); render();
      appToast("✔ Paid mark ho gaya — ghalti ho to ⋯ menu → ↩ Unpaid.");
    };
  });
  /* 💵 Payment — partial payment darj karein (register row sheet + Pending tab) */
  app.querySelectorAll(".tk-pay").forEach(function(b){
    b.onclick = function(){
      var t = (S.tickets||[]).filter(function(x){ return x.id === b.getAttribute("data-id"); })[0];
      if(t) receiveTicketPayment(t);
    };
  });
  // WhatsApp par payment reminder bheje
  app.querySelectorAll(".pv-wa").forEach(function(b){
    b.onclick = function(){
      var phone = String(b.getAttribute("data-phone")||"");
      var digits = fileWaDigits(phone);
      if(!digits){ appToast("Is client ka number save nahi hai.", true); return; }
      var client = String(b.getAttribute("data-client")||"");
      var amt = Number(b.getAttribute("data-amt")||0);
      var dt = String(b.getAttribute("data-date")||"");
      try{
        window.open("https://wa.me/"+digits+"?text="+encodeURIComponent(pendingReminderText(client, amt, dmy(dt))), "_blank", "noopener");
      }catch(e){}
    };
  });
  // Team ko Telegram par yaad dila dein
  app.querySelectorAll(".pv-remind").forEach(function(b){
    b.onclick = function(){
      var client = String(b.getAttribute("data-client")||"");
      var amt = Number(b.getAttribute("data-amt")||0);
      var phone = String(b.getAttribute("data-phone")||"").trim();
      tgSend("Payment reminder needed",
        [client, money(amt), phone || ""].filter(Boolean).join(" · "), { force:true }).then(function(ok){
          appToast(ok ? "✓ Team ko reminder bhej diya." : "Reminder nahi gaya - Settings mein Telegram check karein.", !ok);
        });
    };
  });
  var rpa = document.getElementById("remindAllPending");
  if(rpa) rpa.onclick = function(){
    var lines = [];
    (S.tickets||[]).forEach(function(t){
      if(t.paid !== false) return;
      var rem = ticketRemaining(t);
      if(rem <= 0) return;
      var ph = clientPhoneFor(t.client, t.phone);
      lines.push("• " + (t.client||"") + " - " + money(rem) + (ph ? " (" + ph + ")" : ""));
    });
    (S.receivables||[]).forEach(function(r){
      var p = 0; (r.payments||[]).forEach(function(x){ p += Number(x.amount)||0; });
      var rem = (Number(r.total)||0) - p;
      if(rem <= 0) return;
      var ph = clientPhoneFor(r.client, r.phone);
      lines.push("• " + (r.client||"") + " - " + money(rem) + (ph ? " (" + ph + ")" : ""));
    });
    if(!lines.length){ appToast("Koi pending payment nahi hai.", true); return; }
    tgSend("Pending payments reminder ("+lines.length+")", lines.join("\n"), { force:true }).then(function(ok){
      appToast(ok ? "✓ Pending list team ko bhej di." : "Reminder nahi gaya - Telegram check karein.", !ok);
    });
  };

  var aw = document.getElementById("addWs");
  if(aw) aw.onclick = function(){
    var amt = Number(document.getElementById("wsAmt").value);
    if(!(amt>0)) return;
    var dd = readDate("wsDate", true); if(!dd) return;
    S.waseem.push({ id:uid(), date:dd,
                    kind:document.getElementById("wsKind").value,
                    note:document.getElementById("wsNote").value.trim(), amount:amt });
    monthFilter.WS = String(dd).slice(0,7);
    save(); render();
  };
  app.querySelectorAll(".del[data-type='waseem']").forEach(function(b){
    b.onclick = function(){
      var id = b.getAttribute("data-id");
      var w = (S.waseem||[]).filter(function(x){ return x.id === id; })[0];
      if(w && !confirm("Delete this entry?\n\n" + (w.note||w.kind||"") + " — " + money(w.amount||0))) return;
      if(!takeAutoBackup("1 Waseem entry deleted", true)){ alert("Backup nahi ban saka — delete rok diya gaya."); return; }
      S.waseem = S.waseem.filter(function(x){ return x.id !== id; });
      save(); render();
    };
  });
  var ach = document.getElementById("addCh");
  if(ach) ach.onclick = function(){
    var amt = Number(document.getElementById("chAmt").value);
    if(!(amt>0)) return;
    var dd = readDate("chDate", true); if(!dd) return;
    S.charityPaid.push({ id:uid(), date:dd, amount:amt, note:document.getElementById("chNote").value.trim() });
    save(); render();
  };
  app.querySelectorAll(".del[data-type='charity']").forEach(function(b){
    b.onclick = function(){
      var id = b.getAttribute("data-id");
      var c = (S.charityPaid||[]).filter(function(y){ return y.id === id; })[0];
      if(c && !confirm("Delete this charity payment?\n\n" + money(c.amount||0) + " — " + dmy(c.date||""))) return;
      if(!takeAutoBackup("1 charity payment deleted", true)){ alert("Backup nahi ban saka — delete rok diya gaya."); return; }
      S.charityPaid = S.charityPaid.filter(function(y){ return y.id !== id; });
      save(); render();
    };
  });
  var aq = document.getElementById("addQz");
  if(aq) aq.onclick = function(){
    var amt = Number(document.getElementById("qzAmt").value);
    if(!(amt>0)) return;
    var dd = readDate("qzDate", true); if(!dd) return;
    S.qarzaPaid.push({ id:uid(), date:dd, amount:amt, note:document.getElementById("qzNote").value.trim() });
    S.settings.loanBalance = Math.max(0, (Number(S.settings.loanBalance)||0) - amt);
    save(); render();
  };
  app.querySelectorAll(".del[data-type='qz']").forEach(function(b){
    b.onclick = function(){
      var x = (S.qarzaPaid||[]).filter(function(y){ return y.id === b.getAttribute("data-id"); })[0];
      if(!x) return;
      if(x.auto){ alert("Yeh automatic entry hai (mahine ki taqseem se bani hai).\n\nIse hatane ke liye Monthly Accounts → Re-apply split karein, ya us mahine ko delete karein."); return; }
      if(confirm("Remove this payment record? (The loan balance will increase again)")){
        if(!takeAutoBackup("1 qarza payment deleted", true)){ alert("Backup nahi ban saka — delete rok diya gaya."); return; }
        S.settings.loanBalance = (Number(S.settings.loanBalance)||0) + (Number(x.amount)||0);
        S.qarzaPaid = S.qarzaPaid.filter(function(y){ return y.id !== x.id; });
        save(); render();
      }
    };
  });

  var ex = document.getElementById("exportData");
  if(ex) ex.onclick = function(){
    downloadBackup();
    alert("Backup downloaded — keep this file safe (Google Drive or USB).");
  };
  var bn = document.getElementById("backupNow");
  if(bn) bn.onclick = function(){
    downloadBackup();
    alert("Backup downloaded — keep it safe.");
  };
  var rb = document.getElementById("repBtn");
  if(rb) rb.onclick = function(){
    var sel = document.getElementById("repMonth");
    downloadReport(sel ? sel.value : "all");
  };
  var rbAll = document.getElementById("repAllBtn");
  if(rbAll) rbAll.onclick = downloadReportEach;
  var tst = document.getElementById("testSync");
  if(tst) tst.onclick = testSync;
  // AI OCR key — dedicated Save button + key change par khud save
  var sok = document.getElementById("saveOcrKey");
  var showKeyStatus = function(){
    var s = document.getElementById("ocrKeyStatus");
    if(s) s.textContent = String(S.settings.ocrApiKey||"").trim()
      ? "✓ Key save ho gayi — ab NIC/passport scan aur scanned PDF AI se parhega."
      : "Key khaali he — offline Tesseract chalega.";
  };
  if(sok) sok.onclick = function(){
    var k = document.getElementById("setOcrKey");
    if(k) S.settings.ocrApiKey = k.value.trim();
    saveLocal();
    showKeyStatus();
  };
  var keyIn = document.getElementById("setOcrKey");
  if(keyIn) keyIn.onchange = function(){
    S.settings.ocrApiKey = this.value.trim();
    saveLocal();
    showKeyStatus();
  };
  showKeyStatus();
  // ===== Staff portal link =====
  var staffUrlInput = document.getElementById("setStaffUrl");
  var normalizeStaffUrl = function(v){
    var u = String(v||"").trim();
    if(!u) return "";
    if(!/^https?:\/\//i.test(u)) u = "https://" + u.replace(/^\/\//,"");
    return u;
  };
  var staffUrlResolved = function(){
    var u = staffUrlInput ? String(staffUrlInput.value||"").trim() : "";
    if(!u) u = String(S.settings.staffPortalUrl||"").trim();
    return normalizeStaffUrl(u);
  };
  var staffUrlSavedMsg = function(sEl){
    if(sEl) sEl.textContent = String(S.settings.staffPortalUrl||"").trim()
      ? "✓ Link save ho gaya — Copy link se WhatsApp par bhej dein."
      : "Link khaali he — pehle staff-worker deploy karein (neeche wale steps).";
  };
  var saveStaffBtn = document.getElementById("saveStaffUrl");
  if(saveStaffBtn) saveStaffBtn.onclick = function(){
    var u = normalizeStaffUrl(staffUrlInput ? staffUrlInput.value : "");
    S.settings.staffPortalUrl = u;
    if(staffUrlInput) staffUrlInput.value = u;
    save();
    staffUrlSavedMsg(document.getElementById("staffUrlStatus"));
  };
  if(staffUrlInput) staffUrlInput.onchange = function(){
    var u = normalizeStaffUrl(this.value);
    this.value = u;
    S.settings.staffPortalUrl = u;
    save();
    staffUrlSavedMsg(document.getElementById("staffUrlStatus"));
  };
  var openStaffBtn = document.getElementById("openStaffPortal");
  if(openStaffBtn) openStaffBtn.onclick = function(){
    var u = staffUrlResolved();
    if(!u){ alert("Pehle staff portal ka link dalein aur Save link dabayein."); return; }
    window.open(u, "_blank");
  };
  var copyStaffBtn = document.getElementById("copyStaffUrl");
  if(copyStaffBtn) copyStaffBtn.onclick = function(){
    var u = staffUrlResolved();
    if(!u){ alert("Pehle staff portal ka link dalein aur Save link dabayein."); return; }
    var done = function(){
      var s = document.getElementById("staffUrlStatus");
      if(s) s.textContent = "✓ Link copy ho gaya — WhatsApp par bhej dein. Password alag rakhein (call/SMS).";
    };
    var fb = function(){
      var ta = document.createElement("textarea");
      ta.value = u; document.body.appendChild(ta);
      ta.select(); try{ document.execCommand("copy"); done(); }catch(e){ alert("Copy nahi hua."); }
      document.body.removeChild(ta);
    };
    if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(done, fb);
    else fb();
  };
  // ===== Team notifications (Telegram) =====
  var tgTokenInput = document.getElementById("setTgToken");
  var tgChatsInput = document.getElementById("setTgChats");
  var tgDiscordInput = document.getElementById("setTgDiscord");
  var tgRelayInput = document.getElementById("setTgRelay");
  var tgStatus = function(msg, bad){
    var s = document.getElementById("tgStatus");
    if(s){ s.textContent = msg; s.style.color = bad ? "var(--red)" : "var(--green)"; }
  };
  var ntfyCleanup = function(){
    ["ntfyTopic","ntfyServer","ntfyOn"].forEach(function(k){
      if(S.settings && S.settings[k] !== undefined) delete S.settings[k];
    });
  };
  var tgSaveBtn = document.getElementById("tgSave");
  if(tgSaveBtn) tgSaveBtn.onclick = function(){
    var token = String((tgTokenInput && tgTokenInput.value) || "").trim();
    var chats = String((tgChatsInput && tgChatsInput.value) || "").trim().replace(/[^0-9,\s-]/g, "").replace(/\s*,\s*/g, ",");
    var relay = String((tgRelayInput && tgRelayInput.value) || "").trim().replace(/\/+$/, "");
    var discord = String((tgDiscordInput && tgDiscordInput.value) || "").trim();
    if(relay && !/^https?:\/\//i.test(relay)) relay = "https://" + relay;
    if(!relay && !chats){ alert("Relay URL ya kam az kam aik chat ID dalhein."); return; }
    if(discord && !/^https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+/i.test(discord)){
      alert("Discord webhook URL ghalat lag rahi he — https://discord.com/api/webhooks/… copy karein."); return;
    }
    S.settings.tgBotToken = token;
    S.settings.tgChatIds = chats;
    S.settings.tgDiscord = discord;
    S.settings.tgRelay = relay;
    /* Test bhejne ka matlab he alerts chalu karna — checkbox bhula hua ho to
       auto-on kar dein, warna test to aata he magar sale/file notifications
       chup chaap skip hoti rehti thin. */
    var tgOnEl = document.getElementById("setTgOn");
    if(tgOnEl && !tgOnEl.checked) tgOnEl.checked = true;
    S.settings.tgNotifyOn = !!(tgOnEl || {}).checked;
    ntfyCleanup();
    if(tgTokenInput) tgTokenInput.value = token;
    if(tgChatsInput) tgChatsInput.value = chats;
    if(tgDiscordInput) tgDiscordInput.value = discord;
    if(tgRelayInput) tgRelayInput.value = relay;
    save();
    tgStatus("Test message bhej rahe hain…");
    tgSend("AB Travels test", "Notifications connected. New sales, manual expenses and partner withdrawals enabled for team alerts.", { force:true }).then(function(ok){
      var sum = tgResultSummary(S.settings && S.settings.tgLastInfo);
      tgStatus(ok ? "✓ Test message bhej diya (" + tgRelayUrl() + " ke through)" + (sum ? " — " + sum : "") + " — Notifications ON hain; apne Telegram/Discord par check karein (1-2 second)."
                  : "✗ Test nahi gaya — " + ((S.settings && S.settings.tgLastMsg) || "relay error") + (sum ? " (" + sum + ")" : "") + ". Relay URL / Chat IDs / Discord webhook check karein.", !ok);
    });
  };
  if(tgTokenInput) tgTokenInput.onchange = function(){
    S.settings.tgBotToken = String(this.value||"").trim();
    ntfyCleanup();
    save();
  };
  if(tgChatsInput) tgChatsInput.onchange = function(){
    S.settings.tgChatIds = String(this.value||"").trim().replace(/[^0-9,\s-]/g, "").replace(/\s*,\s*/g, ",");
    ntfyCleanup();
    save();
  };
  if(tgDiscordInput) tgDiscordInput.onchange = function(){
    S.settings.tgDiscord = String(this.value||"").trim();
    save();
  };
  var tgOnChk = document.getElementById("setTgOn");
  if(tgOnChk) tgOnChk.onchange = function(){
    S.settings.tgNotifyOn = !!this.checked;
    save();
    tgStatus(this.checked ? "✓ Notifications ON." : "Notifications OFF — koi sale/file notification nahi jayegi.", !this.checked);
  };
  if(tgRelayInput) tgRelayInput.onchange = function(){
    S.settings.tgRelay = String(this.value||"").trim().replace(/\/+$/, "");
    save();
  };
  var tgRemoveBtn = document.getElementById("tgRemove");
  if(tgRemoveBtn) tgRemoveBtn.onclick = function(){
    if(!confirm("Telegram / Discord notifications remove kar dein?")) return;
    S.settings.tgBotToken = "";
    S.settings.tgChatIds = "";
    S.settings.tgDiscord = "";
    S.settings.tgRelay = "";
    S.settings.tgNotifyOn = false;
    ntfyCleanup();
    save();
    tgStatus("Notifications remove ho gaye.", true);
  };
  var ish = document.getElementById("importSheet");
  if(ish) ish.onclick = function(){
    var u = document.getElementById("setSyncUrl"), iid = document.getElementById("setImportId");
    if(u) S.settings.syncUrl = u.value.trim();
    if(iid) S.settings.importId = iid.value.trim();
    var kEl = document.getElementById("setOcrKey");
    if(kEl) S.settings.ocrApiKey = kEl.value.trim();
    saveLocal();
    importFromSheet();
  };
  var impAll = document.getElementById("importAll");
  if(impAll) impAll.onclick = function(){
    var u = document.getElementById("setSyncUrl"), iid = document.getElementById("setImportId");
    if(u) S.settings.syncUrl = u.value.trim();
    if(iid) S.settings.importId = iid.value.trim();
    var kEl = document.getElementById("setOcrKey");
    if(kEl) S.settings.ocrApiKey = kEl.value.trim();
    saveLocal();
    if(!S.settings.syncUrl){ alert("Enter the Google import endpoint first."); return; }
    var ta = document.getElementById("batchIds");
    var list = [];
    if(ta && String(ta.value).trim()){
      String(ta.value).split(/[\s,;]+/).forEach(function(line){
        var t = String(line).trim(); if(!t) return;
        var fid = extractFileId(t) || t;
        list.push({ fileId: fid });
      });
    }
    if(!list.length){
      var map = S.settings.fileIds || {};
      Object.keys(map).sort().forEach(function(mid){ list.push({ mid: mid, fileId: map[mid] || "" }); });
    }
    if(!list.length){ alert("No imported files found. Import a file first, or paste File IDs in the box above."); return; }
    if(!confirm(list.length+" files will be imported again.\n\nRows already present will be skipped (no duplicates), and possible duplicates will be marked with ⚠.\n\nContinue?")) return;
    setImportStatus("Re-importing all files…");
    var results = [], k = 0;
    (function next(){
      if(k >= list.length){
        render();
        alert("Re-import of all files complete!\n\n"+results.join("\n"));
        return;
      }
      var it = list[k++];
      importFromSheet({ mid: it.mid, fileId: it.fileId, batch: true, done: function(mid, msg){
        results.push(mid ? ("✓ "+msg) : ("⚠ "+(msg || "one file could not be imported")));
        next();
      }});
    })();
  };
  var cg = document.getElementById("copyGas");
  if(cg) cg.onclick = function(){
    var ta = document.getElementById("gasCode");
    ta.select();
    try{ document.execCommand("copy"); alert("Code copied — paste it in the Apps Script editor."); }
    catch(e){ alert("Select the text and copy it manually."); }
  };
  // ===== Ignav flight prices =====
  var cig = document.getElementById("copyIgnavCode");
  if(cig) cig.onclick = function(){
    faCopy(String(IGNAV_WORKER_CODE||""));
    alert("Worker code copied — Cloudflare Worker mein paste karein, phir secret IGNAV_API_KEY add karein.");
  };
  var cbg = document.getElementById("copyBotWorker");
  if(cbg) cbg.onclick = function(){
    faCopy(String(TELEGRAM_WORKER_CODE||""));
    alert("Bot worker code copied.\n\nCloudflare Worker mein paste → Deploy → phir IGNAV_API_KEY + TELEGRAM_BOT_TOKEN secrets, KV binding (KV) aur cron */1 * * * * add karein.\n\nAakhir mein https://YOUR-WORKER.workers.dev/setup kholein.");
  };
  var sig = document.getElementById("saveIgnav");
  if(sig) sig.onclick = function(){
    S.settings.ignavProxy = String((document.getElementById("setIgnavProxy")||{}).value||"").trim().replace(/\/+$/, "");
    S.settings.ignavKey = String((document.getElementById("setIgnavKey")||{}).value||"").trim();
    S.settings.ignavMarket = String((document.getElementById("setIgnavMarket")||{}).value||"PK").trim().toUpperCase() || "PK";
    save(); render();
    document.querySelector('[data-tab="settings"]').click();
    var px = ignavProxy();
    if(!px && !S.settings.ignavKey){ faSetIgnavStatus("Kuch bhi save nahi hua — Worker URL ya key dalein."); return; }
    faSetIgnavStatus("Connection check ho raha hai…");
    if(px){
      fetch(px + "/health", { headers: { "Accept": "application/json" } })
        .then(function(r){ return r.text().then(function(t){ var j=null; try{ j=JSON.parse(t); }catch(e){} return { status:r.status, j:j, t:t }; }); })
        .then(function(res){
          if(res.status >= 200 && res.status < 300){
            faSetIgnavStatus("✓ Connected — Price Lookup tab se search karein.");
          } else if(res.j && res.j.error && res.j.error.message){
            faSetIgnavStatus("✗ Worker mil gaya lekin error: " + res.j.error.message, true);
          } else {
            faSetIgnavStatus("✗ Worker response: " + res.status + " " + String(res.t||"").slice(0,120), true);
          }
        })
        .catch(function(){
          faSetIgnavStatus("✗ Worker reach nahi hui — URL sahi? Deploy hua? (Ad-blocker/browser extension bhi block kar sakta hai)", true);
        });
    } else {
      faSetIgnavStatus("⚠ Key save ho gayi, lekin proxy ke baghair browser call block hogi. Worker URL bhi add karein.", true);
    }
  };
  var cu = document.getElementById("checkUpdates");
  if(cu) cu.onclick = function(){ runUpdateCheck(document.getElementById("updStatus")); };
  var ub = document.getElementById("updateBtn");
  if(ub) ub.onclick = function(){ runUpdateCheck(null); };
  var ghSyncNow = document.getElementById("ghSyncNow");
  if(ghSyncNow) ghSyncNow.onclick = function(){
    if(!githubSyncConfigured()){ alert("Pehle GitHub token save karein."); return; }
    doPush(function(ok){ alert(ok ? "✓ Latest data GitHub par save ho gaya." : "✗ GitHub par save nahi hua — token/internet check karein."); });
  };
  var ghSyncPull = document.getElementById("ghSyncPull");
  if(ghSyncPull) ghSyncPull.onclick = function(){
    if(!githubSyncConfigured()){ alert("Pehle GitHub token save karein."); return; }
    syncPull(function(ok, info){ alert(ok ? "✓ GitHub se latest data load ho gaya." : (info ? syncStatusMsg : "✗ GitHub se data load nahi hua — token/repo/internet check karein.\n\n" + syncStatusMsg)); render(); });
  };
  var ghSetupLink = document.getElementById("ghSetupLink");
  if(ghSetupLink) ghSetupLink.onclick = ghCreateSetupLink;
  var ghSetupCopy = document.getElementById("ghSetupCopy");
  if(ghSetupCopy) ghSetupCopy.onclick = function(){
    var ta = document.getElementById("ghSetupUrl");
    var url = ta ? String(ta.value || "") : "";
    if(!url) return;
    var done = function(){ alert("Setup link copy ho gayi — password alag bhejein."); };
    var fallback = function(){
      if(ta){ ta.focus(); ta.select(); try{ document.execCommand("copy"); done(); }catch(e){ window.prompt("Copy this link:", url); } }
    };
    if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fallback);
    else fallback();
  };
  var cs = document.getElementById("copyShare");
  if(cs) cs.onclick = function(){
    var site = location.origin + location.pathname;
    var link = site + "?sync=" + encodeURIComponent(S.settings.syncUrl || "");
    var sid = selectedSheetId();
    if(sid) link += "&ssid=" + encodeURIComponent(sid);
    if(!S.settings.syncUrl) alert("The Google import link is empty — update Google Sheets → import endpoint first.");
    var ta = document.createElement("textarea");
    ta.value = link;
    document.body.appendChild(ta);
    ta.select();
    try{
      document.execCommand("copy");
      alert("Link copied! Send only to fully trusted people.\n\nThey will get automatic Google import + automatic GitHub setup (all app data), if your Apps Script is configured with GITHUB_TOKEN.");
    }catch(e){ window.prompt("Copy this link:", link); }
    document.body.removeChild(ta);
  };
  var im = document.getElementById("importData");
  if(im) im.onchange = function(){
    var f = im.files[0]; if(!f) return;
    var reader = new FileReader();
    reader.onload = function(){
      try{
        var data = JSON.parse(reader.result);
        if(!data.settings) throw new Error("wrong file");
        if(!takeAutoBackup("Backup file restore")){ alert("Auto-backup nahi ban saka — restore rok diya gaya."); return; }
        applyBackupData(data);
        alert("Backup restored.");
      }catch(e){ alert(e.syncBlocked ? e.message : "This file is not valid. Choose a backup file only."); }
    };
    reader.readAsText(f);
  };
  var ra = document.getElementById("resetAll");
  if(ra) ra.onclick = function(){
    if(confirm("Really delete ALL data?\n\n(This also clears the GitHub live sync file — pehle automatic backup liya jayega)")){
      if(confirm("Final confirmation: all records will be removed and GitHub sync data will be cleared.")){
        if(!takeAutoBackup("All data deleted")){ alert("Backup nahi ban saka — delete rok diya gaya."); return; }
        var keepUrl = S.settings.syncUrl, keepId = S.settings.importId, keepPat = S.settings.githubPat || "", keepRepo = S.settings.githubRepo || "";
        S = blankState();
        S.settings.syncUrl = keepUrl;      // import endpoint only
        S.settings.importId = keepId;
        S.settings.githubPat = keepPat;
        S.settings.githubRepo = keepRepo;
        S.__ts = Date.now();
        saveLocal(); selectedMonth = null; render();
        setSyncStatus("Deleting data from GitHub sync too…");
        doPush(function(ok){
          alert(ok
            ? "✓ Local data and GitHub sync data are both deleted.\n\nNow import ONE month's file only."
            : "Local data deleted, but GitHub sync still has data.\nCheck the internet / token, otherwise old data may come back.");
        });
      }
    }
  };
  var ghSave = document.getElementById("ghSave");
  if(ghSave) ghSave.onclick = function(){
    S.settings.githubPat = (document.getElementById("setGhPat")||{}).value.trim();
    S.settings.githubRepo = (document.getElementById("setGhRepo")||{}).value.trim();
    saveLocal();
    if(S.settings.githubPat){
      setSyncStatus("Token check ho raha he…");
      ghApi("").then(function(){
        setSyncStatus("✓ Token sahi hai — loading latest data from GitHub…");
        syncPull(function(ok){
          render();
          setSyncStatus(ok ? "✓ GitHub connected — latest data loaded." : "✓ Token sahi hai — GitHub connected.");
        });
      }).catch(function(e){
        setSyncStatus("✗ Token/repo problem — "+((e && e.message) || e), true);
      });
    } else {
      setSyncStatus("Token save ho gaya (khaali) — GitHub sync is off.");
    }
  };
  var ghNow = document.getElementById("ghBakNow");
  if(ghNow) ghNow.onclick = ghBakPush;
  var ghShow = document.getElementById("ghBakShow");
  if(ghShow) ghShow.onclick = ghBakList;
  var ghRes = document.getElementById("ghBakRestore");
  if(ghRes) ghRes.onclick = ghBakRestore;

  // ===== Clients (customers) tab =====
  var cSave = document.getElementById("clSave");
  if(cSave) cSave.onclick = function(){
    var nm = document.getElementById("clName").value.trim();
    if(!nm){ alert("Client ka naam likhein."); return; }
    var list = S.clients || (S.clients = []);
    var dupe = null;
    for(var i = 0; i < list.length; i++){
      if(list[i].id !== clEditId && String(list[i].name||"").trim().toLowerCase() === nm.toLowerCase()) dupe = list[i];
    }
    if(dupe){ alert("Yeh naam pehle se mojood he: " + (dupe.name||"")); return; }
    var rec = { name:nm,
                phone:document.getElementById("clPhone").value.trim(),
                nic:document.getElementById("clNic").value.trim(),
                passExp:document.getElementById("clPassExp").value || "",
                note:document.getElementById("clNote").value.trim() };
    if(clEditId){
      if(!takeAutoBackup("Client edit", true)) return;
      var ex = list.filter(function(x){ return x.id === clEditId; })[0];
      if(ex){ ex.name = rec.name; ex.phone = rec.phone; ex.nic = rec.nic; ex.passExp = rec.passExp; ex.note = rec.note; }
      clEditId = null;
    } else {
      rec.id = uid();
      list.push(rec);
    }
    save(); render();
    if(!window.__saveWarned) appToast("✓ Client saved");
  };
  var cCancel = document.getElementById("clCancel");
  if(cCancel) cCancel.onclick = function(){ clEditId = null; render(); };
  app.querySelectorAll(".cl-edit").forEach(function(b){
    b.onclick = function(){
      var c = (S.clients||[]).filter(function(x){ return x.id === b.getAttribute("data-id"); })[0];
      if(!c) return;
      clEditId = c.id;
      render();
      var fill = function(id, v){ var e = document.getElementById(id); if(e) e.value = v || ""; };
      fill("clName", c.name); fill("clPhone", c.phone); fill("clNic", c.nic); fill("clPassExp", c.passExp); fill("clNote", c.note);
      var e2 = document.getElementById("clName"); if(e2) e2.focus();
    };
  });
  app.querySelectorAll(".cl-del").forEach(function(b){
    b.onclick = function(){
      var id = b.getAttribute("data-id");
      var c = (S.clients||[]).filter(function(x){ return x.id === id; })[0];
      if(!c) return;
      if(!confirm("Delete client \""+(c.name||"")+"\"?\n\nUski sales delete nahi hongi — sirf yeh entry hat jayegi.")) return;
      if(!takeAutoBackup("1 client deleted")){ alert("Backup nahi ban saka — delete rok diya gaya."); return; }
      S.clients = (S.clients||[]).filter(function(x){ return x.id !== id; });
      if(clEditId === id) clEditId = null;
      save(); render();
    };
  });
  app.querySelectorAll(".cl-open").forEach(function(b){
    b.onclick = function(){
      var d = document.getElementById("clHist-"+b.getAttribute("data-id"));
      if(!d) return;
      var open = d.style.display !== "none";
      d.style.display = open ? "none" : "block";
      b.textContent = open ? "History" : "Hide";
    };
  });
  /* 💬 WhatsApp — client ko follow-up message (number mojood ho to) */
  app.querySelectorAll(".cl-wa").forEach(function(b){
    b.onclick = function(){
      var c = (S.clients || []).filter(function(x){ return x.id === b.getAttribute("data-id"); })[0];
      if(!c || !c.phone) return;
      var digits = fileWaDigits(c.phone);
      if(!digits){ appToast("Is client ka number theek nahi — Edit se sahi karein.", true); return; }
      try{ window.open("https://wa.me/" + digits + "?text=" + encodeURIComponent(clFollowUpText(c.name)), "_blank", "noopener"); }catch(e){}
    };
  });
  /* Client statement — print aur WhatsApp (v3.45) */
  function clById(b){ return (S.clients || []).filter(function(x){ return x.id === b.getAttribute("data-id"); })[0]; }
  app.querySelectorAll(".cl-stmt").forEach(function(b){
    b.onclick = function(){
      var c = clById(b);
      if(c) printDoc(String(c.name || "client").replace(/[\\/:*?"<>|]+/g, "").trim().replace(/\s+/g, "-") + "-statement", clientStatementHtml(c.name));
    };
  });
  app.querySelectorAll(".cl-stmt-wa").forEach(function(b){
    b.onclick = function(){
      var c = clById(b);
      if(!c) return;
      var digits = /\d/.test(String(c.phone || "")) ? fileWaDigits(c.phone) : "";
      if(!digits) appToast("Is client ka number save nahi — WhatsApp mein contact khud chunein.");
      try{ window.open("https://wa.me/" + digits + "?text=" + encodeURIComponent(clientStatementText(c.name, today())), "_blank", "noopener"); }catch(e){}
    };
  });
  var clIdleBtn = document.getElementById("clIdleOnly");
  var clIdleOn = false;
  function clApplyFilter(){
    var sEl = document.getElementById("clSearch");
    var q = sEl ? sEl.value.trim().toLowerCase() : "";
    var cnt = document.getElementById("clSearchCount");
    var shown = 0;
    document.querySelectorAll("#clList [data-search]").forEach(function(r){
      var ok = (!q || (r.getAttribute("data-search")||"").indexOf(q) >= 0)
        && (!clIdleOn || r.getAttribute("data-idle") === "1");
      r.style.display = ok ? "" : "none";
      if(ok) shown++;
    });
    if(cnt){
      cnt.style.display = (q || clIdleOn) ? "block" : "none";
      cnt.textContent = (q || clIdleOn) ? (shown + " client(s)" + (q ? " for '" + sEl.value.trim() + "'" : "") + (clIdleOn ? " — " + CL_IDLE_DAYS + "+ din se khamosh" : "")) : "";
    }
  }
  if(clIdleBtn) clIdleBtn.onclick = function(){
    clIdleOn = !clIdleOn;
    clIdleBtn.textContent = clIdleOn ? "Sab dikhayein" : "Sirf ye dikhayein";
    clIdleBtn.classList.toggle("primary", clIdleOn);
    clApplyFilter();
  };
  var cSearch = document.getElementById("clSearch");
  if(cSearch) cSearch.oninput = clApplyFilter;
  var cCsv = document.getElementById("clCsv");
  if(cCsv) cCsv.onclick = function(){
    var rows = [["Name","Phone","NIC/Passport","Passport expiry","Sales","Total sale","Unpaid","Bakaya","Note"]];
    (S.clients||[]).forEach(function(c){
      var st = clientStats(c.name);
      rows.push([c.name||"", c.phone||"", c.nic||"", c.passExp||"", st.count, st.sale, st.unpaid, st.bak, c.note||""]);
    });
    downloadCsv(rows, "clients-" + dmy(today()).replace(/\//g,"-") + ".csv");
  };
  // Client name likhne par purane clients ki suggestion (NIC khud bhar jata he)
  bindClientSuggest("tkClient", "tkNic", "tkPhone");
  bindClientSuggest("invClient", "invNic1");
  // ===== NIC / Passport scan =====
  var cScanBtn = document.getElementById("clScanBtn");
  var cScan = document.getElementById("clScan");
  if(cScanBtn && cScan) cScanBtn.onclick = function(){ cScan.value = ""; cScan.click(); };
  if(cScan) cScan.onchange = function(){ if(this.files && this.files[0]) clScanFile(this.files[0]); };
  // ===== Price Tracker =====
  if(currentTab === "tracker") trkBind();
  // ===== Price Lookup (Ignav) =====
  ["faFrom","faTo","faFrom2","faTo2"].forEach(function(id){
    var el = document.getElementById(id);
    if(el) el.addEventListener("input", function(){ this.value = this.value.toUpperCase(); });
    bindAirportField(id);
  });
  var faSearchBtn = document.getElementById("faSearch");
  if(faSearchBtn) faSearchBtn.onclick = ignavSearch;
  /* From/To mein Enter dabane par seedha Meezab search (airport list khuli ho to
     Enter us row ko chunta he — us waqt search nahi). */
  ["faFrom","faTo"].forEach(function(id){
    var inp = document.getElementById(id);
    if(!inp) return;
    inp.addEventListener("keydown", function(ev){
      if(ev.defaultPrevented || ev.isComposing || ev.key !== "Enter" || (typeof AB_DROP !== "undefined" && AB_DROP && AB_DROP.input === inp)) return;
      ev.preventDefault();
      meezabLookup();
    });
  });
  var faSwapBtn = document.getElementById("faSwap");
  if(faSwapBtn) faSwapBtn.onclick = function(){
    var a = document.getElementById("faFrom"), b = document.getElementById("faTo");
    if(!a || !b) return;
    var tmp = a.value; a.value = b.value; b.value = tmp;
    if(a.animate && window.matchMedia("(prefers-reduced-motion:no-preference)").matches){
      [a,b].forEach(function(field,i){
        field.animate([{transform:"translateX("+(i ? -10 : 10)+"px)",opacity:.6},{transform:"none",opacity:1}],{duration:170,easing:"ease-out"});
      });
    }
    try{ a.dispatchEvent(new Event("input")); b.dispatchEvent(new Event("input")); }catch(e){}
  };
  /* Tax — type karte hi results dobara render, save thora ruk kar */
  var mezCommEl = document.getElementById("mezComm");
  if(mezCommEl){
    var _mezCommT = null;
    mezCommEl.oninput = function(){
      S.settings.mezCommission = Math.max(0, Number(this.value) || 0);
      mezTaxSummary();
      try{
        if(MEZ.fares && MEZ.fares.length) mezRender();
        mezRenderCountry();
      }catch(e){}
      if(_mezCommT) clearTimeout(_mezCommT);
      _mezCommT = setTimeout(function(){ save(); }, 700);
    };
    mezCommEl.onchange = function(){
      S.settings.mezCommission = Math.max(0, Number(this.value) || 0);
      mezTaxSummary();
      save();
    };
  }
  var faMeezabBtn = document.getElementById("faMeezab");
  if(faMeezabBtn) faMeezabBtn.onclick = meezabLookup;
  var faMeezabStop = document.getElementById("faMeezabStop");
  if(faMeezabStop) faMeezabStop.onclick = function(){ if(typeof mezStopSearch === "function") mezStopSearch(); };
  /* Auto-refresh timer hamesha chalta rahe — tick khud check karta he ke kuch karna he ya nahi. */
  mezAutoStart();
  var faTripSel = document.getElementById("faTrip");
  if(faTripSel) faTripSel.onchange = function(){
    mezTripUI();
    mezFormSummary();
    mezFormSave();
  };
  /* Trip ke ilawa jo bhi badle — summary update ho aur form yaad rahe. */
  ["faClass","faAdults","faChildren","faInfantsLap","faInfantsSeat","faDate","faRet","faAirline"].forEach(function(id){
    var el = document.getElementById(id);
    if(!el) return;
    el.addEventListener("change", function(){ mezMsg(""); mezFormSummary(); mezFormSave(); });
  });
  ["faFrom","faTo"].forEach(function(id){
    var el = document.getElementById(id);
    if(!el) return;
    el.addEventListener("input", function(){ mezMsg(""); mezFormSave(); });
    el.addEventListener("change", mezFormSave);
  });
  var faNonStopEl = document.getElementById("faNonStop");
  if(faNonStopEl) faNonStopEl.addEventListener("change", mezFormSave);
  var faFlexEl = document.getElementById("faFlex");
  if(faFlexEl) faFlexEl.addEventListener("change", mezFormSave);
  ["faFrom2","faTo2","faDate2"].forEach(function(id){
    var el = document.getElementById(id);
    if(el) el.addEventListener("change", mezFormSave);
  });
  /* Route, date, trip, class aur passengers — sab wapas. */
  if(document.getElementById("faMore")) mezFormApply();

  // ===== PDF to Word =====
  var pwPick = document.getElementById("pwPickBtn");
  var pwFile = document.getElementById("pwFile");
  if(pwPick && pwFile) pwPick.onclick = function(){ pwFile.value = ""; pwFile.click(); };
  if(pwFile) pwFile.onchange = function(){ if(this.files && this.files[0]) pwProcess(this.files[0]); };
  var pwDocBtn = document.getElementById("pwDocBtn");
  if(pwDocBtn) pwDocBtn.onclick = function(){ if(pwText) pwDownload(); };
  var pwCopyBtn = document.getElementById("pwCopyBtn");
  if(pwCopyBtn) pwCopyBtn.onclick = function(){
    if(!pwText) return;
    var done = function(){ var s = document.getElementById("pwStatus"); if(s) s.textContent = "✓ Text copy ho gaya."; };
    var fallback = function(){
      var ta = document.createElement("textarea");
      ta.value = pwText; document.body.appendChild(ta);
      ta.select(); try{ document.execCommand("copy"); done(); }catch(e){ alert("Copy nahi hua."); }
      document.body.removeChild(ta);
    };
    if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(pwText).then(done, fallback);
    else fallback();
  };
  // ===== Ticket Files tab =====
  bindFilesTab(app);
}
