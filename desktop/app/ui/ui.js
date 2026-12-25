const $ = id => document.getElementById(id), ORDER = ['Work & PM', 'AI', 'Data & analytics', 'Learning', 'Creative', 'Everyday', 'More']
const X = '<svg viewBox="0 0 12 12"><path d="m2 2 8 8M10 2l-8 8"/></svg>'
const also = { craftclub: 'dabble hobbies yarn', picommand: 'pi command center raspberry', meetingnotes: 'meeting notes transcription', downtowneats: 'downtown food restaurants', bayareaeats: 'bay area eats food lovers', booknook: 'reader hub books', nikkiscloset: 'nikkis closet clothes outfits', pluggedin: 'news podcast traffic', wtm: 'events concerts houston', bodycompass: 'fitness gym', pocketbook: 'money budget', tradelab: 'tradehub stocks', slaterun: 'betiq betting', focusnook: 'pomodoro timer', stovecard: 'recipes', tapstudio: 'nfc stickers', whichride: 'uber lyft' }
const norm = s => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
let apps = [], st = { tabs: [], favorites: [], recent: [], active: null, online: true }, cat = 'All', pick = 0
const el = (tag, cls, props = {}) => Object.assign(document.createElement(tag), { className: cls || '', ...props })
const mark = a => el('img', '', { src: 'marks/' + a.mark, alt: '', draggable: false }), get = k => apps.find(a => a.key === k)

function tile(a) {
  const b = el('button', 'app'), t = el('span'); t.append(el('strong', '', { textContent: a.name }), el('small', '', { textContent: a.desc })); b.append(mark(a), t); b.dataset.key = a.key
  b.onclick = () => toolbox.open(a.key); b.oncontextmenu = e => { e.preventDefault(); toolbox.menu(a.key) }; return b
}
function group(title, list) { if (!list.length) return; const g = el('div', 'grid'); g.append(...list.map(tile)); if (title) $('list').append(el('h2', '', { textContent: title })); $('list').append(g) }
function render() {
  const q = norm($('q').value), hits = q ? apps.filter(a => q.split(' ').every(w => norm([a.name, a.desc, a.cat, also[a.key] || ''].join(' ')).includes(w))).sort((a, b) => norm(b.name).startsWith(q) - norm(a.name).startsWith(q)) : null
  $('list').replaceChildren()
  if (hits) { group('Results', hits); if (!hits.length) $('list').append(el('p', 'none', { textContent: 'No app matches that.' })); pick = Math.min(pick, Math.max(0, hits.length - 1)); $('list').querySelectorAll('.app')[pick]?.classList.add('pick') }
  else if (cat !== 'All') group(cat, apps.filter(a => cat === 'Favorites' ? st.favorites.includes(a.key) : a.cat === cat))
  else { group('Favorites', st.favorites.map(get).filter(Boolean)); const r = st.recent.filter(k => !st.favorites.includes(k)).slice(0, 3).map(get).filter(Boolean); group('Recent', r); for (const c of ORDER) group(c, apps.filter(a => a.cat === c)) }
  const names = ['All', ...(st.favorites.length ? ['Favorites'] : []), ...ORDER.filter(c => apps.some(a => a.cat === c))]
  $('cats').replaceChildren(...names.map(c => { const li = el('li'), b = el('button', c === cat && !q ? 'on' : ''); b.append(el('span', '', { textContent: c === 'All' ? 'All apps' : c }), el('b', '', { textContent: c === 'All' ? apps.length : c === 'Favorites' ? st.favorites.length : apps.filter(a => a.cat === c).length })); b.onclick = () => { cat = c; $('q').value = ''; render(); document.querySelector('section').scrollTop = 0 }; li.append(b); return li }))
}
function bar() {
  $('tabs').replaceChildren(...st.tabs.map(({ key, loading }) => { const a = get(key), t = el('div', 'tab' + (key === st.active ? ' on' : '') + (loading ? ' busy' : '')), o = el('button', '', { title: a.name }), x = el('button', 'x', { innerHTML: X }); t.style.setProperty('--accent', a.accent); x.setAttribute('aria-label', 'Close ' + a.name)
    o.append(mark(a), el('span', '', { textContent: a.name })); o.onclick = () => toolbox.show(key); x.onclick = () => toolbox.close(key); t.onauxclick = e => { if (e.button === 1) toolbox.close(key) }; t.oncontextmenu = e => { e.preventDefault(); toolbox.menu(key) }; t.append(o, x); return t }))
  $('home').classList.toggle('on', !st.active); $('tools').hidden = !st.active; $('back').disabled = !st.canBack; $('net').hidden = st.online
}
$('home').onclick = () => toolbox.show(null); $('menu').onclick = () => toolbox.appMenu(); $('back').onclick = () => toolbox.back(); $('reload').onclick = () => toolbox.reload()
$('q').oninput = () => { pick = 0; render() }
$('q').onkeydown = e => {
  const n = $('list').querySelectorAll('.app').length
  if (e.key === 'Enter' && $('q').value) { const k = $('list').querySelector('.pick')?.dataset.key; if (k) { $('q').value = ''; toolbox.open(k); render() } }
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!$('q').value) return; e.preventDefault(); pick = (pick + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; render(); $('list').querySelector('.pick')?.scrollIntoView({ block: 'nearest' }) }
  else if (e.key === 'Escape') { $('q').value = ''; render() }
}
toolbox.onSearch(() => { toolbox.show(null); $('q').focus(); $('q').select() })
toolbox.onState(s => { const again = JSON.stringify([s.favorites, s.recent]) !== JSON.stringify([st.favorites, st.recent]); st = s; bar(); if (again) render() })
addEventListener('online', () => { st.online = true; bar() }); addEventListener('offline', () => { st.online = false; bar() })
toolbox.start().then(r => { apps = r.apps; render(); bar() })
