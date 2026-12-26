// Serves the installed apps from disk at their usual web addresses, and passes live features (/api, sign-in) online.
const fs = require('fs'), path = require('path'), http = require('http'), https = require('https'), tls = require('tls'), crypto = require('crypto')
const { net: enet, session } = require('electron')

const bloomBridges = {"focusnook": "(() => {\n if(new URLSearchParams(location.search).get('bloom')!=='1')return\n const focus=location.hostname.startsWith('focus-nook.')\n const origins=['https://toolbox-nine-eta.vercel.app','https://nikkis-toolbox-cloudflare.pages.dev','https://bloom.toolbox.invalid']\n let origin;try{origin=new URL(document.referrer).origin}catch{}\n const box=document.createElement('aside')\n box.style.cssText='position:fixed;z-index:2147483646;bottom:18px;right:12px;padding:16px;max-width:min(340px,90vw);background:#232035;color:white;box-shadow:0 6px 30px #0005;border-radius:16px;font:15px/1.5 system-ui;box-sizing:border-box'\n const label=document.createElement('div'),code=document.createElement('input')\n code.readOnly=true;code.hidden=true;code.style.cssText='width:100%;box-sizing:border-box;color:black;background:white'\n label.textContent=focus?'Share today\u2019s focus minutes with Bloom?':'Unlock Pocketbook to share your combined goal totals with Bloom. No transactions or account names are included.'\n box.append(label,code)\n function btn(name,handler){let b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=handler;b.style.cssText='font:14px system-ui;padding:10px;background:#e5d9ff;border:0;border-radius:10px;color:#281e39;margin:10px 5px 0 0;cursor:pointer';box.append(b)}\n btn('Review totals',()=>{\n let dt=new Date(),day=[dt.getFullYear(),String(dt.getMonth()+1).padStart(2,'0'),String(dt.getDate()).padStart(2,'0')].join('-')\n let value\n if(focus){let x=Number(JSON.parse(localStorage.getItem('focus_nook_history')||'{}')[day]||0);value='BloomFocus|'+day+'|'+x;label.textContent=x+' focus minutes today.'}\n else{let state=window.PB?.S?.();if(!state||state.sample||!state.goals?.length){label.textContent='Open your own saved goals first.';return}\n let total=k=>state.goals.reduce((s,g)=>s+(Number(g[k])||0),0).toFixed(2)\n label.textContent='Saved $'+total('saved')+' of $'+total('target')+'.';value='BloomSavings|'+day+'|'+total('saved')+'|'+total('target')}\n if(window.opener&&origins.includes(origin)){if(confirm(label.textContent+' Send these totals to Bloom?')){window.opener.postMessage(value,origin);label.textContent='Sent. Return to Bloom.'}}\n else{label.textContent+=' Copy this code into Bloom \u2192 Connected apps.';code.hidden=false;code.value=value;code.select()}\n })\n btn('Close',()=>box.remove());document.body.append(box)\n})()\n", "pocketbook": "(() => {\n if(new URLSearchParams(location.search).get('bloom')!=='1')return\n const focus=location.hostname.startsWith('focus-nook.')\n const origins=['https://toolbox-nine-eta.vercel.app','https://nikkis-toolbox-cloudflare.pages.dev','https://bloom.toolbox.invalid']\n let origin;try{origin=new URL(document.referrer).origin}catch{}\n const box=document.createElement('aside')\n box.style.cssText='position:fixed;z-index:2147483646;bottom:18px;right:12px;padding:16px;max-width:min(340px,90vw);background:#232035;color:white;box-shadow:0 6px 30px #0005;border-radius:16px;font:15px/1.5 system-ui;box-sizing:border-box'\n const label=document.createElement('div'),code=document.createElement('input')\n code.readOnly=true;code.hidden=true;code.style.cssText='width:100%;box-sizing:border-box;color:black;background:white'\n label.textContent=focus?'Share today\u2019s focus minutes with Bloom?':'Unlock Pocketbook to share your combined goal totals with Bloom. No transactions or account names are included.'\n box.append(label,code)\n function btn(name,handler){let b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=handler;b.style.cssText='font:14px system-ui;padding:10px;background:#e5d9ff;border:0;border-radius:10px;color:#281e39;margin:10px 5px 0 0;cursor:pointer';box.append(b)}\n btn('Review totals',()=>{\n let dt=new Date(),day=[dt.getFullYear(),String(dt.getMonth()+1).padStart(2,'0'),String(dt.getDate()).padStart(2,'0')].join('-')\n let value\n if(focus){let x=Number(JSON.parse(localStorage.getItem('focus_nook_history')||'{}')[day]||0);value='BloomFocus|'+day+'|'+x;label.textContent=x+' focus minutes today.'}\n else{let state=window.PB?.S?.();if(!state||state.sample||!state.goals?.length){label.textContent='Open your own saved goals first.';return}\n let total=k=>state.goals.reduce((s,g)=>s+(Number(g[k])||0),0).toFixed(2)\n label.textContent='Saved $'+total('saved')+' of $'+total('target')+'.';value='BloomSavings|'+day+'|'+total('saved')+'|'+total('target')}\n if(window.opener&&origins.includes(origin)){if(confirm(label.textContent+' Send these totals to Bloom?')){window.opener.postMessage(value,origin);label.textContent='Sent. Return to Bloom.'}}\n else{label.textContent+=' Copy this code into Bloom \u2192 Connected apps.';code.hidden=false;code.value=value;code.select()}\n })\n btn('Close',()=>box.remove());document.body.append(box)\n})()\n", "booknook": "(()=>{\n if(new URLSearchParams(location.search).get('bloom')!=='1')return\n const b=document.createElement('button')\n b.style.cssText='position:fixed;bottom:20px;right:20px;z-index:2147483646;color:#271c3d;background:#dcccfc;padding:14px;border-radius:12px'\n b.textContent='Copy finished books for Bloom'\n b.onclick=()=>{\n  if(!confirm('Copy titles and finish dates to the clipboard? Paste into Bloom\u2019s Connected apps to import.'))return\n  const r=indexedDB.open('ReadVaultDB')\n  r.onupgradeneeded=()=>r.transaction.abort()\n  r.onerror=()=>alert('No Book Nook library here yet.')\n  r.onsuccess=()=>{let books=[],db=r.result,req=db.transaction('books').objectStore('books').openCursor()\n   req.onsuccess=async()=>{let c=req.result\n    if(!c){db.close();await navigator.clipboard.writeText('BloomBooks|'+JSON.stringify(books));b.textContent='Copied \u00b7 Return to Bloom';return}\n    let x=c.value;if(x.status==='read'||x.dateFinished)books.push({title:String(x.title||'Book'),finished:String(x.dateFinished||'').slice(0,10)});c.continue()\n   }}\n }\n document.body.append(b)\n})()\n", "pluggedin": "(() => {\n if(new URLSearchParams(location.search).get('bloom')!=='1')return\n const v=location.hash.match(/^#(\\d{1,4})-(\\d{1,4})-(\\d{1,5})-(\\d{1,4})$/)\n if(!v)return\n history.replaceState(null,'',location.pathname)\n const msg='Your Bloom check-in. '+v[1]+' habits complete. '+v[2]+' scheduled today. '+v[3]+' of '+v[4]+' glasses of water logged.'\n const box=document.createElement('aside')\n box.style.cssText='position:fixed;z-index:2147483646;bottom:20px;right:12px;padding:16px;max-width:min(330px,90vw);background:#25213b;color:white;box-shadow:0 4px 30px #0005;border-radius:16px;font:16px/1.45 system-ui;box-sizing:border-box'\n box.textContent=msg;box.append(document.createElement('br'))\n for(const name of ['Listen','Close']){let b=document.createElement('button');b.style.cssText='margin:10px 8px 0 0;background:#dccaff;color:#29223d;padding:10px;border:0;border-radius:10px';b.type='button';b.textContent=name;b.onclick=()=>{if(name==='Close'){box.remove();return}if(window.speechSynthesis)speechSynthesis.speak(new SpeechSynthesisUtterance(msg));else b.textContent='Voice unavailable'};box.append(b)}\n document.body.append(box)\n})()\n"}
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', ico: 'image/x-icon', avif: 'image/avif', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg', mp4: 'video/mp4', webm: 'video/webm', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf', wasm: 'application/wasm', pdf: 'application/pdf', glb: 'model/gltf-binary', gltf: 'model/gltf+json', txt: 'text/plain; charset=utf-8', rsc: 'text/x-component', xml: 'application/xml', zip: 'application/zip', md: 'text/markdown; charset=utf-8', geojson: 'application/geo+json' }
const CDN = new Set(['cdn.jsdelivr.net', 'esm.sh', 'fonts.googleapis.com'])
const KEEP = /\.(mp3|m4a|ogg|mp4|webm|png|jpe?g|webp|avif|gif|svg|woff2?|glb)$/i
// The web versions use a service worker to keep an old copy around. Here the files are already on disk, so it does nothing.
const QUIET_WORKER = "self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));"
const HOP = new Set(['connection', 'keep-alive', 'proxy-connection', 'transfer-encoding', 'upgrade', 'host', 'content-length', 'accept-encoding', 'te', 'trailer'])
const typeOf = f => MIME[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream'
const isFile = f => { try { return fs.statSync(f).isFile() } catch { return false } }

module.exports = async function startServer({ apps, contentDir, vendorDir, dataDir, upstream, status }) {
  const bloomDir = require('./bloom-updates')(dataDir, path.join(contentDir, 'bloom'))
  const byHost = new Map(apps.map(a => [a.host, a])), cacheDir = path.join(dataDir, 'saved-media')
  const fonts = JSON.parse(fs.readFileSync(path.join(vendorDir, 'fonts.json'), 'utf8'))
  const cert = await certificate(dataDir), fingerprint = new crypto.X509Certificate(cert.cert).fingerprint256
  const isLocal = h => byHost.has(h) || CDN.has(h)

  const inside = (base, rel) => { const f = path.resolve(base, '.' + path.posix.normalize('/' + rel)); return f === base || f.startsWith(base + path.sep) ? f : null }

  function sendFile(req, res, file, { type = typeOf(file), extra = {} } = {}) {
    const size = fs.statSync(file).size, m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '')
    const h = { 'content-type': type, 'accept-ranges': 'bytes', 'cache-control': 'no-cache', ...extra }
    let start = 0, end = size - 1, code = 200
    if (m && (m[1] || m[2])) {
      if (m[1]) { start = +m[1]; if (m[2]) end = Math.min(+m[2], end) } else start = Math.max(0, size - +m[2])
      if (start > end) { res.writeHead(416, { 'content-range': `bytes */${size}` }); return res.end() }
      code = 206; h['content-range'] = `bytes ${start}-${end}/${size}`
    }
    h['content-length'] = size ? end - start + 1 : 0
    res.writeHead(code, h)
    if (req.method === 'HEAD' || !size) return res.end()
    fs.createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res)
  }
  const text = (res, code, type, body, extra = {}) => { res.writeHead(code, { 'content-type': type, ...extra }); res.end(body) }

  const cachePath = (host, url) => path.join(cacheDir, crypto.createHash('sha1').update(host + url).digest('hex') + (path.extname(url.split('?')[0]).slice(0, 8) || '.bin'))
  const saving = new Set()
  function saveCopy(host, url) { // keep a full copy of a sound or picture after it is first used
    const f = cachePath(host, url); if (saving.has(f) || isFile(f)) return; saving.add(f)
    const r = enet.request({ url: live(host, url), session: session.defaultSession }), done = () => saving.delete(f)
    r.on('response', s => { if (s.statusCode !== 200 || /text\/html/.test(String(s.headers['content-type']))) { s.on('data', () => {}); return done() }
      fs.mkdirSync(cacheDir, { recursive: true }); const w = fs.createWriteStream(f + '.part')
      s.on('data', d => w.write(d)); s.on('end', () => w.end(() => fs.rename(f + '.part', f, done))); s.on('error', () => { w.destroy(); done() }) })
    r.on('error', done); r.end()
  }
  const live = (host, url) => upstream ? `${upstream}/${host}${url}` : `https://${host}${url}`

  function forward(req, res, host, onOffline) {
    let sent = false
    const r = enet.request({ method: req.method, url: live(host, req.url), session: session.defaultSession, redirect: 'manual', useSessionCookies: false, cache: 'no-store', referrerPolicy: 'unsafe-url' })
    for (const [k, val] of Object.entries(req.headers)) if (!HOP.has(k) && k !== 'referer' && !k.startsWith('sec-') && !k.startsWith(':')) try { r.setHeader(k, Array.isArray(val) ? val.join(', ') : val) } catch {}
    const headers = h => { const o = {}; for (const [k, val] of Object.entries(h)) if (!['content-encoding', 'content-length', 'transfer-encoding', 'connection'].includes(k.toLowerCase())) o[k] = val; return o }
    // A company's block page can answer in the service's place. Say so, instead of handing the app a page it can't read.
    const blocked = () => { sent = true; status?.failed(host); if (onOffline) onOffline(); else text(res, 503, 'application/json', JSON.stringify({ error: 'Blocked on this network. Try again on a network that allows it.', blocked: true })); try { r.abort() } catch {} }
    r.on('redirect', (code, _m, to, h) => { if (sent) return; if (status && !status.genuine(host, h)) return blocked(); sent = true; const own = live(host, ''); res.writeHead(code, { ...headers(h), location: to.startsWith(own) ? to.slice(own.length) || '/' : to }); res.end(); r.abort() })
    r.on('response', s => { if (status && !status.genuine(host, s.headers)) { s.on('data', () => {}); s.on('error', () => {}); return blocked() } sent = true; res.writeHead(s.statusCode, headers(s.headers)); s.on('data', d => res.write(d)); s.on('end', () => res.end()); s.on('error', () => res.destroy()) })
    r.on('error', e => { if (process.env.TOOLBOX_TEST) console.log('FWD', req.url, e.message); if (sent) return res.destroy(); sent = true; status?.failed(host); onOffline ? onOffline() : text(res, 503, 'application/json', JSON.stringify({ error: status?.known(host) ? status.reason(host) : "This feature can't be reached from this network right now.", offline: true })) })
    res.on('close', () => { if (!res.writableEnded) try { r.abort() } catch {} })
    if (req.method === 'GET' || req.method === 'HEAD') r.end()
    else { r.chunkedEncoding = !req.headers['content-length']; req.on('data', d => r.write(d)); req.on('end', () => r.end()) }
  }

  // Fonts come from the app's own address when it is known, so they reuse a connection that is already trusted.
  function fontCss(url, from) {
    const at = byHost.has(from) ? from : 'cdn.jsdelivr.net'
    let css = ''
    for (const fam of new URL(url, 'https://x').searchParams.getAll('family').flatMap(f => f.split('|'))) {
      const [name, spec = ''] = fam.split(':'), faces = fonts[name]; if (!faces) return null
      const wants = new Set(spec.match(/\b[1-9]00\b/g) || ['400'])
      for (const f of faces) if (f.vary || wants.has(String(f.w)) || f.w === 400)
        css += `@font-face{font-family:'${name}';font-style:${f.st};font-weight:${f.w};${f.vary && /full|standard/.test(f.f) ? 'font-stretch:62% 125%;' : ''}font-display:swap;src:url(https://${at}/toolbox-fonts/${f.f}) format('woff2');unicode-range:${f.sub === 'latin' ? 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD' : 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'}}\n`
    }
    return css || null
  }

  function cdn(req, res, host, pathname) {
    const open = { 'access-control-allow-origin': '*', 'cross-origin-resource-policy': 'cross-origin', 'cache-control': 'max-age=86400' }
    if (host === 'fonts.googleapis.com') { let from = ''; try { from = new URL(req.headers.referer).hostname } catch {}
      const css = fontCss(req.url, from); if (css) return text(res, 200, 'text/css; charset=utf-8', css, open) }
    const base = path.join(vendorDir, host), f = inside(base, pathname)
    if (f) for (const c of [f, f + '.entry.js']) if (isFile(c)) return sendFile(req, res, c, { type: c.endsWith('.entry.js') ? MIME.js : typeOf(c), extra: open })
    if (req.method !== 'GET') return forward(req, res, host)
    const saved = cachePath(host, req.url), meta = saved + '.type'
    if (isFile(saved) && isFile(meta)) return sendFile(req, res, saved, { type: fs.readFileSync(meta, 'utf8'), extra: open })
    const r = enet.request({ url: live(host, req.url), session: session.defaultSession })
    if (req.headers['user-agent']) r.setHeader('user-agent', req.headers['user-agent'])
    r.on('response', s => { const parts = []; s.on('data', d => parts.push(d)); s.on('end', () => {
      const type = String(s.headers['content-type'] || 'application/octet-stream'), body = Buffer.concat(parts)
      if (/text\/html/.test(type)) return text(res, 503, 'text/plain', 'Blocked on this network', open) // a block page, never a library
      if (s.statusCode === 200) { fs.mkdirSync(cacheDir, { recursive: true }); fs.writeFileSync(saved, body); fs.writeFileSync(meta, type) }
      text(res, s.statusCode, type, body, open) }) })
    r.on('error', () => text(res, 503, 'text/plain', 'Needs an internet connection', open)); r.end()
  }

  const offlinePage = (name, why) => `<!doctype html><meta charset=utf-8><title>${name}</title><style>:root{color-scheme:light dark}body{font:16px/1.5 'Segoe UI',sans-serif;display:grid;place-content:center;min-height:90vh;margin:0;text-align:center;padding:24px}h1{font-size:22px;margin:0 0 6px}p{margin:0 auto 18px;max-width:44ch;opacity:.8}button{font:inherit;padding:9px 18px;border-radius:8px;border:1px solid #8888;background:transparent;color:inherit;cursor:pointer}</style><h1>${name} can't open this page here</h1><p>${why}</p><div><button onclick="location.reload()">Try again</button></div><script>setInterval(async()=>{try{if((await fetch(location.href,{headers:{accept:'text/html'}})).ok)location.reload()}catch{}},20000)</script>`

  function handle(req, res) {
    const host = String(req.headers.host || '').replace(/:\d+$/, ''), app = byHost.get(host)
    let pathname; try { pathname = decodeURIComponent(new URL(req.url, 'https://x').pathname) } catch { return text(res, 400, 'text/plain', 'Bad address') }
    if (!app) return CDN.has(host) ? cdn(req, res, host, pathname) : text(res, 404, 'text/plain', 'Not found')
    if (req.headers['service-worker'] === 'script') return text(res, 200, MIME.js, QUIET_WORKER, { 'service-worker-allowed': '/', 'cache-control': 'no-store' })
    const page = /text\/html/.test(req.headers.accept || '')
    if (pathname.startsWith('/toolbox-fonts/')) { const f = inside(path.join(vendorDir, 'cdn.jsdelivr.net'), pathname); if (f && isFile(f)) return sendFile(req, res, f, { extra: { 'access-control-allow-origin': '*', 'cache-control': 'max-age=86400' } }) }
    if (pathname.startsWith('/_vercel/')) return text(res, 200, MIME.js, '')
    if (!['GET', 'HEAD'].includes(req.method) || pathname.startsWith('/api/') || pathname === '/api') return forward(req, res, host)
    if (app.key === 'careerarsenal') {
      const go = to => { res.writeHead(307, { location: to }); res.end() }, signedIn = /sb-[\w-]+-auth-token/.test(req.headers.cookie || '')
      if (pathname === '/') return go('/dashboard')
      if (!signedIn && (pathname.startsWith('/dashboard') || pathname === '/import')) return go('/login' + (pathname === '/import' ? '?next=' + encodeURIComponent(req.url) : ''))
      if (signedIn && pathname === '/login') return go('/dashboard')
    }
    const base = app.key === 'bloom' ? bloomDir : path.join(contentDir, app.key), f = inside(base, pathname)
    if (!f) return text(res, 404, 'text/plain', 'Not found')
    if (bloomBridges[app.key] && pathname === '/' && new URL(req.url,'https://local').searchParams.get('bloom') === '1') {
      const html=fs.readFileSync(path.join(base,'index.html'),'utf8')
      if (!html.includes('bloom-bridge.js')) return text(res,200,MIME.html,html.replace('</body>',()=>'<script>'+bloomBridges[app.key]+'</script></body>'),{'cache-control':'no-store'})
    }
    if (pathname==='/bloom-bridge.js' && bloomBridges[app.key]) return text(res,200,MIME.js,bloomBridges[app.key])
    const names = app.next && req.headers.rsc ? [(f === base ? path.join(base, 'index') : f) + '.rsc'] : [f, path.join(f, 'index.html'), f + '.html']
    for (const c of names) if (isFile(c)) return sendFile(req, res, c, app.next && c.endsWith('.rsc') ? { extra: { vary: 'RSC, Next-Router-State-Tree, Next-Router-Prefetch' } } : {})
    if (app.spa && !path.extname(pathname)) return sendFile(req, res, path.join(base, 'index.html'))
    if (KEEP.test(pathname)) { const c = cachePath(host, req.url); if (isFile(c)) return sendFile(req, res, c); saveCopy(host, req.url) }
    forward(req, res, host, page ? () => text(res, 503, MIME.html, offlinePage(app.name, status?.known(host) ? status.reason(host) : "This page can't be reached from this network right now.")) : null)
  }

  const secure = https.createServer({ key: cert.private, cert: cert.cert }, (q, s) => { try { handle(q, s) } catch (e) { console.error(e); s.headersSent ? s.destroy() : text(s, 500, 'text/plain', 'Something went wrong') } })
  secure.on('clientError', (_e, s) => s.destroy())
  const gate = http.createServer((_q, s) => { s.writeHead(404); s.end() })
  gate.on('connect', (req, sock, head) => {
    if (!isLocal(req.url.replace(/:\d+$/, ''))) return sock.end('HTTP/1.1 403 Forbidden\r\n\r\n')
    sock.on('error', () => {}); sock.write('HTTP/1.1 200 OK\r\n\r\n'); if (head.length) sock.unshift(head); secure.emit('connection', sock)
  })
  await new Promise((ok, no) => gate.once('error', no).listen(0, '127.0.0.1', ok))
  const port = gate.address().port, hosts = [...byHost.keys(), ...CDN]
  return { isLocal, fingerprint, port, pac: rest => 'data:application/x-ns-proxy-autoconfig;base64,' + Buffer.from(`var L=${JSON.stringify(Object.fromEntries(hosts.map(h => [h, 1])))};function FindProxyForURL(u,h){return L[h]?"PROXY 127.0.0.1:${port}":${JSON.stringify(rest)}}`).toString('base64') }
}

// A private certificate made on this computer the first time the app runs. Only this app trusts it, and only for its own files.
async function certificate(dir) {
  const f = path.join(dir, 'local-certificate.json')
  try { const c = JSON.parse(fs.readFileSync(f, 'utf8')); if (new Date(new crypto.X509Certificate(c.cert).validTo) > Date.now() + 30 * 864e5) return c } catch {}
  const p = require('selfsigned').generate([{ name: 'commonName', value: "Nikki's Toolbox (this computer only)" }], { days: 3650, keySize: 2048, algorithm: 'sha256' })
  const c = { private: p.private, cert: p.cert }; fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f, JSON.stringify(c), { mode: 0o600 }); return c
}
