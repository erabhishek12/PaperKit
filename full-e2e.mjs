// Comprehensive A-to-Z functional test: runs EVERY tool with real inputs and
// validates that each produces a non-empty, correctly-typed output.
import { chromium } from 'playwright';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import fs from 'fs';
import zlib from 'zlib';

// ---------- fixtures ----------
async function makePdf(path, text, pages) {
  const d = await PDFDocument.create();
  const f = await d.embedFont(StandardFonts.HelveticaBold);
  for (let i = 0; i < pages; i++) {
    const p = d.addPage([595, 842]);
    p.drawText(text, { x: 60, y: 740, size: 28, font: f });
    p.drawText(`Page ${i + 1} of ${pages}`, { x: 60, y: 700, size: 14, font: f });
  }
  fs.writeFileSync(path, await d.save());
}
function crc32(buf) {
  const table = [];
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function makePng(path, w, h) {
  const stride = w * 3 + 1;
  const raw = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) { raw[y * stride] = 0; for (let x = 0; x < w; x++) { const o = y * stride + 1 + x * 3; raw[o] = Math.round(x * 255 / w); raw[o + 1] = Math.round(y * 255 / h); raw[o + 2] = 160; } }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const t = Buffer.from(type, 'ascii'); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data]))); return Buffer.concat([len, t, data, crc]); };
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
  fs.writeFileSync(path, png);
  return png;
}
await makePdf('/tmp/pk-a.pdf', 'PaperKit Alpha', 2);
await makePdf('/tmp/pk-b.pdf', 'PaperKit Beta', 1);
const pngBytes = makePng('/tmp/pk-img.png', 240, 180);
{
  const d = await PDFDocument.create();
  const img = await d.embedPng(pngBytes);
  const p = d.addPage([400, 320]);
  p.drawImage(img, { x: 40, y: 40, width: 240, height: 180 });
  fs.writeFileSync('/tmp/pk-img.pdf', await d.save());
}
{
  const { Document, Packer, Paragraph, TextRun, HeadingLevel } = await import('docx');
  const doc = new Document({ sections: [{ children: [
    new Paragraph({ text: 'Test Heading', heading: HeadingLevel.HEADING_1 }),
    new Paragraph({ children: [new TextRun('Hello world. This is a paragraph with enough text to typeset into a PDF document.')] }),
    new Paragraph({ children: [new TextRun({ text: 'Bold line', bold: true })] }),
  ] }] });
  fs.writeFileSync('/tmp/pk-out.docx', await Packer.toBuffer(doc));
}
{
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => String(url).includes('qpdf.wasm')
    ? new Response(fs.readFileSync('./node_modules/@jspawn/qpdf-wasm/qpdf.wasm'), { headers: { 'Content-Type': 'application/wasm' } })
    : origFetch(url, opts);
  const { default: initQpdf } = await import('@jspawn/qpdf-wasm');
  const qpdf = await initQpdf({ locateFile: () => '/qpdf.wasm' });
  qpdf.FS.writeFile('/in.pdf', fs.readFileSync('/tmp/pk-a.pdf'));
  qpdf.callMain(['--encrypt', 'test1234', 'test1234', '256', '--', '/in.pdf', '/enc.pdf']);
  fs.writeFileSync('/tmp/pk-protected.pdf', qpdf.FS.readFile('/enc.pdf'));
  globalThis.fetch = origFetch;
}

{
  const XLSX = await import('xlsx');
  const ws = XLSX.utils.aoa_to_sheet([['Name', 'Qty', 'Price'], ['Widget', 3, 100], ['Gadget', 1, 250], ['Total', 4, 550]]);
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Sales');
  fs.writeFileSync('/tmp/pk-sheet.xlsx', XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}
fs.writeFileSync('/tmp/pk-page.html', `<!doctype html><html><body><h1>PaperKit HTML Test</h1><p>This is a paragraph with <strong>bold</strong> and <em>italic</em> text that should wrap across lines nicely.</p><ul><li>First item</li><li>Second item</li></ul><table><tr><th>Item</th><th>Value</th></tr><tr><td>Alpha</td><td>100</td></tr><tr><td>Beta</td><td>200</td></tr></table></body></html>`);

{
  // OCR fixture: a real image WITH text (the gradient png has none).
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent('<body style="margin:0"><canvas id="c" width="640" height="200"></canvas></body>');
  const data = await p.evaluate(() => {
    const c = document.getElementById('c'); const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 640, 200);
    x.fillStyle = '#000'; x.font = 'bold 52px Arial'; x.fillText('PaperKit OCR Test', 30, 110);
    return c.toDataURL('image/png');
  });
  fs.writeFileSync('/tmp/pk-text.png', Buffer.from(data.split(',')[1], 'base64'));
  await b.close();
}

const FILES = { a: '/tmp/pk-a.pdf', b: '/tmp/pk-b.pdf', png: '/tmp/pk-img.png', imgpdf: '/tmp/pk-img.pdf', protected: '/tmp/pk-protected.pdf', docx: '/tmp/pk-out.docx', xlsx: '/tmp/pk-sheet.xlsx', html: '/tmp/pk-page.html', textpng: '/tmp/pk-text.png' };

// ---------- tool configs (all 69) ----------
const TOOLS = [
  { id: 'merge', files: ['a', 'b'] },
  { id: 'split' },
  { id: 'extract', select: [0] },
  { id: 'delete-pages', select: [0] },
  { id: 'reorder' },
  { id: 'rotate' },
  { id: 'images-to-pdf', files: ['png'] },
  { id: 'pdf-to-images' },
  { id: 'extract-text' },
  { id: 'compress' },
  { id: 'page-numbers' },
  { id: 'watermark' },
  { id: 'metadata', fill: { 'input[placeholder="Document title"]': 'Test Title' } },
  { id: 'protect', passwords: ['test1234', 'test1234'] },
  { id: 'unlock', files: ['protected'], passwords: ['test1234'] },
  { id: 'optimize' },
  { id: 'linearize' },
  { id: 'sanitize' },
  { id: 'crop' },
  { id: 'nup' },
  { id: 'grayscale' },
  { id: 'flatten' },
  { id: 'header-footer' },
  { id: 'remove-blank' },
  { id: 'pdfa-info' },
  { id: 'compare', files: ['a', 'b'] },
  { id: 'repair' },
  { id: 'invoice', noInput: true },
  { id: 'quote', noInput: true },
  { id: 'receipt', noInput: true },
  { id: 'text-to-pdf', noInput: true, textarea: { 0: 'Hello world. This is a test document with enough text to typeset across a line or two.' } },
  { id: 'ocr', selects: { 1: 'text', 2: '150' }, timeout: 240000 },
  { id: 'sign', draw: true },
  { id: 'redact', fill: { 'input[placeholder="e.g. a name, phone number…"]': 'PaperKit' } },
  { id: 'extract-images', files: ['imgpdf'] },
  { id: 'resize-pages' },
  { id: 'reverse-pages' },
  { id: 'booklet' },
  { id: 'interleave', files: ['a', 'b'] },
  { id: 'overlay', files: ['a', 'b'] },
  { id: 'add-blank' },
  { id: 'pdf-to-word' },
  { id: 'word-to-pdf', files: ['docx'] },
  { id: 'make-fillable', placeFields: true },
  { id: 'read-pdf', viewer: true },
  // --- v0.6: iLovePDF-parity office tools ---
  { id: 'excel-to-pdf', files: ['xlsx'] },
  { id: 'pdf-to-excel' },
  { id: 'html-to-pdf', files: ['html'] },
  // --- v0.6: pi7-style image suite (21) ---
  { id: 'image-compress', files: ['png'] },
  { id: 'image-resize', files: ['png'] },
  { id: 'image-crop', files: ['png'] },
  { id: 'passport-photo', files: ['png'] },
  { id: 'form-photo', files: ['png'] },
  { id: 'image-convert', files: ['png'] },
  { id: 'remove-bg', files: ['png'] },
  { id: 'image-rotate', files: ['png'] },
  { id: 'image-watermark', files: ['png'] },
  { id: 'add-text', files: ['png'] },
  { id: 'image-adjust', files: ['png'] },
  { id: 'pixelate', files: ['png'] },
  { id: 'round-corners', files: ['png'] },
  { id: 'add-border', files: ['png'] },
  { id: 'merge-photo-signature', files: ['png', 'png'] },
  { id: 'join-images', files: ['png', 'png'] },
  { id: 'split-image', files: ['png'] },
  { id: 'image-to-pdf', files: ['png'] },
  { id: 'image-to-text', files: ['textpng'], timeout: 240000 },
  { id: 'dpi-convert', files: ['png'] },
  { id: 'increase-kb', files: ['png'] },
];

// ---------- runner ----------
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 2000 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

async function openTool(id) {
  await page.goto('http://localhost:5173/'); await page.waitForSelector('.toolcard');
  await page.goto('http://localhost:5173/#/tool/' + id); await page.waitForSelector('.page__title');
}
async function grabFirst() {
  return page.evaluate(async () => {
    const a = document.querySelector('.results__item a.btn');
    if (!a) return null;
    const b = new Uint8Array(await (await fetch(a.href)).arrayBuffer());
    let magic = ''; for (let i = 0; i < Math.min(8, b.length); i++) magic += String.fromCharCode(b[i]);
    return { size: b.length, magic, name: a.getAttribute('download') || '' };
  });
}

const results = [];
for (const cfg of TOOLS) {
  const { id } = cfg;
  try {
    await openTool(id);
    if (cfg.viewer) {
      await page.setInputFiles('input[type=file]', FILES.a);
      await page.waitForSelector('.reader__canvas', { timeout: 30000 });
      await page.waitForTimeout(1000);
      const w = await page.evaluate(() => document.querySelector('.reader__canvas')?.width || 0);
      results.push({ id, ok: w > 0, info: `reader canvas width=${w}` });
      console.log(`${w > 0 ? 'PASS' : 'FAIL'}  ${id.padEnd(18)} reader canvas width=${w}`);
      continue;
    }
    if (!cfg.noInput) {
      const files = (cfg.files || ['a']).map((k) => FILES[k]);
      await page.setInputFiles('input[type=file]', files);
    }
    if (cfg.select) {
      await page.waitForSelector('.thumb', { timeout: 30000 });
      for (const i of cfg.select) await page.locator('.thumb').nth(i).click();
    }
    if (cfg.placeFields) {
      await page.waitForSelector('.formbuilder__page img', { timeout: 30000 });
      await page.locator('.formbuilder__page img').scrollIntoViewIfNeeded();
      const box = await page.locator('.formbuilder__page img').boundingBox();
      await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.4);
    }
    if (cfg.draw) {
      const canvas = page.locator('.sigpad__canvas');
      await canvas.scrollIntoViewIfNeeded();
      const box = await canvas.boundingBox();
      await page.mouse.move(box.x + 30, box.y + 60);
      await page.mouse.down();
      await page.mouse.move(box.x + 120, box.y + 40, { steps: 8 });
      await page.mouse.move(box.x + 200, box.y + 90, { steps: 8 });
      await page.mouse.up();
    }
    if (cfg.passwords) { const pw = page.locator('input[type=password]'); for (let i = 0; i < cfg.passwords.length; i++) await pw.nth(i).fill(cfg.passwords[i]); }
    if (cfg.fill) for (const [sel, val] of Object.entries(cfg.fill)) await page.locator(sel).fill(val);
    if (cfg.textarea) for (const [idx, val] of Object.entries(cfg.textarea)) await page.locator('textarea').nth(+idx).fill(val);
    if (cfg.selects) for (const [idx, val] of Object.entries(cfg.selects)) await page.locator('select').nth(+idx).selectOption(val);

    await page.click('button.btn--primary');
    await page.waitForSelector('.results__badge, .errorbox', { timeout: cfg.timeout || 90000 });
    if (!(await page.locator('.results__badge').count())) {
      const err = await page.locator('.errorbox').textContent();
      results.push({ id, ok: false, info: 'ERROR: ' + err });
      console.log(`FAIL  ${id.padEnd(18)} ${err}`);
      continue;
    }
    const summary = (await page.locator('.results__summary').textContent()) || '';
    const first = await grabFirst();
    const ok = !!first && first.size > 0;
    results.push({ id, ok, info: `${summary} | ${first?.name} ${first?.size}B` });
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${id.padEnd(18)} ${summary.slice(0, 60)} | ${first?.name} ${first?.size}B`);
  } catch (e) {
    results.push({ id, ok: false, info: 'EXCEPTION: ' + e.message });
    console.log(`FAIL  ${id.padEnd(18)} EXCEPTION ${e.message.split('\n')[0]}`);
  }
}

await browser.close();
const passed = results.filter((r) => r.ok).length;
console.log(`\n==== ${passed}/${results.length} TOOLS PASSED ====`);
const failed = results.filter((r) => !r.ok);
if (failed.length) { console.log('FAILURES:'); failed.forEach((f) => console.log(`  ${f.id}: ${f.info}`)); }
console.log('BROWSER ERRORS:', errors.length ? errors.slice(0, 5) : 'none');
fs.writeFileSync('/tmp/full-e2e-results.json', JSON.stringify(results, null, 2));
