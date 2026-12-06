// v1.13 PERFORMANCE PASS — cold load, code-splitting (heavy engines lazy?), and
// large-file stress (50-page PDF, 4000×3000 image) with timing + JS heap.
import { chromium } from 'playwright';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import fs from 'fs';
import path from 'path';

const BASE = 'http://localhost:5173';
const OUT = '/home/user/paperkit/audit-v20/perf';
fs.mkdirSync(OUT, { recursive: true });
const SESS = JSON.parse(fs.readFileSync('/tmp/audit-session.json', 'utf8'));
const payload = { access_token: SESS.access_token, refresh_token: SESS.refresh_token, expires_at: SESS.expires_at, expires_in: SESS.expires_in, token_type: 'bearer', user: SESS.user };

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--js-flags=--expose-gc'] });
const report = {};

// ---- 1. cold load + which chunks load on home ----
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.addInitScript((pl) => { localStorage.setItem('paperkit:auth', JSON.stringify(pl)); }, payload);
  const reqs = [];
  page.on('response', async (r) => { const u = r.url(); if (/\.(js|mjs|css|wasm)(\?|$)/.test(u)) { try { const b = await r.body(); reqs.push({ url: u.split('/').pop(), size: b.length }); } catch {} } });
  const t0 = Date.now();
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.waitForSelector('.toolcard', { timeout: 15000 });
  const tti = Date.now() - t0;
  const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0] || {}; return { domContentLoaded: Math.round(n.domContentLoadedEventEnd || 0), load: Math.round(n.loadEventEnd || 0), transfer: Math.round(n.transferSize || 0) }; });
  await page.waitForTimeout(1500);
  const totalJS = reqs.filter((r) => /\.js$/.test(r.url)).reduce((a, b) => a + b.size, 0);
  const heavy = ['ort', 'xlsx', 'pdf-lib', 'pdfjs', 'tess', 'office', 'lottie', 'qpdf'];
  const heavyLoaded = reqs.filter((r) => heavy.some((h) => r.url.startsWith(h))).map((r) => `${r.url} (${(r.size / 1024).toFixed(0)}KB)`);
  report.coldLoad = { ttiMs: tti, ...nav, jsRequests: reqs.length, totalJsKB: +(totalJS / 1024).toFixed(1), heavyEnginesLoadedOnHome: heavyLoaded, chunks: reqs.map((r) => `${r.url}:${(r.size / 1024).toFixed(0)}KB`) };
  console.log(`COLD LOAD: TTI=${tti}ms, DCL=${nav.domContentLoaded}ms, JS=${(totalJS / 1024).toFixed(1)}KB across ${reqs.length} files`);
  console.log(`HEAVY ENGINES ON HOME: ${heavyLoaded.length ? heavyLoaded.join(', ') : 'NONE (all lazy ✓)'}`);
  await ctx.close();
}

// ---- fixtures: 50-page PDF + 4000×3000 image ----
const big = await PDFDocument.create();
const font = await big.embedFont(StandardFonts.Helvetica);
for (let i = 0; i < 50; i++) { const p = big.addPage([595, 842]); p.drawText(`Big audit document — page ${i + 1} of 50. Lorem ipsum dolor sit amet.`, { x: 40, y: 800, size: 12, font, color: rgb(0.1, 0.1, 0.1) }); for (let l = 0; l < 30; l++) p.drawText(`Line ${l}: the quick brown fox jumps over the lazy dog.`, { x: 40, y: 760 - l * 22, size: 10, font, color: rgb(0.2, 0.2, 0.2) }); }
fs.writeFileSync('/tmp/big.pdf', await big.save());
const bigSize = fs.statSync('/tmp/big.pdf').size;

// ---- 2. large-file stress ----
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1600 } });
  const page = await ctx.newPage();
  await page.addInitScript((pl) => { localStorage.setItem('paperkit:auth', JSON.stringify(pl)); }, payload);
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  // make a 4000×3000 image in-page
  const imgData = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 4000; c.height = 3000; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 4000, 3000); g.addColorStop(0, '#74b9ff'); g.addColorStop(1, '#a29bfe'); x.fillStyle = g; x.fillRect(0, 0, 4000, 3000); for (let i = 0; i < 200; i++) { x.fillStyle = `hsl(${i * 7},70%,60%)`; x.fillRect((i * 37) % 4000, (i * 53) % 3000, 120, 120); } return c.toDataURL('image/png'); });
  fs.writeFileSync('/tmp/big.png', Buffer.from(imgData.split(',')[1], 'base64'));

  async function stress(id, file, opts) {
    await page.goto(BASE + '/#/'); await page.goto(BASE + '/#/tool/' + id);
    await page.waitForSelector('.page__title');
    await page.setInputFiles('input[type=file]', Array.isArray(file) ? file : [file]);
    if (opts) for (const [i, v] of Object.entries(opts)) await page.locator('select').nth(+i).selectOption(v).catch(() => {});
    const heap0 = await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : 0);
    const t0 = Date.now();
    await page.click('button.btn--primary');
    await page.waitForSelector('.results__badge, .errorbox', { timeout: 120000 });
    const ms = Date.now() - t0;
    const heap1 = await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize : 0);
    const failed = await page.locator('.errorbox').count();
    const out = await page.evaluate(async () => { const a = document.querySelector('.results__item a.btn'); if (!a) return null; const b = await (await fetch(a.href)).blob(); return { size: b.size, mime: b.type }; });
    const r = { id, ms, heapDeltaMB: +((heap1 - heap0) / 1048576).toFixed(1), outKB: out ? +(out.size / 1024).toFixed(1) : 0, ok: !failed && !!out };
    console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${id.padEnd(16)} ${ms}ms, heap+${r.heapDeltaMB}MB, out=${r.outKB}KB`);
    return r;
  }
  report.largeFile = {
    bigPdfPages: 50, bigPdfKB: +(bigSize / 1024).toFixed(1), bigImage: '4000×3000',
    runs: [
      await stress('compress', '/tmp/big.pdf'),
      await stress('merge', ['/tmp/big.pdf', '/tmp/big.pdf']), // 100 pages combined
      await stress('pdf-to-images', '/tmp/big.pdf'),
      await stress('image-resize', '/tmp/big.png'),
      await stress('image-compress', '/tmp/big.png'),
    ],
    errors: errs,
  };
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
let md = `# PaperKit v1.13 — Performance Pass\n\n## Cold load & code-splitting\n- TTI (home, first tool card): **${report.coldLoad.ttiMs} ms**\n- DOMContentLoaded: ${report.coldLoad.domContentLoaded} ms · initial JS: **${report.coldLoad.totalJsKB} KB** across ${report.coldLoad.jsRequests} files\n- Heavy engines loaded on home: **${report.coldLoad.heavyEnginesLoadedOnHome.length ? report.coldLoad.heavyEnginesLoadedOnHome.join(', ') : 'NONE — all lazy-loaded ✓'}**\n\n## Large-file stress (50-page PDF ${report.largeFile.bigPdfKB} KB · 4000×3000 image)\n| Tool | Time | Heap Δ | Output | Result |\n|---|---|---|---|---|\n`;
report.largeFile.runs.forEach((r) => { md += `| ${r.id} | ${r.ms} ms | +${r.heapDeltaMB} MB | ${r.outKB} KB | ${r.ok ? '✅' : '❌'} |\n`; });
md += `\nBrowser errors: ${report.largeFile.errors.length ? report.largeFile.errors.join('; ') : 'none'}\n`;
fs.writeFileSync(path.join(OUT, 'AUDIT.md'), md);
console.log('\nPerf report saved.');
