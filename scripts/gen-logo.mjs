// Professional, graphic-designer-style app icon for PaperKit.
// Concept: a "kit" of stacked document sheets; the top sheet shows text lines +
// a photo block (PDF + image tools). Clean geometry, refined gradient, subtle
// depth — deliberately NOT the over-glossy AI look. Pure canvas → raster PNG.
import { chromium } from 'playwright';
import fs from 'fs';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<body style="margin:0"></body>');

const dataUrl = await page.evaluate(() => {
  const S = 1024;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const x = c.getContext('2d');

  // ---- squircle background ----
  const r = 232;
  const squircle = (inset = 0, rad = r) => {
    const a = inset, b = S - inset;
    x.beginPath();
    x.moveTo(a + rad, a);
    x.arcTo(b, a, b, b, rad); x.arcTo(b, b, a, b, rad);
    x.arcTo(a, b, a, a, rad); x.arcTo(a, a, b, a, rad);
    x.closePath();
  };
  squircle();
  const bg = x.createLinearGradient(120, 80, 900, 980);
  bg.addColorStop(0, '#5b54f0');
  bg.addColorStop(0.55, '#6d5cf6');
  bg.addColorStop(1, '#8b5cf6');
  x.fillStyle = bg; x.fill();

  // soft top-left light + bottom-right depth (very subtle, not glossy)
  x.save(); squircle(); x.clip();
  const light = x.createRadialGradient(300, 220, 40, 300, 220, 720);
  light.addColorStop(0, 'rgba(255,255,255,0.22)');
  light.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = light; x.fillRect(0, 0, S, S);
  const depth = x.createLinearGradient(0, 620, 0, S);
  depth.addColorStop(0, 'rgba(30,20,80,0)');
  depth.addColorStop(1, 'rgba(30,20,80,0.20)');
  x.fillStyle = depth; x.fillRect(0, 0, S, S);
  x.restore();

  // ---- helper: rounded rect path ----
  const rr = (px, py, w, h, rad) => {
    x.beginPath();
    x.moveTo(px + rad, py);
    x.arcTo(px + w, py, px + w, py + h, rad);
    x.arcTo(px + w, py + h, px, py + h, rad);
    x.arcTo(px, py + h, px, py, rad);
    x.arcTo(px, py, px + w, py, rad);
    x.closePath();
  };

  // ---- back sheet (the "kit" stack) ----
  x.save();
  x.translate(S / 2 + 26, S / 2 + 30);
  x.rotate(4.5 * Math.PI / 180);
  x.shadowColor = 'rgba(25,18,70,0.30)'; x.shadowBlur = 34; x.shadowOffsetY = 16;
  rr(-185, -235, 370, 470, 30);
  x.fillStyle = '#dcd9fb'; x.fill();
  x.restore();

  // ---- front sheet with folded corner ----
  x.save();
  x.translate(S / 2 - 14, S / 2 - 16);
  x.rotate(-3.5 * Math.PI / 180);
  x.shadowColor = 'rgba(25,18,70,0.34)'; x.shadowBlur = 40; x.shadowOffsetY = 20;
  const W = 380, H = 480, fold = 92, rad = 30;
  const L = -W / 2, T = -H / 2, R = W / 2, B = H / 2;
  x.beginPath();
  x.moveTo(L + rad, T);
  x.lineTo(R - fold, T);
  x.lineTo(R, T + fold);
  x.lineTo(R, B - rad);
  x.arcTo(R, B, R - rad, B, rad);
  x.lineTo(L + rad, B);
  x.arcTo(L, B, L, B - rad, rad);
  x.lineTo(L, T + rad);
  x.arcTo(L, T, L + rad, T, rad);
  x.closePath();
  const paper = x.createLinearGradient(0, T, 0, B);
  paper.addColorStop(0, '#ffffff'); paper.addColorStop(1, '#f1f0fb');
  x.fillStyle = paper; x.fill();
  x.shadowColor = 'transparent';

  // folded corner triangle
  x.beginPath();
  x.moveTo(R - fold, T); x.lineTo(R, T + fold); x.lineTo(R - fold, T + fold); x.closePath();
  const foldG = x.createLinearGradient(R - fold, T, R, T + fold);
  foldG.addColorStop(0, '#c7c3f7'); foldG.addColorStop(1, '#a9a3f2');
  x.fillStyle = foldG; x.fill();

  // ---- content on the sheet ----
  // text lines
  x.fillStyle = '#c9c6ee';
  const line = (ly, w) => { rr(L + 46, ly, w, 22, 11); x.fill(); };
  line(T + 70, 200);
  line(T + 116, 250);
  line(T + 162, 168);

  // photo block (image tools) — rounded rect with mountain + sun
  const px = L + 46, py = T + 226, pw = W - 92, ph = 150;
  rr(px, py, pw, ph, 20);
  const photoG = x.createLinearGradient(px, py, px + pw, py + ph);
  photoG.addColorStop(0, '#6d5cf6'); photoG.addColorStop(1, '#8b5cf6');
  x.fillStyle = photoG; x.fill();
  x.save(); rr(px, py, pw, ph, 20); x.clip();
  // sun
  x.fillStyle = '#ffd76a';
  x.beginPath(); x.arc(px + pw - 52, py + 44, 22, 0, 7); x.fill();
  // mountains
  x.fillStyle = 'rgba(255,255,255,0.92)';
  x.beginPath();
  x.moveTo(px, py + ph);
  x.lineTo(px + 78, py + 62);
  x.lineTo(px + 150, py + ph);
  x.closePath(); x.fill();
  x.fillStyle = 'rgba(255,255,255,0.72)';
  x.beginPath();
  x.moveTo(px + 110, py + ph);
  x.lineTo(px + 196, py + 84);
  x.lineTo(px + pw, py + ph);
  x.closePath(); x.fill();
  x.restore();

  // bottom accent line
  x.fillStyle = '#dedbf7';
  rr(L + 46, B - 64, 150, 20, 10); x.fill();
  x.restore();

  // ---- hairline rim on the squircle ----
  squircle(3, r - 3);
  x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,0.30)'; x.stroke();

  // downscale to 512 for crisp edges
  const out = document.createElement('canvas'); out.width = 512; out.height = 512;
  out.getContext('2d').drawImage(c, 0, 0, 512, 512);
  return out.toDataURL('image/png');
});

fs.writeFileSync('public/logo.png', Buffer.from(dataUrl.split(',')[1], 'base64'));
await browser.close();
console.log('Professional app icon written → public/logo.png (512×512)');
