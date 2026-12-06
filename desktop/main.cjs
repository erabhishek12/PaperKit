// PaperKit Desktop — Electron main process.
// Serves the built web app from a privileged app:// scheme (correct MIME types,
// cross-origin isolation so the OCR / AI engines can use WASM threads), wraps it
// in a native window, and adds the desktop essentials: menus + shortcuts, an
// Open-file dialog, a native Save-as dialog for every export, drag & drop (handled
// in the renderer), single-instance, and external links opening in the browser.
// Everything runs locally — no network is required at any point.
const { app, BrowserWindow, protocol, dialog, Menu, shell, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const APP_DIR = path.join(__dirname, 'app');
const VERSION = '1.15';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.gz': 'application/gzip', '.txt': 'text/plain; charset=utf-8', '.mp4': 'video/mp4',
  '.webm': 'video/webm', '.onnx': 'application/octet-stream', '.bin': 'application/octet-stream',
  '.traineddata': 'application/octet-stream', '.map': 'application/json',
};
const mimeFor = (p) => MIME[path.extname(p).toLowerCase()] || 'application/octet-stream';

// Cross-origin isolation headers let SharedArrayBuffer exist -> multi-threaded
// WASM (faster OCR + background removal). Every asset is same-origin (app://).
const ISOLATION = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

let win = null;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
}

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, codeCache: true } },
]);

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 940, minHeight: 620,
    backgroundColor: '#0d0f1e', title: 'PaperKit', show: false,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true, nodeIntegration: false, sandbox: false, spellcheck: false,
    },
  });
  win.webContents.setUserAgent(win.webContents.getUserAgent() + ` PaperKitDesktop/${VERSION}`);
  win.once('ready-to-show', () => win.show());
  win.loadURL('app://./index.html');

  // External links open in the system browser, never inside the app window.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('app://')) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); }
  });

  // Native Save-as dialog for every file the app exports.
  win.webContents.session.on('will-download', (e, item) => {
    const target = dialog.showSaveDialogSync(win, { title: 'Save file', defaultPath: item.getFilename() });
    if (target) item.setSavePath(target); else e.preventDefault();
  });

  win.on('closed', () => { win = null; });
}

async function openFiles() {
  if (!win) return;
  const r = await dialog.showOpenDialog(win, {
    title: 'Open files in PaperKit', properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Documents & images', extensions: ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'docx', 'xlsx', 'txt'] },
      { name: 'All files', extensions: ['*'] },
    ],
  });
  if (r.canceled || !r.filePaths.length) return;
  const list = [];
  for (const fp of r.filePaths) {
    try {
      const data = await fs.promises.readFile(fp);
      list.push({ name: path.basename(fp), type: mimeFor(fp), data: data.toString('base64') });
    } catch { /* skip unreadable */ }
  }
  if (list.length) win.webContents.send('paperkit:open-files', list);
}

function buildMenu() {
  const template = [
    { label: 'File', submenu: [
      { label: 'Open files…', accelerator: 'CmdOrCtrl+O', click: openFiles },
      { type: 'separator' },
      { label: 'Exit', accelerator: 'CmdOrCtrl+Q', click: () => app.quit() },
    ] },
    { label: 'Edit', submenu: [
      { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
      { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' },
    ] },
    { label: 'View', submenu: [
      { role: 'reload' }, { role: 'forceReload' }, { type: 'separator' },
      { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' },
      { role: 'togglefullscreen' }, { role: 'toggleDevTools' },
    ] },
    { label: 'Help', submenu: [
      { label: 'About PaperKit Desktop', click: () => dialog.showMessageBox(win, {
        type: 'info', title: 'PaperKit Desktop', message: `PaperKit Desktop v${VERSION}`,
        detail: '99 PDF, image and everyday tools. Runs fully offline — your files never leave this computer.',
      }) },
    ] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(() => {
  protocol.handle('app', async (request) => {
    const u = new URL(request.url);
    let p = decodeURIComponent(u.pathname);
    if (p === '/' || p === '') p = '/index.html';
    const filePath = path.normalize(path.join(APP_DIR, p));
    if (!filePath.startsWith(APP_DIR)) return new Response('Forbidden', { status: 403 });
    try {
      const data = await fs.promises.readFile(filePath);
      return new Response(data, { status: 200, headers: { 'Content-Type': mimeFor(filePath), 'Cache-Control': 'no-cache', ...ISOLATION } });
    } catch {
      try {
        const idx = await fs.promises.readFile(path.join(APP_DIR, 'index.html'));
        return new Response(idx, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', ...ISOLATION } });
      } catch { return new Response('Not found', { status: 404 }); }
    }
  });

  ipcMain.handle('paperkit:open-external', (_e, url) => { if (/^https?:/i.test(url)) return shell.openExternal(url); });

  buildMenu();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
