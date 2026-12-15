/* ================= SYNC (GITHUB PRIVATE REPO) ================= */
var syncTimer = null;
var ghSyncSha = null;
var GH_SYNC_PATH = "HisabData.json";
var syncStatusMsg = "";
function setSyncStatus(msg, bad){
  syncStatusMsg = String(msg || "");
  var el = document.getElementById("syncStatus");
  if(el){ el.textContent = msg; el.style.color = bad ? "var(--red)" : "var(--green)"; }
  if(el && !bad && /…$/.test(msg)) el.insertAdjacentHTML('beforeend',abSkeleton(1));
}
function setImportStatus(msg, bad){
  var el = document.getElementById("importStatus");
  if(el){ el.textContent = msg; el.style.color = bad ? "var(--red)" : "var(--green)"; }
  if(el && !bad && /…$/.test(msg)) el.insertAdjacentHTML('beforeend',abSkeleton(1));
}
/* Shaamil file ID helpers — read + write dono isi file par */
function selectedSheetId(){
  try{ return extractFileId(S.settings.importId || ""); }catch(e){ return ""; }
}
function withQuery(base, id, bust){
  if(!base) return "";
  var url = String(base).trim();
  if(id){ url += (url.indexOf("?") >= 0 ? "&" : "?") + "ssid=" + encodeURIComponent(id); }
  if(bust){ url += (url.indexOf("?") >= 0 ? "&" : "?") + "_t=" + Date.now(); }
  return url;
}
function sheetUrl(base, bust){
  return withQuery(base || S.settings.syncUrl, selectedSheetId(), bust);
}
/* Agar deployment purana ho (ssid support na ho) to saaf batayein */
function ssidWarning(j, wantId){
  if(!wantId) return "";
  var got = (j && j.debug && j.debug.ssid) ? String(j.debug.ssid) : "";
  if(!got) return "The deployment is old — the file ID is being ignored. Paste the new code in Apps Script and Deploy → New deployment (Manage deployments → Edit → New version is also enough).";
  if(got !== wantId) return "Wrong file opened: "+((j.debug && j.debug.spreadsheet) || got)+" — please check the File ID.";
  return "";
}

function ghSyncBase64Encode(text){
  return btoa(unescape(encodeURIComponent(text)));
}
function ghSyncBase64Decode(content){
  var bin = atob(String(content || "").replace(/\n/g, ""));
  var bytes = new Uint8Array(bin.length);
  for(var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder("utf-8").decode(bytes);
}
function githubSyncConfigured(){
  if(typeof OFFICE_TEST !== 'undefined' && OFFICE_TEST) return false;
  return !!String(S.settings.githubPat || "").trim();
}
/* Har render par dikhne wala permanent connection badge — save ke baad green message gayab nahi hota */
function ghMaskPat(pat){
  var p = String(pat || "").trim();
  if(!p) return "";
  if(p.length <= 10) return p.slice(0,2) + "…" + p.slice(-2);
  return p.slice(0, 4) + "…" + p.slice(-4);
}
function ghConnBadgeHTML(st){
  var pat = String((st && st.githubPat) || "").trim();
  var repo = String((st && st.githubRepo) || "").trim() || "travel-office-hisab-backup";
  if(!pat){
    return '<div class="hint" id="ghConnInfo" style="margin:6px 0 0; font-weight:600; color:var(--red);">✗ No token attached — GitHub sync is off. Paste the token above and press “Save token &amp; sync”.</div>';
  }
  return '<div class="hint" id="ghConnInfo" style="margin:6px 0 0; font-weight:600; color:var(--green);">'
       + '✓ Token attached and saved on this device: <code>'+esc(ghMaskPat(pat))+'</code>'
       + ' &nbsp;•&nbsp; Repo: <code>'+esc(repo)+'</code>'
       + '<br><span style="color:var(--muted); font-weight:400;">Ye badge har page reload ke baad bhi dikhega — token save hai. Live connection test ke liye <b>Push now</b> ya <b>Pull now</b> dabayein.</span>'
       + '</div>';
}
/* Purane GitHub sync / backup files mein naye sections (clients, invoices, airlineIds …) nahi hote.
   Restore karte waqt sirf GHAYAB fields local state se bhar dein — warna doosre device ya purani file
   se pull karte hi clients / invoices / bills waghera mit jate hain. Jo field remote mein maujood hai
   (khali array bhi) wohi rahegi — jaan-bujh kar delete ka respect hota hai. */
function mergeMissingAppData(data, local){
  if(!data || typeof data !== "object") return data;
  var L = local || S || {};
  var arrKeys = ["draws","receivables","tickets","waseem","charityPaid","qarzaPaid","qarzaPayments",
                 "bills","invoices","airlineIds","clients","fileTickets","fileTombstones","bookExps"];
  arrKeys.forEach(function(k){
    if(!Array.isArray(data[k])){
      data[k] = Array.isArray(L[k]) ? JSON.parse(JSON.stringify(L[k])) : [];
    }
  });
  if(!data.months || typeof data.months !== "object" || Array.isArray(data.months)){
    data.months = (L.months && typeof L.months === "object" && !Array.isArray(L.months))
      ? JSON.parse(JSON.stringify(L.months)) : {};
  }
  if(!data.settings || typeof data.settings !== "object") data.settings = {};
  if(L.settings && typeof L.settings === "object"){
    Object.keys(L.settings).forEach(function(k){
      if(data.settings[k] === undefined){
        try{ data.settings[k] = JSON.parse(JSON.stringify(L.settings[k])); }
        catch(e){ data.settings[k] = L.settings[k]; }
      }
    });
  }
  return data;
}
/* Sale edit ko pull se bachayein (v3.48)
   Masla: sale ki raqam edit karne ke baad koi pull (app switch / dobara khulna) purani
   GitHub file se wohi sale wapas purani raqam par le jata tha — user ko lagta tha ke
   edit hua hi nahi. Ab jo sale is device par edit hui ho (t.__edited), wo remote copy
   par tarjeeh pai gi — sirf usi sale ke liye, baqi data jaisa remote mein he waisa. */
function mergeEditedTickets(data, local){
  if(!data || !Array.isArray(data.tickets) || !local || !Array.isArray(local.tickets)) return;
  var mine = {};
  local.tickets.forEach(function(t){ if(t && t.id && Number(t.__edited) > 0) mine[t.id] = t; });
  if(!Object.keys(mine).length) return;
  data.tickets.forEach(function(rt, i){
    var lt = rt && mine[rt.id];
    if(!lt) return;
    var ltTs = Number(lt.__edited) || 0, rtTs = Number(rt.__edited) || 0;
    if(ltTs > rtTs) data.tickets[i] = lt;   // is device ka edit naya he
  });
}
/* Just-uploaded file list remote push se pehle pull ho jaye to naya file na kho jaye.
   Sirf 2 minute ke andar upload hui entries merge hoti hain (delete wapas zinda na ho). */
function mergeRecentFileTickets(data, local){
  if(!Array.isArray(data.fileTickets) || !Array.isArray(local.fileTickets)) return;
  var ids = {};
  data.fileTickets.forEach(function(f){ if(f && f.id) ids[f.id] = 1; });
  var now = Date.now();
  local.fileTickets.forEach(function(f){
    if(f && f.id && !ids[f.id] && now - (Number(f.uploadedAt) || 0) < 120000){
      data.fileTickets.push(f); ids[f.id] = 1;
    }
  });
}
/* ---------- ticket files: union sync ----------
   Files additive hain (upload = naya item). Pehle poora state last-writer-wins
   tha, is liye mobile ka purana push PC ki nayi file ko dhak deta tha aur
   phir mobile "local is newer" keh kar pull bhi chhor deta tha.
   Ab dono lists ka union hota he; delete ka faisla tombstones se hota he. */
function fileIdMap(list){
  var ids = {};
  (Array.isArray(list) ? list : []).forEach(function(f){ if(f && f.id) ids[f.id] = 1; });
  return ids;
}
function fileUnionLists(localArr, remoteArr, tombstones){
  var dead = fileIdMap(tombstones), seen = {}, out = [];
  [localArr, remoteArr].forEach(function(arr){
    (Array.isArray(arr) ? arr : []).forEach(function(f){
      if(!f || !f.id || dead[f.id] || seen[f.id]) return;
      seen[f.id] = 1; out.push(f);
    });
  });
  return out;
}
function fileTombstoneMerge(localT, remoteT){
  var seen = {}, out = [];
  [localT, remoteT].forEach(function(arr){
    (Array.isArray(arr) ? arr : []).forEach(function(t){
      if(!t || !t.id || seen[t.id]) return;
      seen[t.id] = 1; out.push(t);
    });
  });
  return out.slice(-300);
}
function fileAddTombstone(id, file){
  if(!id) return;
  if(!Array.isArray(S.fileTombstones)) S.fileTombstones = [];
  var hit = S.fileTombstones.filter(function(t){ return t && t.id === id; })[0];
  if(!hit) S.fileTombstones.push({ id: id, at: Date.now(), file: String(file || "") });
  else if(!hit.file && file) hit.file = String(file);
  if(S.fileTombstones.length > 300) S.fileTombstones = S.fileTombstones.slice(-300);
}
/* Remote list se jo files is device par nahi hain, unhe local mein milayein.
   Wapas: kitni nayi entries mili. */
function fileMergeRemote(remote){
  var before = fileIdMap(S.fileTickets);
  S.fileTickets = fileUnionLists(S.fileTickets, remote, S.fileTombstones);
  var added = 0;
  S.fileTickets.forEach(function(f){ if(!before[f.id]) added++; });
  return added;
}
/* ---------- orphan recovery ----------
   Kabhi metadata (fileTickets entry) kho jati he — purane version ka pull
   remote list se replace kar deta tha, jabke PDF repo ke tickets/ folder mein
   maujood rehti he. Is liye folder list kar ke missing entries wapas banate hain. */
function fileTypeOf(name){
  var n = String(name || "").toLowerCase();
  if(/\.pdf$/.test(n)) return "application/pdf";
  if(/\.(jpe?g)$/.test(n)) return "image/jpeg";
  if(/\.png$/.test(n)) return "image/png";
  if(/\.webp$/.test(n)) return "image/webp";
  if(/\.gif$/.test(n)) return "image/gif";
  return "application/octet-stream";
}
function fileCleanStoredName(name){
  /* Upload path: tickets/20261116-vevg5g-1TZQRZ.pdf — asli naam aakhri hissa he */
  return String(name || "").replace(/^\d{8}-[a-z0-9]{4,8}-/i, "");
}
function fileRecoverOrphans(cb){
  var done = function(n){ if(cb) cb(n); };
  if(!githubSyncConfigured()){ done(0); return; }
  ghApi("/contents/tickets").then(function(list){
    if(!Array.isArray(list)){ done(0); return; }
    var havePath = {}, deadPath = {};
    (S.fileTickets || []).forEach(function(f){ if(f && f.file) havePath[f.file] = 1; });
    (S.fileTombstones || []).forEach(function(t){ if(t && t.file) deadPath[t.file] = 1; });
    var added = 0;
    list.forEach(function(it){
      if(!it || it.type !== "file" || !it.path) return;
      if(havePath[it.path] || deadPath[it.path]) return;
      var name = fileCleanStoredName(it.name || it.path.split("/").pop());
      if(!/\.(pdf|jpe?g|png|webp|gif)$/i.test(name)) return;
      var g = fileGuess(name);
      var m = String(it.name || "").match(/^(\d{4})(\d{2})(\d{2})/);
      var at = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0).getTime() : Date.now();
      S.fileTickets.push({
        id: fileUid(), title: name, name: name, file: it.path,
        size: Number(it.size) || 0, type: fileTypeOf(name),
        client: g.client || "", pnr: g.pnr || "", note: "",
        uploadedAt: at, sha: it.sha || ""
      });
      havePath[it.path] = 1;
      added++;
    });
    if(added){
      S.__ts = Date.now();
      try{ saveLocal(); }catch(e){}
    }
    done(added);
  }).catch(function(){ done(0); });
}
/* Files tab / Refresh — pull + missing metadata repair ek saath. */
function fileRefreshList(cb){
  var wait = document.getElementById("fileWait");
  if(wait) wait.innerHTML = abSkeleton(2);
  syncPull(function(ok){
    fileRecoverOrphans(function(n){
      if(wait) wait.innerHTML = "";
      fileSyncInfo = { at: Date.now(), ok: !!ok, recovered: n };
      if(n) syncPush();
      if(cb) cb(ok, n);
    });
  });
}
/* ================= SYNC MERGE (v3.49) =================
   Masla: har device POORA data GitHub par likhta tha, aur jis ka waqt (__ts) naya ho
   wohi jeet jata tha. Mobile par purana data ho aur wahan kuch bhi save ho jaye
   (maslan 1 tareekh ko mahine ki taqseem khud chalti he) to us ka purana data PC ki
   nayi sales, paid marks aur edits ke upar likh diya jata tha — entry "ghaib" ho jati thi.
   Ab har device yaad rakhta he ke pichhli dafa GitHub par kya tha ("base"), aur sirf
   apni TABDEELIYAN (nayi entry / badli hui field / delete) GitHub ke taza data par
   lagata he. Dono devices ka kaam bachta he. */
var SYNC_BASE_KEY = typeof OFFICE_TEST !== 'undefined' && OFFICE_TEST ? 'qa_ab_sync_base' : 'ab_sync_base';
var syncLastRemote = null;
function syncSampleSales(s){
  var rows = s && Array.isArray(s.tickets) ? s.tickets : [];
  return [["t0","Alpha",100,140,2],["t1","Alpha",0,200,3],["t2","Beta",100,0,5]].every(function(a){
    return rows.some(function(t){ return t && t.id===a[0] && t.client===a[1] && t.cost===a[2] && t.sale===a[3] && t.persons===a[4]; });
  });
}
function syncGuardSales(before, after){
  function block(msg){ throw Object.assign(new Error(msg),{syncBlocked:true}); }
  if(syncSampleSales(after)) block('Sample sales detected. Sync paused.');
  if(!before) return;
  ['tickets','clients'].forEach(function(key){
    var old=before[key], next=after[key];
    if(!Array.isArray(old) || !old.length) return;
    if(!Array.isArray(next)) block('Missing '+key+' list. Sync paused.');
    var ids=new Set(next.map(function(x){return x && x.id;}));
    var lost=Math.max(old.length-next.length,old.filter(function(x){return x && x.id && !ids.has(x.id);}).length);
    if(lost>=2 && lost*2>=old.length){
      block('Sync paused: '+lost+' '+(key==='tickets'?'sales':'clients')+' would disappear. Check backup history.');
    }
  });
}
function syncRecoveredLocal(local, remote){
  // Only remove the exact QA fixture when the restored register is available.
  if(!syncSampleSales(local) || (remote.tickets||[]).length<100) return local;
  var copy=syncClone(local);
  copy.tickets=copy.tickets.filter(function(t){return !['t0','t1','t2'].includes(t.id);});
  copy.clients=(copy.clients||[]).filter(function(c){return !(c.id===c.name && ['Alpha','Beta'].includes(c.id));});
  copy.fileTickets=(copy.fileTickets||[]).filter(function(f){return !(f.file==='tickets/test.pdf' && ['Alpha','Beta'].includes(f.id));});
  copy.qarzaPaid=(copy.qarzaPaid||[]).filter(function(q){return !q.auto;});
  copy.settings.loanBalance=remote.settings.loanBalance;
  Object.keys(remote.months||{}).forEach(function(mid){
    var m=copy.months[mid], r=remote.months[mid];
    if(m){m.applied=r.applied;m.appliedInfo=r.appliedInfo;}
  });
  return copy;
}
var SYNC_ID_LISTS = ["draws","receivables","tickets","waseem","charityPaid","qarzaPaid","qarzaPayments",
                     "bills","invoices","airlineIds","clients","bookExps"];
/* Ye settings har device ki apni hain — sync se nahi badalti */
var SYNC_DEVICE_SETTINGS = ["githubPat","githubRepo","syncUrl","importId"];
function syncClone(o){ return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); }
function syncSame(a, b){ return JSON.stringify(a) === JSON.stringify(b); }
function syncHasData(st){
  return !!(st && ((st.months && Object.keys(st.months).length) || (st.tickets && st.tickets.length)
    || (st.draws && st.draws.length) || (st.receivables && st.receivables.length)));
}
/* Do states barabar hain? (waqt aur device ki apni settings ko chhor kar) */
function syncComparable(st){
  var c = ghStripSecretsForSave(st) || {};
  delete c.__ts;
  if(c.settings) SYNC_DEVICE_SETTINGS.forEach(function(k){ delete c.settings[k]; });
  return JSON.stringify(c);
}
function syncBaseRead(){
  try{
    var b = JSON.parse(localStorage.getItem(SYNC_BASE_KEY) || "null");
    return (b && b.settings) ? b : null;
  }catch(e){ return null; }
}
function syncBaseWrite(clean){
  try{ localStorage.setItem(SYNC_BASE_KEY, JSON.stringify(clean)); }
  catch(e){ try{ localStorage.removeItem(SYNC_BASE_KEY); }catch(e2){} }
}
/* Ek entry: jo field is device par badli wo yahan ki, baqi GitHub ki */
function syncMergeItem(b, l, r){
  var out = syncClone(r), keys = {};
  Object.keys(l).forEach(function(k){ keys[k] = 1; });
  Object.keys(b).forEach(function(k){ keys[k] = 1; });
  Object.keys(keys).forEach(function(k){
    if(syncSame(l[k], b[k])) return;
    if(l[k] === undefined) delete out[k]; else out[k] = syncClone(l[k]);
  });
  return out;
}
/* id wali list. base = pichhli dafa GitHub par jo tha (null = maloom nahi -> kuch delete nahi hota). */
function syncMergeList(base, local, remote, localNewer){
  local = Array.isArray(local) ? local : [];
  remote = Array.isArray(remote) ? remote : [];
  var hasIds = function(a){ return a.every(function(x){ return x && typeof x === "object" && x.id; }); };
  if(!hasIds(local) || !hasIds(remote) || (base && !hasIds(base))){
    if(base) return syncClone(syncSame(local, base) ? remote : local);
    return syncClone(localNewer ? local : remote);
  }
  var bm = {}, lm = {}, rm = {}, out = [];
  (base || []).forEach(function(x){ bm[x.id] = x; });
  local.forEach(function(x){ lm[x.id] = x; });
  remote.forEach(function(x){ rm[x.id] = x; });
  remote.forEach(function(r){
    var l = lm[r.id], b = bm[r.id];
    if(!l){ if(!(base && b)) out.push(syncClone(r)); return; }   // base mein thi, yahan nahi -> yahan delete hui
    if(syncSame(l, r)){ out.push(syncClone(r)); return; }
    if(b) out.push(syncMergeItem(b, l, r));
    else out.push(syncClone(localNewer ? l : r));
  });
  local.forEach(function(l){
    if(rm[l.id]) return;
    if(base && bm[l.id]) return;      // doosre device ne delete ki
    out.push(syncClone(l));            // is device par nayi bani
  });
  return out;
}
function syncMergeMonths(base, local, remote, localNewer){
  var out = {}, mids = {};
  [local, remote].forEach(function(o){ Object.keys(o || {}).forEach(function(k){ mids[k] = 1; }); });
  Object.keys(mids).sort().forEach(function(mid){
    var l = local ? local[mid] : null, r = remote ? remote[mid] : null, b = base ? base[mid] : null;
    if(!r){ if(!(base && b)) out[mid] = syncClone(l); return; }
    if(!l){ if(!(base && b)) out[mid] = syncClone(r); return; }
    var m = syncClone(r), keys = {};
    ["incomes","expenses"].forEach(function(k){
      m[k] = syncMergeList(b ? (b[k] || []) : null, l[k], r[k], localNewer);
    });
    Object.keys(l).forEach(function(k){ keys[k] = 1; });
    if(b) Object.keys(b).forEach(function(k){ keys[k] = 1; });
    Object.keys(keys).forEach(function(k){
      if(k === "incomes" || k === "expenses") return;
      var changed = b ? !syncSame(l[k], b[k]) : (localNewer && !syncSame(l[k], r[k]));
      if(!changed) return;
      if(l[k] === undefined) delete m[k]; else m[k] = syncClone(l[k]);
    });
    out[mid] = m;
  });
  return out;
}
function syncMergeSettings(base, local, remote, localNewer){
  var out = syncClone(remote || {}), keys = {};
  local = local || {};
  Object.keys(local).forEach(function(k){ keys[k] = 1; });
  if(base) Object.keys(base).forEach(function(k){ keys[k] = 1; });
  Object.keys(keys).forEach(function(k){
    var changed = base ? !syncSame(local[k], base[k])
                       : (localNewer ? !syncSame(local[k], out[k]) : out[k] === undefined);
    if(!changed) return;
    if(local[k] === undefined) delete out[k]; else out[k] = syncClone(local[k]);
  });
  SYNC_DEVICE_SETTINGS.forEach(function(k){ out[k] = local[k] || ""; });
  return out;
}
/* Dono devices ne ek hi mahine ki taqseem alag alag kar di (internet ke baghair) ->
   GitHub wali rakhein, is device wali wapas — warna qarza do dafa kat-ta he. */
function syncUndoLocalApply(base, L, remote){
  if(!base || !L.months || !remote.months) return;
  Object.keys(L.months).forEach(function(mid){
    var l = L.months[mid], r = remote.months[mid], b = base.months ? base.months[mid] : null;
    if(!l || !r || !l.applied || !r.applied || (b && b.applied)) return;
    if(syncSame(l.appliedInfo, r.appliedInfo)) return;
    var baseIds = {};
    (base.qarzaPaid || []).forEach(function(q){ if(q && q.id) baseIds[q.id] = 1; });
    L.qarzaPaid = (L.qarzaPaid || []).filter(function(q){ return !(q && q.auto && q.mid === mid && !baseIds[q.id]); });
    var bal = (Number(L.settings && L.settings.loanBalance) || 0) + (Number(l.appliedInfo && l.appliedInfo.loan) || 0);
    var baseBal = Number(base.settings && base.settings.loanBalance) || 0;
    if(L.settings) L.settings.loanBalance = Math.abs(bal - baseBal) < 0.01 ? base.settings.loanBalance : bal;
    l.applied = r.applied; l.appliedInfo = syncClone(r.appliedInfo);
  });
}
/* Ek mahine ka automatic qarza record ek hi rahe (jo us mahine ki taqseem se milta ho) */
function syncDedupeAutoQarza(st){
  var list = Array.isArray(st.qarzaPaid) ? st.qarzaPaid : [], best = {}, dup = false;
  list.forEach(function(q){
    if(!q || !q.auto || !q.mid) return;
    if(!best[q.mid]){ best[q.mid] = q; return; }
    dup = true;
    var info = st.months && st.months[q.mid] && st.months[q.mid].appliedInfo;
    var want = Number(info && info.loan) || 0;
    if(Math.abs(Number(q.amount) - want) < 0.01 && Math.abs(Number(best[q.mid].amount) - want) >= 0.01) best[q.mid] = q;
  });
  if(dup) st.qarzaPaid = list.filter(function(q){ return !(q && q.auto && q.mid) || best[q.mid] === q; });
}
/* GitHub ka data (remote) + is device ki tabdeeliyan. Koi tabdeeli na ho to nateeja = remote. */
function syncMergeStates(base, local, remote){
  var localNewer = (Number(local.__ts) || 0) > (Number(remote.__ts) || 0);
  var L = syncClone(local);
  syncUndoLocalApply(base, L, remote);
  var out = syncClone(remote);
  SYNC_ID_LISTS.forEach(function(k){
    if(!Array.isArray(L[k])) return;                                  // is device par ye hissa nahi -> GitHub wala
    if(!Array.isArray(remote[k])){ out[k] = syncClone(L[k]); return; }  // purani file mein ye hissa nahi
    out[k] = syncMergeList(base ? (base[k] || []) : null, L[k], remote[k], localNewer);
  });
  if(remote.months && typeof remote.months === "object" && !Array.isArray(remote.months)){
    out.months = syncMergeMonths(base ? (base.months || {}) : null, L.months || {}, remote.months, localNewer);
  } else {
    out.months = syncClone(L.months || {});
  }
  out.settings = syncMergeSettings(base ? (base.settings || {}) : null, L.settings, remote.settings, localNewer);
  /* Ticket files: dono lists ka union, delete ka faisla tombstones se (GitHub ki tarteeb pehle) */
  out.fileTombstones = fileTombstoneMerge(remote.fileTombstones, L.fileTombstones);
  out.fileTickets = fileUnionLists(remote.fileTickets, L.fileTickets, out.fileTombstones);
  Object.keys(L).forEach(function(k){ if(out[k] === undefined && k !== "__ts") out[k] = syncClone(L[k]); });
  syncDedupeAutoQarza(out);
  out.__ts = Math.max(Number(local.__ts) || 0, Number(remote.__ts) || 0);
  return out;
}
/* GitHub se file la kar is device ke data ke sath milata he (push nahi karta).
   Wapas: { adopted: is device ka data badla, needPush: GitHub ko is device ki cheezein chahiyen, empty } */
function syncFetchMerge(){
  return ghApi("/contents/" + GH_SYNC_PATH).then(function(j){
    var data = JSON.parse(ghSyncBase64Decode((j && j.content) || ""));
    if(!data || !data.settings) throw new Error("The GitHub sync file is not valid app data");
    var base = syncBaseRead();
    if(!syncSampleSales(base)) syncGuardSales(base, data);
    else syncGuardSales(null,data);
    var local = syncRecoveredLocal(S,data);
    if(syncSampleSales(local)) throw new Error('Sync paused: waiting for verified sales recovery.');
    if(!syncHasData(data)){
      syncLastRemote=data; ghSyncSha=j.sha;
      return { adopted:false, needPush:syncHasData(S), empty:true };
    }
    if(local !== S && base) base=Object.assign({},base,{tickets:[],clients:[],qarzaPaid:[]});
    var merged = syncMergeStates(base, local, data);
    syncGuardSales(data,merged);
    syncGuardSales(local,merged);
    if((merged.tickets||[]).length>=100) merged.fileTickets=merged.fileTickets.filter(function(f){
      return !(f.file==='tickets/test.pdf' && ['Alpha','Beta'].includes(f.id));
    });
    mergeMissingAppData(merged, S);   // purani sync file se naye sections mat mitayein
    /* Sirf pehli dafa (base nahi): is device par edited sale purani remote copy se na dhake.
       Base ho to field-wise merge yehi kaam karta he — aur doosre device ka Paid mark nahi urta. */
    if(!base && typeof mergeEditedTickets === "function") mergeEditedTickets(merged, S);
    var mergedCmp = syncComparable(merged);
    var r = { adopted: mergedCmp !== syncComparable(S), needPush: mergedCmp !== syncComparable(data), empty:false };
    // Do not advance the merge base if local persistence failed.
    if(r.adopted || r.needPush){
      if(r.needPush) merged.__ts=Date.now();
      var stored=JSON.parse(localStorage.getItem(KEY)||'null');
      if(!syncSampleSales(stored)) syncGuardSales(stored,merged);
      localStorage.setItem(KEY,JSON.stringify(merged));
    }
    syncLastRemote=data; ghSyncSha=j.sha;
    syncBaseWrite(ghStripSecretsForSave(data));
    if(r.adopted){
      if(typeof OfficeHistory !== "undefined") OfficeHistory.capture("Before sync").catch(OfficeHistory.warn);
      S = merged;
      if(typeof OfficeHistory !== 'undefined') OfficeHistory.schedule();
      ensureSettings(S);
      _monthAgg = null;
      migrateAutoQarza();
    }
    if(r.needPush) S.__ts = merged.__ts;
    return r;
  });
}
/* Push ke dauran GitHub se naya data aa gaya ho to screen bhi taza ho (likhte waqt nahi) */
function syncAfterAdopt(){
  try{
    var el = document.activeElement;
    var typing = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT");
    if(!typing && typeof render === "function" && currentTab !== "invoice") render();
  }catch(e){}
}
function doPush(after, tries){
  if(typeof OFFICE_TEST !== 'undefined' && OFFICE_TEST){ if(after) after(false); return; }
  var pat = String(S.settings.githubPat || "").trim();
  if(!pat){ if(after) after(false); return; }
  setSyncStatus("Syncing to GitHub…");
  tries = tries || 0;
  function notFound(e){
    return /Not Found|404|does not exist|empty/i.test(String((e && e.message) || e));
  }
  function shaMismatch(e){
    return /409|412|422|sha|does not match|conflict|validation failed/i.test(String((e && e.message) || e));
  }
  /* GitHub ka haal maloom na ho (ya badal chuka ho) to pehle us ka data mila lein — kabhi andha overwrite nahi */
  var start = ghSyncSha ? Promise.resolve(null) : syncFetchMerge().catch(function(e){
    if(notFound(e)){ ghSyncSha = null; return null; }
    throw e;
  });
  return start.then(function(r){
    if(r && r.adopted) syncAfterAdopt();
    var clean = ghStripSecretsForSave(S);
    syncGuardSales(syncLastRemote || syncBaseRead(),clean);
    var body = { message:"AB Travels sync " + new Date().toISOString(), content:ghSyncBase64Encode(JSON.stringify(clean, null, 2)) };
    if(ghSyncSha) body.sha = ghSyncSha;
    return ghApi("/contents/" + GH_SYNC_PATH, "PUT", body).then(function(j){
      ghSyncSha = (j && j.content && j.content.sha) ? j.content.sha : null;
      syncBaseWrite(clean);   // bilkul wohi jo GitHub par gaya (baad ki tabdeeliyan agli dafa jayengi)
      syncLastRemote = clean;
      setSyncStatus("✓ Saved to GitHub (" + new Date().toLocaleTimeString() + ")");
      if(after) after(true);
    });
  }).catch(function(e){
    /* GitHub par kisi aur device ne beech mein likh diya -> us ka data mila kar dobara */
    if(shaMismatch(e) && tries < 3){ ghSyncSha = null; return doPush(after, tries + 1); }
    setSyncStatus("Sync failed — " + ((e && e.message) || e), true);
    if(e.syncBlocked && typeof appToast==='function') appToast(e.message,true);
    if(after) after(false);
  });
}
function syncPush(){
  if(typeof OFFICE_TEST !== 'undefined' && OFFICE_TEST) return;
  var pat = String(S.settings.githubPat || "").trim(); if(!pat) return;
  if(syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(function(){ doPush(); }, 2000);
}
/* cb(ok, info): ok = is device par naya data aaya. info sirf tab jab GitHub se baat ho gayi
   (info na ho = error). */
function syncPull(cb){
  if(typeof OFFICE_TEST !== 'undefined' && OFFICE_TEST){ if(cb) cb(false); return; }
  var pat = String(S.settings.githubPat || "").trim();
  if(!pat){ if(cb) cb(false); return; }
  setSyncStatus("Loading latest data from GitHub…");
  return syncFetchMerge()
    .then(function(r){
      if(r.empty){
        if(r.needPush){
          setSyncStatus("GitHub sync is empty — local data kept and sent to GitHub");
          doPush();
        } else {
          setSyncStatus("GitHub sync is empty too");
        }
        if(cb) cb(false, r);
        return;
      }
      if(r.adopted) selectedMonth = null;
      setSyncStatus(r.adopted
        ? (r.needPush ? "✓ GitHub ka naya data aa gaya — is device ki nayi cheezein bhi GitHub par ja rahi hain" : "✓ Data loaded from GitHub")
        : (r.needPush ? "✓ Is device ka naya data GitHub par bheja ja raha he" : "✓ Pehle se latest he — GitHub par koi nayi cheez nahi"));
      if(cb) cb(r.adopted, r);
      if(r.needPush) doPush();
    })
    .catch(function(e){
      var msg = String((e && e.message) || e);
      if(/Not Found|404|does not exist|empty/i.test(msg)){
        ghSyncSha = null;
        if(syncHasData(S)){
          setSyncStatus("GitHub sync empty — local data upload ho raha hai…");
          doPush();
        } else {
          setSyncStatus("GitHub sync empty — no data on this device yet");
        }
        if(cb) cb(false, { empty:true });
        return;
      }
      setSyncStatus("Could not load data from GitHub — " + msg, true);
      if(e.syncBlocked && typeof appToast==='function') appToast(msg,true);
      if(cb) cb(false);
    });
}

/* ===== Password-protected GitHub token setup link (client-side, no server) ===== */
function ghBytesToB64(bytes){
  var bin = "";
  for(var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function ghBytesFromB64(b64){
  var bin = atob(String(b64 || ""));
  var out = new Uint8Array(bin.length);
  for(var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function ghBytesToUrlB64(bytes){
  return ghBytesToB64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function ghBytesFromUrlB64(s){
  var norm = String(s || "").replace(/-/g, "+").replace(/_/g, "/");
  var pad = norm.length % 4;
  if(pad === 2) norm += "==";
  else if(pad === 3) norm += "=";
  return ghBytesFromB64(norm);
}
function ghDeriveKey(pass, salt, iterations){
  var enc = new TextEncoder();
  return crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveKey"])
    .then(function(baseKey){
      return crypto.subtle.deriveKey(
        { name:"PBKDF2", salt:salt, iterations:iterations, hash:"SHA-256" },
        baseKey,
        { name:"AES-GCM", length:256 },
        false,
        ["encrypt", "decrypt"]
      );
    });
}
function ghCreateTokenSetupLink(pat, repo, pass){
  if(!crypto || !crypto.subtle) return Promise.reject(new Error("This browser does not support secure WebCrypto."));
  var salt = new Uint8Array(16), iv = new Uint8Array(12);
  crypto.getRandomValues(salt); crypto.getRandomValues(iv);
  var iterations = 200000;
  return ghDeriveKey(pass, salt, iterations).then(function(key){
    var payload = JSON.stringify({ token: pat, repo: repo || "travel-office-hisab-backup" });
    return crypto.subtle.encrypt({ name:"AES-GCM", iv:iv }, key, new TextEncoder().encode(payload));
  }).then(function(enc){
    var envelope = {
      v: 1,
      iter: iterations,
      salt: ghBytesToB64(salt),
      iv: ghBytesToB64(iv),
      data: ghBytesToB64(new Uint8Array(enc))
    };
    var encoded = ghBytesToUrlB64(new TextEncoder().encode(JSON.stringify(envelope)));
    return location.origin + location.pathname + "?tkcfg=" + encodeURIComponent(encoded);
  });
}
function ghDecryptTokenSetupLink(encoded, pass){
  if(!crypto || !crypto.subtle) return Promise.reject(new Error("This browser does not support secure WebCrypto."));
  var env;
  try{
    env = JSON.parse(new TextDecoder().decode(ghBytesFromUrlB64(encoded)));
  }catch(e){
    return Promise.reject(new Error("This setup link is invalid."));
  }
  if(!env || !env.salt || !env.iv || !env.data) return Promise.reject(new Error("This setup link is invalid."));
  var iterations = Number(env.iter) || 200000;
  var salt = ghBytesFromB64(env.salt), iv = ghBytesFromB64(env.iv), data = ghBytesFromB64(env.data);
  return ghDeriveKey(pass, salt, iterations).then(function(key){
    return crypto.subtle.decrypt({ name:"AES-GCM", iv:iv }, key, data);
  }).then(function(plain){
    return JSON.parse(new TextDecoder().decode(plain));
  });
}
function ghRemoveTokenSetupParam(){
  try{
    var u = new URL(location.href);
    u.searchParams.delete("tkcfg");
    history.replaceState(null, "", u.pathname + (u.search ? u.search : "") + (u.hash || ""));
  }catch(e){}
}
function ghGetTokenSetupParam(){
  var m = location.search.match(/[?&]tkcfg=([^&]+)/);
  return m ? decodeURIComponent(m[1]) : "";
}
function ghShowPasswordDialog(cfg){
  var old = document.getElementById("ghSetupOverlay");
  if(old && old.parentNode) old.parentNode.removeChild(old);
  var ov = document.createElement("div");
  ov.id = "ghSetupOverlay";
  ov.style.cssText = "position:fixed; inset:0; z-index:100000; background:rgba(2,6,23,.72); display:flex; align-items:center; justify-content:center; padding:18px; box-sizing:border-box;";
  ov.innerHTML = '<div role="dialog" aria-modal="true" style="background:var(--card); color:var(--ink); border:1px solid var(--line); border-radius:16px; width:100%; max-width:460px; padding:18px; box-shadow:0 18px 48px rgba(0,0,0,.42); font-family:inherit;">'
    + '<div style="font-weight:800; font-size:17px; line-height:1.3;">' + esc(cfg.title || "Setup Password") + '</div>'
    + '<div style="font-size:13px; color:var(--muted); margin-top:5px; line-height:1.45;">' + esc(cfg.hint || "Enter the password for this setup link.") + '</div>'
    + '<label for="ghSetupPass" style="display:block; margin-top:14px; margin-bottom:4px; font-size:13px; font-weight:700; color:var(--muted);">Password</label>'
    + '<input id="ghSetupPass" type="password" autocomplete="new-password" style="width:100%; box-sizing:border-box;">'
    + (cfg.confirm ? '<label for="ghSetupPass2" style="display:block; margin-top:10px; margin-bottom:4px; font-size:13px; font-weight:700; color:var(--muted);">Confirm password</label><input id="ghSetupPass2" type="password" autocomplete="new-password" style="width:100%; box-sizing:border-box;">' : '')
    + '<div id="ghSetupErr" style="color:var(--red); font-size:12.5px; min-height:17px; margin-top:8px; line-height:1.35;"></div>'
    + '<div style="display:flex; gap:8px; justify-content:flex-end; margin-top:10px;">'
    +   '<button type="button" class="btn small" id="ghSetupCancel" style="margin-top:0;">Cancel</button>'
    +   '<button type="button" class="btn small primary" id="ghSetupOk" style="margin-top:0;">' + esc(cfg.button || "Continue") + '</button>'
    + '</div></div>';
  document.body.appendChild(ov);
  var passEl = document.getElementById("ghSetupPass");
  var pass2El = document.getElementById("ghSetupPass2");
  var errEl = document.getElementById("ghSetupErr");
  var okEl = document.getElementById("ghSetupOk");
  function setErr(msg){
    if(errEl) errEl.textContent = msg || "";
  }
  function close(){
    if(ov && ov.parentNode) ov.parentNode.removeChild(ov);
    if(cfg.onCancel) cfg.onCancel();
  }
  function submit(){
    var pass = passEl ? passEl.value : "";
    var pass2 = pass2El ? pass2El.value : "";
    setErr("");
    if(!pass){ setErr("Password is required."); return; }
    if(cfg.confirm && pass !== pass2){ setErr("Passwords do not match."); return; }
    if(pass.length < 6){ setErr("Use at least 6 characters."); return; }
    okEl.disabled = true;
    var done = Promise.resolve(cfg.onSubmit(pass, close, setErr));
    done.then(function(){ if(okEl) okEl.disabled = false; }, function(){ if(okEl) okEl.disabled = false; });
  }
  okEl.onclick = submit;
  document.getElementById("ghSetupCancel").onclick = close;
  passEl.onkeydown = function(e){
    if(e.key === "Enter") submit();
    if(e.key === "Escape") close();
  };
  if(pass2El) pass2El.onkeydown = passEl.onkeydown;
  setTimeout(function(){ try{ passEl.focus(); }catch(e){} }, 60);
}
function ghCreateSetupLink(){
  var pat = String(((document.getElementById("setGhPat")||{}).value||"")).trim() || S.settings.githubPat || "";
  var repo = String(((document.getElementById("setGhRepo")||{}).value||"")).trim() || "travel-office-hisab-backup";
  if(!pat){ alert("Pehle GitHub token paste ya save karein."); return; }
  ghShowPasswordDialog({
    title:"Protect this device setup link",
    hint:"Ek strong password choose karein. Naye device par ye password daal kar token auto-save ho jayega. Password aur link alag-alag bhejein.",
    confirm:true,
    button:"Create link",
    onCancel:function(){},
    onSubmit:function(pass, close, setErr){
      return ghCreateTokenSetupLink(pat, repo, pass).then(function(url){
        var out = document.getElementById("ghSetupOut");
        var ta = document.getElementById("ghSetupUrl");
        if(ta) ta.value = url;
        if(out) out.style.display = "block";
        setSyncStatus("✓ Encrypted setup link tayyar hai — password alag bhejkar share karein.");
        close();
      }).catch(function(e){
        setErr("Link nahi ban saka — " + ((e && e.message) || e));
        throw e;
      });
    }
  });
}
function ghSetupFromLink(){
  if(OFFICE_TEST) return;
  var encoded = ghGetTokenSetupParam();
  if(!encoded) return;
  setTimeout(function(){
    ghShowPasswordDialog({
      title:"Connect this device to GitHub",
      hint:"Is device par GitHub sync setup karne ke liye wahi password daalein jo setup link banane wale ne diya tha.",
      confirm:false,
      button:"Connect this device",
      onCancel:function(){ ghRemoveTokenSetupParam(); },
      onSubmit:function(pass, close, setErr){
        return ghDecryptTokenSetupLink(encoded, pass).then(function(parsed){
          if(!parsed || !parsed.token) throw new Error("Setup data is incomplete.");
          var existing = S.settings.githubPat || "";
          if(existing && existing !== parsed.token){
            if(!confirm("This device already has a GitHub token. Replace it with the token from this setup link?")){
              setErr("Setup cancelled.");
              return;
            }
          }
          S.settings.githubPat = String(parsed.token).trim();
          S.settings.githubRepo = String(parsed.repo || "travel-office-hisab-backup").trim() || "travel-office-hisab-backup";
          saveLocal();
          ghRemoveTokenSetupParam();
          setSyncStatus("✓ Token setup complete — loading latest data from GitHub…");
          close();
          syncPull(function(){ render(); });
        }).catch(function(e){
          setErr("Wrong password ya invalid setup link — " + ((e && e.message) || e));
          throw e;
        });
      }
    });
  }, 350);
}

/* Trusted sync-link bootstrap: GAS se private GitHub credentials fetch karke token auto-configure */
function ghAutoFromSyncUrl(cb){
  if(OFFICE_TEST) return Promise.resolve(false);
  var url = String(S.settings.syncUrl || "").trim();
  if(S.settings.githubPat){ if(cb) cb(false); return Promise.resolve(false); }
  if(!url){ if(cb) cb(false); return Promise.resolve(false); }
  setSyncStatus("GitHub setup check ho raha hai…");
  var wantId = selectedSheetId();
  var req = withQuery(url, wantId, true) + "&action=gh-setup";
  return fetch(req)
    .then(function(r){ return r.text().then(function(text){ return { status: r.status, text: text }; }); })
    .then(function(res){
      var j;
      try{ j = JSON.parse(res.text); }catch(e){ j = null; }
      if(j && j.ok && j.github && (j.github.pat || j.github.token)){
        S.settings.githubPat = String(j.github.pat || j.github.token).trim();
        S.settings.githubRepo = String(j.github.repo || "travel-office-hisab-backup").trim();
        saveLocal();
        setSyncStatus("✓ GitHub connected automatically from your Google link");
        if(cb) cb(true);
        return true;
      }
      setSyncStatus("GitHub auto-setup not configured in the script — paste the new GAS code (and set GITHUB_TOKEN) or the token manually.", true);
      if(cb) cb(false);
      return false;
    })
    .catch(function(){
      setSyncStatus("GitHub auto-setup failed — check the Google link, or paste the token manually.", true);
      if(cb) cb(false);
      return false;
    });
}

function testSync(){
  var el = document.getElementById("setSyncUrl");
  var url = el ? el.value.trim() : S.settings.syncUrl;
  if(!url){ setImportStatus("Enter the import URL first", true); return; }
  var wantId = (function(){
    var iid = document.getElementById("setImportId");
    return extractFileId(iid ? iid.value.trim() : (S.settings.importId || ""));
  })();
  setImportStatus("Testing…");
  fetch(withQuery(url, wantId, true))
    .then(function(r){
      return r.text().then(function(txt){ return { status:r.status, txt:txt }; });
    })
    .then(function(res){
      var ok = false, jj = null;
      try{ jj = JSON.parse(res.txt); ok = jj && jj.ok === true; }catch(e){}
      if(ok){
        var w = ssidWarning(jj, wantId);
        setImportStatus(w ? "✗ "+w : "✓ URL is correct — import endpoint ready", !!w);
        try{
          if(jj.debug){
            var dbg = jj.debug;
            alert("Test successful!\n\nThe script opened this file:\n"+(dbg.spreadsheet||"?")
              +"\n\nFile ID: "+((dbg.ssid) || "(no ID in the response — the deployment is old)")
              +(wantId ? "\nYou requested: "+wantId : "\n(You did not enter a File ID — the script's own file was used)")
              +(w ? "\n\n⚠ "+w : "")
              +"\n\nTabs: "+((dbg.sheets||[]).join(", "))+"\n\nBookings rows: "+((jj.bookings||[]).length)+" — Expense rows: "+((jj.expenses||[]).length)
              +"\n\nFirst booking headings: ["+Object.keys((jj.bookings||[])[0]||{}).join(" | ")+"]"
              +"\nFirst booking values: ["+Object.values((jj.bookings||[])[0]||{}).join(" | ")+"]"
              +"\n\nFirst expense headings: ["+Object.keys((jj.expenses||[])[0]||{}).join(" | ")+"]"
              +"\nFirst expense values: ["+Object.values((jj.expenses||[])[0]||{}).join(" | ")+"]"
              +"\n\nSend a screenshot of this window if the import is not working.");
          }
        }catch(e){}
      } else if(jj && jj.ok === false){
        setImportStatus("✗ "+(jj.err || "The script returned an error"), true);
      } else if(res.txt.toLowerCase().indexOf("<!doctype html") !== -1 || res.txt.indexOf("Sign in") !== -1){
        setImportStatus("✗ The URL opened but Google showed a login page — set 'Who has access: Anyone' in the deployment, then copy the new URL", true);
      } else {
        setImportStatus("✗ The URL did not return a valid response — the URL must end with /exec. Copy the full URL again", true);
      }
    })
    .catch(function(){
      setImportStatus("✗ Could not reach the URL — (1) set the deployment to 'Who has access: Anyone', (2) make sure the URL ends with /exec, (3) check your internet", true);
    });
}

function kvHtml(o){
  return Object.keys(o||{}).map(function(k){
    return "<b>"+esc(String(k))+":</b> "+esc(o[k]==null?"":String(o[k]));
  }).join("<br>") || "(empty)";
}
function syncReportHtml(jj){
  var b = (jj.bookings||[]), e = (jj.expenses||[]);
  return "<b>File:</b> "+esc(jj.debug.spreadsheet)
    +"<br><b>Tabs:</b> "+esc((jj.debug.sheets||[]).join(", "))
    +"<br><b>Bookings rows:</b> "+b.length+" — <b>Expense rows:</b> "+e.length
    +"<br><b>First booking:</b><br>"+kvHtml(b[0])
    +"<br><b>First expense:</b><br>"+kvHtml(e[0]);
}

function findKey(o, sub){
  var keys = Object.keys(o||{});
  for(var i=0;i<keys.length;i++){ if(String(keys[i]).toLowerCase().indexOf(sub) !== -1) return o[keys[i]]; }
  return "";
}
function kvInline(o){
  var keys = Object.keys(o||{});
  var parts = [];
  for(var i=0;i<keys.length;i++){ parts.push("<b>"+esc(keys[i])+"</b>: "+esc(o[keys[i]])); }
  return parts.length ? parts.join("; ") : "—";
}
function sheetNum(v){ var n = Number(String(v==null?"":v).replace(/[^0-9.\-]/g,"")); return isNaN(n)?0:n; }
function sheetDate(v, expectMid){
  v = String(v==null?"":v).trim();
  if(!v) return "";
  var expMo = (expectMid && /^\d{4}-\d{2}$/.test(expectMid)) ? Number(expectMid.slice(5,7)) : 0;
  var m = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(m) return m[0];
  m = v.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
  if(m){
    var a = Number(m[1]), b = Number(m[2]), y = Number(m[3]);
    if(y < 100) y += (y < 50 ? 2000 : 1900);
    var dd = a, mm = b;
    if(a > 12 && b <= 12){ dd = a; mm = b; }
    else if(b > 12 && a <= 12){ dd = b; mm = a; }
    else if(expMo && a <= 12 && b <= 12 && a !== b){
      // Dono 12 se chhote (mas: 1/3/2026) — file ke mahine se milne wala tarika chunein
      if(b === expMo){ dd = a; mm = b; }
      else if(a === expMo){ dd = b; mm = a; }
    }
    if(mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) return y+"-"+String(mm).padStart(2,"0")+"-"+String(dd).padStart(2,"0");
  }
  var mn = {jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,sept:9,oct:10,nov:11,dec:12};
  m = v.match(/^(\d{1,2}|[a-zA-Z]+)[\s,\-.]+(\d{1,2}|[a-zA-Z]+)[\s,\-.]+(\d{2,4})/);
  if(m){
    var n1 = /^[a-zA-Z]+$/.test(m[1]) ? mn[m[1].toLowerCase()] : null;
    var n2 = /^[a-zA-Z]+$/.test(m[2]) ? mn[m[2].toLowerCase()] : null;
    var day = (n1 != null) ? Number(m[2]) : Number(m[1]);
    var mon = (n1 != null) ? n1 : n2;
    var yr = Number(m[3]);
    if(yr < 100) yr += (yr < 50 ? 2000 : 1900);
    if(mon && mon >= 1 && mon <= 12 && day >= 1 && day <= 31) return yr+"-"+String(mon).padStart(2,"0")+"-"+String(day).padStart(2,"0");
  }
  var num = Number(v);
  if(num > 20000 && num < 60000 && num === Math.floor(num)){
    var dt = new Date(Date.UTC(1899, 11, 30) + num*86400000);
    return dt.getUTCFullYear()+"-"+String(dt.getUTCMonth()+1).padStart(2,"0")+"-"+String(dt.getUTCDate()).padStart(2,"0");
  }
  // Sirf poori date (saal ke saath) ke liye fallback — warna "1/9" jaisi kati date ghalat samajh li jati hai
  if(!/\d{4}/.test(v)) return "";
  var d = new Date(v);
  if(!isNaN(d.getTime())) return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  return "";
}
function extractFileId(v){
  v = String(v||"").trim();
  var m = v.match(/\/d\/([a-zA-Z0-9\-_]+)/);
  if(m) return m[1];
  return v;
}
function importUrl(){
  return sheetUrl(S.settings.syncUrl, true);
}
function importFromSheet(opts){
  opts = opts || {};
  var quiet = !!opts.batch;
  var url;
  if(opts.fileId === undefined) url = importUrl();
  else if(opts.fileId) url = withQuery(S.settings.syncUrl, extractFileId(opts.fileId), true);
  else url = withQuery(S.settings.syncUrl, "", true);
  if(!url){ alert("Set up Google Sheets import first."); if(opts.done) opts.done(null, "Google import endpoint was empty."); return; }
  setImportStatus("Loading old data from the sheet…");
  var wantId = opts.fileId ? extractFileId(opts.fileId) : (opts.fileId === "" ? "" : selectedSheetId());
  fetch(url)
    .then(function(r){ return r.json(); })
    .then(function(j){
      if(!j || j.ok === false){
        setImportStatus("✗ "+((j && j.err) || "The sheet did not return a valid response"), true);
        if(!quiet) alert("Could not get data from the sheet.\n\n"+((j && j.err) || "Apps Script did not return a valid response."));
        if(opts.done) opts.done(null, "data not found ("+(((j && j.err) || "no response")+""));
        return;
      }
      var warn = ssidWarning(j, wantId);
      if(warn){
        setImportStatus("✗ "+warn, true);
        if(!quiet) alert("⚠ "+warn+"\n\nFile opened now: "+((j.debug && j.debug.spreadsheet) || "?" )+"\nFile ID you entered: "+(wantId || "(empty)"));
        if(opts.done) opts.done(null, "File ID / deployment problem");
        return;
      }
      var nT = 0, nE = 0, nSkip = 0, nSkipE = 0, nP = 0, nC = 0, nDup = 0, nFlagged = 0, nDupE = 0;
      var monthTally = {}, offMonth = [];
      function tallyAdd(mid, kind, amt, sample){
        if(!mid) return;
        var t = monthTally[mid] || (monthTally[mid] = { n:0, total:0, sample:"" });
        t.n++; t.total += Number(amt)||0;
        if(!t.sample) t.sample = kind + ": " + String(sample||"").slice(0,40);
        if(midDefault && mid !== midDefault) offMonth.push(mid);
      }
      // Kharcha add karne wala helper — duplicate ko poora skip nahi karta,
      // balke ek copy "shayad double-entry" ke mark ke saath add karta hai (safai ke liye)
      function addExpenseItem(mid, desc, amt, kind, sample){
        if(!mid) return;
        if(!S.months[mid]) S.months[mid] = { incomes:[], expenses:[], applied:false };
        var arr = S.months[mid].expenses;
        var dup = arr.some(function(x){ return x.desc===desc && Number(x.amount)===amt; });
        if(dup){
          var flagged = arr.some(function(x){ return x.desc===desc && Number(x.amount)===amt && x.doubleEntry; });
          if(flagged){ nDupE++; return; } // dobara import par pehle se marked hai — dobara nahi
          arr.push({ id:uid(), desc:desc, amount:amt, doubleEntry:true });
          nFlagged++;
          tallyAdd(mid, kind + " (possible duplicate)", amt, desc);
          return;
        }
        arr.push({ id:uid(), desc:desc, amount:amt });
        nE++;
        tallyAdd(mid, kind, amt, sample);
      }
      var midDefault = "", midSrc = "";
      (function(){
        var nm = (j.debug && j.debug.spreadsheet) || "";
        var mnames = {jan:1,january:1,feb:2,february:2,mar:3,march:3,apr:4,april:4,may:5,jun:6,june:6,jul:7,july:7,aug:8,august:8,sep:9,sept:9,september:9,oct:10,october:10,nov:11,november:11,dec:12,december:12};
        var mm = nm.toLowerCase().match(/january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec/);
        var my = nm.match(/\b(\d{4})\b/) || nm.match(/\b(\d{2})\b/);
        if(mm && my){
          var mo = mnames[mm[0].toLowerCase()];
          var yr = Number(my[1]);
          if(yr < 100) yr += (yr < 50 ? 2000 : 1900);
          if(mo >= 1 && mo <= 12 && yr >= 2000 && yr <= 2100) midDefault = yr+"-"+String(mo).padStart(2,"0");
        }
      })();
      if(opts.mid){
        midDefault = opts.mid;
        midSrc = " (from your list)";
      } else if(midDefault){
        if(quiet){
          midSrc = " (from the file name)";
        } else {
          var existE = (S.months[midDefault] && (S.months[midDefault].expenses||[]).length) || 0;
          var cmsg = "Month detected from the file name: "+monthLabel(midDefault)+"\n\n"
            + "All expenses (Daily Expenses) from this file will ALSO go into this month ("+monthLabel(midDefault)+") — the sheet's date column is ignored."
            + (existE ? "\n\nNote: this month already has "+existE+" expenses." : "")
            + "\n\nIs this correct? (Cancel to enter the month yourself)";
          if(confirm(cmsg)){
            midSrc = " (from the file name)";
          } else {
            midDefault = "";
          }
        }
      }
      if(!midDefault){
        if(quiet){
          setImportStatus("✗ Could not detect the month for one file", true);
          if(opts.done) opts.done(null, "month not detected (add the month name in the file name)");
          return;
        }
        var ans = prompt("Which month is this data for? Format: 2026-09\n\nExpenses will also go into this month (the sheet's date column is ignored).", "");
        if(!ans) return;
        var m2 = String(ans).trim().match(/^(\d{4})-(\d{1,2})$/);
        if(!m2 || Number(m2[2]) < 1 || Number(m2[2]) > 12){ alert("Wrong format (e.g. 2026-09). Nothing was imported."); return; }
        midDefault = m2[1]+"-"+String(Number(m2[2])).padStart(2,"0");
      }
      (j.bookings||[]).forEach(function(b){
        // Tickets: mahina hamesha FILE ka — sheet ki date ka mahina ignore, sirf din rakhte hain
        var rawDate = findKey(b, "date");
        var sRaw = String(rawDate==null?"":rawDate).trim();
        var parsed = sheetDate(rawDate, midDefault);
        var dayNum = 0;
        if(parsed){
          var dpn = Number(parsed.slice(8,10));
          if(dpn >= 1 && dpn <= 31) dayNum = dpn;
        } else {
          var nOnly = Number(sRaw);
          if(nOnly >= 1 && nOnly <= 31 && nOnly === Math.floor(nOnly) && sRaw.indexOf("/") === -1) dayNum = nOnly;
        }
        var midT = midDefault || (parsed ? parsed.slice(0,7) : "");
        if(!midT){ nSkip++; return; }
        var maxDay = new Date(Number(midT.slice(0,4)), Number(midT.slice(5,7)), 0).getDate();
        if(dayNum < 1 || dayNum > maxDay) dayNum = 1;
        var d = midT + "-" + String(dayNum).padStart(2,"0");
        var name = String(findKey(b, "name")||findKey(b, "customer")||"").trim();
        // Sheet mein cost/sale pehle se total hain — quantity se multiply NAHI hota
        var cost = sheetNum(findKey(b, "cost"));
        var sale = sheetNum(findKey(b, "sale"));
        var sp = sheetNum(findKey(b, "profit"));
        if(sp !== 0) sale = cost + sp; // sheet ka apna Profit column haqeeqat hai
        // TOTAL / grand total / bilkul khali rows skip karein
        if(/^(total|grand|sum)/i.test(name) || (!name && !String(findKey(b, "service")||"").trim())){ nSkip++; return; }
        if(!(cost>0 || sale>0)){ nSkip++; return; }
        // Duplicate check: client + cost + sale kisi bhi mahine mein pehle se ho to dobara na aaye —
        // magar shayad double-entry hai to ek copy mark ke saath chhod dein
        var dup = S.tickets.some(function(t){
          return String(t.client||"").trim().toLowerCase() === String(name||"Client").trim().toLowerCase()
              && Number(t.cost) === cost && Number(t.sale) === sale && !ticketAdj(t);
        });
        var detail = String(findKey(b, "service")||findKey(b, "remarks")||"").trim();
        function mkTicket(doubleFlag){
          S.tickets.push({ id:uid(), date:d, client:name || "Client", detail:detail, cost:cost, sale:sale, doubleEntry:doubleFlag || undefined });
        }
        if(dup){
          var midT_ = String(d).slice(0,7);
          var alreadyFlagged = S.tickets.some(function(t){
            return String(t.client||"").trim().toLowerCase() === String(name||"Client").trim().toLowerCase()
                && Number(t.cost) === cost && Number(t.sale) === sale && !ticketAdj(t)
                && t.doubleEntry && String(t.date||"").slice(0,7) === midT_;
          });
          if(alreadyFlagged){ nDup++; return; } // dobara import par pehle se marked hai
          mkTicket(true); nFlagged++; return;
        }
        mkTicket(false);
        nT++;
      });
      (j.expenses||[]).forEach(function(e){
        // Daily Expenses: date ko ignore karte hain — kharcha usi mahine mein jata hai jis file se aaya hai
        var amt = sheetNum(findKey(e, "amount"));
        if(!(amt>0)){ nSkipE++; return; }
        var mid = midDefault || String(sheetDate(findKey(e, "date"), midDefault)||"").slice(0,7);
        if(!mid){ nSkipE++; return; }
        if(!S.months[mid]) S.months[mid] = { incomes:[], expenses:[], applied:false };
        var det = String(findKey(e, "detail")||"").trim();
        var desc = (String(findKey(e, "expense")||"").trim() + (det ? " — "+det : "")) || "Expense";
        addExpenseItem(mid, desc, amt, "Expense", String(findKey(e, "date")) + " — " + desc);
      });
      // Monthly Summary ke kharche (B2:B6 — aap ka formula)
      (j.summary||[]).forEach(function(s){
        if(s.row < 2 || s.row > 6) return;
        if(/total/i.test(String(s.label||""))) return;
        var amt = Number(s.value) || 0;
        if(!(amt > 0)) return;
        var mid = midDefault;
        if(!S.months[mid]) S.months[mid] = { incomes:[], expenses:[], applied:false };
        var desc = (String(s.label||"").trim() || "Monthly item") + " (Summary)";
        addExpenseItem(mid, desc, amt, "Summary", desc);
      });
      // PARTNERS tab — kis partner ne kitna liya (Umair/Sarmad/Abbu ke column)
      (j.partnersRows||[]).forEach(function(p){
        if(!midDefault) return;
        function addPDraw(partner, amt){
          if(!(amt > 0)) return;
          var dd = midDefault + "-01"; // PARTNERS tab mein date nahi hoti — mahine ka pehla din
          var dup = S.draws.some(function(x){ return x.partner === partner && Number(x.amount) === amt && (x.date||"").slice(0,7) === midDefault; });
          if(dup) return;
          S.draws.push({ id:uid(), partner:partner, amount:amt, date:dd, note:"Sheet import (" + midDefault + ")" });
          nP++;
        }
        addPDraw("A", sheetNum(findKey(p, "umair")));
        addPDraw("B", sheetNum(findKey(p, "sarmad")));
        addPDraw("ABBU", sheetNum(findKey(p, "abbu")));
        // THE PARTNER column — sadqa/charity di hui
        var chA = sheetNum(findKey(p, "partner"));
        if(chA > 0 && midDefault){
          var cdup = (S.charityPaid||[]).some(function(x){ return Number(x.amount) === chA && (x.date||"").slice(0,7) === midDefault; });
          if(!cdup){
            S.charityPaid.push({ id:uid(), date:midDefault + "-01", amount:chA, note:"Sheet import (" + midDefault + ")" });
            nC++;
          }
        }
      });
      var p = j.partners||{};
      if(p.A && p.B && S.settings.partnerA==="Partner 1" && S.settings.partnerB==="Partner 2"){
        S.settings.partnerA = p.A; S.settings.partnerB = p.B;
      }
      var qz = 0;
      (j.qarza||[]).forEach(function(r){ var c = sheetNum(findKey(r, "closing")); if(c) qz = c; });
      var qMsg = "";
      if(qz>0){
        if(S.settings.loanBalance !== qz){
          if(confirm("The Loan Tracker closing balance is Rs "+qz.toLocaleString()+".\nUpdate the current loan balance to this value?")){
            S.settings.loanBalance = qz;
            qMsg = "\nLoan balance set: Rs "+qz.toLocaleString();
          }
        }
      }
      var tallyKeys = Object.keys(monthTally).sort();
      var offUniq = offMonth.filter(function(v,i,a){ return a.indexOf(v)===i; });
      var tallyHtml = tallyKeys.map(function(k){
        var t = monthTally[k];
        return "<b>"+esc(monthLabel(k))+"</b>: "+t.n+" expenses, "+esc(money(t.total))+" <span style='opacity:.75;'>(e.g. "+esc(t.sample)+")</span>";
      }).join("<br>") || "—";
      var tallyTxt = tallyKeys.map(function(k){ var t=monthTally[k]; return monthLabel(k)+": "+t.n+" expenses, "+money(t.total); }).join("\n");
      var offTxt = offUniq.length ? "\n\n⚠ Rows from other months were also found: " + offUniq.map(monthLabel).join(", ") : "";
      // is mahine ka File ID yaad rakhein — one-click dobara import isi liye
      if(midDefault){
        S.settings.fileIds = S.settings.fileIds || {};
        S.settings.fileIds[midDefault] = wantId || "";
      }
      ticketFilter = midDefault || "all"; // import ke baad tickets bhi usi mahine ke dikhein
      selectedMonth = midDefault || null;
      saveNow(); autoDistribute(); render();
      var rep2 = document.getElementById("syncReport");
      if(rep2){
        var nBs2 = (j.bookings||[]).length, nEs2 = (j.expenses||[]).length;
        var h2 = "<b>Import result:</b> rows found in the sheet: bookings "+nBs2+", expenses "+nEs2
          +"<br><b>Tickets added:</b> "+nT+" — <b>Expenses added:</b> "+nE+" — <b>Skipped:</b> "+(nSkip+nSkipE)
          +(nDup ? "<br><b>Duplicate tickets skipped (already present):</b> "+nDup : "")
          +"<br><br><b>Expenses went into these months:</b><br>"+tallyHtml
          + (offUniq.length ? "<br><b style='color:#b00;'>⚠ Rows from other months were also found: "+esc(offUniq.map(monthLabel).join(", "))+"</b>" : "");
        if(nT===0 && nBs2>0) h2 += "<br><b>First booking (not added):</b><br>"+kvInline(j.bookings[0]);
        if(nE===0 && nEs2>0) h2 += "<br><b>First expense (not added):</b><br>"+kvInline(j.expenses[0]);
        rep2.innerHTML = h2;
      }
            var sumMsg = "Import complete!\nMonth: "+midDefault+midSrc+"\n\nRows found in the sheet: tickets "+((j.bookings||[]).length)+", expenses "+((j.expenses||[]).length)+"\nTickets added: "+nT+(nDup ? " (duplicates skipped: "+nDup+")" : "")+"\nExpenses added: "+nE+(nFlagged ? "\n⚠ Possible duplicate: "+nFlagged+" (marked with ⚠ in Tickets/Monthly Accounts — press ✓ to remove the flag if correct, or ✕ to delete)" : "")+"\nPartner withdrawals added: "+nP+((nC>0)?"\nCharity paid (entries): "+nC:"")+((nSkip||nSkipE)?"\nRows skipped (missing date or amount): "+(nSkip+nSkipE):"")+qMsg+(tallyTxt ? "\n\nExpenses went into these months:\n"+tallyTxt : "")+offTxt+"\n\nImportant: compare 2-3 tickets with your sheet to confirm cost/sale are correct. If something looks wrong, tell me — it can be fixed with one setting." + ((((j.bookings||[]).length===0) && ((j.expenses||[]).length===0)) ? "\n\nNo rows were found in the sheet — either the headers were not recognised or the tab is empty. First press the 'Test' button — it shows the file name and tabs. If it is the wrong file, enter that file's File ID and import again." : ((nT===0 && (j.bookings||[]).length>0) ? "\n\nRows were found but not added — date/name/amount were not recognised. First row headings: ["+Object.keys(j.bookings[0]||{}).join("; ")+"] and values: ["+Object.values(j.bookings[0]||{}).join("; ")+"] — please send me these." : ""));
      if(quiet){
        if(opts.done) opts.done(midDefault, monthLabel(midDefault)+": tickets +"+nT+", expenses +"+nE+(nFlagged ? ", ⚠ possible duplicate "+nFlagged : "")+(nDupE ? " (already present: "+nDupE+")" : "")+", withdrawals +"+nP);
      } else {
        alert(sumMsg);
      }
    })
    .catch(function(){ setImportStatus("Could not get data from the sheet (check the import endpoint/internet)", true); if(!quiet) alert("Could not get data from the sheet. Check the Google import endpoint and your internet."); if(opts.done) opts.done(null, "data not found (internet/endpoint)"); });
}
