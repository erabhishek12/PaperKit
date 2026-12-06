// Verifies the ANDROID native save/open/share path by mocking the Capacitor
// bridge (window.androidBridge + PluginHeaders + nativePromise). Confirms the
// UI calls Filesystem.writeFile / FileOpener.open / Share.share with valid data.
import { chromium } from 'playwright';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import fs from 'fs';

// fixture
{
  const d = await PDFDocument.create();
  const f = await d.embedFont(StandardFonts.Helvetica);
  const p = d.addPage([595, 842]);
  p.drawText('Native path test', { x: 60, y: 740, size: 24, font: f });
  fs.writeFileSync('/tmp/pk-native.pdf', await d.save());
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 420, height: 900 } }); // phone-like
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

await page.addInitScript(() => {
  window.androidBridge = { postMessage: () => {} }; // makes Capacitor report 'android'
  window.__calls = [];
  window.__cbId = 0;
  window.Capacitor = {
    PluginHeaders: [
      { name: 'Filesystem', methods: [{ name: 'writeFile', rtype: 'promise' }, { name: 'mkdir', rtype: 'promise' }, { name: 'getUri', rtype: 'promise' }] },
      { name: 'FileOpener', methods: [{ name: 'open', rtype: 'promise' }] },
      { name: 'Share', methods: [{ name: 'share', rtype: 'promise' }] },
      { name: 'App', methods: [{ name: 'addListener', rtype: 'callback' }, { name: 'removeListener', rtype: 'callback' }, { name: 'exitApp', rtype: 'promise' }] },
    ],
    nativePromise: (plugin, method, options) => {
      window.__calls.push({ plugin, method, options });
      if (plugin === 'Filesystem' && method === 'writeFile') {
        return Promise.resolve({ uri: 'file:///data/user/0/com.paperkit.app/cache/' + (options.path || '') });
      }
      return Promise.resolve({});
    },
    nativeCallback: (plugin, method, options) => { window.__calls.push({ plugin, method, options }); return 'cb-' + (++window.__cbId); },
  };
});

await page.goto('http://localhost:5173/'); await page.waitForSelector('.toolcard');
console.log('isNativePlatform:', await page.evaluate(() => window.Capacitor.isNativePlatform()));

// Run merge to produce a result.
await page.goto('http://localhost:5173/#/tool/merge'); await page.waitForSelector('.page__title');
await page.setInputFiles('input[type=file]', ['/tmp/pk-native.pdf', '/tmp/pk-native.pdf']);
await page.click('button.btn--primary');
await page.waitForSelector('.results__badge', { timeout: 30000 });

// Native UI must show Save button + Open/Share icon buttons (no blob anchors).
const saveBtn = page.locator('.results__item button.btn', { hasText: 'Save' });
console.log('native Save button present:', await saveBtn.count() === 1);
console.log('blob anchors absent:', await page.locator('.results__item a.btn').count() === 0);

const calls = () => page.evaluate(() => window.__calls.filter((c) => c.plugin !== 'App'));
const reset = () => page.evaluate(() => { window.__calls = []; });

// SAVE -> Filesystem.writeFile to DOCUMENTS
await reset();
await saveBtn.click();
await page.waitForTimeout(600);
let c = await calls();
const saveCall = c.find((x) => x.plugin === 'Filesystem' && x.method === 'writeFile');
const saveDataOk = saveCall && saveCall.options.directory === 'DOCUMENTS' && /PaperKit\//.test(saveCall.options.path) && saveCall.options.data.length > 100;
const saveMagic = saveCall ? Buffer.from(saveCall.options.data, 'base64').subarray(0, 5).toString() : '';
console.log('SAVE -> Filesystem.writeFile DOCUMENTS:', !!saveCall, '| path:', saveCall?.options.path, '| data is PDF:', saveMagic === '%PDF-');
console.log('SAVE toast:', await page.locator('.toast').textContent().catch(() => null));

// OPEN -> Filesystem.writeFile (CACHE) + FileOpener.open
await reset();
await page.locator('.results__item button[aria-label^="Open"]').click();
await page.waitForTimeout(600);
c = await calls();
const openWrite = c.find((x) => x.plugin === 'Filesystem' && x.options.directory === 'CACHE');
const openCall = c.find((x) => x.plugin === 'FileOpener' && x.method === 'open');
console.log('OPEN -> cache write:', !!openWrite, '| FileOpener.open:', !!openCall, '| contentType:', openCall?.options.contentType, '| filePath:', openCall?.options.filePath);

// SHARE -> Filesystem.writeFile (CACHE) + Share.share
await reset();
await page.locator('.results__item button[aria-label^="Share"]').click();
await page.waitForTimeout(600);
c = await calls();
const shareCall = c.find((x) => x.plugin === 'Share' && x.method === 'share');
console.log('SHARE -> Share.share:', !!shareCall, '| files:', JSON.stringify(shareCall?.options.files));

await browser.close();
const ok = saveDataOk && saveMagic === '%PDF-' && !!openCall && !!shareCall;
console.log('\nNATIVE PATH:', ok ? 'PASS' : 'FAIL');
console.log('BROWSER ERRORS:', errors.length ? errors.slice(0, 5) : 'none');
