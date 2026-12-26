// Downloads the latest code of every app into .src and builds the ones that need building.
// Name one or more repos to do only those: node scripts/build-apps.mjs meeting-notes
import fs from 'node:fs'; import path from 'node:path'; import { execSync, execFileSync } from 'node:child_process'
import { APPS, SRC } from './apps.mjs'
const only = process.argv.slice(2), ci = 'npm ci --ignore-scripts --no-audit --no-fund', inst = 'npm install --no-audit --no-fund'
const swap = (f, pairs) => { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of pairs) { if (s.includes(b)) continue; if (!s.includes(a)) throw new Error(`${f} has changed; update build-apps.mjs`); s = s.replaceAll(a, b) } fs.writeFileSync(f, s) }
const BUILD = {
  'meeting-notes': 'npm ci --no-audit --no-fund && npm run build',
  'make-it-pretty': 'cd frontend && npm ci --no-audit --no-fund && npm run build',
  'draw-your-font': `${inst} && npm run build:demo`,
  'stream-vault': `${inst} && npm run build`,
  'penecho-app': 'npm ci --no-audit --no-fund && npm run check:client',
  'OCode-web': `${inst} && npm run build`,
  'career-arsenal': `${ci} && npm install --no-save --ignore-scripts --no-audit --no-fund @fontsource-variable/inter && npm run build`,
  'body-compass': `${ci} && npm run build`
}
const BEFORE = {
  // The lockfile names a mirror; the official registry has the same files.
  'make-it-pretty': d => { const f = path.join(d, 'frontend/package-lock.json'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replaceAll('https://registry.npmmirror.com/', 'https://registry.npmjs.org/')) },
  // Same typeface, packed with the app instead of fetched from Google during the build.
  'career-arsenal': d => swap(path.join(d, 'app/layout.tsx'), [["import { Inter } from 'next/font/google'", "import localFont from 'next/font/local'"], ["Inter({ subsets: ['latin'] })", "localFont({ src: '../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', weight: '100 900' })"]]),
  'body-compass': () => { for (const k of ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY']) if (!process.env[k]) throw new Error(`Set ${k} first (see README)`) }
}
fs.mkdirSync(SRC, { recursive: true })
for (const { repo, toolbox } of APPS) {
  if (toolbox) continue
  if (only.length && !only.includes(repo)) continue
  const d = path.join(SRC, repo); console.log('\n== ' + repo)
  if (!fs.existsSync(path.join(d, '.git'))) execFileSync('git', ['clone', '-q', '--depth', '1', `https://github.com/nikkimasani/${repo}`, d], { stdio: 'inherit' })
  BEFORE[repo]?.(d)
  if (BUILD[repo]) execSync(BUILD[repo], { cwd: d, stdio: 'inherit', env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' } })
}
