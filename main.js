const { app, BrowserWindow, Menu, session, ipcMain, nativeTheme, nativeImage, shell, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
const windows = new Map(); // profil kimliği -> pencere
const ready = new WeakSet();
let shield = true, blocked = 0, downloadId = 0;
const ads = ['doubleclick.net', 'googlesyndication.com', 'googleadservices.com', 'google-analytics.com', 'adservice.google.com', 'adnxs.com', 'taboola.com', 'outbrain.com', 'criteo.com', 'scorecardresearch.com', 'hotjar.com', 'amazon-adsystem.com', 'pubmatic.com', 'rubiconproject.com', 'quantserve.com', 'connect.facebook.net'];
const safeId = id => String(id || '').replace(/[^a-z0-9]/gi, '');
const argProfile = argv => safeId(argv.find(a => a.startsWith('--profile='))?.slice(10)) || 'ana';
const send = (wc, ...a) => wc && !wc.isDestroyed() && wc.send(...a);

function setup(ses) {
  if (ready.has(ses)) return;
  ready.add(ses);
  const allowed = ['fullscreen', 'clipboard-sanitized-write'];
  ses.setPermissionRequestHandler((_w, p, cb) => cb(allowed.includes(p)));
  ses.setPermissionCheckHandler((_w, p) => allowed.includes(p));
  ses.webRequest.onBeforeRequest((d, cb) => {
    let host = '';
    try { host = new URL(d.url).hostname; } catch {}
    const cancel = shield && d.resourceType !== 'mainFrame' && ads.some(a => host === a || host.endsWith('.' + a));
    if (cancel) send(d.webContents?.hostWebContents, 'blocked', ++blocked);
    cb({ cancel });
  });
  ses.on('will-download', (_e, item, wc) => {
    const id = ++downloadId, host = wc.hostWebContents;
    const report = state => send(host, 'download', { id, state, name: item.getFilename(),
      ratio: item.getTotalBytes() ? item.getReceivedBytes() / item.getTotalBytes() : 0 });
    item.on('updated', () => report('progressing'));
    item.once('done', (_ev, state) => report(state));
  });
}

app.on('web-contents-created', (_, wc) => {
  wc.on('will-attach-webview', (_e, prefs) => {
    delete prefs.preload;
    Object.assign(prefs, { nodeIntegration: false, contextIsolation: true, sandbox: true });
  });
  if (wc.getType() !== 'webview') return;
  setup(wc.session);
  const tell = (cmd, arg) => send(wc.hostWebContents, 'cmd', cmd + (wc.session.isPersistent() ? '' : 'private'), arg);
  const open = url => /^https?:/i.test(url) && tell('open', url);
  wc.setWindowOpenHandler(({ url }) => { open(url); return { action: 'deny' }; });
  wc.on('context-menu', (_e, p) => {
    const nav = wc.navigationHistory, sel = p.selectionText.trim();
    Menu.buildFromTemplate([
      { label: 'Geri', enabled: nav.canGoBack(), click: () => nav.goBack() },
      { label: 'İleri', enabled: nav.canGoForward(), click: () => nav.goForward() },
      { label: 'Yenile', click: () => wc.reload() },
      { type: 'separator' },
      p.linkURL && { label: 'Bağlantıyı yeni sekmede aç', click: () => open(p.linkURL) },
      p.linkURL && { label: 'Bağlantıyı kopyala', click: () => clipboard.writeText(p.linkURL) },
      p.mediaType === 'image' && { label: 'Resmi kaydet', click: () => wc.downloadURL(p.srcURL) },
      sel && { label: 'Kopyala', role: 'copy' },
      sel && { label: 'Seçimi ara', click: () => tell('search', sel) },
      p.isEditable && { label: 'Yapıştır', role: 'paste' }
    ].filter(Boolean)).popup({ window: BrowserWindow.fromWebContents(wc.hostWebContents) });
  });
});

function openProfile(id, profileName = '') {
  const old = windows.get(id);
  if (old) { if (old.isMinimized()) old.restore(); return old.focus(); }
  const win = new BrowserWindow({
    width: 1320, height: 840, minWidth: 720, minHeight: 480, title: 'Pusula',
    icon: path.join(__dirname, 'build/icon.png'), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), webviewTag: true }
  });
  windows.set(id, win);
  win.on('closed', () => windows.delete(id));
  win.loadFile('index.html', { query: { profile: id, profileName } });
}

ipcMain.on('profile', (_e, id, name) => openProfile(safeId(id), String(name || '').slice(0, 30)));
ipcMain.handle('wipe', async (_e, id) => {
  if (windows.has(id) || id === 'ana') return false;
  const ses = session.fromPartition('persist:p-' + safeId(id));
  await ses.clearStorageData(); await ses.clearCache(); await ses.clearAuthCache();
  return true;
});
ipcMain.handle('desktop', (_e, id, name) => {
  if (process.platform !== 'win32') return false;
  const file = path.join(app.getPath('desktop'), `Pusula - ${String(name).replace(/[\\/:*?"<>|]/g, '')}.lnk`);
  return shell.writeShortcutLink(file, {
    target: process.env.PORTABLE_EXECUTABLE_FILE || process.execPath,
    args: (app.isPackaged ? '' : `"${__dirname}" `) + '--profile=' + safeId(id)
  });
});
ipcMain.on('shield', (_e, on) => { shield = on; });
ipcMain.on('clearprivate', (_e, id) => { const s = session.fromPartition('private-' + safeId(id)); s.clearStorageData(); s.clearCache(); s.clearAuthCache(); });
ipcMain.on('theme', () => { nativeTheme.themeSource = nativeTheme.shouldUseDarkColors ? 'light' : 'dark'; });
ipcMain.on('downloads', () => shell.openPath(app.getPath('downloads')));
ipcMain.on('shot', (e, url) => {
  const file = path.join(app.getPath('downloads'), `pusula-${Date.now()}.png`);
  fs.writeFile(file, nativeImage.createFromDataURL(url).toPNG(),
    err => send(e.sender, 'download', { id: 'shot' + Date.now(), state: err ? 'interrupted' : 'completed', name: path.basename(file), ratio: 1 }));
});

const keys = {
  'CmdOrCtrl+T': 'new', 'CmdOrCtrl+W': 'close', 'CmdOrCtrl+Shift+T': 'reopen', 'CmdOrCtrl+L': 'omni', 'CmdOrCtrl+K': 'omni',
  'CmdOrCtrl+R': 'reload', 'F5': 'reload', 'CmdOrCtrl+F': 'find', 'CmdOrCtrl+D': 'star', 'CmdOrCtrl+B': 'side',
  'Alt+Left': 'back', 'Alt+Right': 'forward', 'Ctrl+Tab': 'next', 'Ctrl+Shift+Tab': 'prev',
  'CmdOrCtrl+=': 'zoomin', 'CmdOrCtrl+-': 'zoomout', 'CmdOrCtrl+0': 'zoomreset', 'CmdOrCtrl+Shift+N': 'private',
  'CmdOrCtrl+\\': 'split', 'CmdOrCtrl+Shift+R': 'reader', 'CmdOrCtrl+Shift+S': 'shot', 'CmdOrCtrl+Shift+M': 'profiles'
};

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (_e, argv) => openProfile(argProfile(argv)));
  app.whenReady().then(() => {
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: 'Pusula', submenu: [...Object.entries(keys).map(([accelerator, c]) =>
        ({ label: c, accelerator, click: (_i, w) => send(w?.webContents, 'cmd', c) })), { role: 'quit' }] },
      { role: 'editMenu' }
    ]));
    openProfile(argProfile(process.argv));
    app.on('activate', () => windows.size || openProfile('ana'));
  });
  app.on('window-all-closed', () => process.platform !== 'darwin' && app.quit());
}
