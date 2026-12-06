// End-to-end smoke test in headless Chromium against the dev server.
import { chromium } from 'playwright';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import fs from 'fs';

async function makePdf(path, text, pages) {
  const d = await PDFDocument.create();
  const f = await d.embedFont(StandardFonts.HelveticaBold);
  for (let i = 0; i < pages; i++) {
    const p = d.addPage([595, 842]);
    p.drawText(`${text}`, { x: 60, y: 740, size: 28, font: f });
    p.drawText(`Page ${i + 1} of ${pages}`, { x: 60, y: 700, size: 14, font: f });
  }
  fs.writeFileSync(path, await d.save());
}
await makePdf('/tmp/pk-a.pdf', 'PaperKit Alpha', 2);
await makePdf('/tmp/pk-b.pdf', 'PaperKit Beta', 1);

const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

async function openTool(id) {
  await page.goto('http://localhost:5173/');
  await page.waitForSelector('.toolcard');
  await page.goto('http://localhost:5173/#/tool/' + id);
  await page.waitForSelector('.page__title');
}
await page.goto('http://localhost:5173/');
await page.waitForSelector('.toolcard');
console.log('TOOLS ON HOME:', await page.locator('.toolcard').count());

// ---- MERGE ----
await openTool('merge');
await page.setInputFiles('input[type=file]', ['/tmp/pk-a.pdf', '/tmp/pk-b.pdf']);
await page.click('button.btn--primary');
await page.waitForSelector('.results__badge', { timeout: 30000 });
console.log('MERGE:', await page.locator('.results__summary').textContent());

// ---- PROTECT (qpdf WASM in browser) ----
await openTool('protect');
await page.setInputFiles('input[type=file]', '/tmp/pk-a.pdf');
const pw = page.locator('input[type=password]');
await pw.nth(0).fill('test1234');
await pw.nth(1).fill('test1234');
await page.click('button.btn--primary');
await page.waitForSelector('.results__badge', { timeout: 90000 });
console.log('PROTECT:', await page.locator('.results__summary').textContent());
async function grabResult(path) {
  const b64 = await page.evaluate(async () => {
    const a = document.querySelector('.results__item a.btn');
    const buf = await (await fetch(a.href)).arrayBuffer();
    const bytes = new Uint8Array(buf);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(bin);
  });
  fs.writeFileSync(path, Buffer.from(b64, 'base64'));
}
await grabResult('/tmp/pk-protected.pdf');

// ---- UNLOCK the file we just protected ----
await openTool('unlock');
await page.setInputFiles('input[type=file]', '/tmp/pk-protected.pdf');
await page.locator('input[type=password]').fill('test1234');
await page.click('button.btn--primary');
await page.waitForSelector('.results__badge', { timeout: 90000 });
console.log('UNLOCK:', await page.locator('.results__summary').textContent());

// ---- OCR (Tesseract WASM in browser) ----
await openTool('ocr');
await page.setInputFiles('input[type=file]', '/tmp/pk-a.pdf');
await page.locator('select').nth(1).selectOption('text');
await page.locator('select').nth(2).selectOption('150');
await page.click('button.btn--primary');
await page.waitForSelector('.results__badge', { timeout: 240000 });
console.log('OCR:', await page.locator('.results__summary').textContent());
await grabResult('/tmp/pk-ocr.txt');
console.log('OCR TEXT:', JSON.stringify(fs.readFileSync('/tmp/pk-ocr.txt', 'utf8').slice(0, 100)));

// ---- INVOICE (no-input business tool) ----
await openTool('invoice');
await page.locator('input[placeholder="Your name / company"]').fill('Sharma Studio');
await page.locator('input[placeholder="Client name"]').fill('Acme Client');
await page.click('button.btn--primary');
await page.waitForSelector('.results__badge', { timeout: 30000 });
console.log('INVOICE:', await page.locator('.results__summary').textContent());

await browser.close();

// ---- verify the protected PDF really is encrypted ----
const origFetch = globalThis.fetch;
globalThis.fetch = async (url, opts) => {
  if (String(url).includes('qpdf.wasm')) {
    return new Response(fs.readFileSync('./node_modules/@jspawn/qpdf-wasm/qpdf.wasm'), { headers: { 'Content-Type': 'application/wasm' } });
  }
  return origFetch(url, opts);
};
const { default: initQpdf } = await import('@jspawn/qpdf-wasm');
const qpdf = await initQpdf({ locateFile: () => '/qpdf.wasm' });
qpdf.FS.writeFile('/p.pdf', fs.readFileSync('/tmp/pk-protected.pdf'));
let rejected = false;
try { qpdf.callMain(['--password=wrongpass', '--decrypt', '/p.pdf', '/x.pdf']); } catch { rejected = true; }
if (!rejected) { try { qpdf.FS.readFile('/x.pdf'); } catch { rejected = true; } }
qpdf.callMain(['--password=test1234', '--decrypt', '/p.pdf', '/ok.pdf']);
const ok = await PDFDocument.load(qpdf.FS.readFile('/ok.pdf'));
console.log('CRYPTO VERIFY: wrong password rejected =', rejected, '| correct password opens', ok.getPageCount(), 'pages');
console.log('BROWSER ERRORS:', errors.length ? errors.slice(0, 5) : 'none');
console.log('E2E DONE');
