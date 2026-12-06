// Generates raster glass icons for the Daily Tools — glyphs drawn purely with
// canvas 2D paths (NO SVG), composited onto the crystal-glass base, tinted per
// category. Output: public/icons/<tool-id>.png (256×256).
import { chromium } from 'playwright';
import fs from 'fs';

const GRADIENTS = {
  Money: ['#34d399', '#059669'], Calculators: ['#818cf8', '#4f46e5'], Health: ['#fb7185', '#e11d48'],
  Converters: ['#38bdf8', '#0284c7'], 'Date & Time': ['#fbbf24', '#d97706'], Generators: ['#a78bfa', '#7c3aed'],
  Text: ['#22d3ee', '#0891b2'], Productivity: ['#fb923c', '#ea580c'],
};

// id → category (must match tools-daily.js)
const TOOLS = [
  ['emi-calculator', 'Money'], ['sip-calculator', 'Money'], ['gst-calculator', 'Money'], ['discount-calculator', 'Money'],
  ['tip-split', 'Money'], ['fuel-cost', 'Money'], ['electricity-bill', 'Money'], ['salary-calculator', 'Money'],
  ['percentage-calculator', 'Calculators'], ['age-calculator', 'Calculators'], ['gpa-calculator', 'Calculators'],
  ['bmi-calculator', 'Health'], ['calorie-calculator', 'Health'],
  ['unit-converter', 'Converters'], ['temperature-converter', 'Converters'], ['number-to-words', 'Converters'], ['roman-converter', 'Converters'],
  ['date-difference', 'Date & Time'], ['countdown-timer', 'Date & Time'], ['stopwatch', 'Date & Time'], ['world-clock', 'Date & Time'],
  ['qr-generator', 'Generators'], ['password-generator', 'Generators'], ['random-picker', 'Generators'],
  ['word-counter', 'Text'], ['case-converter', 'Text'],
  ['quick-notes', 'Productivity'], ['todo-list', 'Productivity'], ['shopping-list', 'Productivity'], ['expense-tracker', 'Productivity'],
];

const baseB64 = fs.readFileSync('scripts/icon-src/base-glass.png').toString('base64');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<body style="margin:0"></body>');

const icons = await page.evaluate(async ({ TOOLS, GRADIENTS, baseB64 }) => {
  const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const base = await load('data:image/png;base64,' + baseB64);
  const S = 256, inset = 5, r = 56;

  // ---- glyph drawing helpers (48×48 coordinate space) ----
  const setup = (x) => { x.scale(S / 48, S / 48); x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineWidth = 2.1; x.lineCap = 'round'; x.lineJoin = 'round'; };
  const rr = (x, a, b, w, h, rad) => { x.beginPath(); x.moveTo(a + rad, b); x.arcTo(a + w, b, a + w, b + h, rad); x.arcTo(a + w, b + h, a, b + h, rad); x.arcTo(a, b + h, a, b, rad); x.arcTo(a, b, a + w, b, rad); x.closePath(); };
  const stroke = (x) => x.stroke();
  const txt = (x, s, cx, cy, size = 16, weight = 'bold') => { x.save(); x.lineWidth = 1; x.font = `${weight} ${size}px Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, cx, cy); x.restore(); };
  const line = (x, a, b, c, d) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); stroke(x); };
  const circ = (x, cx, cy, rad, fill = false) => { x.beginPath(); x.arc(cx, cy, rad, 0, 7); fill ? x.fill() : stroke(x); };

  // Each glyph draws in 48×48 space.
  const GLYPHS = {
    'emi-calculator': (x) => { rr(x, 13, 9, 22, 30, 3); stroke(x); rr(x, 16, 12, 16, 6, 1); stroke(x); txt(x, '₹', 24, 28, 13); },
    'sip-calculator': (x) => { line(x, 12, 36, 12, 12); line(x, 12, 36, 38, 36); x.beginPath(); x.moveTo(15, 30); x.lineTo(22, 22); x.lineTo(28, 26); x.lineTo(36, 15); stroke(x); x.beginPath(); x.moveTo(36, 15); x.lineTo(31, 15); x.moveTo(36, 15); x.lineTo(36, 20); stroke(x); },
    'gst-calculator': (x) => { rr(x, 13, 9, 22, 30, 3); stroke(x); txt(x, '%', 24, 22, 16); line(x, 17, 32, 31, 32); },
    'discount-calculator': (x) => { x.beginPath(); x.moveTo(11, 24); x.lineTo(24, 11); x.lineTo(37, 11); x.lineTo(37, 24); x.lineTo(24, 37); x.closePath(); stroke(x); circ(x, 31, 17, 2, true); txt(x, '%', 24, 25, 12); },
    'tip-split': (x) => { rr(x, 12, 10, 24, 16, 2); stroke(x); line(x, 16, 16, 32, 16); line(x, 16, 20, 26, 20); line(x, 24, 26, 24, 34); line(x, 24, 34, 17, 38); line(x, 24, 34, 31, 38); },
    'fuel-cost': (x) => { rr(x, 12, 10, 16, 28, 2); stroke(x); rr(x, 15, 13, 10, 8, 1); stroke(x); x.beginPath(); x.moveTo(28, 16); x.lineTo(33, 16); x.lineTo(33, 30); x.arc(33, 30, 2.5, 0, Math.PI); stroke(x); line(x, 33, 16, 36, 13); },
    'electricity-bill': (x) => { x.beginPath(); x.moveTo(26, 8); x.lineTo(15, 26); x.lineTo(23, 26); x.lineTo(21, 40); x.lineTo(33, 21); x.lineTo(25, 21); x.closePath(); x.fill(); },
    'salary-calculator': (x) => { rr(x, 10, 14, 28, 20, 3); stroke(x); x.beginPath(); x.moveTo(10, 18); x.lineTo(38, 18); stroke(x); circ(x, 31, 25, 2.5, true); txt(x, '₹', 19, 26, 11); },
    'percentage-calculator': (x) => { circ(x, 17, 17, 4.5); circ(x, 31, 31, 4.5); line(x, 33, 13, 15, 35); },
    'age-calculator': (x) => { rr(x, 12, 12, 24, 26, 3); stroke(x); line(x, 12, 19, 36, 19); line(x, 18, 9, 18, 14); line(x, 30, 9, 30, 14); txt(x, '18', 24, 29, 12); },
    'gpa-calculator': (x) => { x.beginPath(); x.moveTo(24, 10); x.lineTo(40, 17); x.lineTo(24, 24); x.lineTo(8, 17); x.closePath(); stroke(x); x.beginPath(); x.moveTo(14, 20); x.lineTo(14, 30); x.quadraticCurveTo(24, 36, 34, 30); x.lineTo(34, 20); stroke(x); line(x, 40, 17, 40, 28); },
    'bmi-calculator': (x) => { circ(x, 24, 13, 4); x.beginPath(); x.moveTo(24, 17); x.lineTo(24, 30); stroke(x); line(x, 24, 21, 16, 26); line(x, 24, 21, 32, 26); line(x, 24, 30, 18, 39); line(x, 24, 30, 30, 39); },
    'calorie-calculator': (x) => { x.beginPath(); x.moveTo(24, 8); x.quadraticCurveTo(34, 18, 32, 28); x.quadraticCurveTo(31, 38, 24, 40); x.quadraticCurveTo(17, 38, 16, 28); x.quadraticCurveTo(15, 20, 24, 8); x.closePath(); stroke(x); x.beginPath(); x.moveTo(24, 24); x.quadraticCurveTo(28, 30, 24, 35); x.quadraticCurveTo(20, 30, 24, 24); x.fill(); },
    'unit-converter': (x) => { line(x, 12, 18, 32, 18); x.beginPath(); x.moveTo(32, 18); x.lineTo(28, 14); x.moveTo(32, 18); x.lineTo(28, 22); stroke(x); line(x, 36, 30, 16, 30); x.beginPath(); x.moveTo(16, 30); x.lineTo(20, 26); x.moveTo(16, 30); x.lineTo(20, 34); stroke(x); },
    'temperature-converter': (x) => { x.beginPath(); x.moveTo(21, 12); x.arc(24, 12, 3, Math.PI, 0); x.lineTo(27, 28); x.arc(24, 33, 6, -0.6, Math.PI + 0.6); x.closePath(); stroke(x); circ(x, 24, 33, 2.5, true); line(x, 24, 30, 24, 18); },
    'number-to-words': (x) => { txt(x, '123', 24, 16, 12); line(x, 14, 24, 34, 24); x.beginPath(); x.moveTo(34, 24); x.lineTo(30, 21); x.moveTo(34, 24); x.lineTo(30, 27); stroke(x); txt(x, 'abc', 24, 33, 12); },
    'roman-converter': (x) => { txt(x, 'XII', 24, 24, 16); line(x, 12, 34, 36, 34); line(x, 12, 14, 36, 14); },
    'date-difference': (x) => { rr(x, 9, 13, 14, 14, 2); stroke(x); rr(x, 25, 21, 14, 14, 2); stroke(x); line(x, 9, 17, 23, 17); line(x, 25, 25, 39, 25); x.beginPath(); x.moveTo(23, 13); x.lineTo(30, 13); x.lineTo(30, 18); stroke(x); },
    'countdown-timer': (x) => { x.beginPath(); x.moveTo(15, 9); x.lineTo(33, 9); x.lineTo(25, 24); x.lineTo(33, 39); x.lineTo(15, 39); x.lineTo(23, 24); x.closePath(); stroke(x); line(x, 18, 35, 30, 35); },
    'stopwatch': (x) => { circ(x, 24, 27, 13); line(x, 24, 27, 24, 19); line(x, 24, 27, 30, 30); line(x, 20, 9, 28, 9); line(x, 24, 9, 24, 14); line(x, 34, 15, 37, 12); },
    'world-clock': (x) => { circ(x, 24, 24, 15); x.beginPath(); x.ellipse(24, 24, 7, 15, 0, 0, 7); stroke(x); line(x, 9, 24, 39, 24); line(x, 24, 24, 24, 16); line(x, 24, 24, 30, 27); },
    'qr-generator': (x) => { rr(x, 10, 10, 11, 11, 1); stroke(x); rr(x, 27, 10, 11, 11, 1); stroke(x); rr(x, 10, 27, 11, 11, 1); stroke(x); x.fillRect(13, 13, 5, 5); x.fillRect(30, 13, 5, 5); x.fillRect(13, 30, 5, 5); x.fillRect(27, 27, 4, 4); x.fillRect(34, 27, 4, 4); x.fillRect(27, 34, 4, 4); x.fillRect(34, 34, 4, 4); },
    'password-generator': (x) => { rr(x, 13, 21, 22, 17, 3); stroke(x); x.beginPath(); x.moveTo(17, 21); x.lineTo(17, 15); x.arc(24, 15, 7, Math.PI, 0); x.lineTo(31, 21); stroke(x); txt(x, '•••', 24, 30, 12); },
    'random-picker': (x) => { rr(x, 10, 10, 28, 28, 6); stroke(x); circ(x, 17, 17, 2, true); circ(x, 31, 17, 2, true); circ(x, 24, 24, 2, true); circ(x, 17, 31, 2, true); circ(x, 31, 31, 2, true); },
    'word-counter': (x) => { line(x, 12, 14, 36, 14); line(x, 12, 21, 30, 21); line(x, 12, 28, 34, 28); rr(x, 26, 32, 12, 8, 2); stroke(x); txt(x, '9', 32, 36, 7); },
    'case-converter': (x) => { txt(x, 'A', 17, 24, 20); txt(x, 'a', 32, 26, 16); },
    'quick-notes': (x) => { x.beginPath(); x.moveTo(13, 9); x.lineTo(35, 9); x.lineTo(35, 33); x.lineTo(29, 39); x.lineTo(13, 39); x.closePath(); stroke(x); x.beginPath(); x.moveTo(35, 33); x.lineTo(29, 33); x.lineTo(29, 39); stroke(x); line(x, 17, 17, 31, 17); line(x, 17, 23, 31, 23); line(x, 17, 29, 26, 29); },
    'todo-list': (x) => { rr(x, 10, 12, 8, 8, 2); stroke(x); x.beginPath(); x.moveTo(12, 16); x.lineTo(14, 18); x.lineTo(17, 13); stroke(x); line(x, 22, 16, 38, 16); rr(x, 10, 26, 8, 8, 2); stroke(x); line(x, 22, 30, 38, 30); },
    'shopping-list': (x) => { circ(x, 17, 38, 2, true); circ(x, 32, 38, 2, true); x.beginPath(); x.moveTo(9, 10); x.lineTo(13, 10); x.lineTo(17, 30); x.lineTo(34, 30); x.lineTo(38, 15); x.lineTo(14, 15); stroke(x); },
    'expense-tracker': (x) => { rr(x, 10, 13, 28, 22, 3); stroke(x); line(x, 10, 19, 38, 19); x.beginPath(); x.moveTo(15, 30); x.lineTo(20, 25); x.lineTo(25, 28); x.lineTo(33, 22); stroke(x); },
  };

  const squircle = (x) => { x.beginPath(); x.moveTo(inset + r, inset); x.arcTo(S - inset, inset, S - inset, S - inset, r); x.arcTo(S - inset, S - inset, inset, S - inset, r); x.arcTo(inset, S - inset, inset, inset, r); x.arcTo(inset, inset, S - inset, inset, r); x.closePath(); };
  const out = [];
  for (const [id, cat] of TOOLS) {
    const [c1, c2] = GRADIENTS[cat] || GRADIENTS.Calculators;
    const c = document.createElement('canvas'); c.width = S; c.height = S;
    const x = c.getContext('2d');
    x.save(); squircle(x); x.clip();
    const grad = x.createLinearGradient(0, 0, S, S); grad.addColorStop(0, c1); grad.addColorStop(1, c2);
    x.fillStyle = grad; x.fillRect(0, 0, S, S);
    x.globalCompositeOperation = 'soft-light'; x.globalAlpha = 0.95; x.drawImage(base, 406, 95, 628, 628, 0, 0, S, S);
    x.globalCompositeOperation = 'overlay'; x.globalAlpha = 0.35; x.drawImage(base, 406, 95, 628, 628, 0, 0, S, S);
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    const gloss = x.createLinearGradient(0, 0, 0, S * 0.55); gloss.addColorStop(0, 'rgba(255,255,255,0.4)'); gloss.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gloss; x.fillRect(0, 0, S, S * 0.55);
    x.restore();
    squircle(x); x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,0.45)'; x.stroke();
    // glyph (canvas-drawn, embossed shadow)
    x.save(); x.shadowColor = 'rgba(0,0,0,0.30)'; x.shadowBlur = 5; x.shadowOffsetY = 2.5;
    setup(x); (GLYPHS[id] || GLYPHS['word-counter'])(x); x.restore();
    out.push({ id, dataUrl: c.toDataURL('image/png') });
  }
  return out;
}, { TOOLS, GRADIENTS, baseB64 });

fs.mkdirSync('public/icons', { recursive: true });
for (const ic of icons) fs.writeFileSync(`public/icons/${ic.id}.png`, Buffer.from(ic.dataUrl.split(',')[1], 'base64'));
await browser.close();
console.log(`Generated ${icons.length} daily glass icons (canvas-drawn, no SVG) → public/icons/`);
