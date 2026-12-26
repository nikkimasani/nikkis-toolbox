// Pretend internet: checks that live features pass through correctly and that saved data survives a restart.
process.on('unhandledRejection', e => { console.log('FAIL', e); process.exit(1) })
process.env.TOOLBOX_TEST = '1'; const http = require('http'), { app } = require('electron'); app.commandLine.appendSwitch('disable-gpu')
const seen = [], srv = http.createServer((q, s) => { s.setHeader('x-vercel-id', 'test'); s.setHeader('cf-ray', 'test'); let b = ''; q.on('data', d => b += d); q.on('end', () => { console.log('GOT', q.method, q.url, b.length); seen.push({ m: q.method, u: q.url, cookie: q.headers.cookie, origin: q.headers.origin, auth: q.headers.authorization, len: b.length })
  if (q.url.includes('/api/stream')) { s.writeHead(200, { 'content-type': 'text/event-stream' }); s.write('data: 1\n\n'); return setTimeout(() => s.end('data: 2\n\n'), 700) }
  if (q.url.includes('/api/go')) { s.writeHead(302, { location: '/stovecard.vercel.app/api/landed' }); return s.end() }
  if (q.url.includes('.mp3')) { s.writeHead(200, { 'content-type': 'audio/mpeg' }); return s.end(Buffer.alloc(5000, 1)) }
  s.writeHead(q.url.includes('/api/no') ? 401 : 200, { 'content-type': 'application/json', 'set-cookie': ['a=1; Path=/', 'b=2; Path=/; HttpOnly'] }); s.end(JSON.stringify({ got: b.length, u: q.url })) }) })
srv.listen(0, '127.0.0.1', () => { process.env.TOOLBOX_UPSTREAM = 'http://127.0.0.1:' + srv.address().port; process.env.TOOLBOX_CONTROL = process.env.TOOLBOX_UPSTREAM + '/control'
  const T = require('../app/main.js'), wait = ms => new Promise(r => setTimeout(r, ms))
  app.whenReady().then(async () => { while (!T.win) await wait(200); await wait(1000); T.openApp('stovecard'); const wc = T.tabs.get('stovecard').webContents; await wait(2500)
    console.log(await wc.executeJavaScript(`(async()=>{const o={};const had=localStorage.getItem('keep');localStorage.setItem('keep','yes');o.savedFromLastRun=had;
      o.post=await (await fetch('/api/x',{method:'POST',headers:{authorization:'Bearer t','content-type':'text/plain'},body:'z'.repeat(3000000)})).json();
      o.cookie=document.cookie;o.second=(await fetch('/api/y')).status;o.no=(await fetch('/api/no')).status;const g=await fetch('/api/go');o.redirect=g.url;
      const t=performance.now(),r=(await fetch('/api/stream')).body.getReader();await r.read();o.firstChunkMs=Math.round(performance.now()-t);await r.read();o.lastChunkMs=Math.round(performance.now()-t);
      o.ua=navigator.userAgent;o.lib=await fetch('https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js').then(r=>r.status);
      o.escape=(await fetch('/..%2f..%2fapps.json')).headers.get('content-type');
      const reg=await navigator.serviceWorker.ready;o.sw=!!reg.active;const v=await fetch('/x/song.mp3',{headers:{range:'bytes=0-'}});o.mp3=v.status;return JSON.stringify(o,null,1)})()`))
    await wait(500); console.log(JSON.stringify(seen.filter(s => /api\/[xy]|mp3/.test(s.u))))
    T.openApp('hobonichi'); const h = T.tabs.get('hobonichi').webContents; await wait(3000); await h.executeJavaScript("location.href='https://pocketbook-seven.vercel.app/'"); await wait(1200); console.log('cross-app link ->', [...T.tabs.keys()].join(','))
    T.ownWindow('pocketbook'); await wait(1500); console.log('own windows', T.windows.size, 'tabs', [...T.tabs.keys()].join(','), 'escaped node?', await T.windows.get('pocketbook').webContents.executeJavaScript('typeof require+typeof process+typeof toolbox'))
    T.win.close(); await wait(300); app.quit() }) })
