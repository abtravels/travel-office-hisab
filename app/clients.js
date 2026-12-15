/* ================= CLIENTS (CUSTOMERS) ================= */
var clEditId = null;
var CL_IDLE_DAYS = 60;
/* Purane client ko wapas bulane ka message — naam ke sath, bina kisi raqam ke. */
function clFollowUpText(name){
  var first = String(name || "").trim().split(/\s+/)[0] || "";
  return "Assalam o Alaikum" + (first ? " " + first : "") + ",\n"
    + "AB Travels (Ahmed Brothers Hajj & Umra Services) ki taraf se.\n"
    + "Umrah, ticket, visa ya hotel ki koi bhi zaroorat ho to bata dein — behtareen rate ki koshish hogi.\n"
    + "0314-3176560";
}
function clDaysLeft(dstr){
  var m = String(dstr||"").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(!m) return null;
  var d0 = new Date(m[1]+"-"+m[2]+"-"+m[3]+"T00:00:00");
  return Math.round((d0 - new Date()) / 86400000);
}
function clPassBadge(c){
  var dl = clDaysLeft(c.passExp);
  if(dl === null) return "";
  if(dl < 0) return '<span class="pill" style="background:var(--red-bg); color:var(--red);">PASSPORT EXPIRED</span>';
  if(dl <= 180){ var mo = Math.max(1, Math.round(dl/30)); return '<span class="pill pending">Passport: '+mo+' mahine baqi</span>'; }
  return "";
}
function clientStats(name){
  var key = String(name||"").trim().toLowerCase();
  var tk = (S.tickets||[]).filter(function(t){ return String(t.client||"").trim().toLowerCase() === key; });
  var sale = 0, unpaid = 0;
  tk.forEach(function(t){ sale += ticketNet(t); if(t.paid === false) unpaid++; });
  var bak = 0;
  (S.receivables||[]).forEach(function(r){
    if(String(r.client||"").trim().toLowerCase() === key){
      var paid = (r.payments||[]).reduce(function(s,p){ return s + (Number(p.amount)||0); }, 0);
      bak += Math.max(0, (Number(r.total)||0) - paid);
    }
  });
  return { count:tk.length, sale:sale, unpaid:unpaid, bak:bak };
}
/* Sales/Invoice mein naam likhte hi client khud-ba-khud yahan save ho jaye */
function ensureClientRecord(name, nic, phone){
  var nm = String(name||"").trim();
  if(!nm) return;
  var key = nm.toLowerCase();
  var list = S.clients || (S.clients = []);
  for(var i = 0; i < list.length; i++){
    if(String(list[i].name||"").trim().toLowerCase() === key){
      if(nic && !String(list[i].nic||"").trim()) list[i].nic = nic;
      if(phone && !String(list[i].phone||"").trim()) list[i].phone = String(phone).trim();
      return;
    }
  }
  list.push({ id:uid(), name:nm, phone:String(phone||"").trim(), nic:String(nic||"").trim(), passExp:"", note:"" });
}
/* Sale / receivable ka contact number - pehle uska, warna client record se */
function clientPhoneFor(name, fallback){
  var p = String(fallback || "").trim();
  if(p) return p;
  return fileClientPhone(name);
}
/* WhatsApp pe payment reminder ka message */
function pendingReminderText(client, amount, dateStr){
  var co = String((S.settings && S.settings.invCompany) || "AB Travels").trim();
  return "Assalam-o-Alaikum " + (client || "") + ",\n\n" + co + " par aap ka payment pending hai: " + money(amount) +
    (dateStr ? " (" + dateStr + ")" : "") + ".\n\nJab mumkin ho please pay kar dein. Shukriya.";
}
/* Client name likhte hi purane clients ki suggestions (Sales + Invoice) */
function bindClientSuggest(inputId, fillNicId, fillPhoneId){
  var inp = document.getElementById(inputId);
  if(!inp) return;
  var drop = null;
  function closeDrop(){
    if(AB_DROP && AB_DROP.input === inp) AB_DROP = null;
    if(drop && drop.parentNode) drop.parentNode.removeChild(drop);
    drop = null;
  }
  function openDrop(){
    var q = String(inp.value||"").trim().toLowerCase();
    if(q.length < 2){ closeDrop(); return; }
    var matches = (S.clients||[]).filter(function(c){ return String(c.name||"").trim().toLowerCase().indexOf(q) >= 0; }).slice(0, 6);
    if(!matches.length){ closeDrop(); return; }
    closeDrop();
    drop = document.createElement("div");
    drop.style.cssText = "position:absolute; border:1px solid var(--line); border-radius:10px; max-height:190px; overflow-y:auto; background:var(--card); color:var(--ink); box-shadow:0 8px 24px rgba(0,0,0,.28); z-index:45;";
    matches.forEach(function(c){
      var row = document.createElement("div");
      row.style.cssText = "padding:8px 10px; cursor:pointer; border-bottom:1px solid var(--line-soft); font-size:13px;";
      row.innerHTML = "<b>"+esc(c.name||"")+"</b>" + (c.phone ? " <span style='color:var(--muted); font-size:11px;'>"+esc(c.phone)+"</span>" : "");
      row.onmousedown = function(ev){
        ev.preventDefault();
        inp.value = c.name || "";
        if(fillPhoneId && c.phone){
          var ph = document.getElementById(fillPhoneId);
          if(ph && !ph.value) ph.value = c.phone;
        }
        if(fillNicId && c.nic){
          var n = document.getElementById(fillNicId);
          if(n && !n.value) n.value = c.nic;
        }
        closeDrop();
      };
      drop.appendChild(row);
    });
    var host = inp.parentNode;
    if(getComputedStyle(host).position === "static") host.style.position = "relative";
    abDropMount(drop, inp, closeDrop);
  }
  inp.addEventListener("input", openDrop);
  inp.addEventListener("blur", function(){ setTimeout(closeDrop, 150); });
}
/* NIC / Passport scan — OCR sirf browser mein chalta he, tasveer save nahi hoti */
function loadTesseract(){
  if(!clOcrLib) clOcrLib = new Promise(function(resolve, reject){
    if(window.Tesseract) return resolve(window.Tesseract);
    var s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
    s.onload = function(){ resolve(window.Tesseract); };
    s.onerror = function(){ reject(new Error("tesseract load failed")); };
    document.head.appendChild(s);
  });
  return clOcrLib;
}
var clOcrLib = null;
function clDownscale(img, maxW){
  var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  var k = Math.min(1, maxW / w);
  var cv = document.createElement("canvas");
  cv.width = Math.round(w * k);
  cv.height = Math.round(h * k);
  cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
  return cv;
}
function clCropBottom(canvas){
  var h = Math.max(40, Math.floor(canvas.height * 0.3));
  var cv = document.createElement("canvas");
  cv.width = canvas.width * 2;
  cv.height = h * 2;
  var ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(canvas, 0, canvas.height - h, canvas.width, h, 0, 0, cv.width, cv.height);
  return cv;
}
/* Photo ko saaf black & white banati he (adaptive threshold) — mobile ki tilted/shadow wali NIC
   photo par OCR ka natija kaafi behtar ho jata he. Sirf memory mein, kahin save nahi hoti. */
function clBinarize(cv){
  try{
    var ctx = cv.getContext("2d");
    var w = cv.width, h = cv.height;
    var d = ctx.getImageData(0, 0, w, h), px = d.data;
    var gray = new Float64Array(w * h);
    var i, x, y;
    for(i = 0; i < w * h; i++){
      gray[i] = px[i*4] * 0.299 + px[i*4+1] * 0.587 + px[i*4+2] * 0.114;
    }
    // Integral image — har pixel ke gird ka local mean nikaalna
    var sat = new Float64Array((w + 1) * (h + 1));
    for(y = 0; y < h; y++){
      var rowSum = 0;
      for(x = 0; x < w; x++){
        rowSum += gray[y * w + x];
        sat[(y + 1) * (w + 1) + (x + 1)] = sat[y * (w + 1) + (x + 1)] + rowSum;
      }
    }
    var win = Math.max(15, Math.floor(Math.min(w, h) / 10)) | 1;
    var half = win >> 1;
    for(y = 0; y < h; y++){
      for(x = 0; x < w; x++){
        var x0 = Math.max(0, x - half), y0 = Math.max(0, y - half);
        var x1 = Math.min(w - 1, x + half), y1 = Math.min(h - 1, y + half);
        var area = (x1 - x0 + 1) * (y1 - y0 + 1);
        var s = sat[(y1 + 1) * (w + 1) + (x1 + 1)] - sat[y0 * (w + 1) + (x1 + 1)]
              - sat[(y1 + 1) * (w + 1) + x0] + sat[y0 * (w + 1) + x0];
        var v = gray[y * w + x] < (s / area) * 0.82 ? 0 : 255;
        var o = (y * w + x) * 4;
        px[o] = px[o + 1] = px[o + 2] = v;
        px[o + 3] = 255;
      }
    }
    ctx.putImageData(d, 0, 0);
  }catch(e){ /* binarize fail ho to waisi hi tasveer chalegi */ }
  return cv;
}
/* Passport ki MRZ lines (P<PKSURNAME<<GIVEN... / PKNUM...<) se details.
   Note: pehli line mein << hota he, doosri line (info line) mein sirf akela < — dono alag filter se guzarti hein */
function clParseMrzText(raw){
  var lines = String(raw||"").toUpperCase().split(/\n+/).map(function(s){ return s.replace(/[^A-Z0-9<]/g,""); })
    .filter(function(s){ return s.length >= 20; });
  var nameLine = null, infoLine = null;
  for(var i = 0; i < lines.length; i++){
    if(lines[i].charAt(0) === "P" && lines[i].charAt(1) === "<"){
      nameLine = lines[i];
      for(var j = i+1; j < Math.min(i+3, lines.length); j++){
        var digits = (lines[j].match(/[0-9]/g) || []).length;
        if(lines[j].length >= 30 && digits >= 12){ infoLine = lines[j]; break; }
      }
      break;
    }
  }
  if(!nameLine || !infoLine) return null;
  var p1 = nameLine.slice(2).split("<<");
  var surname = (p1[0]||"").replace(/</g," ").trim();
  var given = (p1[1]||"").replace(/</g," ").trim();
  function ymd(s, always20){
    if(!/^\d{6}$/.test(s)) return "";
    var yy = Number(s.slice(0,2)), mm = Number(s.slice(2,4)), dd = Number(s.slice(4,6));
    if(mm < 1 || mm > 12 || dd < 1 || dd > 31) return "";
    var y = always20 ? (yy + 2000) : (yy >= 30 ? yy + 1900 : yy + 2000);
    return y + "-" + String(mm).padStart(2,"0") + "-" + String(dd).padStart(2,"0");
  }
  /* Positions OCR ke "<" fillers gir jane se khisakti hein — is liye nationality code
     (3 letters jin ke aage 6 digits = date of birth) se anchor karte hein */
  var passportNo = "", passExp = "";
  var reNat = /[A-Z]{3}(?=\d{6})/g, nat;
  while((nat = reNat.exec(infoLine)) !== null){
    if(nat.index >= 8){
      passportNo = infoLine.slice(0, nat.index - 1).replace(/</g,"");
      passExp = ymd(infoLine.substr(nat.index + 11, 6), true);
      break;
    }
  }
  if(!passportNo){
    passportNo = infoLine.slice(0,9).replace(/</g,"");
    passExp = ymd(infoLine.slice(21,27), true);
  }
  if(!/^[A-Z0-9]{6,9}$/.test(passportNo)) return null;
  return { name:(given + " " + surname).trim(), passportNo:passportNo, passExp:passExp };
}
/* CNIC se number + naam + expiry (aapke sample cards ke hisab se) — OCR ke messy output ke liye relaxed matching */
function clCnicDetails(text){
  var t = String(text||"").replace(/[–—]/g,"-");
  var res = { nic:"", name:"", passExp:"" };
  // Number: dashes ke sath ya bilkul sath-sath 13 digits (OCR aksar dashes gira deta he)
  var m = t.match(/(\d{5})\s*[-\s]?\s*(\d{7})\s*[-\s]?\s*(\d)(?!\d)/);
  if(m){ res.nic = m[1]+"-"+m[2]+"-"+m[3]; }
  else {
    var m13 = t.match(/(^|\D)(\d{13})(\D|$)/);
    if(m13) res.nic = m13[2].slice(0,5)+"-"+m13[2].slice(5,12)+"-"+m13[2].slice(12);
  }
  // Expiry: card par teen tareekhein hoti hain (birth < issue < expiry) — sab se bari wali expiry hoti he
  var all = t.match(/\d{1,2}[.\/\-]\d{1,2}[.\/\-]\d{4}/g) || [];
  var best = null;
  for(var i = 0; i < all.length; i++){
    var dm = all[i].match(/(\d{1,2})[.\/\-](\d{1,2})[.\/\-](\d{4})/);
    if(!dm) continue;
    var mm2 = Number(dm[2]), dd2 = Number(dm[1]);
    if(mm2 < 1 || mm2 > 12 || dd2 < 1 || dd2 > 31) continue;
    var key = Number(dm[3]) * 10000 + mm2 * 100 + dd2;
    if(!best || key > best.key) best = { key:key, iso:dm[3]+"-"+String(mm2).padStart(2,"0")+"-"+String(dd2).padStart(2,"0") };
  }
  if(best) res.passExp = best.iso;
  // Naam — 3 tareeqe: (a) har "Name" label (binarized + rangi dono readings mein ho sakte hein), (b) pehli 2+ lafz ki pure-letter line
  var lines = t.split(/\n+/).map(function(s){ return s.trim(); }).filter(Boolean);
  var okName = function(s){ return /^[A-Za-z][A-Za-z .'-]{2,59}$/.test(s) && s.split(/\s+/).length >= 2 && !/^(name|father|gender|country|identity|date|pakistan|national|islamic|republic|government|interior|ministry|stay|birth|issue|expiry)/i.test(s); };
  var lnNoise = function(s){ return s.replace(/[^A-Za-z .'-]/g," ").replace(/\s+/g," ").trim(); };
  for(var k = 0; k < lines.length; k++){
    if(/^name\b/i.test(lines[k]) && !/father/i.test(lines[k])){
      var inline = lnNoise(lines[k].replace(/^name\b[\s,._\-:]*/i,""));
      if(okName(inline)){ res.name = inline; break; }
      for(var j = k+1; j < Math.min(k+4, lines.length); j++){
        if(/father/i.test(lines[j])) break;
        var cand = lnNoise(lines[j]);
        if(okName(cand)){ res.name = cand; break; }
      }
      if(res.name) break;
    }
  }
  if(!res.name){
    // "Name" label OCR me gir gaya ho to: pehli 2+ lafz wali pure-letter line (headers/labels nikaal kar)
    for(var m2 = 0; m2 < lines.length; m2++){
      var cand2 = lnNoise(lines[m2]);
      if(okName(cand2)){ res.name = cand2; break; }
    }
  }
  return res;
}
/* AI OCR — OCR.space free API (key Settings me). Key na ho ya fail ho to null — offline Tesseract fallback */
async function ocrSpaceRecognize(canvas, lang){
  var key = String((S.settings && S.settings.ocrApiKey) || "").trim();
  if(!key) return null;
  try{
    var fd = new FormData();
    fd.append("base64Image", canvas.toDataURL("image/jpeg", 0.85));
    fd.append("apikey", key);
    fd.append("OCREngine", "2");
    fd.append("scale", "true");
    fd.append("detectScale", "true");
    fd.append("isTable", "false");
    fd.append("language", (lang === "eng+urd" || lang === "urdu") ? "urdu" : "eng");
    var r = await fetch("https://api.ocr.space/parse/image", { method: "POST", body: fd });
    var j = await r.json();
    if(j && !j.IsErroredOnProcessing && j.ParsedResults && j.ParsedResults.length){
      var out = j.ParsedResults.map(function(x){ return x.ParsedText || ""; }).join("\n");
      return out.trim() ? out : null;
    }
    return null;
  }catch(e){ return null; }
}
function clScanFile(file){
  var stEl = document.getElementById("clScanStatus");
  if(!file) return;
  function msg(t){
    if(!stEl) return;
    stEl.textContent = t;
    if(!/^[✓⚠]/.test(t)) stEl.insertAdjacentHTML('beforeend',abSkeleton(2));
  }
  msg("Tasveer load ho rahi he…");
  var url = URL.createObjectURL(file);
  var img = new Image();
  img.onload = function(){
    var base = clDownscale(img, 1400);
    URL.revokeObjectURL(url); // tasveer memory se bhi nikaal di — kahin save nahi hoti
    msg("OCR engine load ho raha he… (pehli dafa thora waqt lagta he)");
    loadTesseract()
      .then(function(T){ return T.createWorker("eng"); })
      .then(async function(w){
        msg("Parha ja raha he… (10-40 second)");
        // 1) Poori tasveer parhein
        return w.recognize(base).then(async function(res){
          var fullText = (res && res.data && res.data.text) || "";
          var mrz = clParseMrzText(fullText);
          if(mrz && mrz.passportNo){ w.terminate(); return { mrz:mrz, cnic:null }; }
          // Passport ki pehchaan: "passport" lafz ya P< (MRZ) — Pakistani passport par CNIC number bhi likha hota he,
          // is liye passport kabhi CNIC fallback nahi karega
          var looksPassport = /passport/i.test(fullText) || fullText.indexOf("P<") >= 0;
          if(!looksPassport){
            // NIC — MRZ nahi hoti. Pehle AI OCR (OCR.space, agar key Settings me he) — Tesseract se behtar.
            // Warna photo saaf black & white bana kar offline Tesseract.
            var bw = clBinarize(base);
            if(String(S.settings.ocrApiKey||"").trim()){
              msg("AI OCR (OCR.space) se parha ja raha he…");
              var aiText = await ocrSpaceRecognize(bw, "urdu");
              if(aiText){
                w.terminate();
                return { mrz:null, cnic:clCnicDetails(aiText + "\n" + fullText), rawText:(aiText + " " + fullText), looksPassport:false };
              }
              msg("AI OCR se nahi hua — offline Tesseract se parha ja raha he…");
            }
            return w.recognize(bw).then(function(resB){
              w.terminate();
              var t2 = (resB && resB.data && resB.data.text) || "";
              var det = clCnicDetails(t2 + "\n" + fullText);
              return { mrz:null, cnic:det, rawText:(t2 + " " + fullText), looksPassport:false };
            });
          }
          // 2) Passport — MRZ neeche wali 2 chhoti lines hoti hain, unhe bara kar ke dobara parhein
          var crop = clCropBottom(base);
          return w.recognize(crop).then(function(res2){
            w.terminate();
            var mrz2 = clParseMrzText((res2 && res2.data && res2.data.text) || "");
            return { mrz:(mrz2 && mrz2.passportNo) ? mrz2 : null, cnic:null, looksPassport:true };
          });
        });
      })
      .then(function(r){
        if(r.mrz){
          if(r.mrz.name) document.getElementById("clName").value = r.mrz.name.toUpperCase();
          document.getElementById("clNic").value = r.mrz.passportNo;
          if(r.mrz.passExp){ document.getElementById("clPassExp").value = r.mrz.passExp; syncDateDisplay(document.getElementById("clPassExp")); }
          msg("✓ Passport se parha: " + r.mrz.name + " · " + r.mrz.passportNo + " · expiry " + dmy(r.mrz.passExp) + ". Ghalat ho to theek kar dein, phone khud likhein.");
        } else if(r.cnic && r.cnic.nic){
          if(r.cnic.name) document.getElementById("clName").value = r.cnic.name.toUpperCase();
          document.getElementById("clNic").value = r.cnic.nic;
          if(r.cnic.passExp){ document.getElementById("clPassExp").value = r.cnic.passExp; syncDateDisplay(document.getElementById("clPassExp")); }
          msg("✓ NIC se parha: " + (r.cnic.name || "naam nahi mila") + " · " + r.cnic.nic + (r.cnic.passExp ? " · expiry " + dmy(r.cnic.passExp) : "") + ". Ghalat ho to theek kar dein, phone khud likhein.");
        } else if(r.looksPassport){
          msg("⚠ Passport ki MRZ lines (neeche wali 2 lines) nahi parhi ja sakein. Aisi photo lein jin mein neeche wali 2 lines seedhi aur roshan hon. (Tasveer save nahi hui)");
        } else {
          var ex = String(r.rawText||"").replace(/\s+/g," ").trim();
          if(ex.length > 130) ex = ex.slice(0,130) + "…";
          msg("⚠ NIC se details nahi parh sake — manually likh dein." + (ex ? " OCR ne ye parha: \"" + ex + "\" — agar ye ghalat he to mujhe ye text bhej dein." : "") + " (Tasveer save nahi hui)");
        }
      })
      .catch(function(){
        msg("⚠ OCR load nahi ho saka (internet check karein). Tasveer save nahi hui — details khud likhein.");
      });
  };
  img.onerror = function(){ URL.revokeObjectURL(url); msg("⚠ Tasveer khuli nahi. Dobara koshish karein."); };
  img.src = url;
}
function viewClients(){
  var cs = (S.clients||[]).slice().sort(function(a,b){ return String(a.name||"").localeCompare(String(b.name||"")); });
  var html = "";
  // Add / Edit form
  html += '<div class="card"><h2>'+(clEditId ? "Edit client" : "＋ New client")+'</h2>'
        + '<div class="row"><div><label for="clName">Name *</label><input id="clName" placeholder="Client / passenger name" autocomplete="off"></div>'
        + '<div><label for="clPhone">Phone / WhatsApp</label><input id="clPhone" inputmode="tel" placeholder="0300-1234567"></div></div>';
  html += '<div class="row" style="margin-top:8px;"><div><label for="clNic">NIC / Passport no</label><input id="clNic" style="text-transform:uppercase;" placeholder="42101-1234567-1 / AB1234567"></div>'
        + '<div><label for="clPassExp">Passport / NIC expiry</label><input type="date" id="clPassExp"><div class="hint" style="margin-top:2px;">6 mahine se kam baqi ho to warning milegi.</div></div></div>';
  html += '<div class="row" style="margin-top:8px;"><div><label for="clNote">Note</label><input id="clNote" placeholder="e.g. office client, sirf Umrah"></div></div>';
  html += '<div style="margin-top:10px; padding:8px 10px; border:1px dashed var(--line); border-radius:10px;">'
        + '<div style="font-size:12.5px;"><b>NIC / Passport scan</b> — tasveer sirf parhne ke liye he, save nahi hoti. Passport ki MRZ lines (neeche wali 2 lines) se naam + passport number + expiry, aur NIC se naam + NIC number + expiry khud bhar jata he. Passport ke andar likha CNIC number use nahi hota — passport number hi aata he.</div>'
        + '<div style="display:flex; gap:8px; margin-top:6px; align-items:center;">'
        + '<button class="btn small" id="clScanBtn">Scan NIC / Passport</button>'
        + '<input type="file" id="clScan" accept="image/*" style="display:none;">'
        + '</div>'
        + '<div class="hint" id="clScanStatus" style="margin-top:6px; font-weight:600;"></div>'
        + '</div>';
  html += '<div style="display:flex; gap:8px; margin-top:6px;">'
        + '<button class="btn primary" id="clSave" style="flex:2;">'+(clEditId ? "Save changes" : "Add client")+'</button>'
        + (clEditId ? '<button class="btn" id="clCancel" style="flex:1;">Cancel</button>' : '');
  html += '</div></div>';
  // List
  var totalBiz = 0, totalBak = 0, idleCount = 0;
  var rowsHtml = "";
  cs.forEach(function(c){
    var st = clientStats(c.name);
    totalBiz += st.sale; totalBak += st.bak;
    var key = String(c.name||"").trim().toLowerCase();
    var hist = "";
    var tks = (S.tickets||[]).filter(function(t){ return String(t.client||"").trim().toLowerCase() === key; })
      .sort(function(a,b){ return String(b.date||"").localeCompare(String(a.date||"")); });
    if(tks.length){
      hist += '<div style="margin-top:6px;"><table><tr><th>Date</th><th>Type</th><th>Detail</th><th>Sale</th><th>Pay</th></tr>';
      tks.forEach(function(t){
        var tkPaid = 0; (t.payments||[]).forEach(function(x){ tkPaid += Number(x.amount)||0; });
        var tkRem = Math.max(0, ticketNet(t) - tkPaid);
        var adjN = ticketAdj(t);
        hist += '<tr><td>'+esc(dmy(t.date))+'</td><td>'+esc(t.kind||"Ticket")+'</td><td>'+esc(t.detail||"—")+(adjN?'<div class="hint" style="font-size:11px;">⇄ '+esc(t.prevRef||"previous ticket")+' · adj −'+money(adjN)+' · net '+money(ticketBilled(t))+'</div>':'')+(ticketRefund(t)?'<div class="hint" style="font-size:11px;">'+esc(refundStatusText(t))+'</div>':'')+'</td><td>'+money(ticketNet(t))+'</td><td>'+(t.paid === false ? '<span class="pill pending">Unpaid</span>'+(tkPaid?'<div class="hint" style="font-size:11px;">Remaining '+money(tkRem)+'</div>':'') : '<span class="pill done">Paid</span>')+'</td></tr>';
      });
      hist += '</table></div>';
    }
    var bakList = (S.receivables||[]).filter(function(r){ return String(r.client||"").trim().toLowerCase() === key && r.payments; });
    if(bakList.length){
      hist += '<div style="margin-top:6px;"><b style="font-size:12.5px;">Bakaya entries</b>';
      bakList.forEach(function(r){
        var paid = (r.payments||[]).reduce(function(s,p){ return s + (Number(p.amount)||0); }, 0);
        var rem = Math.max(0, (Number(r.total)||0) - paid);
        hist += '<div style="font-size:12.5px; color:var(--muted);">'+esc(dmy(r.date))+' — '+money(r.total)+' (baqi '+money(rem)+')</div>';
      });
      hist += '</div>';
    }
    if(!hist) hist = '<div class="empty" style="padding:8px;">Is client ki koi sale abhi nahi.</div>';
    /* Khata / statement (v3.45) */
    var lg = clientLedger(c.name);
    if(lg.rows.length){
      hist = '<div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center; margin-top:8px;">'
           + '<b style="flex:1 1 150px; font-size:13px;" class="'+(lg.balance > 0 ? "gld" : (lg.balance < 0 ? "neg" : "pos"))+'">'+esc(clientBalanceText(lg.balance))+'</b>'
           + '<button class="btn small cl-stmt" data-id="'+esc(c.id)+'" style="flex:0 0 auto; margin-top:0;">Statement</button>'
           + '<button class="btn small cl-stmt-wa" data-id="'+esc(c.id)+'" style="flex:0 0 auto; margin-top:0;">Statement</button>'
           + '</div>' + hist;
    }
    /* Dobara rabta (v3.35): aakhri sale ko kitne din hue — 60+ din = wapas bulane ka mauqa */
    var lastDate = tks.length ? String(tks[0].date || "") : "";
    var idleDays = lastDate ? Math.floor((Date.parse(today()) - Date.parse(lastDate)) / 86400000) : -1;
    var idle = idleDays >= CL_IDLE_DAYS;
    if(idle) idleCount++;
    rowsHtml += '<div data-search="'+esc(String(c.name||"").toLowerCase()+' '+(c.phone||"")+' '+(c.nic||""))+'" data-idle="'+(idle ? "1" : "0")+'" style="border:1px solid var(--line); border-radius:12px; padding:12px; margin-bottom:10px;">'
      + '<div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">'
      + '<div style="min-width:0;"><b>'+esc(c.name)+'</b> '+clPassBadge(c)
      + '<div style="font-size:12.5px; color:var(--muted);">'
      + (c.phone ? esc(c.phone)+' · ' : '')
      + (c.nic ? esc(c.nic)+' · ' : '')
      + st.count+' sale(s) · '+money(st.sale)
      + (st.unpaid ? ' · <b style="color:var(--gold);">'+st.unpaid+' unpaid</b>' : '')
      + '</div>'
      + (st.bak ? '<div style="font-size:12.5px; color:var(--red); font-weight:700;">Bakaya: '+money(st.bak)+'</div>' : '')
      + (lg.refundDue ? '<div style="font-size:12.5px; color:var(--red); font-weight:700;">↩ Refund dena he: '+money(lg.refundDue)+'</div>' : '')
      + (c.note ? '<div style="font-size:12px; color:var(--muted);">'+esc(c.note)+'</div>' : '')
      + (idle ? '<div style="font-size:12px; color:var(--gold); font-weight:700;">'+idleDays+' din se koi sale nahi (aakhri '+esc(dmy(lastDate))+')</div>' : '')
      + '</div>'
      + '<div style="display:flex; gap:6px; flex:0 0 auto; align-items:center; flex-wrap:wrap; justify-content:flex-end;">'
      + (c.phone ? '<button class="btn small cl-wa" data-id="'+esc(c.id)+'" title="WhatsApp par message" style="background:var(--green-bg); color:var(--green);"><svg class="ib" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5H7l-4 3v-6.5A8.5 8.5 0 1 1 21 11.5z"/></svg></button>' : '')
      + '<button class="btn small cl-open" data-id="'+esc(c.id)+'">History</button>'
      + '<button class="btn small cl-edit" data-id="'+esc(c.id)+'"><svg class="ib" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l10-10-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></button>'
      + '<button class="del cl-del" data-id="'+esc(c.id)+'">✕</button>'
      + '</div></div>'
      + '<div id="clHist-'+esc(c.id)+'" style="display:none;">'+hist+'</div>'
      + '</div>';
  });
  html += '<div class="card"><h2>All clients ('+cs.length+')</h2>';
  if(cs.length){
    html += '<input type="search" id="clSearch" aria-label="Client search" placeholder="Naam / phone / NIC se dhoondein…" style="margin-bottom:8px;">'
          + '<div id="clSearchCount" role="status" class="hint" style="display:none; margin:0 0 6px;"></div>';
    html += '<div style="display:flex; gap:8px; margin-bottom:10px; align-items:center;">'
          + '<div style="flex:1;"><b>'+money(totalBiz)+'</b><div style="font-size:11.5px; color:var(--muted);">total business (sales)</div></div>'
          + '<div style="flex:1;"><b>'+money(totalBak)+'</b><div style="font-size:11.5px; color:var(--muted);">bakaya (pending)</div></div>'
          + '<button class="btn small" id="clCsv">CSV</button></div>';
    if(idleCount){
      html += '<div class="sheet-note" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; border-radius:10px; margin-bottom:10px;">'
            + '<span><b>'+idleCount+'</b> client(s) ne '+CL_IDLE_DAYS+'+ din se kuch nahi liya — WhatsApp button se ek message bhej kar wapas bulayein.</span>'
            + '<button class="btn small" id="clIdleOnly" style="margin-top:0;">Sirf ye dikhayein</button></div>';
    }
    html += '<div id="clList">'+rowsHtml+'</div>';
  } else {
    html += abEmpty("users", 'Abhi koi client nahi. Sales ya Invoice mein naam likhte hi khud add ho jayega.');
  }
  html += '<div class="hint">Client khud-ba-khud judta he: Sales ya Invoice mein naam likho to yahan save ho jata he. Yahan phone, NIC/Passport aur passport ki expiry bhi save kar sakte hain — 6 mahine se kam baqi ho to client par warning nazar aayegi.</div>';
  html += '</div>';
  return html;
}
