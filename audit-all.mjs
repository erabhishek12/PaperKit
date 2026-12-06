// v1.5 FULL REAL-FILE AUDIT — every one of the 69 tools, one by one, on real
// image/PDF/office fixtures. Saves every output + a result screenshot per tool
// into audit-v15/<tool-id>/ and writes report.json + AUDIT.md as evidence.
import { chromium } from 'playwright';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import fs from 'fs';
import path from 'path';

const BASE = 'http://localhost:5173';
const OUT = '/home/user/paperkit/audit-v20/tools';
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// ---------- auth: seed a real signed-in session so the login wall opens ----------
const SESS = JSON.parse(fs.readFileSync('/tmp/audit-session.json', 'utf8'));
const AUTH_PAYLOAD = {
  access_token: SESS.access_token, refresh_token: SESS.refresh_token,
  expires_at: SESS.expires_at, expires_in: SESS.expires_in,
  token_type: 'bearer', user: SESS.user,
};

// ---------- real fixtures ----------
const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 2200 } });
await page.addInitScript((payload) => {
  try { localStorage.setItem('paperkit:auth', JSON.stringify(payload)); } catch {}
}, AUTH_PAYLOAD);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

await page.goto(BASE + '/'); await page.waitForSelector('.toolcard');
const fx = await page.evaluate(() => {
  const make = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c.toDataURL('image/png'); };
  const portrait = make(420, 520, (x, w, h) => {
    x.fillStyle = '#aed6f1'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#2c3e50'; x.beginPath(); x.moveTo(110, 520); x.quadraticCurveTo(110, 330, 210, 320); x.quadraticCurveTo(310, 330, 310, 520); x.fill();
    x.fillStyle = '#e0ac69'; x.beginPath(); x.arc(210, 210, 80, 0, 7); x.fill();
    x.fillStyle = '#5d4037'; x.beginPath(); x.arc(210, 175, 82, Math.PI, 0); x.fill();
  });
  const photo = make(800, 600, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#74b9ff'); g.addColorStop(1, '#dfe6e9'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fdcb6e'; x.beginPath(); x.arc(620, 130, 70, 0, 7); x.fill();
    x.fillStyle = '#636e72'; x.beginPath(); x.moveTo(0, 600); x.lineTo(220, 300); x.lineTo(420, 600); x.fill();
    x.fillStyle = '#2d3436'; x.beginPath(); x.moveTo(300, 600); x.lineTo(560, 260); x.lineTo(800, 600); x.fill();
    x.fillStyle = '#00b894'; x.fillRect(0, 520, w, 80);
  });
  const text = make(640, 200, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 640, 200); x.fillStyle = '#000'; x.font = 'bold 52px Arial'; x.fillText('PaperKit Real OCR', 28, 115); });
  return { portrait, photo, text };
});
const saveFx = (n, d) => fs.writeFileSync(`/tmp/audit-${n}`, Buffer.from(d.split(',')[1], 'base64'));
saveFx('portrait.png', fx.portrait); saveFx('photo.png', fx.photo); saveFx('text.png', fx.text);
{
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const img = await doc.embedPng(fs.readFileSync('/tmp/audit-photo.png'));
  for (let i = 0; i < 3; i++) {
    const p = doc.addPage([595, 842]);
    p.drawText(`PaperKit Real Document — page ${i + 1}`, { x: 50, y: 780, size: 20, font, color: rgb(0.1, 0.1, 0.3) });
    p.drawText('Confidential sample text for testing redaction and OCR.', { x: 50, y: 740, size: 12, font, color: rgb(0.2, 0.2, 0.2) });
    p.drawImage(img, { x: 50, y: 300, width: 495, height: 371 });
  }
  fs.writeFileSync('/tmp/audit.pdf', await doc.save());
}
{
  const { Document, Packer, Paragraph, TextRun, HeadingLevel } = await import('docx');
  const doc = new Document({ sections: [{ children: [
    new Paragraph({ text: 'Real Audit Heading', heading: HeadingLevel.HEADING_1 }),
    new Paragraph({ children: [new TextRun('Hello world. This is a real paragraph with enough text to typeset into a PDF document for the audit.')] }),
  ] }] });
  fs.writeFileSync('/tmp/audit.docx', await Packer.toBuffer(doc));
}
{
  const XLSX = await import('xlsx');
  const ws = XLSX.utils.aoa_to_sheet([['Name', 'Qty', 'Price'], ['Widget', 3, 100], ['Gadget', 1, 250], ['Total', 4, 550]]);
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Sales');
  fs.writeFileSync('/tmp/audit.xlsx', XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
}
fs.writeFileSync('/tmp/audit.html', `<!doctype html><html><body><h1>PaperKit Real HTML</h1><p>A paragraph with <strong>bold</strong> text that wraps across lines.</p><table><tr><th>Item</th><th>Value</th></tr><tr><td>Alpha</td><td>100</td></tr></table></body></html>`);
{
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => String(url).includes('qpdf.wasm')
    ? new Response(fs.readFileSync('./node_modules/@jspawn/qpdf-wasm/qpdf.wasm'), { headers: { 'Content-Type': 'application/wasm' } })
    : origFetch(url, opts);
  const { default: initQpdf } = await import('@jspawn/qpdf-wasm');
  const qpdf = await initQpdf({ locateFile: () => '/qpdf.wasm' });
  qpdf.FS.writeFile('/in.pdf', fs.readFileSync('/tmp/audit.pdf'));
  qpdf.callMain(['--encrypt', 'test1234', 'test1234', '256', '--', '/in.pdf', '/enc.pdf']);
  fs.writeFileSync('/tmp/audit-protected.pdf', qpdf.FS.readFile('/enc.pdf'));
  globalThis.fetch = origFetch;
}
const F = { pdf: '/tmp/audit.pdf', protected: '/tmp/audit-protected.pdf', photo: '/tmp/audit-photo.png', portrait: '/tmp/audit-portrait.png', text: '/tmp/audit-text.png', docx: '/tmp/audit.docx', xlsx: '/tmp/audit.xlsx', html: '/tmp/audit.html' };

// ---------- per-tool configs + expectations ----------
// expect: 'pdf' | 'image' | 'text' | 'docx' | 'xlsx' | 'zip' | 'viewer' | 'any'
const TOOLS = [
  { id: 'merge', files: ['pdf', 'pdf'], expect: 'pdf', pages: 6 },
  { id: 'split', expect: 'pdf' },
  { id: 'extract', select: [0], expect: 'pdf', pages: 1 },
  { id: 'delete-pages', select: [0], expect: 'pdf', pages: 2 },
  { id: 'reorder', expect: 'pdf', pages: 3 },
  { id: 'rotate', expect: 'pdf', pages: 3 },
  { id: 'images-to-pdf', files: ['photo', 'portrait'], expect: 'pdf', pages: 2 },
  { id: 'pdf-to-images', expect: 'image', minCount: 3 },
  { id: 'extract-text', expect: 'text', contains: 'PaperKit Real Document' },
  { id: 'compress', expect: 'pdf' },
  { id: 'page-numbers', expect: 'pdf', pages: 3 },
  { id: 'watermark', expect: 'pdf', pages: 3 },
  { id: 'metadata', fill: { 'input[placeholder="Document title"]': 'Audit Title' }, expect: 'pdf' },
  { id: 'protect', passwords: ['test1234', 'test1234'], expect: 'pdf' },
  { id: 'unlock', files: ['protected'], passwords: ['test1234'], expect: 'pdf' },
  { id: 'optimize', expect: 'pdf' },
  { id: 'linearize', expect: 'pdf' },
  { id: 'sanitize', expect: 'pdf' },
  { id: 'crop', expect: 'pdf' },
  { id: 'nup', expect: 'pdf' },
  { id: 'grayscale', expect: 'pdf' },
  { id: 'flatten', expect: 'pdf' },
  { id: 'header-footer', expect: 'pdf' },
  { id: 'remove-blank', expect: 'pdf' },
  { id: 'pdfa-info', expect: 'any' },
  { id: 'compare', files: ['pdf', 'pdf'], expect: 'any' },
  { id: 'repair', expect: 'pdf' },
  { id: 'invoice', noInput: true, expect: 'pdf' },
  { id: 'quote', noInput: true, expect: 'pdf' },
  { id: 'receipt', noInput: true, expect: 'pdf' },
  { id: 'text-to-pdf', noInput: true, textarea: { 0: 'Hello world. Real audit text document with enough words to typeset across a line or two.' }, expect: 'pdf' },
  { id: 'ocr', selects: { 1: 'both', 2: '150' }, timeout: 240000, expect: 'pdf', pages: 3 },
  { id: 'sign', draw: true, expect: 'pdf' },
  { id: 'redact', fill: { 'input[placeholder="e.g. a name, phone number…"]': 'PaperKit' }, expect: 'pdf' },
  { id: 'extract-images', expect: 'image' },
  { id: 'resize-pages', expect: 'pdf' },
  { id: 'reverse-pages', expect: 'pdf', pages: 3 },
  { id: 'booklet', expect: 'pdf' },
  { id: 'interleave', files: ['pdf', 'pdf'], expect: 'pdf', pages: 6 },
  { id: 'overlay', files: ['pdf', 'pdf'], expect: 'pdf' },
  { id: 'add-blank', expect: 'pdf' },
  { id: 'pdf-to-word', expect: 'docx' },
  { id: 'word-to-pdf', files: ['docx'], expect: 'pdf' },
  { id: 'make-fillable', placeFields: true, expect: 'pdf' },
  { id: 'read-pdf', viewer: true, expect: 'viewer' },
  { id: 'excel-to-pdf', files: ['xlsx'], expect: 'pdf' },
  { id: 'pdf-to-excel', expect: 'xlsx' },
  { id: 'html-to-pdf', files: ['html'], expect: 'pdf' },
  { id: 'image-compress', files: ['photo'], expect: 'image' },
  { id: 'image-resize', files: ['photo'], expect: 'image' },
  { id: 'image-crop', files: ['photo'], expect: 'image' },
  { id: 'passport-photo', files: ['portrait'], expect: 'image' },
  { id: 'form-photo', files: ['portrait'], expect: 'image' },
  { id: 'image-convert', files: ['photo'], expect: 'image' },
  { id: 'remove-bg', files: ['portrait'], expect: 'image', alpha: true },
  { id: 'image-rotate', files: ['photo'], expect: 'image' },
  { id: 'image-watermark', files: ['photo'], expect: 'image' },
  { id: 'add-text', files: ['photo'], expect: 'image' },
  { id: 'image-adjust', files: ['photo'], expect: 'image' },
  { id: 'pixelate', files: ['photo'], expect: 'image' },
  { id: 'round-corners', files: ['photo'], expect: 'image' },
  { id: 'add-border', files: ['photo'], expect: 'image' },
  { id: 'merge-photo-signature', files: ['portrait', 'text'], expect: 'image' },
  { id: 'join-images', files: ['photo', 'photo'], expect: 'image' },
  { id: 'split-image', files: ['photo'], expect: 'image', minCount: 2 },
  { id: 'image-to-pdf', files: ['photo'], expect: 'pdf' },
  { id: 'image-to-text', files: ['text'], timeout: 240000, expect: 'text', contains: 'PaperKit' },
  { id: 'dpi-convert', files: ['photo'], expect: 'image' },
  { id: 'increase-kb', files: ['photo'], expect: 'image' },
];

// ---------- helpers ----------
async function open(id) {
  await page.goto(BASE + '/#/');
  await page.goto(BASE + '/#/tool/' + id);
  await page.waitForSelector('.page__title');
}
async function grabOutputs(dir) {
  // fetch every result blob in-page → base64 → save to disk (evidence)
  const items = await page.evaluate(async () => {
    const out = [];
    for (const a of document.querySelectorAll('.results__item a.btn')) {
      const blob = await (await fetch(a.href)).blob();
      const buf = new Uint8Array(await blob.arrayBuffer());
      let bin = ''; for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
      let dims = null, alpha = null;
      if (/^image\//.test(blob.type)) {
        try {
          const bmp = await createImageBitmap(blob);
          const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
          const x = c.getContext('2d'); x.drawImage(bmp, 0, 0);
          const d = x.getImageData(0, 0, c.width, c.height).data;
          let trans = 0; const n = d.length / 4;
          for (let i = 3; i < d.length; i += 4) if (d[i] < 12) trans++;
          dims = { w: bmp.width, h: bmp.height }; alpha = +(trans / n).toFixed(3);
        } catch {}
      }
      out.push({ name: a.getAttribute('download') || 'output', mime: blob.type, size: buf.length, b64: btoa(bin), dims, alpha });
    }
    return out;
  });
  const saved = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const fname = `${String(i + 1).padStart(2, '0')}-${it.name.replace(/[^\w.\-]+/g, '_')}`;
    fs.writeFileSync(path.join(dir, fname), Buffer.from(it.b64, 'base64'));
    saved.push({ file: fname, mime: it.mime, size: it.size, dims: it.dims, alpha: it.alpha });
  }
  return saved;
}
async function pdfPages(file) {
  try { const d = await PDFDocument.load(fs.readFileSync(file), { ignoreEncryption: true }); return d.getPageCount(); } catch { return -1; }
}
function magic(file) { const b = fs.readFileSync(file); return b.subarray(0, 8).toString('latin1'); }

// ---------- run every tool ----------
const results = [];
for (const cfg of TOOLS) {
  const { id } = cfg;
  const dir = path.join(OUT, id);
  fs.mkdirSync(dir, { recursive: true });
  const t0 = Date.now();
  try {
    await open(id);
    if (cfg.viewer) {
      await page.setInputFiles('input[type=file]', F.pdf);
      await page.waitForSelector('.reader__canvas', { timeout: 30000 });
      await page.waitForTimeout(1200);
      const w = await page.evaluate(() => document.querySelector('.reader__canvas')?.width || 0);
      await page.locator('.reader').screenshot({ path: path.join(dir, 'result.png') }).catch(() => {});
      const ok = w > 0;
      results.push({ id, ok, expect: 'viewer', info: `reader canvas width=${w}`, ms: Date.now() - t0, outputs: [] });
      console.log(`${ok ? 'PASS' : 'FAIL'}  ${id.padEnd(20)} reader canvas width=${w}`);
      continue;
    }
    if (!cfg.noInput) await page.setInputFiles('input[type=file]', (cfg.files || ['pdf']).map((k) => F[k]));
    if (cfg.select) { await page.waitForSelector('.thumb', { timeout: 30000 }); for (const i of cfg.select) await page.locator('.thumb').nth(i).click(); }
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
      await page.mouse.move(box.x + 30, box.y + 60); await page.mouse.down();
      await page.mouse.move(box.x + 120, box.y + 40, { steps: 8 });
      await page.mouse.move(box.x + 200, box.y + 90, { steps: 8 }); await page.mouse.up();
    }
    if (cfg.passwords) { const pw = page.locator('input[type=password]'); for (let i = 0; i < cfg.passwords.length; i++) await pw.nth(i).fill(cfg.passwords[i]); }
    if (cfg.fill) for (const [sel, val] of Object.entries(cfg.fill)) await page.locator(sel).fill(val);
    if (cfg.textarea) for (const [idx, val] of Object.entries(cfg.textarea)) await page.locator('textarea').nth(+idx).fill(val);
    if (cfg.selects) for (const [idx, val] of Object.entries(cfg.selects)) await page.locator('select').nth(+idx).selectOption(val);

    await page.click('button.btn--primary');
    await page.waitForSelector('.results__badge, .errorbox', { timeout: cfg.timeout || 120000 });
    if (await page.locator('.errorbox').count()) {
      const err = (await page.locator('.errorbox').textContent()).trim();
      await page.locator('.errorbox').screenshot({ path: path.join(dir, 'error.png') }).catch(() => {});
      results.push({ id, ok: false, expect: cfg.expect, info: 'ERROR: ' + err, ms: Date.now() - t0, outputs: [] });
      console.log(`FAIL  ${id.padEnd(20)} ${err}`);
      continue;
    }
    const summary = ((await page.locator('.results__summary').textContent()) || '').trim();
    const outputs = await grabOutputs(dir);
    await page.locator('.results').screenshot({ path: path.join(dir, 'result.png') }).catch(() => {});

    // ---- validate against expectation ----
    let ok = outputs.length > 0 && outputs.every((o) => o.size > 0);
    let detail = `${outputs.length} output(s)`;
    const first = outputs[0];
    if (first) {
      const fpath = path.join(dir, first.file);
      const mg = magic(fpath);
      if (cfg.expect === 'pdf') {
        ok = ok && mg.startsWith('%PDF');
        if (cfg.pages) { const n = await pdfPages(fpath); ok = ok && n === cfg.pages; detail += `, ${n} pages (want ${cfg.pages})`; }
        else detail += `, ${await pdfPages(fpath)} pages`;
      } else if (cfg.expect === 'image') {
        ok = ok && /^image\//.test(first.mime) && !!first.dims;
        detail += `, ${first.dims?.w}×${first.dims?.h} ${first.mime}`;
        if (cfg.alpha) { ok = ok && first.alpha > 0.3; detail += `, transparent=${first.alpha}`; }
        if (cfg.minCount) { ok = ok && outputs.length >= cfg.minCount; detail += `, count=${outputs.length} (want ≥${cfg.minCount})`; }
      } else if (cfg.expect === 'text') {
        const txt = fs.readFileSync(fpath, 'utf8');
        ok = ok && txt.length > 0;
        if (cfg.contains) { ok = ok && txt.includes(cfg.contains); detail += `, contains "${cfg.contains}"=${txt.includes(cfg.contains)}`; }
        detail += `, ${txt.length} chars`;
      } else if (cfg.expect === 'docx' || cfg.expect === 'xlsx' || cfg.expect === 'zip') {
        ok = ok && mg.startsWith('PK');
        detail += `, ${first.mime} ${first.size}B`;
      } else {
        detail += `, ${first.mime || mg} ${first.size}B`;
      }
    }
    results.push({ id, ok, expect: cfg.expect, info: `${summary} | ${detail}`, ms: Date.now() - t0, outputs });
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${id.padEnd(20)} ${detail} (${Date.now() - t0}ms)`);
  } catch (e) {
    results.push({ id, ok: false, expect: cfg.expect, info: 'EXCEPTION: ' + e.message.split('\n')[0], ms: Date.now() - t0, outputs: [] });
    console.log(`FAIL  ${id.padEnd(20)} EXCEPTION ${e.message.split('\n')[0]}`);
  }
}

await browser.close();
const passed = results.filter((r) => r.ok).length;
console.log(`\n==== ${passed}/${results.length} TOOLS PASSED (real files, outputs saved) ====`);
console.log('BROWSER ERRORS:', errors.length ? errors.slice(0, 5) : 'none');
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ passed, total: results.length, errors, results }, null, 2));

// ---------- markdown evidence report ----------
let md = `# PaperKit v1.5 — Full Real-File Audit\n\n`;
md += `**${passed}/${results.length} tools passed.** Every tool was run one-by-one on real fixtures `;
md += `(3-page PDF with text + embedded photo, 800×600 photo, 420×520 portrait, OCR text image, real .docx / .xlsx / .html, AES-256 protected PDF). `;
md += `Outputs and result screenshots are saved in \`audit-v15/<tool-id>/\`.\n\n`;
md += `| # | Tool | Result | Evidence |\n|---|------|--------|----------|\n`;
results.forEach((r, i) => {
  md += `| ${i + 1} | \`${r.id}\` | ${r.ok ? '✅ PASS' : '❌ FAIL'} | ${r.info.replace(/\|/g, '\\|')} |\n`;
});
md += `\nBrowser errors: ${errors.length ? errors.join('; ') : 'none'}\n`;
fs.writeFileSync(path.join(OUT, 'AUDIT.md'), md);
console.log('Evidence saved to', OUT);
if (passed < results.length) process.exitCode = 1;
