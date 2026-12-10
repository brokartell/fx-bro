'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('native', {
  saveFile: (opts) => ipcRenderer.invoke('save-file', opts),
  setLanguage: () => {}, // Platzhalter – Dialoge im Hauptprozess kommen später
});
