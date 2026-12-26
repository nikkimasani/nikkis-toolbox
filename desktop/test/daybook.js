// Writes in Daybook with every connection refused, then checks it is still there on the next start. Run twice with the same TOOLBOX_DATA.
process.env.TOOLBOX_TEST = '1'; const fs = require('fs'), path = require('path'), { app } = require('electron')
app.commandLine.appendSwitch('no-sandbox'); app.commandLine.appendSwitch('use-gl', 'angle'); app.commandLine.appendSwitch('use-angle', 'swiftshader'); app.commandLine.appendSwitch('proxy-server', '127.0.0.1:9')
app.setAppPath && app.setAppPath(path.join(__dirname, '..'))
const T = require('../app/main.js'), wait = ms => new Promise(r => setTimeout(r, ms))
app.whenReady().then(async () => {
  while (!T.win) await wait(200); await wait(2000); T.openApp('daybook'); const wc = T.tabs.get('daybook').webContents; await wait(9000)
  const run = s => wc.executeJavaScript(s)
  console.log('## found', await run("JSON.stringify([all('task').map(t=>t.t),all('vis').length,Dash.on])"))
  await run("(async()=>{make('task',{t:'Desktop entry',d:today()});const c=document.createElement('canvas');c.width=c.height=300;const b=await new Promise(r=>c.toBlob(r,'image/jpeg'));make('vis',{b:'My 2027',a:await DaybookFiles.save(b)});if(!Dash.on)A.dOpen({},$('#dopen'))})()"); await wait(3500)
  if (process.env.SHOT) fs.writeFileSync(process.env.SHOT, (await wc.capturePage()).toPNG())
  await run("A.settings()"); console.log('## says', await run("$('#sync').textContent")); await wait(800); app.quit()
})
