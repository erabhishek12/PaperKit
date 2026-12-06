import { chromium } from 'playwright';
import { PDFDocument } from 'pdf-lib';
import fs from 'fs';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 2000 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
async function openTool(id) {
  await page.goto('http://localhost:5173/'); await page.waitForSelector('.toolcard');
  await page.goto('http://localhost:5173/#/tool/' + id); await page.waitForSelector('.page__title');
}
async function grab(path) {
  const b64 = await page.evaluate(async () => {
    const a = document.querySelector('.results__item a.btn');
    const buf = await (await fetch(a.href)).arrayBuffer();
    const b = new Uint8Array(buf); let s = '';
    for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
    return btoa(s);
  });
  fs.writeFileSync(path, Buffer.from(b64, 'base64'));
}
await page.goto('http://localhost:5173/'); await page.waitForSelector('.toolcard');
console.log('TOOLS:', await page.locator('.toolcard').count());

// PDF -> WORD
await openTool('pdf-to-word');
await page.setInputFiles('input[type=file]', '/tmp/pk-a.pdf');
await page.click('button.btn--primary');
await page.waitForSelector('.results__badge', { timeout: 120000 });
await grab('/tmp/pk-out.docx');
console.log('PDF→WORD:', await page.locator('.results__summary').textContent(), '| docx magic:', fs.readFileSync('/tmp/pk-out.docx').subarray(0,2).toString());

// WORD -> PDF (round-trip the docx we just made)
await openTool('word-to-pdf');
await page.setInputFiles('input[type=file]', '/tmp/pk-out.docx');
await page.click('button.btn--primary');
await page.waitForSelector('.results__badge', { timeout: 120000 });
await grab('/tmp/pk-roundtrip.pdf');
const rt = await PDFDocument.load(fs.readFileSync('/tmp/pk-roundtrip.pdf'));
console.log('WORD→PDF:', await page.locator('.results__summary').textContent(), '| pages:', rt.getPageCount());

// MAKE FILLABLE — place two fields by clicking the page
await openTool('make-fillable');
await page.setInputFiles('input[type=file]', '/tmp/pk-a.pdf');
await page.waitForSelector('.formbuilder__page img', { timeout: 30000 });
await page.locator('.formbuilder__page img').scrollIntoViewIfNeeded();
const box = await page.locator('.formbuilder__page img').boundingBox();
await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.4);
await page.locator('.chip', { hasText: 'Checkbox' }).click();
await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.55);
await page.click('button.btn--primary');
await page.waitForSelector('.results__badge', { timeout: 120000 });
await grab('/tmp/pk-fillable.pdf');
const fd = await PDFDocument.load(fs.readFileSync('/tmp/pk-fillable.pdf'));
console.log('MAKE-FILLABLE:', await page.locator('.results__summary').textContent(), '| form fields:', fd.getForm().getFields().length);

// READER
await openTool('read-pdf');
await page.setInputFiles('input[type=file]', '/tmp/pk-a.pdf');
await page.waitForSelector('.reader__canvas', { timeout: 30000 });
await page.waitForTimeout(1200);
const cw = await page.evaluate(() => document.querySelector('.reader__canvas')?.width || 0);
console.log('READER: canvas rendered width =', cw, '| page label =', await page.locator('.reader__page span').first().textContent());

await browser.close();
console.log('BROWSER ERRORS:', errors.length ? errors.slice(0,3) : 'none');
console.log('NEW-FEATURES E2E DONE');
