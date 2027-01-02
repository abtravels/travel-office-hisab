OfficeUI.init();
if(OFFICE_TEST){
  document.querySelector('header h1').prepend('OFFLINE TEST · ');
  document.title='OFFLINE TEST — '+document.title;
}
migrateAutoQarza();
/* Har dafa app khulne par Sales tab (default) — pichhla tab yaad nahi rakhte */
currentTab = "tickets";
try{ localStorage.setItem("ab_last_tab", "tickets"); }catch(e){}
render();
/* Sirf ek surat mein Sales ki jagah Invoice khulta he: pichle 15 minute mein invoice
   adhoori chhooti thi (iPhone ne app switch par page dobara load kar diya). */
(function(){
  var d = invDraftRead();
  if(!d || Date.now() - Number(d.at) > 15 * 60000) return;
  switchTab("invoice");
  try{ appToast("📝 Unfinished invoice restored — continue where you left off."); }catch(e){}
}());
/* Airline logo cache 31 images fetch karta he — page ke load event ke baad
   (idle par) chalayein, warna hard refresh par tab ka loading spinner images
   khatam hone tak ghoomta rehta he (v4.55). Invoice kholne se pehle bhi lazy
   cache ho jata he. */
(function(){
  var run = function(){ setTimeout(function(){ try{ cacheAirLogos(); }catch(e){} }, 1200); };
  if(document.readyState === "complete") run();
  else window.addEventListener("load", run, { once:true });
})();
// Token setup link (?tkcfg=) khola gaya ho to pehle device connect karne ka prompt dikhayein
var hasTokenSetupLink = !!ghGetTokenSetupParam();
/* v3.49: sync on ho to mahine ki taqseem GitHub ka data aane ke BAAD chale (neeche pull ke
   callback mein). Pehle ye pull se pehle chalti thi: purane data par taqseem ho kar us ka
   waqt "naya" ho jata tha aur wo purana data doosre device ki nayi entries ke upar likh diya jata tha. */
if(hasTokenSetupLink || !githubSyncConfigured()) autoDistribute();
ghSetupFromLink();
// Google sync link hai to us se private GitHub setup bhi auto karo; setup link open hai to hold karo
if(!hasTokenSetupLink){
  if(githubSyncConfigured()){
    syncPull(function(){ render(); autoDistribute(); });
  } else if(S.settings.syncUrl){
    ghAutoFromSyncUrl().then(function(ok){
      if(ok || githubSyncConfigured()) syncPull(function(){ render(); autoDistribute(); });
    });
  }
}
// Jab app dobara khole / tab par wapas aaye — GitHub se latest data khud aa jaye
document.addEventListener("visibilitychange", function(){
  if(document.hidden || !githubSyncConfigured()) return;
  var el = document.activeElement;
  var typing = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT");
  /* Invoice tab par wapas aane se form / bani hui invoice dobara na bane — data phir bhi aa jata he */
  if(!typing) syncPull(function(){ reconcileAppliedMonths(); if(currentTab !== "invoice") render(); });
});
/* Automatic update check — app khulte hi, tab wapas aane par, aur har 15 minute. */
setTimeout(function(){ autoUpdateCheck(); }, 4000);
document.addEventListener("visibilitychange", function(){ if(!document.hidden) autoUpdateCheck(); });
window.addEventListener("focus", function(){ autoUpdateCheck(); });
window.addEventListener("pageshow", function(e){ if(e && e.persisted) autoUpdateCheck(); });
setInterval(function(){ if(!document.hidden) autoUpdateCheck(); }, 15 * 60 * 1000);
/* Har text input mein small likhein to CAPITAL — cursor wahin rehta he. */
(function(){
  function upInput(el){
    if(!el || (el.tagName !== "INPUT" && el.tagName !== "TEXTAREA")) return;
    if(el.hasAttribute("data-preserve-case")) return;
    var t = String(el.getAttribute("type") || "text").toLowerCase();
    if(t !== "text" && t !== "search" && t !== "tel") return;
    var v = String(el.value || "");
    var up = v.toUpperCase();
    if(up === v) return;
    var s = el.selectionStart, e = el.selectionEnd;
    el.value = up;
    try{ el.setSelectionRange(s, e); }catch(err){}
  }
  document.addEventListener("input", function(e){ upInput(e.target); }, true);
  document.addEventListener("change", function(e){ upInput(e.target); }, true);
})();
var themeB = document.getElementById("themeBtn");
if(themeB) themeB.onclick = function(){
  var m = themeMode();
  themeSet(m === "light" ? "slate" : (m === "slate" ? "dark" : (m === "dark" ? "oled" : "light")));
};
