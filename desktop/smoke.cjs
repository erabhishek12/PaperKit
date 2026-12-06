// Headless smoke test of the real Electron shell (app:// protocol + window).
const { app, BrowserWindow, protocol } = require('electron');
const path = require('path'); const fs = require('fs');
const APP_DIR = path.join(__dirname, 'app');
const MIME = { '.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.gz':'application/gzip','.ico':'image/x-icon' };
const ISO = { 'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp','Cross-Origin-Resource-Policy':'same-origin' };
protocol.registerSchemesAsPrivileged([{ scheme:'app', privileges:{ standard:true, secure:true, supportFetchAPI:true, corsEnabled:true, stream:true } }]);
app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-dev-shm-usage');
const errors = [];
app.whenReady().then(async () => {
  protocol.handle('app', async (req) => {
    let p = decodeURIComponent(new URL(req.url).pathname); if (p==='/'||p==='') p='/index.html';
    const fp = path.normalize(path.join(APP_DIR, p));
    if (!fp.startsWith(APP_DIR)) return new Response('forbidden',{status:403});
    try { const d = await fs.promises.readFile(fp); return new Response(d,{status:200,headers:{'Content-Type':MIME[path.extname(fp).toLowerCase()]||'application/octet-stream',...ISO}}); }
    catch { try { const i=await fs.promises.readFile(path.join(APP_DIR,'index.html')); return new Response(i,{status:200,headers:{'Content-Type':'text/html; charset=utf-8',...ISO}}); } catch { return new Response('nf',{status:404}); } }
  });
  const win = new BrowserWindow({ width:1280, height:820, show:false, webPreferences:{ preload:path.join(__dirname,'preload.cjs'), contextIsolation:true, nodeIntegration:false, sandbox:false } });
  win.webContents.setUserAgent(win.webContents.getUserAgent()+' PaperKitDesktop/1.15');
  win.webContents.on('console-message', (_e, level, msg) => { if (level>=3) errors.push(msg); });
  win.webContents.on('page-error', (_e, err) => errors.push(String(err)));
  await win.loadURL('app://./index.html');
  await new Promise((r)=>setTimeout(r,2500));
  const res = await win.webContents.executeJavaScript(`(() => ({
    title: document.title,
    desktop: document.body.classList.contains('desktop'),
    isolated: self.crossOriginIsolated === true,
    loginwall: document.querySelectorAll('.loginwall').length,
    homeCards: document.querySelectorAll('.toolgrid a, .toolgrid button, [class*=tool]').length,
    rail: !!document.querySelector('.rail'),
    bridge: !!window.paperkitDesktop,
  }))()`);
  console.log('SMOKE RESULT', JSON.stringify(res));
  console.log('ERRORS', JSON.stringify(errors.slice(0,5)));
  await win.webContents.capturePage().then((img)=>fs.writeFileSync('/home/user/paperkit/audit-v20/desktop-electron-smoke.png', img.toPNG())).catch(()=>{});
  const ok = res.desktop && res.isolated && res.loginwall===0 && res.homeCards>5 && res.bridge && errors.length===0;
  console.log(ok ? 'SMOKE PASS' : 'SMOKE FAIL');
  app.exit(ok?0:1);
});
