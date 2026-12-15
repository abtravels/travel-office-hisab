/* ================= PRICE LOOKUP (Ignav flight prices API) ================= */
var faBusy = false;
var IGN_LAST = null;
/* Price Lookup results tab switch par bhi bache rahein — sirf X se clear hon */
var IGN_STATE = { last:null, req:null, status:"", bad:false, form:null, sasta:null, seq:0 };
var FA_MARKETS = [
  { c:"PK", n:"Pakistan (PKR)" }, { c:"AE", n:"UAE (AED)" }, { c:"SA", n:"Saudi (SAR)" },
  { c:"GB", n:"UK (GBP)" }, { c:"US", n:"USA (USD)" }, { c:"IN", n:"India (INR)" }, { c:"QA", n:"Qatar (QAR)" }
];
function ignavKey(){
  return String(S.settings.ignavKey||"").trim();
}
function ignavProxy(){
  var p = String(S.settings.ignavProxy||"").trim().replace(/\/+$/, "");
  if(!p) return "";
  if(!/^https:\/\//i.test(p)) p = "https://" + p;
  return p;
}
function ignavRequest(url, init, attempt){
  return fetch(url, init).then(ignavRead).catch(function(e){
    var retryable = e && (e.status === 424 || e.status === 503 || e.code === "unable_to_complete_request");
    if(retryable && attempt < 2){
      return new Promise(function(resolve){ setTimeout(resolve, attempt === 0 ? 1200 : 2400); })
        .then(function(){ return ignavRequest(url, init, attempt + 1); });
    }
    throw e;
  });
}
/* Request bhejne ke 2 tareeke: proxy (recommended) ya direct key (browser se reject ho sakta hai) */
function ignavApi(path, payload){
  var px = ignavProxy();
  var sendPayload = payload;
  if(payload){
    // __max sirf UI limit hai — Ignav API is extra field ko reject karta hai
    sendPayload = {};
    // "__" se shuru hone wale fields sirf UI ke liye hain — Ignav API inhein reject karta hai
    Object.keys(payload).forEach(function(k){ if(k.indexOf("__") !== 0) sendPayload[k] = payload[k]; });
  }
  if(px){
    var init = { headers: { "Content-Type": "application/json" } };
    if(sendPayload){ init.method = "POST"; init.body = JSON.stringify(sendPayload); }
    return ignavRequest(px + path, init, 0);
  }
  var key = ignavKey();
  if(!key) return Promise.reject(new Error("NO_KEY"));
  var url = "https://ignav.com/api" + path;
  if(path === "/fares") url = "https://ignav.com/api/fares/one-way";
  if(path === "/search") url = "https://ignav.com/api/fares/search";
  if(sendPayload){
    return ignavRequest(url, { method: "POST", headers: { "X-Api-Key": key, "Content-Type": "application/json" }, body: JSON.stringify(sendPayload) }, 0);
  }
  return ignavRequest(url, { headers: { "X-Api-Key": key } }, 0);
}
function ignavRead(r){
  return r.text().then(function(txt){
    var j = null; try { j = JSON.parse(txt); } catch(e){ j = null; }
    if(!r.ok){
      var code = j && j.error && j.error.code;
      var e = new Error((j && j.error && (j.error.message || j.error.code)) || ("Ignav error " + r.status));
      e.status = r.status;
      e.code = code;
      if(r.status === 401 && !ignavProxy()) e.message += " — browser se direct call block hai; Cloudflare proxy URL set karein (Settings → Flight prices).";
      throw e;
    }
    return j || {};
  });
}
function ignavMarket(){
  return String(S.settings.ignavMarket||"PK").trim().toUpperCase() || "PK";
}
function ignMaskKey(k){
  var s = String(k||"").trim();
  if(!s) return "";
  if(s.length <= 10) return s.slice(0,2) + "…" + s.slice(-2);
  return s.slice(0, 4) + "…" + s.slice(-4);
}
function ignavBadgeHTML(st){
  var key = String((st && st.ignavKey) || "").trim();
  var px = String((st && st.ignavProxy) || "").trim();
  var mkt = String((st && st.ignavMarket) || "PK").trim() || "PK";
  if(px){
    return '<div class="hint" id="ignavConnInfo" style="margin:6px 0 0; font-weight:600; color:var(--green);">'
         + '✓ Proxy connected: <code>'+esc(px)+'</code> &nbsp;•&nbsp; Market: <code>'+esc(mkt)+'</code>'
         + '<br><span style="color:var(--muted); font-weight:400;">Key Worker (server) par hai — app/backup mein nahi. Badge har reload ke baad dikhega.</span>'
         + '</div>';
  }
  if(key){
    return '<div class="hint" id="ignavConnInfo" style="margin:6px 0 0; font-weight:600; color:var(--gold);">'
         + '⚠ Key saved on this device (<code>'+esc(ignMaskKey(key))+'</code>) but <b>no proxy</b> — Ignav browser se direct calls block karta hai, search fail hoga. Worker URL set karein.'
         + '</div>';
  }
  return '<div class="hint" id="ignavConnInfo" style="margin:6px 0 0; font-weight:600; color:var(--red);">✗ Not connected — Worker URL (ya key) save karein, phir “Save &amp; test connection”.</div>';
}
function faSetStatus(msg, bad){
  var el = document.getElementById("faStatus"); if(!el) return;
  el.textContent = msg; el.style.color = bad ? "var(--red)" : "var(--green)";
}
function faSetIgnavStatus(msg, bad){
  var el = document.getElementById("ignavStatus"); if(!el) return;
  el.textContent = msg; el.style.color = bad ? "var(--red)" : "var(--green)";
  if(!bad && /…$/.test(msg)) el.insertAdjacentHTML('beforeend',abSkeleton(1));
}
function faCopy(text){
  function fallback(){
    var ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch(e){}
    document.body.removeChild(ta);
  }
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).catch(fallback);
  } else fallback();
}
function faSafeUrl(u){
  var s = String(u||"").trim();
  if(!s) return "";
  if(!/^https?:\/\//i.test(s)) s = "https://" + s;
  return s;
}
function faMoney(amount, curr){
  var n = Number(amount) || 0;
  var txt;
  try { txt = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 }).format(n); }
  catch(e){ txt = String(Math.round(n)); }
  return String(curr||"") + " " + txt;
}
function faDurMins(mins){
  var m = Number(mins);
  if(!isFinite(m) || m <= 0) return "";
  var h = Math.floor(m / 60), mi = m % 60;
  return (h ? h + "h " : "") + (mi ? mi + "m" : (h ? "" : "0m"));
}
function faDateTime(s){
  var m = String(s||"").match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if(!m) return String(s||"");
  var months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  var hh = Number(m[4]), mm = m[5];
  var ampm = hh >= 12 ? "pm" : "am";
  var h12 = hh % 12; if(h12 === 0) h12 = 12;
  return m[3] + " " + months[Number(m[2]) - 1] + " · " + h12 + ":" + String(mm).padStart(2,"0") + " " + ampm;
}
function faTimeOnly(s){
  var m = String(s||"").match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if(!m) return String(s||"");
  var hh = Number(m[4]), mm = m[5];
  var ampm = hh >= 12 ? "pm" : "am";
  var h12 = hh % 12; if(h12 === 0) h12 = 12;
  return h12 + ":" + String(mm).padStart(2,"0") + " " + ampm;
}
function faAirlineName(code, fallback){
  if(fallback) return fallback;
  var hit = null;
  try { (INV_AIRLINES||[]).forEach(function(a){ if(a.c === code) hit = a.n; }); } catch(e){}
  return hit || String(code||"").toUpperCase();
}
/* ---- API calls ---- */
function ignavFares(payload){
  return ignavApi("/fares", payload);
}
function ignavBookingLinks(ignavId){
  return ignavApi("/booking-links", { ignav_id: ignavId });
}
