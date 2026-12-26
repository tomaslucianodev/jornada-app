const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('api', {
  load: () => ipcRenderer.invoke('load'),
  saveSync: s => ipcRenderer.sendSync('saveSync', s),
  info: () => ipcRenderer.invoke('info'),
  chooseDir: () => ipcRenderer.invoke('chooseDir'),
  backupNow: () => ipcRenderer.invoke('backupNow'),
  syncInfo: () => ipcRenderer.invoke('syncInfo'),
  syncSet: v => ipcRenderer.invoke('syncSet', v),
  syncDir: () => ipcRenderer.invoke('syncDir'),
  syncNow: () => ipcRenderer.invoke('syncNow'),
  updInfo: () => ipcRenderer.invoke('updInfo'),
  updSet: v => ipcRenderer.invoke('updSet', v),
  updCheck: m => ipcRenderer.invoke('updCheck', m),
  updInstall: () => ipcRenderer.invoke('updInstall'),
  updSnooze: v => ipcRenderer.invoke('updSnooze', v),
  onUpdProgress: cb => ipcRenderer.on('upd-progress', (e, p) => cb(p)),
  backupSet: v => ipcRenderer.invoke('backupSet', v),
  pdf: n => ipcRenderer.invoke('pdf', n),
  setBackground: v => ipcRenderer.invoke('setBackground', v)
});
