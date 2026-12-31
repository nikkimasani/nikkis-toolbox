const CACHE='toolbox-portfolio-v37-fde';
const marks=[
  '/little-hours/logo.svg',
  '/reading-room/favicon.svg',
  "/marks/bloom.svg",
  "/marks/agvisualizer.svg",
  "/marks/bayareaeats.svg",
  "/marks/bodycompass.svg",
  "/marks/booknook.svg",
  "/marks/careerarsenal.svg",
  "/marks/craftclub.svg",
  "/marks/casa.svg",
  "/marks/daybook.svg",
  "/marks/downtowneats.svg",
  "/marks/drawyourfont.svg",
  "/marks/fde.svg",
  "/marks/focusnook.svg",
  "/marks/gameparlor.svg",
  "/marks/hobonichi.svg",
  "/marks/makeitpretty.svg",
  "/marks/meetingnotes.svg",
  "/marks/nikkiscloset.svg",
  "/marks/ocode.svg",
  "/marks/opendesign.svg",
  "/marks/penecho.png",
  "/marks/picommand.svg",
  "/marks/pipkin.svg",
  "/marks/pluggedin.svg",
  "/marks/pmcopilot.svg",
  "/marks/pmp.svg",
  "/marks/pocketbook.svg",
  "/marks/projectmanager.svg",
  "/marks/slaterun.svg",
  "/marks/statvault.svg",
  "/marks/stovecard.svg",
  "/marks/streamvault.svg",
  "/marks/tapstudio.png",
  "/marks/tradelab.svg",
  "/marks/vibecoach.svg",
  "/marks/whichride.svg",
  "/marks/workbench.svg",
  "/marks/worldmonitor.svg",
  "/marks/wtm.svg"
];
const assets=new Set([...marks,'/studio/recall.svg','/studio/recall.webmanifest','/studio/vision.svg','/studio/vision.webmanifest','/studio/words.svg','/studio/words.webmanifest','/studio/brief.svg','/studio/brief.webmanifest','/studio/watch.svg','/studio/watch.webmanifest','/studio/reach.svg','/studio/reach.webmanifest','/studio/folio.svg','/studio/folio.webmanifest','/studio/','/studio/studio.js','/studio/studio.css','/agenda.js','/agenda-worker.js','/ical.min.js','/manifest.json','/icon-192.svg','/icon-512.svg','/icon-maskable.svg']);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.add(new Request('/index.html',{cache:'reload'}));
  await Promise.allSettled([...assets].map(path=>cache.add(new Request(path,{cache:'reload'}))));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()){
    if(key.startsWith('toolbox-portfolio-')&&key!==CACHE)await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('message',event=>{
  if(event.data?.type==='SKIP_WAITING')self.skipWaiting();
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  const url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==location.origin)return;
  // Leave Recapp, API responses and other apps to their own handlers.
  const home=url.pathname==='/'||url.pathname==='/index.html';
  const registry=url.pathname==='/cloudflare-apps.js';
  if(!home&&!registry&&!assets.has(url.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const key=url.pathname==='/studio/'?'/studio/':home?'/index.html':req;
    const saved=await cache.match(key);
    if(saved&&!home&&!registry&&!url.pathname.startsWith('/studio/'))return saved;
    try{
      const response=await fetch(url.href,{cache:'no-store',credentials:'same-origin'});
      if(!response.ok)return response.status>=500&&saved?saved:response;
      if(!response.redirected&&(!home||response.headers.get('content-type')?.includes('text/html'))){
        await cache.put(key,response.clone()).catch(()=>{});
      }
      return response;
    }catch{
      return saved||await cache.match(key,{ignoreSearch:true})||new Response('Connect to load this resource.',{status:503});
    }
  })());
});
