// Shell fonts, app icons, and lighter copies of very large pictures (same look and file names, WebP inside).
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp'
const F = 'vendor/cdn.jsdelivr.net/toolbox-fonts/'; fs.mkdirSync('app/ui/fonts', { recursive: true })
fs.copyFileSync(F + 'bricolage-grotesque-latin-standard-normal.woff2', 'app/ui/fonts/bricolage.woff2'); fs.copyFileSync(F + 'instrument-sans-latin-standard-normal.woff2', 'app/ui/fonts/instrument.woff2')
const ico = async src => { const sizes = [16, 24, 32, 48, 64, 128, 256], pngs = await Promise.all(sizes.map(s => sharp(src, { density: 384 }).resize(s, s, { fit: 'contain', background: '#0000' }).png().toBuffer()))
  const h = Buffer.alloc(6 + 16 * sizes.length); h.writeUInt16LE(1, 2); h.writeUInt16LE(sizes.length, 4); let off = h.length
  sizes.forEach((s, i) => { const p = 6 + 16 * i; h[p] = h[p + 1] = s % 256; h.writeUInt16LE(1, p + 4); h.writeUInt16LE(32, p + 6); h.writeUInt32LE(pngs[i].length, p + 8); h.writeUInt32LE(off, p + 12); off += pngs[i].length }); return Buffer.concat([h, ...pngs]) }
fs.mkdirSync('icons', { recursive: true }); fs.mkdirSync('app/icons', { recursive: true }); fs.mkdirSync('build', { recursive: true })
for (const a of JSON.parse(fs.readFileSync('app/apps.json'))) { const m = 'app/ui/marks/' + a.mark; fs.writeFileSync(`icons/${a.key}.ico`, await ico(m)); await sharp(m, { density: 384 }).resize(128, 128).png().toFile(`app/icons/${a.key}.png`) }
const own = (process.env.TOOLBOX_REPO || '..') + '/icon-512.svg'
fs.writeFileSync('build/icon.ico', await ico(own)); await sharp(own, { density: 200 }).resize(256, 256).png().toFile('app/icon.png')
let before = 0, after = 0
const walk = async d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { await walk(f); continue }
  if (!/\.png$/i.test(e.name) || fs.statSync(f).size < 200e3) continue
  const src = fs.readFileSync(f); if (src.subarray(8, 12).toString() === 'WEBP') continue
  let out; try { out = await sharp(src).webp({ quality: 90, effort: 4 }).toBuffer() } catch { console.log("left as is (damaged picture):", f); continue } before += src.length; after += Math.min(out.length, src.length); if (out.length < src.length * .8) fs.writeFileSync(f, out) } }
await walk('content'); console.log(`pictures ${(before / 1e6) | 0} MB -> ${(after / 1e6) | 0} MB`)
