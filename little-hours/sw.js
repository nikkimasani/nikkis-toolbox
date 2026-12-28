const key='little-hours-shell-v4',files=['./world.js',"./", "./180.png", "./192.png", "./512.png", "./app.js", "./clouds.svg", "./companion.txt", "./credits.txt", "./hills.svg", "./icons.js", "./index.html", "./life.js", "./logo.svg", "./manifest.webmanifest", "./room.js", "./sans.woff2", "./serif.woff2", "./style.css"]
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(key);await Promise.all(files.map(async path=>{const r=await fetch(path,{cache:'reload'});if(r.ok)await cache.put(path,r)}));await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('little-hours-shell-')&&k!==key)await caches.delete(k);await self.clients.claim()})()))
self.addEventListener('fetch',event=>{
 let r=event.request,u=new URL(r.url)
 if(r.method!=='GET'||!u.href.startsWith(self.registration.scope))return
 const p='./'+u.pathname.slice(new URL(self.registration.scope).pathname.length)
 if(!files.includes(p))return
 event.respondWith((async()=>{let c=await caches.open(key);try{let response=await fetch(r);if(response.ok){await c.put(p,response.clone());return response}return await c.match(p)||response}catch{return await c.match(p)||Response.error()}})())
})
