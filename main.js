'use strict';
const { app, BrowserWindow, ipcMain, dialog, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs/promises');
const updater = require('./updater');

let win = null;
let uiLang = 'de'; // Sprache der Oberfläche (kommt aus dem Fenster)

function fileFromArgs(argv) {
  return argv.slice(1).find((a) => /\.fxbro$/i.test(a)) || null;
}

async function sendOpenPath(p) {
  if (!win || !p) return;
  try {
    const data = await fs.readFile(p);
    win.webContents.send('open-path', p, new Uint8Array(data));
  } catch (e) { /* Datei nicht lesbar */ }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1100,
    minHeight: 640,
    title: 'FX Bro',
    backgroundColor: '#0f1014',
    icon: path.join(__dirname, 'src', 'icon.png'),
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.webContents.once('did-finish-load', () => sendOpenPath(fileFromArgs(process.argv)));
  updater.init(win);

  // Ungespeicherte Änderungen beim Schließen abfragen
  win.webContents.on('will-prevent-unload', (e) => {
    // Beim Neustart fürs Update nicht nachfragen – das Projekt ist im Programm gesichert
    if (updater.isQuittingForUpdate()) { e.preventDefault(); return; }
    const en = uiLang === 'en';
    const choice = dialog.showMessageBoxSync(win, {
      type: 'question',
      buttons: en ? ['Save …', 'Close', 'Cancel'] : ['Speichern …', 'Schließen', 'Abbrechen'],
      defaultId: 0,
      cancelId: 2,
      noLink: true,
      title: en ? 'Close FX Bro' : 'FX Bro schließen',
      message: en ? 'Your project has unsaved changes.' : 'Dein Projekt hat ungespeicherte Änderungen.',
      detail: en
        ? 'FX Bro keeps your work and restores it the next time you start it. “Save …” also writes it to a .fxbro file.'
        : 'FX Bro merkt sich deine Arbeit und stellt sie beim nächsten Start wieder her. „Speichern …“ schreibt sie zusätzlich in eine .fxbro-Datei.',
    });
    if (choice === 1) e.preventDefault(); // schließen
    else if (choice === 0) win.webContents.send('save-and-close');
  });

  // Externe Links im Standardbrowser öffnen, sonst nirgendwohin navigieren
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^(https?|mailto):/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
}

ipcMain.on('set-language', (_e, lang) => { uiLang = lang === 'en' ? 'en' : 'de'; });

// Datei speichern – ohne bekannten Projektpfad mit Speichern-Dialog
ipcMain.handle('save-file', async (_e, { defaultPath, filters, data, path: target }) => {
  let p = typeof target === 'string' && /\.fxbro$/i.test(target) ? target : null;
  if (!p) {
    const r = await dialog.showSaveDialog(win, { defaultPath, filters });
    if (r.canceled || !r.filePath) return null;
    p = r.filePath;
  }
  await fs.writeFile(p, Buffer.from(data));
  return p;
});

// Mehrere Dateien in einen Ordner speichern (Export aller Effekte)
ipcMain.handle('save-to-folder', async (_e, { files }) => {
  const en = uiLang === 'en';
  const r = await dialog.showOpenDialog(win, {
    title: en ? 'Choose a folder for the export' : 'Ordner für den Export wählen',
    buttonLabel: en ? 'Export here' : 'Hierhin exportieren',
    properties: ['openDirectory', 'createDirectory'],
  });
  if (r.canceled || !r.filePaths.length) return null;
  const dir = r.filePaths[0];
  let count = 0;
  for (const f of files || []) {
    // nur einfache Dateinamen mit passender Endung – nie in andere Ordner schreiben
    const name = path.basename(String(f.name || ''));
    if (!/\.(wav|vgm)$/i.test(name) || name !== f.name) continue;
    await fs.writeFile(path.join(dir, name), Buffer.from(f.data));
    count++;
  }
  return { folder: dir, count };
});

ipcMain.handle('open-file', async (_e, { filters }) => {
  const r = await dialog.showOpenDialog(win, { filters, properties: ['openFile'] });
  if (r.canceled || !r.filePaths.length) return null;
  const p = r.filePaths[0];
  const data = await fs.readFile(p);
  return { path: p, name: path.basename(p), data: new Uint8Array(data) };
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (_e, argv) => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
    sendOpenPath(fileFromArgs(argv));
  });
  app.whenReady().then(createWindow);
  app.on('window-all-closed', () => app.quit());
}
