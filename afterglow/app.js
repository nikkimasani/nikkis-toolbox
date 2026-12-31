const $=id=>document.getElementById(id),paths={
bookmark:'M6 3H18V21L12 17L6 21Z',star:'M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3M19 2V8M16 5H22',
pin:'M19 10Q19 15 12 22Q5 15 5 10A7 7 0 1 1 19 10 M15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10',
date:'M3 5H21V21H3ZM7 3V7M17 3V7M3 10H21',
clock:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 6V12L16 14',
cash:'M2 5H22V19H2ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12M6 12H6.1M18 12H18.1',
down:'M6 9L12 15L18 9',shuffle:'M3 6H6C12 6 12 18 18 18H21M3 18H6Q9 18 10 15M14 9Q15 6 18 6H21M18 3L21 6L18 9M18 15L21 18L18 21',close:'M5 5L19 19M5 19L19 5'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
const areas=['All Houston','Downtown','EaDo','Montrose','Midtown','Museum District','Rice Village','Heights','Washington / River Oaks','East End','Southeast','CityCentre','Memorial','Upper Kirby','Northwest','Clear Lake','Sugar Land','The Woodlands','NRG','Galleria','West University','Third Ward','West End'],today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Chicago'}).format(new Date()),fmt=d=>new Date(d+'T12:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}),time=t=>((Math.floor(t/60)%12)||12)+':'+String(t%60).padStart(2,'0')+(t%1440>=720?' PM':' AM')
$('spark').innerHTML=icon('star')
$('random').innerHTML=icon('shuffle')+'Surprise me'
$('library').innerHTML=icon('bookmark')+'Saved plans'
function field(id,key,label,opts,initial=0){
return '<label class=field>'+icon(key)+'<span id="'+id+'Label"></span>'+(opts?'<select id="'+id+'" aria-label="'+label+'">'+opts.map((v,i)=>'<option '+(initial===i?'selected':'')+'>'+v+'</option>').join('')+'</select>':'<input type=date aria-label="Outing date" id=day min="'+today()+'" value="'+today()+'">')+icon('down')+'</label>'}
$('fields').innerHTML=field('area','pin','Neighborhood',areas)+field('day','date')+field('start','clock','Start time',Array.from({length:23},(_,i)=>time(600+i*30)),16)+field('budget','cash','Budget per person',['Any budget','Up to $40','Up to $75','Up to $120'])+'<button class=cta>Plan my outing '+icon('star')+'</button>'
function labels(){for(let id of ['area','day','start','budget'])$(id+'Label').textContent=id==='day'?(!$('day').value?'Pick date':$('day').value===today()?'Today':fmt($('day').value)):$(id).value}
document.querySelector('form').onchange=labels;labels()
const themes=[['Date night','Pasta, a stroll and a nightcap','romantic pasta walk wine'],['Live & loud','Dinner, live music and drinks','live music concert drinks'],['Skyline sips','Downtown bites and rooftop views','downtown views rooftop cocktails']]
$('cards').innerHTML=themes.map(([title,sub],i)=>'<button class=card style="--img:url(photo'+i+'.webp)" onclick="inspire('+i+')"><h3>'+title+'</h3><span>'+sub+'</span></button>').join('')
function inspire(i){$('mood').value=themes[i][2];plan(themes[i][0])}
function surprise(){let choices=[...themes,['Game night','','burgers sports beer'],['Something sweet','','pizza coffee dessert'],['Patio hopping','','patio tacos outdoor']];let c=choices[Math.floor(Math.random()*choices.length)];$('mood').value=c[2];plan(c[0],true)}
const venues=[]
function add(id,area,slots,name,price,tags,detail){venues.push({id,area,slots,name,price,tags,detail,addr:listings[id][0],hours:listings[id][1]})}
add(27,1,'0','POST Market',18,'food hall casual cheap international pizza','Pick a counter at the food hall on Franklin Street.')
add(1,1,'1','POST Skylawn',0,'walk views skyline rooftop outdoor romantic','Walk the rooftop park for skyline views. Check access and special events.')
add(2,1,'1','Discovery Green',0,'park romantic walk outdoor quiet chill art free','Stroll by Kinder Lake and look for public art.')
add(3,1,'1','House of Blues',40,'concert live music dancing rock','Look up the show and door time before booking dinner.')
add(5,1,'012','Flying Saucer',16,'beer casual pub sports burgers','Explore the draft list or grab pub food on Main Street.')
add(6,1,'12','La Carafe',12,'romantic wine quiet drinks cozy','Settle into a candlelit wine bar by Market Square.')
add(7,1,'12','Z on 23',20,'views rooftop cocktails skyline drinks romantic','Take in downtown from the rooftop at Le Méridien.')
add(8,1,'0','MKT Bar',24,'casual mediterranean dinner','Share Mediterranean plates near Discovery Green.')
add(9,1,'0','Pappas Bros. Steakhouse',85,'steak romantic fancy upscale date','Book a table for a steak dinner downtown.')
add(10,2,'1','The Secret Group',22,'comedy live music dancing show','Check the comedy and concert calendar for a matching show.')
add(11,2,'0','Rodeo Goat',19,'burgers casual patio cheap','Try a specialty burger with fries.')
add(12,2,'12','Truck Yard',13,'patio outdoor live music beer drinks casual','Hang out in the beer garden. Check the live lineup.')
add(13,2,'12','Pitch 25',14,'sports game soccer beer patio','Catch a match or check out the indoor soccer pitch.')
add(14,2,'0','Tiny Champions',34,'pasta italian romantic pizza date','Split a pizza and a pasta dish on McKinney Street.')
add(28,2,'12',"Little Woodrow’s EaDo",12,'sports games patio beer drinks','Watch a game on the patio near the stadiums.')
add(29,2,'0',"Nancy’s Hustle",50,'romantic fancy date bistro wine','Reserve a table for shared bistro plates.')
add(15,3,'12','Anvil',18,'cocktails drinks date romantic','Choose a classic cocktail on Westheimer.')
add(16,3,'12','Agora',7,'coffee tea dessert quiet chill cozy sober','Unwind over coffee in a two-story café.')
add(17,3,'1','AvantGarden',15,'live music dance poetry art patio show','Check the evening program at this historic house.')
add(18,3,'0','Niko Niko’s',18,'greek cheap casual mediterranean','Grab a gyro or a Greek platter.')
add(19,3,'0','The Pit Room',24,'bbq barbecue tacos casual','Start with Texas barbecue before the popular cuts sell out.')
add(25,3,'12','Jeni’s Splendid Ice Creams',8,'dessert sweet ice cream sober','Pick a scoop or two on Westheimer.')
add(26,3,'01','Brasil',17,'coffee patio quiet chill pizza casual sober','Grab a bite or linger on the café patio.')
add(20,4,'12','Axelrad',12,'patio beer outdoor chill live music drinks','Find a hammock in the garden and check the event schedule.')
add(21,4,'0','Luigi’s Pizzeria',15,'cheap italian pizza casual','Share a pizza next to Axelrad.')
add(22,4,'1','The Continental Club',25,'live music concert dance rock blues','Check tickets and set times for the Main Street stage.')
add(23,4,'0','Winnie’s',22,'sandwiches casual oysters','Start on Main Street with a po’boy.')
add(24,4,'12','Double Trouble',14,'coffee cocktails drinks chill','Choose coffee or a cocktail by the rail stop.')

let current,plans=[]
try{plans=JSON.parse(localStorage.getItem('ag-nights')||'[]')}catch{}
function show(title,html){$('modal').innerHTML='<div class="row top"><h2 id=heading>'+title+'</h2><button aria-label="Close" onclick="modal.close()">'+icon('close')+'</button></div>'+html;if(!$('modal').open)$('modal').showModal();$('modal').scrollTop=0}
const loc=v=>encodeURIComponent((v.event?'':v.name+', ')+v.addr+(v.area===16||v.area===17?', TX':', Houston TX')),maps=v=>'https://www.google.com/maps/search/?api=1&query='+loc(v)
function persist(next){try{localStorage.setItem('ag-nights',JSON.stringify(next));plans=next;return true}catch{alert('Storage unavailable. Use Share to keep a copy.');return false}}
function save(){let p=structuredClone(current);p.extras=p.ids.map(venue).filter(x=>x.event);if(persist([p,...plans.filter(x=>x.d!==p.d||x.t!==p.t||String(x.ids)!==String(p.ids))]))$('note').textContent='Saved in this browser.'}
function saved(){show('Saved plans','<p class=muted>'+(plans.length?'Saved in this browser.':'Build an outing and tap Save plan to keep it here.')+'</p>'+plans.map((p,i)=>'<div class="row saved"><button onclick="current=structuredClone(plans['+i+']);render()">'+fmt(p.d)+' · '+time(p.t)+'<small>'+p.ids.map(id=>escapeText(venue(id).name)).join(' · ')+'</small></button><button onclick="removePlan('+i+')">Delete</button></div>').join(''))}
function removePlan(i){if(confirm('Delete this saved plan?')&&persist(plans.filter((_,j)=>j!==i)))saved()}
async function share(){let p=current,text='Houston · '+p.d+' · ~$'+total(p)+' each\n'+p.ids.map((id,i)=>time(stopTime(p,i))+' '+venue(id).name+' · '+venue(id).addr).join('\n')+'\n'+document.querySelector('.actions a').href
try{if(navigator.share)return await navigator.share({text});await navigator.clipboard.writeText(text);$('note').textContent='Itinerary copied.'}catch(e){if(e.name!=='AbortError')prompt('Copy your itinerary',text)}}
const escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const centers=[null,[29.758,-95.365],[29.75,-95.347],[29.745,-95.393],[29.74,-95.376],[29.722,-95.388],[29.716,-95.415],[29.794,-95.399],[29.76,-95.412],[29.746,-95.319],[29.666,-95.269],[29.78,-95.561],[29.765,-95.45],[29.734,-95.426],[29.838,-95.489],[29.55,-95.1],[29.6,-95.62],[30.16,-95.46],[29.686,-95.41],[29.74,-95.46],[29.702,-95.433],[29.726,-95.35],[29.782,-95.431]]
const miles=(a,b)=>Math.hypot((a[0]-b[0])*69,(a[1]-b[1])*60)
function nearest(pt){let n=1;for(let i=2;i<centers.length;i++)if(miles(pt,centers[i])<miles(pt,centers[n]))n=i;return n}
const clean=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'')
for(let v of venues){
v.cat=v.slots.includes('0')?'Food':v.id===1||v.id===2?'Outdoors':[3,10,17,22].includes(v.id)?'Shows':v.id===13?'Sports':'Drinks'
v.source=v.id===3?'WTM':'Afterglow';v.pt=centers[v.area];v.bar=[3,5,6,7,10,12,13,15,17,20,22,28].includes(v.id)
}
for(let [id,name,addr,area,price,cat,detail,hours] of attractions){
let tags=(cat+' '+detail+' '+name+' '+(cat==='Games'?'activity activities fun friends':'')).toLowerCase()
venues.push({id,name,addr,area,pt:centers[area],price,cat,detail,tags,hours,slots:'1',source:id>=200?'WTM':'Houston guide',ticket:['Shows','Sports'].includes(cat)})
}
const names=new Set(venues.map(v=>clean(v.name)))
for(let [key,name,addr,lat,lon,cost,tags,raw] of dining){
if(names.has(clean(name)))continue
names.add(clean(name))
let pt=[lat,lon],area=nearest(pt),sweet=/coffee|dessert|ice cream|cafe|bakery|tea house/.test(tags),bar=/\b(bar|brewery|cocktails|pub|wine)\b/.test(tags)&&!sweet,meal=/dinner|lunch/.test(tags),late=/late night/.test(tags)
let slots=(meal?'0':'')+(sweet||bar||late?'2':'');if(!slots)continue
let price=(sweet?[9,8,12,16,20]:bar?[15,12,17,22,30]:[25,15,26,45,80])[cost]||25
venues.push({id:1000000+Number(key),name,addr,pt,area,price,cat:sweet?'Cafés':bar?'Drinks':'Food',tags:tags+' '+(sweet?' coffee dessert sweet':'')+(bar?' drinks':'')+(price<18?' cheap':''),detail:tags.split(/ lunch| dinner| breakfast| late night/)[0].replace(/^./,s=>s.toUpperCase()),slots,source:'Inner Loop Eats',schedule:raw?parseHours(raw):null,bar,meal})
}
const index=new Map(venues.map(v=>[v.id,v])),venue=id=>index.get(id),total=p=>p.ids.reduce((a,id)=>a+venue(id).price,0)
function addEvent(v){if(index.has(v.id))return;index.set(v.id,v);venues.push(v)}
plans.forEach(p=>p.extras?.forEach(addEvent))
for(let [date,at,team] of rockets)addEvent({...venue(206),id:'nba'+date,event:true,date,at,name:'Rockets vs. '+team,detail:'Toyota Center · Verify tipoff and tickets with the team.',url:'https://www.nba.com/rockets/schedule',tags:'sports rockets nba basketball game'})
const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
function fits(v,d,t,duration){
if(v.event)return d===v.date&&v.at===t
let dow=new Date(d+'T12:00').getDay()
if(v.schedule)return v.schedule.always||v.schedule.rules.some(r=>!r.closed&&r.days.includes(dow)&&r.start<=t&&t+duration<=r.end)
if(v.hours)return v.hours.split(', ').some(s=>{if(!s.startsWith(days[dow]))return false;let [a,b,c,e]=s.match(/\d+/g).map(Number),from=a*60+b,to=c*60+e;return t>=from&&t+duration<=to+(to<=from?1440:0)})
if(v.cat==='Museum')return t>=600&&t+duration<=1020
if(v.meal&&t<960&&!v.tags.includes('lunch'))return false
if(v.meal&&t>=960&&!v.tags.includes('dinner')&&!v.tags.includes('late night')&&v.cat==='Food')return false
return t<1260||/late night|drinks/.test(v.tags)
}
const stopTime=(p,i)=>p.times?.[i]??p.t+90*i
const allowed=(v,p)=>!p.sober||!v.bar
const known=v=>v.event||v.hours||v.schedule
const getCap=()=>[999,40,75,120][$('budget').selectedIndex]
const selectedDate=()=>$('day').value||today()
function plan(title='Your Houston outing',random=false,pin=null){
if(!$('day').reportValidity())return;let d=selectedDate(),t=600+30*$('start').selectedIndex,cap=getCap(),q=pin?'':$('mood').value.toLowerCase(),area=$('area').selectedIndex||Math.max(0,areas.findIndex(a=>q.includes(a.toLowerCase())))
if(pin&&area!==pin.area)area=0
let sober=/sober|no (alcohol|bars|drinks)|alcohol.free|non.alcohol|without alcohol|family|kids/.test(q)
if(/budget|cheap/.test(q)&&cap===999)cap=40
if(pin?.event){d=pin.date;t=pin.at-105}
let early=pin&&['Museum','Outdoors','Arts'].includes(pin.cat)&&pin.hours&&!fits(pin,d,t+105,85)||pin?.cat==='Museum'||(!pin&&/museum|gallery|galleries|zoo/.test(q))
if(early&&t>=930)t=780
let first=(t<930||early)&&!pin?.event
let roles=first?[1,0,2]:[0,1,2],times=first?[t,t+130,t+235]:[t,t+105,t+(pin?.event?300:220)],durations=first?[95,65,35]:[70,85,40]
let opts={d,t,area,cap,sober,times,roles,durations,title}
let words=q.match(/[a-z]+/g)||[]
for(let [re,k] of [[/date|romance/,'romantic'],[/rooftop|skyline/,'views'],[/band|jazz/,'music'],[/galleries|gallery/,'art'],[/activities|activity/,'games'],[/museum/,'museum'],[/football|basketball|soccer/,'sports']])if(re.test(q))words.push(k)
if(pin&&pin.at&&pin.at>=1260){times[2]=pin.at+155}let anchor=pin?.slots.includes('1')?1:pin?.slots.includes('0')?0:2
function rank(v){let str=v.tags+' '+v.name.toLowerCase(),score=known(v)?3:0
for(let w of words)if(w.length>=3&&!['and','with','for','the','some','then','want','night','dinner'].includes(w)&&str.includes(w))score+=10
if(random)score+=Math.random()*10; if(early&&v.cat==='Museum')score+=8
if(v.ticket&&!/music|concert|sports|show|theater|game/.test(q))score-=6
if(pin)score-=miles(pin.pt,v.pt)*2
if(v.slots==='0'&&t<880&&/steak|dinner/.test(v.tags)&&!v.tags.includes('lunch'))score-=2; if(!q&&!pin&&!random&&[27,2,7].includes(v.id))score+=6
return score}
let pools=roles.map((role,i)=>{
let fixed=pin&&role===anchor
return (fixed?[pin]:venues).filter(v=>v.slots.includes(role)&&(!v.event||fixed)&&(!area||v.area===area)&&allowed(v,opts)&&fits(v,d,times[i],durations[i])&&v.price<=cap)
.map(v=>({v,score:rank(v)})).sort((a,b)=>b.score-a.score).slice(0,55)})
let best=-Infinity,result
for(let a of pools[0])for(let b of pools[1]){
if(a.v===b.v||a.v.price+b.v.price>cap)continue
let ab=miles(a.v.pt,b.v.pt);if(ab>8)continue
for(let c of pools[2]){
if(c.v===a.v||c.v===b.v||a.v.price+b.v.price+c.v.price>cap)continue
let bc=miles(b.v.pt,c.v.pt);if(bc>8)continue;let score=a.score+b.score+c.score-1.8*(ab+bc)
if(score>best){result=[a.v,b.v,c.v];best=score}
}}
if(!result)return show('No matching outing','<p>Try a different date, time, area or budget. The planner needs three nearby stops. Some outlying destinations have limited dining coverage. Museum outings default to 1 PM when you start in the evening.</p>'+(pin?'<a class=outline target=_blank rel=noopener href="'+maps(pin)+'">View '+escapeText(pin.name)+' on Maps</a>':'')+'<button class="cta actions" onclick="modal.close()">Edit preferences</button>')
current={...opts,ids:result.map(v=>v.id)};render()
}
document.querySelector('form').onsubmit=e=>{e.preventDefault();plan()}
$('day').onclick=function(){try{this.showPicker()}catch{}}
function render(){
let p=current,vs=p.ids.map(venue),route='https://www.google.com/maps/dir/?api=1&origin='+loc(vs[0])+'&waypoints='+loc(vs[1])+'&destination='+loc(vs[2])
let note=p.t!==600+30*$('start').selectedIndex?'Start adjusted to '+time(p.t)+' for the selected activity. ':''
if(vs.some((v,i)=>i&&miles(v.pt,vs[i-1].pt)>6))note+='Long transfer. Check driving time before booking.'
show(escapeText(p.title),'<p class=muted>'+fmt(p.d)+' · About $'+total(p)+' per person · '+[...new Set(vs.map(v=>areas[v.area]))].join(' + ')+'</p>'+(note?'<p class=hint>'+note+'</p>':'')+vs.map((v,i)=>'<section class=stop><div class=row><span class=time>'+time(stopTime(p,i))+' · '+[(stopTime(p,i)<960?'Lunch':'Dinner'),'Activity','Last stop'][p.roles?.[i]??i]+' · $'+v.price+'</span><button class=outline onclick="swap('+i+')">'+icon('shuffle')+' Swap</button></div><h3>'+escapeText(v.name)+'</h3><span class=source>'+v.source+(v.ticket?' · Check tickets and schedule':!known(v)?' · Hours unconfirmed':'')+'</span><p>'+escapeText(v.detail)+'</p><a style="justify-content:flex-start" target=_blank rel=noopener href="'+maps(v)+'">'+icon('pin')+escapeText(v.addr)+' · '+areas[v.area]+'</a>'+(v.url?'<a class=outline target=_blank rel=noopener href="'+escapeText(v.url)+'">Event details</a>':'')+'</section>').join('')+'<div class="row actions"><button class=cta onclick="save()">'+icon('bookmark')+'Save plan</button><a class=outline target=_blank rel=noopener href="'+route+'">Map route</a><button class=outline onclick="share()">Share</button></div><p id=note role=status></p><small>Suggested Houston times. Confirm hours, travel, age limits and tickets. Prices are planning estimates before tax, tips and rides. No reservations made.</small>')
}
Object.assign(paths,{museum:'M2 9L12 3L22 9ZM5 12V18M12 12V18M19 12V18M2 21H22',games:'M8 5H16Q20 5 21 12L22 18Q21 22 16 16H8Q3 22 2 18L3 12Q4 5 8 5ZM6 11H10M8 9V13M15 12H15.1M18 10H18.1',music:'M9 17V5L20 3V15M9 17a3 3 0 1 1-3-3H9M20 15a3 3 0 1 1-3-3H20',food:'M4 3V9Q4 12 7 12T10 9V3M7 3V21M19 21V3Q14 6 15 14H19',tree:'M12 2L5 11H8L3 18H21L16 11H19ZM12 18V22'})
const filters=[['All places','pin','All'],['Museums','museum','Museum'],['Games','games','Games'],['Outdoors','tree','Outdoors'],['Shows','music','Shows'],['Dining','food','Dining'],['WTM events','date','Events']]
$('browse').innerHTML=filters.map(([label,key,cat])=>'<button onclick="explore(\''+cat+'\')">'+icon(key)+label+'</button>').join('')
let liveState='Showing saved WTM dates. Confirm with the venue.',results=[],browseMode=null
function swap(i){explore('All',i)}
function explore(cat='All',i=null){
browseMode=i
let swapMode=i!==null
let categories=['All','Museum','Arts','Games','Outdoors','Shows','Sports','Dining','Food','Cafés','Drinks','WTM','Events']
show(swapMode?'Change a stop':'Explore Houston','<p class=muted>'+(swapMode?'Alternatives that fit this slot and budget.':'Pick a place to build a three-stop plan around it. Choose an earlier time for daytime attractions.')+'</p><input type=search class=filter id=lookup placeholder="Search places, cuisines or activities" aria-label="Search destinations"><div class=filters><select class=filter aria-label="Destination type" id=kind>'+categories.map(k=>'<option '+(cat===k?'selected':'')+'>'+k+'</option>').join('')+'</select><select class=filter aria-label="Filter by area" id=zone>'+areas.map((a,n)=>'<option '+(n===(swapMode?current.area:$('area').selectedIndex)?'selected':'')+'>'+a+'</option>').join('')+'</select></div>'+(swapMode?'<button class=outline onclick="render()">Keep current stop</button>':'')+'<label id=dayFilter class=hint><input id=onlyDay type=checkbox> Events on '+fmt(selectedDate())+' only</label><p id=message class=hint></p><div id=choices></div>')
for(let id of ['lookup','zone','kind','onlyDay'])$(id).oninput=filterPlaces
filterPlaces()
}
function filterPlaces(){
let dayNow=today(),cat=$('kind').value,area=$('zone').selectedIndex,terms=$('lookup').value.toLowerCase().trim().split(/\s+/),i=browseMode,p=current,swapMode=i!==null
$('dayFilter').style.display=cat==='Events'?'block':'none';if(cat!=='Events')$('onlyDay').checked=false;results=venues.filter(v=>{
if(area&&area!==v.area||v.event&&(v.date<dayNow||($('onlyDay').checked&&v.date!==selectedDate())))return false
if(cat==='Dining'?v.source!=='Inner Loop Eats'&&!['Food','Drinks','Cafés'].includes(v.cat):cat==='Events'?!v.event:cat==='WTM'?v.source!=='WTM':cat!=='All'&&cat!==v.cat)return false
if(swapMode&&((p.area&&v.area!==p.area)||p.ids.some((id,n)=>Math.abs(n-i)===1&&miles(venue(id).pt,v.pt)>8)||!v.slots.includes(p.roles?.[i]??i)||p.ids.includes(v.id)||!allowed(v,p)||total(p)-venue(p.ids[i]).price+v.price>p.cap||!fits(v,p.d,stopTime(p,i),p.durations?.[i]||60)))return false
return terms.every(w=>(v.name+' '+v.tags+' '+v.addr+' '+areas[v.area]+' '+v.source+' '+(v.date||'')).toLowerCase().includes(w))
})
if(swapMode)results.sort((a,b)=>miles(a.pt,venue(p.ids[i]).pt)-miles(b.pt,venue(p.ids[i]).pt))
else if(cat==='Events'||cat==='WTM')results.sort((a,b)=>String(a.date||'9999').localeCompare(b.date||'9999')||a.at-b.at)
$('message').textContent=results.length+' matches · '+(cat==='Events'||cat==='WTM'?liveState:'Areas are approximate. Prices are estimates per person.')
$('choices').innerHTML='';more(0)
}
function more(start){
$('more')?.remove()
$('choices').insertAdjacentHTML('beforeend',results.slice(start,start+30).map((v,k)=>'<button class=pick onclick="pick('+(start+k)+')">'+escapeText(v.name)+' · $'+v.price+'<span>'+(v.event?fmt(v.date)+' '+time(v.at)+' · ':'')+v.source+' · '+areas[v.area]+' · '+v.cat+'</span><small>'+escapeText(v.addr)+' · '+escapeText(v.detail)+(known(v)?'':' · Check hours')+'</small></button>').join('')+(results.length>start+30?'<button class=outline id=more onclick="more('+(start+30)+')">Show more</button>':''))
}
function pick(k){let v=results[k];if(browseMode===null)return plan(v.name,false,v);current.ids[browseMode]=v.id;render()}
async function events(){
const offline=()=>loadEvents(calendarSnapshot.map(([title,venue,date,lat,lng,address,url,priceMin,category])=>({title,venue,date,lat,lng,address,url,priceMin,category})),false)
if(location.protocol!=='https:'||location.hostname.endsWith('.invalid')||location.hostname.endsWith('.chatgpt.site'))return offline()
try{
let res=await fetch('/afterglow/events-feed',{signal:AbortSignal.timeout(16000)})
if(!res.ok)throw Error()
let rows=(await res.json()).events
if(!rows?.length)return offline()
loadEvents(rows,true)
}catch{offline()}
}
function loadEvents(rows,online){
const dateFmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Chicago'}),clockFmt=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Chicago',hour:'2-digit',minute:'2-digit'}),now=today()
let added=0,seen=new Set()
const lookup=new Map(venues.filter(v=>!v.event).map(v=>[clean(v.name),v]))
for(let e of rows){
if(typeof e.title!=='string'||typeof e.venue!=='string'||!e.title||/sold out|canceled|cancelled|postponed/i.test(e.title)||!e.venue||e.timeTba||!e.date||!Number.isFinite(Date.parse(e.date)))continue
let when=new Date(e.date),date=dateFmt.format(when)
let [h,m]=clockFmt.format(when).split(':').map(Number)
if(date<now||h<11||h>21||!e.url||!/^https:\/\//i.test(e.url))continue
let pt=[Number(e.lat),Number(e.lng)],place=lookup.get(clean(e.venue))
if(!(pt[0]>29.5&&pt[0]<30.25&&pt[1]>-95.75&&pt[1]<-95.07)){if(!place)continue;pt=place.pt}
let id='wtm'+date+clean(e.title)
if(seen.has(id)||e.venue.includes('Toyota Center')&&/rockets/i.test(e.title)&&rockets.some(r=>r[0]===date))continue
seen.add(id)
let price=Number(e.priceMin??e.price??NaN)
addEvent({id,event:true,date,at:h*60+m,area:nearest(pt),pt,name:String(e.title).slice(0,110),cat:/sport/i.test(e.category)?'Sports':'Shows',price:Number.isFinite(price)&&price>=0?Math.ceil(price):45,detail:String(e.venue)+' · '+(Number.isFinite(price)?'Check ticket prices.':'Ticket price unknown. Budget allowance only.'),tags:String(e.category||'event').toLowerCase(),slots:'1',source:'WTM',addr:String(e.address||e.venue),ticket:true,url:e.url});added++
}
if(added)liveState=(online?'WTM feed':'WTM snapshot · Dec 31, 2026')+' · Verify tickets.'
if($('kind')&&$('modal').open)filterPlaces()
}
events()
