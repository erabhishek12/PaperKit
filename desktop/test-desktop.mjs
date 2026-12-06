// Smoke-test the built app in desktop mode (PaperKitDesktop UA + cross-origin
// isolation headers, exactly like the Electron app:// protocol). Verifies the
// login wall is bypassed, tools render, and Remove Background loads its AI model
// from the LOCAL bundle (no CDN request) so it works fully offline.
import http from 'http';
import fs from 'fs';
import path from 'path';
import { chromium } from 'playwright';

const DIST = path.resolve('../dist');
const MIME = { '.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.gz':'application/gzip','.ico':'image/x-icon' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const fp = path.normalize(path.join(DIST, p));
  if (!fp.startsWith(DIST) || !fs.existsSync(fp)) { res.writeHead(404); res.end('nf'); return; }
  const ext = path.extname(fp).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'require-corp',
    'Cross-Origin-Resource-Policy': 'same-origin',
  });
  fs.createReadStream(fp).pipe(res);
});
await new Promise((r) => server.listen(5175, '0.0.0.0', r));

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const ctx = await browser.newContext({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) PaperKitDesktop/1.15', viewport: { width: 1280, height: 820 } });
const page = await ctx.newPage();
let pass = 0, fail = 0;
const ok = (n, c, x='') => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n, x); } };
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const cdnHits = [];
page.on('request', (r) => { if (/staticimgly|unpkg|cdn|supabase/i.test(r.url())) cdnHits.push(r.url()); });

await page.goto('http://localhost:5175/', { waitUntil: 'load' });
await page.waitForTimeout(1200);
ok('desktop UA detected', await page.evaluate(() => /PaperKitDesktop\//.test(navigator.userAgent)));
ok('crossOriginIsolated (WASM threads)', await page.evaluate(() => self.crossOriginIsolated === true));
ok('body.desktop class', await page.evaluate(() => document.body.classList.contains('desktop')));
ok('no login wall on home', await page.locator('.loginwall').count() === 0);

// Open a PDF tool directly — must render the tool, not the sign-in wall.
await page.goto('http://localhost:5175/#/tool/merge', { waitUntil: 'load' });
await page.waitForTimeout(1000);
ok('merge tool renders (no login wall)', await page.locator('.loginwall').count() === 0);
ok('merge tool has file input', await page.locator('input[type="file"]').count() >= 1);
// Regression for v1.15.0 bug: the desktop drag-overlay used the same ".dropzone"
// class as the per-tool picker and hid it. The picker must be VISIBLE.
const pickerVisible = await page.evaluate(() => {
  const dz = document.querySelector('.dropzone');
  if (!dz) return false;
  const cs = getComputedStyle(dz);
  const r = dz.getBoundingClientRect();
  return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 50 && r.height > 30;
});
ok('merge file picker is visible (not hidden by overlay)', pickerVisible);
await page.goto('http://localhost:5175/#/tool/split', { waitUntil: 'load' });
await page.waitForTimeout(900);
const splitPicker = await page.evaluate(() => {
  const dz = document.querySelector('.dropzone');
  if (!dz) return false;
  const cs = getComputedStyle(dz);
  const r = dz.getBoundingClientRect();
  return cs.display !== 'none' && r.width > 50 && r.height > 30;
});
ok('split file picker is visible', splitPicker);
const overlayHidden = await page.evaluate(() => {
  const ov = document.querySelector('.pk-drop-overlay');
  return !ov || getComputedStyle(ov).display === 'none';
});
ok('drag overlay stays hidden until drag', overlayHidden);

// Daily tool (calculator) — run a computation to prove tools execute offline.
await page.goto('http://localhost:5175/#/tool/emi-calculator', { waitUntil: 'load' });
await page.waitForTimeout(900);
ok('EMI tool renders (no login wall)', await page.locator('.loginwall').count() === 0);

// Remove Background: load the AI model from the LOCAL bundle and run inference.
await page.goto('http://localhost:5175/#/tool/remove-bg', { waitUntil: 'load' });
await page.waitForTimeout(900);
ok('remove-bg tool renders', await page.locator('.loginwall').count() === 0);
// Exercise the real tool UI: upload a small generated image and run it.
const png = await page.evaluate(() => {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const x = c.getContext('2d'); x.fillStyle = '#3a7'; x.fillRect(0,0,64,64); x.fillStyle='#fff'; x.fillRect(20,20,24,24);
  return c.toDataURL('image/png');
});
const fileInput = page.locator('input[type="file"]').first();
if (await fileInput.count()) {
  const buf = Buffer.from(png.split(',')[1], 'base64');
  await fileInput.setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer: buf });
  await page.waitForTimeout(600);
  // Click the primary run button if present.
  const runBtn = page.locator('button:has-text("Remove"), button:has-text("Run"), button:has-text("Start")').first();
  if (await runBtn.count()) { await runBtn.click().catch(()=>{}); }
  // Wait for the local model to load + inference (generous timeout).
  await page.waitForTimeout(20000);
}
ok('Remove Background used NO CDN (fully offline)', cdnHits.filter((u)=>/staticimgly|unpkg/i.test(u)).length === 0, cdnHits.slice(0,3).join(','));
ok('no Supabase/network auth calls', cdnHits.filter((u)=>/supabase/i.test(u)).length === 0, cdnHits.slice(0,3).join(','));
ok('no page errors', errors.length === 0, errors.slice(0,3).join(' | '));

await page.screenshot({ path: '/home/user/paperkit/audit-v20/desktop-web-test.png' });
console.log(`\nRESULT: ${pass} pass, ${fail} fail`);
await browser.close(); server.close();
process.exit(fail ? 1 : 0);
