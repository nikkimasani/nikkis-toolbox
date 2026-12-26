// Bloom updates affect only sandboxed renderer assets. Require the two
// independent production deploys to agree, then verify every file locally.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const hosts = [
  'https://toolbox-nine-eta.vercel.app/bloom/',
  'https://nikkis-toolbox-cloudflare.pages.dev/bloom/',
];
const assets = [
  'index.html',
  'core.js',
  'planner.js',
  'garden.js',
  'links.js',
  'vault.js',
  'start.js',
  'bloom.css',
  'manifest.webmanifest',
  '180.png',
  '192.png',
  '512.png',
  'sw.js',
];
const hash = (data) => crypto.createHash('sha256').update(data).digest('hex');
function checked(dir) {
  try {
    const m = JSON.parse(fs.readFileSync(path.join(dir, 'release.json'), 'utf8'));
    if (!Number.isSafeInteger(m.build) || m.build < 1) return 0;
    return assets.every((name) => hash(fs.readFileSync(path.join(dir, name))) === m.files[name])
      ? m.build
      : 0;
  } catch {
    return 0;
  }
}
async function get(url) {
  const r = await fetch(url, {
    signal: AbortSignal.timeout(10000),
    redirect: 'error',
    credentials: 'omit',
    cache: 'no-store',
  });
  if (!r.ok) throw Error('Offline');
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length > 1500000) throw Error('Invalid size');
  return buf;
}
async function stage(folder, current) {
  const [a, b] = await Promise.all(hosts.map((h) => get(h + 'release.json')));
  if (!a.equals(b)) return;
  const m = JSON.parse(a);
  if (!Number.isSafeInteger(m.build) || m.build <= current) return;
  fs.mkdirSync(folder, { recursive: true });
  const dir = fs.mkdtempSync(path.join(folder, 'pending-'));
  try {
    for (const name of assets) {
      const buf = await get(hosts[0] + name);
      if (hash(buf) !== m.files[name]) throw Error('Incomplete release');
      fs.writeFileSync(path.join(dir, name), buf);
    }
    fs.writeFileSync(path.join(dir, 'release.json'), a);
    if (checked(dir) !== m.build) throw Error('Invalid release');
    fs.renameSync(dir, path.join(folder, String(m.build)));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
module.exports = function choose(dataDir, fallback) {
  const folder = path.join(dataDir, 'bloom-releases');
  let dir = fallback,
    current = checked(fallback);
  try {
    const versions = fs
      .readdirSync(folder)
      .filter((x) => /^\d+$/.test(x))
      .map(Number)
      .sort((a, b) => b - a);
    for (const v of versions)
      if (v > current && checked(path.join(folder, String(v))) === v) {
        dir = path.join(folder, String(v));
        current = v;
        break;
      }
  } catch {}
  stage(folder, current).catch(() => {});
  return dir;
};
