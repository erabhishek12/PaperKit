// Renders Android launcher icons (legacy / round / adaptive foreground) from the
// professionally-designed app icon (public/logo.png — already a clean squircle).
import { chromium } from 'playwright';
import fs from 'fs';

const RES = 'android/app/src/main/res';
const logoB64 = fs.readFileSync('public/logo.png').toString('base64');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(`<body style="margin:0;background:transparent"><img id="im" src="data:image/png;base64,${logoB64}"></body>`);
await page.waitForFunction(() => document.getElementById('im').complete);

async function render(size, mode, out) {
  const data = await page.evaluate(({ size, mode }) => {
    const im = document.getElementById('im');
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const x = c.getContext('2d');
    if (mode === 'round') { x.beginPath(); x.arc(size / 2, size / 2, size / 2, 0, 7); x.clip(); x.drawImage(im, -size * 0.04, -size * 0.04, size * 1.08, size * 1.08); }
    else if (mode === 'fg') { const s = size * 0.80; x.drawImage(im, (size - s) / 2, (size - s) / 2, s, s); }
    else x.drawImage(im, 0, 0, size, size);
    return c.toDataURL('image/png');
  }, { size, mode });
  fs.writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
}
const densities = [['mdpi', 48, 108], ['hdpi', 72, 162], ['xhdpi', 96, 216], ['xxhdpi', 144, 324], ['xxxhdpi', 192, 432]];
for (const [name, legacy, adaptive] of densities) {
  const dir = `${RES}/mipmap-${name}`; fs.mkdirSync(dir, { recursive: true });
  await render(legacy, 'square', `${dir}/ic_launcher.png`);
  await render(legacy, 'round', `${dir}/ic_launcher_round.png`);
  await render(adaptive, 'fg', `${dir}/ic_launcher_foreground.png`);
  console.log(`${name}: ${legacy}px / fg ${adaptive}px`);
}
await browser.close();
console.log('Launcher icons generated from the redesigned app icon.');
