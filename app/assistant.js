/* ---------- AB Assistant (v4.41) ----------
   Bottom-left robot bubble -> chat panel. Browser + iOS app dono mein.
   AI key Worker secret mein rehti hai; app sirf /ai/chat endpoint call karta hai.
   Chat history is device par localStorage mein rehti hai. */
(function(){
  var KEY = "ab_ai_chat_v1";
  var GREETING = "Hi! I'm AB Assistant. Ask me about flights, fares, invoices, or how to use this app.";
  var botBtn = document.getElementById("abBotBtn");
  var panel = document.getElementById("abBotPanel");
  var msgsEl = document.getElementById("abBotMsgs");
  var form = document.getElementById("abBotForm");
  var input = document.getElementById("abBotInput");
  var sendBtn = document.getElementById("abBotSend");
  var closeBtn = document.getElementById("abBotClose");
  var clearBtn = document.getElementById("abBotClear");
  var statusEl = document.getElementById("abBotStatus");
  if(!botBtn || !panel || !msgsEl || !form || !input) return;

  var messages = [];
  var busy = false;

  function load(){
    try{
      var a = JSON.parse(localStorage.getItem(KEY) || "[]");
      if(Array.isArray(a)) messages = a.filter(function(m){ return m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string"; }).slice(-40);
    }catch(e){ messages = []; }
    if(!messages.length){ messages = [{ role:"assistant", content:GREETING }]; save(); }
  }
  function save(){
    try{ localStorage.setItem(KEY, JSON.stringify(messages.slice(-40))); }catch(e){}
  }
  function bubble(role, text, extraClass){
    var d = document.createElement("div");
    d.className = "ab-bot-msg " + (role === "user" ? "user" : "bot") + (extraClass ? " " + extraClass : "");
    d.textContent = text;
    return d;
  }
  function scrollEnd(){ msgsEl.scrollTop = msgsEl.scrollHeight; }
  function render(pending){
    msgsEl.innerHTML = "";
    messages.forEach(function(m){ msgsEl.appendChild(bubble(m.role, m.content)); });
    if(pending) msgsEl.appendChild(bubble("assistant", "…", "typing"));
    scrollEnd();
  }
  function setBusy(on){
    busy = !!on;
    if(sendBtn) sendBtn.disabled = busy;
    if(input) input.disabled = busy;
    if(statusEl) statusEl.textContent = busy ? "Thinking…" : "";
  }
  function openPanel(){
    panel.hidden = false;
    botBtn.setAttribute("aria-expanded", "true");
    botBtn.classList.add("open");
    render();
    setTimeout(function(){ try{ input.focus(); }catch(e){} }, 30);
  }
  function closePanel(){
    if(busy) return;
    panel.hidden = true;
    botBtn.setAttribute("aria-expanded", "false");
    botBtn.classList.remove("open");
  }
  function send(text){
    var msg = String(text || "").trim();
    if(!msg || busy) return;
    messages.push({ role:"user", content:msg.slice(0, 2000) });
    save(); render(true); setBusy(true);
    var hist = messages.slice(-16).map(function(m){ return { role:m.role, content:m.content }; });
    var ctrl = null, timer = null;
    try{
      if(typeof AbortController !== "undefined"){
        ctrl = new AbortController();
        timer = setTimeout(function(){ try{ ctrl.abort(); }catch(e){} }, 75000);
      }
    }catch(e){}
    fetch(tgRelayUrl() + "/ai/chat", {
      method:"POST", headers:{ "Content-Type":"application/json" },
      body: JSON.stringify({ messages:hist }), signal: ctrl ? ctrl.signal : undefined
    }).then(function(r){
      return r.text().then(function(t){
        var j = null; try{ j = JSON.parse(t); }catch(e){}
        if(!r.ok || !j || j.ok === false){
          var err = (j && j.error) || ("Assistant request failed (HTTP " + r.status + ").");
          if(r.status === 503 || /not configured|AI key/i.test(err))
            err = "AI assistant is not configured yet. Add an API key in Cloudflare Worker → Variables and Secrets (AI_GATEWAY_API_KEY for Vercel Token Pass, or DEEPSEEK_API_KEY / OPENAI_API_KEY / GEMINI_API_KEY), then try again.";
          throw new Error(err);
        }
        return (j && j.reply) || "";
      });
    }).then(function(reply){
      messages.push({ role:"assistant", content: reply || "Sorry, I could not answer that." });
      save();
    }).catch(function(e){
      var out = (e && e.name === "AbortError") ? "Assistant took too long to answer. Please try again." : ((e && e.message) || "Connection failed — please try again.");
      messages.push({ role:"assistant", content: out, error:true });
      save();
    }).then(function(){
      if(timer) clearTimeout(timer);
      setBusy(false); render();
    });
  }

  /* Stored error flags are only visual; strip on load so they don't stick. */
  messages.forEach(function(m){ if(m.error) delete m.error; });
  load();
  render();

  botBtn.onclick = function(){ if(panel.hidden) openPanel(); else closePanel(); };
  if(closeBtn) closeBtn.onclick = closePanel;
  if(clearBtn) clearBtn.onclick = function(){
    if(busy) return;
    messages = [{ role:"assistant", content:GREETING }];
    save(); render();
    if(statusEl) statusEl.textContent = "";
    try{ input.focus(); }catch(e){}
  };
  form.onsubmit = function(e){
    if(e) e.preventDefault();
    var v = input.value;
    input.value = "";
    send(v);
  };
  document.addEventListener("keydown", function(e){
    if(e.key === "Escape" && !panel.hidden && !busy) closePanel();
  });
})();
