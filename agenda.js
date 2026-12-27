(()=>{
 const box=document.createElement('dialog');
 box.id='agendaHub';
 box.setAttribute('aria-label','Calendar Hub');
 box.innerHTML=`<header><h2>Calendar Hub</h2><button id="agClose">Close</button></header>
 <p>Google Calendar · Read only · Device time</p>
 <div id="agSources"></div>
 <details id="agSetup"><summary>Add a calendar</summary>
 <p>On a computer, open <a target="_blank" rel="noopener" href="https://calendar.google.com/calendar/u/0/r/settings">Google Calendar settings</a>. Choose a calendar, then Integrate calendar. Copy the Secret address in iCal format. Keep it private.</p>
 <form id="agForm"><label>Calendar name<input name="label" placeholder="Personal" maxlength="42" required></label>
 <label>Private iCal link<input type="password" name="address" autocomplete="off" required placeholder="Paste here"></label>
 <p>The link goes through this Toolbox server to Google and stays in a protected cookie in this browser. Use a personal device. Events stay out of planner backups.</p>
 <button type="submit">Connect calendar</button></form></details>
 <div role="status" id="agStatus"></div>
 <details><summary>Show in apps</summary><div id="agApps"></div></details>
 <header><label>Agenda from <input type="date" id="agDate"></label><button id="agSync">Refresh</button></header>
 <div id="agList"></div>`;
 document.body.append(box);
 const q=s=>box.querySelector(s);
 const apps={brief:'Morning Brief',daybook:'Daybook',bloom:'Bloom',meetingnotes:'Recapp',wtm:'WTM',hobonichi:'Hobonichi',booknook:'Book Nook',bodycompass:'Body Compass',projectmanager:'Project Manager',nikkiscloset:'Vesti'};
 const key='toolbox.agenda.1';
 let prefs={feeds:[],off:[]}, busy=false,last=0;
 const lists=new Map(), status=q('#agStatus');
 const today=()=>new Date().toLocaleDateString('sv-SE');
 q('#agDate').value=today();
 function load(){
   try{prefs=JSON.parse(safeGet(key))||{feeds:[],off:[]}}catch{}
 }
 load();
 const save=()=>safeSet(key,JSON.stringify(prefs));
 const enabled=k=>apps[k]&&!prefs.off.includes(k);
 function node(parent,tag,text){
   const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
 }
 function all(){
   const data=new Map();
   for(const f of prefs.feeds)for(const e of lists.get(f.id)||[])data.set(JSON.stringify([e.d,e.s,e.e,e.t]),e);
   return Array.from(data.values()).sort((a,b)=>(a.d+a.s).localeCompare(b.d+b.s));
 }
 function send(){
   const events=all();
   for(const panel of document.querySelectorAll('.app-panel')){
     const card=cardForId(panel.dataset.appId),frame=panel.querySelector('iframe');
     if(!card||!frame)continue;
     const k=appKey(card);
     if(!['daybook','bloom','brief'].includes(k)||new URL(frame.src).origin!==location.origin)continue;
     frame.contentWindow.postMessage({type:'toolbox-agenda',events:enabled(k)?events:[]},location.origin);
   }
 }
 function button(){
   const panel=document.querySelector('.app-panel:not([hidden])'),card=panel&&cardForId(panel.dataset.appId);
   document.getElementById('calendarTab').hidden=!(card&&enabled(appKey(card)));
 }
 function draw(){
   const src=q('#agSources'),list=q('#agList'),start=q('#agDate').value||today();
   src.replaceChildren();list.replaceChildren();
   for(const f of prefs.feeds){
     const row=node(src,'header','');
     node(row,'span',f.name+(f.error?' · '+f.error:''));
     const remove=node(row,'button','Remove');
     remove.disabled=busy;
     remove.onclick=()=>disconnect(f);
   }
   const entries=all().filter(e=>e.d>=start).slice(0,80);
   if(!entries.length)node(list,'p',prefs.feeds.length?'No events to show for this period.':'Add a calendar to see your schedule.');
   let day='';
   for(const e of entries){
     if(e.d!==day){day=e.d;node(list,'h3',new Date(day+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric',year:'numeric'}))}
     const row=node(list,'article','');
     const format=t=>new Date(day+'T'+t).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
     node(row,'small',e.s?format(e.s)+(e.e?' – '+format(e.e):''):'All day');
     node(row,'span',e.t);
   }
   q('#agSync').disabled=busy||!prefs.feeds.length;
   q('button[type=submit]').disabled=busy;
   button();
 }
 function display(){
   q('#agSetup').open=!prefs.feeds.length;
   q('#agApps').replaceChildren();
   for(const [k,label] of Object.entries(apps)){
     const wrap=node(q('#agApps'),'label',''),check=node(wrap,'input','');
     check.type='checkbox';check.checked=enabled(k);wrap.append(label);
     check.onchange=()=>{prefs.off=check.checked?prefs.off.filter(x=>x!==k):[...prefs.off,k];save();send();button()};
   }
   draw();box.showModal();
   if(!last||Date.now()-last>=300000)refresh();
 }
 function parse(text){
   return new Promise((resolve,reject)=>{
     const w=new Worker('/agenda-worker.js',{type:'module'});
     const timer=setTimeout(()=>finish(null),18000);
     function finish(rows){clearTimeout(timer);w.terminate();rows?resolve(rows):reject(Error('Could not read this calendar.'))}
     w.onmessage=e=>finish(e.data);w.onerror=e=>{e.preventDefault();finish(null)};
     w.postMessage({text});
   });
 }
 async function request(op,id,url){
   const r=await fetch('/api/agenda',{method:'POST',headers:{'Content-Type':'application/json','X-Toolbox':'agenda'},cache:'no-store',body:JSON.stringify({op,id,url})});
   if(!r.ok)throw Error(({401:'Reconnect this calendar.',413:'Calendar exceeds 3.5 MB.',400:'Check the Google iCal link.',422:'Google could not open this calendar.'})[r.status]||'Unable to refresh. Try again.');
   if(op!=='remove')return parse(await r.text());
 }
 async function refresh(){
   if(busy||!prefs.feeds.length||!isLauncher()||document.hidden)return;
   busy=true;draw();status.textContent='Refreshing…';
   for(const f of prefs.feeds){
     try{lists.set(f.id,await request('read',f.id));delete f.error}
     catch(e){f.error=e.message;lists.delete(f.id)}
   }
   last=Date.now();busy=false;
   status.textContent=prefs.feeds.some(f=>f.error)?'Some calendars need attention.':'Updated '+new Date().toLocaleTimeString()+' · Every 5 minutes while open';
   draw();send();
 }
 async function disconnect(f){
   if(busy||!confirm('Disconnect this calendar from Toolbox on this browser? Google events will stay intact.'))return;
   busy=true;
   try{await request('remove',f.id);lists.delete(f.id);prefs.feeds=prefs.feeds.filter(x=>x.id!==f.id);save();status.textContent='Disconnected';send()}
   catch{status.textContent='Could not disconnect. Try again online.'}
   busy=false;draw();
 }
 q('#agForm').onsubmit=async e=>{
   e.preventDefault();if(busy)return;
   if(prefs.feeds.length>=8){status.textContent='Up to eight calendars per browser.';return}
   const form=e.currentTarget,id=crypto.randomUUID().replaceAll('-','').slice(0,24);
   const name=form.elements.label.value.trim()||'Calendar',url=form.elements.address.value.trim();
   form.elements.address.value='';busy=true;draw();status.textContent='Checking Google Calendar…';
   try{
     const rows=await request('add',id,url);
     lists.set(id,rows);prefs.feeds.push({name,id});save();
     q('#agSetup').open=false;form.reset();last=Date.now();
     status.textContent='Connected · Updates every 5 minutes while open';send();
   }catch(err){status.textContent=err.message;await request('remove',id).catch(()=>{})}
   busy=false;draw();
 };
 q('#agSync').onclick=refresh;q('#agClose').onclick=()=>box.close();
 box.onclose=()=>q('#agForm').reset();
 q('#agDate').onchange=draw;
 document.getElementById('calendarHome').onclick=display;
 document.getElementById('calendarTab').onclick=display;
 addEventListener('message',e=>{
   if(e.origin===location.origin&&e.data?.type==='studio-open'&&['recall','vision','brief','watch','reach','folio','words'].includes(e.data.app)&&Array.from(document.querySelectorAll('.app-panel iframe')).some(f=>f.contentWindow===e.source&&new URL(f.src).pathname==='/studio/')){
     const card=document.querySelector('.card.'+e.data.app);if(card)openApp(card);return
   }
   if(e.origin===location.origin&&e.data?.type==='agenda-ready'&&Array.from(document.querySelectorAll('.app-panel iframe')).some(f=>f.contentWindow===e.source))send();
 });
 addEventListener('storage',e=>{if(e.key===key){load();lists.clear();draw();send();refresh()}});
 window.agendaTabChanged=button;
 addEventListener("toolbox-launcher",()=>{if(!last)refresh()});
 setInterval(refresh,300000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 addEventListener('focus',()=>{if(Date.now()-last>60000)refresh()});
 addEventListener('DOMContentLoaded',()=>{button();refresh();if(isLauncher()&&location.hash==='#calendar')display()});
})();
