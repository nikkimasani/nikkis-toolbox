// Copies each app's public files into content/<key> and writes app/apps.json for the shell.
import fs from 'node:fs'; import path from 'node:path'
import { APPS, LIVE, SRC } from './apps.mjs'
const OUT = path.resolve('content'), TOOLBOX = process.env.TOOLBOX_REPO || '..'
// Server code, notes and project files stay out of the download.
const DROP = new Set(['node_modules', 'api', 'docs', 'test', 'tests', 'scripts', 'supabase', 'functions', 'tools', 'package.json', 'package-lock.json', 'vercel.json', 'wrangler.jsonc', 'wrangler.toml', 'netlify.toml', 'CNAME'])
const DROP_RE = /^\.|\.md$|\.sql$|\.map$|\.local\.json$/i
const html = fs.readFileSync(path.join(TOOLBOX, 'index.html'), 'utf8')
const cats = {}; for (const m of html.matchAll(/(\w+):\{cat:'([^']+)'/g)) cats[m[1]] = m[2]
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT)
fs.mkdirSync('app/ui/marks', { recursive: true })
const unesc = s => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").trim()
const list = []
for (const a of APPS) {
  const repo = a.toolbox ? TOOLBOX : path.join(SRC, a.repo), dest = path.join(OUT, a.key)
  if (a.next) {
    const n = path.join(repo, '.next')
    fs.cpSync(path.join(n, 'static'), path.join(dest, '_next/static'), { recursive: true })
    if (fs.existsSync(path.join(repo, 'public'))) fs.cpSync(path.join(repo, 'public'), dest, { recursive: true })
    const walk = (d, rel = '') => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) walk(path.join(d, e.name), path.join(rel, e.name))
      else if (/\.(html|rsc)$/.test(e.name)) { const t = path.join(dest, rel, e.name); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.copyFileSync(path.join(d, e.name), t) }
      else if (/\.body$/.test(e.name)) fs.copyFileSync(path.join(d, e.name), path.join(dest, rel, e.name.replace(/\.body$/, '')))
    } }
    walk(path.join(n, 'server/app'))
  } else {
    const from = path.join(repo, a.dir), top = a.dir === '.', drop = new Set(a.drop || [])
    fs.cpSync(from, dest, { recursive: true, filter: s => {
      const rel = path.relative(from, s); if (!rel) return true
      const name = path.basename(s)
      if (name === '.git' || name === '.DS_Store' || name === 'node_modules') return false
      return !(top && !rel.includes(path.sep) && (DROP.has(name) || drop.has(name) || DROP_RE.test(name)))
    } })
  }
  if (!fs.existsSync(path.join(dest, 'index.html'))) throw new Error('no index.html for ' + a.key)
  const i = html.indexOf(`class="card ${a.key}"`), card = html.slice(i, html.indexOf('</a>', i))
  const mark = card.match(/\/marks\/([\w.-]+)/)[1]; fs.copyFileSync(path.join(TOOLBOX, 'marks', mark), 'app/ui/marks/' + mark)
  list.push({ key: a.key, host: a.host, name: unesc(card.match(/card-name">(.*?)<\/div>/s)[1]), desc: unesc(card.match(/card-desc">(.*?)<\/p>/s)[1]),
    cat: cats[a.key] || 'More', mark, accent: (html.match(new RegExp(`\\.card\\.${a.key}\\{--accent:(#\\w+)`)) || [])[1] || '#7a8599', start: a.start || '/', spa: !!a.spa, next: !!a.next, signIn: !!a.signIn,
    live: Object.entries(LIVE[a.key] || {}).map(([h, what]) => ({ host: h === 'self' ? a.host : h, what })) })
}
fs.writeFileSync('app/apps.json', JSON.stringify(list, null, 1))
console.log(list.length + ' apps collected')
