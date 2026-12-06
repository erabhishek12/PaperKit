// Generates a real raster glass icon for EVERY tool by compositing its unique
// glyph onto the AI-generated crystal-glass base, tinted per category.
// Output: public/icons/<tool-id>.png  (256×256, transparent).
import { chromium } from 'playwright';
import fs from 'fs';

const GRADIENTS = {
  Organize: ['#7c6cff', '#4b3fd6'], Convert: ['#4f9dff', '#2563eb'], Optimize: ['#2dd4bf', '#0d9488'],
  Edit: ['#fbbf24', '#d97706'], Security: ['#fb7185', '#e11d48'], Business: ['#4ade80', '#16a34a'],
  Analyze: ['#c084fc', '#9333ea'], Resize: ['#38bdf8', '#0284c7'], Compress: ['#34d399', '#059669'],
  'ID Photos': ['#f472b6', '#db2777'], Effects: ['#a78bfa', '#7c3aed'], Combine: ['#fb923c', '#ea580c'],
};
const baseB64 = fs.readFileSync('scripts/icon-src/base-glass.png').toString('base64');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://localhost:5173/#/__icons');
await page.waitForSelector('#iconfactory .glyphcell svg');
const glyphs = await page.evaluate(() =>
  [...document.querySelectorAll('#iconfactory .glyphcell')].map((c) => ({
    id: c.dataset.id, cat: c.dataset.cat,
    svg: c.querySelector('svg').outerHTML.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '),
  }))
);
console.log('glyphs extracted:', glyphs.length);

const icons = await page.evaluate(async ({ glyphs, GRADIENTS, baseB64 }) => {
  const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const base = await load('data:image/png;base64,' + baseB64);
  const S = 256, inset = 5, r = 56;
  const squircle = (x) => { x.beginPath(); x.moveTo(inset + r, inset); x.arcTo(S - inset, inset, S - inset, S - inset, r); x.arcTo(S - inset, S - inset, inset, S - inset, r); x.arcTo(inset, S - inset, inset, inset, r); x.arcTo(inset, inset, S - inset, inset, r); x.closePath(); };
  const out = [];
  for (const g of glyphs) {
    const [c1, c2] = GRADIENTS[g.cat] || GRADIENTS.Edit;
    const c = document.createElement('canvas'); c.width = S; c.height = S;
    const x = c.getContext('2d');
    x.save(); squircle(x); x.clip();
    // category gradient
    const grad = x.createLinearGradient(0, 0, S, S); grad.addColorStop(0, c1); grad.addColorStop(1, c2);
    x.fillStyle = grad; x.fillRect(0, 0, S, S);
    // glass lighting texture from the generated base (crop the centered tile)
    x.globalCompositeOperation = 'soft-light'; x.globalAlpha = 0.95;
    x.drawImage(base, 406, 95, 628, 628, 0, 0, S, S);
    x.globalCompositeOperation = 'overlay'; x.globalAlpha = 0.35;
    x.drawImage(base, 406, 95, 628, 628, 0, 0, S, S);
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    // glossy top sheen
    const gloss = x.createLinearGradient(0, 0, 0, S * 0.55); gloss.addColorStop(0, 'rgba(255,255,255,0.4)'); gloss.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gloss; x.fillRect(0, 0, S, S * 0.55);
    x.restore();
    // inner highlight rim
    squircle(x); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,0.45)'; x.stroke();
    // glyph with a soft drop shadow for an embossed 3D look
    const glyphImg = await load('data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(g.svg))));
    x.save(); x.shadowColor = 'rgba(0,0,0,0.30)'; x.shadowBlur = 5; x.shadowOffsetY = 2.5;
    x.drawImage(glyphImg, 0, 0, S, S); x.restore();
    out.push({ id: g.id, dataUrl: c.toDataURL('image/png') });
  }
  return out;
}, { glyphs, GRADIENTS, baseB64 });

fs.mkdirSync('public/icons', { recursive: true });
for (const ic of icons) fs.writeFileSync(`public/icons/${ic.id}.png`, Buffer.from(ic.dataUrl.split(',')[1], 'base64'));
await browser.close();
console.log(`Generated ${icons.length} glass tool icons → public/icons/`);
