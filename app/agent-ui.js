/* ---------- PC Agent tab (v4.46) ----------
   App se Worker /agent/enqueue par task bhejta he; PC par chal raha AB Agent
   (agent/agent.mjs daemon) usay utha kar Meezab + Sastaticket (+ optional Google)
   par search karta he aur result Worker mein save karta he; ye tab poll karke
   comparison table dikhata he. Agent offline ho to task queue mein rehta he. */
var AGT_STORE = "ab_agent_tasks_v1";
var AGT = { loaded:false, history:[], activeId:"", pollTimer:null, statusTimer:null, submitting:false, lastResult:null };

function agtLoad(){
  if(AGT.loaded) return;
  AGT.loaded = true;
  try{
    var a = JSON.parse(localStorage.getItem(AGT_STORE) || "[]");
    if(Array.isArray(a)) AGT.history = a.filter(function(x){ return x && x.id && x.query; }).slice(0, 12);
  }catch(e){ AGT.history = []; }
  try{ AGT.activeId = localStorage.getItem("ab_agent_active") || ""; }catch(e){}
}
function agtSave(){
  try{ localStorage.setItem(AGT_STORE, JSON.stringify(AGT.history.slice(0, 12))); }catch(e){}
  try{ if(AGT.activeId) localStorage.setItem("ab_agent_active", AGT.activeId); else localStorage.removeItem("ab_agent_active"); }catch(e){}
}
function agtWhen(ts){
  try{ return new Date(Number(ts) || Date.now()).toLocaleString("en-GB", { day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit" }); }catch(e){ return ""; }
}
function agtQueryText(q){
  if(!q) return "";
  return (q.from || "?") + " → " + (q.to || "?") + " · " + (q.date || "") + (q.returnDate ? " – " + q.returnDate : "")
    + " · " + (Number(q.adults) || 1) + "A/" + (Number(q.children) || 0) + "C · " + String(q.cabin || "economy").replace("_", " ");
}
function agtMoney(n){ try{ return money(Math.round(Number(n) || 0)); }catch(e){ return "PKR " + Math.round(Number(n) || 0).toLocaleString("en-US"); } }
function agtSiteName(s){ return s === "meezab" ? "Meezab" : (s === "sastaticket" ? "Sastaticket" : (s === "google" ? "Google Flights" : s)); }

function viewAgent(){
  agtLoad();
  var d = today();
  var h = '<div class="card agt-card">'
    + '<div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">'
    + '<h2 style="margin:0; flex:1;">PC Agent</h2>'
    + '<span id="agtStatus" class="agt-badge">Checking…</span>'
    + '<button type="button" class="btn small" id="agtRefresh" title="Refresh agent status">↻</button></div>'
    + '<div id="agtStatusNote" class="hint" style="margin-top:4px;"></div>'
    + '<div class="row" style="margin-top:10px;">'
    + '<div><label for="agtFrom">From (IATA)</label><input id="agtFrom" maxlength="3" autocomplete="off" style="text-transform:uppercase; font-weight:600;"></div>'
    + '<div><label for="agtTo">To (IATA)</label><input id="agtTo" maxlength="3" autocomplete="off" style="text-transform:uppercase; font-weight:600;"></div></div>'
    + '<div class="row" style="margin-top:8px;">'
    + '<div><label for="agtDate">Departure</label><input type="date" id="agtDate" value="' + esc(d) + '"></div>'
    + '<div><label for="agtReturn">Return (optional)</label><input type="date" id="agtReturn"></div></div>'
    + '<div class="row" style="margin-top:8px;">'
    + '<div><label for="agtAdults">Adults</label><select id="agtAdults">' + [1,2,3,4,5,6,7,8,9,10].map(function(n){ return '<option value="' + n + '">' + n + '</option>'; }).join('') + '</select></div>'
    + '<div><label for="agtChildren">Children</label><select id="agtChildren">' + [0,1,2,3,4,5,6].map(function(n){ return '<option value="' + n + '">' + n + '</option>'; }).join('') + '</select></div>'
    + '<div><label for="agtCabin">Cabin</label><select id="agtCabin"><option value="economy">Economy</option><option value="premium_economy">Premium economy</option><option value="business">Business</option><option value="first">First</option></select></div></div>'
    + '<div style="margin-top:10px; font-size:13px; font-weight:600;">Sites:</div>'
    + '<div style="display:flex; gap:14px; flex-wrap:wrap; margin-top:4px;">'
    + '<label style="display:flex; gap:6px; align-items:center; margin:0;"><input type="checkbox" id="agtSiteMeezab" checked style="width:auto;"> Meezab</label>'
    + '<label style="display:flex; gap:6px; align-items:center; margin:0;"><input type="checkbox" id="agtSiteSasta" checked style="width:auto;"> Sastaticket</label>'
    + '<label style="display:flex; gap:6px; align-items:center; margin:0;"><input type="checkbox" id="agtSiteGoogle" style="width:auto;"> Google Flights (optional)</label></div>'
    + '<div id="agtMsg" role="alert" class="hint" style="margin-top:6px; font-weight:600;"></div>'
    + '<div class="fa-actions" style="margin-top:8px;"><button type="button" class="btn primary" id="agtGo">Search with PC Agent</button></div>'
    + '<div class="hint" style="margin-top:6px;">The task is queued for your PC agent. Keep the PC on with AB Agent running; results appear here when ready (usually 10–40 seconds).</div>'
    + '</div>'
    + '<div id="agtTaskBox"></div>'
    + '<div id="agtResults"></div>'
    + '<div class="card" id="agtHistoryCard"><h2>Agent search history</h2><div id="agtHistory"></div></div>';
  return h;
}

function agtSetMsg(text, bad){
  var el = document.getElementById("agtMsg"); if(!el) return;
  el.textContent = text || "";
  el.style.color = bad ? "var(--red)" : "var(--green)";
}

function agtRefreshStatus(){
  var el = document.getElementById("agtStatus"), note = document.getElementById("agtStatusNote");
  if(!el) return;
  fetch(tgRelayUrl() + "/agent/status").then(function(r){ return r.json(); }).then(function(j){
    if(!el.isConnected) return;
    if(!j || !j.ok){ el.textContent = "Unavailable"; el.className = "agt-badge off"; if(note) note.textContent = "Could not read agent status."; return; }
    if(j.online){
      el.textContent = "Online"; el.className = "agt-badge on";
      var hb = j.heartbeat || {};
      if(note) note.textContent = "Agent: " + (hb.name || "AB Agent") + (hb.browser ? " · " + hb.browser : "") + (hb.at ? " · last seen " + agtWhen(hb.at) : "");
    } else {
      el.textContent = "Offline"; el.className = "agt-badge off";
      if(note) note.textContent = j.agentKeyConfigured
        ? "Agent is offline. You can still queue a search — it will run when the PC agent comes online."
        : "Worker has no AGENT_KEY secret yet — add it in Cloudflare Worker settings.";
    }
  }).catch(function(){
    if(!el.isConnected) return;
    el.textContent = "Unavailable"; el.className = "agt-badge off";
    if(note) note.textContent = "Worker status unavailable (check internet).";
  });
}

function agtHistoryEntry(id){ for(var i = 0; i < AGT.history.length; i++) if(AGT.history[i].id === id) return AGT.history[i]; return null; }

function agtRenderTask(){
  var box = document.getElementById("agtTaskBox"); if(!box) return;
  var item = AGT.activeId ? agtHistoryEntry(AGT.activeId) : null;
  if(!item){ box.innerHTML = ""; return; }
  var st = item.status === "done" ? "Results ready" : (item.status === "error" ? "Search failed" : "Searching…");
  box.innerHTML = '<div class="card"><div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">'
    + '<b style="flex:1;">' + esc(agtQueryText(item.query)) + '</b>'
    + '<span class="agt-badge ' + (item.status === "done" ? "on" : (item.status === "error" ? "off" : "wait")) + '">' + esc(st) + '</span></div>'
    + '<div class="hint" style="margin-top:4px;">Queued ' + esc(agtWhen(item.createdAt))
    + (item.status === "queued" || item.status === "running" ? ' · waiting for PC agent…' : '')
    + (item.error ? " · " + esc(item.error) : "") + '</div>'
    + (item.status === "queued" || item.status === "running" ? '<div class="agt-progress"><i></i></div>' : '')
    + '</div>';
}

function agtRenderResults(){
  var host = document.getElementById("agtResults"); if(!host) return;
  var res = AGT.lastResult;
  if(!res || !res.sites){ host.innerHTML = ""; return; }
  var h = '<div class="card"><h2>Agent results — ' + esc(agtQueryText(res.query)) + '</h2>';
  h += '<div class="table-wrap"><table class="stack-mobile"><thead><tr><th>Site</th><th>Status</th><th class="num">Best fare</th><th class="num">Options</th></tr></thead><tbody>';
  (res.sites || []).forEach(function(s){
    h += '<tr><td><b>' + esc(s.label || s.site) + '</b></td>'
      + '<td>' + (s.ok ? 'ok' : '<span style="color:var(--red);">failed</span>') + (s.error || s.note ? ' <span class="hint">' + esc((s.error || s.note || "").slice(0, 120)) + '</span>' : '') + '</td>'
      + '<td class="num">' + (s.minPrice != null ? esc(agtMoney(s.minPrice)) : "—") + '</td>'
      + '<td class="num">' + (Number(s.count) || 0) + '</td></tr>';
  });
  h += '</tbody></table></div>';
  if((res.offers || []).length){
    h += '<div style="margin-top:10px; font-weight:600; font-size:13px;">Cheapest offers</div>'
      + '<div class="table-wrap"><table class="stack-mobile"><thead><tr><th>#</th><th>Site</th><th>Flight</th><th>Times</th><th>Stops</th><th class="num">Fare</th><th></th></tr></thead><tbody>';
    res.offers.slice(0, 15).forEach(function(o, i){
      var stops = o.stops == null ? "—" : (o.stops === 0 ? "non-stop" : o.stops + " stop" + (o.stops > 1 ? "s" : ""));
      h += '<tr><td>' + (i + 1) + '</td><td>' + esc(o.siteLabel || agtSiteName(o.site)) + '</td>'
        + '<td><b>' + esc([o.airline, o.flight].filter(Boolean).join(" · ")) + '</b></td>'
        + '<td>' + esc((o.departure || "—") + " – " + (o.arrival || "—")) + '</td>'
        + '<td>' + esc(stops) + '</td><td class="num"><b>' + esc(agtMoney(o.price)) + '</b></td>'
        + '<td><button type="button" class="btn small" data-agt-save="' + i + '" style="margin:0;">Save note</button></td></tr>';
    });
    h += '</tbody></table></div>';
    h += '<div class="hint" style="margin-top:6px;">Agent prices are live at search time; confirm on the site before quoting/book. Markup/tax is not applied here.</div>';
  } else {
    h += '<div class="empty">No offers returned. Check the site status/errors above.</div>';
  }
  h += '</div>';
  host.innerHTML = h;
  host.querySelectorAll("[data-agt-save]").forEach(function(b){
    b.onclick = function(){
      var o = res.offers[Number(this.getAttribute("data-agt-save"))];
      if(!o) return;
      var title = "Agent fare — " + (o.from || (res.query && res.query.from) || "") + "→" + (o.to || (res.query && res.query.to) || "") + " " + ((res.query && res.query.date) || "");
      var lines = [agtQueryText(res.query), (o.siteLabel || agtSiteName(o.site)) + " · " + [o.airline, o.flight].filter(Boolean).join(" ") + " · " + (o.departure || "") + "–" + (o.arrival || "") + " · " + (o.stops === 0 ? "non-stop" : (o.stops != null ? o.stops + " stop(s)" : "")) + " · " + agtMoney(o.price), "Agent search " + agtWhen(Date.now())];
      if(typeof fileAddLinkNote !== "function"){ appToast("Ticket Files is not ready.", true); return; }
      try{
        fileAddLinkNote("note", title, "", lines.join("\n"), "", "");
        try{ if(typeof githubSyncConfigured === "function" && githubSyncConfigured() && typeof saveNow === "function") saveNow(function(){}); else save(); }catch(e){ save(); }
        try{ if(typeof tgSend === "function") tgSend("Agent fare saved", title); }catch(e){}
        appToast("✓ Saved to Ticket Files");
      }catch(e){ appToast("Could not save: " + ((e && e.message) || e), true); }
    };
  });
}

function agtRenderHistory(){
  var host = document.getElementById("agtHistory"); if(!host) return;
  if(!AGT.history.length){ host.innerHTML = '<div class="empty">No agent searches yet.</div>'; return; }
  var h = '<div class="table-wrap"><table class="stack-mobile"><thead><tr><th>Search</th><th>When</th><th>Status</th><th></th></tr></thead><tbody>';
  AGT.history.slice(0, 10).forEach(function(x){
    var st = x.status === "done" ? "done" : (x.status === "error" ? "failed" : "pending");
    h += '<tr><td>' + esc(agtQueryText(x.query)) + '</td><td>' + esc(agtWhen(x.createdAt)) + '</td><td>' + esc(st) + '</td>'
      + '<td><button type="button" class="btn small" data-agt-view="' + esc(x.id) + '" style="margin:0;">View</button></td></tr>';
  });
  h += '</tbody></table></div>';
  host.innerHTML = h;
  host.querySelectorAll("[data-agt-view]").forEach(function(b){
    b.onclick = function(){
      var id = this.getAttribute("data-agt-view");
      var item = agtHistoryEntry(id); if(!item) return;
      AGT.activeId = id; agtSave(); AGT.lastResult = item.result || null;
      agtRenderTask(); agtRenderResults();
      if(item.result) return;
      agtFetchResult(id);
    };
  });
}

function agtSetTaskDone(item, rec){
  item.status = rec.ok ? "done" : "error";
  item.result = rec.ok ? rec.result : null;
  item.error = rec.error || (rec.ok ? "" : "Search returned no fares");
  item.doneAt = Date.now();
  agtSave();
  AGT.lastResult = item.result || null;
  agtRenderTask(); agtRenderResults(); agtRenderHistory();
  if(rec.ok) agtSetMsg("✓ Agent search complete — results below.", false);
  else agtSetMsg("Agent search failed: " + (rec.error || "unknown error"), true);
}

function agtFetchResult(id){
  if(!id) return;
  fetch(tgRelayUrl() + "/agent/result?id=" + encodeURIComponent(id)).then(function(r){ return r.json(); }).then(function(j){
    if(AGT.activeId !== id) return;
    var item = agtHistoryEntry(id); if(!item) return;
    if(j && j.ok && j.result){ agtStopPoll(); agtSetTaskDone(item, j.result); return; }
    /* Not ready yet — keep polling */
    agtSchedulePoll(id);
  }).catch(function(){
    if(AGT.activeId === id) agtSchedulePoll(id);
  });
}
function agtStopPoll(){ if(AGT.pollTimer){ clearTimeout(AGT.pollTimer); AGT.pollTimer = null; } }
function agtSchedulePoll(id){
  agtStopPoll();
  AGT.pollTimer = setTimeout(function(){ AGT.pollTimer = null; if(AGT.activeId === id) agtFetchResult(id); }, 2500);
}

function agtStartSearch(){
  if(AGT.submitting) return;
  var v = function(id){ return ((document.getElementById(id) || {}).value || "").trim(); };
  var params = {
    from: v("agtFrom").toUpperCase(), to: v("agtTo").toUpperCase(), date: v("agtDate"),
    returnDate: v("agtReturn"), adults: Number(v("agtAdults")) || 1, children: Number(v("agtChildren")) || 0,
    cabin: v("agtCabin") || "economy", sites: []
  };
  if((document.getElementById("agtSiteMeezab") || {}).checked) params.sites.push("meezab");
  if((document.getElementById("agtSiteSasta") || {}).checked) params.sites.push("sastaticket");
  if((document.getElementById("agtSiteGoogle") || {}).checked) params.sites.push("google");
  if(!/^[A-Z]{3}$/.test(params.from) || !/^[A-Z]{3}$/.test(params.to)){ agtSetMsg("From and To need 3-letter airport codes (e.g. KHI, JED).", true); return; }
  if(params.from === params.to){ agtSetMsg("From and To must be different.", true); return; }
  if(!/^\d{4}-\d{2}-\d{2}$/.test(params.date)){ agtSetMsg("Choose a departure date.", true); return; }
  if(params.returnDate && params.returnDate < params.date){ agtSetMsg("Return date cannot be before departure.", true); return; }
  if(!params.sites.length){ agtSetMsg("Tick at least one site.", true); return; }
  AGT.submitting = true;
  var btn = document.getElementById("agtGo"); if(btn){ btn.disabled = true; btn.textContent = "Queueing…"; }
  agtSetMsg("Queueing task for your PC agent…", false);
  fetch(tgRelayUrl() + "/agent/enqueue", {
    method:"POST", headers:{ "Content-Type":"application/json" },
    body: JSON.stringify({ params: params })
  }).then(function(r){ return r.json().then(function(j){ if(!r.ok || !j.ok) throw new Error((j && j.error) || ("HTTP " + r.status)); return j; }); })
    .then(function(j){
      var item = { id: j.id, query: params, createdAt: Date.now(), status:"queued" };
      AGT.history = [item].concat(AGT.history.filter(function(x){ return x.id !== j.id; })).slice(0, 12);
      AGT.activeId = j.id; AGT.lastResult = null;
      agtSave(); agtSetMsg("Task queued — PC agent will run it shortly.", false);
      agtRenderTask(); agtRenderResults(); agtRenderHistory();
      agtRefreshStatus();
      agtFetchResult(j.id);
    }).catch(function(e){
      agtSetMsg("Could not queue task: " + ((e && e.message) || e), true);
    }).then(function(){
      AGT.submitting = false;
      var b = document.getElementById("agtGo"); if(b){ b.disabled = false; b.textContent = "Search with PC Agent"; }
    });
}

function agentBind(){
  agtLoad();
  var go = document.getElementById("agtGo"); if(go) go.onclick = agtStartSearch;
  var rf = document.getElementById("agtRefresh"); if(rf) rf.onclick = function(){ agtRefreshStatus(); };
  /* Resume active task if any, otherwise show last finished result from history. */
  var active = AGT.activeId ? agtHistoryEntry(AGT.activeId) : null;
  if(!active){
    for(var i = 0; i < AGT.history.length; i++){ if(AGT.history[i].result){ AGT.lastResult = AGT.history[i].result; break; } }
  } else if(active.result){ AGT.lastResult = active.result; }
  agtRenderTask(); agtRenderResults(); agtRenderHistory();
  agtRefreshStatus();
  if(AGT.statusTimer) clearInterval(AGT.statusTimer);
  AGT.statusTimer = setInterval(function(){ if(currentTab === "agent") agtRefreshStatus(); else agentOnHide(); }, 20000);
  if(active && (active.status === "queued" || active.status === "running")) agtFetchResult(active.id);
}
function agentOnHide(){
  if(AGT.statusTimer){ clearInterval(AGT.statusTimer); AGT.statusTimer = null; }
  /* polling chalta rahe agar task pending he — tab badalne par bhi result aa jaye */
  if(AGT.activeId){
    var it = agtHistoryEntry(AGT.activeId);
    if(it && !it.result && (it.status === "queued" || it.status === "running")) agtSchedulePoll(AGT.activeId);
  }
}
