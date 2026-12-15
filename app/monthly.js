/* ================= MONTHLY ================= */
var selectedMonth = null;
function monthOptions(){
  var mids = Object.keys(S.months).sort();
  var now = new Date();
  var current = now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0");
  if(mids.indexOf(current) === -1) mids.push(current);
  mids.sort();
  if(!selectedMonth) selectedMonth = mids[mids.length-1];
  if(mids.indexOf(selectedMonth) === -1) selectedMonth = mids[mids.length-1];
  return mids.map(function(m){ return '<option value="'+m+'"'+(m===selectedMonth?" selected":"")+'>'+monthLabel(m)+'</option>'; }).join("");
}
function viewMonth(){
  var opts = monthOptions();            // pehle selected month tay karein
  var mid = selectedMonth, m = S.months[mid] || {incomes:[], expenses:[]}, c = monthCalc(mid), st = S.settings;
  var html = "";
  html += '<div class="card"><div class="monthbar"><select id="monthSel" aria-label="Month">'+opts+'</select>'
        + '<button class="btn small primary" id="addMonth">'+esc(T("newmonth"))+'</button>'
        + '<button class="btn btn-del" id="delMonth">Delete month</button></div>';
  html += '<div class="grid2">'
        + '<div class="stat"><div class="t">'+esc(T("kulkam"))+'</div><div class="v pos">'+money(c.income)+'</div></div>'
        + '<div class="stat"><div class="t">'+esc(T("kulkh"))+'</div><div class="v neg">'+money(c.expenses)+'</div></div>'
        + '<div class="stat" style="grid-column:1/-1;"><div class="t">'+esc(T("tkpl"))+'</div><div class="v '+(c.ticketProfit>=0?"pos":"neg")+'">'+money(c.ticketProfit)+'</div></div>'
        + '</div></div>';

  html += '<div class="card"><h2>'+esc(T("kamai"))+'</h2>';
  html += '<div class="hint" style="margin-top:0;">'+esc(T("incomehint"))+'</div>';
  html += '<div class="row"><input id="inDesc" aria-label="Income description" placeholder="'+esc(T("indesc"))+'"><input id="inAmt" type="number" min="0" inputmode="decimal" aria-label="Income amount (Rs)" placeholder="Amount"><button class="btn small green" id="addIncome" style="flex:0 0 auto; margin-top:0;">'+esc(T("jamak"))+'</button></div>';
  if((m.incomes||[]).length){
    html += '<table><tr><th>Description</th><th>Amount</th><th></th></tr>';
    m.incomes.forEach(function(x,i){
      html += '<tr><td>'+esc(x.desc)+'</td><td class="pos">'+money(x.amount)+'</td><td><button class="del" data-type="income" data-i="'+i+'">✕</button></td></tr>';
    });
    html += '</table>';
  } else html += '<div class="empty">No income added for this month.</div>';
  html += '</div>';

  html += '<div class="card"><h2>'+esc(T("kharcha"))+'</h2><button class="btn small primary" id="fixBtn" style="width:100%; margin-top:2px;">'+esc(T("fixbtn"))+'</button>';
  html += '<div class="row"><input id="exDesc" aria-label="Expense description" placeholder="'+esc(T("exdesc"))+'"><input id="exAmt" type="number" min="0" inputmode="decimal" aria-label="Expense amount (Rs)" placeholder="Amount"><button class="btn small" id="addExpense" style="flex:0 0 auto; margin-top:0; background:var(--red); color:#fff;">'+esc(T("jamak"))+'</button></div>';
  if((m.expenses||[]).length){
    html += '<table><tr><th>Description</th><th>Amount</th><th></th></tr>';
    m.expenses.forEach(function(x,i){
      html += '<tr><td>'+esc(x.desc)+(x.doubleEntry?' <span class="pill pending">⚠ possible duplicate</span>':'')+'</td><td class="neg">'+money(x.amount)+'</td><td>'+(x.doubleEntry?'<button class="del" data-unflag="'+i+'" style="background:var(--green-bg); color:var(--green); margin-right:4px;" title="OK — remove this flag (expense stays)">✓</button>':'')+'<button class="del" data-type="expense" data-i="'+i+'">✕</button></td></tr>';
    });
    html += '</table>';
  } else html += '<div class="empty">No expenses added for this month.</div>';
  html += '</div>';

  html += '<div class="card"><h2>Breakdown (Automatic)</h2>';
  html += '<table>';
  html += '<tr><td>Net profit (after expenses, Father withdrawal &amp; commission)</td><td class="'+(c.net>=0?"pos":"neg")+'"><b>'+money(c.net)+'</b></td></tr>';
  html += '<tr><td>This month&rsquo;s ticket profit (included in income)</td><td class="'+(c.ticketProfit>=0?"pos":"neg")+'">'+money(c.ticketProfit)+'</td></tr>';
  html += '<tr><td>Father (Owner) withdrawal (deducted from profit)</td><td class="neg">'+money(c.abbu)+'</td></tr>';
  html += (c.commission ? '<tr><td>Waseem commission (deducted from profit)</td><td class="neg">'+money(c.commission)+'</td></tr>' : '');
  var chPaid = charityPaidSum(mid);
  var chCarry = charityCarry(mid);
  var chBaqi = c.charity - chPaid + chCarry;
  html += '<tr><td>Charity ('+c.charityRate+'%) &mdash; accrued</td><td class="gld">'+money(c.charity)+'</td></tr>';
  if(c.charity > 0 || chPaid > 0 || chCarry !== 0){
    html += '<tr><td>Charity paid</td><td class="neg">'+money(chPaid)+'</td></tr>';
    if(chCarry !== 0) html += '<tr><td>Previous month&rsquo;s excess / shortfall (carry)</td><td class="'+(chCarry<0?"neg":"gld")+'">'+money(chCarry)+'</td></tr>';
    html += '<tr><td><b>Charity remaining</b></td><td class="'+(chBaqi>0?"gld":"pos")+'"><b>'+money(chBaqi)+'</b></td></tr>';
  }
  html += '<tr><td>Loan payment ('+c.loanRate+'% after charity)</td><td class="blu">'+money(c.loanPay)+'</td></tr>';
  html += '<tr><td>'+esc(st.partnerA)+'&rsquo;s share (half of the remainder)</td><td class="pos">'+money(c.each)+'</td></tr>';
  html += '<tr><td>'+esc(st.partnerB)+'&rsquo;s share (half of the remainder)</td><td class="pos">'+money(c.each)+'</td></tr>';
  html += '</table>';
  html += '<div class="hint" style="margin-top:6px;">Charity, loan and partner shares are calculated on <b>net profit</b> — after all expenses, Father withdrawal and commission. Adding an expense reduces them automatically.</div>';
  if(c.applied){
    var ai = c.appliedInfo||{};
    html += '<div class="ok-msg">✓ This month was applied on '+esc(dmy(ai.date||""))+'. Loan reduced by '+money(ai.loan||0)+', each partner received '+money(ai.each||0)+', charity '+money(ai.charity||0)+'.</div>';
    html += '<div class="hint">Expense changes are re-applied automatically. If you correct this month&rsquo;s sales, press &ldquo;Re-apply split&rdquo; below to split again with the new figures.</div>';
  } else {
    html += '<div class="hint">When the month ends (as soon as a new month starts), profit is split automatically — charity, loan and partners&rsquo; shares.</div>';
  }
  html += '</div>';

  // Is mahine ke nisab (%) — per-month override
  html += '<div class="card"><h2>This month&rsquo;s rates (split %)</h2>';
  html += '<div class="hint" style="margin-top:0;">Leave blank to use the rates from Settings (charity '+st.charityRate+'%, loan '+st.loanRate+'%). If some months use a different split (e.g. <b>50% loan, 25%-25% partners</b>), enter <b>Charity %</b> and <b>Loan %</b> here — whatever remains is split equally between the partners.</div>';
  html += '<div class="row"><div><label for="mCharity">Charity %</label><input id="mCharity" type="number" min="0" max="100" step="0.5" inputmode="decimal" placeholder="'+esc(st.charityRate)+'" value="'+(m.charityRate===undefined||m.charityRate===null?"":esc(m.charityRate))+'"></div>'
        + '<div><label for="mLoan">Loan %</label><input id="mLoan" type="number" min="0" max="100" step="1" inputmode="decimal" placeholder="'+esc(st.loanRate)+'" value="'+(m.loanRate===undefined||m.loanRate===null?"":esc(m.loanRate))+'"></div></div>';
  html += '<button class="btn small primary" id="saveMRates" style="margin-top:8px; width:100%;">Save this month&rsquo;s rates</button>';
  if(c.applied){
    html += '<button class="btn small" id="reapplyMonthBtn" style="margin-top:8px; width:100%; background:var(--gold); color:#fff;">Re-apply split with new rates</button>';
  } else if(c.net > 0){
    /* Mahina abhi taqseem nahi hua (naya mahina / purana data) — yahan se bhi
       ek tap par taqseem ho sake; pehle ye button sirf code mein tha. */
    html += '<button class="btn small" id="applyMonth" style="margin-top:8px; width:100%; background:var(--green); color:#fff;">Split this month now</button>';
  }
  html += '</div>';

  // Kharche ka mahina — check aur shift
  var allMids = Object.keys(S.months).sort();
  html += '<div class="card"><h2>Expense month — check / move</h2>';
  html += '<div class="hint" style="margin-top:0;">A new import always puts expenses into the month of the imported file (the sheet&rsquo;s date column is ignored). If expenses from an older import landed in the wrong month, move them here.</div>';
  html += '<table>';
  allMids.forEach(function(x){
    var ex = (S.months[x].expenses||[]);
    var tot = ex.reduce(function(a,b){ return a + (Number(b.amount)||0); }, 0);
    html += '<tr><td>'+monthLabel(x)+'</td><td class="neg">'+ex.length+' expenses</td><td class="neg">'+money(tot)+'</td></tr>';
  });
  html += '</table>';
  html += '<div class="row" style="margin-top:8px;">'
        + '<select id="expFrom" aria-label="Move expenses from month">'+allMids.map(function(x){ return '<option value="'+x+'"'+(x===mid?" selected":"")+'>'+monthLabel(x)+' — from</option>'; }).join("")+'</select>'
        + '<select id="expTo" aria-label="Move expenses to month">'+allMids.map(function(x){ return '<option value="'+x+'">'+monthLabel(x)+' — to</option>'; }).join("")+'</select>'
        + '</div>';
  html += '<button class="btn small" id="expShift" style="width:100%;">Move all expenses</button>';
  html += '</div>';
  return html;
}
