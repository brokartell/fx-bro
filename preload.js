'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('native', {
  saveFile: (opts) => ipcRenderer.invoke('save-file', opts),
  openFile: (opts) => ipcRenderer.invoke('open-file', opts),
  onOpenPath: (cb) => ipcRenderer.on('open-path', (_e, p, data) => cb(p, data)),
  onSaveAndClose: (cb) => ipcRenderer.on('save-and-close', () => cb()),
  setLanguage: (lang) => ipcRenderer.send('set-language', lang),
});
