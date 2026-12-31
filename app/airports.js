/* Airports — internet se fetch (country/city/code search), localStorage cache */
var AB_COUNTRY_NAMES = {AD:"Andorra", AE:"UAE", AF:"Afghanistan", AG:"Antigua and Barbuda", AI:"Anguilla", AL:"Albania", AM:"Armenia", AO:"Angola", AQ:"Antarctica", AR:"Argentina", AS:"American Samoa", AT:"Austria", AU:"Australia", AW:"Aruba", AX:"Aland Islands", AZ:"Azerbaijan", BA:"Bosnia and Herzegovina", BB:"Barbados", BD:"Bangladesh", BE:"Belgium", BF:"Burkina Faso", BG:"Bulgaria", BH:"Bahrain", BI:"Burundi", BJ:"Benin", BL:"Saint Barthelemy", BM:"Bermuda", BN:"Brunei", BO:"Bolivia", BQ:"Caribbean Netherlands", BR:"Brazil", BS:"Bahamas", BT:"Bhutan", BW:"Botswana", BY:"Belarus", BZ:"Belize", CA:"Canada", CC:"Cocos Islands", CD:"DR Congo", CF:"Central African Republic", CG:"Congo", CH:"Switzerland", CI:"Ivory Coast", CK:"Cook Islands", CL:"Chile", CM:"Cameroon", CN:"China", CO:"Colombia", CR:"Costa Rica", CU:"Cuba", CV:"Cape Verde", CW:"Curacao", CX:"Christmas Island", CY:"Cyprus", CZ:"Czechia", DE:"Germany", DJ:"Djibouti", DK:"Denmark", DM:"Dominica", DO:"Dominican Republic", DZ:"Algeria", EC:"Ecuador", EE:"Estonia", EG:"Egypt", EH:"Western Sahara", ER:"Eritrea", ES:"Spain", ET:"Ethiopia", FI:"Finland", FJ:"Fiji", FK:"Falkland Islands", FM:"Micronesia", FO:"Faroe Islands", FR:"France", GA:"Gabon", GB:"UK", GD:"Grenada", GE:"Georgia", GF:"French Guiana", GG:"Guernsey", GH:"Ghana", GI:"Gibraltar", GL:"Greenland", GM:"Gambia", GN:"Guinea", GP:"Guadeloupe", GQ:"Equatorial Guinea", GR:"Greece", GT:"Guatemala", GU:"Guam", GW:"Guinea-Bissau", GY:"Guyana", HK:"Hong Kong", HN:"Honduras", HR:"Croatia", HT:"Haiti", HU:"Hungary", ID:"Indonesia", IE:"Ireland", IL:"Israel", IM:"Isle of Man", IN:"India", IO:"British Indian Ocean Territory", IQ:"Iraq", IR:"Iran", IS:"Iceland", IT:"Italy", JE:"Jersey", JM:"Jamaica", JO:"Jordan", JP:"Japan", KE:"Kenya", KG:"Kyrgyzstan", KH:"Cambodia", KI:"Kiribati", KM:"Comoros", KN:"Saint Kitts and Nevis", KP:"North Korea", KR:"South Korea", KS:"Kosovo", KW:"Kuwait", KY:"Cayman Islands", KZ:"Kazakhstan", LA:"Laos", LB:"Lebanon", LC:"Saint Lucia", LK:"Sri Lanka", LR:"Liberia", LS:"Lesotho", LT:"Lithuania", LU:"Luxembourg", LV:"Latvia", LY:"Libya", MA:"Morocco", MD:"Moldova", ME:"Montenegro", MF:"Saint Martin", MG:"Madagascar", MH:"Marshall Islands", MK:"North Macedonia", ML:"Mali", MM:"Myanmar", MN:"Mongolia", MO:"Macau", MP:"Northern Mariana Islands", MQ:"Martinique", MR:"Mauritania", MS:"Montserrat", MT:"Malta", MU:"Mauritius", MV:"Maldives", MW:"Malawi", MX:"Mexico", MY:"Malaysia", MZ:"Mozambique", NA:"Namibia", NC:"New Caledonia", NE:"Niger", NF:"Norfolk Island", NG:"Nigeria", NI:"Nicaragua", NL:"Netherlands", NO:"Norway", NP:"Nepal", NR:"Nauru", NU:"Niue", NZ:"New Zealand", OM:"Oman", PA:"Panama", PE:"Peru", PF:"French Polynesia", PG:"Papua New Guinea", PH:"Philippines", PK:"Pakistan", PL:"Poland", PM:"Saint Pierre and Miquelon", PR:"Puerto Rico", PS:"Palestine", PT:"Portugal", PW:"Palau", PY:"Paraguay", QA:"Qatar", RE:"Reunion", RO:"Romania", RS:"Serbia", RU:"Russia", RW:"Rwanda", SA:"Saudi Arabia", SB:"Solomon Islands", SC:"Seychelles", SD:"Sudan", SE:"Sweden", SG:"Singapore", SH:"Saint Helena", SI:"Slovenia", SK:"Slovakia", SL:"Sierra Leone", SN:"Senegal", SO:"Somalia", SR:"Suriname", SS:"South Sudan", ST:"Sao Tome and Principe", SV:"El Salvador", SX:"Sint Maarten", SY:"Syria", SZ:"Eswatini", TC:"Turks and Caicos", TD:"Chad", TG:"Togo", TH:"Thailand", TJ:"Tajikistan", TL:"Timor-Leste", TM:"Turkmenistan", TN:"Tunisia", TO:"Tonga", TR:"Turkey", TT:"Trinidad and Tobago", TV:"Tuvalu", TW:"Taiwan", TZ:"Tanzania", UA:"Ukraine", UG:"Uganda", UM:"US Minor Outlying Islands", US:"USA", UY:"Uruguay", UZ:"Uzbekistan", VA:"Vatican", VC:"Saint Vincent and the Grenadines", VE:"Venezuela", VG:"British Virgin Islands", VI:"US Virgin Islands", VN:"Vietnam", VU:"Vanuatu", WF:"Wallis and Futuna", WS:"Samoa", YE:"Yemen", YT:"Mayotte", ZA:"South Africa", ZM:"Zambia", ZW:"Zimbabwe" };
var AB_AIRPORTS_MEM = null;
var AB_AIRPORTS_HAY = null;
function countryName(cc){
  return AB_COUNTRY_NAMES[cc] || cc;
}
/* "UAE", "USA", "KSA" jaisi likhawat ke liye chhote naam. */
var AB_COUNTRY_ALIAS = { "uae":"AE", "u.a.e":"AE", "u.a.e.":"AE", "emirates":"AE",
  "united arab emirates":"AE", "uk":"GB", "england":"GB", "britain":"GB", "united kingdom":"GB",
  "usa":"US", "us":"US", "america":"US", "united states":"US", "united states of america":"US",
  "turkiye":"TR", "türkiye":"TR", "saudi":"SA", "saudi arabia":"SA", "k.s.a":"SA", "ksa":"SA",
  "holland":"NL", "uae.":"AE", "korea":"KR" };
/* Typed text se country dhoondein — dropdown ki "<country>" row aur country search
   dono yahi list use karte hain. Pehle poora naam / chhota naam, phir shuru se match,
   phir andar kahin bhi match. */
function countryCandidates(q, limit){
  var qn = String(q||"").trim().toLowerCase();
  if(!qn) return [];
  var out = [], seen = {};
  function add(cc){
    if(!cc || seen[cc] || !AB_COUNTRY_NAMES[cc]) return;
    seen[cc] = 1;
    out.push({ code: cc, name: AB_COUNTRY_NAMES[cc] });
  }
  if(AB_COUNTRY_ALIAS[qn]) add(AB_COUNTRY_ALIAS[qn]);
  if(/^[a-z]{2}$/.test(qn)) add(qn.toUpperCase());
  var keys = Object.keys(AB_COUNTRY_NAMES), i;
  for(i = 0; i < keys.length; i++){
    if(String(AB_COUNTRY_NAMES[keys[i]]).toLowerCase().indexOf(qn) === 0) add(keys[i]);
  }
  for(i = 0; i < keys.length; i++){
    var n = String(AB_COUNTRY_NAMES[keys[i]]).toLowerCase();
    if(n.indexOf(qn) > 0) add(keys[i]);
  }
  return out.slice(0, limit || 3);
}
function airportCountInCountry(list, name){
  var n = 0;
  for(var i = 0; i < (list || []).length; i++) if(list[i].country === name) n++;
  return n;
}
/* Airport data mein kuch mulkon ka naam ISO2 code ("AL", "CO") ki shakl mein hota he.
   Purane cache (phone par) bhi wahi codes rakhte hain, is liye load par naam bana dete hain —
   warna "Albania" likhne par kuch nahi milta. */
function airportsNormalize(list){
  if(!list) return list;
  for(var i = 0; i < list.length; i++){
    var c = String(list[i].country || "");
    var cc = AB_COUNTRY_ALIAS[c.trim().toLowerCase()] || c.toUpperCase();
    if(/^[A-Z]{2}$/.test(cc) && AB_COUNTRY_NAMES[cc]) list[i].country = AB_COUNTRY_NAMES[cc];
  }
  return list;
}
var airportLoad = null;
function airportsCache(cb, force){
  if(AB_AIRPORTS_MEM && AB_AIRPORTS_MEM.length && !force){ cb(AB_AIRPORTS_MEM); return; }
  if(airportLoad){ airportLoad.then(cb); return; }
  var cached = null;
  try{ cached = JSON.parse(localStorage.getItem("ab_airports") || "null"); }catch(e){}
  if(!force && cached && cached.list && cached.list.length){
    AB_AIRPORTS_MEM = airportsNormalize(cached.list);
    AB_AIRPORTS_HAY = null;
    cb(AB_AIRPORTS_MEM);
    if(Date.now() - cached.ts > 7*86400000) airportsCache(function(){}, true); // background refresh
    return;
  }
  var controller = typeof AbortController === "function" ? new AbortController() : null;
  var timeout = controller && setTimeout(function(){ controller.abort(); }, 20000);
  airportLoad = fetch("https://raw.githubusercontent.com/mwgg/Airports/master/airports.json", controller ? { signal:controller.signal } : {})
    .then(function(r){ if(!r.ok) throw new Error("Airport list unavailable"); return r.json(); })
    .then(function(j){
      var list = [];
      Object.keys(j||{}).forEach(function(k){
        var a = j[k];
        if(a && a.iata && a.name) list.push({
          iata:String(a.iata).toUpperCase(),
          name:String(a.name||""),
          city:String(a.city||""),
          country:countryName(String(a.country||""))
        });
      });
      airportsNormalize(list);
      try{ localStorage.setItem("ab_airports", JSON.stringify({ ts:Date.now(), list:list })); }catch(e){}
      AB_AIRPORTS_MEM = list;
      AB_AIRPORTS_HAY = null;
      return list;
    })
    .catch(function(){ return AB_AIRPORTS_MEM || []; })
    .finally(function(){ clearTimeout(timeout); airportLoad = null; });
  airportLoad.then(cb);
}
function airportList(){
  var list = AB_AIRPORTS_MEM;
  if(!list){
    try{
      var cached = JSON.parse(localStorage.getItem("ab_airports") || "null");
      if(cached && cached.list) list = AB_AIRPORTS_MEM = airportsNormalize(cached.list);
    }catch(e){}
  }
  return list || null;
}
function airportFind(iata){
  var list = airportList();
  if(!list) return null;
  iata = String(iata||"").toUpperCase();
  return list.filter(function(x){ return x.iata === iata; })[0] || null;
}
function airportName(iata){
  var a = airportFind(iata);
  return a ? (a.name + " (" + a.city + ", " + a.country + ")") : "";
}
function airportCity(iata){
  var a = airportFind(iata);
  return a ? (a.city || a.name || "") : "";
}
/* ---------- Suggestion dropdown (airport / client) — v2.84 ----------
   Ek waqt mein ek hi list khuli rehti he. List input ke theek neeche FLOW mein
   lagti he (v3.88), is liye "fixed" overlay ki tarah iOS keyboard ke hisaab se
   ulti nahi padti aur hamesha box ke neeche hi dikhti he. Bahar tap par band
   ho jati he; input re-render se nikal jaye to wo bhi khud hat jati he. */
var AB_DROP = null;   /* { el, input, place, close } */
function abDropClose(){
  var d = AB_DROP;
  if(!d) return;
  AB_DROP = null;
  try{ d.close(); }catch(e){}
}
/* Doosri field open karne se pehle purani list band karein — warna purani list
   page par pari reh jati he (us ka reference kho jata he, daba hi nahi jata). */
function abDropCloseAll(){
  abDropClose();
  var extras = document.querySelectorAll('div[data-ab-drop]');
  for(var i = 0; i < extras.length; i++){
    if(extras[i].parentNode) extras[i].parentNode.removeChild(extras[i]);
  }
}
document.addEventListener("pointerdown", function(ev){
  var d = AB_DROP;
  if(!d) return;
  if(ev.target === d.input || (d.el && d.el.contains(ev.target))) return;
  abDropClose();
}, true);
/* List input ke sath rehti he, is liye scroll/resize par sirf itna dekhna he ke
   input ab bhi page par he — warna list (jis ka input re-render se nikal gaya)
   hawa mein pari reh jati he. */
document.addEventListener("scroll", function(){
  if(AB_DROP && AB_DROP.place) AB_DROP.place();
}, true);
window.addEventListener("resize", function(){
  if(AB_DROP && AB_DROP.place) AB_DROP.place();
});
/* List ko input ke theek NEECHE flow mein lagayein (v3.88).
   Pehle ye document.body par "fixed" overlay thi aur iOS keyboard ke hisaab se
   jagah khud nikal ti thi — mobile par wo hisaab ulta pad jata tha (keyboard
   khulne par visual/layout viewport ki jagah badalti he), is liye list input ke
   OPER chadh jati thi (v3.86 ka fix bhi kaam nahi kiya). Flow mein hone se wo
   hamesha box ke neeche hi rehti he — keyboard khule ya na khule, page scroll
   ho ya na ho; card usay clip bhi nahi karta kyunke card khud lamba ho jata he. */
function abDropMount(el, input, closeFn){
  var drop = el;
  drop.setAttribute("data-ab-drop", "1");
  drop.style.position = "static";
  drop.style.zIndex = "auto";
  drop.style.marginTop = "4px";
  drop.style.width = "auto";
  drop.style.maxWidth = "100%";
  drop.style.boxSizing = "border-box";
  /* Ek waqt mein ek hi list — purani agar bach gayi ho to hata dein. */
  var all = document.querySelectorAll('div[data-ab-drop]');
  for(var i = 0; i < all.length; i++){
    if(all[i] !== drop && all[i].parentNode) all[i].parentNode.removeChild(all[i]);
  }
  /* Input ke foran baad — box ke theek neeche, hint line se pehle. */
  if(input.parentNode) input.parentNode.insertBefore(drop, input.nextSibling);
  function place(){
    /* Input app ke re-render se page se nikal gaya ho to list bhi hata dein. */
    if(!input.isConnected){
      try{ if(closeFn) closeFn(); }catch(e){}
    }
  }
  place();
  AB_DROP = { el:drop, input:input, place:place, close:closeFn };
  return drop;
}
function bindAirportField(inputId){
  var inp = document.getElementById(inputId);
  if(!inp) return;
  var drop = null;
  var arr = [];
  var activeIdx = -1;
  function closeDrop(){
    if(AB_DROP && AB_DROP.input === inp) AB_DROP = null;
    if(drop){ if(drop.parentNode) drop.parentNode.removeChild(drop); drop = null; }
    arr = []; activeIdx = -1;
  }
  function showInfo(a){
    var info = inp.parentNode.querySelector(".airport-info");
    if(info) info.textContent = a ? (a.iata + " — " + a.name + " (" + a.city + ", " + a.country + ")") : "";
  }
  function pick(a){
    inp.value = a.iata;
    showInfo(a);
    closeDrop();
    inp.dispatchEvent(new Event("change", { bubbles:true }));
  }
  function openDrop(list, q){
    /* Kisi bhi field ki purani list pehle band karein — warna wo body par pari reh
       jati he (naya drop mount hone se us ka reference kho jata he). */
    if(AB_DROP && AB_DROP.input !== inp) abDropClose();
    closeDrop();
    var qn = String(q||"").trim().toLowerCase();
    if(!qn) return;
    // Search keys are built once per airport list (not on every keypress).
    var hay = AB_AIRPORTS_HAY;
    if(!hay || hay.list !== list){
      hay = AB_AIRPORTS_HAY = { list:list, keys:list.map(function(a){
        return (a.iata + " " + a.name + " " + a.city + " " + a.country).toLowerCase();
      }) };
    }
    var qu = qn.toUpperCase(), matches = [];
    /* Poori list scan karein — warna alphabetically pehle aane wale chhote airports
       cap bhar dete hain aur GRU/GIG jaisa bada airport list mein hi nahi aata.
       Rank pehle, phir 15 — is se sirf sab se bade airports dikhte hain. */
    for(var i = 0; i < list.length; i++){
      if(list[i].iata === qu || hay.keys[i].indexOf(qn) >= 0) matches.push(list[i]);
    }
    if(matches.length > 1 && typeof mezRankAirports === "function") matches = mezRankAirports(matches);
    var exact = matches.find(function(a){ return a.iata === qu; });
    if(exact) matches = [exact].concat(matches.filter(function(a){ return a !== exact; }));
    matches = matches.slice(0, 15);
    /* Country ka naam likhne par sab se pehle ek "country" row — us par click karne se
       poore mulk (8 bade airports) ki fare search chalti he. Warna sirf airport rows
       milti hain aur "UAE" likhne par kuch bhi nazar nahi aata. */
    var countries = inputId !== "faTo" || (exact && !AB_COUNTRY_ALIAS[qn]) ? [] : countryCandidates(qn, 3).filter(function(c){
      return airportCountInCountry(list, c.name) > 0;
    });
    if(!matches.length && !countries.length) return;
    arr = countries.concat(matches);
    activeIdx = -1;
    drop = document.createElement("div");
    drop.className = "airport-options";
    drop.style.cssText = "border:1px solid var(--line); border-radius:10px; max-height:240px; overflow-y:auto; background:var(--card); color:var(--ink); box-shadow:var(--dropdown-shadow);";
    if(countries.length){
      countries.forEach(function(c){
        var row = document.createElement("div");
        row.style.cssText = "padding:8px 10px; cursor:pointer; border-bottom:1px solid var(--line-soft); font-size:13px; background:var(--suggest-bg);";
        row.innerHTML = "<b>"+esc(c.name)+"</b> <span style='color:var(--muted);'>— fares for all airports in this country ("
          + airportCountInCountry(list, c.name) + " airports)</span>";
        row.onmousedown = function(){
          inp.value = c.name;
          var info = inp.parentNode.querySelector(".airport-info");
          if(info) info.textContent = c.name + " — cheapest fares from airports in this country";
          closeDrop();
          inp.dispatchEvent(new Event("change", { bubbles:true }));
        };
        drop.appendChild(row);
      });
    }
    matches.forEach(function(a){
      var row = document.createElement("div");
      row.style.cssText = "padding:8px 10px; cursor:pointer; border-bottom:1px solid var(--line-soft); font-size:13px;";
      row.innerHTML = "<b>"+esc(a.iata)+"</b> — "+esc(a.name)+" <span style='color:var(--muted);'>("+esc(a.city)+", "+esc(a.country)+")</span>";
      row.onmousedown = function(){ pick(a); };
      drop.appendChild(row);
    });
    // List input ke theek neeche flow mein lagti he — mobile par hamesha box ke
    // neeche (keyboard ka koi hisaab nahi) aur card usay clip nahi karta.
    abDropMount(drop, inp, closeDrop);
  }
  function focusRow(i){
    if(!drop) return;
    arr.forEach(function(a, j){
      var r = drop.children[j];
      if(!r) return;
      r.style.background = (j === i) ? "var(--blue-bg)" : "";
    });
    activeIdx = i;
    var r = drop.children[i];
    if(r){ try { r.scrollIntoView({block:"nearest"}); }catch(e){ } }
  }
  inp.addEventListener("keydown", function(e){
    if(!drop || !arr.length || e.isComposing) return;
    if(e.key === "ArrowDown"){
      e.preventDefault();
      var ni = (activeIdx < 0 ? 0 : (activeIdx + 1) % arr.length);
      focusRow(ni);
    } else if(e.key === "ArrowUp"){
      e.preventDefault();
      var ni2 = (activeIdx < 0 ? arr.length - 1 : (activeIdx - 1 + arr.length) % arr.length);
      focusRow(ni2);
    } else if(e.key === "Enter"){
      e.preventDefault();
      var pickIdx = (activeIdx < 0 ? 0 : activeIdx);
      var row = drop.children[pickIdx];
      if(row) row.onmousedown();
    } else if(e.key === "Escape"){
      e.preventDefault();
      closeDrop();
    }
  });
  inp.addEventListener("focus", function(){
    var self = this;
    airportsCache(function(list){
      if(document.activeElement !== self) return;
      if(list && list.length){ openDrop(list, self.value); }
      else {
        drop = document.createElement("div");
        drop.style.cssText = "padding:8px 10px; font-size:12px; color:var(--muted); border:1px solid var(--line); border-radius:10px; background:var(--card);";
        drop.textContent = "Airport list unavailable. Enter a 3-letter airport code.";
        abDropMount(drop, inp, closeDrop);
      }
    });
  });
  inp.addEventListener("input", function(){
    var self = this;
    /* Purane chune hue airport ka naam bhi saaf — typing shuru hote hi wo stale ho jata he. */
    var info = self.parentNode.querySelector(".airport-info");
    if(info) info.textContent = "";
    airportsCache(function(list){ if(document.activeElement === self) openDrop(list, self.value); });
  });
  inp.addEventListener("blur", function(){
    /* Sirf wohi list band karein jo is waqt khuli thi — warna tez tap par nayi
       khuli hui list bhi band ho jati he. */
    var mine = drop;
    setTimeout(function(){ if(drop === mine) closeDrop(); }, 200);
  });
}
