const $ = id => document.getElementById(id), ORDER = ['Work & PM', 'AI', 'Data & analytics', 'Learning', 'Creative', 'Everyday', 'More']
const X = '<svg viewBox="0 0 12 12"><path d="m2 2 8 8M10 2l-8 8"/></svg>'
const also = { craftclub: 'dabble hobbies yarn', picommand: 'pi command center raspberry', meetingnotes: 'meeting notes transcription', downtowneats: 'downtown food restaurants', bayareaeats: 'bay area eats food lovers', booknook: 'reader hub books', nikkiscloset: 'nikkis closet clothes outfits', pluggedin: 'news podcast traffic', wtm: 'events concerts houston', bodycompass: 'fitness gym', pocketbook: 'money budget', tradelab: 'tradehub stocks', slaterun: 'betiq betting', focusnook: 'pomodoro timer', stovecard: 'recipes', tapstudio: 'nfc stickers', whichride: 'uber lyft' }
const norm = s => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
const SAYS = { blocked: 'Blocked on this network', offline: 'Offline', down: 'Service not answering', ok: 'Connected', unknown: 'Checking' }
const bad = k => ['blocked', 'offline', 'down'].includes(st.link?.[k])
let apps = [], st = { tabs: [], favorites: [], recent: [], active: null, online: true }, cat = 'All', pick = 0
const el = (tag, cls, props = {}) => Object.assign(document.createElement(tag), { className: cls || '', ...props })
const mark = a => el('img', '', { src: 'marks/' + a.mark, alt: '', draggable: false }), get = k => apps.find(a => a.key === k)

function tile(a) {
  const b = el('button', 'app'), t = el('span'); t.append(el('strong', '', { textContent: a.name }), el('small', '', { textContent: a.desc })); if (bad(a.key)) t.append(el('em', '', { textContent: st.link[a.key] === 'offline' ? 'Offline: live features paused' : st.link[a.key] === 'down' ? 'Live features not answering' : 'Live features blocked on this network' })); b.append(mark(a), t); b.dataset.key = a.key
  b.onclick = () => toolbox.open(a.key); b.oncontextmenu = e => { e.preventDefault(); toolbox.menu(a.key) }; return b
}
function group(title, list) { if (!list.length) return; const g = el('div', 'grid'); g.append(...list.map(tile)); if (title) $('list').append(el('h2', '', { textContent: title })); $('list').append(g) }
function render() {
  const q = norm($('q').value), hits = q ? apps.filter(a => q.split(' ').every(w => norm([a.name, a.desc, a.cat, also[a.key] || ''].join(' ')).includes(w))).sort((a, b) => norm(b.name).startsWith(q) - norm(a.name).startsWith(q)) : null
  $('list').replaceChildren()
  if (hits) { group('Results', hits); if (!hits.length) $('list').append(el('p', 'none', { textContent: 'No app matches that.' })); pick = Math.min(pick, Math.max(0, hits.length - 1)); $('list').querySelectorAll('.app')[pick]?.classList.add('pick') }
  else if (cat === 'Connection') connectionPage()
  else if (cat !== 'All') group(cat, apps.filter(a => cat === 'Favorites' ? st.favorites.includes(a.key) : a.cat === cat))
  else { group('Favorites', st.favorites.map(get).filter(Boolean)); const r = st.recent.filter(k => !st.favorites.includes(k)).slice(0, 3).map(get).filter(Boolean); group('Recent', r); for (const c of ORDER) group(c, apps.filter(a => a.cat === c)) }
  const names = ['All', ...(st.favorites.length ? ['Favorites'] : []), ...ORDER.filter(c => apps.some(a => a.cat === c))]
  $('cats').replaceChildren(...names.map(c => { const li = el('li'), b = el('button', c === cat && !q ? 'on' : ''); b.append(el('span', '', { textContent: c === 'All' ? 'All apps' : c }), el('b', '', { textContent: c === 'All' ? apps.length : c === 'Favorites' ? st.favorites.length : apps.filter(a => a.cat === c).length })); b.onclick = () => { cat = c; $('q').value = ''; render(); bar(); document.querySelector('section').scrollTop = 0 }; li.append(b); return li }))
}
function connectionPage() {
  const online = apps.filter(a => a.live.length), box = el('div', 'conn'), acts = el('div', 'acts'), again = el('button', '', { textContent: 'Check again' }), copy = el('button', '', { textContent: 'Copy list for IT' })
  const n = online.filter(a => bad(a.key)).length, all = online.map(a => st.link?.[a.key])
  box.append(el('h2', '', { textContent: 'Connection' }), el('p', '', { textContent: all.includes('unknown') ? 'Checking which services this network allows.' : !n ? 'Every online service can be reached from this network.' : all.includes('offline') ? 'This computer is offline. Apps still open, and live features return when you reconnect.' : `${n} of ${online.length} online apps are limited on this network. They still open, and work fully on a network that allows these addresses.` }))
  again.onclick = async () => { again.textContent = 'Checking'; again.disabled = true; await toolbox.check(); render() }
  copy.onclick = () => { const by = {}; for (const a of online) for (const l of a.live) (by[l.host] ||= []).push(`${a.name} (${l.what})`)
    toolbox.copy("Nikki's Toolbox: addresses used for live features\r\n\r\n" + Object.entries(by).map(([h, u]) => `https://${h}\r\n  Status on this network: ${SAYS[st.hosts?.[h]] || 'Not checked'}\r\n  Used by: ${u.join('; ')}`).join('\r\n\r\n')); copy.textContent = 'Copied' }
  acts.append(again, copy)
  const t = el('table'), head = el('thead'), hr = el('tr'), body = el('tbody'); for (const x of ['App', 'What goes online', 'This network']) hr.append(el('th', '', { textContent: x, scope: 'col' })); head.append(hr)
  for (const a of [...online].sort((x, y) => bad(y.key) - bad(x.key) || x.name.localeCompare(y.name))) a.live.forEach((l, i) => { const r = el('tr'), d = el('td', '', { textContent: l.what[0].toUpperCase() + l.what.slice(1) }), s = st.hosts?.[l.host] || 'unknown'; d.append(el('span', '', { textContent: l.host })); r.append(el('th', '', { textContent: i ? '' : a.name, scope: 'row' }), d, el('td', ['ok', 'unknown'].includes(s) ? '' : 'bad', { textContent: SAYS[s] })); body.append(r) })
  t.append(head, body); box.append(acts, t); $('list').append(box)
}
function strip() {
  const n = st.notice, s = $('strip'); s.hidden = !n; if (!n) return
  const list = (n.what || []).join('; '); s.classList.toggle('back', n.status === 'back')
  $('strip-text').textContent = n.status === 'back' ? `${n.name} is connected again.` : n.status === 'blocked' ? `Blocked on this network: ${list}. These work on networks that allow them.` : n.status === 'offline' ? `You're offline. Paused: ${list}.` : `Not answering right now: ${list}.`
  $('strip-text').title = $('strip-text').textContent; $('strip-go').textContent = n.status === 'back' ? 'Reload app' : 'Check again'
}
function bar() {
  $('tabs').replaceChildren(...st.tabs.map(({ key, loading }) => { const a = get(key), t = el('div', 'tab' + (key === st.active ? ' on' : '') + (loading ? ' busy' : '')), o = el('button', '', { title: a.name }), x = el('button', 'x', { innerHTML: X }); t.style.setProperty('--accent', a.accent); x.setAttribute('aria-label', 'Close ' + a.name)
    o.append(mark(a), el('span', '', { textContent: a.name })); o.onclick = () => toolbox.show(key); x.onclick = () => toolbox.close(key); t.onauxclick = e => { if (e.button === 1) toolbox.close(key) }; t.oncontextmenu = e => { e.preventDefault(); toolbox.menu(key) }; t.append(o, x); return t }))
  $('home').classList.toggle('on', !st.active); $('tools').hidden = !st.active; $('back').disabled = !st.canBack;
  const n = apps.filter(a => bad(a.key)).length, off = Object.values(st.link || {}).includes('offline')
  $('net').textContent = off ? 'Offline' : n ? `${n} apps limited here` : 'Connection'; $('net').className = (n ? 'bad' : '') + (cat === 'Connection' && !$('q').value ? ' on' : ''); strip()
}
$('home').onclick = () => toolbox.show(null); $('menu').onclick = () => toolbox.appMenu(); $('back').onclick = () => toolbox.back(); $('reload').onclick = () => toolbox.reload()
$('net').onclick = () => { cat = 'Connection'; $('q').value = ''; render(); bar() }
$('strip-x').onclick = () => toolbox.notice('close')
$('strip-go').onclick = async () => { if (st.notice?.status === 'back') return toolbox.notice('reload'); $('strip-go').textContent = 'Checking'; $('strip-go').disabled = true; await toolbox.check(); $('strip-go').disabled = false; strip() }
$('q').oninput = () => { pick = 0; render() }
$('q').onkeydown = e => {
  const n = $('list').querySelectorAll('.app').length
  if (e.key === 'Enter' && $('q').value) { const k = $('list').querySelector('.pick')?.dataset.key; if (k) { $('q').value = ''; toolbox.open(k); render() } }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!$('q').value) return; e.preventDefault(); pick = (pick + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; render(); $('list').querySelector('.pick')?.scrollIntoView({ block: 'nearest' }) }
  else if (e.key === 'Escape') { $('q').value = ''; render() }
}
toolbox.onSearch(() => { toolbox.show(null); $('q').focus(); $('q').select() })
toolbox.onState(s => { const again = JSON.stringify([s.favorites, s.recent, s.link, s.hosts]) !== JSON.stringify([st.favorites, st.recent, st.link, st.hosts]); st = s; bar(); if (again) render() })
addEventListener('online', () => toolbox.online()); addEventListener('offline', () => toolbox.online())
toolbox.start().then(r => { apps = r.apps; render(); bar() })
