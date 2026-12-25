// Puts the Toolbox icon and name on the Windows program without needing Windows.
const fs = require('fs'), path = require('path')
exports.default = async ctx => {
  if (ctx.electronPlatformName !== 'win32') return
  const PE = require('pe-library'), R = require('resedit'), f = path.join(ctx.appOutDir, 'Nikkis Toolbox.exe')
  const exe = PE.NtExecutable.from(fs.readFileSync(f), { ignoreCert: true }), res = PE.NtExecutableResource.from(exe)
  const ico = R.Data.IconFile.from(fs.readFileSync('build/icon.ico')), g = R.Resource.IconGroupEntry.fromEntries(res.entries)[0]
  R.Resource.IconGroupEntry.replaceIconsForResource(res.entries, g ? g.id : 1, g ? g.lang : 1033, ico.icons.map(i => i.data))
  const v = R.Resource.VersionInfo.fromEntries(res.entries)[0], l = v.getAllLanguagesForStringValues()[0], n = ctx.packager.appInfo.version.split('.').map(Number)
  v.setFileVersion(n[0], n[1], n[2], 0, l.lang); v.setProductVersion(n[0], n[1], n[2], 0, l.lang)
  v.setStringValues(l, { ProductName: "Nikki's Toolbox", FileDescription: "Nikki's Toolbox", CompanyName: 'Nikki Masani', LegalCopyright: 'Nikki Masani', OriginalFilename: 'Nikkis Toolbox.exe', InternalName: 'Nikkis Toolbox' })
  v.outputToResourceEntries(res.entries); res.outputResource(exe); fs.writeFileSync(f, Buffer.from(exe.generate()))
}
