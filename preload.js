const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('native', {
  onCmd: f => ipcRenderer.on('cmd', (_e, c, a) => f(c, a)),
  onDownload: f => ipcRenderer.on('download', (_e, d) => f(d)),
  onBlocked: f => ipcRenderer.on('blocked', (_e, n) => f(n)),
  shield: on => ipcRenderer.send('shield', on),
  clearPrivate: id => ipcRenderer.send('clearprivate', id),
  profile: (id, name) => ipcRenderer.send('profile', id, name),
  wipe: id => ipcRenderer.invoke('wipe', id),
  desktop: (id, name) => ipcRenderer.invoke('desktop', id, name),
  shot: url => ipcRenderer.send('shot', url),
  theme: () => ipcRenderer.send('theme'),
  downloads: () => ipcRenderer.send('downloads')
});
