/* ================= MONTH CALCULATION ================= */
/* Per-month totals computed once per render — avoids scanning every ticket for every month. */
var _monthAgg = null;
function monthAgg(){
  if(_monthAgg) return _monthAgg;
  var byMonth = {};
  function bucket(mid){
    if(!/^\d{4}-\d{2}$/.test(mid)) return null;
    return byMonth[mid] || (byMonth[mid] = { profit:0, commission:0, abbu:0 });
  }
  (S.tickets||[]).forEach(function(t){
    var b = bucket(String(t.date||"").slice(0,7));
    if(!b) return;
    b.profit += ticketProfit(t);
    b.commission += Number(t.commission)||0;
  });
  (S.draws||[]).forEach(function(d){
    if(d.partner !== "ABBU") return;
    var b = bucket(String(d.date||"").slice(0,7));
    if(b) b.abbu += Number(d.amount)||0;
  });
  return (_monthAgg = byMonth);
}
/* Kisi mahine ki di hui sadqa — Charity ke paid entries se. */
function charityPaidSum(mid){
  var total = 0;
  (S.charityPaid||[]).forEach(function(x){
    if(mid && String(x.date||"").slice(0,7) !== mid) return;
    total += Number(x.amount)||0;
  });
  return total;
}
/* Charity carry-forward: pichle mahinon ka (accrued − paid) — zyada di to minus (kam
   remaining), kam di to plus (agle mahine mein jud jata he). Sirf mid se pehle ke mahine. */
function charityCarry(mid){
  var keys = {};
  Object.keys(S.months||{}).forEach(function(m){ if(/^\d{4}-\d{2}$/.test(m)) keys[m] = 1; });
  Object.keys(monthAgg()).forEach(function(m){ if(/^\d{4}-\d{2}$/.test(m)) keys[m] = 1; });
  (S.charityPaid||[]).forEach(function(x){ var m = String(x.date||"").slice(0,7); if(/^\d{4}-\d{2}$/.test(m)) keys[m] = 1; });
  var carry = 0;
  Object.keys(keys).sort().forEach(function(m){
    if(!(m < mid)) return;
    var c = monthCalc(m);
    carry += (c.charity || 0) - charityPaidSum(m);
  });
  return carry;
}
function monthCalc(mid){
  var m = S.months[mid] || {incomes:[], expenses:[], applied:false};
  var ag = monthAgg()[mid] || { profit:0, commission:0, abbu:0 };
  var income = 0; (m.incomes||[]).forEach(function(x){ income += Number(x.amount)||0; });
  var ticketProfit = ag.profit;
  income += ticketProfit;
  var expenses = 0; (m.expenses||[]).forEach(function(x){ expenses += Number(x.amount)||0; });
  var abbu = ag.abbu;
  var commission = ag.commission;
  var net = income - expenses - abbu - commission;
  var charity = 0, rest = net;
  var effCharity = (m.charityRate !== undefined && m.charityRate !== null && m.charityRate !== "") ? (Number(m.charityRate)||0) : (Number(S.settings.charityRate)||0);
  var effLoan = (m.loanRate !== undefined && m.loanRate !== null && m.loanRate !== "") ? (Number(m.loanRate)||0) : (Number(S.settings.loanRate)||0);
  /* Rates ko engine mein clamp karein — 100% se zyada aa jaye to share negative na ho. */
  effCharity = Math.min(100, Math.max(0, effCharity));
  effLoan = Math.min(100, Math.max(0, effLoan));
  if(net > 0){
    charity = net * effCharity / 100;
    rest = net - charity;
  }
  var loanPay = 0, split = 0;
  if(rest > 0){
    loanPay = Math.min(rest, rest * effLoan / 100);
    // Never "pay" more loan than the remaining balance. If the loan is already
    // finished, that share goes to the partners instead of being lost.
    var loanBal = Number(S.settings.loanBalance) || 0;
    if(loanBal <= 0) loanPay = 0;
    else if(loanPay > loanBal) loanPay = loanBal;
    split = rest - loanPay;
  }
  // Applied months keep the exact split that was posted at the time.
  // Editing income/expenses later must not silently change partner shares or the loan figure
  // until the user presses "Re-apply split".
  if(m.applied && m.appliedInfo){
    var ai = m.appliedInfo;
    if(ai.charity !== undefined && ai.charity !== null) charity = Number(ai.charity) || 0;
    if(ai.loan !== undefined && ai.loan !== null) loanPay = Number(ai.loan) || 0;
    if(ai.each !== undefined && ai.each !== null) split = (Number(ai.each) || 0) * 2;
  }
  return { income:income, expenses:expenses, net:net, charity:charity, loanPay:loanPay, split:split, ticketProfit:ticketProfit, abbu:abbu, commission:commission, charityRate:effCharity, loanRate:effLoan,
           each:split/2, applied:!!m.applied, appliedInfo:m.appliedInfo||null };
}
function applyMonthNow(mid){
  if(!S.months[mid]) S.months[mid] = { incomes:[], expenses:[], applied:false };
  var c = monthCalc(mid);
  if(c.applied) return false;
  if(c.net <= 0) return false; // munafa nahi — mahina bina taqseem rehta hai
  S.months[mid].applied = true;
  S.months[mid].appliedInfo = { date: today(), charity: c.charity, loan: c.loanPay, each: c.each, net: c.net };
  S.settings.loanBalance = Math.max(0, (Number(S.settings.loanBalance)||0) - c.loanPay);
  if(c.loanPay>0) S.qarzaPaid.push({ id:uid(), date:today(), amount:c.loanPay, note:monthLabel(mid), auto:true, mid:mid });
  save();
  return true;
}
/* Mahine ki taqseem ke saath juda hua (automatic) qarza record hatayein.
   Yeh record seedha delete karne se loan balance aur applied month ka hisaab bigar jata hai. */
function removeAutoQarza(mid){
  /* Sirf is mahine ka auto record hatayein — user ke manual qarza records
     (jo ittefaqan mahine ke naam se match kar jayein) ko na chhedhein. */
  S.qarzaPaid = (S.qarzaPaid||[]).filter(function(q){
    return !(q.auto && q.mid === mid);
  });
}
/* Purane automatic qarza records (v1.82 se pehle bane — note mahine ke label jaisa hai) ko bhi auto
   mark karein taake woh bhi ghalti se delete na ho sakein aur loan ka hisaab waisa hi rahe */
function migrateAutoQarza(){
  var re = new RegExp("^(" + MONTH_NAMES.join("|") + ") ([0-9]{4})$");
  var changed = false;
  (S.qarzaPaid||[]).forEach(function(q){
    if(q.auto) return;
    var m = String(q.note||"").match(re);
    if(!m) return;
    var mid = m[2] + "-" + String(MONTH_NAMES.indexOf(m[1]) + 1).padStart(2,"0");
    if(S.months[mid] && S.months[mid].applied){ q.auto = true; q.mid = mid; changed = true; }
  });
  if(changed) saveLocal();
}
function reapplyMonth(mid){
  // pehle se apply shuda mahine ki taqseem naye nisab (%) ke saath dobara karein
  var m = S.months[mid]; if(!m || !m.applied) return false;
  var info = m.appliedInfo || {};
  var oldLoan = (Number(info.loan)||0);
  if(oldLoan > 0){
    // purani qarza katra wapas: balance wapas barha dein aur history se hata dein
    S.settings.loanBalance = (Number(S.settings.loanBalance)||0) + oldLoan;
    removeAutoQarza(mid);
  }
  m.applied = false; m.appliedInfo = null;
  var ok = applyMonthNow(mid); // naye % ke saath dobara (0 munafa par apply khali reh jayega)
  save();
  return ok;
}
/* Applied month ka net profit — purane records mein net nahi hota, is liye
   charity + loan + (each x 2) se wapas nikal lete hain. Ye rate se azaad he
   (net = charity + rest, aur rest = loan + dono partners ka hissa). */
function appliedNetFromInfo(m, ai){
  if(ai && ai.net !== undefined && ai.net !== null) return Number(ai.net) || 0;
  ai = ai || {};
  return (Number(ai.charity) || 0) + (Number(ai.loan) || 0) + (Number(ai.each) || 0) * 2;
}
/* Live net profit — appliedInfo ko ignore karke. */
function monthCalcLive(mid){
  var m = S.months[mid];
  if(!m) return monthCalc(mid);
  var wasApplied = m.applied, wasInfo = m.appliedInfo;
  m.applied = false; m.appliedInfo = null;
  var c = monthCalc(mid);
  m.applied = wasApplied; m.appliedInfo = wasInfo;
  return c;
}
/* Applied mahine ki taqseem live net profit se match kare. Purane mahine
   jahan kharche baad mein badle, unhein ek dafa khud theek kar deta he. */
function reconcileAppliedMonths(){
  var changed = [];
  Object.keys(S.months).forEach(function(mid){
    var m = S.months[mid];
    if(!m || !m.applied || !m.appliedInfo) return;
    var live = monthCalcLive(mid);
    var oldNet = appliedNetFromInfo(m, m.appliedInfo);
    if(Math.abs(live.net - oldNet) <= 0.5) return;
    var ok = reapplyMonth(mid);
    changed.push({ mid:mid, ok:ok });
  });
  return changed;
}
function autoDistribute(){ // mahina khatam hote hi profit ka hisaab khud baantta hai
  var todayMid = today().slice(0,7);
  var done = [];
  /* Sirf S.months par bharosa na karein — jis mahine ki sirf tickets hon
     (koi expense/income record nahi) us ka profit bhi split hona chahiye. */
  var keys = {};
  Object.keys(S.months).forEach(function(m){ keys[m] = 1; });
  Object.keys(monthAgg()).forEach(function(m){ if(/^\d{4}-\d{2}$/.test(m)) keys[m] = 1; });
  Object.keys(keys).sort().forEach(function(mid){
    if(mid < todayMid){
      if(applyMonthNow(mid)) done.push(mid);
    }
  });
  var rec = reconcileAppliedMonths();
  if(done.length){
    render();
    alert("Profit was split automatically for: " + done.map(monthLabel).join(", ") + "\nCharity, loan and partner tabs are updated.");
  } else if(rec.length){
    render();
  }
  return done;
}
function addFixesToMonth(mid){
  if(!S.months[mid]) return { count:0, total:0 };
  var count = 0, total = 0;
  (S.settings.fixes||[]).forEach(function(f){
    if(!f.on || !(Number(f.amount) > 0)) return;
    var amt = Number(f.amount) || 0;
    S.months[mid].expenses.push({ id:uid(), desc:f.label, amount:amt, fixId:f.id });
    count++; total += amt;
  });
  return { count:count, total:total };
}
/* Applied mahine ki taqseem naye kharche/income ke mutabiq dobara lagayein.
   Is se charity, loan aur partners ka hissa hamesha net profit par banta he. */
function reapplyIfApplied(mid){
  var m = S.months[mid];
  if(!m || !m.applied) return false;
  return reapplyMonth(mid);
}
function refreshFixes(mid){
  if(!mid) return { count:0, total:0, reapplied:false, wasApplied:false };
  if(!S.months[mid]) S.months[mid] = { incomes:[], expenses:[], applied:false };
  var m = S.months[mid];
  m.expenses = (m.expenses||[]).filter(function(x){ return !x.fixId; });
  var added = addFixesToMonth(mid);
  var wasApplied = !!m.applied;
  var reapplied = false;
  if(wasApplied) reapplied = reapplyMonth(mid);
  save(); render();
  return { count:added.count, total:added.total, reapplied:reapplied, wasApplied:wasApplied };
}
function downloadBackup(){
  var blob = new Blob([JSON.stringify(ghStripSecretsForSave(S), null, 2)], {type:"application/json"});
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "hisab-backup-" + dmy(today()).replace(/\//g,"-") + ".json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  S.settings.lastBackup = today();
  save();
}
/* ---------- Delete se pehle lazmi auto-backup (file + in-app Undo) ---------- */
var SNAP_KEY = OFFICE_TEST ? 'qa_ab_last_snapshot' : 'ab_last_snapshot';
var undoInfo = null;
/* Purana snapshot (pichhle session ka) localStorage bhar deta hai — shuru mein saaf kar dein */
try{ localStorage.removeItem(SNAP_KEY); }catch(e){}
function takeAutoBackup(label, noFile){
  OfficeHistory.capture(label).catch(OfficeHistory.warn);
  var snapOk = false, fileOk = false;
  try{
    localStorage.setItem(SNAP_KEY, JSON.stringify({ ts: Date.now(), label: label, data: JSON.stringify(ghStripSecretsForSave(S)) }));
    snapOk = true;
  }catch(e){ snapOk = false; }
  if(!noFile){
    try{ downloadBackup(); fileOk = true; }catch(e){ fileOk = false; }
  }
  undoInfo = { label: label, ts: Date.now(), canUndo: snapOk };
  undoToast();
  return snapOk || fileOk;
}
function undoToast(){
  var old = document.getElementById("undoToast");
  if(old && old.parentNode) old.parentNode.removeChild(old);
  if(!undoInfo) return;
  var el = document.createElement("div");
  el.id = "undoToast";
  el.style.cssText = "position:fixed; left:12px; right:12px; bottom:14px; z-index:9999; background:var(--undo-bg); color:var(--toast-ink); border-radius:12px; padding:12px 16px; display:flex; gap:12px; align-items:center; box-shadow:var(--undo-shadow); font-size:13px;";
  el.innerHTML = '<span style="flex:1;">Backup liya gaya — ' + esc(undoInfo.label) + (undoInfo.canUndo ? '' : ' (backup file download hui hai)') + '</span>'
    + (undoInfo.canUndo ? '<button class="btn small" id="undoToastBtn" style="background:var(--on-accent); color:var(--tone-0f172a); font-weight:700; padding:8px 12px; flex:0 0 auto;">↩ Undo</button>' : '');
  document.body.appendChild(el);
  var b = el.querySelector("#undoToastBtn");
  if(b) b.onclick = function(){ restoreLastSnapshot(); };
  var liveToast = document.getElementById("appToast");
  if(liveToast && / show/.test(liveToast.className)) liveToast.classList.add("above-undo");
  setTimeout(function(){
    if(el.parentNode) el.parentNode.removeChild(el);
    var t = document.getElementById("appToast");
    if(t) t.classList.remove("above-undo");
  }, 25000);
}
/* Sales row par tap -> chhota menu (Edit / Invoice / Date / Paid / Delete) */
var _rsPlace = null;
var _rsOpener = null;   /* row sheet band hone par focus wapas yahan */
function closeRowSheet(){
  var bar = document.getElementById("rowSheetBar");
  var opener = _rsOpener; _rsOpener = null;
  ["rowSheetBack","rowSheetBar"].forEach(function(id){
    var el = document.getElementById(id);
    if(el && el.parentNode) el.parentNode.removeChild(el);
  });
  if(_rsPlace && window.visualViewport){
    window.visualViewport.removeEventListener("resize", _rsPlace);
    window.visualViewport.removeEventListener("scroll", _rsPlace);
  }
  _rsPlace = null;
  if(bar && opener && opener.isConnected && opener.focus){
    try{ opener.focus({ preventScroll:true }); }catch(e){}
  }
}
/* Page zoom (pinch / double-tap) ho to fixed menu "layout screen" ke neeche reh jata hai aur
   nazar nahi aata. Menu ko asal DIKHNE wali screen ke neeche pin karein (aur zoom ke hisaab se chhota). */
function placeRowSheet(){
  var bar = document.getElementById("rowSheetBar");
  if(!bar) return;
  var vv = window.visualViewport;
  if(!vv || Math.abs(vv.scale - 1) < 0.03){
    bar.style.left = ""; bar.style.right = ""; bar.style.bottom = "";
    bar.style.width = ""; bar.style.transform = ""; bar.style.transformOrigin = "";
    return;
  }
  var layoutH = document.documentElement.clientHeight || window.innerHeight;
  var layoutW = document.documentElement.clientWidth || window.innerWidth;
  bar.style.left = vv.offsetLeft + "px";
  bar.style.right = "auto";
  bar.style.width = layoutW + "px";
  bar.style.bottom = Math.max(0, layoutH - (vv.offsetTop + vv.height)) + "px";
  bar.style.transformOrigin = "left bottom";
  bar.style.transform = "scale(" + (1 / vv.scale) + ")";
}
/* Ticket par payment jama karein — partial payment bhi. Pehle `t.payments`
   sirf padha jata tha (Pending / Clients / report), likhne ka koi tareeqa nahi
   tha, is liye poora amount hi "Paid" dabana parta tha. */
async function receiveTicketPayment(t){
  if(!t) return;
  var net = ticketNet(t);
  var got = ticketPaidAmt(t);
  var rem = Math.max(0, net - got);
  if(!(net > 0)){ appToast("Is sale ka amount 0 he — payment darj nahi ho sakti.", true); return; }
  if(rem <= 0 && t.paid === true){ appToast("Ye sale already poori paid he.", true); return; }
  var amtIn = await appPrompt(
    (t.client||"") + " — " + dmy(t.date||"") + "\n"
    + "Sale (net): " + money(net) + (got ? " · pehle jama: " + money(got) : "")
    + (rem > 0 ? " · baqi: " + money(rem) : ""),
    { title:"Payment jama karein", label:"Kitni raqam jama hui? (Rs)", inputmode:"decimal",
      value: rem > 0 ? String(Math.round(rem)) : "", okText:"Next" }
  );
  if(amtIn === null) return;
  var amt = Number(String(amtIn).replace(/[^0-9.]/g, ""));
  if(!(amt > 0)){ appToast("Sahi amount likhein.", true); return; }
  var dtIn = await appPrompt("dd/mm/yy — khali chhod dein to aaj.", { title:"Payment ki tareekh", label:"Tareekh (dd/mm/yy)", value: dmy(today()), okText:"Save" });
  if(dtIn === null) return;
  var payDt = dtIn.trim() ? sheetDate(dtIn, "") : today();
  if(!/^\d{4}-\d{2}-\d{2}$/.test(payDt)){ appToast("Tareekh samajh nahi aayi — misal " + dmy(today()), true); return; }
  if(!takeAutoBackup("Sale payment", true)) return;
  if(!Array.isArray(t.payments)) t.payments = [];
  t.payments.push({ amount:amt, date:payDt });
  var nowGot = ticketPaidAmt(t);
  if(nowGot >= net) t.paid = true;   // poori raqam aa gayi
  save(); render();
  var left = Math.max(0, net - nowGot);
  receiptOffer("\u2713 " + money(amt) + " jama — baqi " + money(left) + ".",
    receiptText({ client:t.client, amount:amt, date:payDt, detail:t.detail, total:net, received:nowGot, remaining:left }),
    clientPhoneFor(t.client, t.phone));
}
/* Payment ke baad patti: WhatsApp receipt ka button (seedha tap, is liye popup block nahi hota) */
function receiptOffer(msg, text, phone){
  var old = document.getElementById("rcptBar");
  if(old && old.parentNode) old.parentNode.removeChild(old);
  var el = document.createElement("div");
  el.id = "rcptBar";
  el.setAttribute("role", "status");
  el.style.cssText = "position:fixed; left:12px; right:12px; bottom:78px; z-index:9998; background:#0f172a; color:#fff; border-radius:12px; padding:10px 14px; display:flex; gap:10px; align-items:center; box-shadow:0 8px 24px rgba(0,0,0,.28); font-size:13px;";
  function close(){ if(el.parentNode) el.parentNode.removeChild(el); }
  var sp = document.createElement("span");
  sp.style.flex = "1";
  sp.textContent = msg;
  var a = document.createElement("a");
  a.href = "https://wa.me/" + fileWaDigits(/\d/.test(String(phone || "")) ? phone : "") + "?text=" + encodeURIComponent(text);
  a.target = "_blank";
  a.rel = "noopener";
  a.className = "btn small";
  a.textContent = "Receipt";
  a.style.cssText = "background:var(--on-accent); color:var(--tone-0f172a); font-weight:700; padding:8px 12px; flex:0 0 auto; margin-top:0; text-decoration:none;";
  a.onclick = function(){ setTimeout(close, 300); };
  var x = document.createElement("button");
  x.type = "button";
  x.setAttribute("aria-label", "Close");
  x.textContent = "✕";
  x.style.cssText = "background:transparent; color:var(--toast-ink); border:0; font-size:15px; cursor:pointer; flex:0 0 auto; padding:4px 8px;";
  x.onclick = close;
  el.appendChild(sp); el.appendChild(a); el.appendChild(x);
  document.body.appendChild(el);
  setTimeout(close, 30000);
}
/* ---------- Refund / void darj karna (v3.45) ---------- */
async function askRupees(msg, def){
  var v = await appPrompt(msg, { title:"Refund raqam", label:"Amount (Rs)", inputmode:"decimal",
    value:def == null ? "" : String(def), okText:"Next" });
  if(v === null) return null;
  var n = numFromText(v);
  if(String(v).trim() === "" || !isFinite(n) || n < 0){ appToast("Sahi amount likhein (sirf digits, misal 150000).", true); return null; }
  return n;
}
async function askPayDate(msg){
  var v = await appPrompt(msg + " — dd/mm/yy, khali chhod dein to aaj.",
    { title:"Tareekh", label:"Tareekh (dd/mm/yy)", value:dmy(today()), okText:"Next" });
  if(v === null) return null;
  var d = v.trim() ? sheetDate(v, "") : today();
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d)){ appToast("Tareekh samajh nahi aayi — misal " + dmy(today()), true); return null; }
  return d;
}
async function refundStart(t){
  if(!t) return;
  if(ticketRefund(t)){ appToast("Is sale par refund pehle se darj he.", true); return; }
  if(!ticketProfitReady(t)){ appToast("Refund ke liye cost aur sale price dono likhi honi chahiye — pehle Edit.", true); return; }
  var cost = Math.max(0, Number(t.cost) || 0), billed = ticketBilled(t), got = ticketReceived(t);
  var head = (t.client || "") + " — " + dmy(t.date || "") + (t.detail ? " — " + t.detail : "") + "\n\n";
  var sup = await askRupees(head + "Airline / supplier se kitni raqam wapas aayegi? (Rs)\nCost price: " + money(cost) + ". Kuch nahi aana to 0.", "");
  if(sup === null) return;
  if(sup > cost){ appToast("Airline ka refund cost price " + money(cost) + " se zyada nahi ho sakta.", true); return; }
  var cli = await askRupees(head + "Client ka refund kitna banta he? (Rs)\nClient price: " + money(billed) + " · ab tak mila: " + money(got)
    + ".\n(Airline ka refund minus aap ka service charge. Kuch nahi dena to 0.)", "");
  if(cli === null) return;
  if(cli > billed){ appToast("Client ka refund client price " + money(billed) + " se zyada nahi ho sakta.", true); return; }
  if(!(sup > 0) && !(cli > 0)){ appToast("Dono raqmein 0 hain — refund darj nahi hua.", true); return; }
  var dt = await askPayDate("Refund ki tareekh");
  if(dt === null) return;
  var rf = { date:dt, sup:sup, cli:cli, recv:got, supGot:[], cliGiven:[] };
  var after = {}; for(var k in t) after[k] = t[k];
  after.refund = rf;
  var rem = ticketRemaining(after), due = refundCliDue(after);
  var mid = String(t.date || "").slice(0, 7);
  var msg = "Airline / supplier se aana he: " + money(sup)
    + "\nClient ka refund: " + money(cli)
    + (due > 0 ? "\nClient ko wapas dena he: " + money(due) : "")
    + (rem > 0 ? "\nClient par ab bhi baqi: " + money(rem) : "")
    + "\n\nIs sale ka profit: " + money(ticketProfit(t)) + " → " + money(ticketProfit(after))
    + ((S.months[mid] && S.months[mid].applied) ? "\n\n⚠ " + monthLabel(mid) + " ki taqseem ho chuki he — profit badalne ke baad Monthly Accounts mein Re-apply split karein." : "");
  appConfirm(msg, "Refund darj karein?", { okText:"Haan, darj karo", cancelText:"Nahi", type:"warning" }).then(function(ok){
    if(!ok) return;
    if(!takeAutoBackup("Refund recorded",true)) return;
    t.refund = rf;
    /* Refund ke baad kuch baqi nahi to sale Pending se nikal jaye */
    if(t.paid === false && ticketRemaining(t) <= 0) t.paid = true;
    save(); render();
    appToast("↩ Refund darj ho gaya — Pending Payments → Refunds mein dikhega.");
  });
}
async function refundSupReceive(t){
  var r = ticketRefund(t), due = refundSupDue(t);
  if(!r || !(due > 0)){ appToast("Airline se koi refund baqi nahi.", true); return; }
  var amt = await askRupees((t.client || "") + " — airline / supplier se refund\nBaqi: " + money(due) + "\n\nKitni raqam mili? (Rs)", Math.round(due));
  if(amt === null) return;
  if(!(amt > 0) || amt > due + 0.5){ appToast("Raqam 0 se zyada aur " + money(due) + " tak honi chahiye.", true); return; }
  var dt = await askPayDate("Milne ki tareekh");
  if(dt === null) return;
  if(!takeAutoBackup("Supplier refund",true)) return;
  if(!Array.isArray(r.supGot)) r.supGot = [];
  r.supGot.push({ amount:amt, date:dt });
  save(); render();
  appToast("\u2713 Airline se " + money(amt) + " mila — baqi " + money(refundSupDue(t)) + ".");
}
async function refundCliGive(t){
  var r = ticketRefund(t), due = refundCliDue(t);
  if(!r || !(due > 0)){ appToast("Client ko koi refund dena baqi nahi.", true); return; }
  var amt = await askRupees((t.client || "") + " — client ko refund\nBaqi: " + money(due) + "\n\nKitni raqam di? (Rs)", Math.round(due));
  if(amt === null) return;
  if(!(amt > 0) || amt > due + 0.5){ appToast("Raqam 0 se zyada aur " + money(due) + " tak honi chahiye.", true); return; }
  var dt = await askPayDate("Dene ki tareekh");
  if(dt === null) return;
  if(!takeAutoBackup("Client refund",true)) return;
  if(!Array.isArray(r.cliGiven)) r.cliGiven = [];
  r.cliGiven.push({ amount:amt, date:dt });
  save(); render();
  appToast("\u2713 Client ko " + money(amt) + " diya — baqi " + money(refundCliDue(t)) + ".");
}
function refundRemove(t){
  var r = ticketRefund(t);
  if(!r) return;
  var moved = payListSum(r.supGot) + payListSum(r.cliGiven);
  var msg = "\u201c" + (t.client || "Sale") + "\u201d ka refund hata dein?\n\nSale apni pehli raqmon par wapas aa jayegi."
    + (moved > 0 ? "\n\n⚠ Is refund par mili / di hui raqmein (" + money(moved) + ") bhi hat jayengi." : "")
    + "\n\nAuto-backup ban jayega — ↩ Undo se wapas aa sakta hai.";
  appConfirm(msg, "Refund hatayein?", { okText:"Haan, hatao", cancelText:"Nahi", type:"warning" }).then(function(ok){
    if(!ok) return;
    if(!takeAutoBackup("1 refund removed", true)){ alert("Backup nahi ban saka — refund nahi hataya gaya."); return; }
    /* Client se jo mila tha wo mehfooz rahe; poori raqam na mili ho to sale dobara Pending mein */
    var got = ticketReceived(t);
    delete t.refund;
    if(got < ticketBilled(t) - 0.5){
      var rows = ticketPaidAmt(t);
      if(got > rows){
        if(!Array.isArray(t.payments)) t.payments = [];
        t.payments.push({ amount:got - rows, date:r.date || t.date, note:"paid" });
      }
      t.paid = false;
    }
    save(); render();
    appToast("Refund hata diya.");
  });
}
/* Statement / koi bhi chhota document A4 par print (gehri lines ke saath) */
function printDoc(title, html){
  var f = document.createElement("iframe");
  f.style.cssText = "position:fixed; left:-10000px; top:0; width:703px; height:1200px; border:0;";
  document.body.appendChild(f);
  var doc = f.contentWindow.document;
  doc.open();
  doc.write('<!DOCTYPE html><html><head><title>' + esc(title) + '</title></head><body>' + html + '</body></html>');
  doc.close();
  var st = doc.createElement("style");
  st.textContent = "@page{size:A4 portrait; margin:12mm;} body{margin:0; color:#111827; font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;} table{width:100%; border-collapse:collapse; font-size:12px;} th,td{border:1px solid #374151; padding:4px 8px; text-align:left; vertical-align:top;} th{font-size:11px; font-weight:700;} tr{page-break-inside:avoid;}";
  doc.head.appendChild(st);
  var oldTitle = document.title;
  document.title = title;
  setTimeout(function(){
    try{ f.contentWindow.focus(); f.contentWindow.print(); }catch(e){}
    setTimeout(function(){ document.title = oldTitle; if(f.parentNode) f.parentNode.removeChild(f); }, 1000);
  }, 150);
}
/* Paid ticket ko dobara Unpaid karein (ghalti se Paid dab gaya ho to). */
function markTicketUnpaid(t){
  if(!t) return;
  if(ticketRefund(t)){ appToast("Is sale par refund darj he — Unpaid karne se pehle refund hatayein.", true); return; }
  var sale = ticketNet(t);
  var got = ticketPaidAmt(t);
  var fullyCovered = sale > 0 && got >= sale;
  var msg = "\u201c" + (t.client || "Ticket") + "\u201d ko dobara UNPAID kar dein?\n\nYe Pending Payments mein wapas aa jayegi.";
  if(fullyCovered) msg += "\n\nNote: is par " + money(got) + " ki payments darj hain jo poori raqam ke barabar hain, is liye unpaid karne ke liye ye payment entries bhi hat jayengi.";
  return appConfirm(msg, "Mark as unpaid?", { okText:"Haan, Unpaid karo", cancelText:"Nahi", type:"warning" }).then(function(ok){
    if(!ok) return;
    if(!takeAutoBackup("Sale status", true)) return;
    if(fullyCovered) t.payments = [];
    t.paid = false;
    save(); render();
    appToast("↩ Ticket dobara Unpaid ho gayi — Pending Payments mein dikhegi.");
  });
}
function openRowSheet(tr){
  closeRowSheet();
  var t = (S.tickets||[]).filter(function(x){ return x.id === tr.getAttribute("data-id"); })[0];
  if(!t) return;
  if(!tr.hasAttribute('tabindex')) tr.setAttribute('tabindex','-1');
  _rsOpener = (document.activeElement && document.activeElement !== document.body && document.activeElement.isConnected)
    ? document.activeElement : tr;
  var back = document.createElement("div");
  back.id = "rowSheetBack"; back.className = "row-sheet-back";
  back.onclick = closeRowSheet;

  var bar = document.createElement("div");
  bar.id = "rowSheetBar"; bar.className = "row-sheet-actions";
  bar.setAttribute('role','dialog'); bar.setAttribute('aria-modal','true'); bar.setAttribute('aria-label','Sale actions');
  var handle = document.createElement('div');
  handle.className = 'rsa-handle'; handle.setAttribute('aria-hidden','true');
  bar.appendChild(handle);
  var dismiss = document.createElement('button');
  dismiss.className='office-close'; dismiss.textContent='×'; dismiss.setAttribute('aria-label','Close');
  dismiss.onclick=closeRowSheet; bar.appendChild(dismiss);

  var title = document.createElement("div");
  title.className = "rsa-title";
  title.innerHTML = "<b>"+esc(t.client||"")+"</b> · "+esc(dmy(t.date))+" · Sale "+money(ticketNet(t))
    + (ticketAdj(t) ? " (adj −"+money(ticketAdj(t))+")" : "")
    + (t.detail ? " · "+esc(t.detail) : "")
    + (t.paid === false ? " · <span style='color:var(--gold); font-weight:700;'>Unpaid</span>" : "")
    + (ticketRefund(t) ? " · "+esc(refundStatusText(t)) : "");
  bar.appendChild(title);

  var btns = document.createElement("div");
  btns.className = "rsa-btns";
  bar.appendChild(btns);

  function add(label, cls, action){
    var b = document.createElement("button");
    b.type = "button";
    b.className = "btn small" + (cls ? " " + cls : "");
    b.textContent = label;
    b.onclick = function(){
      closeRowSheet();
      if(typeof action === "function"){ setTimeout(action, 40); return; }
      var src = tr.querySelector(action);
      if(src) setTimeout(function(){ src.click(); }, 40);
    };
    btns.appendChild(b);
  }
  if(t.paid === false) add("✔ Paid", "green", ".tk-toggle");
  else if(!ticketRefund(t)) add("↩ Unpaid", "", function(){ markTicketUnpaid(t); });
  add("Payment", "", function(){ receiveTicketPayment(t); });
  if(!ticketRefund(t)) add("↩ Refund", "", function(){ refundStart(t); });
  else {
    if(refundSupDue(t) > 0) add("Airline se mila", "", function(){ refundSupReceive(t); });
    if(refundCliDue(t) > 0) add("Client ko diya", "", function(){ refundCliGive(t); });
    add("✕ Refund hatao", "", function(){ refundRemove(t); });
  }
  add("Invoice", "", ".tk-inv");
  add("Edit", "", ".tk-edit");
  add("Detail", "", async function(){
    var v = await appPrompt("Khali chhod dein to purana detail rahega.\nMitana ho to sirf - likhein.", { title:"Detail (route / PNR / note)", label:"Detail", value:t.detail || "" });
    if(v === null) return;
    var txt = v.trim();
    if(txt === "-") txt = "";
    else if(!txt) return;
    if(!takeAutoBackup("Sale detail", true)) return;
    t.detail = txt;
    t.__edited = Date.now();
    save(); render();
    appToast(txt ? "✓ Detail save ho gaya." : "Detail hata diya.");
  });
  add("Date", "", ".tk-datedit");
  add("✕ Delete", "btn-del", "[data-type='ticket']");

  document.body.appendChild(back);
  document.body.appendChild(bar);
  dismiss.focus({preventScroll:true});
  placeRowSheet();
  /* Focus sheet ke andar hi rahe (Tab / Shift+Tab cycle). */
  bar.addEventListener('keydown', function(e){
    if(e.key !== 'Tab') return;
    var f = [].slice.call(bar.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
      .filter(function(x){ return !x.disabled && x.offsetParent !== null; });
    if(!f.length) return;
    var i = f.indexOf(document.activeElement);
    if(e.shiftKey && i <= 0){ e.preventDefault(); f[f.length-1].focus(); }
    else if(!e.shiftKey && (i === f.length-1 || i < 0)){ e.preventDefault(); f[0].focus(); }
  });
  /* Handle ko neeche khainche to sheet band (handle par touch-action:none). */
  (function(){
    var startY = null, dy = 0;
    handle.addEventListener('pointerdown', function(e){
      if(e.pointerType === 'mouse' && e.button !== 0) return;
      startY = e.clientY; dy = 0;
      try{ handle.setPointerCapture(e.pointerId); }catch(err){}
      bar.style.transition = 'none';
    });
    handle.addEventListener('pointermove', function(e){
      if(startY === null) return;
      dy = Math.max(0, e.clientY - startY);
      bar.style.transform = 'translateY(' + dy + 'px)';
    });
    function end(commit){
      if(startY === null) return;
      var moved = dy; startY = null; dy = 0;
      bar.style.transition = '';
      if(commit && moved > 70){ closeRowSheet(); return; }
      bar.style.transform = ''; placeRowSheet();
    }
    handle.addEventListener('pointerup', function(){ end(true); });
    handle.addEventListener('pointercancel', function(){ end(false); });
  })();
  if(window.visualViewport){
    _rsPlace = placeRowSheet;
    window.visualViewport.addEventListener("resize", _rsPlace);
    window.visualViewport.addEventListener("scroll", _rsPlace);
  }
}
/* Chhota toast — screen ke neeche se ubhar kar aata hai (app-wide) */
var _appToastTimer = null;
function appToast(msg, isErr){
  var el = document.getElementById("appToast");
  if(!el){
    el = document.createElement("div");
    el.id = "appToast";
    el.setAttribute("role","status");
    document.body.appendChild(el);
  }
  el.className = "app-toast show" + (isErr ? " err" : "") + (document.getElementById("undoToast") ? " above-undo" : "");
  el.textContent = msg;
  if(_appToastTimer) clearTimeout(_appToastTimer);
  _appToastTimer = setTimeout(function(){ el.className = "app-toast"; }, 3400);
  return el;
}
function undoBanner(){
  if(!undoInfo) return "";
  return '<div class="hint" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-top:8px;">'
       + '<span>Auto-backup: '+esc(undoInfo.label)+' — ghalti hui ho to</span>'
       + (undoInfo.canUndo ? '<button class="btn small" id="undoLast" style="flex:0 0 auto; padding:5px 10px;">↩ Undo</button>' : '<span>(backup file download hui hai)</span>')+'</div>';
}
function restoreLastSnapshot(){
  var raw = null;
  try{ raw = localStorage.getItem(SNAP_KEY); }catch(e){}
  if(!raw){ alert("Koi auto-backup nahi mila."); return; }
  if(!confirm("Undo karne se us waqt ki state wapas aayegi — uske baad ki tabdeeliyan chali jayengi.\n\nContinue?")) return;
  var o, d;
  try{
    o = JSON.parse(raw);
    d = JSON.parse(o.data);
  }catch(e){ o = null; d = null; }
  if(!d || !d.settings){ alert("Auto-backup kharab hai — downloaded backup file se restore karein."); return; }
  OfficeHistory.capture("Before undo").catch(OfficeHistory.warn);
  if(!d.settings.syncUrl && S.settings.syncUrl) d.settings.syncUrl = S.settings.syncUrl;
  if(S.settings.githubPat && !d.settings.githubPat) d.settings.githubPat = S.settings.githubPat;
  if(S.settings.githubRepo && !d.settings.githubRepo) d.settings.githubRepo = S.settings.githubRepo;
  if(!d.settings.importId && S.settings.importId) d.settings.importId = S.settings.importId;
  mergeMissingAppData(d, S);   // purane snapshot mein naye sections na hon to wo bhi bachayein
  S = d;
  ensureSettings(S);
  migrateAutoQarza();
  S.__ts = Date.now();
  _monthAgg = null;
  saveLocal();
  selectedMonth = null;
  undoInfo = null;
  try{ localStorage.removeItem(SNAP_KEY); }catch(e){}
  var _tt = document.getElementById("undoToast"); if(_tt && _tt.parentNode) _tt.parentNode.removeChild(_tt);
  render();
  if(githubSyncConfigured()) syncPush();
  alert("✓ Pichhli state wapas aa gayi" + (o && o.label ? " — " + o.label : "") + ".");
}
function csvVal(v){
  return '"' + String(v==null?"":v).replace(/"/g,'""') + '"';
}
function reportMonthList(){
  var set = {};
  Object.keys(S.months||{}).forEach(function(m){ if(/^\d{4}-\d{2}$/.test(m)) set[m]=1; });
  (S.tickets||[]).forEach(function(t){ var m=String(t.date||"").slice(0,7); if(/^\d{4}-\d{2}$/.test(m)) set[m]=1; });
  (S.draws||[]).forEach(function(d){ var m=String(d.date||"").slice(0,7); if(/^\d{4}-\d{2}$/.test(m)) set[m]=1; });
  (S.waseem||[]).forEach(function(w){ var m=String(w.date||"").slice(0,7); if(/^\d{4}-\d{2}$/.test(m)) set[m]=1; });
  (S.charityPaid||[]).forEach(function(x){ var m=String(x.date||"").slice(0,7); if(/^\d{4}-\d{2}$/.test(m)) set[m]=1; });
  return Object.keys(set).sort();
}
function reportRows(mid){
  var all = (mid === "all");
  var mids = all ? reportMonthList() : [mid];
  var rows = [];
  var period = all
    ? (mids.length ? (monthLabel(mids[0]) + " to " + monthLabel(mids[mids.length-1])) : "—")
    : monthLabel(mid);
  rows.push(["AB Travels (Travel Office Hisab) — " + (all ? "ANNUAL ACCOUNTS LEDGER" : "MONTHLY ACCOUNTS LEDGER")].map(csvVal).join(","));
  rows.push(["Period: " + period].map(csvVal).join(","));
  rows.push(["Generated: " + dmy(today())].map(csvVal).join(","));
  rows.push([""].map(csvVal).join(","));

  function sec(t){ rows.push(["=== " + t + " ==="].map(csvVal).join(",")); }
  function blank(){ rows.push([""].map(csvVal).join(",")); }
  function line(arr){ rows.push(arr.map(csvVal).join(",")); }

  // ---- Profit & Loss summary ----
  var grand = { income:0, expenses:0, net:0, charity:0, loan:0, each:0, abbu:0, comm:0 };
  sec("PROFIT & LOSS SUMMARY");
  line(["Month","Total Income","Total Expenses","Net Profit","Charity","Loan Payment","Partner A Share","Partner B Share","Father (Owner)","Waseem Commission","Status"]);
  mids.forEach(function(m){
    var c = monthCalc(m);
    grand.income += c.income; grand.expenses += c.expenses; grand.net += c.net;
    grand.charity += c.charity; grand.loan += c.loanPay; grand.each += c.each;
    grand.abbu += c.abbu; grand.comm += c.commission;
    line([monthLabel(m), c.income, c.expenses, c.net, c.charity, c.loanPay, c.each, c.each, c.abbu, c.commission,
      (c.applied ? "Applied" : (c.net <= 0 ? "Loss - no split" : "Pending"))]);
  });
  line(["TOTAL", grand.income, grand.expenses, grand.net, grand.charity, grand.loan, grand.each, grand.each, grand.abbu, grand.comm, ""]);
  blank();

  // ---- Detail sections per month ----
  mids.forEach(function(m){
    var mm = S.months[m] || {};
    var inc = (mm.incomes||[]), exp = (mm.expenses||[]);
    var tc = 0, ts = 0, tpSum = 0;
    var tk = (S.tickets||[]).filter(function(t){ return String(t.date||"").slice(0,7) === m; });
    tk.forEach(function(t){
      tc += ticketCost(t); ts += ticketNet(t);
      tpSum += ticketProfit(t);
    });
    var dw = [];
    (S.draws||[]).forEach(function(d){ if(String(d.date||"").slice(0,7) === m) dw.push({ date:d.date, label:(d.partner==="ABBU" ? "Father (Owner) withdrawal" : ("Withdrawal (" + (d.partner==="A" ? S.settings.partnerA : S.settings.partnerB) + ")")), note:d.note||"", amount:d.amount }); });
    (S.waseem||[]).forEach(function(w){ if(String(w.date||"").slice(0,7) === m) dw.push({ date:w.date, label:(w.kind==="commission" ? "Waseem commission paid" : "Waseem salary paid"), note:w.note||"", amount:w.amount }); });
    (S.charityPaid||[]).forEach(function(x){ if(String(x.date||"").slice(0,7) === m) dw.push({ date:x.date, label:"Charity (sadqa) paid", note:x.note||"", amount:x.amount }); });
    if(!((inc.length||exp.length||tk.length||dw.length))) return;

    if(inc.length || exp.length){
      sec(monthLabel(m) + " — INCOME");
      line(["","Description","Amount"]);
      var si = 0;
      inc.forEach(function(x){ si += Number(x.amount)||0; line(["", x.desc, x.amount]); });
      line(["","TOTAL INCOME", si]);
      blank();
      sec(monthLabel(m) + " — EXPENSES");
      line(["","Description","Amount"]);
      var se = 0;
      exp.forEach(function(x){ se += Number(x.amount)||0; line(["", x.desc + (x.doubleEntry ? " (possible duplicate)" : ""), x.amount]); });
      line(["","TOTAL EXPENSES", se]);
      blank();
    }

    if(tk.length){
      sec(monthLabel(m) + " — TICKET / UMRAH SALES");
      line(["Date","Kind","Client","Details","Cost","Sale","Profit","Payment","Note"]);
      var adjSum = 0;
      tk.forEach(function(t){
        var note = (t.commission ? "Waseem commission: " + t.commission : "");
        if(ticketAdj(t)){
          adjSum += ticketAdj(t);
          note += (note ? " · " : "") + "Adj " + ticketAdj(t) + " off sale " + (Number(t.sale)||0)
            + " and off cost " + (Number(t.cost)||0) + (t.prevRef ? " · previous " + t.prevRef : "");
        }
        line([dmy(t.date), (t.kind || "Ticket"), t.client||"", t.detail||"", ticketCost(t), ticketNet(t), (ticketProfitReady(t) ? ticketProfit(t) : ""),
          (t.paid === false ? "Unpaid" : "Paid"), note]);
      });
      line(["","TOTAL","","", tc, ts, tpSum, adjSum ? "Adj " + adjSum + " deducted from both cost and sale" : "", ""]);
      blank();
    }

    if(dw.length){
      sec(monthLabel(m) + " — WITHDRAWALS & OTHER PAYMENTS");
      line(["Date","Description","Note","Amount"]);
      var sw = 0;
      dw.forEach(function(d){ sw += Number(d.amount)||0; line([dmy(d.date), d.label, d.note, d.amount]); });
      line(["","TOTAL","", sw]);
      blank();
    }
  });
  return rows;
}
function downloadCsv(rows, name){
  var blob = new Blob(["\uFEFF" + rows.join("\r\n")], {type:"text/csv;charset=utf-8"});
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
function downloadReport(mid){
  mid = mid || "all";
  downloadCsv(reportRows(mid), "hisab-report-" + (mid==="all" ? "all-" + dmy(today()).replace(/\//g,"-") : mid) + ".csv");
}
function downloadReportEach(){
  var mids = reportMonthList();
  if(!mids.length){ alert("No months found yet."); return; }
  if(!confirm("Download " + mids.length + " separate Excel files (one for each month)?\n\nYour browser may ask to allow multiple downloads - choose Allow.")) return;
  mids.forEach(function(m, i){
    setTimeout(function(){ downloadCsv(reportRows(m), "hisab-" + m + ".csv"); }, i * 800);
  });
}
