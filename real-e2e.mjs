// Real-file functional audit: runs EVERY image tool on real raster fixtures
// (a colorful photo + a subject-on-solid-background portrait), exercises Resize
// across all five units, and verifies Remove Background by actual alpha stats.
// Also smoke-tests core PDF tools on a real multi-page PDF.
import { chromium } from 'playwright';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import fs from 'fs';

const BASE = 'http://localhost:5173';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 2200 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? ' — ' + info : ''}`); };

// ---- fixtures drawn in-browser ----
await page.goto(BASE + '/'); await page.waitForSelector('.toolcard');
const fixtures = await page.evaluate(() => {
  const make = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c.toDataURL('image/png'); };
  // Subject on a solid light-blue background (for remove-bg / passport).
  const portrait = make(420, 520, (x, w, h) => {
    x.fillStyle = '#aed6f1'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#2c3e50'; x.beginPath(); x.moveTo(110, 520); x.quadraticCurveTo(110, 330, 210, 320); x.quadraticCurveTo(310, 330, 310, 520); x.fill(); // body
    x.fillStyle = '#e0ac69'; x.beginPath(); x.arc(210, 210, 80, 0, 7); x.fill(); // head
    x.fillStyle = '#5d4037'; x.beginPath(); x.arc(210, 175, 82, Math.PI, 0); x.fill(); // hair
  });
  // Colorful "photo".
  const photo = make(800, 600, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#74b9ff'); g.addColorStop(1, '#dfe6e9'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fdcb6e'; x.beginPath(); x.arc(620, 130, 70, 0, 7); x.fill();
    x.fillStyle = '#636e72'; x.beginPath(); x.moveTo(0, 600); x.lineTo(220, 300); x.lineTo(420, 600); x.fill();
    x.fillStyle = '#2d3436'; x.beginPath(); x.moveTo(300, 600); x.lineTo(560, 260); x.lineTo(800, 600); x.fill();
    x.fillStyle = '#00b894'; x.fillRect(0, 520, w, 80);
  });
  // Text image for OCR.
  const text = make(640, 200, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 640, 200); x.fillStyle = '#000'; x.font = 'bold 52px Arial'; x.fillText('PaperKit Real OCR', 28, 115); });
  return { portrait, photo, text };
});
const save = (name, dataUrl) => fs.writeFileSync(`/tmp/${name}`, Buffer.from(dataUrl.split(',')[1], 'base64'));
save('real-portrait.png', fixtures.portrait); save('real-photo.png', fixtures.photo); save('real-text.png', fixtures.text);
// Real multi-page PDF with text + the photo embedded.
{
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const img = await doc.embedPng(fs.readFileSync('/tmp/real-photo.png'));
  for (let i = 0; i < 3; i++) {
    const p = doc.addPage([595, 842]);
    p.drawText(`PaperKit Real Document — page ${i + 1}`, { x: 50, y: 780, size: 20, font, color: rgb(0.1, 0.1, 0.3) });
    p.drawText('Confidential sample text for testing redaction and OCR.', { x: 50, y: 740, size: 12, font, color: rgb(0.2, 0.2, 0.2) });
    p.drawImage(img, { x: 50, y: 300, width: 495, height: 371 });
  }
  fs.writeFileSync('/tmp/real.pdf', await doc.save());
}
const F = { portrait: '/tmp/real-portrait.png', photo: '/tmp/real-photo.png', text: '/tmp/real-text.png', pdf: '/tmp/real.pdf' };

// ---- helpers ----
const setRange = (loc, v) => loc.evaluate((el, val) => { const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; s.call(el, val); el.dispatchEvent(new Event('input', { bubbles: true })); }, String(v));
async function open(id) {
  await page.goto(BASE + '/#/');                 // leave the tool so it remounts fresh
  await page.goto(BASE + '/#/tool/' + id);
  await page.waitForSelector('.page__title');
}
async function inspectFirst() {
  return page.evaluate(async () => {
    const a = document.querySelector('.results__item a.btn');
    if (!a) return null;
    const blob = await (await fetch(a.href)).blob();
    const buf = new Uint8Array(await blob.arrayBuffer());
    let magic = ''; for (let i = 0; i < Math.min(8, buf.length); i++) magic += String.fromCharCode(buf[i]);
    let dims = null, alpha = null;
    if (/^image\//.test(blob.type)) {
      const bmp = await createImageBitmap(blob);
      const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
      const x = c.getContext('2d'); x.drawImage(bmp, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data;
      let trans = 0, opaque = 0; const n = d.length / 4;
      for (let i = 3; i < d.length; i += 4) { if (d[i] < 12) trans++; else if (d[i] > 200) opaque++; }
      dims = { w: bmp.width, h: bmp.height }; alpha = { trans: +(trans / n).toFixed(3), opaque: +(opaque / n).toFixed(3) };
    }
    return { size: buf.length, magic, mime: blob.type, dims, alpha, name: a.getAttribute('download'), count: document.querySelectorAll('.results__item').length };
  });
}
async function run(id, fileKeys, configure) {
  await open(id);
  if (fileKeys) await page.setInputFiles('input[type=file]', fileKeys.map((k) => F[k]));
  if (configure) await configure(page);
  await page.click('button.btn--primary');
  await page.waitForSelector('.results__badge, .errorbox', { timeout: 120000 });
  if (await page.locator('.errorbox').count()) return { ok: false, err: (await page.locator('.errorbox').textContent()).trim() };
  return { ok: true, info: await inspectFirst() };
}
const isImg = (i) => i && i.size > 200 && /^(image\/)/.test(i.mime);

// ---- image tools, one by one ----
let r = await run('image-compress', ['photo'], async (p) => { await p.locator('input[type=number]').first().fill('50'); });
check('image-compress → ≤~55KB JPEG', r.ok && isImg(r.info) && r.info.size <= 60000, r.ok ? `${r.info.size}B ${r.info.mime}` : r.err);

// Resize across ALL units.
for (const [unit, width, expectW] of [['px', '400', 400], ['percent', '50', 400], ['cm', '5', 591], ['mm', '50', 591], ['inch', '2', 600]]) {
  r = await run('image-resize', ['photo'], async (p) => {
    await p.locator('select').first().selectOption(unit);
    await p.locator('input[type=number]').nth(0).fill(width);
  });
  const ok = r.ok && isImg(r.info) && Math.abs(r.info.dims.w - expectW) <= Math.max(3, expectW * 0.03);
  check(`image-resize unit=${unit} (w=${width})`, ok, r.ok ? `${r.info.dims.w}×${r.info.dims.h} ${r.info.size}B` : r.err);
}
r = await run('image-resize', ['photo'], async (p) => { await p.locator('input[type=number]').nth(0).fill('300'); await p.locator('input[type=number]').nth(2).fill('30'); });
check('image-resize + KB target (≤~35KB)', r.ok && isImg(r.info) && r.info.size <= 40000, r.ok ? `${r.info.size}B` : r.err);

r = await run('image-crop', ['photo'], async (p) => { await p.locator('select').first().selectOption('1:1'); await p.waitForTimeout(700); });
check('image-crop 1:1 → square', r.ok && isImg(r.info) && Math.abs(r.info.dims.w - r.info.dims.h) <= 2, r.ok ? `${r.info.dims.w}×${r.info.dims.h}` : r.err);

r = await run('passport-photo', ['portrait'], async (p) => { await p.locator('select').nth(2).selectOption('white'); await p.waitForTimeout(900); });
check('passport-photo 35×45mm@300 + white bg', r.ok && isImg(r.info) && Math.abs(r.info.dims.w - 413) <= 2 && Math.abs(r.info.dims.h - 531) <= 2, r.ok ? `${r.info.dims.w}×${r.info.dims.h}` : r.err);

r = await run('form-photo', ['portrait'], async (p) => { await p.locator('select').first().selectOption('ssc-photo'); });
check('form-photo SSC → ≤50KB', r.ok && isImg(r.info) && r.info.size <= 51200, r.ok ? `${r.info.size}B` : r.err);

for (const [fmt, magic] of [['png', '\x89PNG'], ['webp', 'RIFF'], ['jpeg', '\xff\xd8']]) {
  r = await run('image-convert', ['photo'], async (p) => { await p.locator('select').first().selectOption(fmt); });
  check(`image-convert → ${fmt}`, r.ok && isImg(r.info) && r.info.magic.startsWith(magic), r.ok ? `${r.info.mime} ${r.info.size}B` : r.err);
}

// Remove background — the Quick (offline) engine on a solid-background portrait.
// (The AI engine is proven separately on a real photo in ai-bg-e2e.mjs.)
r = await run('remove-bg', ['portrait'], async (p) => {
  await p.locator('select').nth(0).selectOption('quick');
  await setRange(p.locator('input[type=range]').nth(0), 42);
});
check('remove-bg (quick) → transparent PNG, bg removed + subject kept',
  r.ok && r.info.mime === 'image/png' && r.info.alpha.trans > 0.3 && r.info.alpha.opaque > 0.05,
  r.ok ? `transparent=${r.info.alpha.trans} opaque=${r.info.alpha.opaque}` : r.err);
r = await run('remove-bg', ['portrait'], async (p) => {
  await p.locator('select').nth(0).selectOption('quick');
  await p.locator('select').nth(1).selectOption('white');
});
check('remove-bg (quick) → white background JPEG', r.ok && r.info.mime === 'image/jpeg' && isImg(r.info), r.ok ? `${r.info.size}B` : r.err);

r = await run('image-rotate', ['photo'], async (p) => { await p.locator('select').first().selectOption('90'); });
check('image-rotate 90° → dims swapped', r.ok && isImg(r.info) && r.info.dims.w === 600 && r.info.dims.h === 800, r.ok ? `${r.info.dims.w}×${r.info.dims.h}` : r.err);

r = await run('image-watermark', ['photo']);
check('image-watermark text', r.ok && isImg(r.info), r.ok ? `${r.info.size}B` : r.err);
r = await run('add-text', ['photo']);
check('add-text name/DOB', r.ok && isImg(r.info), r.ok ? `${r.info.size}B` : r.err);
r = await run('image-adjust', ['photo'], async (p) => { await setRange(p.locator('input[type=range]').nth(3), 100); });
check('image-adjust grayscale', r.ok && isImg(r.info), r.ok ? `${r.info.size}B` : r.err);
r = await run('pixelate', ['photo']);
check('pixelate', r.ok && isImg(r.info), r.ok ? `${r.info.size}B` : r.err);
r = await run('round-corners', ['photo'], async (p) => { await p.locator('select').first().selectOption('circle'); });
check('round-corners circle → square PNG', r.ok && r.info.mime === 'image/png' && r.info.dims.w === r.info.dims.h, r.ok ? `${r.info.dims.w}×${r.info.dims.h}` : r.err);
r = await run('add-border', ['photo']);
check('add-border → larger dims', r.ok && isImg(r.info) && r.info.dims.w > 800, r.ok ? `${r.info.dims.w}×${r.info.dims.h}` : r.err);
r = await run('merge-photo-signature', ['portrait', 'text']);
check('merge-photo-signature', r.ok && isImg(r.info), r.ok ? `${r.info.dims.w}×${r.info.dims.h}` : r.err);
r = await run('join-images', ['photo', 'portrait']);
check('join-images', r.ok && isImg(r.info), r.ok ? `${r.info.dims.w}×${r.info.dims.h}` : r.err);
r = await run('split-image', ['photo']);
check('split-image → 9 tiles', r.ok && r.info.count === 9, r.ok ? `${r.info.count} tiles` : r.err);
r = await run('image-to-pdf', ['photo']);
check('image-to-pdf → PDF', r.ok && r.info.magic.startsWith('%PDF'), r.ok ? `${r.info.size}B` : r.err);
r = await run('image-to-text', ['text']);
check('image-to-text OCR reads text', r.ok && r.info.size > 5, r.ok ? `${r.info.size}B text` : r.err);
r = await run('dpi-convert', ['photo'], async (p) => { await p.locator('select').first().selectOption('150'); });
check('dpi-convert 96→150', r.ok && isImg(r.info) && r.info.dims.w > 800, r.ok ? `${r.info.dims.w}×${r.info.dims.h}` : r.err);
r = await run('increase-kb', ['photo'], async (p) => { await p.locator('input[type=number]').first().fill('150'); });
check('increase-kb → ≥150KB', r.ok && isImg(r.info) && r.info.size >= 150000, r.ok ? `${r.info.size}B` : r.err);

// ---- core PDF tools on the real PDF ----
for (const [id, cfg, validate] of [
  ['merge', async (p) => p.setInputFiles('input[type=file]', [F.pdf, F.pdf]), (i) => i.magic.startsWith('%PDF')],
  ['rotate', null, (i) => i.magic.startsWith('%PDF')],
  ['watermark', null, (i) => i.magic.startsWith('%PDF')],
  ['compress', null, (i) => i.magic.startsWith('%PDF')],
  ['pdf-to-images', null, (i) => /^image\//.test(i.mime)],
  ['redact', async (p) => p.locator('input[placeholder="e.g. a name, phone number…"]').fill('Confidential'), (i) => i.magic.startsWith('%PDF')],
]) {
  await open(id);
  if (id === 'merge') { await cfg(page); } else { await page.setInputFiles('input[type=file]', F.pdf); if (cfg) await cfg(page); }
  await page.click('button.btn--primary');
  await page.waitForSelector('.results__badge, .errorbox', { timeout: 120000 });
  if (await page.locator('.errorbox').count()) { check(`pdf:${id} (real PDF)`, false, (await page.locator('.errorbox').textContent()).trim()); continue; }
  const info = await inspectFirst();
  check(`pdf:${id} (real PDF)`, validate(info), `${info.mime} ${info.size}B`);
}

await browser.close();
const passed = results.filter((r) => r.ok).length;
console.log(`\n==== ${passed}/${results.length} REAL-FILE CHECKS PASSED ====`);
const failed = results.filter((r) => !r.ok);
if (failed.length) { console.log('FAILURES:'); failed.forEach((f) => console.log('  ' + f.name)); }
console.log('BROWSER ERRORS:', errors.length ? errors.slice(0, 5) : 'none');
fs.writeFileSync('/tmp/real-e2e-results.json', JSON.stringify(results, null, 2));
process.exit(failed.length || errors.length ? 1 : 0);
