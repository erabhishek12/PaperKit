import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export { pdfjs };

export async function loadPdfJs(bytes) {
  // pdfjs transfers the buffer to its worker, so always hand it a fresh copy.
  const data =
    bytes instanceof Uint8Array ? new Uint8Array(bytes)
    : bytes instanceof ArrayBuffer ? new Uint8Array(bytes)
    : new Uint8Array(await bytes.arrayBuffer());
  return pdfjs.getDocument({ data, isEvalSupported: false }).promise;
}

export async function renderPage(page, scale) {
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport }).promise;
  return canvas;
}

export function canvasToBlob(canvas, mime, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Could not export the rendered page.'))),
      mime,
      quality
    );
  });
}
