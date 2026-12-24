/* ================= TICKET FILES (shared PDF library) =================
   Upload ek dafa -> file private GitHub repo ("tickets/") mein save hoti hai.
   Sirf chhoti metadata (naam, client, PNR, size) HisabData.json ke sath sync hoti hai,
   is liye har device par list foran dikhti hai aur file tab par hi download hoti hai. */
var FILE_MAX = 20 * 1024 * 1024;   /* 20 MB per file */
var fileFlash = null;
var fileBlobMem = {};
var filesSyncedAt = 0;
var fileSyncInfo = { at: 0, ok: null };

function fileSetFlash(msg, bad){
  fileFlash = msg ? { msg: String(msg), bad: !!bad } : null;
}
function fileSizeTxt(n){
  n = Number(n) || 0;
  if(n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(n >= 10 * 1024 * 1024 ? 0 : 1) + " MB";
  if(n >= 1024) return Math.round(n / 1024) + " KB";
  return Math.max(0, Math.round(n)) + " B";
}
function fileEntry(id){
  return (S.fileTickets || []).filter(function(x){ return x && x.id === id; })[0] || null;
}
function fileSafeName(name){
  var s = String(name || "ticket");
  var m = s.match(/\.([A-Za-z0-9]{1,8})$/);
  var ext = m ? "." + m[1].toLowerCase() : "";
  var base = ext ? s.slice(0, -ext.length) : s;
  base = base.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/-+/g, "-").replace(/^[-.]+|[-.]+$/g, "").slice(0, 60);
  if(!base) base = "ticket";
  return base + ext;
}
function fileUid(){
  return "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
function filePathEncode(path){
  return String(path || "").split("/").map(encodeURIComponent).join("/");
}
function fileDateStamp(){
  var d = new Date();
  return d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
}
function fileToB64(file){
  return new Promise(function(res, rej){
    var r = new FileReader();
    r.onload = function(){
      var s = String(r.result || "");
      var i = s.indexOf(",");
      res(i >= 0 ? s.slice(i + 1) : s);
    };
    r.onerror = function(){ rej(new Error("File read failed")); };
    r.readAsDataURL(file);
  });
}
function fileB64ToBlob(b64, type){
  var bin = atob(String(b64 || "").replace(/\n/g, ""));
  var bytes = new Uint8Array(bin.length);
  for(var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: type || "application/octet-stream" });
}
function fileDownloadBlob(blob, name){
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url; a.download = name || "ticket.pdf";
  document.body.appendChild(a); a.click();
  setTimeout(function(){
    URL.revokeObjectURL(url);
    if(a.parentNode) a.parentNode.removeChild(a);
  }, 2000);
}
/* ---------- file cache (IndexedDB) — dobara download na karna pare ---------- */
var FILE_DB = "ab_ticket_files_v1", FILE_STORE = "blobs";
function fileDb(){
  return new Promise(function(res){
    if(!window.indexedDB) return res(null);
    try{
      var r = indexedDB.open(FILE_DB, 1);
      r.onupgradeneeded = function(){ try{ r.result.createObjectStore(FILE_STORE); }catch(e){} };
      r.onsuccess = function(){ res(r.result); };
      r.onerror = function(){ res(null); };
    }catch(e){ res(null); }
  });
}
function fileCacheGet(id){
  return fileDb().then(function(db){
    if(!db) return null;
    return new Promise(function(res){
      try{
        var t = db.transaction(FILE_STORE, "readonly").objectStore(FILE_STORE).get(id);
        t.onsuccess = function(){ res(t.result || null); };
        t.onerror = function(){ res(null); };
      }catch(e){ res(null); }
    });
  });
}
function fileCachePut(id, blob){
  return fileDb().then(function(db){
    if(!db || !blob) return;
    try{ db.transaction(FILE_STORE, "readwrite").objectStore(FILE_STORE).put(blob, id); }catch(e){}
  });
}
function fileCacheDel(id){
  return fileDb().then(function(db){
    if(!db) return;
    try{ db.transaction(FILE_STORE, "readwrite").objectStore(FILE_STORE).delete(id); }catch(e){}
  });
}
/* ---------- GitHub file read (raw bytes) ---------- */
function ghFileGetBlob(path, type){
  var pat = String(S.settings.githubPat || "").trim();
  if(!pat) return Promise.reject(new Error("GitHub token missing — Settings → GitHub Sync."));
  return fetch("https://api.github.com/repos/" + ghRepo() + "/contents/" + filePathEncode(path), {
    headers: { "Authorization": "token " + pat, "Accept": "application/vnd.github.raw", "User-Agent": "AB-Travels" }
  }).then(function(r){
    if(!r.ok){
      return r.text().then(function(t){
        var j = null; try{ j = JSON.parse(t); }catch(e){}
        throw new Error((j && j.message) || ("GitHub error " + r.status));
      });
    }
    return r.arrayBuffer();
  }).then(function(buf){
    return new Blob([buf], { type: type || "application/octet-stream" });
  });
}
function fileBlobFor(entry, force){
  if(!entry) return Promise.reject(new Error("File not found"));
  if(!force && fileBlobMem[entry.id]) return Promise.resolve(fileBlobMem[entry.id]);
  return fileCacheGet(entry.id).then(function(b){
    if(b && !force){ fileBlobMem[entry.id] = b; return b; }
    return ghFileGetBlob(entry.file, entry.type).then(function(blob){
      fileBlobMem[entry.id] = blob;
      fileCachePut(entry.id, blob);
      return blob;
    });
  });
}
/* ---------- client / phone helpers ---------- */
function fileClientPhone(name){
  var key = String(name || "").trim().toLowerCase();
  if(!key) return "";
  var c = (S.clients || []).filter(function(x){ return String(x.name || "").trim().toLowerCase() === key; })[0];
  return c ? String(c.phone || "").trim() : "";
}
function fileWaDigits(p){
  var d = String(p || "").replace(/[^0-9]/g, "");
  if(d.indexOf("00") === 0) d = d.slice(2);
  if(d.length === 11 && d.charAt(0) === "0") d = "92" + d.slice(1);
  else if(d.length === 10 && d.charAt(0) === "3") d = "92" + d;
  return d;
}
/* ---------- team push notifications (Telegram — free, reliable, no battery drama) ---------- */
function tgChatIds(){
  return String((S.settings && S.settings.tgChatIds) || "").trim().split(/[,;\s]+/).filter(Boolean);
}
function tgNotifyOn(){
  return !(S.settings && S.settings.tgNotifyOn === false);
}
function tgRelayUrl(){
  var s = String((S.settings && S.settings.tgRelay) || "").trim().replace(/\/+$/, "");
  if(!s) s = "https://ab-travels-ignav.umair5075.workers.dev";
  if(!/^https?:\/\//i.test(s)) s = "https://" + s;
  return s;
}
function tgDiscordUrl(){
  return String((S.settings && S.settings.tgDiscord) || "").trim();
}
function tgWhyText(s){
  var map = {
    origin: "Worker ne origin reject kiya — Relay URL check karein",
    no_token: "Worker par Telegram token ya Discord webhook set nahi",
    no_chats: "Worker par koi allowed chat nahi — bot par /start karein ya Chat IDs dalein",
    empty: "Message khali tha",
    rate: "Bohat zyada notifications — thori der baad try karein",
    "POST only": "Relay URL galat hai"
  };
  return map[s] || s;
}
function tgResultSummary(info){
  if(!info || typeof info !== "object") return "";
  var parts = [];
  var sent = Array.isArray(info.sent) ? info.sent.length : 0;
  var failed = Array.isArray(info.failed) ? info.failed.length : 0;
  var errs = Array.isArray(info.errors) ? info.errors : [];
  if(sent || failed || errs.length){
    parts.push("Telegram: " + sent + " sent" + (failed ? ", " + failed + " failed" : "")
      + (errs.length ? " (" + String(errs[0]).slice(0, 90) + ")" : ""));
  }
  if(info.discord && typeof info.discord === "object"){
    parts.push("Discord: " + (info.discord.ok ? "✓" : "✗ " + String(info.discord.error || "fail").slice(0, 90)));
  }
  return parts.join(" · ");
}
/* ---------- notification result tracker ----------
   Pehle relay ki ghalti chup chaap nigal li jati thi (silent catch), is liye
   "notification nahi aayi" ka koi sabab samne nahi aata tha. Ab aakhri
   nateeja Settings → Telegram mein dikhta hai aur fail hone par toast aata hai. */
var _tgToastAt = 0;
function tgLastHTML(){
  var st = (S && S.settings) || {};
  var at = Number(st.tgLastAt) || 0;
  if(!at) return "";
  var when = new Date(at).toLocaleString();
  var line = st.tgLastOk
    ? '<span style="color:var(--green);">✓ Aakhri notification chali gayi</span>'
    : '<span style="color:var(--red);">✗ Aakhri notification nahi gayi — ' + esc(st.tgLastMsg || "relay error") + '</span>';
  /* v4.10: kaunse relay aur kitne chat IDs par koshish hui — "nahi ja rahi" ka
     sabab wahin dikhe (message app ke andar nahi aata). */
  var where = 'relay: ' + esc(String(st.tgRelay || "default")) + ' · chat IDs: ' + tgChatIds().length
    + ' · notifications: ' + (tgNotifyOn() ? "on" : "OFF")
    + (tgDiscordUrl() ? ' · Discord webhook: set' : '');
  var detail = tgResultSummary(st.tgLastInfo);
  return line + ' <span style="color:var(--muted); font-weight:400;">(' + esc(when) + ')</span>'
    + '<div class="hint" style="margin-top:2px; font-weight:400;">' + where + '</div>'
    + (detail ? '<div class="hint" style="margin-top:2px; font-weight:400;">' + esc(detail) + '</div>' : '');
}
function tgMark(ok, msg, info){
  try{
    if(!S.settings) S.settings = {};
    S.settings.tgLastOk = !!ok;
    S.settings.tgLastMsg = String(msg || "").slice(0, 160);
    S.settings.tgLastAt = Date.now();
    S.settings.tgLastInfo = (info && typeof info === "object") ? info : null;
  }catch(e){}
  var box = document.getElementById("tgStatus");
  if(box) box.innerHTML = tgLastHTML();
  if(!ok && Date.now() - _tgToastAt > 8000){
    _tgToastAt = Date.now();
    try{ appToast("⚠ Notification nahi gayi — " + (msg || "relay error"), true); }catch(e){}
  }
}
var _tgLastResp = null;
function tgRelayWhy(r, txt){
  var j = null;
  try{ j = JSON.parse(txt); }catch(e){}
  /* v4.25: ok:true ke sath bhi kuch Telegram chats fail ho sakte hain (purana
     worker Discord ke success par ok keh deta tha) — unhe error samjhein, warna
     Telegram chup chaap chhoot jata he. */
  if(j && j.ok === true && !(Array.isArray(j.failed) && j.failed.length)) return "";
  if(j && j.error){
    if(typeof j.error === "string") return tgWhyText(j.error);
    return tgWhyText(String(j.error.message || j.error.code || "relay error"));
  }
  var bits = [];
  if(j && Array.isArray(j.errors) && j.errors.length) bits.push.apply(bits, j.errors);
  if(j && j.discord && j.discord.ok === false && j.discord.error) bits.push("Discord: " + j.discord.error);
  if(!bits.length && j && Array.isArray(j.failed) && j.failed.length) bits.push("Telegram " + j.failed.length + " chat tak nahi pohanchi");
  if(bits.length) return bits.join("; ").slice(0, 180);
  return "relay " + ((r && r.status) || 0);
}
function tgPostOnce(body){
  /* v4.10: AbortSignal.timeout purane Safari (< 16.4) par nahi hota — pehle yahan
     TypeError aata tha jo `try{ tgSend(…) }catch(e){}` mein chup ho jata tha, is
     liye notification bina kisi message ke ghayab ho jati thi. Ab signal sirf tab
     lagta he jab browser usay janta ho. */
  var opts = { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(body) };
  try{ if(typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") opts.signal = AbortSignal.timeout(80000); }catch(e){}
  return fetch(tgRelayUrl() + "/notify", opts).then(function(r){
    return r.text().then(function(txt){
      var why = tgRelayWhy(r, txt);
      var result = null;
      try{ result = JSON.parse(txt); }catch(e){}
      if(why){
        var err = new Error(why);
        err.status = r.status;
        err.failed = result && Array.isArray(result.failed) ? result.failed : null;
        err.partial = !!(result && Array.isArray(result.sent) && result.sent.length);
        err.resp = result;
        throw err;
      }
      _tgLastResp = result || null;
      return true;
    });
  });
}
function tgPost(body, attempt){
  return tgPostOnce(body).catch(function(e){
    var msg = String((e && e.message) || e);
    var delays = [15000, 90000, 180000];
    var hasFailed = !!(e.failed && e.failed.length);
    /* Failed Telegram chats hamesha dobara bhejein — chahe worker ne Discord ke
       ok par ok:true kaha ho (v4.25). */
    var retry = hasFailed || (e.status ? e.status >= 500 : /abort|timed?\s*out|timeout|fetch|network/i.test(msg));
    if(/Telegram sendMessage failed: (?:Bad Request|Forbidden|Unauthorized|Too Many Requests|[34]\d\d\b)/i.test(msg)) retry = false;
    if(e.partial && !hasFailed) retry = false;
    if(attempt < delays.length && retry){
      /* Sirf Telegram dobara (tg_only) — Discord ko dobara nahi, warna ek hi
         notification par 2-4 duplicate Discord messages chale jate hain. */
      var next = hasFailed ? Object.assign({}, body, {chats:e.failed, tg_only:true}) : body;
      return new Promise(function(res){
        setTimeout(function(){ res(tgPost(next, attempt + 1)); }, delays[attempt]);
      });
    }
    throw e;
  });
}
/* ---------- Booking expiry reminders (v3.23) ----------
   Pehle yeh sale ke sath juda hua tha; ab **Price Tracker** tab ka apna hissa he.
   Booking/PNR ka expire waqt yahan likhein aur Worker ke reminder store mein alarm
   lag jata he. Worker ka cron due waqt par Telegram bhejta he — app band ho to bhi.
   Store: S.bookExps = [{ id, client, ref, note, expAt, lead, remId, at }] */
function tkExpLocalInput(ms){
  var d = new Date(ms);
  var pad = function(n){ return String(n).padStart(2, "0"); };
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate())
    + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());
}
/* datetime-local ka value -> "YYYY-MM-DDTHH:MM" (device ka local waqt) */
function tkExpRead(){
  var v = String(((document.getElementById("bkExpAt") || {}).value) || "").trim();
  if(!v) return "";
  var m = v.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/);
  return m ? m[1] + "T" + m[2] + ":" + m[3] : "";
}
function tkExpPast(expAt){
  if(!expAt) return false;
  var ms = Date.parse(expAt + ":00");
  return !isFinite(ms) || ms <= Date.now() + 30000;
}
function tkExpLabel(expAt){
  var m = String(expAt || "").match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if(!m) return "";
  var hh = Number(m[4]), ap = hh >= 12 ? "pm" : "am", h12 = hh % 12;
  if(h12 === 0) h12 = 12;
  return dmy(m[1] + "-" + m[2] + "-" + m[3]) + " " + h12 + ":" + m[5] + " " + ap;
}
/* Kitna waqt baqi — "2 ghante 15 min baqi" */
function tkExpLeft(expAt){
  var ms = Date.parse(String(expAt || "") + ":00");
  if(!isFinite(ms)) return "";
  var diff = ms - Date.now();
  if(diff <= 0) return "waqt guzar gaya";
  var mins = Math.round(diff / 60000);
  if(mins < 60) return mins + " min baqi";
  var h = Math.floor(mins / 60), m2 = mins % 60;
  if(h < 24) return h + " ghanta" + (m2 ? " " + m2 + " min" : "") + " baqi";
  var d = Math.floor(h / 24), h2 = h % 24;
  return d + " din" + (h2 ? " " + h2 + " ghanta" : "") + " baqi";
}
var BK_LEADS = [[1440,"1 din"],[180,"3 ghante"],[120,"2 ghante"],[60,"1 ghanta"],[30,"30 min"],
  [15,"15 min"],[10,"10 min"],[5,"5 min"],[0,"Expire ke waqt"]];
function tkExpLeadLabel(csv){
  return String(csv || "60,30").split(",").map(function(x){
    var n = Number(x);
    if(!n) return "waqt par";
    if(n % 1440 === 0) return (n / 1440) + " din";
    if(n % 60 === 0) return (n / 60) + (n === 60 ? " ghanta" : " ghante");
    return n + " min";
  }).join(" · ");
}
/* Reminder message — jo Telegram par jata he */
function tkExpRemindText(e){
  var bits = ["Booking expire", e.client || ""];
  if(e.ref) bits.push(e.ref);
  if(e.note) bits.push(e.note);
  bits.push("expiry " + tkExpLabel(e.expAt));
  return bits.filter(Boolean).join(" · ");
}
/* Worker /remind par alarm lagayein. Fail ho to chup chaap — entry phir bhi save rahe. */
function tkExpSchedule(e){
  if(!e || !e.expAt || tkExpPast(e.expAt)) return Promise.resolve(null);
  var body = { action:"add", text:tkExpRemindText(e), at:e.expAt, src:"bookexp",
               lead: String(e.lead || "60,30") };
  return fetch(tgRelayUrl() + "/remind", {
    method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(body),
    signal: AbortSignal.timeout(30000)
  }).then(function(r){
    return r.json().catch(function(){ return null; }).then(function(j){
      if(!r.ok || !j || !j.ok) throw new Error((j && (j.error || j.message)) || ("remind " + r.status));
      return (j.reminder && j.reminder.id) || "";
    });
  }).catch(function(err){
    try{ appToast("⚠ Booking reminder set nahi hua — " + String((err && err.message) || err), true); }catch(e2){}
    return null;
  });
}
function tkExpCancel(e){
  if(!e || !e.remId) return Promise.resolve(false);
  var rid = e.remId;
  e.remId = "";
  return fetch(tgRelayUrl() + "/remind", {
    method:"POST", headers:{ "Content-Type":"application/json" },
    body: JSON.stringify({ action:"remove", id:rid }),
    signal: AbortSignal.timeout(20000)
  }).then(function(){ return true; }).catch(function(){ return false; });
}
/* v3.22 ka data sale par tha — ek dafa Price Tracker ke store mein le aayein. */
function migrateBookExps(s){
  if(!s || !Array.isArray(s.tickets)) return;
  if(!Array.isArray(s.bookExps)) s.bookExps = [];
  var seen = {};
  s.bookExps.forEach(function(e){ seen[String(e.client || "") + "|" + String(e.expAt || "")] = 1; });
  s.tickets.forEach(function(t){
    if(!t || !t.expAt) return;
    var k = String(t.client || "") + "|" + String(t.expAt || "");
    if(!seen[k]){
      seen[k] = 1;
      s.bookExps.push({ id: uid(), client: t.client || "", ref: t.detail || "",
                        note: (t.kind && t.kind !== "Ticket") ? t.kind : "",
                        expAt: t.expAt, lead: "60,30", remId: t.expRemId || "", at: Date.now() });
    }
    delete t.expAt; delete t.expRemId; delete t.expTg;
  });
}
/* Price Tracker tab ka card — form + aane wali expiries */
var bkEditId = null;
var bkExpDraft = null;
function bkExpDraftCapture(){
  var ids = ["bkExpClient", "bkExpRef", "bkExpAt", "bkExpLead"];
  bkExpDraft = {};
  ids.forEach(function(id){ var el = document.getElementById(id); if(el) bkExpDraft[id] = el.value; });
}
function bkExpDraftClear(){
  bkExpDraft = null;
  ["bkExpClient", "bkExpRef", "bkExpAt"].forEach(function(id){ var el = document.getElementById(id); if(el) el.value = ""; });
  var lead = document.getElementById("bkExpLead"); if(lead) lead.value = "60,30";
}
function bkExpCard(){
  var list = (S.bookExps || []).slice().sort(function(a,b){ return String(a.expAt).localeCompare(String(b.expAt)); });
  var now = Date.now();
  var soon = list.filter(function(e){ return Date.parse(e.expAt + ":00") > now; });
  var past = list.length - soon.length;
  var html = '<div class="card" id="bkExpCardEl"><h2>Booking expiry reminders <span class="trk-count">' + soon.length + '</span></h2>';
  html += '<div class="hint" style="margin-top:0;">Booking banate waqt PNR ka <b>expire waqt</b> likh dein — due waqt se pehle <b>Telegram</b> par reminder aayega. App band ho tab bhi reminder aata he (Cloudflare Worker ka cron bhejta he).</div>';

  var names = {};
  (S.clients || []).forEach(function(c){ if(c && c.name) names[c.name] = 1; });
  (S.tickets || []).slice(-200).forEach(function(t){ if(t && t.client) names[t.client] = 1; });
  html += '<datalist id="bkExpClients">' + Object.keys(names).slice(0, 300).map(function(n){ return '<option value="' + esc(n) + '">'; }).join("") + '</datalist>';

  html += '<div class="trk-form">';
  html += '<div class="row" style="align-items:flex-start;">'
        + '<div><label for="bkExpClient">Client *</label><input id="bkExpClient" list="bkExpClients" placeholder="Usama" autocomplete="off"></div>'
        + '<div><label for="bkExpRef">PNR / route</label><input id="bkExpRef" placeholder="KHI-DXB EK601 · PNR AB12CD" autocomplete="off"></div>'
        + '</div>'
        + '<div class="hint" style="margin-top:2px;">Reminder message mein naam aur PNR/route dono aate hain.</div>';
  html += '<div class="tk-exp-quick">'
        + '<button type="button" class="btn small tk-exp-q" data-exp-min="30">+30 min</button>'
        + '<button type="button" class="btn small tk-exp-q" data-exp-min="60">+1 ghanta</button>'
        + '<button type="button" class="btn small tk-exp-q" data-exp-min="120">+2 ghante</button>'
        + '<button type="button" class="btn small tk-exp-q" data-exp-min="180">+3 ghante</button>'
        + '<button type="button" class="btn small tk-exp-q" data-exp-min="360">+6 ghante</button>'
        + '<button type="button" class="btn small tk-exp-q" data-exp-min="1440">+1 din</button>'
        + '</div>';
  html += '<div class="row" style="margin-top:8px; align-items:flex-start;">'
        + '<div><label for="bkExpAt">Expire kab *</label><input type="datetime-local" id="bkExpAt"></div>'
        + '</div>';
  /* Kitna pehle — jitne chahein chunein (v3.28: 5/10/15 min bhi). Hidden input
     baqi code ke liye wohi "60,30" jaisi CSV rakhta he. */
  html += '<label for="bkExpLead" style="margin-top:8px;">Kitna pehle remind <span style="font-weight:600; color:var(--muted);">(jitne chahein chunein)</span></label>'
        + '<input type="hidden" id="bkExpLead" value="60,30">'
        + '<div class="tk-exp-quick" id="bkExpLeads">'
        + BK_LEADS.map(function(o){
            return '<button type="button" class="btn small bk-lead' + ((o[0] === 60 || o[0] === 30) ? ' on' : '') + '" data-lead="' + o[0] + '" aria-pressed="' + ((o[0] === 60 || o[0] === 30) ? 'true' : 'false') + '">' + o[1] + '</button>';
          }).join("")
        + '</div>';
  html += '<div class="hint" id="bkExpHint" style="margin-top:6px;">Waqt likhein — kitna baqi he yahan nazar aayega.</div>';
  html += '<div class="trk-actions" style="margin-top:10px;"><button class="btn green" id="bkExpAdd" style="flex:2;">Reminder lagayen</button>'
        + '<button class="btn" id="bkExpCancel" style="display:none;">Cancel</button></div>';
  html += '</div>';

  if(!soon.length){
    html += '<div class="empty">Abhi koi booking expire hone wali nahi. Upar se ek reminder lagayen — maslan “Usama KHI-DXB, aaj 3 baje expire”.</div>';
  } else {
    soon.forEach(function(e){
      var left = Date.parse(e.expAt + ":00") - now;
      var urgent = left < 3 * 3600000;
      var sync = e.remId
        ? '<span class="trk-chip ok" title="Worker par alarm laga hua he">✓ ' + esc(tkExpLeadLabel(e.lead)) + ' pehle</span>'
        : '<button class="btn small bk-exp-retry" data-id="' + esc(e.id) + '" title="Worker par alarm nahi laga — dobara try karein" style="margin-top:0; padding:2px 8px; font-size:11px; background:var(--gold-bg); color:var(--gold);">⚠ Alarm nahi laga — dobara</button>';
      html += '<div class="tk-exp-row' + (urgent ? ' urgent' : '') + '">'
            + '<div style="min-width:0;">'
            + '<b>' + esc(e.client || "") + '</b>'
            + (e.ref ? '<div style="font-size:12.5px; color:var(--muted);">' + esc(e.ref) + '</div>' : '')
            + '<div style="margin-top:4px;">' + sync + '</div>'
            + '</div>'
            + '<div style="text-align:right; flex:0 0 auto;">'
            + '<div class="tk-exp-when">' + esc(tkExpLabel(e.expAt)) + '</div>'
            + '<div style="font-size:11.5px; color:' + (urgent ? 'var(--red); font-weight:700' : 'var(--muted)') + ';">' + esc(tkExpLeft(e.expAt)) + '</div>'
            + '</div>'
            + '<div style="display:flex; gap:6px; flex:0 0 auto;">'
            + '<button class="btn small bk-exp-edit" data-id="' + esc(e.id) + '" title="Edit" style="margin-top:0;">Edit</button>'
            + '<button class="btn small bk-exp-del" data-id="' + esc(e.id) + '" style="margin-top:0; background:var(--red-bg); color:var(--red);">✕</button>'
            + '</div>'
            + '</div>';
    });
  }
  if(past){
    html += '<div class="hint" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">'
          + past + ' purane (guzar chuke) reminder save hain.'
          + '<button class="btn small" id="bkExpClear" style="margin-top:0; padding:3px 9px; font-size:11.5px;">Saaf karein</button></div>';
  }
  html += '</div>';
  return html;
}
/* Card ke saare events — render ke baad dobara bind hote hain */
function bkExpBind(){
  var root = document.getElementById("app");
  if(!root) return;
  var atEl = document.getElementById("bkExpAt");
  var leadEl = document.getElementById("bkExpLead");
  var hintEl = document.getElementById("bkExpHint");
  function hint(){
    if(!hintEl) return;
    var v = tkExpRead();
    if(!v){
      hintEl.innerHTML = "Waqt likhein — kitna baqi he yahan nazar aayega.";
      hintEl.className = "hint";
      return;
    }
    if(tkExpPast(v)){
      hintEl.innerHTML = "⚠ Ye waqt guzar chuka he — aage ka waqt chunein.";
      hintEl.className = "hint tk-exp-note";
      return;
    }
    /* Jo lead pehle hi guzar chuka (40 min baqi aur "1 ghanta pehle") wo nahi aayega */
    var leftMin = (Date.parse(v + ":00") - Date.now()) / 60000;
    var leads = String((leadEl && leadEl.value) || "").split(",").filter(function(x){ return x !== ""; }).map(Number);
    var ok = leads.filter(function(n){ return n < leftMin; });
    var skip = leads.filter(function(n){ return n >= leftMin; });
    hintEl.innerHTML = "<b>" + esc(tkExpLabel(v)) + "</b> (" + esc(tkExpLeft(v)) + ") — remind: "
      + (ok.length ? esc(tkExpLeadLabel(ok.join(","))) + " pehle" : "expire ke waqt")
      + (skip.length ? ' <span style="color:var(--muted); font-weight:600;">(' + esc(tkExpLeadLabel(skip.join(","))) + ' ka waqt nikal chuka)</span>' : "") + ".";
    hintEl.className = "hint tk-exp-note";
  }
  if(atEl) atEl.oninput = hint;
  /* Lead chips — kai ek saath; kam az kam ek hamesha on */
  function leadsSync(){
    var on = [];
    root.querySelectorAll(".bk-lead.on").forEach(function(x){ on.push(Number(x.getAttribute("data-lead"))); });
    on.sort(function(a, b){ return b - a; });
    if(leadEl) leadEl.value = on.join(",");
    hint();
  }
  function leadsSet(csv){
    var want = String(csv || "60,30").split(",").map(Number);
    root.querySelectorAll(".bk-lead").forEach(function(x){
      var on = want.indexOf(Number(x.getAttribute("data-lead"))) >= 0;
      x.classList.toggle("on", on);
      x.setAttribute("aria-pressed", on ? "true" : "false");
    });
    leadsSync();
  }
  root.querySelectorAll(".bk-lead").forEach(function(b){
    b.onclick = function(){
      var on = !b.classList.contains("on");
      if(!on && root.querySelectorAll(".bk-lead.on").length <= 1){ appToast("Kam az kam ek waqt chunein.", true); return; }
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      leadsSync();
    };
  });
  root.querySelectorAll(".tk-exp-q").forEach(function(b){
    b.onclick = function(){
      var mins = Number(b.getAttribute("data-exp-min")) || 0;
      if(!mins) return;
      if(atEl) atEl.value = tkExpLocalInput(Date.now() + mins * 60000);
      root.querySelectorAll(".tk-exp-q").forEach(function(x){ x.classList.remove("on"); });
      b.classList.add("on");
      hint();
    };
  });
  if(bkExpDraft){
    ["bkExpClient", "bkExpRef", "bkExpAt"].forEach(function(id){
      var el = document.getElementById(id);
      if(el && bkExpDraft[id] != null) el.value = bkExpDraft[id];
    });
    leadsSet(bkExpDraft.bkExpLead || "60,30");
  }
  if(bkEditId){
    var editBtn = document.getElementById("bkExpAdd"); if(editBtn) editBtn.textContent = "Reminder update karein";
    var cancelBtn = document.getElementById("bkExpCancel"); if(cancelBtn) cancelBtn.style.display = "";
  }
  hint();

  var addBtn = document.getElementById("bkExpAdd");
  if(addBtn) addBtn.onclick = function(){
    var client = String(((document.getElementById("bkExpClient") || {}).value) || "").trim();
    if(!client){ appToast("Client / booking ka naam likhein.", true); try{ document.getElementById("bkExpClient").focus(); }catch(e){} return; }
    var expAt = tkExpRead();
    if(!expAt){ appToast("Expire hone ka waqt chunein.", true); try{ document.getElementById("bkExpAt").focus(); }catch(e){} return; }
    if(tkExpPast(expAt)){ appToast("Ye waqt guzar chuka he — aage ka waqt chunein.", true); return; }
    var ref = String(((document.getElementById("bkExpRef") || {}).value) || "").trim();
    var lead = (leadEl && leadEl.value) || "60,30";
    if(!Array.isArray(S.bookExps)) S.bookExps = [];
    var e = bkEditId ? S.bookExps.filter(function(x){ return x.id === bkEditId; })[0] : null;
    var dupe = S.bookExps.filter(function(x){ return x !== e && x.client === client && x.expAt === expAt; })[0];
    if(dupe){ appToast("Ye reminder pehle se laga hua he.", true); return; }
    if(e){
      tkExpCancel(e);   // purana alarm hata kar naya lagta he
      e.client = client; e.ref = ref; e.expAt = expAt; e.lead = lead; e.remId = "";
    } else {
      e = { id: uid(), client: client, ref: ref, note: "", expAt: expAt, lead: lead, remId: "", at: Date.now() };
      S.bookExps.push(e);
    }
    bkEditId = null;
    bkExpDraftClear();
    save();
    addBtn.disabled = true; addBtn.textContent = "Lag raha he…";
    tkExpSchedule(e).then(function(rid){
      if(rid){ e.remId = rid; save(); }
      if(currentTab === "tracker") render();
      appToast(rid ? ("⏰ Reminder set — " + tkExpLabel(expAt) + " (" + tkExpLeft(expAt) + ")")
                   : "Reminder save hua magar Worker par alarm nahi laga — list mein ⚠ dabakar dobara try karein.", !rid);
    });
  };

  root.querySelectorAll(".bk-exp-retry").forEach(function(b){
    b.onclick = function(){
      var e = (S.bookExps || []).filter(function(x){ return x.id === b.getAttribute("data-id"); })[0];
      if(!e) return;
      b.disabled = true; b.textContent = "try ho raha…";
      tkExpSchedule(e).then(function(rid){
        if(rid){ e.remId = rid; save(); }
        render();
        appToast(rid ? "✓ Alarm lag gaya." : "⚠ Ab bhi nahi laga — internet / Worker check karein.", !rid);
      });
    };
  });

  var clr = document.getElementById("bkExpClear");
  if(clr) clr.onclick = function(){
    var n0 = (S.bookExps || []).length;
    S.bookExps = (S.bookExps || []).filter(function(x){ return !tkExpPast(x.expAt); });
    save(); render();
    appToast("🧹 " + (n0 - S.bookExps.length) + " purane reminder hata diye.");
  };

  /* Edit — prompt() ki jagah wohi form bhar jata he (mobile par behtar). */
  root.querySelectorAll(".bk-exp-edit").forEach(function(b){
    b.onclick = function(){
      var e = (S.bookExps || []).filter(function(x){ return x.id === b.getAttribute("data-id"); })[0];
      if(!e) return;
      bkEditId = e.id;
      var c = document.getElementById("bkExpClient"); if(c) c.value = e.client || "";
      var r = document.getElementById("bkExpRef"); if(r) r.value = e.ref || "";
      if(atEl) atEl.value = e.expAt || "";
      leadsSet(e.lead || "60,30");
      if(addBtn) addBtn.textContent = "Reminder update karein";
      var cx = document.getElementById("bkExpCancel"); if(cx) cx.style.display = "";
      hint();
      try{ c.scrollIntoView({ behavior:"smooth", block:"center" }); c.focus(); }catch(err){}
    };
  });
  var bkCx = document.getElementById("bkExpCancel");
  if(bkCx) bkCx.onclick = function(){ bkEditId = null; bkExpDraftClear(); render(); };

  root.querySelectorAll(".bk-exp-del").forEach(function(b){
    b.onclick = function(){
      var e = (S.bookExps || []).filter(function(x){ return x.id === b.getAttribute("data-id"); })[0];
      if(!e) return;
      appConfirm("“" + (e.client || "") + "” ka booking expiry reminder hata dein?\n\nSirf reminder hatega — hisaab par koi asar nahi.",
        "Remove reminder?", { okText:"Haan, hatao", cancelText:"Nahi", type:"warning" }).then(function(ok){
        if(!ok) return;
        tkExpCancel(e);
        S.bookExps = (S.bookExps || []).filter(function(x){ return x.id !== e.id; });
        save(); render();
        appToast("⏰ Reminder hata diya.");
      });
    };
  });
}
function tgSend(title, message, opts){
  opts = opts || {};
  if(!opts.force && !tgNotifyOn()){
    /* Chup chaap skip na ho — Settings mein wajah nazar aaye. */
    try{
      if(S.settings){
        S.settings.tgLastOk = false;
        S.settings.tgLastMsg = "Notifications OFF hain — Settings → Team notifications mein tick lagayein";
        S.settings.tgLastAt = Date.now();
        S.settings.tgLastInfo = null;
      }
      var offBox = document.getElementById("tgStatus");
      if(offBox) offBox.innerHTML = tgLastHTML();
    }catch(e){}
    return Promise.resolve(false);
  }
  var chats = tgChatIds();
  var text = String(message || "");
  var ttl = String(title || "AB Travels");
  // Worker relay — Cloudflare se Telegram jata he, is liye ISP block (api.telegram.org)
  // hone par bhi notification pohanchti he. Relay origin check karta he; bot token ki
  // zaroorat nahi. Explicit recipients par error ho to audience ko na badlein.
  var body = { title: ttl, text: text, chats: chats };
  var discord = tgDiscordUrl();
  if(discord) body.discord = discord;
  return tgPost(body, 0)
    .then(function(){ tgMark(true, "", _tgLastResp); return true; })
    .catch(function(e){
      var msg = String((e && e.message) || e);
      tgMark(false, msg, e.resp || null);
      return false;
    });
}
/* ---------- Kharche aur nikasi ki notification (v3.53) ----------
   Hath se dala gaya kharcha, aur jab koi partner (Umair / Sarmad) daftar se raqam le.
   Mahine ke fixed kharche (kiraya, tanker …) app khud dalta he — un par kuch nahi jata.
   Father (Owner) ki nikasi par bhi nahi. */
function expenseNotifyText(desc, amount, date){
  var mid = String(date || "").slice(0, 7);
  return [String(desc || "").trim(), money(amount), date ? dmy(date) : "", /^\d{4}-\d{2}$/.test(mid) ? monthLabel(mid) : ""]
    .filter(Boolean).join(" · ");
}
function drawPartnerName(p){
  var st = (S && S.settings) || {};
  return String((p === "B" ? st.partnerB : st.partnerA) || (p === "B" ? "Partner 2" : "Partner 1")).trim();
}
function drawNotifyText(partner, amount, date, note){
  return [drawPartnerName(partner) + " ne " + money(amount) + " liye", date ? dmy(date) : "", String(note || "").trim()]
    .filter(Boolean).join(" · ");
}
/* ---------- Nayi sale ki notification (v4.08) ----------
   Sales tab se sale add hone par team ko Telegram / Discord par khabar jati he.
   Pehle sirf kharcha aur partner ki nikasi notify karti thi, is liye "sale add hui
   magar koi message nahi aaya" hota tha. Message mein kaam ki baat rehti he —
   client, type, detail/PNR, raqam, tareekh aur paid/baqi (cost aur profit nahi,
   kyunke usi chat mein staff bhi ho sakta he). */
function saleNotifyText(t){
  if(!t) return "";
  var sale = Number(t.sale) || 0, cost = Number(t.cost) || 0;
  var amt = sale > 0 ? money(sale) : (cost > 0 ? "cost " + money(cost) : "");
  var state = t.paid === true ? "Paid" : "Unpaid";
  var due = t.paid === true ? 0 : ticketRemaining(t);
  if(due > 0) state += " — baqi " + money(due);
  return [String(t.client || "").trim(),
    String(t.kind || "").trim(),
    String(t.detail || "").trim(),
    amt, t.date ? dmy(t.date) : "", state].filter(Boolean).join(" · ");
}
/* ---------- filename se client / PNR guess ---------- */
function fileGuess(name){
  var base = String(name || "").replace(/\.[^.]+$/, "");
  var norm = base.toLowerCase().replace(/[^a-z0-9]+/g, "");
  var out = { client:"", pnr:"" };
  var cs = (S.clients || []).slice().sort(function(a, b){ return String(b.name || "").length - String(a.name || "").length; });
  for(var i = 0; i < cs.length; i++){
    var n = String(cs[i].name || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
    if(n.length >= 4 && norm.indexOf(n) >= 0){ out.client = cs[i].name; break; }
  }
  var pools = [];
  (S.tickets || []).forEach(function(t){ if(t && t.pnr) pools.push({ pnr:t.pnr, client:t.client }); });
  (S.invoices || []).forEach(function(v){ var d = v && v.d || {}; if(d.pnr) pools.push({ pnr:d.pnr, client:d.name || (d.paxNames||[])[0] || "" }); });
  for(var k = 0; k < pools.length; k++){
    var p = String(pools[k].pnr || "").trim();
    if(p && norm.indexOf(p.toLowerCase()) >= 0){
      out.pnr = p;
      if(!out.client && pools[k].client) out.client = pools[k].client;
      break;
    }
  }
  if(!out.pnr){
    var parts = base.split(/[-_ ]+/).filter(Boolean);
    var last = parts.length ? parts[parts.length - 1].toUpperCase() : "";
    if(/^[A-Z0-9]{5,8}$/.test(last) && /[0-9]/.test(last)) out.pnr = last;
  }
  return out;
}
/* ---------- upload ---------- */
/* GitHub upload kabhi kabhi pehli koshish par transient fail hota he (network /
   TLS warm-up / 409-5xx). Do dafa khud retry karein — user ko manually dobara
   choose karne ki zaroorat na pade. */
function fileUploadPath(name){
  return "tickets/" + fileDateStamp() + "-" + Math.random().toString(36).slice(2, 8) + "-" + fileSafeName(name);
}
function fileUploadOne(file, meta){
  if(file.size > FILE_MAX) return Promise.reject(new Error(file.name + " is larger than 20 MB"));
  var type = file.type || (/\.pdf$/i.test(file.name) ? "application/pdf" : "application/octet-stream");
  /* Kuch phone/Windows pickers image ka MIME khali chhor dete hain — naam se pehchano. */
  var byExt = /\.(pdf|jpe?g|png|webp|gif|bmp|tiff?|heic|heif)$/i.test(file.name || "");
  var okType = /^application\/pdf$/i.test(type) || /^image\/(jpeg|png|webp|gif|bmp|tiff|heic|heif)$/i.test(type) || byExt;
  if(!okType) return Promise.reject(new Error(file.name + " is not a PDF or image"));
  if(/^application\/octet-stream$/i.test(type) || !type){
    if(/\.pdf$/i.test(file.name)) type = "application/pdf";
    else{ var ext = String(file.name).toLowerCase().match(/\.([a-z0-9]+)$/); type = ext ? "image/" + (ext[1] === "jpg" ? "jpeg" : ext[1]) : type; }
  }
  return fileToB64(file).then(function(b64){
    function put(attempt, path){
      var req;
      try{
        req = ghApi("/contents/" + filePathEncode(path), "PUT", {
          message: "Ticket file: " + file.name,
          content: b64
        }, { timeoutMs: 25000 });
      }catch(e){ req = Promise.reject(e); }
      return req.then(function(j){ return { j:j, path:path }; }, function(e){
        if(attempt < 3){
          return new Promise(function(res, rej){
            setTimeout(function(){
              put(attempt + 1, fileUploadPath(file.name)).then(res, rej);
            }, 800 * (attempt + 1));
          });
        }
        throw e;
      });
    }
    return put(0, fileUploadPath(file.name));
  }).then(function(res){
    var j = res.j, path = res.path;
    if(!j || typeof j !== "object" || !j.content) throw new Error("GitHub upload confirm nahi hua — dobara try karein");
    var entry = {
      id: fileUid(),
      title: file.name,
      name: file.name,
      file: path,
      size: file.size,
      type: type,
      client: meta.client || "",
      pnr: String(meta.pnr || "").toUpperCase(),
      note: meta.note || "",
      uploadedAt: Date.now(),
      sha: (j && j.content && j.content.sha) || ""
    };
    if(!Array.isArray(S.fileTickets)) S.fileTickets = [];
    S.fileTickets.push(entry);
    return entry;
  });
}
function fileOnPick(input){
  var fs = input && input.files;
  if(!fs || !fs.length) return;
  var g = fileGuess(fs[0].name);
  var cEl = document.getElementById("fileClient");
  var pEl = document.getElementById("filePnr");
  if(cEl && !cEl.value && g.client) cEl.value = g.client;
  if(pEl && !pEl.value && g.pnr) pEl.value = g.pnr;
  /* v3.29: file chunte hi upload — alag "Upload" button nahi dabana parta. */
  fileUploadAll();
}
var fileUploading = false;
function fileUploadAll(){
  var input = document.getElementById("fileInput");
  var fs = input && input.files ? input.files : null;
  if(!fs || !fs.length){ fileSetFlash("Pehle files choose karein.", true); render(); return; }
  if(!githubSyncConfigured()){
    fileSetFlash("GitHub sync off hai — Settings → GitHub Sync mein token save karein, phir upload karein.", true);
    render(); return;
  }
  var meta = {
    client: ((document.getElementById("fileClient") || {}).value || "").trim(),
    pnr: ((document.getElementById("filePnr") || {}).value || "").trim().toUpperCase(),
    note: ((document.getElementById("fileNote") || {}).value || "").trim()
  };
  var arr = [];
  for(var i = 0; i < fs.length; i++) arr.push(fs[i]);
  if(fileUploading){ fileSetFlash("Pichli upload chal rahi he — thora intezar karein.", true); return; }
  fileUploading = true;
  var idx = 0, failed = 0, lastErr = "";
  var btn = document.getElementById("filePick");
  if(btn){ btn.disabled = true; btn.textContent = "Uploading…"; }
  function setMsg(m){
    fileSetFlash(m);
    var st = document.getElementById("fileStatus");
    if(st){ st.textContent = m; st.style.color = "var(--muted)"; }
  }
  function next(){
    if(idx >= arr.length){
      fileUploading = false;
      try{ input.value = ""; }catch(e){}
      saveNow(function(){});
      var okCount = arr.length - failed;
      if(okCount > 0 && !meta.silent){
        try{
          tgSend("New ticket file" + (okCount > 1 ? "s (" + okCount + ")" : ""),
            [meta.client, meta.pnr ? ("PNR " + meta.pnr) : "", okCount + " file(s)"]
              .filter(Boolean).join(" · "));
        }catch(e){}
      }
      fileSetFlash((failed ? "⚠ " : "✓ ") + (arr.length - failed) + " file(s) uploaded" + (failed ? (" — " + failed + " failed" + (lastErr ? " (" + lastErr + ")" : "")) : "") + ". Baqi devices par sync hoti hai.", !!failed);
      render();
      return;
    }
    var f = arr[idx++];
    setMsg("Uploading " + idx + " of " + arr.length + " — " + f.name + " (" + fileSizeTxt(f.size) + ")");
    var upP;
    try{ upP = fileUploadOne(f, meta); }
    catch(e){ upP = Promise.reject(e); }
    upP.then(function(){ next(); }, function(e){
      failed++; lastErr = String((e && e.message) || e);
      console.error(e); next();
    });
  }
  next();
}
/* ---------- row / view ---------- */
function fileRow(f){
  var kind = f.kind || "file";
  var when = f.uploadedAt ? new Date(f.uploadedAt).toLocaleString() : "";
  var label = f.client || f.title || f.name || (kind === "link" ? "Link" : kind === "note" ? "Note" : "File");
  var search = (label + " " + (f.pnr || "") + " " + (f.name || "") + " " + (f.note || "") + " " + (f.url || "") + " " + (f.text || "")).toLowerCase();
  var tag = kind === "link" ? ' <span class="pill">LINK</span>' : kind === "note" ? ' <span class="pill">NOTE</span>' : '';
  var meta = "";
  if(kind === "link") meta = esc(f.url || "");
  else if(kind === "note") meta = esc(String(f.text || "").replace(/\s+/g, " ").slice(0, 140)) + (String(f.text || "").length > 140 ? "…" : "");
  else meta = esc(f.name || "") + ' · ' + fileSizeTxt(f.size);
  var buttons = "";
  if(kind === "link"){
    buttons = '<button class="btn small file-wa" data-id="' + esc(f.id) + '">WhatsApp</button>'
      + '<button class="btn small file-open" data-id="' + esc(f.id) + '">Open link</button>'
      + '<button class="btn small file-copy" data-id="' + esc(f.id) + '">Copy</button>'
      + '<button class="del file-del" data-id="' + esc(f.id) + '" aria-label="Delete ticket file">✕</button>';
  } else if(kind === "note"){
    buttons = '<button class="btn small file-wa" data-id="' + esc(f.id) + '">WhatsApp</button>'
      + '<button class="btn small file-open" data-id="' + esc(f.id) + '">View</button>'
      + '<button class="btn small file-copy" data-id="' + esc(f.id) + '">Copy</button>'
      + '<button class="del file-del" data-id="' + esc(f.id) + '" aria-label="Delete note">✕</button>';
  } else {
    buttons = '<button class="btn small file-wa" data-id="' + esc(f.id) + '">WhatsApp</button>'
      + '<button class="btn small file-share" data-id="' + esc(f.id) + '">Share</button>'
      + '<button class="btn small file-open" data-id="' + esc(f.id) + '">Open</button>'
      + '<button class="btn small file-save" data-id="' + esc(f.id) + '" title="Download" aria-label="Download file"><svg class="ib" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/></svg></button>'
      + '<button class="del file-del" data-id="' + esc(f.id) + '" aria-label="Delete ticket file">✕</button>';
  }
  var detail = kind === "note"
    ? '<div id="fileText-' + esc(f.id) + '" style="display:none; white-space:pre-wrap; word-break:break-word; margin-top:8px; padding:8px 10px; border:1px dashed var(--line); border-radius:10px; font-size:12.5px;">' + esc(f.text || "") + '</div>'
    : '';
  return '<div data-search="' + esc(search) + '" style="border:1px solid var(--line); border-radius:12px; padding:12px; margin-bottom:10px;">'
    + '<div style="display:flex; justify-content:space-between; gap:8px; align-items:flex-start;">'
    + '<div style="min-width:0;">'
    + '<b>' + esc(label) + '</b>' + tag + ' '
    + (f.pnr ? '<span class="pill">PNR ' + esc(f.pnr) + '</span>' : '')
    + '<div style="font-size:12.5px; color:var(--muted); word-break:break-word;">'
    + meta
    + (when ? ' · ' + esc(when) : '')
    + '</div>'
    + (f.note ? '<div style="font-size:12px; color:var(--muted);">' + esc(f.note) + '</div>' : '')
    + '</div></div>'
    + '<div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;">' + buttons + '</div>'
    + detail
    + '</div>';
}
function viewFiles(){
  var files = (S.fileTickets || []).slice().sort(function(a, b){ return (Number(b.uploadedAt) || 0) - (Number(a.uploadedAt) || 0); });
  var cs = (S.clients || []).slice().sort(function(a, b){ return String(a.name || "").localeCompare(String(b.name || "")); });
  var html = "";
  if(!githubSyncConfigured()){
    html += '<div class="card" style="border-color:var(--red);"><b style="color:var(--red);">GitHub sync off hai</b>'
          + '<div class="hint">Files sab devices par share karne ke liye Settings → GitHub Sync mein token save karein.</div></div>';
  }
  html += '<div class="card" id="fileDrop"><h2>Ticket files — all devices</h2>'
        + '<div class="hint">Ticket ki PDF/tasveer yahan upload karein (ya PC se drag kar ke chhorein). File private GitHub repo mein save hoti hai aur aapke mobile, Sarmad aur staff — sab ko list mein khud nazar aati hai. Jis ka client ho wo WhatsApp se bhej de.</div>'
        + '<div class="row" style="margin-top:10px;">'
        + '<div><label for="fileClient">Client / passenger</label><input id="fileClient" list="fileClientNames" placeholder="Client name" autocomplete="off"><datalist id="fileClientNames">'
        + cs.map(function(c){ return '<option value="' + esc(c.name) + '">'; }).join("")
        + '</datalist></div>'
        + '<div><label for="filePnr">PNR (optional)</label><input id="filePnr" placeholder="ABC123" style="text-transform:uppercase;" autocomplete="off"></div>'
        + '</div>'
        + '<div class="row" style="margin-top:8px;">'
        + '<div><label for="fileNote">Note (optional)</label><input id="fileNote" placeholder="e.g. Umrah package invoice"></div>'
        + '</div>'
        + '<div style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap; align-items:center;">'
        + '<button class="btn primary" id="filePick">Choose &amp; upload file(s)</button>'
        + '<button class="btn" id="fileRefresh">↻ Refresh</button>'
        + '<input type="file" id="fileInput" accept="application/pdf,image/*" multiple style="display:none;">'
        + '</div>'
        + '<div class="hint" id="fileStatus" style="margin-top:8px; font-weight:600;'
        + (fileFlash ? ' color:' + (fileFlash.bad ? 'var(--red)' : 'var(--green)') + ';' : '') + '">'
        + (fileFlash ? esc(fileFlash.msg) : '') + '</div>'
        + '<div class="hint">File chunte (ya drag karte) hi upload shuru ho jati he — Client / PNR / Note pehle likh dein (khali hon to file ke naam se khud bhar jate hain). PDF / JPG / PNG, max 20 MB per file. Phone par PDF share karne se WhatsApp mein file khud attach ho jati hai; PC par file download hoti hai aur WhatsApp Web khulta hai.</div>'
        + '</div>';
  html += '<div class="card" id="pasteCard"><h2>Paste link / document</h2>'
        + '<div class="hint" style="margin-top:0;">Google Drive link, airline booking link, ya document ka text yahan paste karein. Ye entries Ticket Files mein sab ko dikhengi — lekin in par <b>koi notification nahi</b> jayegi.</div>'
        + '<div class="row" style="margin-top:10px;">'
        + '<div><label for="pasteKind">Type</label><select id="pasteKind"><option value="link">Link</option><option value="note">Note / document text</option></select></div>'
        + '<div><label for="pasteTitle">Title</label><input id="pasteTitle" placeholder="e.g. Dubai ticket — Google Drive" autocomplete="off"></div>'
        + '</div>'
        + '<div class="row" style="margin-top:8px;">'
        + '<div><label for="pasteClient">Client (optional)</label><input id="pasteClient" list="fileClientNames" placeholder="Client name" autocomplete="off"></div>'
        + '<div><label for="pastePnr">PNR (optional)</label><input id="pastePnr" placeholder="ABC123" style="text-transform:uppercase;" autocomplete="off"></div>'
        + '</div>'
        + '<div id="pasteLinkWrap" style="margin-top:8px;"><label for="pasteUrl">Link (URL)</label><input id="pasteUrl" placeholder="https://drive.google.com/..." inputmode="url" autocomplete="off"></div>'
        + '<div id="pasteTextWrap" style="display:none; margin-top:8px;"><label for="pasteText">Document text / note</label><textarea id="pasteText" rows="4" placeholder="Yahan document ka text paste karein (max 4000 characters)…" style="width:100%; min-height:90px;"></textarea></div>'
        + '<div style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;">'
        + '<button class="btn primary" id="pasteSave">＋ Add to Ticket Files</button>'
        + '<button class="btn" id="pasteClip">Paste from clipboard</button>'
        + '</div>'
        + '<div class="hint" id="pasteStatus" style="margin-top:8px; font-weight:600;"></div>'
        + '<div class="hint">Clipboard se PDF/image paste karein to file upload hogi. Text/URL paste karein to form khud bhar jayega. Bara document ho to Google Drive link paste karein (GitHub storage bachta hai).</div>'
        + '</div>';
  html += '<div class="card"><h2>All ticket files (' + files.length + ')</h2><div id="fileWait"></div>';
  if(files.length){
    html += '<input type="search" id="fileSearch" aria-label="File search" placeholder="Client / PNR / file name se dhoondein…" style="margin-bottom:8px;">'
          + '<div id="fileSearchCount" class="hint" role="status"></div><div id="fileList">';
    files.forEach(function(f){ html += fileRow(f); });
    html += '</div>';
  } else {
    html += abEmpty("folder", 'Abhi koi file upload nahi hui. Upar se PDF choose karein — chunte hi upload ho jati he.');
  }
  if(fileSyncInfo.at){
    html += '<div class="hint" style="margin-top:4px;">Last GitHub check: '
          + esc(new Date(fileSyncInfo.at).toLocaleTimeString())
          + ' — ' + esc(syncStatusMsg || (fileSyncInfo.ok ? "✓ updated" : "local list shown"))
          + (fileSyncInfo.recovered ? ' · ' + fileSyncInfo.recovered + ' missing file(s) wapas mili' : '') + '</div>';
  }
  html += '<div class="hint">List GitHub sync se aati hai — app kholne ya tab par wapas aane par khud update hoti hai. File pehli dafa kholne par download hoti hai, phir device par cache rehti hai.</div>';
  html += '</div>';
  return html;
}
/* ---------- paste link / note / document ---------- */
function filePasteStatus(msg, bad){
  var s = document.getElementById("pasteStatus");
  if(s){ s.textContent = msg || ""; s.style.color = bad ? "var(--red)" : "var(--green)"; }
}
function fileNormalizeUrl(u){
  u = String(u || "").trim();
  if(!u) return "";
  if(!/^[a-z][a-z0-9+.-]*:\/\//i.test(u)) u = "https://" + u;
  try{
    var x = new URL(u);
    return /^https?:$/i.test(x.protocol) ? x.href : "";
  }catch(e){ return ""; }
}
function fileCopyText(t){
  t = String(t || "");
  var fb = function(){
    var ta = document.createElement("textarea");
    ta.value = t; document.body.appendChild(ta); ta.select();
    try{ document.execCommand("copy"); }catch(e){}
    document.body.removeChild(ta);
  };
  if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).catch(fb);
  else fb();
}
function fileAddLinkNote(kind, title, url, text, client, pnr){
  var fallback = kind === "link" ? (url || "Link") : "Note";
  var e = {
    id: fileUid(),
    kind: kind,
    title: title || fallback,
    name: title || fallback,
    url: kind === "link" ? (url || "") : "",
    text: kind === "note" ? (text || "") : "",
    client: client || "",
    pnr: String(pnr || "").toUpperCase(),
    note: "",
    size: kind === "note" ? String(text || "").length : 0,
    type: kind === "link" ? "text/uri-list" : "text/plain",
    uploadedAt: Date.now()
  };
  if(!Array.isArray(S.fileTickets)) S.fileTickets = [];
  S.fileTickets.push(e);
  return e;
}
function filePasteKindChanged(){
  var kind = (document.getElementById("pasteKind") || {}).value || "link";
  var lw = document.getElementById("pasteLinkWrap");
  var tw = document.getElementById("pasteTextWrap");
  if(lw) lw.style.display = kind === "link" ? "" : "none";
  if(tw) tw.style.display = kind === "note" ? "" : "none";
}
function fileSilentUpload(file){
  if(!file) return Promise.resolve();
  if(!githubSyncConfigured()){
    filePasteStatus("GitHub sync off hai — Settings → GitHub Sync mein token save karein.", true);
    return Promise.resolve();
  }
  var meta = {
    client: ((document.getElementById("pasteClient") || {}).value || "").trim(),
    pnr: ((document.getElementById("pastePnr") || {}).value || "").trim(),
    note: "Pasted document"
  };
  filePasteStatus("Uploading " + file.name + " (" + fileSizeTxt(file.size) + ")…");
  return fileUploadOne(file, meta).then(function(){
    saveNow(function(){});
    try{
      tgSend("New ticket file (pasted)", [meta.client, meta.pnr ? ("PNR " + meta.pnr) : "", file.name]
        .filter(Boolean).join(" · "));
    }catch(e){}
    fileSetFlash("✓ Pasted document uploaded");
    render();
  }).catch(function(e){
    filePasteStatus("Upload failed — " + ((e && e.message) || e), true);
  });
}
function filePasteSave(){
  var kind = (document.getElementById("pasteKind") || {}).value || "link";
  var title = ((document.getElementById("pasteTitle") || {}).value || "").trim();
  var client = ((document.getElementById("pasteClient") || {}).value || "").trim();
  var pnr = ((document.getElementById("pastePnr") || {}).value || "").trim();
  var url = "", text = "";
  if(kind === "link"){
    url = fileNormalizeUrl((document.getElementById("pasteUrl") || {}).value);
    if(!url){ alert("Enter a valid http/https link."); return; }
  } else {
    text = String((document.getElementById("pasteText") || {}).value || "").trim();
    if(!text){ alert("Paste the document text or note first."); return; }
    if(text.length > 4000){ alert("Note is too long (max 4000 characters). Upload the document as a PDF or paste a Drive link instead."); return; }
  }
  fileAddLinkNote(kind, title, url, text, client, pnr);
  saveNow(function(){});
  fileSetFlash("✓ Link/note added — no notification sent.");
  render();
}
function fileClipboardPaste(){
  if(!(navigator.clipboard && navigator.clipboard.read)){
    filePasteStatus("This browser does not support the clipboard button — click the text box and press Ctrl+V.", true);
    return;
  }
  filePasteStatus("Reading clipboard…");
  navigator.clipboard.read().then(function(items){
    var fileItem = null, fileType = "", textItem = null;
    (items || []).forEach(function(it){
      (it.types || []).forEach(function(t){
        if(!fileItem && (t === "application/pdf" || /^image\//i.test(t))){ fileItem = it; fileType = t; }
        if(!textItem && t === "text/plain") textItem = it;
      });
    });
    var textP = textItem ? textItem.getType("text/plain").then(function(b){ return b.text(); }).catch(function(){ return ""; }) : Promise.resolve("");
    return textP.then(function(text){
      if(fileItem){
        return fileItem.getType(fileType).then(function(blob){
          var ext = fileType === "application/pdf" ? ".pdf" : (/png/i.test(fileType) ? ".png" : (/jpe?g/i.test(fileType) ? ".jpg" : ".img"));
          var name = "pasted-" + fileDateStamp() + "-" + Math.random().toString(36).slice(2, 6) + ext;
          return fileSilentUpload(new File([blob], name, { type: fileType }));
        });
      }
      if(text && text.trim()){
        var clean = text.trim();
        var u = fileNormalizeUrl(clean);
        var k = document.getElementById("pasteKind");
        if(u && !/\s/.test(clean)){
          if(k) k.value = "link";
          var ue = document.getElementById("pasteUrl"); if(ue) ue.value = u;
          var te = document.getElementById("pasteTitle"); if(te && !te.value) te.value = "Pasted link";
        } else {
          if(k) k.value = "note";
          var xe = document.getElementById("pasteText"); if(xe) xe.value = clean.slice(0, 4000);
          var tt = document.getElementById("pasteTitle"); if(tt && !tt.value) tt.value = "Pasted note";
        }
        filePasteKindChanged();
        filePasteStatus("✓ Clipboard pasted — check it and press Add.");
      } else {
        filePasteStatus("No text, PDF or image found in the clipboard.", true);
      }
    });
  }).catch(function(e){
    filePasteStatus("Clipboard permission was not granted — click the text box and press Ctrl+V.", true);
  });
}
/* ---------- actions ---------- */
function fileStatusLive(msg, bad){
  fileSetFlash(msg, bad);
  var st = document.getElementById("fileStatus");
  if(st){ st.textContent = msg || ""; st.style.color = bad ? "var(--red)" : "var(--green)"; }
}
function fileOpenEntry(f){
  var kind = f.kind || "file";
  if(kind === "link"){
    try{ window.open(f.url, "_blank", "noopener"); }catch(e){}
    return;
  }
  if(kind === "note"){
    var d = document.getElementById("fileText-" + f.id);
    if(d) d.style.display = d.style.display === "none" ? "block" : "none";
    return;
  }
  var w = null;
  try{ w = window.open("", "_blank"); }catch(e){}
  fileStatusLive("File load ho rahi hai…");
  fileBlobFor(f).then(function(blob){
    /* Purani uploaded SVG files bhi browser window mein na khulein — blob URL
       par script chal sakti he. Sirf download (v3.75). */
    if(/svg/i.test(String(blob.type || "")) || /\.svg(?:$|[?#])/i.test(String(f.name || f.title || ""))){
      if(w && !w.closed){ try{ w.close(); }catch(x){} }
      fileDownloadBlob(blob, f.name || f.title || "file.svg");
      fileStatusLive("SVG file download ho gayi — browser mein open nahi ki jaati.");
      return;
    }
    var url = URL.createObjectURL(blob);
    if(w && !w.closed){ try{ w.opener = null; }catch(e){} w.location.href = url; }
    else fileDownloadBlob(blob, f.name);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 60000);
    fileStatusLive("");
  }).catch(function(e){
    if(w && !w.closed){ try{ w.close(); }catch(x){} }
    fileStatusLive("File nahi khuli — " + ((e && e.message) || e), true);
  });
}
function fileShareEntry(f, target){
  var kind = f.kind || "file";
  if(kind === "link" || kind === "note"){
    var body = kind === "link" ? (f.url || "") : (f.text || "");
    var line = [f.title || f.client || "", (f.title && f.client) ? f.client : "", f.pnr ? ("PNR " + f.pnr) : ""]
      .filter(Boolean).join(" · ");
    var text = (line ? line + "\n\n" : "") + body;
    var phone = fileClientPhone(f.client);
    if(target === "wa" && !navigator.share && !phone){
      var typed = window.prompt("Client ka WhatsApp number (e.g. 03001234567):", "");
      if(typed === null) return;
      phone = String(typed || "").trim();
    }
    if(navigator.share){
      navigator.share({ title:f.title || "AB Travels", text:text }).then(function(){ fileStatusLive(""); }, function(e){
        if(e && e.name === "AbortError") return;
        fileCopyText(text);
        fileStatusLive("Copy ho gaya — WhatsApp mein paste kar dein.", true);
      });
      return;
    }
    fileCopyText(text);
    if(target === "wa"){
      try{ window.open("https://wa.me/" + fileWaDigits(phone) + "?text=" + encodeURIComponent(text), "_blank", "noopener"); }catch(e){}
      fileStatusLive("Link/note copy ho gaya — WhatsApp mein paste kar dein.");
    } else {
      fileStatusLive("✓ Copy ho gaya.");
    }
    return;
  }
  fileStatusLive("File tayyar ho rahi hai…");
  fileBlobFor(f).then(function(blob){
    var file = null;
    try{ file = new File([blob], f.name || "ticket.pdf", { type: f.type || blob.type || "application/pdf" }); }catch(e){ file = null; }
    var canFileShare = !!(navigator.share && file && navigator.canShare && navigator.canShare({ files:[file] }));
    // Phone: share sheet — sirf file, koi extra caption/text nahi
    if(canFileShare){
      return navigator.share({ files:[file] }).then(function(){
        fileStatusLive("");
      });
    }
    // Desktop / old browser: PDF download + WhatsApp Web (phone number agar client record mein hai)
    var phone = fileClientPhone(f.client);
    if(target === "wa" && !phone){
      var typed = window.prompt("Client ka WhatsApp number (e.g. 03001234567):", "");
      if(typed === null){ fileStatusLive(""); return; }
      phone = String(typed || "").trim();
      if(phone && f.client){
        var c = (S.clients || []).filter(function(x){ return String(x.name || "").trim().toLowerCase() === String(f.client).trim().toLowerCase(); })[0];
        if(c && !c.phone){ c.phone = phone; save(); }
        else if(!c && confirm("Is number ko client \"" + f.client + "\" ke sath save karein?")){
          if(!Array.isArray(S.clients)) S.clients = [];
          S.clients.push({ id: uid(), name:f.client, phone:phone, nic:"", passExp:"", note:"" });
          save();
        }
      }
    }
    fileDownloadBlob(blob, f.name);
    if(target === "wa"){
      var url = "https://wa.me/" + fileWaDigits(phone);
      try{ window.open(url, "_blank", "noopener"); }catch(e){}
      fileStatusLive("PDF download ho gayi — WhatsApp Web mein attach kar dein.");
    } else {
      fileStatusLive("PDF download ho gayi. LocalSend / Blip / Email mein file select karein.");
    }
  }).catch(function(e){
    if(e && e.name === "AbortError"){ fileStatusLive(""); return; }
    if(e && e.name === "NotAllowedError"){
      // User activation khatam ho gaya (bara PDF) — download + WhatsApp Web fallback
      fileBlobFor(f).then(function(b){
        fileDownloadBlob(b, f.name);
        if(target === "wa"){
          try{ window.open("https://wa.me/" + fileWaDigits(fileClientPhone(f.client)), "_blank", "noopener"); }catch(x){}
          fileStatusLive("PDF download ho gayi — WhatsApp Web mein attach kar dein.");
        } else {
          fileStatusLive("PDF download ho gayi.");
        }
      });
      return;
    }
    fileStatusLive("Share nahi ho saka — " + ((e && e.message) || e), true);
  });
}
function fileDeleteEntry(f){
  var kind = f.kind || "file";
  var what = kind === "link" ? "link" : kind === "note" ? "note" : "file";
  if(!confirm("Delete this " + what + " from all devices?" + (kind === "file" ? "\n\nThe file will also be removed from GitHub." : ""))) return;
  if(kind !== "file"){
    S.fileTickets = (S.fileTickets || []).filter(function(x){ return x.id !== f.id; });
    fileAddTombstone(f.id, f.file);
    saveNow(function(){ fileSetFlash("✓ Deleted."); render(); });
    return;
  }
  fileSetFlash("Deleting…"); render();
  var path = "/contents/" + filePathEncode(f.file);
  function delWith(sha){
    return ghApi(path, "DELETE", { message:"Delete ticket file: " + (f.name || ""), sha: sha });
  }
  var p = f.sha ? delWith(f.sha).catch(function(){ return ghApi(path).then(function(j){ return delWith(j.sha); }); })
                : ghApi(path).then(function(j){ return delWith(j.sha); });
  p.then(function(){
    S.fileTickets = (S.fileTickets || []).filter(function(x){ return x.id !== f.id; });
    fileAddTombstone(f.id, f.file);
    delete fileBlobMem[f.id];
    fileCacheDel(f.id);
    saveNow(function(){
      fileSetFlash("✓ File delete ho gayi. Doosre devices par next sync par hat jayegi.");
      render();
    });
  }).catch(function(e){
    fileSetFlash("Delete nahi hua — " + ((e && e.message) || e), true);
    render();
  });
}
function bindFilesTab(app){
  var pick = document.getElementById("filePick");
  var input = document.getElementById("fileInput");
  if(pick && input) pick.onclick = function(){ input.value = ""; input.click(); };
  if(input) input.onchange = function(){ fileOnPick(input); };
  // PC se seedha drag & drop
  var drop = document.getElementById("fileDrop");
  if(drop && input){
    drop.ondragover = function(e){ e.preventDefault(); drop.style.borderColor = "var(--blue)"; };
    drop.ondragleave = function(){ drop.style.borderColor = ""; };
    drop.ondrop = function(e){
      e.preventDefault(); drop.style.borderColor = "";
      try{
        var list = e.dataTransfer && e.dataTransfer.files;
        if(list && list.length){ input.files = list; fileOnPick(input); }
      }catch(x){}
    };
  }
  var rf = document.getElementById("fileRefresh");
  if(rf) rf.onclick = function(){
    if(!githubSyncConfigured()){ fileSetFlash("GitHub sync off hai.", true); render(); return; }
    rf.disabled = true;
    fileSetFlash("GitHub se latest list aa rahi hai…"); render();
    filesSyncedAt = Date.now();
    fileRefreshList(function(ok, n){
      fileSetFlash(ok
        ? ("✓ List update ho gayi." + (n ? " " + n + " missing file(s) GitHub se wapas mili." : ""))
        : "GitHub se list nahi aayi — jo local list hai wo dikh rahi hai.", !ok);
      if(currentTab === "files") render();
    });
  };
  var search = document.getElementById("fileSearch");
  if(search) search.oninput = function(){
    var q = String(this.value || "").trim().toLowerCase();
    var shown = 0, files = app.querySelectorAll("#fileList [data-search]");
    files.forEach(function(r){
      r.style.display = (!q || String(r.getAttribute("data-search") || "").indexOf(q) >= 0) ? "" : "none";
      if(!r.style.display) shown++;
    });
    document.getElementById("fileSearchCount").textContent = q ? (shown ? shown + " of " + files.length + " files" : "No matching files") : "";
  };
  app.querySelectorAll(".file-wa").forEach(function(b){
    b.onclick = function(){ var f = fileEntry(b.getAttribute("data-id")); if(f) fileShareEntry(f, "wa"); };
  });
  app.querySelectorAll(".file-share").forEach(function(b){
    b.onclick = function(){ var f = fileEntry(b.getAttribute("data-id")); if(f) fileShareEntry(f, "share"); };
  });
  app.querySelectorAll(".file-open").forEach(function(b){
    b.onclick = function(){ var f = fileEntry(b.getAttribute("data-id")); if(f) fileOpenEntry(f); };
  });
  app.querySelectorAll(".file-save").forEach(function(b){
    b.onclick = function(){
      var f = fileEntry(b.getAttribute("data-id"));
      if(!f) return;
      fileBlobFor(f).then(function(blob){ fileDownloadBlob(blob, f.name); }, function(e){ alert("Download nahi hua — " + e.message); });
    };
  });
  app.querySelectorAll(".file-del").forEach(function(b){
    b.onclick = function(){ var f = fileEntry(b.getAttribute("data-id")); if(f) fileDeleteEntry(f); };
  });
  app.querySelectorAll(".file-copy").forEach(function(b){
    b.onclick = function(){
      var f = fileEntry(b.getAttribute("data-id"));
      if(!f) return;
      fileCopyText((f.kind === "link") ? (f.url || "") : (f.text || ""));
      fileStatusLive("✓ Copy ho gaya.");
    };
  });
  // ===== Paste link / note / document =====
  var pKind = document.getElementById("pasteKind");
  if(pKind) pKind.onchange = filePasteKindChanged;
  filePasteKindChanged();
  var pSave = document.getElementById("pasteSave");
  if(pSave) pSave.onclick = filePasteSave;
  var pClip = document.getElementById("pasteClip");
  if(pClip) pClip.onclick = fileClipboardPaste;
  var pText = document.getElementById("pasteText");
  if(pText){
    pText.addEventListener("paste", function(e){
      var items = e.clipboardData && e.clipboardData.items;
      if(!items) return;
      for(var i = 0; i < items.length; i++){
        if(items[i].kind === "file"){
          var file = items[i].getAsFile();
          if(file){ e.preventDefault(); fileSilentUpload(file); return; }
        }
      }
    });
  }
}
