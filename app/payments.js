/* ================= BAKAYA (RECEIVABLES) ================= */
function ticketPaidAmt(t){ return (t && Array.isArray(t.payments) ? t.payments : []).reduce(function(n,p){ return n + (Number(p.amount)||0); }, 0); }
/* ---------- Sale form: advance / received now (v3.24) ----------
   Client poori raqam ek dafa nahi deta — aksar kuch advance deta he aur baqi
   baad mein. Pehle sale form sirf "Paid / Unpaid" janta tha, is liye advance
   likhne ki jagah nahi thi aur baqi amount Pending Payments mein nahi aata tha.
     net   = sale - adj          (client ko dena he)
     adv   = min(net, advance)   (abhi mila hua)
     left  = net - adv           (Pending Payments mein jayega)
     paid  = left > 0 ? false : (adv > 0 ? true : status select)
   Misal: sale 66,000, advance 26,000 -> left 40,000 unpaid. */
function ticketAdvanceSplit(sale, adj, advRaw, markPaid){
  var net = Math.max(0, (Number(sale)||0) - (Number(adj)||0));
  var adv = Math.min(net, Math.max(0, Number(advRaw)||0));
  var left = Math.max(0, net - adv);
  var paid;
  if(adv <= 0) paid = !!markPaid;         // advance likha hi nahi — status jaisa he
  else if(left > 0) paid = false;         // kuch baqi he — Pending mein dikhe
  else paid = true;                       // poora aa gaya
  return { net:net, adv:adv, left:left, paid:paid };
}
/* ---------- Change sale: previous ticket adj (v3.13) ----------
   Sale price client ki price rehti he; adj usi client price se minus hota he,
   is liye client ka payable kam ho jata he. Wohi adj supplier ke naye ticket
   ke bill se bhi kam hota he, is liye profit par asar nahi padta:
     net payable    = sale - adj        (client ko dena he)
     pending        = net payable - payments
     effective cost = cost - adj        (supplier ko dena he)
     profit         = net payable - effective cost = sale - cost
   Purani ticket apni alag entry he, is liye us ka outstanding khud ba khud
   Pending Payments mein jud jata he (32,000 + 13,500 = 45,500). */
function isChangeSale(t){
  /* "Change" / "change" / " Change " — sab ek hi tarah. Kind khali ho to
     (purana data) adj ko ihtiyat se mana jata he. */
  var k = String((t && t.kind) || "").trim().toLowerCase();
  return k === "" || k === "change";
}
function ticketAdj(t){
  /* Adj sirf Change sales par lagta he. Kind badalne ya purana data aane par
     bacha hua adj kisi doosri sale ka hisaab kharab na kare. */
  if(!isChangeSale(t)) return 0;
  var sale = Math.max(0, Number(t && t.sale) || 0);
  return Math.min(sale, Math.max(0, Number(t && t.adj) || 0));
}
/* ---------- Refund / void (v3.45) ----------
   Refund sale par hi darj hota he (t.refund), nayi sale nahi banti:
     sup  = airline / supplier se wapas aane wali raqam   (cost se zyada nahi)
     cli  = client ka refund                              (client price se zyada nahi)
     recv = refund ke waqt client se mila hua (Paid sale par payments[] khali ho sakti he)
     net payable    = sale - adj - cli
     effective cost = cost - adj - sup
     profit         = sale - cost + sup - cli   (sup - cli = service charge)
   Misal: sale 50,000, cost 47,000, paid; airline 40,000 wapas, client ko 38,000
          -> profit 5,000, airline se 40,000 aana he, client ko 38,000 dena he. */
function ticketRefund(t){ return (t && t.refund && typeof t.refund === "object") ? t.refund : null; }
function payListSum(list){
  return (Array.isArray(list) ? list : []).reduce(function(n, p){ return n + (Number(p && p.amount) || 0); }, 0);
}
/* Refund se pehle client ka payable */
function ticketBilled(t){
  return Math.max(0, (Number(t && t.sale) || 0) - ticketAdj(t));
}
function ticketRefSup(t){
  var r = ticketRefund(t);
  if(!r) return 0;
  return Math.min(Math.max(0, Number(t.cost) || 0), Math.max(0, Number(r.sup) || 0));
}
function ticketRefCli(t){
  var r = ticketRefund(t);
  if(!r) return 0;
  return Math.min(ticketBilled(t), Math.max(0, Number(r.cli) || 0));
}
function ticketNet(t){
  return Math.max(0, ticketBilled(t) - ticketRefCli(t));
}
/* Client se ab tak mila hua. "Paid" sale par payments[] adhoori ho sakti he. */
function ticketReceived(t){
  var got = ticketPaidAmt(t);
  if(t && t.paid === false) return got;
  var r = ticketRefund(t);
  return Math.max(got, r ? Math.max(Number(r.recv) || 0, ticketNet(t)) : ticketBilled(t));
}
function refundSupDue(t){
  var r = ticketRefund(t);
  return r ? Math.max(0, ticketRefSup(t) - payListSum(r.supGot)) : 0;
}
function refundCliDue(t){
  var r = ticketRefund(t);
  if(!r) return 0;
  var over = Math.max(0, ticketReceived(t) - ticketNet(t));
  return Math.max(0, Math.min(ticketRefCli(t), over) - payListSum(r.cliGiven));
}
function refundOpen(t){ return refundSupDue(t) > 0 || refundCliDue(t) > 0; }
function refundStatusText(t){
  if(!ticketRefund(t)) return "";
  var s = refundSupDue(t), c = refundCliDue(t), out = [];
  if(s > 0) out.push("airline se " + money(s) + " aana he");
  if(c > 0) out.push("client ko " + money(c) + " dena he");
  return "↩ refund: " + (out.length ? out.join(" · ") : "settled");
}
/* Adj purani ticket se aata he aur sale + supplier cost dono se minus hota he,
   is liye profit par asar nahi padta — profit hamesha gross margin rehta he:
     net payable    = sale - adj        (client ko dena he)
     effective cost = cost - adj        (supplier ko dena he)
     profit         = sale - cost       (adj se bilkul azad)
   Is liye profit register ke gross Cost/Sale se seedha milta he, aur agar
   kisi wajah se adj cost se bara ho jaye to bhi totals nahee toot te.
   Misal: sale 33,000, adj 19,500, cost 30,000 -> net 13,500,
          effective cost 10,500, profit 3,000. Purani ticket ka apna profit
          apni jagah (4,000) rehta he, total 7,000. */
function ticketCost(t){
  var cost = Math.max(0, Number(t && t.cost) || 0);
  return Math.max(0, cost - ticketAdj(t) - ticketRefSup(t));
}
/* Cost ya sale 0 ho (abhi likha nahi gaya) to profit adhoora he — na row mein,
   na totals, month, dashboard ya report mein gina jata he. */
function ticketProfitReady(t){
  return (Number(t && t.cost) || 0) > 0 && (Number(t && t.sale) || 0) > 0;
}
function ticketGrossProfit(t){
  return (Number(t.sale) || 0) - (Number(t.cost) || 0);
}
function ticketProfit(t){
  if(!ticketProfitReady(t)) return 0;
  return ticketGrossProfit(t) + ticketRefSup(t) - ticketRefCli(t);
}
/* Pending ki umar: 0-7 din, 8-30 din, 30 se zyada. Tareekh na ho to purana gina jata he. */
function pendingAgeDays(dateStr, todayStr){
  if(!/^\d{4}-\d{2}-\d{2}/.test(String(dateStr || ""))) return null;
  var d = Math.floor((Date.parse(String(todayStr).slice(0,10)) - Date.parse(String(dateStr).slice(0,10))) / 86400000);
  return isFinite(d) ? Math.max(0, d) : null;
}
function pendingAging(items, todayStr){
  var out = { d7:0, d30:0, old:0 };
  (items || []).forEach(function(x){
    var amt = Number(x && x.amount) || 0;
    if(!(amt > 0)) return;
    var d = pendingAgeDays(x.date, todayStr);
    if(d !== null && d <= 7) out.d7 += amt;
    else if(d !== null && d <= 30) out.d30 += amt;
    else out.old += amt;
  });
  return out;
}
function ticketRemaining(t){
  if(t && t.paid === true) return 0;
  return Math.max(0, ticketNet(t) - ticketPaidAmt(t));
}
/* ---------- Client ka khata / statement (v3.45) ----------
   Har sale (debit), payment (credit), refund (credit), wapas diya hua refund
   (debit) aur Pending entries tareekh ke hisaab se, chalte balance ke saath.
   Balance > 0 = client ko dena he; balance < 0 = office ko client ko dena he. */
function clientKey(n){ return String(n || "").trim().toLowerCase(); }
function clientLedger(name){
  var key = clientKey(name), rows = [], seq = 0, pending = 0, refundDue = 0, open = [];
  function add(date, text, debit, credit, ord){
    rows.push({ date:String(date || ""), text:text, debit:debit || 0, credit:credit || 0, ord:ord, seq:seq++ });
  }
  (S.tickets || []).forEach(function(t){
    if(!key || clientKey(t.client) !== key) return;
    var r = ticketRefund(t);
    var label = (t.kind || "Ticket") + (t.detail ? " — " + t.detail : "");
    add(t.date, label + (ticketAdj(t) ? " (purani ticket ke adj ke baad)" : ""), ticketBilled(t), 0, 0);
    var paySum = 0;
    (Array.isArray(t.payments) ? t.payments : []).forEach(function(p){
      var a = Number(p && p.amount) || 0;
      if(!(a > 0)) return;
      paySum += a;
      add(p.date || t.date, "Payment" + (p.note ? " (" + p.note + ")" : ""), 0, a, 1);
    });
    var rest = ticketReceived(t) - paySum;
    if(rest > 0) add(t.date, "Payment (paid)", 0, rest, 1);
    if(r){
      if(ticketRefCli(t) > 0) add(r.date || t.date, "Refund — " + label, 0, ticketRefCli(t), 2);
      (Array.isArray(r.cliGiven) ? r.cliGiven : []).forEach(function(p){
        var a = Number(p && p.amount) || 0;
        if(a > 0) add(p.date || r.date || t.date, "Refund wapas diya", a, 0, 3);
      });
    }
    var rem = ticketRemaining(t), cd = refundCliDue(t);
    pending += rem; refundDue += cd;
    if(rem > 0) open.push({ date:String(t.date || ""), text:label, amount:rem });
    if(cd > 0) open.push({ date:String((r && r.date) || t.date || ""), text:"Refund — " + label, amount:-cd });
  });
  (S.receivables || []).forEach(function(rv){
    if(!key || clientKey(rv.client) !== key) return;
    var total = Number(rv.total) || 0, label = rv.note || "Pending entry", paid = 0;
    add(rv.date, label, total, 0, 0);
    (Array.isArray(rv.payments) ? rv.payments : []).forEach(function(p){
      var a = Number(p && p.amount) || 0;
      if(!(a > 0)) return;
      paid += a;
      add(p.date || rv.date, "Payment", 0, a, 1);
    });
    var rem = Math.max(0, total - paid);
    pending += rem;
    if(rem > 0) open.push({ date:String(rv.date || ""), text:label, amount:rem });
  });
  rows.sort(function(a, b){ return a.date.localeCompare(b.date) || (a.ord - b.ord) || (a.seq - b.seq); });
  var bal = 0;
  rows.forEach(function(x){ bal += x.debit - x.credit; x.bal = bal; });
  return { rows:rows, balance:bal, pending:pending, refundDue:refundDue, open:open };
}
function clientBalanceText(bal){
  if(bal > 0) return "Total baqi: " + money(bal);
  if(bal < 0) return "Aap ko wapas milna he: " + money(-bal);
  return "Koi raqam baqi nahi.";
}
/* WhatsApp ke liye: sirf khuli entries + total (poora khata print wali statement mein he) */
function clientStatementText(name, todayStr){
  var lg = clientLedger(name);
  var co = String((S.settings && S.settings.invCompany) || "AB Travels").trim();
  var L = ["Assalam-o-Alaikum " + String(name || "").trim() + ",", "", co + " — account statement (" + dmy(todayStr) + ")"];
  var max = 20;
  lg.open.slice(0, max).forEach(function(x){
    L.push("• " + (x.date ? dmy(x.date) + " — " : "") + x.text + ": "
      + (x.amount < 0 ? "refund " + money(-x.amount) + " (aap ko milna he)" : money(x.amount)));
  });
  if(lg.open.length > max) L.push("… aur " + (lg.open.length - max) + " entries");
  L.push("", clientBalanceText(lg.balance), "", "Shukriya.");
  return L.join("\n");
}
/* Payment milte hi client ko bhejne wali receipt */
function receiptText(o){
  var co = String((S.settings && S.settings.invCompany) || "AB Travels").trim();
  var L = ["Assalam-o-Alaikum " + String(o.client || "").trim() + ",", "",
           co + " ko aap ki payment mil gayi: " + money(o.amount) + (o.date ? " (" + dmy(o.date) + ")" : "") + "."];
  if(o.detail) L.push("Kis ka: " + o.detail);
  if(o.total > 0) L.push("Total: " + money(o.total) + " · ab tak mila: " + money(o.received));
  L.push(o.remaining > 0 ? "Baqi: " + money(o.remaining) : "Baqi: kuch nahi — poori payment mil gayi.");
  L.push("", "Shukriya.");
  return L.join("\n");
}
function clientStatementTable(lg){
  var n = ' style="text-align:right; white-space:nowrap;"';
  var h = '<table><tr><th>Date</th><th>Detail</th><th' + n + '>Debit</th><th' + n + '>Credit</th><th' + n + '>Balance</th></tr>';
  lg.rows.forEach(function(x){
    h += '<tr><td>' + esc(x.date ? dmy(x.date) : "—") + '</td><td>' + esc(x.text) + '</td>'
       + '<td' + n + '>' + (x.debit ? money(x.debit) : "") + '</td>'
       + '<td' + n + '>' + (x.credit ? money(x.credit) : "") + '</td>'
       + '<td' + n + '><b>' + money(x.bal) + '</b></td></tr>';
  });
  return h + '</table>';
}
function clientStatementHtml(name){
  var lg = clientLedger(name);
  var co = String((S.settings && S.settings.invCompany) || "AB Travels").trim();
  var p1 = S.settings.invPhone1 || "", p2 = S.settings.invPhone2 || "";
  return '<div style="border-bottom:2px solid var(--inv-bw-ink); padding-bottom:8px; margin-bottom:10px; display:flex; align-items:flex-end; gap:12px;">'
    + '<div style="flex:1;"><div style="font-size:19px; font-weight:700; letter-spacing:1.4px; text-transform:uppercase;">' + esc(co) + '</div>'
    + '<div style="font-size:12px; font-weight:700; letter-spacing:1.6px; margin-top:2px;">ACCOUNT STATEMENT</div></div>'
    + '<div style="text-align:right; font-size:11.5px; font-weight:700; line-height:1.5;">' + esc(p1) + (p2 ? '<br>' + esc(p2) : '') + '</div></div>'
    + '<div style="font-size:13px; margin-bottom:8px;"><b>' + up(name) + '</b> &nbsp;·&nbsp; ' + esc(dmy(today())) + '</div>'
    + clientStatementTable(lg)
    + '<div style="margin-top:10px; font-size:14px; font-weight:700; text-align:right;">' + esc(clientBalanceText(lg.balance)) + '</div>'
    + '<div style="margin-top:6px; font-size:10.5px;">Debit = client ke zimme · Credit = client se mila ya refund · Balance = baqi (minus ho to client ko wapas dena he).</div>';
}
function pendingAgeTag(dateStr){
  var d = pendingAgeDays(dateStr, today());
  if(d === null || d <= 7) return "";
  return ' <span class="pill" style="background:' + (d > 30 ? 'var(--red-bg); color:var(--red)' : 'var(--gold-bg); color:var(--gold)') + '; font-size:10.5px; padding:1px 7px;">' + d + ' din</span>';
}
function viewBakaya(){
  var mf = monthFilterCard("BAK", "Pick a month to see that month&rsquo;s pending amount (unpaid tickets + clients). <b>All months</b> shows everything pending.");
  var html = mf.html;
  /* Pending kitna purana he (v3.45) */
  var agItems = [];
  (S.tickets || []).forEach(function(x){
    if(x.paid !== false) return;
    if(mf.cur !== "all" && String(x.date || "").slice(0,7) !== mf.cur) return;
    agItems.push({ date:x.date, amount:ticketRemaining(x) });
  });
  (S.receivables || []).forEach(function(r){
    if(mf.cur !== "all" && String(r.date || "").slice(0,7) !== mf.cur) return;
    agItems.push({ date:r.date, amount:Math.max(0, (Number(r.total) || 0) - payListSum(r.payments)) });
  });
  var ag = pendingAging(agItems, today());
  if(ag.d7 + ag.d30 + ag.old > 0){
    var agBox = function(label, amt, color){
      return '<div style="flex:1 1 110px; border:1px solid var(--line); border-radius:10px; padding:8px 10px;">'
           + '<div style="font-size:11.5px; color:var(--muted);">' + label + '</div>'
           + '<div style="font-weight:700; color:' + color + ';">' + money(amt) + '</div></div>';
    };
    html += '<div class="card" style="padding-bottom:12px;"><h2>Pending kitna purana he</h2>'
          + '<div style="display:flex; gap:8px; flex-wrap:wrap;">'
          + agBox("0–7 din", ag.d7, "var(--ink)") + agBox("8–30 din", ag.d30, "var(--gold)") + agBox("30 din se zyada", ag.old, "var(--red)")
          + '</div><div class="hint">Umar sale / entry ki tareekh se gini jati he. Jo 30 din se purana he pehle wohi wasool karein.</div></div>';
  }
  var htmlX = "";
  htmlX += '<div class="card"><h2>'+esc(T("newcl"))+'</h2>';
  htmlX += '<label for="rvClient">'+esc(T("cliname"))+'</label><input id="rvClient" placeholder="Name">';
  htmlX += '<div class="row" style="margin-top:8px;"><label for="rvNote" style="width:100%;">'+esc(T("tafseel"))+'</label><input id="rvNote" placeholder="e.g. Umrah package booking"></div>';
  htmlX += '<div class="row" style="margin-top:8px;"><label for="rvPhone" style="width:100%;">Contact number / name (for reminders)</label><input id="rvPhone" type="text" inputmode="text" autocomplete="off" placeholder="03xx-xxxxxxx ya naam"></div>';
  htmlX += '<div class="row" style="margin-top:8px;"><label for="rvTotal" style="width:100%;">'+esc(T("kulraqam"))+'</label><input id="rvTotal" type="number" min="0" inputmode="decimal" placeholder="Rs"><input id="rvDate" type="date" aria-label="Entry date" value="'+today()+'" style="max-width:160px;"></div>';
  htmlX += '<button class="btn small primary" id="addRv" style="width:100%;">'+esc(T("addk"))+'</button>';
  htmlX += '</div>';
  html += htmlX;

  // Unpaid tickets — bakaya mein khud aate hain
  var unpaidT = S.tickets.filter(function(x){ return x.paid === false && ticketRemaining(x) > 0; });
  if(mf.cur!=="all") unpaidT = unpaidT.filter(function(x){ return String(x.date||"").slice(0,7) === mf.cur; });
  html += '<div class="card" data-collapse="rvunpaid"><h2>'+esc(T("unpaidtkh"))+(mf.cur==="all"?"":' — '+esc(monthLabel(mf.cur)))+'</h2>';
  html += '<div class="row" style="margin-top:0; margin-bottom:10px;"><button class="btn small" id="remindAllPending" style="flex:0 0 auto; margin-top:0;">Remind team: all pending</button><div class="hint" style="flex:1; margin:0 0 0 4px; align-self:center;">Team ko Telegram par poori pending list bhej dein.</div></div>';
  if(!unpaidT.length){
    html += '<div class="empty">'+esc(T("emptyub"))+'</div>';
  } else {
    unpaidT.forEach(function(x){
      var paid = ticketPaidAmt(x), rem = ticketRemaining(x);
      html += '<div style="border:1px solid var(--line); border-radius:12px; padding:12px; margin-bottom:10px;">';
      html += '<div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">';
      html += '<div><b>'+esc(x.client)+'</b>'+pendingAgeTag(x.date)+'<div style="font-size:13px; color:var(--muted);">'+esc(dmy(x.date||""))+' • '+esc(x.detail||"")+'</div></div>';
      var xNet = ticketNet(x), xAdj = ticketAdj(x);
      html += '<div style="text-align:right;"><div class="gld" style="font-weight:700;">'+money(rem)+'</div><div style="font-size:12px; color:var(--muted);">'+esc(T("ublbl2"))+(paid?' · Received '+money(paid)+' of '+money(xNet):' · Sale '+money(xNet))+'</div></div>';
      html += '</div>';
      if(xAdj) html += '<div class="hint" style="margin-top:5px;">⇄ Change: sale '+money(x.sale)+' − adj '+money(xAdj)+' = <b>'+money(ticketBilled(x))+'</b>'+(x.prevRef?' · previous '+esc(x.prevRef):'')+'</div>';
      if(ticketRefCli(x)) html += '<div class="hint" style="margin-top:5px;">↩ Refund: '+money(ticketBilled(x))+' − refund '+money(ticketRefCli(x))+' = <b>'+money(xNet)+'</b></div>';
      if(paid) html += '<div class="hint" style="margin-top:5px;">Partial payments: '+money(paid)+' received · '+money(rem)+' remaining</div>';
      var xPhone = clientPhoneFor(x.client, x.phone);
      if(xPhone) html += '<div style="font-size:12.5px; color:var(--muted); margin-top:6px;">'+esc(xPhone)+'</div>';
      html += '<div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;">';
      if(xPhone && /\d/.test(xPhone)){
        html += '<a class="btn small" href="tel:'+esc(xPhone)+'" style="flex:0 0 auto; margin-top:0; text-decoration:none;">Call</a>';
        html += '<button class="btn small pv-wa" data-client="'+esc(x.client)+'" data-phone="'+esc(xPhone)+'" data-amt="'+rem+'" data-date="'+esc(x.date||"")+'" style="flex:0 0 auto; margin-top:0;">WhatsApp</button>';
      }
      html += '<button class="btn small pv-remind" data-client="'+esc(x.client)+'" data-phone="'+esc(xPhone)+'" data-amt="'+rem+'" style="flex:0 0 auto; margin-top:0;">Remind team</button>';
      html += '<button class="btn small tk-pay" data-id="'+esc(x.id)+'" style="flex:0 0 auto; margin-top:0;">Payment</button>';
      html += '<button class="btn small green tk-toggle" data-id="'+esc(x.id)+'" style="flex:0 0 auto; margin-top:0;">'+esc(T("markpaid"))+'</button>';
      html += '</div>';
      html += '</div>';
    });
  }
  html += '<div class="hint">'+esc(T("ubnote"))+'</div>';
  html += '</div>';

  var recs = S.receivables.slice();
  if(mf.cur!=="all") recs = recs.filter(function(r){ return String(r.date||"").slice(0,7) === mf.cur; });

  var shownTotal = 0;
  unpaidT.forEach(function(x){ shownTotal += ticketRemaining(x); });
  recs.forEach(function(r){
    var p = 0; (r.payments||[]).forEach(function(x){ p += Number(x.amount)||0; });
    shownTotal += Math.max(0, (Number(r.total)||0) - p);
  });

  html += '<div class="card" data-collapse="rvlist"><h2>'+esc(T("baklist"))+(mf.cur==="all"?"":' — '+esc(monthLabel(mf.cur)))+'</h2>';
  if(!recs.length){
    html += abEmpty("card", esc(T("emptybak")));
  } else {
    recs.forEach(function(r){
      var paid = 0; (r.payments||[]).forEach(function(p){ paid += Number(p.amount)||0; });
      var rem = (Number(r.total)||0) - paid;
      html += '<div style="border:1px solid var(--line); border-radius:12px; padding:12px; margin-bottom:10px;">';
      html += '<div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">';
      html += '<div><b>'+esc(r.client)+'</b>'+(rem > 0 ? pendingAgeTag(r.date) : '')+'<div style="font-size:13px; color:var(--muted);">'+esc(r.date ? dmy(r.date) : "old entry (no date)")+(r.note ? " • "+esc(r.note) : "")+'</div></div>';
      html += '<div style="text-align:right;"><div class="'+(rem<=0?"pos":"gld")+'" style="font-weight:700;">'+money(rem)+'</div><div style="font-size:12px; color:var(--muted);">Total '+money(r.total)+' • Received '+money(paid)+'</div></div>';
      html += '</div>';
      if(rem > 0){
        html += '<div class="row" style="margin-top:10px;">';
        html += '<input class="rv-pay" data-id="'+esc(r.id)+'" type="number" min="0" inputmode="decimal" aria-label="Payment amount" placeholder="Payment amount">';
        html += '<input class="rv-date" data-id="'+esc(r.id)+'" type="date" value="'+today()+'" style="max-width:160px;">';
        html += '<button class="btn small green rv-paybtn" data-id="'+esc(r.id)+'" style="flex:0 0 auto; margin-top:0;">Payment received</button>';
        html += '</div>';
      } else {
        html += '<div class="ok-msg" style="margin-top:8px;">✓ Fully paid</div>';
      }
      var rPhone = clientPhoneFor(r.client, r.phone);
      if(rPhone) html += '<div style="font-size:12.5px; color:var(--muted); margin-top:6px;">'+esc(rPhone)+'</div>';
      html += '<div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;">';
      if(rPhone && /\d/.test(rPhone)){
        html += '<a class="btn small" href="tel:'+esc(rPhone)+'" style="flex:0 0 auto; margin-top:0; text-decoration:none;">Call</a>';
        html += '<button class="btn small pv-wa" data-client="'+esc(r.client)+'" data-phone="'+esc(rPhone)+'" data-amt="'+rem+'" data-date="'+esc(r.date||"")+'" style="flex:0 0 auto; margin-top:0;">WhatsApp</button>';
      }
      html += '<button class="btn small pv-remind" data-client="'+esc(r.client)+'" data-phone="'+esc(rPhone)+'" data-amt="'+rem+'" style="flex:0 0 auto; margin-top:0;">Remind team</button>';
      html += '</div>';
      html += '<button class="del" data-type="receivable" data-id="'+esc(r.id)+'" style="margin-top:8px;">Delete</button>';
      html += '</div>';
    });
  }
  html += '<div class="hint">'+(mf.cur==="all" ? esc(T("kulb")) : "Pending this month: ")+'<b>'+money(shownTotal)+'</b></div>';
  html += '</div>';

  /* Refunds — airline se aana he / client ko dena he (v3.45) */
  var refs = (S.tickets || []).filter(function(x){
    if(!refundOpen(x)) return false;
    return mf.cur === "all" || String((x.refund && x.refund.date) || x.date || "").slice(0,7) === mf.cur;
  });
  if(refs.length){
    var supSum = 0, cliSum = 0;
    refs.forEach(function(x){ supSum += refundSupDue(x); cliSum += refundCliDue(x); });
    html += '<div class="card" data-collapse="rvrefund" data-open="1"><h2>↩ Refunds'+(mf.cur==="all"?"":' — '+esc(monthLabel(mf.cur)))+'</h2>';
    html += '<div class="hint" style="margin-top:0;">Airline / supplier se aana he: <b>'+money(supSum)+'</b> · clients ko dena he: <b>'+money(cliSum)+'</b></div>';
    refs.forEach(function(x){
      var sd = refundSupDue(x), cd = refundCliDue(x), rf = x.refund;
      html += '<div style="border:1px solid var(--line); border-radius:12px; padding:12px; margin-top:10px;">'
            + '<div><b>'+esc(x.client)+'</b>'+pendingAgeTag(rf.date)
            + '<div style="font-size:13px; color:var(--muted);">Refund '+esc(dmy(rf.date||""))+' • sale '+esc(dmy(x.date||""))+(x.detail ? ' • '+esc(x.detail) : '')+'</div></div>'
            + '<div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:8px;">'
            + '<div style="flex:1 1 130px;"><div style="font-size:11.5px; color:var(--muted);">Airline se aana he</div><div style="font-weight:700;" class="'+(sd > 0 ? "gld" : "pos")+'">'+(sd > 0 ? money(sd) : "✓ mil gaya")+'</div>'
            + '<div style="font-size:11.5px; color:var(--muted);">'+money(ticketRefSup(x))+' mein se '+money(payListSum(rf.supGot))+' mila</div></div>'
            + '<div style="flex:1 1 130px;"><div style="font-size:11.5px; color:var(--muted);">Client ko dena he</div><div style="font-weight:700;" class="'+(cd > 0 ? "neg" : "pos")+'">'+(cd > 0 ? money(cd) : "✓ kuch nahi")+'</div>'
            + '<div style="font-size:11.5px; color:var(--muted);">refund '+money(ticketRefCli(x))+' · diya '+money(payListSum(rf.cliGiven))+'</div></div>'
            + '</div><div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;">'
            + (sd > 0 ? '<button class="btn small rf-sup" data-id="'+esc(x.id)+'" style="flex:0 0 auto; margin-top:0;">Airline se mila</button>' : '')
            + (cd > 0 ? '<button class="btn small rf-cli" data-id="'+esc(x.id)+'" style="flex:0 0 auto; margin-top:0;">Client ko diya</button>' : '')
            + '</div></div>';
    });
    html += '<div class="hint">Refund darj karna: Sales register → row par tap → ↩ Refund.</div></div>';
  }
  return html;
}
