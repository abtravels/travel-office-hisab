function totalsPinOk(){
  var pin = String(S.settings.totalsPin || "");
  if(!pin){
    var p1 = prompt("Show totals ke liye pehle passcode set karein (kam az kam 4 characters):");
    if(p1 == null) return false;
    p1 = String(p1).trim();
    if(p1.length < 4){ alert("Passcode kam az kam 4 characters ka hona chahiye."); return false; }
    var p2 = prompt("Passcode dobara likhein (confirm):");
    if(p2 == null) return false;
    if(String(p2).trim() !== p1){ alert("Passcode match nahi hua — dobara koshish karein."); return false; }
    S.settings.totalsPin = p1;
    save();
    return true;
  }
  var got = prompt("Passcode likhein (Show totals):");
  if(got == null) return false;
  if(String(got).trim() !== pin){ alert("Ghalat passcode."); return false; }
  return true;
}
/* Stat tile ka number badla ho to ek chhota spring pop (motion). Value DOM se
   padhi jati he; animation sirf transform par chalti he, layout par nahi. */
var abStatSeen = {};
function abStatBump(app){
  if(!app) return;
  var tiles = app.querySelectorAll(".stat");
  for(var i = 0; i < tiles.length; i++){
    var t = tiles[i], v = t.querySelector(".v");
    if(!v) continue;
    var key = (t.querySelector(".t") || {}).textContent || ("i" + i);
    var val = v.textContent;
    var prev = abStatSeen[key];
    abStatSeen[key] = val;
    if(prev == null || prev === val) continue;
    t.classList.remove("ab-bump");
    void t.offsetWidth;
    t.classList.add("ab-bump");
  }
}
function applyStatPrivacy(){
  var app = document.getElementById("app");
  if(!app) return;
  var grids = [].slice.call(app.querySelectorAll(".grid2")).filter(function(g){
    return g.querySelector(".stat") && !g.querySelector("input, textarea, select");
  });
  grids.forEach(function(g){
    if(g.closest(".sumwrap")) return;
    var wrap = document.createElement("div");
    wrap.className = "sumwrap";
    g.parentNode.insertBefore(wrap, g);
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sum-btn";
    btn.innerHTML = 'Show totals';
    wrap.appendChild(btn);
    wrap.appendChild(g);
    g.style.display = "none";
    btn.onclick = function(){
      var open = g.style.display !== "none";
      if(!open && !totalsPinOk()) return;
      g.style.display = open ? "none" : "";
      btn.innerHTML = open ? 'Show totals' : 'Hide totals';
      // Khulte hue 20 second baad khud chhup jaye (privacy)
      if(btn._hideTimer){ clearTimeout(btn._hideTimer); btn._hideTimer = null; }
      if(!open){
        btn._hideTimer = setTimeout(function(){
          g.style.display = "none";
          btn.innerHTML = 'Show totals';
          btn._hideTimer = null;
        }, 20000);
      }
    };
  });
}
/* ---------- Skeleton / khaali jagah (v3.97) ----------
   "Load ho raha he…" ki jagah patli skeleton lines, aur khaali list par sirf
   "kuch nahi" nahi — line icon aur samjhaane wali line. Dono text-based hain,
   is liye screen reader ko wahi matlab milta he jo pehle milta tha. */
/* Line icons — emoji ki jagah (har phone par wahi shakl, aur theme ka rang
   khud lete hain, kyunke stroke currentColor he). Paths 24x24 grid par hain. */
var AB_ICONS = {
  ticket: '<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h11A2.5 2.5 0 0 1 20 8.5v1.2a2.3 2.3 0 0 0 0 4.6v1.2A2.5 2.5 0 0 1 17.5 18h-11A2.5 2.5 0 0 1 4 15.5v-1.2a2.3 2.3 0 0 0 0-4.6Z"/><path d="M14 6v12"/>',
  users: '<circle cx="9" cy="9" r="3.2"/><path d="M3.5 19c.6-3 2.9-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><path d="M16 6.4a3.2 3.2 0 0 1 0 6.2"/><path d="M17.6 14.9c1.7.6 2.7 2 3 4.1"/>',
  folder: '<path d="M3.5 8.5A2 2 0 0 1 5.5 6.5h3.2l1.8 2h7.8a2 2 0 0 1 2 2v6.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z"/>',
  card: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><path d="M7 14.5h4"/>',
  chart: '<path d="M4 19V5"/><path d="M4 19h16"/><path d="M8 16v-4"/><path d="M12.5 16V8"/><path d="M17 16v-6"/>'
};
function abIc(name){
  var d = AB_ICONS[name] || AB_ICONS.ticket;
  return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + d + '</svg>';
}
function abSkeleton(rows){
  var n = Math.max(1, Number(rows) || 3), out = '<div class="ab-skel" aria-hidden="true">';
  for(var i = 0; i < n; i++){
    out += '<div class="ab-skel-row" style="width:' + (100 - (i % 3) * 14) + '%; margin-top:' + (i ? 8 : 0) + 'px;"></div>';
  }
  return out + '</div>';
}
function abEmpty(icon, text){
  return '<div class="ab-empty"><div class="ab-empty-ic" aria-hidden="true">' + abIc(icon) + '</div>'
       + '<div class="ab-empty-t">' + text + '</div></div>';
}
/* Tab badalne par ek hi motion: jahan browser View Transitions deta he wahan
   us ki crossfade, warna ab-enter wala purana fallback. Dono ek saath kabhi
   nahi chaltin, aur reduced-motion par kuch bhi nahi.
   after() render ke BAAD chalta he — view transition render ko agle frame mein
   chalata he, is liye scroll wapas karna usi ke andar hona chahiye. */
function abTabRender(after){
  var done = function(){ render(); if(typeof after === "function") after(); };
  var reduce = false;
  try{ reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }catch(e){}
  if(!reduce && typeof document.startViewTransition === "function"){
    abEnterPending = false;
    try{
      var vt = document.startViewTransition(done);
      /* Tezi se do tab dabane par pehli transition radd ho jati he aur us ke
         wada (promise) reject hote hain — unhein chup chaap khatam kar dein,
         warna console mein "Unhandled promise rejection" aati he. */
      if(vt){
        if(vt.ready && vt.ready.catch) vt.ready.catch(function(){});
        if(vt.finished && vt.finished.catch) vt.finished.catch(function(){});
      }
      return;
    }catch(e){}
  }
  done();
}
function showTab(k){ switchTab(k); }
/* Screen-reader labels + form metadata for dynamically rendered screens.
   Icon-only buttons (✕ / svg / ⋯) ko title se aria-label milta he; inputs ko
   name + autocomplete="off" (password fields current-password rehte hain). */
function a11yEnhance(root){
  root = root || document;
  var btns = root.querySelectorAll("button");
  for(var i = 0; i < btns.length; i++){
    var b = btns[i];
    if(b.getAttribute("aria-label") || b.getAttribute("aria-labelledby")) continue;
    var txt = String(b.textContent || "").replace(/\s+/g, " ").trim();
    var hasSvg = !!b.querySelector("svg");
    var iconOnly = !txt || /^[✕✖×↻↗⋯✔✓]+$/.test(txt) || (hasSvg && txt.length <= 2);
    if(!iconOnly) continue;
    var label = b.getAttribute("title") || "";
    if(!label){
      if(/[✕✖×]/.test(txt)) label = "Delete";
      else if(/⋯/.test(txt)) label = "Actions";
      else if(/↻/.test(txt)) label = "Refresh";
      else if(/↗/.test(txt)) label = "Open";
      else if(hasSvg) label = "Action";
    }
    if(!label && b.id) label = b.id;
    if(label) b.setAttribute("aria-label", label);
  }
  var fields = root.querySelectorAll("input, select, textarea");
  for(var j = 0; j < fields.length; j++){
    var el = fields[j];
    if(el.id && !el.getAttribute("name")) el.setAttribute("name", el.id);
    if(el.tagName !== "INPUT") continue;
    var ty = String(el.getAttribute("type") || "text").toLowerCase();
    if(!el.getAttribute("autocomplete") && /^(text|search|tel|email|number|url|password)$/.test(ty)){
      el.setAttribute("autocomplete", ty === "password" ? "current-password" : "off");
    }
    if(ty === "tel" && !el.getAttribute("inputmode")) el.setAttribute("inputmode", "tel");
    if(ty === "email" && !el.getAttribute("inputmode")) el.setAttribute("inputmode", "email");
    if(ty === "url" && !el.getAttribute("inputmode")) el.setAttribute("inputmode", "url");
  }
}
