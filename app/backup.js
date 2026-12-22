/* ================= GITHUB BACKUP ================= */
/* Private sync/backup: GitHub PAT and Ignav API key stay device-local.
   Telegram bot token, Ignav proxy URL and OCR key sync with the private data. */
function ghStripSecretsForSave(s){
  if(!s) return s;
  var c = JSON.parse(JSON.stringify(s));
  if(c.settings){
    delete c.settings.githubPat;
    delete c.settings.ignavKey;
    delete c.settings.ntfyTopic;    // ntfy system removed (v2.37) — Telegram ab
    delete c.settings.ntfyServer;
    delete c.settings.ntfyOn;
  }
  return c;
}
function ghRepo(){
  var r = String(S.settings.githubRepo||"").trim() || "travel-office-hisab-backup";
  if(r.indexOf("/") < 0) r = "abtravels/" + r;
  return r;
}
function ghApi(path, method, body, opts){
  if(OFFICE_TEST) return Promise.reject(new Error('Offline test mode'));
  var pat = String(S.settings.githubPat||"").trim();
  if(!pat) return Promise.reject(new Error("Token missing — pehle Settings mein GitHub token save karein."));
  var init = { method: method||"GET",
    headers: { "Authorization":"token "+pat, "Accept":"application/vnd.github+json", "User-Agent":"AB-Travels" } };
  if(body !== undefined && body !== null){ init.headers["Content-Type"]="application/json"; init.body = JSON.stringify(body); }
  else init.cache = "no-store";   // GitHub GET 60s cache hota he — sync ko hamesha taza file chahiye
  /* v4.13: upload jaise calls ke liye timeout — warna pehli koshish network par
     latak jati thi aur user ko lagta tha file upload nahi hui. */
  var timer = null;
  if(opts && opts.timeoutMs && typeof AbortController !== "undefined"){
    try{
      var ctrl = new AbortController();
      init.signal = ctrl.signal;
      timer = setTimeout(function(){ try{ ctrl.abort(); }catch(e){} }, opts.timeoutMs);
    }catch(e){}
  }
  function clearTm(){ if(timer){ try{ clearTimeout(timer); }catch(e){} timer = null; } }
  return fetch("https://api.github.com/repos/"+ghRepo()+path, init).then(function(r){
    return r.text().then(function(t){
      var j = null; try{ j = JSON.parse(t); }catch(e){}
      if(!r.ok){ var er = new Error((j && j.message) || ("GitHub error "+r.status)); er.status = r.status; throw er; }
      return j;
    });
  }, function(e){
    var aborted = e && (e.name === "AbortError" || /abort/i.test(String(e.message || "")));
    throw new Error(aborted ? "GitHub timeout — internet check karein" : ("Network error — GitHub se rabta nahi hua (" + ((e && e.message) || e) + ")"));
  }).then(function(j){ clearTm(); return j; }, function(e){ clearTm(); throw e; });
}
/* App ke backup se data wapas load — Google/file/GitHub restore teeno isi se */
function applyBackupData(data){
  if(!data || !data.settings) throw new Error("wrong file");
  var keepUrl = S.settings.syncUrl, keepId = S.settings.importId, keepPat = S.settings.githubPat || "", keepRepo = S.settings.githubRepo || "";
  var bakUrl = data.settings.syncUrl || "", bakId = data.settings.importId || "", bakRepo = data.settings.githubRepo || "";

  mergeMissingAppData(data, S);   // purane backup file mein naye sections na hon to local data bachayein
  if(!OFFICE_TEST) syncGuardSales(S,data);
  S = data;
  ensureSettings(S);
  // Is device ka Google sync + GitHub backup token barqarar rakhein (backup mein token nahi hota)
  if(!bakUrl && keepUrl) S.settings.syncUrl = keepUrl;
  if(!bakId && keepId) S.settings.importId = keepId;
  if(!S.settings.githubPat && keepPat) S.settings.githubPat = keepPat;
  if(!bakRepo && keepRepo) S.settings.githubRepo = keepRepo;
  _monthAgg = null;
  migrateAutoQarza();
  S.__ts = Date.now();
  save(); selectedMonth = null; render();
}
function setGhStatus(msg, bad){
  var el = document.getElementById("ghStatus"); if(!el) return;
  el.textContent = msg; el.style.color = bad ? "var(--red)" : "var(--green)";
  if(!bad && msg.endsWith('…')) el.insertAdjacentHTML('beforeend',abSkeleton(2));
}
function ghBakPush(){
  var d = new Date(); function p2(n){ return String(n).padStart(2,"0"); }
  var stamp = d.getFullYear()+p2(d.getMonth()+1)+p2(d.getDate())+"-"+p2(d.getHours())+p2(d.getMinutes())+p2(d.getSeconds());
  var clean = ghStripSecretsForSave(S);
  var content = btoa(unescape(encodeURIComponent(JSON.stringify(clean, null, 2))));
  setGhStatus("GitHub par bhej rahe hain…");
  return ghApi("/contents/backups/hisab-backup-"+stamp+".json", "PUT", { message:"Backup "+stamp, content:content })
    .then(function(j){ setGhStatus("✓ Backup save ho gaya: "+((j.content && j.content.path) || stamp)); })
    .catch(function(e){ setGhStatus("✗ Backup fail — "+e.message, true); });
}
function ghBakList(){
  setGhStatus("Backups dhoonde ja rahe hain…");
  return ghApi("/contents/backups").then(function(list){
    var files = (list||[]).filter(function(x){ return /\.json$/i.test(x.name||""); })
      .sort(function(a,b){ return String(b.name).localeCompare(String(a.name)); }).slice(0,10);
    var sel = document.getElementById("ghBakList"), rb = document.getElementById("ghBakRestore");
    if(sel){
      sel.innerHTML = "";
      files.forEach(function(x){
        var o = document.createElement("option");
        o.value = x.path; o.textContent = x.name + " (" + Math.round((x.size||0)/1024) + " KB)";
        sel.appendChild(o);
      });
      sel.style.display = files.length ? "block" : "none";
    }
    if(rb) rb.style.display = files.length ? "block" : "none";
    setGhStatus(files.length ? ("✓ "+files.length+" backup(s) mile — neeche se chunein.") : "Koi backup nahi mila — pehle ek save karein.");
  }).catch(function(e){
    // Khali repo par GitHub "Not Found" deta hai — user ko error nahi, sirf "abhi koi backup nahi" dikhayein
    if(/Not Found/i.test(String((e && e.message) || e))){
      var sel = document.getElementById("ghBakList"), rb = document.getElementById("ghBakRestore");
      if(sel) sel.style.display = "none";
      if(rb) rb.style.display = "none";
      setGhStatus("Abhi koi backup nahi — pehle 'Save backup on GitHub now' dabayein.");
      return;
    }
    setGhStatus("✗ List fail — "+e.message, true);
  });
}
function ghBakRestore(){
  var sel = document.getElementById("ghBakList");
  if(!sel || !sel.value){ setGhStatus("Pehle 'Show backups' dabayein.", true); return Promise.resolve(); }
  var path = sel.value;
  setGhStatus("Backup load ho raha hai…");
  return ghApi("/contents/"+path).then(function(j){
    var bin = atob(String(j.content||"").replace(/\n/g,""));
    var bytes = new Uint8Array(bin.length);
    for(var i=0;i<bin.length;i++) bytes[i] = bin.charCodeAt(i);
    var text = new TextDecoder("utf-8").decode(bytes);
    var data = JSON.parse(text);
    if(!data || !data.settings) throw new Error("Yeh valid backup file nahi hai");
    if(!confirm("Is backup ko restore karein?\n\n"+path+"\n\nIs waqt ka data is backup se replace ho jayega (pehle auto-backup liya jayega).")) { setGhStatus("Cancelled."); return; }
    if(!takeAutoBackup("GitHub backup restore")) { alert("Auto-backup nahi ban saka — restore rok diya gaya."); setGhStatus("Auto-backup fail — restore cancel.", true); return; }
    applyBackupData(data);
    setGhStatus("✓ Backup restore ho gaya.");
  }).catch(function(e){ setGhStatus("✗ Restore fail — "+e.message, true); });
}
