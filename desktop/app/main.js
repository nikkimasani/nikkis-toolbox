const { app, BrowserWindow, WebContentsView, Menu, ipcMain, session, shell, dialog, nativeTheme, net, clipboard, screen } = require('electron')
const path = require('path'), fs = require('fs')
const startServer = require('./server'), connection = require('./connection')
const apps = require('./apps.json'), byKey = new Map(apps.map(a => [a.key, a])), byHost = new Map(apps.map(a => [a.host, a]))
const resources = app.isPackaged ? process.resourcesPath : path.join(__dirname, '..')
if (process.env.TOOLBOX_DATA) app.setPath('userData', process.env.TOOLBOX_DATA)
else app.setPath('userData', path.join(app.getPath('appData'), 'Nikkis Toolbox'))
app.setAppUserModelId('com.nikkimasani.toolbox')

const BAR = 48, STRIP = 40, tabs = new Map(), windows = new Map() // key -> view (tab) or its own window
let win, active = null, server, web, overlay = false, link
const limited = new Set(), back = new Set(), hushed = new Set() // open apps that lost their live features, got them back, or had the notice closed
const prefsFile = () => path.join(app.getPath('userData'), 'toolbox.json')
let prefs = { favorites: [], recent: [], open: [], bounds: null }
const save = () => { try { fs.writeFileSync(prefsFile(), JSON.stringify(prefs)) } catch {} }

const hostOf = u => { try { return new URL(u).hostname } catch { return '' } }
const SIGN_IN = /^(accounts\.google\.com|accounts\.spotify\.com|login\.microsoftonline\.com|login\.live\.com|github\.com|appleid\.apple\.com|[\w-]+\.supabase\.co|cdn\.plaid\.com|secure\.plaid\.com)$/
const wanted = argv => { const a = argv.find(x => x.startsWith('--app=')); return a && byKey.has(a.slice(6)) ? a.slice(6) : null }

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', (_e, argv) => { const k = wanted(argv); if (k) ownWindow(k); else if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus() } else main() })
  app.whenReady().then(boot).catch(e => { dialog.showErrorBox("Nikki's Toolbox couldn't start", String(e && e.stack || e)); app.quit() })
}
app.on('window-all-closed', () => app.quit())

async function boot() {
  try { prefs = { ...prefs, ...JSON.parse(fs.readFileSync(prefsFile(), 'utf8')) } } catch {}
  const upstream = process.env.TOOLBOX_UPSTREAM
  link = connection({ apps, address: (host, p) => upstream ? `${upstream}/${host}${p}` : `https://${host}${p}`, changed: linkChanged })
  const status = { genuine: link.genuine, failed: () => link.soon(), known: h => ['offline', 'blocked', 'down'].includes(link.state[h]), reason: link.reason }
  server = await startServer({ status, apps, contentDir: path.join(resources, 'content'), vendorDir: path.join(resources, 'vendor'), dataDir: app.getPath('userData'), upstream })
  web = session.fromPartition('persist:apps')
  web.setUserAgent(web.getUserAgent().match(/^Mozilla\/5\.0 \([^)]*\)/)[0] + ` AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome.split('.')[0]}.0.0.0 Safari/537.36`) // sites see an ordinary Chrome browser
  const system = await session.defaultSession.resolveProxy('https://example.com').catch(() => 'DIRECT')
  await web.setProxy({ mode: 'pac_script', pacScript: server.pac(system || 'DIRECT') })
  web.setCertificateVerifyProc((r, done) => {
    if (!server.isLocal(r.hostname)) return done(-3)
    try { done(new (require('crypto').X509Certificate)(r.certificate.data).fingerprint256 === server.fingerprint ? 0 : -3) } catch { done(-3) }
  })
  const ALLOW = new Set(['media', 'geolocation', 'notifications', 'clipboard-read', 'clipboard-sanitized-write', 'fullscreen', 'pointerLock', 'speaker-selection', 'screen-wake-lock', 'fileSystem', 'persistent-storage', 'storage-access', 'top-level-storage-access', 'mediaKeySystem'])
  const ours = u => byHost.has(hostOf(u))
  web.setPermissionRequestHandler((_c, p, done, d) => done(ALLOW.has(p) && (ours(d.requestingUrl) || p === 'fullscreen')))
  web.setPermissionCheckHandler((_c, p, origin) => ALLOW.has(p) && (ours(origin) || p === 'fullscreen'))
  buildMenu(); wire(); link.check()
  const k = wanted(process.argv); if (k) ownWindow(k); else main()
}

function chrome() { const d = nativeTheme.shouldUseDarkColors; return { color: d ? '#181c23' : '#ffffff', symbolColor: d ? '#e9ecf1' : '#15171c', height: BAR - 1 } }
function main() {
  const b = prefs.bounds, seen = b && screen.getAllDisplays().some(({ workArea: d }) => b.x < d.x + d.width - 80 && b.x + b.width > d.x + 80 && b.y >= d.y - 10 && b.y < d.y + d.height - 80)
  if (!seen) prefs.bounds = null // the saved spot was on a monitor that isn't connected now
  win = new BrowserWindow({ width: 1360, height: 880, ...(prefs.bounds || {}), minWidth: 720, minHeight: 520, show: false, title: "Nikki's Toolbox", backgroundColor: nativeTheme.shouldUseDarkColors ? '#101318' : '#eef0f3',
    icon: path.join(__dirname, 'icon.png'), titleBarStyle: 'hidden', titleBarOverlay: chrome(), webPreferences: { preload: path.join(__dirname, 'preload.js'), sandbox: true } })
  win.loadFile(path.join(__dirname, 'ui/index.html')); win.once('ready-to-show', () => win.show())
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', e => e.preventDefault())
  win.on('resize', place); win.on('close', () => { prefs.bounds = win.isMaximized() ? prefs.bounds : win.getBounds(); prefs.open = [...tabs.keys()]; save() })
  win.on('closed', () => { win = null; active = null; tabs.clear() })
  for (const k of prefs.open) if (byKey.has(k)) tabs.set(k, null) // tabs come back; each loads when first shown
}
nativeTheme.on('updated', () => { try { win && win.setTitleBarOverlay(chrome()) } catch {} })

function content(key) { // web preferences for an app: no access to the computer beyond a normal browser page
  return { session: web, sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: true, backgroundThrottling: false }
}
function look(wc, key) {
  const home = byKey.get(key)
  wc.setWindowOpenHandler(({ url, features }) => {
    const h = hostOf(url), other = byHost.get(h)
    if (url === 'about:blank' || url.startsWith('blob:') || SIGN_IN.test(h) || (h === home.host && features)) return { action: 'allow', overrideBrowserWindowOptions: { width: 560, height: 760, autoHideMenuBar: true, parent: BrowserWindow.fromWebContents(wc) || win || undefined, webPreferences: content(key) } }
    if (other && other.key !== key) openApp(other.key, url)
    else if (h === home.host) return { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true, webPreferences: content(key) } }
    else if (/^(https?|mailto|tel|sms):/.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  const leave = (e, url) => { // links to other sites open in the normal browser; sign-in pages stay here
    const h = hostOf(url), other = byHost.get(h)
    if (h === home.host || SIGN_IN.test(h) || /^(blob|data|about):/.test(url)) return
    e.preventDefault(); if (other) openApp(other.key, url); else if (/^(https?|mailto|tel|sms):/.test(url)) shell.openExternal(url)
  }
  wc.on('will-navigate', e => leave(e, e.url))
  wc.on('context-menu', (_e, p) => {
    const t = []
    if (p.isEditable) t.push({ role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { type: 'separator' }, { role: 'selectAll' })
    else { if (p.selectionText) t.push({ role: 'copy' }); if (/^https?:/.test(p.linkURL)) t.push({ label: 'Open link in browser', click: () => shell.openExternal(p.linkURL) }); if (p.mediaType === 'image') t.push({ label: 'Save image', click: () => wc.downloadURL(p.srcURL) }) }
    for (const s of p.dictionarySuggestions || []) t.unshift({ label: s, click: () => wc.replaceMisspelling(s) })
    if (t.length) Menu.buildFromTemplate(t).popup()
  })
  wc.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'BrowserBack') { wc.navigationHistory.goBack(); e.preventDefault() } })
  wc.on('render-process-gone', () => setTimeout(() => { if (!wc.isDestroyed()) wc.reload() }, 500))
}
const address = a => `https://${a.host}${a.start}`

function openApp(key, url) {
  const a = byKey.get(key); if (!a) return
  prefs.recent = [key, ...prefs.recent.filter(k => k !== key)].slice(0, 8); save()
  const w = windows.get(key); if (w) { if (url) w.loadURL(url); w.show(); return w.focus() }
  if (!win) return ownWindow(key, url)
  let v = tabs.get(key)
  if (!v) {
    v = new WebContentsView({ webPreferences: content(key) }); v.setBackgroundColor('#ffffff'); tabs.set(key, v); look(v.webContents, key); win.contentView.addChildView(v)
    v.webContents.on('did-start-loading', state); v.webContents.on('did-stop-loading', state); v.webContents.on('did-navigate-in-page', state)
    v.webContents.loadURL(url || address(a)).catch(() => {})
  } else if (url) v.webContents.loadURL(url).catch(() => {})
  active = key; place(); state()
}
function linkChanged() {
  for (const a of apps) { const s = link.forApp(a).status, bad = !['ok', 'unknown'].includes(s)
    if (bad) { limited.add(a.key); back.delete(a.key) } else if (s === 'ok' && limited.delete(a.key)) { hushed.delete(a.key); if (tabs.get(a.key)) back.add(a.key) }
    const w = windows.get(a.key); if (w && !w.isDestroyed()) w.setTitle(titleOf(a)) }
  place(); state()
}
const titleOf = a => { const s = link.forApp(a).status; return a.name + (s === 'blocked' ? ' (live features blocked on this network)' : s === 'offline' ? ' (offline)' : s === 'down' ? ' (online service not answering)' : '') }
function notice(key) { // the line shown under the tabs
  const a = byKey.get(key); if (!a || hushed.has(key)) return null
  if (back.has(key)) return { status: 'back', name: a.name }
  const s = link.forApp(a); return ['blocked', 'offline', 'down'].includes(s.status) ? { ...s, name: a.name } : null
}
function place() {
  if (!win) return
  const [w, h] = win.getContentSize(), top = BAR + (active && notice(active) ? STRIP : 0)
  for (const [k, v] of tabs) if (v) { const on = k === active && !overlay; v.setVisible(on); if (on) v.setBounds({ x: 0, y: top, width: w, height: Math.max(0, h - top) }) }
  const v = tabs.get(active); if (v && !overlay) v.webContents.focus(); else win.webContents.focus()
}
function goHome() { active = null; place(); state() }
function closeTab(key) {
  const order = [...tabs.keys()], i = order.indexOf(key), v = tabs.get(key); if (i < 0) return
  tabs.delete(key); back.delete(key); hushed.delete(key); if (v) { win.contentView.removeChildView(v); v.webContents.close() }
  if (active === key) { const next = order[i + 1] || order[i - 1]; if (next) return openApp(next); active = null }
  place(); state()
}
function ownWindow(key, url) {
  const a = byKey.get(key), had = windows.get(key); if (had) { had.show(); return had.focus() }
  if (tabs.has(key)) closeTab(key)
  const w = new BrowserWindow({ width: 1200, height: 840, title: titleOf(a), autoHideMenuBar: true, icon: path.join(__dirname, 'icons', key + '.png'), webPreferences: content(key) })
  windows.set(key, w); w.on('closed', () => windows.delete(key)); w.on('page-title-updated', e => e.preventDefault()); look(w.webContents, key); w.loadURL(url || address(a)).catch(() => {})
}
function state() {
  if (!win || win.isDestroyed()) return
  const v = tabs.get(active)
  win.webContents.send('state', { notice: active ? notice(active) : null, link: Object.fromEntries(apps.map(a => [a.key, link.forApp(a).status])), hosts: link.state, checkedAt: link.checkedAt, active, tabs: [...tabs].map(([key, x]) => ({ key, loading: !!x && x.webContents.isLoading() })), favorites: prefs.favorites, recent: prefs.recent, online: net.isOnline(), canBack: !!v && v.webContents.navigationHistory.canGoBack() })
}
// Emailed sign-in links open in the normal browser. Copying the link and choosing this finishes the sign-in here instead.
function signInLink() {
  const u = clipboard.readText().trim(), h = hostOf(u), to = (() => { try { return hostOf(new URL(u).searchParams.get('redirect_to') || '') } catch { return '' } })()
  const a = byHost.get(h) || (/\.supabase\.co$/.test(h) && byHost.get(to))
  if (/^https:/.test(u) && a) openApp(a.key, u); else dialog.showMessageBox(win || undefined, { type: 'info', message: 'No sign-in link found', detail: 'Copy the link from the sign-in email, then choose this again.' })
}
function favorite(key) { prefs.favorites = prefs.favorites.includes(key) ? prefs.favorites.filter(k => k !== key) : [...prefs.favorites, key]; save(); state() }
function shortcut(key) {
  const a = byKey.get(key), f = path.join(app.getPath('desktop'), a.name.replace(/[\\/:*?"<>|]/g, '') + '.lnk')
  const ok = shell.writeShortcutLink(f, 'create', { target: process.execPath, args: `--app=${key}`, description: a.desc, icon: path.join(resources, 'icons', key + '.ico'), iconIndex: 0 })
  if (!ok) dialog.showMessageBox(win, { type: 'warning', message: `Couldn't add ${a.name} to your desktop.` })
}
function wire() {
  const fromUi = f => (e, ...a) => { if (win && e.sender === win.webContents) return f(...a) }
  ipcMain.handle('start', fromUi(() => { setTimeout(state, 0); return { apps, version: app.getVersion() } }))
  ipcMain.on('open', fromUi(k => openApp(k))); ipcMain.on('show', fromUi(k => k ? openApp(k) : goHome())); ipcMain.on('close', fromUi(closeTab))
  ipcMain.on('back', fromUi(() => { const v = tabs.get(active); if (v) v.webContents.navigationHistory.goBack() })); ipcMain.on('reload', fromUi(() => tabs.get(active)?.webContents.reload()))
  ipcMain.handle('check', fromUi(async () => { await link.check(); state() }))
  ipcMain.on('notice', fromUi(what => { if (!active) return; if (what === 'reload') { back.delete(active); tabs.get(active)?.webContents.reload() } else if (back.has(active)) back.delete(active); else hushed.add(active); place(); state() }))
  ipcMain.on('copy', fromUi(t => clipboard.writeText(String(t).slice(0, 20000))))
  ipcMain.on('online', fromUi(() => { link.check(); state() }))
  ipcMain.on('overlay', fromUi(on => { overlay = !!on; place() }))
  ipcMain.on('app-menu', fromUi(() => Menu.getApplicationMenu().popup({ window: win })))
  ipcMain.on('menu', fromUi(key => { const a = byKey.get(key); if (!a) return
    Menu.buildFromTemplate([
      { label: 'Open', click: () => openApp(key) }, { label: 'Open in its own window', click: () => ownWindow(key) }, { type: 'separator' },
      { label: prefs.favorites.includes(key) ? 'Remove from favorites' : 'Add to favorites', click: () => favorite(key) },
      { label: 'Add shortcut to desktop', visible: process.platform === 'win32', click: () => shortcut(key) },
      { label: 'Close tab', visible: tabs.has(key), click: () => closeTab(key) }
    ]).popup({ window: win }) }))
}
function buildMenu() {
  const cur = () => { const w = BrowserWindow.getFocusedWindow(); return w === win ? tabs.get(active)?.webContents : w?.webContents }
  const zoom = d => () => { const c = cur(); if (c) c.setZoomLevel(d === 0 ? 0 : c.getZoomLevel() + d) }
  const step = d => () => { const o = [null, ...tabs.keys()], n = o[(o.indexOf(active) + d + o.length) % o.length]; n ? openApp(n) : goHome() }
  const mainOnly = f => () => { if (win && BrowserWindow.getFocusedWindow() === win) f() }
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Toolbox', submenu: [
      { label: 'Find an app', accelerator: 'Ctrl+K', click: () => { if (win) { win.focus(); win.webContents.focus(); win.webContents.send('search') } } },
      { label: 'Home', accelerator: 'Ctrl+T', click: mainOnly(goHome) }, { label: 'Next tab', accelerator: 'Ctrl+Tab', click: mainOnly(step(1)) }, { label: 'Previous tab', accelerator: 'Ctrl+Shift+Tab', click: mainOnly(step(-1)) },
      { label: 'Close', accelerator: 'Ctrl+W', click: () => { const w = BrowserWindow.getFocusedWindow(); if (w === win && active) closeTab(active); else if (w && w !== win) w.close() } }, { type: 'separator' },
      { label: 'Open copied sign-in link', click: signInLink }, { label: 'Show saved data folder', click: () => shell.openPath(app.getPath('userData')) }, { type: 'separator' }, { role: 'quit', label: 'Exit' }] },
    { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'View', submenu: [{ label: 'Reload app', accelerator: 'Ctrl+R', click: () => cur()?.reload() }, { label: 'Zoom in', accelerator: 'Ctrl+=', click: zoom(.5) }, { label: 'Zoom out', accelerator: 'Ctrl+-', click: zoom(-.5) }, { label: 'Actual size', accelerator: 'Ctrl+0', click: zoom(0) }, { role: 'togglefullscreen' }, { label: 'Developer tools', accelerator: 'Ctrl+Shift+I', click: () => cur()?.openDevTools({ mode: 'detach' }) }] }
  ]))
}
if (process.env.TOOLBOX_TEST) module.exports = global.__toolbox = { openApp, goHome, closeTab, ownWindow, tabs, windows, get win() { return win }, get web() { return web } }
