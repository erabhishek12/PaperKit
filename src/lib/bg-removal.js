// Real AI background removal that runs ON-DEVICE (the photo never leaves the
// device). Uses @imgly/background-removal (ISNet neural net via ONNX Runtime).
// The model weights are fetched once from the public CDN and cached by the
// browser; inference itself is 100% local. Results are cached per image so
// changing the replacement colour / options is instant (live preview friendly).

import { isDesktop } from './desktop';

let imglyPromise = null;
const loadImgly = () => (imglyPromise ||= import('@imgly/background-removal'));

// On desktop the AI model + ONNX Runtime WASM are bundled locally, so Remove
// Background works with zero network. On web/Android the default CDN is used.
const imglyConfig = () => {
  const c = { model: 'isnet_quint8' };
  if (isDesktop()) {
    c.publicPath = new URL('vendor/imgly/', document.baseURI).href;
    c.device = 'cpu';
  }
  return c;
};

const cutoutCache = new Map(); // fingerprint -> Promise<canvas>

// Fast, stable fingerprint of a canvas (downscale to 24×24 and hash pixels).
function fingerprint(canvas) {
  const s = document.createElement('canvas'); s.width = 24; s.height = 24;
  const x = s.getContext('2d'); x.drawImage(canvas, 0, 0, 24, 24);
  const d = x.getImageData(0, 0, 24, 24).data;
  let h = 2166136261;
  for (let i = 0; i < d.length; i += 4) {
    h = Math.imul(h ^ d[i], 16777619) ^ Math.imul(d[i + 1], 2246822519) ^ Math.imul(d[i + 2], 3266489917);
  }
  return (h >>> 0).toString(36) + ':' + canvas.width + 'x' + canvas.height;
}

async function canvasToBlob(canvas) {
  return new Promise((res) => canvas.toBlob((b) => res(b), 'image/png'));
}

// Returns a transparent cut-out canvas of the subject (AI segmentation).
export async function aiRemoveBackground(sourceCanvas, onProgress) {
  const key = fingerprint(sourceCanvas);
  if (cutoutCache.has(key)) return cutoutCache.get(key);

  const job = (async () => {
    const { removeBackground } = await loadImgly();
    const input = await canvasToBlob(sourceCanvas);
    const blob = await removeBackground(input, {
      ...imglyConfig(),
      output: { format: 'image/png', quality: 1 },
      progress: (stage, current, total) => {
        if (!onProgress) return;
        if (String(stage).includes('fetch')) {
          onProgress(0.1 + 0.5 * (total ? current / total : 0), 'Loading AI model (first time)…');
        } else {
          onProgress(0.6 + 0.35 * (total ? current / total : 0), 'Removing background with AI…');
        }
      },
    });
    const bmp = await createImageBitmap(blob);
    const out = document.createElement('canvas'); out.width = bmp.width; out.height = bmp.height;
    out.getContext('2d').drawImage(bmp, 0, 0);
    return out;
  })();

  cutoutCache.set(key, job);
  try { return await job; } catch (e) { cutoutCache.delete(key); throw e; }
}

// Warm the model in the background so the first real run is faster.
export function preloadBgModel() {
  loadImgly().then(({ preload }) => preload?.(imglyConfig())).catch(() => {});
}
