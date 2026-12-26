// Each subscription lives only in a path-scoped browser cookie. Never log addresses.
async function agenda(request) {
  const headers = {'cache-control':'private, no-store', 'content-type':'text/calendar; charset=utf-8','x-content-type-options':'nosniff'};
  const reply=(status,body='')=>new Response(body,{status,headers});
  if(request.method!=='POST'||request.headers.get('origin')!==new URL(request.url).origin||
    request.headers.get('x-toolbox')!=='agenda')return reply(403);
  let stage='input';
  try {
    const {op,id,url}=await request.json();
    if(!/^[a-f0-9]{24}$/.test(id)||!['add','read','remove'].includes(op))return reply(400);
    const name='__Secure-ntcal'+id;
    function cookie(value,ttl){
      headers['set-cookie']=name+'='+value+'; Path=/api/agenda; HttpOnly; Secure; SameSite=Strict; Max-Age='+ttl;
    }
    if(op==='remove'){cookie('',0);return reply(200)}
    const stored=(request.headers.get('cookie')||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(name+'='));
    const link=op==='add'?url:stored?.slice(name.length+1);
    if(!link)return reply(401);
    const u=new URL(link);
    if(u.origin!=='https://calendar.google.com'||u.username||u.password||u.search||u.hash||
      !/^\/calendar\/ical\/[a-z0-9%_.+@~-]{1,350}\/(private-[a-z0-9_-]{12,160}|public)\/basic\.ics$/i.test(u.pathname))return reply(400);
    stage='fetch';
    const response=await fetch(u.href,{redirect:'manual',headers:{'accept':'text/calendar'}});
    if(response.status>=300&&response.status<400)return reply(422,'redirect');
    if(!response.ok)return reply(422,'google-'+response.status);
    stage='read';
    if(Number(response.headers.get('content-length'))>3500000)return reply(413);
    const body=await response.text();
    if(body.length>3500000)return reply(413);
    stage='validate';
    if(!body.trimStart().startsWith('BEGIN:VCALENDAR'))return reply(422);
    if(op==='add')cookie(u.href,31536000);
    return reply(200,body);
  }catch(e){return reply(stage==='input'?400:502,stage+'-'+(e instanceof TypeError?'type':'failed'))}
}
export const config={runtime:"edge"};
export default agenda;
