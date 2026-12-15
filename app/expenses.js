/* ================= DAY-TO-DAY EXPENSES TAB ================= */
function viewExpenses(){
  var mid = selectedMonth;
  if(!mid){
    var cur = today().slice(0,7);
    mid = Object.keys(S.months).sort().filter(function(m){ return m <= cur; }).pop() || cur;
  }
  if(!S.months[mid]) S.months[mid] = { incomes:[], expenses:[], applied:false };
  selectedMonth = mid;
  var list = (S.months[mid].expenses||[]);
  var tot = list.reduce(function(a,x){ return a + (Number(x.amount)||0); }, 0);
  var opts = monthOptions();
  var html = "";
  html += '<div class="card inv-form"><h2>Day-to-day Expenses</h2>';
  html += '<div class="hint" style="margin-top:0;">Rozana kharche yahan turant add karein — ye Monthly Accounts ke hisaab mein khud shamil ho jayenge.</div>';
  html += '<div class="row" style="margin-top:8px;"><div><label for="expTabSel">Month</label><select id="expTabSel">'+opts+'</select></div>'
        + '<div><label for="expTabDate">Date</label><input type="date" id="expTabDate" value="'+today()+'"></div></div>';
  html += '<div class="row" style="margin-top:8px;"><div><label for="expTabDesc">Description</label><input id="expTabDesc" placeholder="e.g. Lunch, taxi, tea" autocomplete="off"></div>'
        + '<div><label for="expTabAmt">Amount (Rs)</label><input type="number" id="expTabAmt" min="0" inputmode="decimal" placeholder="Amount"></div></div>';
  html += '<button class="btn primary" id="expTabAdd" style="margin-top:8px;">Add Expense</button>';
  html += '<div class="hint" id="expTabStatus" style="color:var(--green);"></div>';
  html += '</div>';
  html += '<div class="card" data-collapse="explist"><h2>'+esc(monthLabel(mid))+' ki expenses</h2>';
  if(list.length){
    html += '<div class="grid2"><div class="stat"><div class="t">'+list.length+' kharchay</div><div class="v">'+list.length+'</div></div>'
          + '<div class="stat"><div class="t">Total</div><div class="v neg">'+money(tot)+'</div></div></div>';
    html += '<table style="margin-top:10px;"><tr><th>Date</th><th>Description</th><th>Amount</th><th></th></tr>';
    list.slice().sort(function(a,b){ return (b.added||"").localeCompare(a.added||""); }).forEach(function(x){
      var index = list.indexOf(x);
      html += '<tr data-expense="'+index+'"><td>'+esc(x.added||"—")+'</td><td>'+esc(x.desc)+'</td><td class="neg">'+money(x.amount)+'</td><td><button class="btn small office-exp" aria-label="Expense actions">•••</button><button class="del" aria-label="Delete expense" data-type="expense" data-i="'+index+'">✕</button></td></tr>';
    });
    html += '</table>';
  } else {
    html += '<div class="empty">Is mahine koi kharcha add nahi hua.</div>';
  }
  html += '</div>';
  return html;
}
