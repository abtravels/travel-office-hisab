/* Keep calendar work independent of the active fare list and its refresh timer. */
var FareDesk = (function(){
  const el=id=>document.getElementById(id);
  const savedKey='ab_saved_routes_v1', pricesKey='ab_prices_v1';
  let calendar=null, running=null, selected=null, mode='', pendingWrite=0;
  function read(key){
    try{ const a=JSON.parse(localStorage.getItem(key)); return Array.isArray(a)?a:[]; }catch(e){return [];}
  }
  function write(key,rows){
    try{localStorage.setItem(key,JSON.stringify(rows));return true;}
    catch(e){appToast('Device storage full. Could not save fare data.',true);return false;}
  }
  let prices=read(pricesKey).filter(r=>r && typeof r.key==='string' && r.price>0 && Date.now()-r.at<90*86400000);
  function legs(){
    return Array.from(document.querySelectorAll('#extraLegs fieldset'),(_,i)=>({
      origin:faFieldVal('faFrom'+(i+3)).trim().toUpperCase(),destination:faFieldVal('faTo'+(i+3)).trim().toUpperCase(),date:faFieldVal('faDate'+(i+3))
    }));
  }
  function validate(rows,prev){
    for(const [i,l] of rows.entries()){
      if(!/^[A-Z]{3}$/.test(l.origin)||!/^[A-Z]{3}$/.test(l.destination)||l.origin===l.destination) return 'Leg '+(i+3)+': choose two different airport codes.';
      if(!l.date || l.date<prev) return 'Leg '+(i+3)+': choose a date on or after '+dmy(prev)+'.';
      prev=l.date;
    }
    return '';
  }
  function setLegs(rows){
    const host=el('extraLegs'); if(!host) return;
    rows=Array.isArray(rows)?rows.slice(0,3):[];
    host.innerHTML='';
    rows.forEach((l,i)=>{
      const n=i+3, block=document.createElement('fieldset');
      block.innerHTML='<legend>Flight '+n+'</legend><div class="row">'+['From','To','Date'].map(label=>
        '<div><label for="fa'+label+n+'">'+label+'</label><input id="fa'+label+n+'" '+(label==='Date'?'type="date"':'autocomplete="off" placeholder="IATA code"')+'><div class="hint airport-info"></div></div>').join('')+'</div><button type="button" class="btn small">Remove flight '+n+'</button>';
      host.appendChild(block);
      el('faFrom'+n).value=l.origin||'';el('faTo'+n).value=l.destination||'';el('faDate'+n).value=l.date||'';
      bindAirportField('faFrom'+n);bindAirportField('faTo'+n);
      block.oninput=block.onchange=mezFormSave;
      block.querySelector('button').onclick=()=>{const a=legs();a.splice(i,1);setLegs(a);mezFormSave();};
    });
    enhanceDateInputs(host);
    el('addLeg').hidden=rows.length===3;
    el('addLeg').onclick=()=>{
      const a=legs(), n=a.length+2;
      if(n>=5) return;
      a.push({origin:faFieldVal('faTo'+n),date:faFieldVal('faDate'+n)});
      setLegs(a);mezFormSave();el('faTo'+(n+1)).focus();
    };
  }
  function route(f){
    let text=f.from+' → '+f.to;
    if(f.trip==='round') text=f.from+' ⇄ '+f.to;
    if(f.trip==='multi') text+=' · '+f.from2+' → '+f.to2+(f.extra||[]).map(l=>' · '+l.origin+' → '+l.destination).join('');
    return text;
  }
  function loadForm(f){
    faApplyForm(f); mezFormSave(); mezMsg('');
    IGN_STATE.form=faCaptureForm();
    if(f.date<today()) mezMsg('Saved departure is in the past. Update the travel dates.');
  }
  function saved(){
    const host=OfficeUI.sheet('Saved searches'), rows=read(savedKey);
    host.innerHTML='<p class="office-sub">On this device · Load a route to review dates, travellers and filters before searching.</p>';
    if(!rows.length) host.insertAdjacentHTML('beforeend','<p>Fill in a route and choose Save search.</p>');
    rows.forEach((f,i)=>{
      const entry=document.createElement('div');entry.className='office-tools';
      entry.innerHTML='<button class="office-result"><b>'+esc(route(f))+'</b><small>'+esc(dmy(f.date))+' · '+esc(f.cls||'Economy')+' · '+esc(f.airline||'All airlines')+' · '+(Number(f.adults)+Number(f.children)+Number(f.lap)+Number(f.seat))+' travellers</small></button><button class="btn small">Remove</button>';
      entry.firstChild.onclick=()=>{OfficeUI.close();loadForm(f);if(!running){mode='';render();}el('faFrom').scrollIntoView({block:'center'});};
      entry.lastChild.onclick=()=>{if(write(savedKey,rows.filter((_,n)=>n!==i))){render();saved();}};
      host.appendChild(entry);
    });
  }
  function saveRoute(){
    const f=faCaptureForm();
    if(!f.from.trim()||!f.to.trim()||!f.date|| (f.trip==='round' && (!f.ret||f.ret<f.date)) || (f.trip==='multi' && (!f.from2||!f.to2||!f.date2||f.date2<f.date||validate(f.extra,f.date2)))) return mezMsg('Complete the route and dates before saving.');
    const list=read(savedKey).filter(r=>JSON.stringify(r)!==JSON.stringify(f));
    if(write(savedKey,[f,...list].slice(0,50))) appToast('✓ Search saved on this device');
  }
  function identity(p){return JSON.stringify([mezFlexKey(p),p.departure_date,p.return_date||'',(p.legs||[]).map(l=>[l.origin,l.destination,l.date])]);}
  function record(p,j){
    if(j.stale||j.cached||!p||!p.departure_date) return;
    const amount=mezCheapest(j); if(!amount) return;
    const key=identity(p), price=mezSellAmount(amount,mezPaxFromPayload(p));
    const match=calendar?.days.find(d=>identity(d.q)===key);
    if(match && match.state!=='busy'){
      Object.assign(match,{state:'saved',price,partial:!!j.capped||!j.complete,at:Date.now()});
      drawCalendar();
    }
    const at=Date.now(), partial=!!j.capped||!j.complete;
    const name=p.trip_type==='multi'?mezLegsRoute(p.legs):p.origin+(p.trip_type==='round'?' ⇄ ':' → ')+p.destination;
    const prev=prices.find(r=>r.key===key);
    if(prev && at-prev.at<60000 && prev.price===price && prev.partial===partial) return;
    prices.unshift({key,price,at,partial,name,date:p.departure_date,ret:p.return_date||'',pax:mezPaxText(mezPaxFromPayload(p)),cabin:p.cabin_class,airline:p.airline,ns:p.max_stops===0});
    prices=prices.filter(r=>at-r.at<90*86400000).slice(0,1200);
    if(!pendingWrite) pendingWrite=setTimeout(flush,500);
    if(mode==='history') drawHistory();
  }
  function flush(){if(pendingWrite){clearTimeout(pendingWrite);pendingWrite=0;write(pricesKey,prices);}}
  window.addEventListener('pagehide',flush);
  function drawHistory(){
    const panel=el('farePanel');if(!panel) return;
    const groups=new Map();
    for(const p of prices){if(!groups.has(p.key)) groups.set(p.key,[]); groups.get(p.key).push(p);}
    if(!groups.size){panel.innerHTML='<p>Run a live Meezab search to start tracking the lowest displayed price for that trip.</p>';return;}
    if(!groups.has(selected)) selected=prices[0].key;
    const series=groups.get(selected).slice().reverse(), values=series.map(r=>r.price);
    const low=Math.min(...values), high=Math.max(...values), last=series.at(-1);
    const points=series.map((p,i)=>[series.length===1?240:12+456*(p.at-series[0].at)/Math.max(1,last.at-series[0].at),high===low?63:110-94*(p.price-low)/(high-low)]);
    const when=r=>new Date(r.at).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
    panel.innerHTML='<label for="priceSeries">Price history · lowest displayed total</label><select id="priceSeries">'+Array.from(groups,([key,rows],i)=>{
      const r=rows[0]; return '<option value="'+i+'" '+(key===selected?'selected':'')+'>'+esc([r.name,dmy(r.date)+(r.ret?' – '+dmy(r.ret):''),r.pax,r.cabin,r.airline,r.ns?'Non-stop':''].filter(Boolean).join(' · '))+'</option>';
    }).join('')+'</select><div class="office-tools metrics"><b>Latest '+money(last.price)+'</b><span>Low '+money(low)+'</span><span>High '+money(high)+'</span></div>'
      +'<svg class="office-graph" viewBox="0 0 480 126" role="img" aria-label="'+esc(series.length+' observations, lowest '+money(low)+', highest '+money(high))+'"><path d="M12 16H468 M12 63H468 M12 110H468" stroke="var(--line-soft)"/><polyline points="'+points.join(' ')+'" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-linejoin="round"/>'
      +points.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="3.5" fill="var(--blue)"><title>'+when(series[i])+' · '+money(values[i])+'</title></circle>').join('')+'</svg>'
      +'<div class="office-tools"><small>'+when(series[0])+'</small><small>'+when(last)+'</small></div><p class="office-sub">'+(series.length===1?'One observation. Search the same trip again to see movement. ':'')+'PKR · this device · includes the markup at the time of search. Partial searches may miss cheaper fares.</p>'
      +'<details><summary>'+series.length+' observations</summary>'+series.reverse().map(r=>'<p>'+when(r)+' · '+money(r.price)+(r.partial?' · partial':'')+'</p>').join('')+'</details>';
    el('priceSeries').onchange=e=>{selected=Array.from(groups.keys())[+e.target.value];drawHistory();};
  }
  function request(f){
    const p={origin:f.from.trim().toUpperCase(),destination:f.to.trim().toUpperCase(),departure_date:f.date,trip_type:f.trip==='round'?'round':'oneway',adults:+f.adults,children:+f.children,infants_on_lap:+f.lap,infants_in_seat:+f.seat,cabin_class:f.cls||'economy'};
    if(f.nonstop)p.max_stops=0;
    if(f.airline)p.airline=f.airline;
    if(f.trip==='round')p.return_date=f.ret;
    return p;
  }
  function build(f){
    const p=request(f);
    if(f.trip==='multi'||![p.origin,p.destination].every(x=>/^[A-Z]{3}$/.test(x)&&!AB_COUNTRY_ALIAS[x.toLowerCase()])||p.origin===p.destination||!f.date||f.date<today()||(f.trip==='round'&&(!f.ret||f.ret<f.date))||+f.lap + +f.seat > +f.adults){
      mezMsg('Choose one-way or return, two airport codes, valid travellers and future dates.');return null;
    }
    return {form:f,days:Array.from({length:30},(_,i)=>{
      const q={...p,departure_date:invIsoAddDays(f.date,i)};
      if(p.return_date)q.return_date=invIsoAddDays(f.ret,i);
      const key=identity(q);
      const found=prices.find(r=>r.key===key&&Date.now()-r.at<15*60000);
      return {q,state:found?'saved':'idle',price:found?.price,partial:found?.partial,at:found?.at};
    })};
  }
  function gaps(){return calendar.days.filter(d=>['idle','error'].includes(d.state)||Date.now()-d.at>=900000);}
  function drawCalendar(){
    const panel=el('farePanel');if(!calendar||!panel||mode!=='calendar')return;
    const days=calendar.days, form=calendar.form, first=days[0].q.departure_date;
    const offset=(new Date(first+'T12:00:00').getDay()+6)%7;
    const best=Math.min(...days.filter(d=>Date.now()-d.at<900000).map(d=>d.price||Infinity)), count=gaps().length;
    const focus=document.activeElement?.dataset?.day;
    panel.innerHTML='<div class="office-tools"><b>'+esc(route(form))+' · '+dmy(first)+' – '+dmy(days[29].q.departure_date)+'</b><button class="btn small" id="rebase" '+(running?'disabled':'')+'>Use form dates</button></div>'
      +'<p class="office-sub">PKR for '+esc(mezPaxText(mezPaxFromPayload(days[0].q)))+' · '+esc(form.cls||'Economy')+(form.airline?' · '+esc(form.airline):'')+(form.nonstop?' · Non-stop':'')+(form.trip==='round'?' · Return shifts by the same days':'')+'. Select a date for full results.</p>'
      +'<div class="office-days">'+['Mo','Tu','We','Th','Fr','Sa','Su'].map(d=>'<small>'+d+'</small>').join('')+days.map((d,i)=>{
        const expired=d.at && Date.now()-d.at>=900000;
        const text=d.state==='busy'?'…':expired?'Refresh':d.price?Math.round(d.price).toLocaleString('en-US'):({idle:'—',error:'Retry',empty:'None'})[d.state];
        const label=dmy(d.q.departure_date)+(d.q.return_date?' – '+dmy(d.q.return_date):'')+' · '+(!expired&&d.price?money(d.price):text)+(d.partial?' · partial':'');
        return '<button type="button" data-day="'+i+'" aria-label="'+esc(label)+'" title="'+esc(label)+'" class="office-day '+(!expired&&d.price===best?'lowest ': '')+d.state+'" '+(!i?'style="grid-column-start:'+(offset+1)+'"':'')+'><small>'+esc(mezFlexLabel(d.q.departure_date).slice(4))+'</small><b>'+text+(d.partial?'*':'')+'</b></button>';
      }).join('')+'</div><p class="office-sub">'+(isFinite(best)?'Lowest '+money(best)+' · ':'')+'Green = lowest · * partial · saved prices under 15 min old.</p>'
      +'<div class="office-tools"><button class="btn primary" id="scanDays" '+(running?.stop?'disabled':'')+'>'+(running?(running.stop?'Stopping…':'Stop scan'):count?'Scan '+count+' dates':'Refresh all 30')+'</button><span role="status">'+(running?running.checked+' / '+running.total+' checked':(count||30)+' searches · retries may use more')+'</span></div>'
      +'<div class="hint">'+esc(calendar.message||'Two dates at a time. Stop keeps completed prices.')+'</div>';
    el('rebase').onclick=()=>{const c=build(faCaptureForm());if(c){calendar=c;drawCalendar();}};
    el('scanDays').onclick=scan;
    panel.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{
      if(MEZ.busy)return mezMsg('Please let the current fare search finish.');
      if(running) running.stop=true;
      const q=days[+b.dataset.day].q;
      loadForm({...form,date:q.departure_date,ret:q.return_date||'',flex:false});
      mode='';render();meezabLookup();
    });
    if(focus!=null) panel.querySelector('[data-day="'+focus+'"]')?.focus({preventScroll:true});
  }
  async function scan(){
    if(running){running.stop=true;drawCalendar();return;}
    const c=calendar, todo=gaps().length?gaps():c.days.slice();
    if(!window.confirm('Check '+todo.length+' dates for '+route(c.form)+'? Each date uses a separate live search.')) return;
    const job=running={stop:false};c.message='';
    job.total=todo.length;job.checked=0;
    async function lane(){
      while(!job.stop && todo.length){
        const day=todo.shift();Object.assign(day,{state:'busy',price:null,at:null,partial:false});drawCalendar();
        try{
          const q={...day.q};if(!q.airline && q.max_stops!==0) q.pages=2;
          const j=await mezFetchSearch(q), amount=mezCheapest(j);
          if(j.stale) throw Error('Live data unavailable');
          day.at=Date.now();day.partial=!!j.capped||!j.complete;
          day.price=amount?mezSellAmount(amount,mezPaxFromPayload(q)):null;
          day.state=amount?'ok':day.partial?'error':'empty';
        }catch(e){day.state='error';day.price=null;c.message=e.message||'Search failed';if(e.code==='budget')job.stop=true;}
        job.checked++;
        drawCalendar();
      }
    }
    try{await Promise.all([lane(),lane()]);}finally{running=null;drawCalendar();}
  }
  function render(){
    const host=el('fareDesk');if(!host)return;
    host.innerHTML='<section class="card office-fares"><div class="office-tools">'+[['save','Save search'],['saved','Saved ('+read(savedKey).length+')'],['calendar','30-day calendar'],['history','Price history']].map(([id,label])=>'<button class="btn small" data-desk="'+id+'" aria-pressed="'+(mode===id)+'">'+label+'</button>').join('')+'</div><div id="farePanel"></div></section>';
    host.querySelectorAll('[data-desk]').forEach(b=>b.onclick=()=>{
      const k=b.dataset.desk;
      if(k==='save'){saveRoute();render();return;}
      if(k==='saved'){saved();return;}
      if(k==='calendar' && mode!=='calendar' && !running){
        const f=faCaptureForm();
        if(!calendar||JSON.stringify(calendar.form)!==JSON.stringify(f)){
          const c=build(f);if(!c)return;calendar=c;
        }
      }
      if(k==='history' && MEZ.payload) selected=identity(MEZ.payload);
      mode=k===mode?'':k;render();
    });
    if(mode==='calendar')drawCalendar();if(mode==='history')drawHistory();
  }
  return {render,record,legs,setLegs,validate,identity,build};
})();
