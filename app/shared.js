function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,7); }
var _moneyFmt = null;
/* Number inputs: "150,000" / "Rs 150000" / "1 50 000" bhi sahi samjhein —
   warna prompt mein comma likhne par app raqam ghalat samajh kar purani value rakh deti thi. */
function numFromText(v){
  if(v == null) return NaN;
  var s = String(v).replace(/[^0-9.\-]/g, "");
  if(!s || s === "-" || s === ".") return NaN;
  return Number(s);
}
function money(n){
  n = Math.round((Number(n)||0) * 100) / 100;
  if(!_moneyFmt){ try{ _moneyFmt = new Intl.NumberFormat("en-PK"); }catch(e){ _moneyFmt = null; } }
  return "Rs " + (_moneyFmt ? _moneyFmt.format(n) : n.toLocaleString());
}
function today(){ var d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function dmy(s){ var m = String(s==null?"":s).match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? (m[3]+"/"+m[2]+"/"+m[1].slice(-2)) : String(s==null?"":s); }
/* Native date picker chhupaye baghair display dd/mm/yy — input ki value ISO hi rehti hai. */
function syncDateDisplay(inp){
  if(!inp) return;
  var wrap = inp.closest ? inp.closest(".date-wrap") : null;
  var out = wrap ? wrap.querySelector(".date-display") : null;
  if(!out) return;
  var v = String(inp.value || "");
  out.textContent = v ? dmy(v) : "dd/mm/yy";
  out.classList.toggle("empty", !v);
}
function refreshDateDisplays(root){
  (root || document).querySelectorAll('.date-wrap input[type="date"]').forEach(syncDateDisplay);
}
function enhanceDateInputs(root){
  (root || document).querySelectorAll('input[type="date"]').forEach(function(inp){
    if(inp.closest && inp.closest(".date-wrap")){ syncDateDisplay(inp); return; }
    var wrap = document.createElement("span");
    wrap.className = "date-wrap";
    inp.parentNode.insertBefore(wrap, inp);
    wrap.appendChild(inp);
    var out = document.createElement("span");
    out.className = "date-display";
    out.setAttribute("aria-hidden", "true");
    wrap.appendChild(out);
    inp.addEventListener("input", function(){ syncDateDisplay(inp); });
    inp.addEventListener("change", function(){ syncDateDisplay(inp); });
    inp.addEventListener("focus", function(){ syncDateDisplay(inp); });
    inp.addEventListener("click", function(){ syncDateDisplay(inp); });
    syncDateDisplay(inp);
  });
}
/* Invoice date style: 16-Nov-2026 */
function dmyLong(s){
  var m = String(s==null?"":s).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(!m) return String(s==null?"":s);
  return String(Number(m[3])) + "-" + MONTH_NAMES[Number(m[2])-1] + "-" + m[1];
}
/* Text date/time inputs (class="dt" / "tm") — user types dd/mm/yy, we store ISO */
function isoDate(v){
  var s = String(v==null?"":v).trim();
  if(!s) return "";
  if(/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  var r = sheetDate(s);
  return /^\d{4}-\d{2}-\d{2}$/.test(r) ? r : "";
}
function fmtDmy(v){
  var s = String(v==null?"":v).trim();
  if(!s) return "";
  var iso = isoDate(s);
  return iso ? dmy(iso) : s;
}
function parseTimeInput(v){
  var s = String(v==null?"":v).trim().toLowerCase().replace(/\./g, ":");
  if(!s) return "";
  function p2(n){ return String(n).padStart(2,"0"); }
  if(/^\d{3,4}$/.test(s)){
    var mi0 = Number(s.slice(-2)), hh0 = Number(s.slice(0, s.length-2));
    return (hh0 <= 23 && mi0 <= 59) ? (p2(hh0)+":"+p2(mi0)) : "";
  }
  var m = s.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if(!m) return "";
  var hh = Number(m[1]), mi = m[2] ? Number(m[2]) : 0, ap = m[3] || "";
  if(ap === "pm" && hh < 12) hh += 12;
  if(ap === "am" && hh === 12) hh = 0;
  if(hh > 23 || mi > 59) return "";
  return p2(hh) + ":" + p2(mi);
}
function fmtTime(v){
  var s = String(v==null?"":v).trim();
  if(!s) return "";
  var t = parseTimeInput(s);
  return t || s;
}
function readDateEl(el, fallbackToday){
  var raw = el ? String(el.value||"").trim() : "";
  if(!raw) return fallbackToday ? today() : "";
  var iso = isoDate(raw);
  if(!iso){
    alert("Date not understood: \"" + raw + "\". Please write it as dd/mm/yy (e.g. " + dmy(today()) + ").");
    if(el){ el.focus(); try{ el.select(); }catch(e){} }
    return null;
  }
  return iso;
}
function readDate(id, fallbackToday){
  return readDateEl(document.getElementById(id), fallbackToday);
}
function readTime(id){
  var el = document.getElementById(id);
  var raw = el ? String(el.value||"").trim() : "";
  if(!raw) return "";
  var t = parseTimeInput(raw);
  if(!t){
    alert("Time not understood: \"" + raw + "\". Please write it like 14:30 or 2:30 PM.");
    if(el){ el.focus(); try{ el.select(); }catch(e){} }
    return null;
  }
  return t;
}
function monthLabel(m){ var p=m.split("-"); return MONTH_NAMES[Number(p[1])-1] + " " + p[0]; }
function esc(t){ return String(t==null?"":t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
/* ================= PROFESSIONAL IN-APP DIALOGS =================
   Native alert boxes ko center modal se replace karta hai. Confirm update-check
   jaise important flows ke liye Promise-based hai. */
var _appModalQueue = [], _appModalOpen = false;
function _appDialogColors(type){
  if(type === "success") return { bg:"var(--green-bg)", fg:"var(--green)", icon:"✓" };
  if(type === "error")   return { bg:"var(--red-bg)",   fg:"var(--red)",   icon:"!" };
  if(type === "warning") return { bg:"var(--gold-bg)",  fg:"var(--gold)",  icon:"!" };
  return { bg:"var(--blue-bg)", fg:"var(--blue)", icon:"i" };
}
function _appDialogNext(){
  if(_appModalOpen || !_appModalQueue.length) return;
  var job = _appModalQueue.shift();
  _appModalOpen = true;
  _appDialogRender(job.opts, function(value){
    _appModalOpen = false;
    job.resolve(value);
    setTimeout(_appDialogNext, 30);
  });
}
function _appDialogPush(opts){
  return new Promise(function(resolve){
    _appModalQueue.push({ opts:opts, resolve:resolve });
    _appDialogNext();
  });
}
function _appDialogRender(o, done){
  var kind = o.kind || "alert";
  var type = o.type || "info";
  var colors = _appDialogColors(type);
  var previous = document.activeElement;
  var ov = document.createElement("div");
  ov.style.cssText = "position:fixed; inset:0; z-index:2147483000; background:var(--scrim); display:flex; align-items:center; justify-content:center; padding:18px; box-sizing:border-box; opacity:0; transition:opacity .16s ease; font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
  var card = document.createElement("div");
  card.setAttribute("role", "dialog");
  card.setAttribute("aria-modal", "true");
  card.setAttribute("aria-labelledby", "appDialogTitle");
  card.style.cssText = "width:100%; max-width:490px; background:var(--card); color:var(--ink); border:1px solid var(--line); border-radius:18px; padding:20px 20px 16px; box-shadow:var(--modal-shadow); transform:translateY(10px) scale(.985); transition:transform .18s ease, opacity .18s ease; max-height:calc(100vh - 40px); overflow:auto;";
  var head = document.createElement("div");
  head.style.cssText = "display:flex; align-items:flex-start; gap:12px;";
  var icon = document.createElement("div");
  icon.style.cssText = "flex:0 0 auto; width:38px; height:38px; border-radius:50%; display:flex; align-items:center; justify-content:center; background:" + colors.bg + "; color:" + colors.fg + "; font-size:20px; font-weight:700; line-height:1;";
  icon.textContent = colors.icon;
  var title = document.createElement("div");
  title.id = "appDialogTitle";
  title.style.cssText = "flex:1; min-width:0; font-size:17px; font-weight:700; line-height:1.35; padding-top:6px;";
  title.textContent = o.title || (kind === "confirm" ? "Please confirm" : "Notice");
  head.appendChild(icon); head.appendChild(title);
  var msg = document.createElement("div");
  msg.style.cssText = "font-size:14px; line-height:1.58; color:var(--muted); white-space:pre-wrap; overflow-wrap:anywhere; margin:13px 0 0;";
  msg.textContent = String(o.message == null ? "" : o.message);
  var inputEl = null;
  if(o.input){
    var lab = document.createElement("label");
    lab.setAttribute("for", "appDialogInput");
    lab.textContent = o.input.label || o.title || "";
    lab.style.cssText = "display:block; margin-top:14px; font-size:13px; font-weight:600; color:var(--muted);";
    inputEl = document.createElement("input");
    inputEl.id = "appDialogInput";
    inputEl.type = o.input.type || "text";
    if(o.input.inputmode) inputEl.setAttribute("inputmode", o.input.inputmode);
    inputEl.value = o.input.value == null ? "" : String(o.input.value);
    inputEl.placeholder = o.input.placeholder || "";
    inputEl.autocomplete = "off";
    inputEl.style.cssText = "width:100%; box-sizing:border-box; margin-top:6px; min-height:46px; font-size:16px; padding:10px 12px; border-radius:10px; border:1px solid var(--line); background:var(--card); color:var(--ink);";
  }
  var actions = document.createElement("div");
  actions.style.cssText = "display:flex; justify-content:flex-end; gap:9px; flex-wrap:wrap; margin-top:18px;";
  var cancelBtn = null, okBtn = document.createElement("button");
  var closed = false;
  function close(value){
    if(closed) return;
    closed = true;
    ov.style.opacity = "0";
    card.style.transform = "translateY(6px) scale(.985)";
    card.style.opacity = "0";
    document.removeEventListener("keydown", onKey, true);
    setTimeout(function(){
      if(ov.parentNode) ov.parentNode.removeChild(ov);
      try{ if(previous && previous.focus) previous.focus(); }catch(e){}
      done(value);
    }, 150);
  }
  if(kind === "confirm" || kind === "prompt"){
    cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn small";
    cancelBtn.textContent = o.cancelText || "Cancel";
    cancelBtn.style.marginTop = "0";
    cancelBtn.onclick = function(){ close(kind === "prompt" ? null : false); };
    actions.appendChild(cancelBtn);
  }
  okBtn.type = "button";
  okBtn.className = "btn small " + (type === "error" ? "" : "primary");
  okBtn.textContent = o.okText || (kind === "confirm" ? "Confirm" : "OK");
  okBtn.style.marginTop = "0";
  if(type === "error") okBtn.style.background = "var(--red)";
  okBtn.onclick = function(){ close(kind === "prompt" ? (inputEl ? inputEl.value : "") : (kind === "confirm" ? true : undefined)); };
  actions.appendChild(okBtn);
  card.appendChild(head); card.appendChild(msg);
  if(inputEl){ card.appendChild(lab); card.appendChild(inputEl); }
  card.appendChild(actions);
  ov.appendChild(card);
  ov.onclick = function(e){ if(e.target === ov) close(kind === "prompt" ? null : false); };
  function onKey(e){
    if(e.key === "Escape"){ e.preventDefault(); close(kind === "prompt" ? null : false); }
    else if(e.key === "Enter" && !e.shiftKey){ e.preventDefault(); close(kind === "prompt" ? (inputEl ? inputEl.value : "") : (kind === "confirm" ? true : undefined)); }
  }
  document.addEventListener("keydown", onKey, true);
  document.body.appendChild(ov);
  requestAnimationFrame(function(){ ov.style.opacity = "1"; card.style.transform = "translateY(0) scale(1)"; });
  setTimeout(function(){ try{ if(inputEl){ inputEl.focus(); if(inputEl.value) inputEl.select(); } else okBtn.focus(); }catch(e){} }, 50);
}
function appAlert(message, title, type){
  var s = String(message == null ? "" : message);
  var t = type || (/^✓/.test(s.trim()) ? "success" : (/^[⚠✗]/.test(s.trim()) ? "warning" : "info"));
  var tt = title || (t === "success" ? "Done" : t === "warning" ? "Please check" : "Notice");
  return _appDialogPush({ kind:"alert", type:t, title:tt, message:s });
}
function appConfirm(message, title, opts){
  opts = opts || {};
  return _appDialogPush({
    kind:"confirm", type:opts.type || "info", title:title || "Please confirm",
    message:String(message == null ? "" : message),
    okText:opts.okText || "Confirm", cancelText:opts.cancelText || "Cancel"
  }).then(function(v){ return !!v; });
}
/* Native prompt() ki jagah wahi dialog — ek input ke sath. Resolve: string ya null (cancel). */
function appPrompt(message, opts){
  opts = opts || {};
  return _appDialogPush({
    kind:"prompt", type:opts.type || "info", title:opts.title || "Please enter",
    message:String(message == null ? "" : message),
    okText:opts.okText || "Save", cancelText:opts.cancelText || "Cancel",
    input:{ label:opts.label || "", value:opts.value == null ? "" : String(opts.value),
      placeholder:opts.placeholder || "", inputmode:opts.inputmode || "", type:opts.inputType || "text" }
  }).then(function(v){ return v == null ? null : String(v); });
}
/* All existing alert() calls become centered professional dialogs. */
window.alert = function(message){ appAlert(message); };
window.showAppAlert = appAlert;
window.showAppConfirm = appConfirm;
window.showAppPrompt = appPrompt;
function up(t){ return esc(String(t==null?"":t).toUpperCase()); }
