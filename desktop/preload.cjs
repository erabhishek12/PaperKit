// PaperKit Desktop — preload. Exposes a tiny, safe bridge to the renderer.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('paperkitDesktop', {
  isDesktop: true,
  version: '1.15',
  // Native "File > Open" dialog results arrive here as {name,type,data(base64)}[].
  onOpenFiles: (cb) => ipcRenderer.on('paperkit:open-files', (_e, list) => cb(list)),
  // Open an external http(s) link in the system browser.
  openExternal: (url) => ipcRenderer.invoke('paperkit:open-external', url),
});
