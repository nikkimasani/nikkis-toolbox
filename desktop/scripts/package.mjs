// Makes the Windows installer. Off Windows, the uninstaller is read out of the installer instead of being run under Wine.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'
if (process.platform !== 'win32') {
  const f = 'node_modules/app-builder-lib/out/targets/nsis/NsisTarget.js', a = 'if ((0, macosVersion_1.isMacOsCatalina)())', b = 'if (process.platform !== "win32")', s = fs.readFileSync(f, 'utf8')
  if (s.includes(a)) fs.writeFileSync(f, s.replace(a, b)); else if (!s.includes(b)) throw new Error('electron-builder has changed; check scripts/package.mjs')
}
execFileSync(process.execPath, ['node_modules/electron-builder/cli.js', '--win', 'nsis', '--x64'], { stdio: 'inherit' })
