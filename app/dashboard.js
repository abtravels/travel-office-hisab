/* ================= DASHBOARD ================= */
function partnerBalances(){
  var earned = {A:0, B:0}, drawn = {A:0, B:0};
  Object.keys(S.months).forEach(function(mid){
    var c = monthCalc(mid);
    if(c.applied){ earned.A += c.each; earned.B += c.each; }
  });
  S.draws.forEach(function(d){
    if(d.partner === "A" || d.partner === "B") drawn[d.partner] += Number(d.amount) || 0;
  });
  return { earned:earned, drawn:drawn,
           balA: earned.A - drawn.A, balB: earned.B - drawn.B };
}
function totals(){
  var charity=0, loanPaid=0, monthsApplied=0;
  Object.keys(S.months).forEach(function(mid){
    var c = monthCalc(mid);
    if(c.applied){ charity += c.charity; loanPaid += c.loanPay; monthsApplied++; }
  });
  var bakaya = 0;
  S.tickets.forEach(function(t){
    if(t.paid === false){
      var tkPaid = 0;
      (t.payments||[]).forEach(function(p){ tkPaid += Number(p.amount)||0; });
      bakaya += Math.max(0, ticketNet(t) - tkPaid);
    }
  });
  S.receivables.forEach(function(r){
    var paid=0; (r.payments||[]).forEach(function(p){ paid+=Number(p.amount)||0; });
    bakaya += Math.max(0, (Number(r.total)||0) - paid);
  });
  var chP = 0;
  (S.charityPaid||[]).forEach(function(x){ chP += Number(x.amount)||0; });
  /* Har mahine ka accrued (pending bhi) — taake "All months" remaining per-month
     hisaab se match kare; carry khud isi farq mein aa jata hai. */
  var chAccruedAll = 0;
  Object.keys(S.months).forEach(function(mid){ chAccruedAll += Number(monthCalc(mid).charity)||0; });
  var qzP = 0;
  (S.qarzaPaid||[]).forEach(function(x){ qzP += Number(x.amount)||0; });
  return { charity:charity, loanPaid:loanPaid, monthsApplied:monthsApplied, bakaya:bakaya,
           charityPaid:chP, charityBaqi:chAccruedAll - chP, qzPaid:qzP,
           abbuTotal:(function(){ var a=0; S.draws.forEach(function(d){ if(d.partner==="ABBU") a += Number(d.amount)||0; }); return a; })(),
           waseemDena:(function(){
             var k = 0;
             S.tickets.forEach(function(t){ k += Number(t.commission)||0; });
             (S.waseem||[]).forEach(function(w){ if(w.kind === "commission") k -= Number(w.amount)||0; });
             return Math.max(0, k);
           })() };
}
var AYAT = [
  { ar:"وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا ۞ وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ",
    tr:"And whoever fears Allah — He will make for him a way out, and provide for him from where he does not expect.",
    ur:"اور جو اللہ سے ڈرے، اللہ اس کے لیے نکلنے کا راستہ بنا دیتا ہے اور اسے ایسی جگہ سے رزق دیتا ہے جہاں سے اسے گمان بھی نہ ہو۔",
    ref:"At-Talaq 65:2–3" },
  { ar:"فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۞ إِنَّ مَعَ الْعُسْرِ يُسْرًا",
    tr:"For indeed, with hardship comes ease. Indeed, with hardship comes ease.",
    ur:"پس بے شک مشکل کے ساتھ آسانی ہے، بے شک مشکل کے ساتھ آسانی ہے۔",
    ref:"Ash-Sharh 94:5–6" },
  { ar:"فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ",
    tr:"So remember Me; I will remember you. And be grateful to Me and do not deny Me.",
    ur:"پس تم مجھے یاد کرو، میں تمہیں یاد رکھوں گا، اور میرا شکر کرو اور ناشکری نہ کرو۔",
    ref:"Al-Baqarah 2:152" },
  { ar:"لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ",
    tr:"If you are grateful, I will surely increase you in favour.",
    ur:"اگر تم شکر کرو گے تو میں تمہیں اور زیادہ دوں گا۔",
    ref:"Ibrahim 14:7" },
  { ar:"قُل لَّن يُصِيبَنَا إِلَّا مَا كَتَبَ اللَّهُ لَنَا",
    tr:"Say: never will we be struck except by what Allah has decreed for us.",
    ur:"کہہ دو: ہمیں کبھی کوئی تکلیف نہیں پہنچ سکتی مگر جو اللہ نے ہمارے لیے لکھ دی ہو۔",
    ref:"At-Tawbah 9:51" },
  { ar:"إِنَّ اللَّهَ لَا يُغَيِّرُ مَا بِقَوْمٍ حَتَّىٰ يُغَيِّرُوا مَا بِأَنفُسِهِمْ",
    tr:"Indeed, Allah will not change the condition of a people until they change what is in themselves.",
    ur:"بے شک اللہ کسی قوم کی حالت نہیں بدلتا جب تک وہ خود اپنی حالت نہ بدلیں۔",
    ref:"Ar-Ra'd 13:11" },
  { ar:"حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ",
    tr:"Allah is sufficient for us, and He is the best Disposer of affairs.",
    ur:"اللہ ہمیں کافی ہے اور وہی بہترین کارساز ہے۔",
    ref:"Al-Imran 3:173" },
  { ar:"وَالَّذِينَ جَاهَدُوا فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا",
    tr:"And those who strive for Us — We will surely guide them to Our ways.",
    ur:"اور جو لوگ ہماری راہ میں جدوجہد کرتے ہیں، ہم انہیں اپنے راستے ضرور دکھائیں گے۔",
    ref:"Al-Ankabut 29:69" }
];
function ayatPick(){
  var idx = Number(S.settings.ayatIdx);
  if(!(idx >= 0 && idx < AYAT.length)) idx = Math.floor(Date.now()/86400000) % AYAT.length;
  return AYAT[idx];
}
function applyAyat(){
  var a = ayatPick();
  var ar = document.querySelector(".ayat-head .ar");
  var tr = document.querySelector(".ayat-head .tr");
  var ur = document.querySelector(".ayat-head .ur");
  if(ar) ar.textContent = a.ar;
  if(tr) tr.textContent = "\u201c" + a.tr + "\u201d \u2014 " + a.ref;
  if(ur) ur.textContent = a.ur || "";
}
/* Theme har device ka apna (v3.29) — mobile OLED, PC day. localStorage "ab_theme"
   GitHub sync mein nahi jata. Pehli dafa purani synced setting default banti he. */
var THEME_KEY = "ab_theme";
function themeMode(){
  var t = "";
  try{ t = localStorage.getItem(THEME_KEY) || ""; }catch(e){}
  if(t === "dark" || t === "oled" || t === "light") return t;
  /* Pehli dafa: jo theme abhi dikh raha he wahi is device par pin — baad mein
     doosre device ki synced setting is device ko nahi badlegi. */
  t = S.settings.theme;
  if(!(t === "dark" || t === "oled" || t === "light")) t = "oled"; // default theme
  try{ localStorage.setItem(THEME_KEY, t); }catch(e){}
  return t;
}
function themeSet(m){
  try{ localStorage.setItem(THEME_KEY, m); }catch(e){}
  applyTheme(); render();
}
function themeDark(){
  return themeMode() !== "light";
}
function applyTheme(){
  var mode = themeMode();
  var dark = mode !== "light";
  if(document.documentElement && document.documentElement.setAttribute) document.documentElement.setAttribute("data-theme", mode);
  document.body.classList.toggle("dark", dark);
  document.body.classList.toggle("oled", mode === "oled");
  var b = document.getElementById("themeBtn");
  if(b){
    var next = mode === "light" ? "dark" : (mode === "dark" ? "oled" : "light");
    var ic = mode === "light" ? "i-moon" : (mode === "dark" ? "i-contrast" : "i-sun");
    b.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#' + ic + '"></use></svg>';
    b.title = "Theme: " + mode.toUpperCase() + " — tap for " + next.toUpperCase();
    b.setAttribute("aria-label", b.title);
  }
}
function ayatCard(){
  var a = ayatPick();
  return '<div class="card ayat">'
    + '<div class="ar" dir="rtl" lang="ar">'+esc(a.ar)+'</div>'
    + '<div class="tr">&ldquo;'+esc(a.tr)+'&rdquo; &mdash; '+esc(a.ref)+'</div>'
    + (a.ur ? '<div class="ur" dir="rtl" lang="ur">'+esc(a.ur)+'</div>' : '')
    + '</div>';
}
/* ---------- Monthly profit trend (v3.30) ----------
   dataviz method ka order follow kiya: pehle FORM (trend over time ->
   single-series line), phir COLOR job (ek hue), phir palette VALIDATE
   (skill ka validate_palette.js teeno themes par ALL CHECKS PASS).
   Specs: line 2px round, end-dot r4.5 + 2px surface ring, gridlines
   hairline solid, area wash ~10%, labels sirf endpoint aur extreme par.
   Single series he is liye legend box nahi — title hi bata deta he.
   Neeche wali table barqarar he: wahi accessible data source he. */
function trendShortMoney(v){
  var a = Math.abs(Number(v)||0), s = (Number(v)||0) < 0 ? "\u2212" : "";
  if(a >= 10000000) return s + (a/10000000).toFixed(a % 10000000 ? 1 : 0) + "cr";
  if(a >= 100000)   return s + (a/100000).toFixed(a % 100000 ? 1 : 0) + "L";
  if(a >= 1000)     return s + Math.round(a/1000) + "k";
  return s + Math.round(a);
}
function profitTrendSVG(mids){
  if(!mids || mids.length < 2) return "";
  var pts = mids.map(function(mid){ return { mid:mid, label:monthLabel(mid), v:monthCalc(mid).net }; });
  var W = 640, H = 190, L = 48, R = 20, T = 16, B = 30;
  var iw = W - L - R, ih = H - T - B;
  var vals = pts.map(function(p){ return p.v; });
  var hi = Math.max.apply(null, vals.concat([0]));
  var lo = Math.min.apply(null, vals.concat([0]));
  if(hi === lo){ hi += 1; lo -= 1; }
  /* nice round bounds taake axis labels saaf parhein */
  var span = hi - lo;
  var step = Math.pow(10, Math.floor(Math.log(span)/Math.LN10));
  if(span/step < 2) step /= 5; else if(span/step < 5) step /= 2;
  lo = Math.floor(lo/step)*step;
  hi = Math.ceil(hi/step)*step;
  if(hi === lo) hi = lo + step;
  var X = function(i){ return L + iw * i / (pts.length - 1); };
  var Y = function(v){ return T + ih * (hi - v) / (hi - lo); };
  var zeroY = Y(0);

  var g = [];
  /* gridlines: hairline, solid, recessive — zero line bhi isi family ki */
  for(var t = lo; t <= hi + step/2; t += step){
    var gy = Y(t);
    g.push('<line x1="'+L+'" y1="'+gy.toFixed(1)+'" x2="'+(W-R)+'" y2="'+gy.toFixed(1)+'" stroke="var(--line)" stroke-width="1"/>');
    g.push('<text x="'+(L-8)+'" y="'+(gy+3.5).toFixed(1)+'" text-anchor="end" font-size="10" fill="var(--muted)">'+esc(trendShortMoney(t))+'</text>');
  }
  /* area wash — series hue ~10% */
  var area = "M " + X(0).toFixed(1) + " " + zeroY.toFixed(1);
  pts.forEach(function(p,i){ area += " L " + X(i).toFixed(1) + " " + Y(p.v).toFixed(1); });
  area += " L " + X(pts.length-1).toFixed(1) + " " + zeroY.toFixed(1) + " Z";
  g.push('<path d="'+area+'" fill="var(--trend-series)" opacity="0.10"/>');
  /* line */
  var d = pts.map(function(p,i){ return (i?"L":"M") + " " + X(i).toFixed(1) + " " + Y(p.v).toFixed(1); }).join(" ");
  g.push('<path d="'+d+'" fill="none" stroke="var(--trend-series)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>');
  /* dots: surface ring 2px, chhote months par sab, warna sirf ahem */
  var last = pts.length - 1;
  var maxI = vals.indexOf(Math.max.apply(null, vals));
  var minI = vals.indexOf(Math.min.apply(null, vals));
  pts.forEach(function(p,i){
    var show = pts.length <= 14 || i === last || i === maxI || i === minI;
    if(!show) return;
    g.push('<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(p.v).toFixed(1)+'" r="4.5" fill="var(--trend-series)" stroke="var(--card)" stroke-width="2"><title>'+esc(p.label)+": "+esc(money(p.v))+'</title></circle>');
  });
  /* direct labels: sirf endpoint + extreme (har point par number nahi) */
  function lab(i, dy){
    var p = pts[i], anchor = i === last ? "end" : (i === 0 ? "start" : "middle");
    var lx = i === last ? X(i) - 2 : (i === 0 ? X(i) + 2 : X(i));
    return '<text x="'+lx.toFixed(1)+'" y="'+(Y(p.v)+dy).toFixed(1)+'" text-anchor="'+anchor+'" font-size="10.5" font-weight="700" fill="var(--ink)">'+esc(trendShortMoney(p.v))+'</text>';
  }
  g.push(lab(last, pts[last].v >= 0 ? -9 : 15));
  if(maxI !== last) g.push(lab(maxI, -9));
  if(minI !== last && minI !== maxI) g.push(lab(minI, 15));
  /* x labels — bheed ho to har nth; "Nov 26" jaisa chhota roop */
  var every = Math.ceil(pts.length / 8);
  pts.forEach(function(p,i){
    if(i % every !== 0 && i !== last) return;
    var anchor = i === 0 ? "start" : (i === last ? "end" : "middle");
    var parts = String(p.label).split(" ");
    var short = (parts[0]||"").slice(0,3) + " " + String(parts[1]||"").slice(-2);
    g.push('<text x="'+X(i).toFixed(1)+'" y="'+(H-8)+'" text-anchor="'+anchor+'" font-size="10" fill="var(--muted)">'+esc(short)+'</text>');
  });
  /* Selection marker (tap/drag par JS bharta he) — shuru mein chhupa rehta he.
     Circles nahi (trend_checks ek circle per month ginta he). */
  g.push('<g class="trend-cursor" opacity="0" aria-hidden="true">'
    + '<line x1="'+X(0).toFixed(1)+'" x2="'+X(0).toFixed(1)+'" y1="'+T+'" y2="'+(H-B)+'" stroke="var(--muted)" stroke-width="1"/>'
    + '<text class="trend-cursor-t" x="'+X(0).toFixed(1)+'" y="'+(T+12)+'" text-anchor="middle" font-size="11" font-weight="600" fill="var(--ink)"></text>'
    + '</g>');
  var first = pts[0], end = pts[last];
  var desc = "Net profit " + first.label + " " + money(first.v) + " se " + end.label + " " + money(end.v) + " tak.";
  var dataPts = pts.map(function(p, i){
    return { x: Math.round(X(i) * 10) / 10, label: p.label, value: money(p.v) };
  });
  return '<div class="trend-wrap">'
    + '<svg viewBox="0 0 '+W+' '+H+'" width="100%" height="auto" role="img" tabindex="0" aria-label="'+esc(desc)+'" data-points="'+esc(JSON.stringify(dataPts))+'" preserveAspectRatio="xMidYMid meet">'
    + '<title>Net profit per month</title><desc>'+esc(desc)+'</desc>'
    + g.join("") + '</svg>'
    + '<span class="trend-live" role="status"></span></div>';
}
/* Chart par tap / drag (ya ← →) se mahina chunein — us month ki net value cursor ke sath.
   Table neeche pehle se har month ki value text mein deti he (keyboard/screen-reader alternative). */
function trendBind(root){
  if(!root || !root.querySelectorAll) return;
  var svgs = root.querySelectorAll('.trend-wrap svg[data-points]');
  for(var s = 0; s < svgs.length; s++){
    (function(svg){
      if(svg.getAttribute('data-bound')) return;
      svg.setAttribute('data-bound', '1');
      var pts = [];
      try{ pts = JSON.parse(svg.getAttribute('data-points')) || []; }catch(e){ pts = []; }
      if(!pts.length) return;
      var wrap = svg.parentNode;
      var cursor = svg.querySelector('.trend-cursor');
      var line = cursor && cursor.querySelector('line');
      var label = cursor && cursor.querySelector('text');
      var live = wrap && wrap.querySelector('.trend-live');
      var cur = -1;
      function show(i){
        i = Math.max(0, Math.min(pts.length - 1, i));
        if(i === cur) return;
        cur = i;
        var p = pts[i];
        cursor.setAttribute('opacity', '1');
        line.setAttribute('x1', p.x); line.setAttribute('x2', p.x);
        label.setAttribute('x', Math.max(48, Math.min(592, p.x)));
        label.textContent = p.label + ' · ' + p.value;
        if(live) live.textContent = p.label + ': ' + p.value;
      }
      function idxAt(clientX){
        var r = svg.getBoundingClientRect();
        if(!r.width) return cur < 0 ? pts.length - 1 : cur;
        var vbX = (clientX - r.left) / r.width * 640;
        var best = 0, bd = Infinity;
        for(var k = 0; k < pts.length; k++){
          var d = Math.abs(pts[k].x - vbX);
          if(d < bd){ bd = d; best = k; }
        }
        return best;
      }
      var down = false;
      svg.style.touchAction = 'pan-y';
      svg.addEventListener('pointerdown', function(e){
        down = true;
        try{ svg.setPointerCapture(e.pointerId); }catch(err){}
        show(idxAt(e.clientX));
      });
      svg.addEventListener('pointermove', function(e){
        if(down) show(idxAt(e.clientX));
      });
      function up(){ down = false; }
      svg.addEventListener('pointerup', up);
      svg.addEventListener('pointercancel', up);
      svg.addEventListener('keydown', function(e){
        if(e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        if(cur < 0) cur = pts.length - 1;
        show(cur + (e.key === 'ArrowRight' ? 1 : -1));
      });
    })(svgs[s]);
  }
}
/* ---------- Kamai kahan se (v3.35) ----------
   Sale type ke hisaab se profit, sab se achhe clients, aur wo sales jin par
   profit nahi nikla — taake nazar aaye paisa kahan ban raha he aur kahan chhoot raha he.
   Numbers .grid2/.stat mein hain, is liye "Show totals" passcode ke peeche rehte hain. */
function revenueInsights(mid){
  var list = (S.tickets || []).filter(function(t){ return mid === "all" || String(t.date || "").slice(0, 7) === mid; });
  var byKind = {}, byClient = {}, noProfit = 0, lowMargin = 0, unpaid = 0, done = 0, profit = 0, sale = 0;
  list.forEach(function(t){
    var k = String(t.kind || "Ticket").trim() || "Ticket";
    var b = byKind[k] || (byKind[k] = { kind:k, n:0, sale:0, profit:0 });
    b.n++;
    if(!ticketProfitReady(t)){ noProfit++; return; }
    var p = ticketProfit(t), s = Number(t.sale) || 0;
    b.sale += s; b.profit += p;
    done++; profit += p; sale += s;
    if(s > 0 && p / s < 0.02) lowMargin++;
    var cn = String(t.client || "").trim();
    if(cn){
      var c = byClient[cn.toLowerCase()] || (byClient[cn.toLowerCase()] = { name:cn, n:0, profit:0 });
      c.n++; c.profit += p;
    }
  });
  list.forEach(function(t){ if(t.paid === false) unpaid += ticketRemaining(t); });
  return {
    count: list.length, done: done, profit: profit, sale: sale,
    avg: done ? Math.round(profit / done) : 0,
    margin: sale > 0 ? (profit / sale) * 100 : 0,
    kinds: Object.keys(byKind).map(function(k){ return byKind[k]; }).sort(function(a, b){ return b.profit - a.profit; }),
    clients: Object.keys(byClient).map(function(k){ return byClient[k]; }).sort(function(a, b){ return b.profit - a.profit; }).slice(0, 5),
    noProfit: noProfit, lowMargin: lowMargin, unpaid: unpaid
  };
}
function revenueCard(mid){
  var r = revenueInsights(mid);
  if(!r.count) return "";
  var html = '<div class="card"><h2>Kamai kahan se' + (mid === "all" ? "" : " — " + esc(monthLabel(mid))) + '</h2>';
  html += '<div class="grid2">'
        + '<div class="stat"><div class="t">Sales</div><div class="v">' + r.count + '</div></div>'
        + '<div class="stat"><div class="t">Avg profit / sale</div><div class="v ' + (r.avg >= 0 ? "pos" : "neg") + '">' + money(r.avg) + '</div></div>'
        + '<div class="stat"><div class="t">Margin</div><div class="v">' + r.margin.toFixed(1) + '%</div></div>'
        + '<div class="stat"><div class="t">Pending (unpaid)</div><div class="v gld">' + money(r.unpaid) + '</div></div>';
  r.kinds.forEach(function(k){
    html += '<div class="stat"><div class="t">' + esc(k.kind) + ' · ' + k.n + '</div><div class="v ' + (k.profit >= 0 ? "pos" : "neg") + '">' + money(k.profit) + '</div></div>';
  });
  r.clients.forEach(function(c, i){
    html += '<div class="stat"><div class="t">#' + (i + 1) + ' ' + esc(c.name) + ' · ' + c.n + '</div><div class="v pos">' + money(c.profit) + '</div></div>';
  });
  html += '</div>';
  var tips = [];
  if(r.noProfit) tips.push('<b>' + r.noProfit + '</b> sale(s) ki cost ya sale price khali he — profit gina nahi gaya. Sales register mein bhar dein.');
  if(r.lowMargin) tips.push('<b>' + r.lowMargin + '</b> sale(s) par margin 2% se kam — in par service charge / markup dekhein.');
  if(r.unpaid > 0) tips.push('Pending Payments mein paisa ruka hua he — reminder bhej kar wasool karein.');
  var onlyTickets = r.kinds.length === 1 && /^(ticket|change)$/i.test(r.kinds[0].kind);
  if(onlyTickets) tips.push('Saari kamai sirf tickets se he — Umrah aur Hajj packages par margin aam tor par zyada hota he.');
  if(tips.length) html += '<div class="hint" style="margin-top:8px;">' + tips.map(function(x){ return '• ' + x; }).join('<br>') + '</div>';
  html += '<div class="hint">Upar ke numbers: pehle 4 khulasa, phir har sale type ka profit, phir sab se zyada profit dene wale clients. Passcode ke peeche hain.</div>';
  html += '</div>';
  return html;
}
function viewDash(){
  var pb = partnerBalances(), t = totals(), st = S.settings;
  var mf = monthFilterCard("DASH", "View the overall summary or a single month. <b>All months</b> shows everything.");
  var html = mf.html;
  var lb = st.lastBackup || "", lbIso = /^\d{4}-\d{2}-\d{2}$/.test(String(lb)), daysSince = lbIso ? Math.floor((new Date() - new Date(lb)) / 86400000) : null;
  /* Backup reminder summary ke NEECHE aata hai — pehle nazar aaye hisaab, phir reminder */
  var bkCard = "";
  if(!lbIso || daysSince > 35){
    bkCard = '<div class="card" style="border:2px solid var(--gold);"><h2>'+esc(T("bkremind"))+'</h2>'
      + '<div class="hint">'+(!lbIso ? "No readable backup date — take a backup now." : "Last backup: "+esc(String(lb))+" — "+esc(String(daysSince))+" days ago.")+' A backup every month is important!</div>'
      + '<button class="btn primary" id="backupNow">'+esc(T("bknow"))+'</button></div>';
  }

  if(mf.cur === "all"){
    html += '<div class="card"><h2>'+esc(T("todaysum"))+' — All months</h2><div class="grid2">';
    html += '<div class="stat"><div class="t">'+esc(T("loanbaqi"))+'</div><div class="v neg">'+money(st.loanBalance)+'</div></div>';
    html += '<div class="stat"><div class="t">'+esc(st.partnerA)+esc(T("kaq"))+'</div><div class="v '+(pb.balA>=0?"pos":"neg")+'">'+money(pb.balA)+'</div></div>';
    html += '<div class="stat"><div class="t">'+esc(st.partnerB)+esc(T("kaq"))+'</div><div class="v '+(pb.balB>=0?"pos":"neg")+'">'+money(pb.balB)+'</div></div>';
    html += '<div class="stat"><div class="t">'+esc(T("clbak"))+'</div><div class="v gld">'+money(t.bakaya)+'</div></div>';
    html += '</div>';
    html += '<div class="hint">'+esc(T("kulsadqa"))+'<b>'+money(t.charity)+'</b>'+esc(T("kulqarza"))+'<b>'+money(t.loanPaid)+'</b>'+esc(T("appm"))+'<b>'+t.monthsApplied+'</b>'+(t.abbuTotal ? esc(T("abbuliya"))+'<b>'+money(t.abbuTotal)+'</b>' : '')+(t.waseemDena ? esc(T("wsbaqi"))+'<b>'+money(t.waseemDena)+'</b>' : '')+((t.charity>0||t.charityPaid>0)? esc(T("chbani"))+money(t.charity)+esc(T("chdi"))+money(t.charityPaid):'')+(t.charityBaqi > 0 ? esc(T("chbaqi"))+'<b>'+money(t.charityBaqi)+'</b>' : '')+'</div>';
    html += '</div>';
  } else {
    var c = monthCalc(mf.cur);
    var drawA = 0, drawB = 0, drawAbbu = 0;
    S.draws.forEach(function(d){
      if(String(d.date||"").slice(0,7) !== mf.cur) return;
      if(d.partner==="A") drawA += Number(d.amount)||0;
      else if(d.partner==="B") drawB += Number(d.amount)||0;
      else if(d.partner==="ABBU") drawAbbu += Number(d.amount)||0;
    });

    html += '<div class="card"><h2>'+esc(monthLabel(mf.cur))+' — Summary</h2><div class="grid2">';
    html += '<div class="stat"><div class="t">'+esc(T("kulkam"))+'</div><div class="v pos">'+money(c.income)+'</div></div>';
    html += '<div class="stat"><div class="t">'+esc(T("kulkh"))+'</div><div class="v neg">'+money(c.expenses)+'</div></div>';
    html += '<div class="stat"><div class="t">'+esc(T("tkpl"))+'</div><div class="v '+(c.ticketProfit>=0?"pos":"neg")+'">'+money(c.ticketProfit)+'</div></div>';
    html += '<div class="stat"><div class="t">Net profit</div><div class="v '+(c.net>=0?"pos":"neg")+'">'+money(c.net)+'</div></div>';
    html += '</div>';
    html += '<table style="margin-top:10px;">';
    html += '<tr><td>Net profit (after expenses, Father withdrawal &amp; commission)</td><td class="'+(c.net>=0?"pos":"neg")+'"><b>'+money(c.net)+'</b></td></tr>';
    html += '<tr><td>This month&rsquo;s ticket profit (included in income)</td><td class="'+(c.ticketProfit>=0?"pos":"neg")+'">'+money(c.ticketProfit)+'</td></tr>';
    var chPaidM = charityPaidSum(mf.cur);
    var chCarryM = charityCarry(mf.cur);
    var chBaqiM = c.charity - chPaidM + chCarryM;
    html += '<tr><td>Charity ('+esc(c.charityRate)+'%) &mdash; accrued</td><td class="gld">'+money(c.charity)+'</td></tr>';
    if(c.charity > 0 || chPaidM > 0 || chCarryM !== 0){
      html += '<tr><td>Charity paid</td><td class="neg">'+money(chPaidM)+'</td></tr>';
      if(chCarryM !== 0) html += '<tr><td>Pichle mahine'+(chCarryM < 0 ? ' ka zyada diya gaya' : ' ka bacha hua')+' (carry)</td><td class="'+(chCarryM<0?"neg":"gld")+'">'+money(chCarryM)+'</td></tr>';
      html += '<tr><td><b>Charity remaining</b></td><td class="'+(chBaqiM>0?"gld":"pos")+'"><b>'+money(chBaqiM)+'</b></td></tr>';
    }
    html += '<tr><td>Loan payment ('+esc(c.loanRate)+'%)</td><td class="blu">'+money(c.loanPay)+'</td></tr>';
    html += '<tr><td>'+esc(st.partnerA)+'&rsquo;s share</td><td class="pos">'+money(c.each)+'</td></tr>';
    html += '<tr><td>'+esc(st.partnerB)+'&rsquo;s share</td><td class="pos">'+money(c.each)+'</td></tr>';
    html += '<tr><td>Father (Owner) withdrawal</td><td class="neg">'+money(c.abbu)+'</td></tr>';
    if(c.commission) html += '<tr><td>Waseem commission</td><td class="neg">'+money(c.commission)+'</td></tr>';
    html += '</table>';
    html += '<div class="hint" style="margin-top:6px;">Charity, loan and partner shares are calculated on <b>net profit</b> — not total income.</div>';
    html += (c.applied
      ? '<div class="ok-msg">✓ This month has been applied — partners received their share, and loan and charity were updated.</div>'
      : (c.net<=0 ? '<div class="hint" style="color:var(--red);">This month is at a loss, so the split was not applied (charity / loan / partners share are 0). Reduce expenses or wait for a profitable month.</div>' : '<div class="hint">This month is still pending. It is applied automatically when the month ends.</div>'));
    html += '<div class="hint" style="margin-top:6px;">Overall (to date): Loan remaining <b>'+money(st.loanBalance)+'</b> • '+esc(st.partnerA)+' <b>'+money(pb.balA)+'</b> • '+esc(st.partnerB)+' <b>'+money(pb.balB)+'</b> • Pending <b>'+money(t.bakaya)+'</b></div>';
    html += '</div>';

    html += '<div class="card"><h2>'+esc(monthLabel(mf.cur))+' — Withdrawals</h2><div class="grid2">';
    html += '<div class="stat"><div class="t">'+esc(st.partnerA)+' taken</div><div class="v">'+money(drawA)+'</div></div>';
    html += '<div class="stat"><div class="t">'+esc(st.partnerB)+' taken</div><div class="v">'+money(drawB)+'</div></div>';
    html += '<div class="stat"><div class="t">Father (Owner) taken</div><div class="v">'+money(drawAbbu)+'</div></div>';
    html += '<div class="stat"><div class="t">Total withdrawn</div><div class="v">'+money(drawA+drawB+drawAbbu)+'</div></div>';
    html += '</div></div>';
  }

  html += revenueCard(mf.cur);

  var mids = Object.keys(S.months).sort();
  var showMids = (mf.cur === "all") ? mids : mids.filter(function(m){ return m === mf.cur; });
  if(showMids.length){
    html += '<div class="card"><h2>'+esc(T("pmah"))+'</h2>';
    /* Trend pehle (ek nazar mein), tafseel neeche table mein */
    var trend = profitTrendSVG(showMids);
    if(trend){
      html += '<div class="trend-note">Net profit per month — zero line se neeche = loss.</div>';
      html += trend;
    }
    html += '<table><tr><th>'+esc(T("thm"))+'</th><th>'+esc(T("thk"))+'</th><th>'+esc(T("thkh"))+'</th><th>'+esc(T("ths"))+'</th></tr>';
    showMids.forEach(function(mid){
      var c = monthCalc(mid);
      html += '<tr><td><b>'+monthLabel(mid)+'</b></td><td class="pos">'+money(c.income)+'</td><td class="neg">'+money(c.expenses)+'</td>'
            + '<td>'+(c.applied?'<span class="pill done">'+esc(T("apdone"))+'</span>':(c.net<=0?'<span class="pill" style="background:var(--red-bg); color:var(--red);">'+esc(T("aploss"))+'</span>':'<span class="pill pending">'+esc(T("append"))+'</span>'))+'</td></tr>';
    });
    html += '</table></div>';
  } else {
    html += '<div class="card"><div class="empty">'+esc(T("nomonth"))+'</div></div>';
  }

  // Sadqa (charity) — di hui payments
  var chL = (S.charityPaid||[]).slice();
  if(mf.cur !== "all") chL = chL.filter(function(x){ return String(x.date||"").slice(0,7) === mf.cur; });
  chL.sort(function(a,b){ return (b.date||"").localeCompare(a.date||""); });
  html += '<div class="card"><h2>'+esc(T("chled"))+(mf.cur==="all"?"":' — '+esc(monthLabel(mf.cur)))+'</h2>';
  var chAccrued, chPaidCard, chRemain, chScope;
  if(mf.cur === "all"){
    chAccrued = t.charity; chPaidCard = t.charityPaid; chRemain = t.charityBaqi; chScope = "All months";
  } else {
    var chC = monthCalc(mf.cur);
    chAccrued = chC.charity; chPaidCard = charityPaidSum(mf.cur);
    var chCarryC = charityCarry(mf.cur);
    chRemain = chAccrued - chPaidCard + chCarryC;
    chScope = monthLabel(mf.cur) + (chCarryC !== 0 ? (chCarryC < 0 ? " · pichle mahine ka zyada diya −" : " · pichle mahine ka bacha +") + money(Math.abs(chCarryC)) : "");
  }
  html += '<table style="margin-bottom:8px;">'
        + '<tr><td>Charity accrued <span style="opacity:.7;">('+esc(chScope)+')</span></td><td class="gld">'+money(chAccrued)+'</td></tr>'
        + '<tr><td>Charity paid</td><td class="pos">'+money(chPaidCard)+'</td></tr>'
        + '<tr><td><b>Charity remaining</b></td><td class="'+(chRemain>0?"gld":"pos")+'"><b>'+money(chRemain)+'</b></td></tr>'
        + '</table>';
  html += '<div class="hint" style="margin-top:0; margin-bottom:8px;">Jab bhi sadqa diya jaye, neeche amount aur date likh kar Save dabayen. Remaining = accrued &minus; paid.</div>';
  html += '<div class="row"><input id="chAmt" type="number" min="0" inputmode="decimal" aria-label="Charity amount (Rs)" placeholder="'+esc(T("raqamph"))+'"><input id="chDate" type="date" aria-label="Charity date" value="'+today()+'" style="max-width:160px;"></div>';
  html += '<input id="chNote" aria-label="Charity note" placeholder="'+esc(T("thw"))+'" style="margin-top:8px;">';
  html += '<button class="btn small primary" id="addCh" >'+esc(T("savek"))+'</button>';
  if(chL.length){
    html += '<table style="margin-top:8px;"><tr><th>'+esc(T("thdate"))+'</th><th>'+esc(T("thw"))+'</th><th>'+esc(T("raqamh"))+'</th><th></th></tr>';
    chL.forEach(function(x){
      html += '<tr><td>'+esc(dmy(x.date))+'</td><td>'+esc(x.note||"—")+'</td><td class="neg">'+money(x.amount)+'</td><td><button class="del" data-type="charity" data-id="'+esc(x.id)+'">✕</button></td></tr>';
    });
    html += '</table>';
  } else {
    html += '<div class="empty">'+esc(T("chempty"))+'</div>';
  }
  html += '</div>';
  html += bkCard;
  html += '<div class="hint" style="text-align:center;">App version: '+esc(APP_VER)+'</div>';
  return html;
}
