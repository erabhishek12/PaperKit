// Canvas-based image engine — all processing on-device. Powers the Image tools.
// Every transform returns a new canvas so previews and final output share code.

export async function loadCanvas(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    bitmap = await new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read this image.')); };
      img.src = url;
    });
  }
  const w = bitmap.width || bitmap.naturalWidth;
  const h = bitmap.height || bitmap.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  canvas.getContext('2d').drawImage(bitmap, 0, 0);
  bitmap.close?.();
  return canvas;
}

export function cloneCanvas(src) {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  return c;
}

export function resizeCanvas(src, w, h) {
  w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, w, h);
  return c;
}

export function cropCanvas(src, x, y, w, h) {
  x = Math.max(0, Math.round(x)); y = Math.max(0, Math.round(y));
  w = Math.max(1, Math.min(Math.round(w), src.width - x));
  h = Math.max(1, Math.min(Math.round(h), src.height - y));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').drawImage(src, x, y, w, h, 0, 0, w, h);
  return c;
}

export function rotateCanvas(src, deg) {
  const rad = (deg * Math.PI) / 180;
  const sin = Math.abs(Math.sin(rad)), cos = Math.abs(Math.cos(rad));
  const w = Math.ceil(src.width * cos + src.height * sin);
  const h = Math.ceil(src.width * sin + src.height * cos);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.translate(w / 2, h / 2);
  ctx.rotate(rad);
  ctx.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}

export function flipCanvas(src, horizontal, vertical) {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const ctx = c.getContext('2d');
  ctx.translate(horizontal ? src.width : 0, vertical ? src.height : 0);
  ctx.scale(horizontal ? -1 : 1, vertical ? -1 : 1);
  ctx.drawImage(src, 0, 0);
  return c;
}

// CSS-filter based effects (brightness/contrast/saturate/blur/grayscale/sepia/invert).
export function filterCanvas(src, filter) {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const ctx = c.getContext('2d');
  ctx.filter = filter;
  ctx.drawImage(src, 0, 0);
  return c;
}

export function pixelateCanvas(src, block) {
  block = Math.max(2, Math.round(block));
  const small = resizeCanvas(src, Math.max(1, src.width / block), Math.max(1, src.height / block));
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, c.width, c.height);
  return c;
}

export function roundCornersCanvas(src, radius) {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const ctx = c.getContext('2d');
  const r = Math.min(radius, src.width / 2, src.height / 2);
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.arcTo(src.width, 0, src.width, src.height, r);
  ctx.arcTo(src.width, src.height, 0, src.height, r);
  ctx.arcTo(0, src.height, 0, 0, r);
  ctx.arcTo(0, 0, src.width, 0, r);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(src, 0, 0);
  return c;
}

export function circleCropCanvas(src) {
  const size = Math.min(src.width, src.height);
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(src, (src.width - size) / 2, (src.height - size) / 2, size, size, 0, 0, size, size);
  return c;
}

export function addBorderCanvas(src, size, color) {
  const c = document.createElement('canvas');
  c.width = src.width + size * 2; c.height = src.height + size * 2;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(src, size, size);
  return c;
}

// Remove a solid/near-solid background. Improved algorithm:
//  1. Estimate the background from the median of the whole border ring (robust
//     even when the subject touches a corner, unlike a 4-corner average).
//  2. Flood-fill from the edges (only background connected to the border is
//     removed, so holes inside the subject are preserved).
//  3. Soft alpha matting around the cut + colour decontamination so edges look
//     clean instead of jagged, with an adjustable feather width.
export function removeBackgroundCanvas(src, { threshold = 42, feather = 2 } = {}) {
  const c = cloneCanvas(src);
  const ctx = c.getContext('2d');
  const { width: w, height: h } = c;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const N = w * h;

  // 1. Background colour = per-channel median of border pixels.
  const borderIdx = [];
  const step = Math.max(1, Math.floor(Math.min(w, h) / 240));
  for (let x = 0; x < w; x += step) { borderIdx.push(x, (h - 1) * w + x); }
  for (let y = 0; y < h; y += step) { borderIdx.push(y * w, y * w + w - 1); }
  const median = (ch) => {
    const vals = borderIdx.map((p) => d[p * 4 + ch]).sort((a, b) => a - b);
    return vals[vals.length >> 1];
  };
  const bg = [median(0), median(1), median(2)];
  const dist = (i) => {
    const dr = d[i] - bg[0], dg = d[i + 1] - bg[1], db = d[i + 2] - bg[2];
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };
  const T = Math.max(6, threshold);

  // 2. BFS flood fill from every border pixel.
  const alpha = new Float32Array(N).fill(1);
  const seen = new Uint8Array(N);
  const queue = new Int32Array(N);
  let qh = 0, qt = 0;
  const push = (p) => { if (!seen[p]) { seen[p] = 1; queue[qt++] = p; } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (qh < qt) {
    const p = queue[qh++];
    const i = p * 4;
    if (dist(i) > T) continue; // hit the subject — stop growing here
    alpha[p] = 0;
    const x = p % w, y = (p / w) | 0;
    if (x > 0) push(p - 1);
    if (x < w - 1) push(p + 1);
    if (y > 0) push(p - w);
    if (y < h - 1) push(p + w);
  }

  // 3. Soft matting: grow a feather band into the subject and set partial alpha
  //    from how close each pixel's colour is to the background.
  const passes = Math.max(0, Math.round(feather));
  for (let pass = 0; pass < passes; pass++) {
    const snapshot = alpha.slice();
    for (let p = 0; p < N; p++) {
      if (snapshot[p] < 1) continue;
      const x = p % w, y = (p / w) | 0;
      let nearCut = false;
      if (x > 0 && snapshot[p - 1] < 1) nearCut = true;
      else if (x < w - 1 && snapshot[p + 1] < 1) nearCut = true;
      else if (y > 0 && snapshot[p - w] < 1) nearCut = true;
      else if (y < h - 1 && snapshot[p + w] < 1) nearCut = true;
      if (!nearCut) continue;
      const a = Math.min(1, Math.max(0.12, (dist(p * 4) - T * 0.45) / (T * 0.7)));
      alpha[p] = Math.min(alpha[p], a);
    }
  }

  // 4. Write alpha + decontaminate edge colour (remove background bleed).
  for (let p = 0; p < N; p++) {
    const i = p * 4;
    const a = alpha[p];
    if (a >= 1) continue;
    if (a <= 0) { d[i + 3] = 0; continue; }
    for (let ch = 0; ch < 3; ch++) {
      const v = (d[i + ch] - bg[ch] * (1 - a)) / a;
      d[i + ch] = Math.max(0, Math.min(255, Math.round(v)));
    }
    d[i + 3] = Math.round(a * 255);
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// Replace transparent pixels with a solid color (e.g. white background for ID photos).
export function flattenOnColor(src, color) {
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(src, 0, 0);
  return c;
}

export function addTextCanvas(src, { text, x = 0.5, y = 0.9, size = 32, color = '#ffffff', font = 'sans-serif', bold = false, align = 'center', bg = null }) {
  const c = cloneCanvas(src);
  const ctx = c.getContext('2d');
  const px = x * c.width, py = y * c.height;
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (bg) {
    const m = ctx.measureText(text);
    const pad = size * 0.3;
    const bx = align === 'center' ? px - m.width / 2 - pad : align === 'right' ? px - m.width - pad : px - pad;
    ctx.fillStyle = bg;
    ctx.fillRect(bx, py - size / 2 - pad / 2, m.width + pad * 2, size + pad);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, px, py);
  return c;
}

export function watermarkCanvas(src, { text, image, opacity = 0.3, size = 48, color = '#ffffff', rotation = -30, position = 'center', tile = false, scale = 0.3 }) {
  const c = cloneCanvas(src);
  const ctx = c.getContext('2d');
  ctx.globalAlpha = opacity;
  const draw = (cx, cy) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((rotation * Math.PI) / 180);
    if (image) {
      const w = c.width * scale;
      const h = (image.height / image.width) * w;
      ctx.drawImage(image, -w / 2, -h / 2, w, h);
    } else {
      ctx.font = `bold ${size}px sans-serif`;
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text || '', 0, 0);
    }
    ctx.restore();
  };
  if (tile) {
    const stepX = c.width / 3, stepY = c.height / 3;
    for (let yy = stepY / 2; yy < c.height; yy += stepY)
      for (let xx = stepX / 2; xx < c.width; xx += stepX) draw(xx, yy);
  } else {
    const pos = {
      center: [0.5, 0.5], 'top-left': [0.2, 0.15], 'top-right': [0.8, 0.15],
      'bottom-left': [0.2, 0.85], 'bottom-right': [0.8, 0.85],
    }[position] || [0.5, 0.5];
    draw(pos[0] * c.width, pos[1] * c.height);
  }
  ctx.globalAlpha = 1;
  return c;
}

export function joinCanvases(canvases, direction = 'vertical', gap = 0, bg = '#ffffff') {
  if (!canvases.length) return document.createElement('canvas');
  let w, h;
  if (direction === 'vertical') {
    w = Math.max(...canvases.map((c) => c.width));
    h = canvases.reduce((s, c) => s + c.height, 0) + gap * (canvases.length - 1);
  } else {
    w = canvases.reduce((s, c) => s + c.width, 0) + gap * (canvases.length - 1);
    h = Math.max(...canvases.map((c) => c.height));
  }
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  let off = 0;
  for (const cv of canvases) {
    if (direction === 'vertical') { ctx.drawImage(cv, (w - cv.width) / 2, off); off += cv.height + gap; }
    else { ctx.drawImage(cv, off, (h - cv.height) / 2); off += cv.width + gap; }
  }
  return c;
}

export function encode(canvas, mime = 'image/jpeg', quality = 0.9) {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), mime, quality));
}

// Encode to (approximately) a target file size in KB by searching quality, then
// downscaling if needed. Returns { blob, quality, scale, width, height }.
export async function encodeTargetKB(canvas, mime, targetKB, { minQuality = 0.05, maxDim = 4096 } = {}) {
  const target = targetKB * 1024;
  let scale = 1;
  let work = canvas;
  if (Math.max(work.width, work.height) > maxDim) {
    const s = maxDim / Math.max(work.width, work.height);
    work = resizeCanvas(work, work.width * s, work.height * s);
    scale = s;
  }
  for (let attempt = 0; attempt < 8; attempt++) {
    let lo = minQuality, hi = 0.95, best = null;
    for (let i = 0; i < 8; i++) {
      const q = (lo + hi) / 2;
      const blob = await encode(work, mime, q);
      if (blob.size <= target) { best = { blob, q }; lo = q; } else { hi = q; }
      if (hi - lo < 0.02) break;
    }
    if (!best) best = { blob: await encode(work, mime, minQuality), q: minQuality };
    if (best.blob.size <= target || Math.max(work.width, work.height) <= 64) {
      return { blob: best.blob, quality: best.q, scale, width: work.width, height: work.height };
    }
    // Still too big at min quality -> shrink and retry.
    scale *= 0.8;
    work = resizeCanvas(canvas, canvas.width * scale, canvas.height * scale);
  }
  const blob = await encode(work, mime, minQuality);
  return { blob, quality: minQuality, scale, width: work.width, height: work.height };
}

// Fit a canvas into a target aspect ratio by center-cropping, then resize to exact px.
export function fitToSize(src, targetW, targetH) {
  const targetRatio = targetW / targetH;
  const srcRatio = src.width / src.height;
  let cropW = src.width, cropH = src.height, x = 0, y = 0;
  if (srcRatio > targetRatio) { cropW = src.height * targetRatio; x = (src.width - cropW) / 2; }
  else { cropH = src.width / targetRatio; y = (src.height - cropH) / 2; }
  const cropped = cropCanvas(src, x, y, cropW, cropH);
  return resizeCanvas(cropped, targetW, targetH);
}

export const DPI_PRESETS = [72, 96, 150, 200, 300, 600];
// mm -> pixels at a given DPI.
export const mmToPx = (mm, dpi) => Math.round((mm / 25.4) * dpi);
