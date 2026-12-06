// Generates reference setup/warning screens + real app screenshots for the promo site.
// OS warning screens are accurate reference recreations (wording varies by OS version);
// app screens are captured from the built PaperKit app.
import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';

const OUT = '/home/user/promo/assets/setup';
const APP = 'http://localhost:5173';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });

const baseCss = `
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'Segoe UI',Roboto,Arial,sans-serif;-webkit-font-smoothing:antialiased}
  .hl{outline:3px solid #f6b93b;outline-offset:3px;border-radius:10px}
  .badge{position:absolute;top:14px;right:14px;background:rgba(16,35,63,.82);color:#fff;font-size:12px;font-weight:600;padding:6px 10px;border-radius:999px;letter-spacing:.02em}
`;

async function shot(name, html, width, height, scale = 2) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale });
  const page = await ctx.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(OUT, name) });
  await ctx.close();
  console.log('wrote', name);
}

const androidStatusBar = `
  <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 18px;font-size:13px;font-weight:600;color:#10233f">
    <span>9:41</span><span style="display:flex;gap:6px;align-items:center">
      <svg width="16" height="12" viewBox="0 0 16 12"><path d="M1 9h2v2H1zM5 6h2v5H5zM9 3h2v8H9zM13 0h2v11h-2z" fill="#10233f"/></svg>
      <svg width="18" height="12" viewBox="0 0 18 12"><path d="M9 11 1 4a11 11 0 0 1 16 0z" fill="#10233f"/></svg>
      <svg width="22" height="12" viewBox="0 0 22 12"><rect x="1" y="2" width="18" height="8" rx="2" fill="none" stroke="#10233f" stroke-width="1.5"/><rect x="3" y="4" width="12" height="4" rx="1" fill="#10233f"/><rect x="20" y="4" width="2" height="4" rx="1" fill="#10233f"/></svg>
    </span>
  </div>`;

// ---------------- Android: browser download warning ----------------
await shot('android-download-warning.png', `<!doctype html><html><head><style>${baseCss}
  body{background:#f2f5fb;height:844px;position:relative}
  .page{padding:0 18px}
  .url{background:#fff;border-radius:999px;padding:10px 16px;font-size:14px;color:#41546f;display:flex;gap:8px;align-items:center;margin:8px 0 18px}
  .dim{position:absolute;inset:0;background:rgba(16,35,63,.35)}
  .sheet{position:absolute;left:0;right:0;bottom:0;background:#fff;border-radius:22px 22px 0 0;padding:22px 20px 28px;box-shadow:0 -18px 50px -20px rgba(16,35,63,.4)}
  .file{display:flex;gap:12px;align-items:center;margin-bottom:14px}
  .ic{width:44px;height:44px;border-radius:12px;background:#e8f0fe;display:grid;place-items:center;color:#17408f;font-weight:700}
  h2{font-size:17px;color:#10233f;margin-bottom:6px}
  p{font-size:14px;color:#41546f;line-height:1.5}
  .row{display:flex;gap:12px;margin-top:18px}
  button{flex:1;padding:13px;border-radius:999px;font-size:15px;font-weight:600;border:1.5px solid #e3e9f4;background:#fff;color:#10233f}
  .keep{background:#2f6fe4;border-color:#2f6fe4;color:#fff}
</style></head><body>
  ${androidStatusBar}
  <div class="page"><div class="url">🔒 paperkittoll.netlify.app/android.html</div>
    <div style="background:#fff;border-radius:16px;padding:18px"><h2>Download PaperKit</h2><p>PaperKit-1.15.apk · 34.1 MB</p></div>
  </div>
  <div class="dim"></div>
  <div class="sheet">
    <div class="file"><div class="ic">APK</div><div><h2>PaperKit-1.15.apk</h2><p>34.1 MB · paperkittoll.netlify.app</p></div></div>
    <p>This type of file can harm your device. Do you want to keep <b>PaperKit-1.15.apk</b> anyway?</p>
    <div class="row"><button>Discard</button><button class="keep hl">Keep</button></div>
  </div>
  <div class="badge">Reference screen</div>
</body></html>`, 390, 844);

// ---------------- Android: allow unknown source ----------------
await shot('android-unknown-source.png', `<!doctype html><html><head><style>${baseCss}
  body{background:#f2f5fb;height:844px;position:relative}
  .appbar{display:flex;align-items:center;gap:12px;padding:14px 18px;background:#fff;border-bottom:1px solid #e3e9f4}
  .appbar h1{font-size:18px;color:#10233f}
  .card{background:#fff;margin:16px;border-radius:18px;padding:18px;box-shadow:0 8px 24px -18px rgba(16,35,63,.3)}
  .row{display:flex;justify-content:space-between;align-items:center;gap:14px}
  .app{display:flex;gap:12px;align-items:center}
  .ic{width:42px;height:42px;border-radius:12px;background:#e8f0fe;display:grid;place-items:center;color:#17408f;font-weight:700}
  h2{font-size:16px;color:#10233f}
  p{font-size:13.5px;color:#41546f;line-height:1.5;margin-top:4px}
  .toggle{width:52px;height:30px;border-radius:999px;background:#2f6fe4;position:relative;flex:none}
  .toggle::after{content:'';position:absolute;top:3px;right:3px;width:24px;height:24px;border-radius:50%;background:#fff}
  .note{margin:0 16px;font-size:13px;color:#7c8ba1;line-height:1.5}
</style></head><body>
  ${androidStatusBar}
  <div class="appbar"><span style="font-size:20px">←</span><h1>Install unknown apps</h1></div>
  <div class="card">
    <div class="row">
      <div class="app"><div class="ic">C</div><div><h2>Chrome</h2><p>Allow from this source</p></div></div>
      <div class="toggle hl" role="switch" aria-checked="true"></div>
    </div>
  </div>
  <p class="note">Your phone and personal data are more vulnerable to attack by apps from unknown sources. Turn this back off after installing PaperKit.</p>
  <div class="card"><div class="row"><div class="app"><div class="ic">F</div><div><h2>Files</h2><p>Not allowed</p></div></div><div class="toggle" style="background:#e3e9f4"></div></div></div>
  <div class="badge">Reference screen</div>
</body></html>`, 390, 844);

// ---------------- Android: Play Protect blocked ----------------
await shot('android-play-protect.png', `<!doctype html><html><head><style>${baseCss}
  body{background:#f2f5fb;height:844px;position:relative}
  .dim{position:absolute;inset:0;background:rgba(16,35,63,.45)}
  .dialog{position:absolute;left:22px;right:22px;top:50%;transform:translateY(-50%);background:#fff;border-radius:24px;padding:24px;box-shadow:0 28px 60px -28px rgba(16,35,63,.5)}
  .shield{width:52px;height:52px;border-radius:16px;background:#fdecec;color:#e11d48;display:grid;place-items:center;margin-bottom:14px}
  h2{font-size:19px;color:#10233f;margin-bottom:8px}
  p{font-size:14px;color:#41546f;line-height:1.55}
  .app{display:flex;gap:12px;align-items:center;background:#f2f5fb;border-radius:14px;padding:12px;margin:16px 0}
  .ic{width:40px;height:40px;border-radius:11px;background:#2f6fe4;color:#fff;display:grid;place-items:center;font-weight:700}
  .actions{display:flex;flex-direction:column;gap:10px;margin-top:16px}
  button{padding:13px;border-radius:999px;font-size:15px;font-weight:600;border:1.5px solid #e3e9f4;background:#fff;color:#10233f}
  .install{background:#2f6fe4;border-color:#2f6fe4;color:#fff}
  .link{color:#17408f;font-weight:600;font-size:14px;text-align:center;margin-top:10px}
</style></head><body>
  ${androidStatusBar}
  <div class="dim"></div>
  <div class="dialog">
    <div class="shield"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6l7-3z"/><path d="M12 8v5M12 16h.01"/></svg></div>
    <h2>Blocked by Play Protect</h2>
    <p>Play Protect doesn’t recognize this app’s developer. Apps from unknown developers can sometimes be unsafe.</p>
    <div class="app"><div class="ic">P</div><div><b style="color:#10233f">PaperKit</b><p style="margin:0">PaperKit-1.15.apk</p></div></div>
    <div class="actions"><button class="install hl">Install anyway</button><button>OK</button></div>
    <div class="link">More details</div>
  </div>
  <div class="badge">Reference screen</div>
</body></html>`, 390, 844);

// ---------------- Android: package installer ----------------
await shot('android-install.png', `<!doctype html><html><head><style>${baseCss}
  body{background:#f2f5fb;height:844px;position:relative}
  .dim{position:absolute;inset:0;background:rgba(16,35,63,.35)}
  .dialog{position:absolute;left:22px;right:22px;top:50%;transform:translateY(-50%);background:#fff;border-radius:24px;padding:26px;text-align:center}
  .ic{width:72px;height:72px;border-radius:20px;background:#2f6fe4;color:#fff;display:grid;place-items:center;font-size:30px;font-weight:700;margin:0 auto 14px}
  h2{font-size:20px;color:#10233f;margin-bottom:6px}
  p{font-size:14px;color:#41546f;line-height:1.5}
  .row{display:flex;gap:12px;margin-top:22px}
  button{flex:1;padding:13px;border-radius:999px;font-size:15px;font-weight:600;border:1.5px solid #e3e9f4;background:#fff;color:#10233f}
  .install{background:#2f6fe4;border-color:#2f6fe4;color:#fff}
</style></head><body>
  ${androidStatusBar}<div class="dim"></div>
  <div class="dialog"><div class="ic">P</div><h2>PaperKit</h2><p>Do you want to install this app?</p><p style="margin-top:8px;font-size:13px;color:#7c8ba1">It doesn’t require any special access.</p>
    <div class="row"><button>Cancel</button><button class="install hl">Install</button></div>
  </div><div class="badge">Reference screen</div>
</body></html>`, 390, 844);

// ---------------- Android: app installed ----------------
await shot('android-open.png', `<!doctype html><html><head><style>${baseCss}
  body{background:#f2f5fb;height:844px;position:relative}
  .dim{position:absolute;inset:0;background:rgba(16,35,63,.35)}
  .dialog{position:absolute;left:22px;right:22px;top:50%;transform:translateY(-50%);background:#fff;border-radius:24px;padding:26px;text-align:center}
  .ok{width:64px;height:64px;border-radius:50%;background:#e7f6ec;color:#3f9d4f;display:grid;place-items:center;margin:0 auto 14px}
  h2{font-size:20px;color:#10233f;margin-bottom:6px}
  p{font-size:14px;color:#41546f}
  .row{display:flex;gap:12px;margin-top:22px}
  button{flex:1;padding:13px;border-radius:999px;font-size:15px;font-weight:600;border:1.5px solid #e3e9f4;background:#fff;color:#10233f}
  .open{background:#2f6fe4;border-color:#2f6fe4;color:#fff}
</style></head><body>
  ${androidStatusBar}<div class="dim"></div>
  <div class="dialog"><div class="ok"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4.5 12.5l5 5 10-11"/></svg></div>
    <h2>App installed</h2><p>PaperKit is ready to use.</p>
    <div class="row"><button>Done</button><button class="open hl">Open</button></div>
  </div><div class="badge">Reference screen</div>
</body></html>`, 390, 844);

// ---------------- Android: notification permission ----------------
await shot('android-notification.png', `<!doctype html><html><head><style>${baseCss}
  body{background:#f2f5fb;height:844px;position:relative}
  .dim{position:absolute;inset:0;background:rgba(16,35,63,.35)}
  .dialog{position:absolute;left:22px;right:22px;top:50%;transform:translateY(-50%);background:#fff;border-radius:24px;padding:24px}
  h2{font-size:18px;color:#10233f;margin-bottom:8px}
  p{font-size:14px;color:#41546f;line-height:1.5}
  .row{display:flex;gap:12px;margin-top:20px}
  button{flex:1;padding:13px;border-radius:999px;font-size:15px;font-weight:600;border:1.5px solid #e3e9f4;background:#fff;color:#10233f}
  .allow{background:#2f6fe4;border-color:#2f6fe4;color:#fff}
</style></head><body>
  ${androidStatusBar}<div class="dim"></div>
  <div class="dialog"><h2>Allow PaperKit to send you notifications?</h2><p>Announcements and update notes only. PaperKit asks once; you can change this later in Settings.</p>
    <div class="row"><button>Don’t allow</button><button class="allow">Allow</button></div>
  </div><div class="badge">Reference screen</div>
</body></html>`, 390, 844);

// ---------------- Android: share sheet ----------------
await shot('android-share.png', `<!doctype html><html><head><style>${baseCss}
  body{background:#f2f5fb;height:844px;position:relative}
  .dim{position:absolute;inset:0;background:rgba(16,35,63,.35)}
  .sheet{position:absolute;left:0;right:0;bottom:0;background:#fff;border-radius:22px 22px 0 0;padding:20px}
  h2{font-size:16px;color:#10233f;margin-bottom:4px}
  p{font-size:13px;color:#7c8ba1;margin-bottom:16px}
  .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
  .app{text-align:center;font-size:12px;color:#41546f}
  .ic{width:52px;height:52px;border-radius:16px;margin:0 auto 6px;display:grid;place-items:center;color:#fff;font-weight:700}
  .pk{background:#2f6fe4}
  .g{background:#3f9d4f}.m{background:#ea580c}.w{background:#0d9488}
</style></head><body>
  ${androidStatusBar}<div class="dim"></div>
  <div class="sheet"><h2>Share “document.pdf”</h2><p>1 file · PDF</p>
    <div class="grid">
      <div class="app"><div class="ic pk hl">P</div>PaperKit</div>
      <div class="app"><div class="ic g">D</div>Drive</div>
      <div class="app"><div class="ic m">M</div>Gmail</div>
      <div class="app"><div class="ic w">W</div>WhatsApp</div>
    </div>
  </div><div class="badge">Reference screen</div>
</body></html>`, 390, 844);

// ---------------- Windows: browser download warning ----------------
const winChrome = `
  body{background:#e9edf5;height:800px;position:relative}
  .win{position:absolute;inset:24px;background:#fff;border-radius:12px;box-shadow:0 28px 60px -28px rgba(16,35,63,.45);overflow:hidden}
  .bar{display:flex;align-items:center;gap:10px;padding:10px 14px;background:#f2f5fb;border-bottom:1px solid #e3e9f4}
  .dot{width:12px;height:12px;border-radius:50%}
  .url{flex:1;background:#fff;border-radius:999px;padding:7px 14px;font-size:13px;color:#41546f}
  .body{padding:26px}
  .fly{position:absolute;top:64px;right:26px;width:380px;background:#fff;border-radius:14px;box-shadow:0 24px 60px -24px rgba(16,35,63,.5);border:1px solid #e3e9f4;padding:18px}
  .file{display:flex;gap:12px;align-items:center;margin-bottom:10px}
  .ic{width:42px;height:42px;border-radius:10px;background:#e8f0fe;color:#17408f;display:grid;place-items:center;font-weight:700;font-size:12px}
  h3{font-size:15px;color:#10233f}
  p{font-size:13px;color:#41546f;line-height:1.5}
  .warn{background:#fff7e6;border:1px solid #f6b93b;border-radius:10px;padding:10px;font-size:13px;color:#7a5a12;margin:12px 0}
  .row{display:flex;gap:10px}
  button{flex:1;padding:10px;border-radius:8px;font-size:14px;font-weight:600;border:1px solid #e3e9f4;background:#fff;color:#10233f}
  .keep{background:#2f6fe4;border-color:#2f6fe4;color:#fff}
`;
await shot('windows-download-warning.png', `<!doctype html><html><head><style>${baseCss}${winChrome}</style></head><body>
  <div class="win"><div class="bar"><span class="dot" style="background:#ff5f57"></span><span class="dot" style="background:#febc2e"></span><span class="dot" style="background:#28c840"></span><div class="url">🔒 paperkittoll.netlify.app/desktop.html</div></div>
    <div class="body"><h2 style="color:#10233f;margin-bottom:8px">PaperKit Desktop</h2><p>Downloading PaperKit-Desktop-1.15.0.exe…</p></div>
    <div class="fly"><div class="file"><div class="ic">EXE</div><div><h3>PaperKit-Desktop-1.15.0.exe</h3><p>370 MB · paperkittoll.netlify.app</p></div></div>
      <div class="warn">This file isn’t commonly downloaded. Make sure you trust <b>PaperKit-Desktop-1.15.0.exe</b> before you open it.</div>
      <div class="row"><button>Delete</button><button class="keep hl">Keep</button></div>
    </div>
  </div><div class="badge">Reference screen</div>
</body></html>`, 1280, 800);

// ---------------- Windows: SmartScreen ----------------
const smart = (expanded) => `<!doctype html><html><head><style>${baseCss}
  body{background:#0b3b8c;height:800px;position:relative;color:#fff}
  .box{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:620px}
  h1{font-size:30px;font-weight:600;margin-bottom:14px}
  p{font-size:15px;line-height:1.6;color:#dbe7ff}
  .meta{margin:18px 0;font-size:14px;color:#dbe7ff}
  .meta b{color:#fff}
  .link{color:#9ec5ff;text-decoration:underline;font-size:14px;cursor:pointer}
  .row{display:flex;gap:12px;margin-top:22px}
  button{padding:11px 22px;border-radius:6px;font-size:14px;font-weight:600;border:1px solid rgba(255,255,255,.5);background:transparent;color:#fff}
  .run{background:#fff;color:#0b3b8c;border-color:#fff}
  .shield{width:54px;height:54px;margin-bottom:16px}
</style></head><body>
  <div class="box">
    <svg class="shield" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6"><path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6l7-3z"/><path d="M12 8v5M12 16h.01"/></svg>
    <h1>Windows protected your PC</h1>
    <p>Microsoft Defender SmartScreen prevented an unrecognized app from starting. Running this app might put your PC at risk.</p>
    <div class="meta">App: <b>PaperKit-Desktop-1.15.0.exe</b><br>Publisher: <b>Unknown publisher</b></div>
    ${expanded ? `<div class="row"><button class="run hl">Run anyway</button><button>Don’t run</button></div>` : `<span class="link hl" style="padding:4px 6px">More info</span><div class="row"><button>Don’t run</button></div>`}
  </div><div class="badge">Reference screen</div>
</body></html>`;
await shot('windows-smartscreen-more.png', smart(false), 1280, 800);
await shot('windows-smartscreen-run.png', smart(true), 1280, 800);

// ---------------- Windows: PowerShell hash ----------------
await shot('windows-hash.png', `<!doctype html><html><head><style>${baseCss}
  body{background:#0c0c0c;height:800px;position:relative;font-family:Consolas,'Courier New',monospace}
  .term{position:absolute;inset:34px;background:#0c0c0c;border:1px solid #333;border-radius:10px;padding:20px;color:#cccccc;font-size:14px;line-height:1.7}
  .title{color:#fff;font-weight:600;margin-bottom:12px}
  .cmd{color:#f2f2f2}
  .key{color:#9cdcfe}
  .hash{color:#f6b93b;font-weight:700}
  .ok{color:#8fe3a5}
</style></head><body>
  <div class="term"><div class="title">Windows PowerShell</div>
    <div class="cmd">PS C:\\Users\\abhis\\Downloads&gt; Get-FileHash .\\PaperKit-Desktop-1.15.0.exe -Algorithm SHA256 | Format-List</div>
    <br><div><span class="key">Algorithm</span> : SHA256</div>
    <div><span class="key">Hash</span>      : <span class="hash hl" style="padding:2px 4px">877B2C893FE2221CE0A87FBB60BD2F87C9D241B57ED548FDFFE746B555DFF44F</span></div>
    <div><span class="key">Path</span>      : C:\\Users\\abhis\\Downloads\\PaperKit-Desktop-1.15.0.exe</div>
    <br><div class="ok">✓ Matches the SHA-256 published on paperkittoll.netlify.app/desktop.html</div>
  </div><div class="badge">Reference screen</div>
</body></html>`, 1280, 800);

// ---------------- Windows: Save As ----------------
await shot('windows-save-as.png', `<!doctype html><html><head><style>${baseCss}
  body{background:#e9edf5;height:800px;position:relative}
  .dim{position:absolute;inset:0;background:rgba(16,35,63,.25)}
  .dlg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:640px;background:#fff;border-radius:12px;box-shadow:0 28px 60px -28px rgba(16,35,63,.5);overflow:hidden}
  .bar{padding:12px 16px;background:#f2f5fb;border-bottom:1px solid #e3e9f4;font-size:14px;font-weight:600;color:#10233f}
  .main{display:grid;grid-template-columns:170px 1fr;min-height:280px}
  .nav{background:#fafbff;border-right:1px solid #e3e9f4;padding:14px;font-size:13px;color:#41546f}
  .nav div{padding:7px 8px;border-radius:6px}
  .nav .on{background:#e8f0fe;color:#17408f;font-weight:600}
  .files{padding:16px;font-size:13px;color:#41546f}
  .file{display:flex;gap:10px;align-items:center;padding:8px;border-radius:8px}
  .file.on{background:#e8f0fe}
  .foot{padding:14px 16px;border-top:1px solid #e3e9f4;display:grid;grid-template-columns:1fr auto;gap:12px;align-items:center}
  input{width:100%;padding:9px 12px;border:1px solid #e3e9f4;border-radius:8px;font-size:14px}
  .row{display:flex;gap:10px}
  button{padding:9px 20px;border-radius:8px;font-size:14px;font-weight:600;border:1px solid #e3e9f4;background:#fff;color:#10233f}
  .save{background:#2f6fe4;border-color:#2f6fe4;color:#fff}
</style></head><body><div class="dim"></div>
  <div class="dlg"><div class="bar">Save As</div>
    <div class="main"><div class="nav"><div>Quick access</div><div class="on">Desktop</div><div>Documents</div><div>Downloads</div><div>This PC</div></div>
      <div class="files"><div class="file on">📄 merged.pdf</div><div class="file">📄 marksheet.pdf</div><div class="file">📄 receipt.pdf</div></div></div>
    <div class="foot"><div><div style="font-size:12px;color:#7c8ba1;margin-bottom:4px">File name</div><input value="merged.pdf"></div>
      <div class="row"><button>Cancel</button><button class="save hl">Save</button></div></div>
  </div><div class="badge">Reference screen</div>
</body></html>`, 1280, 800);

// ---------------- Real app screenshots ----------------
async function appShot(name, hash, width, height, ua) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, userAgent: ua });
  const page = await ctx.newPage();
  await page.goto(APP + '/' + hash, { waitUntil: 'load' });
  await page.waitForTimeout(1600);
  await page.screenshot({ path: path.join(OUT, name) });
  await ctx.close();
  console.log('wrote', name);
}
const desktopUA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) PaperKitDesktop/1.15';
await appShot('desktop-home.png', '#/', 1280, 820, desktopUA);
await appShot('desktop-picker.png', '#/tool/split', 1280, 820, desktopUA);
await appShot('phone-home.png', '#/', 390, 844, desktopUA);
await appShot('phone-tool.png', '#/tool/merge', 390, 844, desktopUA);
await appShot('phone-image.png', '#/tool/image-resize', 390, 844, desktopUA);

// Copy the already-verified desktop result screen.
fs.copyFileSync('/home/user/paperkit/audit-v20/desktop-web-test.png', path.join(OUT, 'desktop-result.png'));
console.log('wrote desktop-result.png');

await browser.close();
console.log('done');
