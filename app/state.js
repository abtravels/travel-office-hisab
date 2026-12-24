/* ================= DATA ================= */
var KEY = OFFICE_TEST ? "qa_travelOfficeHisab" : "travelOfficeHisab";
var APP_VER = "4.26";>>>>>>> 09202d8 (feat: Animate-UI-style motion polish for buttons, cards, chips, toggles, sheet backdrop (v4.24))
var MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
/* Cloudflare Worker — Ignav flight prices proxy (free plan, no credit card) */
var IGNAV_WORKER_CODE = "// AB Travels - Ignav flight prices proxy (Cloudflare Worker)\n// Ignav API key SERVER par rehti hai - app/browser mein kabhi nahi aati.\n//\n// SETUP (ek dafa, ~5 min, free):\n// 1) ignav.com/signup -> free account -> dashboard se API key\n// 2) cloudflare.com -> free account -> Workers & Pages -> Create Worker -> yeh code paste -> Deploy\n// 3) Worker -> Settings -> Variables and Secrets -> secret add karein:\n//      IGNAV_API_KEY = (aap ki Ignav key)\n// 4) Worker URL (https://xxx.workers.dev) app -> Settings -> Flight prices -> paste -> Save & test\n\nexport default {\n  async fetch(request, env) {\n    const cors = {\n      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',\n      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',\n      'Access-Control-Allow-Headers': 'Content-Type',\n      'Access-Control-Max-Age': '86400'\n    };\n    const url = new URL(request.url);\n    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });\n    if (!env.IGNAV_API_KEY) {\n      return new Response(JSON.stringify({ error: { code: 'no_key', message: 'IGNAV_API_KEY secret is not set in the Worker.' } }), { status: 500, headers: Object.assign({ 'Content-Type': 'application/json' }, cors) });\n    }\n    const base = 'https://ignav.com/api';\n    let target = '';\n    let init = { method: 'GET', headers: { 'X-Api-Key': env.IGNAV_API_KEY } };\n    if (url.pathname === '/health') {\n      target = base + '/health';\n    } else if (url.pathname === '/fares') {\n      if (request.method !== 'POST') return new Response(JSON.stringify({ error: { message: 'POST only' } }), { status: 405, headers: cors });\n      const body = await request.text();\n      target = base + '/fares/one-way';\n      init = { method: 'POST', headers: { 'X-Api-Key': env.IGNAV_API_KEY, 'Content-Type': 'application/json' }, body };\n    } else if (url.pathname === '/search') {\n      if (request.method !== 'POST') return new Response(JSON.stringify({ error: { message: 'POST only' } }), { status: 405, headers: cors });\n      const body = await request.text();\n      target = base + '/fares/search';\n      init = { method: 'POST', headers: { 'X-Api-Key': env.IGNAV_API_KEY, 'Content-Type': 'application/json' }, body };\n    } else if (url.pathname === '/round-trip') {\n      if (request.method !== 'POST') return new Response(JSON.stringify({ error: { message: 'POST only' } }), { status: 405, headers: cors });\n      const body = await request.text();\n      target = base + '/fares/round-trip';\n      init = { method: 'POST', headers: { 'X-Api-Key': env.IGNAV_API_KEY, 'Content-Type': 'application/json' }, body };\n    } else if (url.pathname === '/booking-links') {\n      if (request.method !== 'POST') return new Response(JSON.stringify({ error: { message: 'POST only' } }), { status: 405, headers: cors });\n      const body = await request.text();\n      target = base + '/fares/booking-links';\n      init = { method: 'POST', headers: { 'X-Api-Key': env.IGNAV_API_KEY, 'Content-Type': 'application/json' }, body };\n    } else {\n      return new Response(JSON.stringify({ error: { message: 'not found' } }), { status: 404, headers: Object.assign({ 'Content-Type': 'application/json' }, cors) });\n    }\n    try {\n      const r = await fetch(target, init);\n      const text = await r.text();\n      return new Response(text, { status: r.status, headers: Object.assign({ 'Content-Type': 'application/json' }, cors) });\n    } catch (e) {\n      return new Response(JSON.stringify({ error: { message: String((e && e.message) || e) } }), { status: 502, headers: Object.assign({ 'Content-Type': 'application/json' }, cors) });\n    }\n  }\n};\n";
/* Telegram price bot worker - generated from pricebot-worker.js (keep in sync) */
// @worker
var GAS_CODE = "function doGet(e){\n  var p = (e && e.parameter) ? e.parameter : {};\n  var action = p.action ? String(p.action).trim().toLowerCase() : \"\";\n  if(action === \"gh-setup\") return githubSetupResponse();\n  var p = (e && e.parameter) ? e.parameter : {};\n  var want = p.ssid ? String(p.ssid).trim() : \"\";\n  var ss;\n  try{\n    ss = want ? SpreadsheetApp.openById(want) : SpreadsheetApp.getActiveSpreadsheet();\n  }catch(err){\n    return jsonOut({ok:false, gasVer:4, err:\"Could not open the spreadsheet (check the File ID): \"+err, debug:{spreadsheet:\"\", ssid:want, gasVer:4}});\n  }\n  var sh = ss.getSheetByName(\"HisabData\");\n  if(!sh && !want){ sh = ss.insertSheet(\"HisabData\"); }\n  var d = sh ? sh.getRange(\"A1\").getValue() : \"\";\n  var out = {ok:true, gasVer:4, data:(d||\"\"), debug:{spreadsheet: ss.getName(), ssid: ss.getId(), requested: want, gasVer: 4, sheets: ss.getSheets().map(function(s){ return s.getName(); })}};\n  out.bookings = readSheetRows(ss, \"Daily Bookings\");\n  out.expenses = readSheetRows(ss, \"Daily Expenses\");\n  out.qarza = readSheetRows(ss, \"Qarza Tracker\");\n  out.partners = readPartners(ss);\n  out.partnersRows = readSheetRows(ss, \"PARTNERS\");\n  out.summary = readSummary(ss);\n  return jsonOut(out);\n}\n\nfunction doPost(e){\n  var p = (e && e.parameter) ? e.parameter : {};\n  var body = {};\n  try{ body = JSON.parse((e.postData && e.postData.contents) || \"{}\") || {}; }catch(err){ body = {}; }\n  var want = p.ssid ? String(p.ssid).trim() : (body.ssid ? String(body.ssid).trim() : \"\");\n  var ss;\n  try{\n    ss = want ? SpreadsheetApp.openById(want) : SpreadsheetApp.getActiveSpreadsheet();\n  }catch(err){\n    return jsonOut({ok:false, gasVer:4, err:\"Sheet write failed (check the File ID): \"+err});\n  }\n  try{\n    var sh = ss.getSheetByName(\"HisabData\") || ss.insertSheet(\"HisabData\");\n    if(body && body.data != null) sh.getRange(\"A1\").setValue(String(body.data));\n  }catch(err){\n    return jsonOut({ok:false, gasVer:4, err:\"Sheet write failed: \"+err});\n  }\n  return jsonOut({ok:true, gasVer:4, ssid: ss.getId(), file: ss.getName()});\n}\n\nfunction githubSetupResponse(){\n  var props = PropertiesService.getScriptProperties();\n  var pat = props.getProperty(\"GITHUB_TOKEN\");\n  if(!pat) return jsonOut({ok:false, gasVer:4, err:\"GitHub token is not configured in this script. Set Script Property GITHUB_TOKEN first.\"});\n  var repo = props.getProperty(\"GITHUB_REPO\") || \"travel-office-hisab-backup\";\n  return jsonOut({ok:true, gasVer:4, github:{pat:pat, repo:repo}});\n}\n\nfunction jsonOut(o){\n  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);\n}\n\nfunction readSheetRows(ss, name){\n  try{\n    var sh = ss.getSheetByName(name); if(!sh) return [];\n    var rows = sh.getDataRange().getValues();\n    var hi = 0;\n    for(var r = 0; r < Math.min(rows.length, 5); r++){\n      var line = rows[r].map(function(c){ return String(c).toLowerCase(); });\n      if(line.some(function(c){ return c.indexOf(\"date\") !== -1; })){ hi = r; break; }\n    }\n    if(rows.length < hi + 2) return [];\n    var head = rows[hi];\n    return rows.slice(hi + 1).filter(function(r){ return String(r.join(\"\")) !== \"\"; }).map(function(r){\n      var o = {};\n      head.forEach(function(h, i){\n        var v = r[i];\n        if(v instanceof Date) v = Utilities.formatDate(v, Session.getScriptTimeZone(), \"yyyy-MM-dd\");\n        o[String(h).trim()] = v;\n      });\n      return o;\n    });\n  }catch(err){ return []; }\n}\n\nfunction readSummary(ss){\n  try{\n    var sh = ss.getSheetByName(\"Monthly Summary\"); if(!sh) return [];\n    var rows = sh.getDataRange().getValues();\n    var out = [];\n    for(var i = 1; i < rows.length; i++){\n      var lbl = String(rows[i][0]||\"\").trim();\n      var val = rows[i][1];\n      if(lbl || (val !== \"\" && val != null)) out.push({row: i+1, label: lbl, value: (typeof val === \"number\" ? val : String(val))});\n    }\n    return out;\n  }catch(err){ return []; }\n}\n\nfunction readPartners(ss){\n  try{\n    var sh = ss.getSheetByName(\"PARTNERS\"); if(!sh) return null;\n    var h = sh.getRange(1, 2, 1, 2).getValues()[0];\n    return { A: String(h[0]||\"\").trim(), B: String(h[1]||\"\").trim() };\n  }catch(err){ return null; }\n}\n";

var TXT = {
  en: {
    dash:"Summary", month:"Monthly Accounts", tickets:"Sales", exp:"Expenses", invoice:"Invoice", bakaya:"Pending Payments", settings:"Settings",
    abbu:"Father", waseem:"Waseem",
    todaysum:"Today's Summary", loanbaqi:"Loan remaining", kaq:"'s balance", clbak:"Client payments pending",
    kulsadqa:"Total charity given: ", kulqarza:" • Total loan paid: ", appm:" • Months applied: ",
    abbuliya:" • Father took: ", wsbaqi:" • Waseem commission due: ", chbaqi:" • Charity remaining: ", chbani:" • Charity accrued: ", chdi:" • Charity paid: ", chled:"Charity — paid", chempty:"No charity payments yet.",
    qarzah:"Loan Tracker", qzbaqi:"Loan remaining", qzpaid:"Total loan paid", qzadd:"Record loan payment (balance reduces)", qznote:"Note (e.g. September loan)", qzhist:"Loan Payment History", qarza:"Loan",
    pmah:"Recent months", thm:"Month", thk:"Income", thkh:"Expenses", ths:"Status",
    apdone:"Applied", append:"Pending", aploss:"Loss — no split",
    nomonth:"No month added yet. Start the first month from 'Monthly Accounts'.",
    newmonth:"New Month", kulkam:"Total Income", kulkh:"Total Expenses",
    tkpl:"Ticket profit (this month, included in income)",
    kamai:"Income",
    incomehint:"Ticket / Umrah profits are added to this month's income automatically — this option is only for other income (commission etc.).",
    indesc:"Other income (e.g. agency commission)", jamak:"Add",
    kharcha:"Expenses",
    fixbtn:"Add / fix fixed monthly expenses (rent, tanker, electricity...)",
    bijbtn:"Record electricity bill (opens KE website) — amount + due date",
    exdesc:"Expense (e.g. rent, electricity)", hisaab:"Breakdown (Automatic)",
    sadgi:"Net profit (income − expenses)",
    tkpl2:"This month's ticket profit (included in income)",
    abbl:"Father's withdrawal (deducted from profit)", wsml:"Waseem commission (deducted from profit)",
    pahissa:"'s share (half of remainder)",
    applybtn:"Pay loan and credit partners' shares",
    tkhul:"Ticket Summary", kulcost:"Total cost", kulsale:"Total sale",
    kulprofit:"Total profit (added to monthly income)",
    cleartk:"Delete all tickets (for re-import)",
    newtk:"Add New Sale", tareekh:"Date",
    clientph:"Client name", detailph:"e.g. Umrah ticket, airline",
    costph:"Cost price (Rs)", saleph:"Sale price (Rs)",
    profit:"Profit: ", payment:"Payment",
    paidopt:"Paid", unpaidopt:"Unpaid (goes to pending)",
    commph:"Waseem commission (Rs)", savetk:"Save Sale",
    tkhint:"Ticket profit is added to that month's income automatically — visible in Monthly Accounts.",
    tkhist:"Sales / Umrah history", thdate:"Date", thcl:"Client / Details",
    wscomm:"Waseem commission: ", unpaid:"Unpaid", paidp:"Paid",
    emptytk:"No tickets yet.",
    markpaid:"✓ Mark as Paid", ublbl:"Unpaid ticket", ublbl2:"Unpaid ticket", apnahissa:"own share", ubnote:"These unpaid tickets count toward total pending. Marking them paid removes them from here. (Unpaid ticket profit still counts in that month's income.)",
    bana:"Earned (share)", liya:"Taken", bakayalbl:"Balance (earned − taken)",
    nikrec:"Record withdrawal (cash taken)", raqamph:"Amount (Rs)",
    noteph:"Reason / note (e.g. mobile installment)", savek:"Save",
    nikhist:"Withdrawal History", thw:"Reason", raqamh:"Amount",
    emptynik:"No withdrawals yet.",
    kulliya:"Total Taken", abbu:"Father",
    abbuyhint:"Money taken by Father is deducted from that month's profit — charity/loan/partners are calculated after that.",
    abbunik:"Record Father's withdrawal", abbuhist:"Father's Withdrawal History",
    wsh2:"Waseem (staff)", wsbana:"Commission earned (tickets)", wsdiya:"Commission paid",
    wsbaq2:"Commission due", saldi:"Salary paid (total)", payrec:"Record Payment",
    kcomm:"Commission paid", ksal:"Salary paid",
    wsnote:"Note (e.g. commission for NOMAN ticket)", payhist:"Payment History", thkism:"Type",
    emptyws:"No payments recorded yet.",
    newcl:"New client entry (payment due)", cliname:"Client name",
    tafseel:"Details / job", kulraqam:"Total amount (Rs)", addk:"Add",
    baklist:"Pending list", emptybak:"No pending payments yet.", kulb:"Total pending: ",
    bijh:"Electricity bill — remember the due date", lastdatelbl:"Due date: ",
    dinbaqi:" days left", dinover:" days OVERDUE!", jama:"Paid",
    unpaidtkh:"Tickets / Umrah — unpaid", emptyub:"No unpaid tickets.", ublbl2:"Unpaid ticket",
    seth:"Partners & rates", sadqa:"Charity (%)", qarzap:"Loan payment (%)",
    loanbal:"Current loan balance (Rs)", saveset:"Save settings",
    bijcard:"Electricity bill (K-Electric)", bijweb:"Website for checking bills (KE page)",
    bijmeter:"Meter / account numbers (one per line)",
    fixkh:"Fixed monthly expenses (added automatically each month)", nfix:"Add new fixed expense",
    synch:"GitHub Sync", gascard:"Google Sheets import setup (monthly files only)",
    backuph:"Backup / Restore", exbtn:"Download data (backup)",
    repbtn:"Download report (Excel file — readable summary)",
    imlbl:"Restore old backup from file",
    reseth:"Delete all data", resetbtn:"Delete all data",
    bkremind:"Backup reminder", bknow:"Download backup now"
  }
};
function T(k){
  return (TXT.en[k] !== undefined) ? TXT.en[k] : k;
}
function blankState(){
  return {
    settings: { partnerA:"Umair", partnerB:"Sarmad", loanBalance:0, charityRate:2, loanRate:40, syncUrl:"", importId:"", hints:true, lastBackup:"",
                invPhone1:"0310-3311199", invPhone2:"0314-3178560", invNR:false, invBW:true, ocrApiKey:"", staffPortalUrl:"https://staff-abtravels.umair5075.workers.dev", tgBotToken:"", tgChatIds:"", tgRelay:"", tgNotifyOn:true, githubPat:"", githubRepo:"travel-office-hisab-backup", ignavKey:"", ignavMarket:"PK", ignavProxy:"",
                invCompany:"AB Travels", ayatIdx:-1, theme:"oled", btnStyle:"sleek", totalsPin:"",
                tgDiscord:"", tgLastInfo:null,
                keLink: "https://www.k-electric.com.pk", keMeters: ["0400027718947", "0400027718939"],
    fixes: [
      { id:"fix-rent", label:"Office rent", amount:70000, on:true },
      { id:"fix-bijli", label:"Bijli ka bill", amount:0, on:true },
      { id:"fix-tanker", label:"Tanker", amount:2000, on:true },
      { id:"fix-water", label:"Drinking water", amount:0, on:true }
    ] },
    months: {},        // "2024-06" -> {incomes:[], expenses:[], applied:false, appliedInfo:{}}
    draws: [],         // partner nikasi: {id, date, partner:"A"|"B"|"ABBU", amount, note}
    receivables: [],   // {id, client, note, total, payments:[{date, amount}]}
    tickets: [],       // {id, date, client, detail, cost, sale, paid, commission, persons}
    waseem: [],        // {id, date, kind:"commission"|"salary", note, amount}
    charityPaid: [],   // {id, date, amount, note} — di hui sadqa
    qarzaPaid: [],     // {id, date, amount, note} — qarza ki payments
    bills: [],         // {id, label, amount, due:"2025-09-15", paid:false}
    invoices: [],      // {id, date, savedAt, d} — sale se link na ho to yahan save hoti hai
    airlineIds: [],    // {id, name, login, pass, note} — password protected section
    clients: [],       // {id, name, phone, nic, passExp, note} — Customers tab
    fileTickets: [],   // {id, name, file, size, type, client, pnr, note, uploadedAt, sha} - shared ticket files
    fileTombstones: [], // {id, at} - delete ki hui files, taake sync unhe wapas na laaye
    bookExps: []       // {id, client, ref, note, expAt, lead, remId, at} - booking expiry reminders (Price Tracker tab)
  };
}
function load(){
  try{
    var raw = localStorage.getItem(KEY);
    if(!raw) return blankState();
    var s = JSON.parse(raw);
    if(!s.settings) s.settings = blankState().settings;
    if(!s.months) s.months = {};
    if(!s.draws) s.draws = [];
    if(!s.receivables) s.receivables = [];
    if(!s.tickets) s.tickets = [];
    if(!s.bills) s.bills = [];
    if(!s.invoices) s.invoices = [];
    if(!s.airlineIds) s.airlineIds = [];
    if(!s.waseem) s.waseem = [];
    if(!s.charityPaid) s.charityPaid = [];
    if(!s.qarzaPayments) s.qarzaPayments = [];
    if(!s.qarzaPaid) s.qarzaPaid = [];
    if(!s.clients) s.clients = [];
    if(!s.fileTickets) s.fileTickets = [];
    if(!s.fileTombstones) s.fileTombstones = [];
    if(!Array.isArray(s.bookExps)) s.bookExps = [];
    migrateBookExps(s);
    ensureSettings(s);
    // Staff portal URL — ek dafa seed karein (agar user ne khud clear kiya ho to dobara na bhare)
    if(!s.settings.staffUrlSeeded){
      if(!s.settings.staffPortalUrl) s.settings.staffPortalUrl = "https://staff-abtravels.umair5075.workers.dev";
      s.settings.staffUrlSeeded = true;
    }
    // One-time: default the invoice print style to black & white (ink saving)
    if(!s.settings.invBWv2){ s.settings.invBW = true; s.settings.invBWv2 = true; }
    return s;
  }catch(e){
    /* Corrupt data ko overwrite na karein — ek copy rakh lein taake recover ho sake. */
    try{
      var raw0 = localStorage.getItem(KEY);
      if(raw0) localStorage.setItem(KEY + "_corrupt_" + Date.now(), raw0);
    }catch(e2){}
    window.__loadCorrupt = true;
    return blankState();
  }
}
function ensureSettings(s){
  var b = blankState().settings;
  for(var k in b){ if(s.settings[k] === undefined) s.settings[k] = b[k]; }
}
var S = load();
if(window.__loadCorrupt){
  setTimeout(function(){
    try{ alert("⚠ Saved data could not be read (corrupt). A copy was kept in this browser's storage. Restore from a backup / GitHub if your hisab looks empty."); }catch(e){}
  }, 1200);
}
// ?sync=<url>&ssid=<fileId> ke saath link khola jaye to import setup khud ho jaye.
// The same link is also the bootstrap for private GitHub sync (trusted deployments only).
(function(){
  if(OFFICE_TEST) return;
  try{
    var m = location.search.match(/[?&]sync=([^&]+)/);
    if(m && m[1]){
      var u = decodeURIComponent(m[1]);
      /* Sirf trusted Google Apps Script link — koi bhi URL token fetch na kar sake. */
      var trusted = false;
      try{ var pu = new URL(u); trusted = pu.protocol === "https:" && /(^|\.)google\.com$/i.test(pu.hostname); }catch(e2){ trusted = false; }
      if(u && trusted && u !== S.settings.syncUrl){
        /* Link se aaya sync URL khud-b-khud apply na ho — pehle confirm (v3.75). */
        var okLink = false;
        try{ okLink = window.confirm("Is link se sync setup import karein?\n\n" + u + "\n\nSirf OK dabayein agar ye link aapne khud banaya he."); }catch(e3){ okLink = false; }
        if(okLink){ S.settings.syncUrl = u; S.__urlFromLink = true; }
      }
    }
    var mi = location.search.match(/[?&]ssid=([^&]+)/);
    if(mi && mi[1]){
      var fid = decodeURIComponent(mi[1]);
      if(fid && fid !== S.settings.importId){ S.settings.importId = fid; S.__idFromLink = true; }
    }
    if(S.__urlFromLink || S.__idFromLink){ delete S.__urlFromLink; delete S.__idFromLink; saveLocal(); }
  }catch(e){}
}());
function saveLocal(){
  _monthAgg = null;
  if(!OFFICE_TEST){
    var previous;
    try{
      previous = JSON.parse(localStorage.getItem(KEY) || 'null');
      syncGuardSales(previous,S);
    }catch(e){
      if(previous && previous.settings){ S=previous; ensureSettings(S); }
      if(syncTimer) clearTimeout(syncTimer);
      if(previous && typeof render==='function') setTimeout(render,0);
      alert('Save stopped. The previous records were kept. '+(e.syncBlocked ? e.message : 'Check backup history.'));
      throw e;
    }
  }
  var json = JSON.stringify(S);
  try{
    localStorage.setItem(KEY, json);
  }catch(e){
    // Storage bhar gayi — pehle airport cache (640KB) hata kar dobara koshish karein
    try{
      localStorage.removeItem("ab_airports");
      localStorage.setItem(KEY, json);
      return;
    }catch(e2){}
    if(!window.__saveWarned){
      window.__saveWarned = true;
      alert("⚠ Data save nahi ho saka — browser ki storage bhar gayi hai.\n\n1) Settings se backup download karein\n2) Purani saved invoices delete karein\n3) Phir dobara try karein.\n\n(Yeh warning ek dafa dikhegi.)");
    }
    throw e;
  }
}
function save(){ S.__ts = Date.now(); saveLocal(); OfficeHistory.schedule(); syncPush(); }
function saveNow(cb){ S.__ts = Date.now(); saveLocal(); OfficeHistory.schedule(); if(syncTimer) clearTimeout(syncTimer); doPush(cb); }
