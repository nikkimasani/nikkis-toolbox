// Packs the outside libraries and fonts the apps load from the web, so they work with no connection.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'
import { build } from 'esbuild'
const V = path.resolve('vendor'), T = path.resolve('.vendor-tmp'); fs.rmSync(V, { recursive: true, force: true }); fs.mkdirSync(T, { recursive: true })
const walk = (d, f = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) e.isDirectory() ? walk(path.join(d, e.name), f) : f.push(path.join(d, e.name)); return f }
const texts = walk('content').filter(f => /\.(html|js|css|mjs)$/.test(f) && fs.statSync(f).size < 4e6).map(f => fs.readFileSync(f, 'utf8'))
const all = re => [...new Set(texts.flatMap(t => t.match(re) || []))]
const pack = spec => { const d = path.join(T, spec.replace(/[^\w.-]/g, '_')); if (!fs.existsSync(d + '/package')) { fs.mkdirSync(d, { recursive: true })
  const f = execFileSync('npm', ['pack', spec, '--silent', '--pack-destination', d], { encoding: 'utf8' }).trim().split('\n').pop(); execFileSync('tar', ['xzf', path.join(d, f), '-C', d]) } 
  if (!fs.existsSync(d + '/package')) { const x = fs.readdirSync(d, { withFileTypes: true }).find(e => e.isDirectory()); fs.renameSync(path.join(d, x.name), d + '/package') } return d + '/package' }
const put = (u, from) => { const t = path.join(V, u); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.cpSync(from, t, { recursive: true }) }
for (const u of all(/https:\/\/cdn\.jsdelivr\.net\/npm\/[^"'`\s)\\<>?#]+/g)) {
  const m = u.match(/npm\/((?:@[^/]+\/)?[^/@]+@[\w.^-]+)(\/.*)?$/); if (!m || /tesseract|kokoro/.test(u)) { console.log('left online', u); continue }
  try { const dir = pack(m[1]); let sub = m[2]
    if (!sub) { const p = JSON.parse(fs.readFileSync(dir + '/package.json')); sub = '/' + (p.jsdelivr || p.unpkg || p.main).replace(/^\.?\//, ''); put(`cdn.jsdelivr.net/npm/${m[1]}.entry.js`, dir + sub); continue }
    if (/mermaid|bpmn-js|mathjax/.test(u)) { const top = sub.split('/').slice(0, 2).join('/'); put(`cdn.jsdelivr.net/npm/${m[1]}${top}`, dir + top) } else put(`cdn.jsdelivr.net/npm/${m[1]}${sub}`, fs.existsSync(dir + sub) ? dir + sub : dir + sub.replace('.min.', '.'))
  } catch (e) { console.log('left online', u, e.message.slice(0, 120)) }
}
for (const f of walk(V)) if (/\.map$/.test(f)) fs.rmSync(f)
for (const u of all(/https:\/\/esm\.sh\/[^"'`\s)\\<>?#]+/g)) {
  const m = u.match(/esm\.sh\/((?:@[^/]+\/)?[^/@]+)(?:@([\w.]+))?(\/.*)?$/); if (!m || /tesseract|kokoro|@vercel/.test(u)) { console.log('left online', u); continue }
  const d = path.join(T, 'esm_' + m[1].replace(/\W/g, '_')); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(d + '/package.json', '{"type":"module"}')
  execFileSync('npm', ['i', '--silent', '--no-audit', '--no-fund', '--ignore-scripts', `${m[1]}@${m[2] || 'latest'}`], { cwd: d })
  const spec = m[1] + (m[3] || ''); fs.writeFileSync(d + '/e.js', `export * from '${spec}'; import * as m from '${spec}'; export default (m.default ?? m)`)
  const file = m[3] && fs.existsSync(`${d}/node_modules/${spec}`) ? `${d}/node_modules/${spec}` : null, out = path.join(V, 'esm.sh', u.split('esm.sh/')[1])
  if (file) put('esm.sh/' + u.split('esm.sh/')[1], file)
  else await build({ entryPoints: [d + '/e.js'], bundle: true, format: 'esm', minify: true, platform: 'browser', outfile: out + '.entry.js', logLevel: 'error', external: ['canvg', 'dompurify'] })
}
// Fonts
const fonts = {}, want = {}
for (let u of all(/https:\/\/fonts\.googleapis\.com\/css2?\?[^"'`)\s<>]+/g).concat('x?family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Instrument+Sans:wght@400..600')) for (const p of u.replace(/&amp;|&#038;/g, '&').split('?')[1].split('&')) {
  if (!p.startsWith('family=') || p.length < 9) continue
  const [fam, spec = ''] = decodeURIComponent(p.slice(7).replace(/\+/g, ' ')).split(':'), w = want[fam] ||= { variable: false, italic: false, weights: new Set([400]) }
  if (/\.\./.test(spec)) w.variable = true; if (/ital/.test(spec)) w.italic = true
  for (const x of spec.match(/\b[1-9]00\b/g) || []) if (!/^100,100i/.test(spec) || [400, 700].includes(+x)) w.weights.add(+x)
}
for (const [fam, w] of Object.entries(want)) {
  const slug = fam.toLowerCase().replace(/ /g, '-'), faces = []
  try {
    const dir = pack((w.variable ? '@fontsource-variable/' : '@fontsource/') + slug), files = fs.readdirSync(dir + '/files').filter(f => f.endsWith('.woff2'))
    for (const st of w.italic ? ['normal', 'italic'] : ['normal']) for (const sub of ['latin-ext', 'latin']) {
      const names = w.variable ? [['full', 'standard', 'opsz', 'wght'].map(a => `${slug}-${sub}-${a}-${st}.woff2`).find(f => files.includes(f))].filter(Boolean).map(f => [f, null]) : [...w.weights].sort().map(x => [`${slug}-${sub}-${x}-${st}.woff2`, x]).filter(([f]) => files.includes(f))
      for (const [f, x] of names) { put('cdn.jsdelivr.net/toolbox-fonts/' + f, `${dir}/files/${f}`); faces.push({ f, st, w: x || '100 900', sub, vary: !x }) }
    }
    if (faces.length) fonts[fam] = faces; else console.log('no font files', fam)
  } catch (e) { console.log('font left online', fam, e.message.slice(0, 100)) }
}
fs.writeFileSync(path.join(V, 'fonts.json'), JSON.stringify(fonts)); console.log(Object.keys(fonts).length + ' font families packed')
