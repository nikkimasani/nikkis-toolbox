import ICAL from './ical.min.js';
const pad=x=>String(x).padStart(2,'0');
const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const time=d=>pad(d.getHours())+':'+pad(d.getMinutes());
self.onmessage=({data})=>{
  const cal=new ICAL.Component(ICAL.parse(data.text));
  for(const z of cal.getAllSubcomponents('vtimezone'))ICAL.TimezoneService.register(new ICAL.Timezone(z));
  const now=new Date(), lower=new Date(now.getFullYear(),now.getMonth()-1,1), upper=new Date(now.getFullYear(),now.getMonth()+13,1);
  const rows=[], skip=new Set();
  const events=cal.getAllSubcomponents('vevent');
  // Exceptions are handled separately so moved and cancelled occurrences replace the original.
  for(const c of events){
    const r=c.getFirstPropertyValue('recurrence-id');
    if(r)skip.add(c.getFirstPropertyValue('uid')+'|'+r.toJSDate().getTime());
  }
  let iterations=0;
  for(const c of events){
    if(c.getFirstPropertyValue('status')==='CANCELLED'||!c.hasProperty('dtstart'))continue;
    const ev=new ICAL.Event(c,{exceptions:[]});
    const recurrent=ev.isRecurring()&&!ev.isRecurrenceException();
    const iter=recurrent?ev.iterator():null;
    const duration=ev.duration;
    for(;;){
      if(++iterations>150000)throw Error('Calendar too large');
      const start=recurrent?iter.next():ev.startDate;
      if(!start)break;
      const a=start.toJSDate();
      if(a>=upper)break;
      const end=start.clone();end.addDuration(duration);
      const b=end.toJSDate();
      if((b>lower||a>=lower) && !(recurrent&&skip.has(ev.uid+'|'+a.getTime()))){
        let day=new Date(Math.max(a,lower));
        day.setHours(0,0,0,0);
        do {
          if(rows.length>=10000)throw Error('Too many events');
          rows.push({d:key(day),t:String(ev.summary||'Busy').slice(0,240),
            s:start.isDate?'':key(day)===key(a)?time(a):'00:00',
            e:start.isDate||b<=a?'':key(day)===key(b)?time(b):'23:59'});
          day.setDate(day.getDate()+1);
        }while(day<b&&day<upper);
      }
      if(!recurrent)break;
    }
  }
  self.postMessage(rows);
};
