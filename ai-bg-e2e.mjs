// Proves the AI background remover works on a REAL photo with a busy background
// (not a synthetic solid-colour fixture). Downloads the ISNet model once from the
// CDN, runs inference on-device, and saves the cut-out as evidence in audit-v19/.
import { chromium } from 'playwright';
import fs from 'fs';

const BASE = 'http://localhost:5173';
const PHOTO = '/home/user/image-search/person-portrait-photo-outdoor-busy-backg-1.webp';
fs.mkdirSync('audit-v19', { recursive: true });

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 1600 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(BASE + '/#/'); await p.waitForSelector('.toolcard');
await p.goto(BASE + '/#/tool/remove-bg'); await p.waitForSelector('.page__title');
await p.setInputFiles('input[type=file]', PHOTO);
await p.locator('select').nth(0).selectOption('ai');
await p.waitForSelector('button.btn--primary:not([disabled])', { timeout: 60000 });
await p.click('button.btn--primary');
await p.waitForSelector('.results__badge, .errorbox', { timeout: 220000 });

let pass = false;
if (await p.locator('.errorbox').count()) {
  console.log('FAIL errorbox:', await p.locator('.errorbox').textContent());
} else {
  const out = await p.evaluate(async () => {
    const a = document.querySelector('.results__item a.btn');
    const blob = await (await fetch(a.href)).blob();
    const buf = new Uint8Array(await blob.arrayBuffer());
    let bin = ''; for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
    const bmp = await createImageBitmap(blob);
    const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
    const x = c.getContext('2d'); x.drawImage(bmp, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let trans = 0, opaque = 0; const n = d.length / 4;
    for (let i = 3; i < d.length; i += 4) { if (d[i] < 12) trans++; else if (d[i] > 200) opaque++; }
    return { size: buf.length, b64: btoa(bin), w: bmp.width, h: bmp.height, trans: +(trans / n).toFixed(3), opaque: +(opaque / n).toFixed(3) };
  });
  fs.writeFileSync('audit-v19/bg-ai-cutout.png', Buffer.from(out.b64, 'base64'));
  fs.copyFileSync(PHOTO, 'audit-v19/bg-ai-source.webp');
  pass = out.trans > 0.2 && out.opaque > 0.1;
  console.log(`AI cut-out: ${out.w}x${out.h} ${out.size}B · transparent=${out.trans} opaque=${out.opaque}`);
  console.log(pass ? 'PASS: real-photo background removed, subject kept (evidence saved)' : 'FAIL: unexpected alpha');
}
console.log('pageerrors:', errs.length ? errs.slice(0, 3) : 'none');
await b.close();
process.exit(pass && errs.length === 0 ? 0 : 1);
