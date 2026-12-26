const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('toolbox', {
  start: () => ipcRenderer.invoke('start'),
  open: key => ipcRenderer.send('open', key), show: key => ipcRenderer.send('show', key), close: key => ipcRenderer.send('close', key),
  menu: key => ipcRenderer.send('menu', key), appMenu: () => ipcRenderer.send('app-menu'), overlay: on => ipcRenderer.send('overlay', on),
  back: () => ipcRenderer.send('back'), reload: () => ipcRenderer.send('reload'),
  check: () => ipcRenderer.invoke('check'), notice: what => ipcRenderer.send('notice', what), copy: t => ipcRenderer.send('copy', t), online: () => ipcRenderer.send('online'),
  onState: f => ipcRenderer.on('state', (_e, s) => f(s)), onSearch: f => ipcRenderer.on('search', () => f())
})
