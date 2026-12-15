/* Device-local accounting snapshots. Only business data, never connection settings or logins. */
var OfficeHistory = (function(){
  const settings = ['partnerA','partnerB','loanBalance','loanRate','charityRate','fixes'];
  const collections = ['tickets','draws','receivables','waseem','charityPaid','qarzaPaid','qarzaPayments','bills','invoices','clients'];
  let db, timer, warned = false;
  function snapshot(){
    const data = {months:S.months, settings:{}};
    collections.forEach(k=>data[k]=S[k] || []);
    settings.forEach(k=>data.settings[k]=S.settings[k]);
    return data;
  }
  function warn(){
    if(!warned) appToast('Backup history unavailable. Download a backup in Settings.',true);
    warned = true;
  }
  function open(){
    if(!db) db = new Promise((resolve,reject)=>{
      const req = indexedDB.open(OFFICE_TEST?'qa-hisab-history':'hisab-history',1);
      req.onupgradeneeded = ()=>req.result.createObjectStore('copies',{keyPath:'id',autoIncrement:true});
      req.onerror = ()=>reject(req.error);
      req.onsuccess = ()=>resolve(req.result);
    });
    return db;
  }
  async function capture(label){
    if(window.__loadCorrupt && !label) return;
    const data = JSON.stringify(snapshot()), at = Date.now();
    const conn = await open();
    return new Promise((resolve,reject)=>{
      const tx = conn.transaction('copies','readwrite'), store = tx.objectStore('copies');
      tx.oncomplete = ()=>resolve(true);
      tx.onabort = ()=>reject(tx.error);
      const last = store.openCursor(null,'prev');
      last.onsuccess = ()=>{
        if(last.result && last.result.value.data === data && (!label || label==='Before sync')) return;
        store.add({at,label:label || 'Automatic save',data});
        const keys = store.getAllKeys();
        keys.onsuccess = ()=>keys.result.slice(0,-30).forEach(id=>store.delete(id));
      };
    });
  }
  function schedule(){
    clearTimeout(timer);
    timer = setTimeout(()=>{timer=null;capture().catch(warn);},1200);
  }
  function flush(){ if(timer){ clearTimeout(timer); timer=null; capture().catch(warn); } }
  document.addEventListener('visibilitychange',()=>{if(document.hidden) flush();});
  async function read(id){
    const conn = await open();
    return new Promise((resolve,reject)=>{
      const store = conn.transaction('copies').objectStore('copies');
      const request = id ? store.get(id) : store.openCursor(null,'prev');
      const summaries=[];
      request.onsuccess = ()=>{
        if(id){resolve(request.result);return;}
        const cursor=request.result;
        if(!cursor){resolve(summaries);return;}
        const row=cursor.value;
        summaries.push({id:row.id,label:row.label,at:row.at});
        cursor.continue();
      };
      request.onerror = ()=>reject(request.error);
    });
  }
  async function show(){
    const panel = OfficeUI.sheet('Backup history');
    panel.innerHTML = abSkeleton(4);
    try{
      const rows = await read();
      panel.innerHTML = '<p class="office-sub">Last 30 accounting snapshots on this device. Includes sales, clients, invoices and accounts. File attachments, reminders and connection settings stay as they are.</p><button class="btn primary" id="copyNow">Create snapshot</button><div id="copyList"></div>';
      panel.querySelector('#copyNow').onclick = async function(){
        this.disabled=true;
        try{await capture('Manual snapshot'); if(panel.isConnected) show();}
        catch(e){ this.disabled=false; this.textContent='Storage unavailable'; }
      };
      const list = panel.querySelector('#copyList');
      if(!rows.length) list.textContent='No snapshots yet. Changes are saved automatically.';
      for(const row of rows){
        const button=document.createElement('button'); button.className='office-result';
        button.innerHTML='<b>'+esc(row.label)+'</b><small>'+esc(new Date(row.at).toLocaleString())+' ›</small>';
        button.onclick=()=>preview(row.id).catch(()=>button.textContent='Unavailable — reopen history');
        list.appendChild(button);
      }
    }catch(e){panel.textContent='Device storage is unavailable. Use Settings → Download data.';}
  }
  async function preview(id){
    const row=await read(id), data=JSON.parse(row.data);
    if(!data.months || !data.settings || !collections.every(k=>Array.isArray(data[k]))) throw Error('Invalid snapshot');
    const panel=OfficeUI.sheet('Review snapshot');
    panel.innerHTML='<p>'+esc(row.label)+' · '+esc(new Date(row.at).toLocaleString())+'</p>'
      +'<table><thead><tr><th>Records</th><th>Now</th><th>Backup</th></tr></thead><tbody>'
      +['months',...collections].map(k=>'<tr><td>'+k+'</td><td>'+Object.keys(S[k]||{}).length+'</td><td>'+Object.keys(data[k]).length+'</td></tr>').join('')
      +'</tbody></table><p>Restore replaces these records and accounting rates, then syncs normally. A copy of the current accounts will be saved first.</p>'
      +'<div class="office-tools"><button class="btn" id="copiesBack">Back</button><button class="btn" id="copyDownload">Download JSON</button><button class="btn primary" id="copyRestore">Restore…</button></div>';
    panel.querySelector('#copiesBack').onclick=show;
    panel.querySelector('#copyDownload').onclick=()=>{
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([row.data],{type:'application/json'}));
      a.download='hisab-accounts-'+row.at+'.json'; a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
    };
    panel.querySelector('#copyRestore').onclick=async function(){
      if(!window.confirm('Replace current accounts with this snapshot? This will sync to other devices.')) return;
      this.disabled=true;
      const version=S.__ts;
      try{
        await capture('Before restore');
        if(S.__ts!==version){ this.textContent='Data changed — reopen history'; return; }
        const restored=Object.assign({},S,{months:data.months,settings:Object.assign({},S.settings)});
        collections.forEach(k=>restored[k]=data[k]);
        settings.forEach(k=>{if(k in data.settings) restored.settings[k]=data.settings[k];});
        restored.__ts=Date.now();
        if(!OFFICE_TEST) syncGuardSales(S,restored);
        localStorage.setItem(KEY,JSON.stringify(restored));
        S=restored; window.__loadCorrupt=false; _monthAgg=null; selectedMonth=null; ticketFilter='all'; clEditId=null;
        syncPush(); undoInfo=null; localStorage.removeItem(SNAP_KEY); document.getElementById('undoToast')?.remove();
        OfficeUI.close(); render(); appToast('✓ Accounts restored');
      }catch(e){ this.textContent=e.syncBlocked ? e.message : 'Restore failed — check device storage'; }
    };
  }
  return {snapshot,capture,schedule,show,warn};
})();
