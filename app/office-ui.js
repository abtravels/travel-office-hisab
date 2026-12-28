var OfficeUI = (function(){
  const el=id=>document.getElementById(id);
  const motion=()=>matchMedia('(prefers-reduced-motion:no-preference)').matches;
  let dialog, pending, previousTab, gesture, swipedRow, ignoreClick=0;
  const shortcuts={newSale:'New sale',exp:'Add expense',invoice:'Invoice',fares:'Flight prices',tracker:'Tracker',files:'Ticket files',clients:'Clients',bakaya:'Pending payments',dash:'Summary',month:'Monthly accounts',backups:'Backup history',settings:'Settings'};
  function pref(key,fallback){try{return JSON.parse(localStorage.getItem('office_'+key))??fallback;}catch(e){return fallback;}}
  function put(key,v){try{localStorage.setItem('office_'+key,JSON.stringify(v));}catch(e){appToast('Device setting not saved',true);}}
  function pins(){
    const a=pref('pins',['newSale','exp','fares','invoice']);
    return Array.isArray(a)?a.filter(k=>Object.prototype.hasOwnProperty.call(shortcuts,k)).slice(0,4):[];
  }
  function close(){if(dialog?.open) dialog.close();}
  function sheet(title){
    closeRowSheet();
    if(!dialog){
      dialog=document.createElement('dialog');dialog.id='officeSheet';dialog.setAttribute('aria-labelledby','officeTitle');
      dialog.onclick=e=>{if(e.target===dialog)close();};document.body.appendChild(dialog);
    }
    dialog.innerHTML='<div><div class="sheet-handle" aria-hidden="true"></div><div class="office-tools"><h2 id="officeTitle">'+esc(title)+'</h2><button class="office-close" aria-label="Close">×</button></div><div class="office-body"></div></div>';
    dialog.querySelector('.office-close').onclick=close;
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    /* Handle ko neeche khainche to sheet band. */
    var sheetHandle=dialog.querySelector('.sheet-handle');
    if(sheetHandle){
      var dragStart=null,dragY=0;
      sheetHandle.addEventListener('pointerdown',function(e){
        if(e.pointerType==='mouse'&&e.button!==0)return;
        dragStart=e.clientY;dragY=0;
        try{sheetHandle.setPointerCapture(e.pointerId);}catch(err){}
        dialog.style.transition='none';
      });
      sheetHandle.addEventListener('pointermove',function(e){
        if(dragStart===null)return;
        dragY=Math.max(0,e.clientY-dragStart);
        dialog.style.transform='translateY('+dragY+'px)';
      });
      function sheetDragEnd(commit){
        if(dragStart===null)return;
        var moved=dragY;dragStart=null;dragY=0;
        dialog.style.transition='';dialog.style.transform='';
        if(commit&&moved>80)close();
      }
      sheetHandle.addEventListener('pointerup',function(){sheetDragEnd(true);});
      sheetHandle.addEventListener('pointercancel',function(){sheetDragEnd(false);});
    }
    return dialog.querySelector('.office-body');
  }
  function go(k,after){
    close(); closeRowSheet();
    if(k==='backups'){OfficeHistory.show();return;}
    if(k==='newSale'){k='tickets';after=()=>{setCardOpen('tknew',true);el('tkClient')?.focus();};}
    if(!after && k==='exp')after=()=>el('expTabDesc')?.focus();
    pending={k,after};switchTab(k,after?'locate':null);
  }
  function reveal(node){
    if(!node){appToast('Entry has changed. Search again.',true);return;}
    const card=node.closest('[data-collapse]');if(card)setCardOpen(card.dataset.collapse,true);
    node.scrollIntoView({block:'center',inline:'nearest'});
    node.classList.add('office-found');setTimeout(()=>node.classList.remove('office-found'),2200);
  }
  function findRow(selector,id){return [...document.querySelectorAll(selector)].find(n=>n.dataset.id===String(id));}
  function normalize(text){return String(text??'').toLowerCase().replace(/[\s().+\-/]+/g,'');}
  function index(){
    const items=[];
    function add(kind,title,detail,fields,run){
      const words=[title,detail,...fields].filter(Boolean).join(' ');
      items.push({kind,title:title||kind,detail,run,words:normalize(words),type:normalize(kind)});
    }
    for(const [key,label] of Object.entries(shortcuts))add('Action',label,'Open',[key],()=>go(key));
    document.querySelectorAll('#tabs [data-tab]').forEach(b=>{
      if(!shortcuts[b.dataset.tab])add('Tab',b.querySelector('.lbl')?.textContent||b.dataset.tab,'Open',[],()=>go(b.dataset.tab));
    });
    function invoice(d,id){
      add('Invoice',d.name||d.paxNames?.[0]||'Invoice',[dmy(d.date),d.pnr].filter(Boolean).join(' · '),[d.nic,d.paxNics,d.paxNames,d.tkNo,d.phone,d.from,d.to,d.date],()=>{
        close();invLinkId=id||null;invPrefill=invToCache(d);invPaxCount=Math.max(1,+d.pax||1);invAutoGen=false;
        go('invoice',()=>reveal(el('invPnr')||el('invClient')));
      });
    }
    for(const t of S.tickets||[]){
      add('Sale',t.client,[dmy(t.date),t.kind,t.detail].filter(Boolean).join(' · '),[t.date,t.phone,t.nic,t.pnr,t.prevRef,t.inv?.pnr],()=>{
        ticketFilter=String(t.date||'').slice(0,7)||'all';go('tickets',()=>reveal(findRow('#tkList tr[data-id]',t.id)));
      });
      if(t.inv)invoice(t.inv,t.id);
      if(t.paid===false && ticketRemaining(t)>0)add('Pending payment',t.client,t.detail,[t.phone,t.date,t.pnr],()=>{
        monthFilter.BAK='all';go('bakaya',()=>reveal(findRow('.tk-pay',t.id)?.parentElement));
      });
    }
    for(const r of S.invoices||[])if(r.d)invoice(r.d);
    for(const c of S.clients||[])add('Client',c.name,c.phone,[c.nic,c.note,c.passport],()=>go('clients',()=>reveal(findRow('.cl-open',c.id)?.closest('[data-search]'))));
    for(const f of S.fileTickets||[])add('File',f.client||f.title||f.name,[f.pnr,f.name].filter(Boolean).join(' · '),[f.title,f.note],()=>go('files',()=>reveal(findRow('#fileList [data-id]',f.id)?.closest('[data-search]'))));
    for(const [mid,m] of Object.entries(S.months||{})){
      (m.expenses||[]).forEach((x,i)=>add('Expense',x.desc,monthLabel(mid),[x.added,mid],()=>{
        selectedMonth=mid;go('exp',()=>reveal(document.querySelector('[data-expense="'+i+'"]')));
      }));
    }
    for(const r of S.receivables||[]){
      const open=Number(r.total)>payListSum(r.payments);
      add(open?'Pending payment':'Paid',r.client,[r.note,dmy(r.date)].filter(Boolean).join(' · '),[r.phone,r.date],()=>{
        monthFilter.BAK='all';go('bakaya',()=>reveal(findRow('[data-type="receivable"]',r.id)?.parentElement));
      });
    }
    for(const r of S.bookExps||[])add('Booking expiry',r.client,r.ref,[r.note],()=>go('tracker',()=>reveal(findRow('.bk-exp-edit',r.id)||el('bkExpCardEl'))));
    return items;
  }
  function palette(){
    const panel=sheet('Search & quick actions'), items=index();
    panel.innerHTML='<input id="officeQuery" type="search" aria-label="Search all records" placeholder="Name, phone, passport, PNR, route…" autocomplete="off"><div class="office-tools" id="officePins"></div><div class="office-tools"><small role="status" id="officeCount"></small><button class="btn small" id="editPins">Customise</button></div><div id="officeMatches"></div><p class="office-sub">Ctrl / ⌘ K · Search &nbsp; Alt 1–4 · Pinned actions &nbsp; Esc · Close</p>';
    buildPins(el('officePins'));el('editPins').onclick=personalise;
    const input=el('officeQuery'), results=el('officeMatches');
    let found=[],limit=30;
    function paint(){
      const terms=input.value.trim().split(/\s+/).map(normalize).filter(Boolean);
      found=items.filter(item=>terms.length ? terms.every(q=>item.words.includes(q)||item.type.includes(q)) : ['Tab','Action'].includes(item.kind));
      el('officeCount').textContent=terms.length?(found.length?found.length+' matches':'No matches — try a shorter search'):'All actions';
      results.innerHTML=found.slice(0,limit).map((r,i)=>'<button class="office-result" data-office-index="'+i+'"><span><b>'+esc(r.title)+'</b><small>'+esc(r.detail||'')+'</small></span><em>'+r.kind+'</em></button>').join('')+(found.length>limit?'<button class="btn" id="officeMore">Show more</button>':'');
    }
    results.onclick=e=>{
      if(e.target.id==='officeMore'){limit+=30;paint();return;}
      const b=e.target.closest('[data-office-index]');if(b)found[b.dataset.officeIndex].run();
    };
    input.oninput=()=>{limit=30;paint();};
    panel.onkeydown=e=>{
      if(e.isComposing)return;
      if(e.key==='Enter' && e.target===input){e.preventDefault();found[0]?.run();}
      if(!['ArrowDown','ArrowUp'].includes(e.key))return;
      const options=[input,...results.querySelectorAll('button')],i=options.indexOf(e.target);
      if(i<0)return;e.preventDefault();options[(i+(e.key==='ArrowDown'?1:-1)+options.length)%options.length].focus();
    };
    paint();input.focus();
  }
  function buildPins(host){
    host.innerHTML=pins().map((k,i)=>'<button class="btn small" data-quick="'+k+'" title="Alt + '+(i+1)+'">'+shortcuts[k]+'</button>').join('');
    host.querySelectorAll('button').forEach(b=>b.onclick=()=>go(b.dataset.quick));
  }
  function personalise(){
    const panel=sheet('Your workspace');
    panel.innerHTML='<label for="officeDensity">Display density</label><select id="officeDensity"><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select><h3>Quick actions</h3><p class="office-sub">Choose up to four. Shortcuts follow selection order.</p><div id="officeChoices" class="office-tools"></div><button class="btn primary" id="officeDone">Done</button>';
    el('officeDensity').value=pref('density','comfortable');
    el('officeDensity').onchange=e=>{put('density',e.target.value);density();};
    function draw(){
      const a=pins();el('officeChoices').innerHTML=Object.keys(shortcuts).map(k=>'<button class="btn small" data-key="'+k+'" aria-pressed="'+a.includes(k)+'" '+(a.length>=4&&!a.includes(k)?'disabled':'')+'>'+(a.includes(k)?(a.indexOf(k)+1)+' · ':'')+shortcuts[k]+'</button>').join('');
      el('officeChoices').querySelectorAll('button').forEach(b=>b.onclick=()=>{const k=b.dataset.key;put('pins',a.includes(k)?a.filter(x=>x!==k):a.concat(k));draw();});
      if(el('dashPins'))buildPins(el('dashPins'));
    }
    draw();el('officeDone').onclick=()=>{close();appToast('✓ Workspace saved');};
  }
  function density(){document.body.classList.toggle('office-compact',pref('density','comfortable')==='compact');}
  function expense(row){
    const mid=selectedMonth, item=S.months[mid]?.expenses[+row.dataset.expense];if(!item)return;
    const panel=sheet('Expense · '+monthLabel(mid));
    panel.innerHTML='<label for="officeDesc">Description</label><input id="officeDesc"><label for="officeAmt">Amount (Rs)</label><input id="officeAmt" type="number" min="0.01" step="0.01" inputmode="decimal"><div class="office-tools"><button class="btn" id="officeDelete">Delete…</button><button class="btn primary" id="officeSave">Save changes</button></div><div role="alert" id="officeError"></div>';
    el('officeDesc').value=item.desc;el('officeAmt').value=item.amount;
    function current(){const ok=selectedMonth===mid&&S.months[mid]?.expenses[row.dataset.expense]===item&&row.isConnected;if(!ok)el('officeError').textContent='Entry changed. Close and reopen it.';return ok;}
    el('officeDelete').onclick=()=>{if(current()){close();row.querySelector('.del').click();}};
    el('officeSave').onclick=()=>{
      const amount=el('officeAmt').valueAsNumber, desc=el('officeDesc').value.trim();
      if(!desc||!(amount>0)||!el('officeAmt').validity.valid){el('officeError').textContent='Enter a description and positive amount.';return;}
      if(!current()||!takeAutoBackup('Expense edit',true))return;
      Object.assign(item,{desc,amount});close();save();reapplyIfApplied(mid);render();setCardOpen('explist',true);
    };
  }
  function swipe(app){
    app.addEventListener('touchstart',e=>{
      gesture=null;
      if(e.touches.length!==1||e.target.closest('input,button,a,select'))return;
      const row=e.target.closest('#tkList tr[data-id],tr[data-expense]');if(!row)return;
      const box=row.closest('.sheet-scroll')||row.parentElement.parentElement.parentElement;
      const touch=e.touches[0];gesture={row,box,left:box.scrollLeft,x:touch.clientX,y:touch.clientY};
    },{passive:true});
    app.addEventListener('touchend',e=>{
      const g=gesture;gesture=null;if(!g||!g.row.isConnected)return;
      const touch=e.changedTouches[0],dx=touch.clientX-g.x;
      if(Math.abs(dx)<65||Math.abs(touch.clientY-g.y)>35||Math.abs(g.left-g.box.scrollLeft)>4)return;
      swipedRow=g.row;ignoreClick=Date.now()+400;
      if(g.row.hasAttribute('data-expense'))expense(g.row);else openRowSheet(g.row);
    },{passive:true});
    app.addEventListener('touchcancel',()=>{gesture=null;},{passive:true});
    app.addEventListener('click',e=>{if(Date.now()<ignoreClick&&swipedRow?.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();}},true);
  }
  function countUp(root){
    if(!motion()||currentTab!=='dash')return;
    root.querySelectorAll('.stat .v').forEach(v=>{
      if(!v.offsetWidth||v.childElementCount||!/^Rs -?[\d,.]+$/.test(v.textContent))return;
      const final=v.textContent, n=Number(final.slice(3).replace(/,/g,'')), start=performance.now();
      if(!n)return;
      function frame(now){
        if(!v.isConnected)return;
        const k=Math.min(1,Math.max(0,(now-start)/380));
        v.textContent=k===1?final:money(Math.round(n*(1-(1-k)**3)));
        if(k<1)requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }
  function rendered(app){
    if(currentTab==='fares')FareDesk.render();
    if(currentTab==='settings'){
      const btn=el('officeHistory');btn.onclick=OfficeHistory.show;
      btn.insertAdjacentHTML('afterend','<button class="btn" id="workspaceSettings">Quick actions & display density</button>');el('workspaceSettings').onclick=personalise;
    }
    if(currentTab==='dash'){
      app.insertAdjacentHTML('afterbegin','<div class="office-tools dash-tools"><div id="dashPins" class="office-tools"></div><button class="btn small" id="personalise">Customise</button></div>');
      buildPins(el('dashPins'));el('personalise').onclick=personalise;
      if(typeof trendBind==='function')trendBind(app);
      if(previousTab!=='dash'){app.querySelector('.trend-wrap')?.classList.add('draw-chart');countUp(app);}
    }
    previousTab=currentTab;
    app.querySelectorAll('.office-exp').forEach(b=>b.onclick=()=>expense(b.closest('tr')));
    if(pending){const job=pending;pending=null;if(job.k===currentTab&&job.after)setTimeout(()=>{if(job.k===currentTab)job.after();},0);}
  }
  function init(){
    density();swipe(el('app'));el('officeFind').onclick=palette;
    document.addEventListener('keydown',e=>{
      if(e.isComposing||e.repeat||_appModalOpen)return;
      if(e.key==='Escape'&&el('rowSheetBar'))closeRowSheet();
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(dialog?.open)close();else palette();return;}
      if(dialog?.open||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
      if(e.altKey&&/^[1-4]$/.test(e.key)){const k=pins()[Number(e.key)-1];if(k){e.preventDefault();go(k);}}
      if(e.key==='/'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();palette();}
    });
    document.addEventListener('click',e=>{
      const b=e.target.closest('.sum-btn');if(b)countUp(b.parentElement);
    });
    OfficeHistory.schedule();
  }
  return {init,sheet,close,rendered};
})();
