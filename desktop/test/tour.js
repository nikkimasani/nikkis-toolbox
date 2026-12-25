// Opens every app with no internet, records errors and takes a picture of each.
process.env.TOOLBOX_TEST = '1'; const fs = require('fs'), path = require('path'), { app } = require('electron')
const out = process.env.SHOTS; fs.mkdirSync(out, { recursive: true })
app.commandLine.appendSwitch('no-sandbox'); app.commandLine.appendSwitch('disable-gpu'); app.commandLine.appendSwitch('use-gl', 'angle'); app.commandLine.appendSwitch('use-angle', 'swiftshader')
app.setAppPath && app.setAppPath(path.join(__dirname, '..'))
const T = require('../app/main.js'), apps = require('../app/apps.json'), wait = ms => new Promise(r => setTimeout(r, ms))
const only = (process.env.ONLY || '').split(',').filter(Boolean)
app.whenReady().then(async () => {
  while (!T.win) await wait(200); await wait(2500)
  const snap = async (wc, n) => fs.writeFileSync(`${out}/${n}.png`, (await wc.capturePage()).toPNG())
  await snap(T.win.webContents, '00-home')
  const log = {}, bad = {}
  T.web.webRequest.onErrorOccurred(d => { const h = d.url.slice(0, 110); (bad[T.now] ||= new Set()).add(d.error + ' ' + h) })
  T.web.webRequest.onCompleted(d => { if (d.statusCode >= 400) (bad[T.now] ||= new Set()).add(d.statusCode + ' ' + d.url.slice(0, 110)) })
  for (const a of apps) { if (only.length && !only.includes(a.key)) continue
    T.now = a.key; log[a.key] = []; T.openApp(a.key); const wc = T.tabs.get(a.key).webContents
    wc.on('console-message', e => { if (e.level === 'error') log[a.key].push(String(e.message).slice(0, 220)) })
    await wait(+process.env.WAIT || 5000)
    let info = ''; try { info = await Promise.race([wc.executeJavaScript(`JSON.stringify({url:location.href,title:document.title,chars:document.body.innerText.length,secure:isSecureContext,overflow:document.documentElement.scrollWidth-innerWidth})`), wait(4000).then(() => 'NO ANSWER')]) } catch (e) { info = String(e) }
    try { await Promise.race([snap(wc, a.key), wait(8000)]) } catch (e) { info += ' noshot' }
    console.log(`## ${a.key} ${info}`); for (const l of [...new Set(log[a.key])].filter(l => !/Failed to load resource/.test(l)).slice(0, 5)) console.log('   E', l.replace(/\n/g, ' ')); for (const b of [...(bad[a.key] || [])].slice(0, 8)) console.log('   N', b)
    T.closeTab(a.key)
  }
  T.openApp('pocketbook'); T.openApp('whichride'); await wait(1500); T.goHome(); await wait(600); await snap(T.win.webContents, '01-home-tabs')
  app.exit(0)
})
