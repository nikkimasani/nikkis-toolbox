// Works out whether each online service can be used from this network: ok, blocked, down or offline.
const { net: enet, session } = require('electron')

// Every reply from these hosts carries a header that a company's block page doesn't.
const SIGNATURE = [[/\.vercel\.app$/, 'x-vercel-id'], [/\.(pages|workers)\.dev$/, 'cf-ray'], [/\.supabase\.co$/, 'cf-ray']]
const signature = host => (SIGNATURE.find(([re]) => re.test(host)) || [])[1]
const has = (headers, name) => Object.keys(headers || {}).some(k => k.toLowerCase() === name)
const genuine = (host, headers) => { const s = signature(host); return !s || has(headers, s) }

const CONTROLS = process.env.TOOLBOX_CONTROL ? [process.env.TOOLBOX_CONTROL] : ['http://www.msftconnecttest.com/connecttest.txt', 'https://github.com/']

function ask(url, ms = 9000) {
  return new Promise(done => {
    let over = false; const end = v => { if (over) return; over = true; clearTimeout(t); try { r.abort() } catch {} done(v) }
    const r = enet.request({ url, method: 'GET', session: session.defaultSession, redirect: 'manual', useSessionCookies: false, cache: 'no-store' })
    const t = setTimeout(() => end({ error: 'timeout' }), ms)
    r.on('redirect', (status, _m, to, headers) => end({ status, headers, to }))
    r.on('response', s => { s.on('data', () => {}); s.on('error', () => {}); end({ status: s.statusCode, headers: s.headers }) })
    r.on('error', e => end({ error: e.message })); r.end()
  })
}
async function internet() {
  if (!process.env.TOOLBOX_CONTROL && !enet.isOnline()) return false
  return Promise.any(CONTROLS.map(async u => { const a = await ask(u, 7000); if (a.error) throw 0; return true })).catch(() => false)
}

module.exports = function connection({ apps, address, changed }) {
  const hosts = [...new Set(apps.flatMap(a => a.live.map(l => l.host)))]
  const state = Object.fromEntries(hosts.map(h => [h, 'unknown'])); let checkedAt = 0, running = null, timer = null

  async function one(host) {
    let a = await ask(address(host, '/'))
    if (a.error) a = await ask(address(host, '/')) // once more, so a passing hiccup isn't reported
    if (a.error) return 'unreachable'
    if (!genuine(host, a.headers)) return 'blocked'
    return a.status >= 500 || a.status === 402 || has(a.headers, 'x-vercel-error') ? 'down' : 'ok'
  }
  function check() {
    return running ||= (async () => {
      const before = JSON.stringify(state), got = await Promise.all(hosts.map(one))
      const online = got.some(s => s !== 'unreachable') || await internet()
      hosts.forEach((h, i) => { state[h] = got[i] === 'unreachable' ? (online ? 'blocked' : 'offline') : got[i] })
      checkedAt = Date.now(); if (JSON.stringify(state) !== before) changed()
    })().finally(() => { running = null; clearTimeout(timer); timer = setTimeout(check, hosts.every(h => state[h] === 'ok') ? 10 * 60e3 : 60e3) })
  }
  const RANK = ['offline', 'blocked', 'down']
  function forApp(app) { // the most serious problem, and everything it stops
    for (const s of RANK) { const hit = app.live.filter(l => state[l.host] === s); if (hit.length) return { status: s, what: hit.map(l => l.what) } }
    return { status: app.live.some(l => state[l.host] === 'unknown') ? 'unknown' : 'ok', what: [] }
  }
  const reason = host => state[host] === 'offline' ? "You're offline." : state[host] === 'down' ? "This app's online service isn't answering right now." : 'This network blocks the online part of this app. It will work on a network that allows it.'
  return { check, forApp, genuine, reason, state, soon: () => { if (Date.now() - checkedAt > 5000) check() }, get checkedAt() { return checkedAt } }
}
