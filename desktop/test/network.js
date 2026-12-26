// Pretend networks: open, blocked in four different ways, service down, and offline. Checks what the app says and that it recovers.
process.env.TOOLBOX_TEST = '1'; const http = require('http'), fs = require('fs'), { app } = require('electron'); app.commandLine.appendSwitch('disable-gpu')
process.on('unhandledRejection', e => { console.log('FAIL', e); process.exit(1) })
let mode = 'open', control = true, fails = 0; const out = process.env.SHOTS; if (out) fs.mkdirSync(out, { recursive: true })
const srv = http.createServer((q, s) => {
  if (q.url === '/control') return control ? s.end('ok') : q.socket.destroy()
  const vercel = /\.(vercel\.app|pages\.dev|workers\.dev)\//.test(q.url)
  if (mode === 'offline') return q.socket.destroy()
  if (vercel && mode === 'page') { s.writeHead(200, { 'content-type': 'text/html' }); return s.end('<h1>Access denied by Example Corp</h1>') }
  if (vercel && mode === '403') { s.writeHead(403, { 'content-type': 'text/html' }); return s.end('Category: web hosting') }
  if (vercel && mode === 'redirect') { s.writeHead(302, { location: 'https://block.example.com/?u=1' }); return s.end() }
  if (vercel && mode === 'reset') return q.socket.destroy()
  s.setHeader('x-vercel-id', 't'); s.setHeader('cf-ray', 't')
  if (vercel && mode === 'down') { s.writeHead(503); return s.end() }
  s.writeHead(200, { 'content-type': 'application/json' }); s.end('{"fine":true}') })
const is = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) fails++; console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : JSON.stringify(got) + ' wanted ' + JSON.stringify(want)) }
srv.listen(0, '127.0.0.1', () => { process.env.TOOLBOX_UPSTREAM = 'http://127.0.0.1:' + srv.address().port; process.env.TOOLBOX_CONTROL = process.env.TOOLBOX_UPSTREAM + '/control'
  const T = require('../app/main.js'), wait = ms => new Promise(r => setTimeout(r, ms))
  app.whenReady().then(async () => { while (!T.win) await wait(200); await wait(2500)
    const ui = e => T.win.webContents.executeJavaScript(e), snap = async n => { if (out) fs.writeFileSync(`${out}/${n}.png`, (await T.win.webContents.capturePage()).toPNG()) }
    const net = async (m, c = true) => { mode = m; control = c; await ui('toolbox.check()'); await wait(400) }
    const text = () => ui(`document.getElementById('strip').hidden ? '' : document.getElementById('strip-text').textContent`), side = () => ui(`document.getElementById('net').textContent`)
    T.openApp('statvault'); await wait(2500); const wc = T.tabs.get('statvault').webContents, api = () => wc.executeJavaScript(`fetch('/api/espn?x='+Math.random()).then(async r=>[r.status,(await r.json())])`), top = () => T.tabs.get('statvault').getBounds().y
    is('open: no notice', [await text(), await side(), top()], ['', 'Connection', 48]); is('open: live call works', await api(), [200, { fine: true }])
    for (const m of ['page', '403', 'redirect', 'reset']) {
      await net(m); is(m + ': notice', await text(), 'Blocked on this network: scores, stats and odds. These work on networks that allow them.'); is(m + ': room made for it', top(), 88)
      const [code, body] = await api(); is(m + ': app gets a readable answer', [code, /blocks|Blocked/.test(body.error)], [503, true])
    }
    await snap('strip'); T.goHome(); await wait(300); console.log('     sidebar:', await side()); await snap('home-blocked'); await ui(`document.getElementById('net').click()`); await wait(300); await snap('connection')
    is('sign-in only apps are not marked', await ui(`[...document.querySelectorAll('.conn tbody tr')].filter(r=>r.children[0].textContent==='Workbench').map(r=>r.children[2].textContent)`), ['Connected'])
    T.openApp('stovecard', 'https://stovecard.vercel.app/v/abc'); await wait(1500); is('page that needs the site', await T.tabs.get('stovecard').webContents.executeJavaScript('document.querySelector("h1").textContent'), "Stovecard can't open this page here")
    T.openApp('statvault'); await net('open'); is('back: notice', await text(), 'StatVault is connected again.'); await snap('back'); await ui(`document.getElementById('strip-go').click()`); await wait(1500); is('back: reload clears it', [await text(), top()], ['', 48]); is('back: live call works', await api(), [200, { fine: true }])
    await net('down'); is('down', await text(), 'Not answering right now: scores, stats and odds.')
    await net('offline', false); is('offline', [await text(), await side()], ["You're offline. Paused: scores, stats and odds.", 'Offline'])
    T.ownWindow('statvault'); await wait(1200); is('own window title', T.windows.get('statvault').getTitle(), 'StatVault (offline)')
    await net('open'); is('own window recovers', T.windows.get('statvault').getTitle(), 'StatVault')
    console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); app.exit(fails ? 1 : 0) }) })
