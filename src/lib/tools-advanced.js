// Advanced PaperKit tools: OCR, e-sign, redaction, imposition, image extraction.
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { loadPdfJs, renderPage, canvasToBlob, pdfjs } from './pdfjs';
import { bytesOf, loadPdfLib, toResult } from './tools';
import { baseName } from './ranges';

const A4 = [595.28, 841.89];
const LETTER = [612, 792];
const LEGAL = [612, 1008];

function wordsFromBlocks(data) {
  if (Array.isArray(data.words) && data.words.length) return data.words;
  return (data.blocks || []).flatMap((b) =>
    (b.paragraphs || []).flatMap((p) =>
      (p.lines || []).flatMap((l) => l.words || [])
    )
  );
}

async function imageObjToCanvas(obj) {
  if (!obj) return null;
  const canvas = document.createElement('canvas');
  if (obj.bitmap) {
    canvas.width = obj.bitmap.width; canvas.height = obj.bitmap.height;
    canvas.getContext('2d').drawImage(obj.bitmap, 0, 0);
    return canvas;
  }
  const { width, height, data, kind } = obj;
  if (!width || !height || !data) return null;
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(width, height);
  const d = img.data;
  if (kind === 3 || data.length === width * height * 4) {
    d.set(data.subarray(0, d.length));
  } else if (kind === 2 || data.length === width * height * 3) {
    for (let i = 0, j = 0; i < d.length; i += 4, j += 3) {
      d[i] = data[j]; d[i + 1] = data[j + 1]; d[i + 2] = data[j + 2]; d[i + 3] = 255;
    }
  } else {
    for (let i = 0, j = 0; i < d.length; i += 4, j += 1) {
      d[i] = d[i + 1] = d[i + 2] = data[j]; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export const ADVANCED_TOOLS = [
  {
    id: 'ocr', name: 'OCR — Searchable PDF', icon: 'scan', category: 'Convert',
    tagline: 'Recognize text in scans. Get a searchable PDF + text file.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'lang', label: 'Language', type: 'select', default: 'eng', choices: [['eng', 'English'], ['hin', 'Hindi'], ['eng+hin', 'English + Hindi']] },
      { key: 'output', label: 'Output', type: 'select', default: 'both', choices: [['both', 'Searchable PDF + text file'], ['pdf', 'Searchable PDF only'], ['text', 'Text file only']] },
      { key: 'dpi', label: 'Scan resolution', type: 'select', default: '200', choices: [['150', '150 DPI — faster'], ['200', '200 DPI — balanced'], ['300', '300 DPI — best accuracy']] },
    ],
    hint: 'Runs fully on-device (Tesseract). First run loads the language model. The invisible text layer uses Latin script; Hindi results are included in the .txt file.',
    async run({ files, options, onProgress }) {
      const { createWorker } = await import('tesseract.js');
      const bytes = await bytesOf(files[0]);
      const pdf = await loadPdfJs(bytes);
      const totalPages = pdf.numPages;
      const scale = parseInt(options.dpi, 10) / 72;
      const wantPdf = options.output !== 'text';
      const wantText = options.output !== 'pdf';
      const out = wantPdf ? await PDFDocument.create() : null;
      const font = wantPdf ? await out.embedFont(StandardFonts.Helvetica) : null;
      const textChunks = [];
      let wordCount = 0;
      let worker;
      let currentPage = 1;
      try {
        worker = await createWorker(options.lang, 1, {
          workerPath: '/vendor/worker.min.js',
          corePath: '/vendor/tess-core',
          langPath: '/vendor/tessdata',
          gzip: true,
          logger: (m) => {
            if (m.status === 'recognizing text') {
              onProgress((currentPage - 1 + m.progress) / totalPages, `OCR page ${currentPage}/${totalPages} — ${Math.round(m.progress * 100)}%`);
            }
          },
        });
        for (let n = 1; n <= totalPages; n++) {
          currentPage = n;
          onProgress((n - 1) / totalPages, `Preparing page ${n}…`);
          const page = await pdf.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const canvas = await renderPage(page, scale);
          const { data } = await worker.recognize(canvas, {}, { blocks: true });
          textChunks.push(`--- Page ${n} ---\n${(data.text || '').trim()}`);
          if (wantPdf) {
            const jpeg = await canvasToBlob(canvas, 'image/jpeg', 0.85);
            const img = await out.embedJpg(new Uint8Array(await jpeg.arrayBuffer()));
            const p = out.addPage([base.width, base.height]);
            p.drawImage(img, { x: 0, y: 0, width: base.width, height: base.height });
            for (const w of wordsFromBlocks(data)) {
              if (!w.text || !w.bbox) continue;
              wordCount++;
              const size = Math.max(1, (w.bbox.y1 - w.bbox.y0) / scale);
              try {
                p.drawText(w.text, {
                  x: w.bbox.x0 / scale,
                  y: base.height - w.bbox.y1 / scale,
                  size, font, opacity: 0,
                });
              } catch { /* non-Latin glyph — text file still has it */ }
            }
          }
          canvas.width = canvas.height = 0;
        }
      } finally {
        await worker?.terminate();
        pdf.destroy();
      }
      const results = [];
      if (wantPdf) results.push(await toResult(out, `${baseName(files[0].name)}-searchable.pdf`));
      if (wantText) results.push({ blob: new Blob([textChunks.join('\n\n')], { type: 'text/plain;charset=utf-8' }), name: `${baseName(files[0].name)}-ocr.txt`, mime: 'text/plain' });
      return { results, summary: `OCR complete: ${totalPages} page${totalPages > 1 ? 's' : ''}.${wordCount ? ` ${wordCount} words indexed for search.` : ''}` };
    },
  },
  {
    id: 'sign', name: 'Sign PDF', icon: 'sign', category: 'Edit', livePreview: true,
    tagline: 'Draw your signature and stamp it on the page.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'signature', label: 'Your signature', type: 'signature', default: '' },
      { key: 'pages', label: 'Apply to', type: 'select', default: 'last', choices: [['last', 'Last page'], ['first', 'First page'], ['all', 'Every page']] },
      { key: 'placement', label: 'Position', type: 'select', default: 'bottom-right', choices: [['bottom-right', 'Bottom right'], ['bottom-left', 'Bottom left'], ['bottom-center', 'Bottom center'], ['top-right', 'Top right']] },
      { key: 'width', label: 'Width (pt)', type: 'number', default: 160, min: 60, max: 400 },
    ],
    hint: 'A simple electronic signature drawn by you. For legally-binding digital signatures (certificate-based), see the roadmap.',
    async run({ files, options, onProgress }) {
      if (!options.signature || !options.signature.startsWith('data:image/png')) throw new Error('Draw your signature in the pad first.');
      onProgress(0.3, 'Applying signature…');
      const doc = await loadPdfLib(files[0]);
      const pngBytes = Uint8Array.from(atob(options.signature.split(',')[1]), (c) => c.charCodeAt(0));
      const img = await doc.embedPng(pngBytes);
      const width = Number(options.width) || 160;
      const height = (img.height / img.width) * width;
      const pages = doc.getPages();
      const targets = options.pages === 'all' ? pages : [options.pages === 'first' ? pages[0] : pages[pages.length - 1]];
      const margin = 36;
      for (const page of targets) {
        const { width: pw, height: ph } = page.getSize();
        const [vert, horiz] = options.placement.split('-');
        const x = horiz === 'left' ? margin : horiz === 'right' ? pw - margin - width : (pw - width) / 2;
        const y = vert === 'top' ? ph - margin - height : margin;
        page.drawImage(img, { x, y, width, height });
      }
      return { results: [await toResult(doc, `${baseName(files[0].name)}-signed.pdf`)], summary: `Signature applied to ${targets.length} page${targets.length > 1 ? 's' : ''}.` };
    },
  },
  {
    id: 'redact', name: 'Redact Text', icon: 'redact', category: 'Security', livePreview: true,
    tagline: 'Find a word or phrase, black it out, and truly remove it.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'term', label: 'Text to redact', type: 'text', default: '', placeholder: 'e.g. a name, phone number…' },
    ],
    hint: 'Every text span containing the term is covered with a black box, then pages are re-rendered as images so the hidden text cannot be recovered. Keep your original.',
    async run({ files, options, onProgress }) {
      const term = String(options.term || '').trim().toLowerCase();
      if (!term) throw new Error('Enter the text to redact.');
      const bytes = await bytesOf(files[0]);
      const pdf = await loadPdfJs(bytes);
      const rectsByPage = new Map();
      let hits = 0;
      try {
        for (let n = 1; n <= pdf.numPages; n++) {
          onProgress(0.4 * (n - 1) / pdf.numPages, `Searching page ${n}…`);
          const page = await pdf.getPage(n);
          const content = await page.getTextContent();
          for (const item of content.items) {
            if (typeof item.str === 'string' && item.str.toLowerCase().includes(term)) {
              const h = item.height || Math.abs(item.transform[3]) || 10;
              const rect = { x: item.transform[4] - 1, y: item.transform[5] - h * 0.25, w: (item.width || 0) + 2, h: h * 1.3 };
              if (!rectsByPage.has(n - 1)) rectsByPage.set(n - 1, []);
              rectsByPage.get(n - 1).push(rect);
              hits++;
            }
          }
        }
      } finally { pdf.destroy(); }
      if (!hits) throw new Error(`No text matching "${options.term}" was found. (Scanned pages need OCR first.)`);
      const doc = await loadPdfLib(files[0]);
      const pages = doc.getPages();
      for (const [idx, rects] of rectsByPage) {
        for (const r of rects) pages[idx].drawRectangle({ x: r.x, y: r.y, width: r.w, height: r.h, color: rgb(0, 0, 0) });
      }
      const marked = await doc.save();
      // Re-render to images so the underlying text is physically gone.
      const pdf2 = await loadPdfJs(marked);
      const out = await PDFDocument.create();
      try {
        for (let n = 1; n <= pdf2.numPages; n++) {
          onProgress(0.4 + 0.6 * (n - 1) / pdf2.numPages, `Flattening page ${n}…`);
          const page = await pdf2.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const canvas = await renderPage(page, 150 / 72);
          const jpeg = await canvasToBlob(canvas, 'image/jpeg', 0.9);
          const img = await out.embedJpg(new Uint8Array(await jpeg.arrayBuffer()));
          const p = out.addPage([base.width, base.height]);
          p.drawImage(img, { x: 0, y: 0, width: base.width, height: base.height });
          canvas.width = canvas.height = 0;
        }
      } finally { pdf2.destroy(); }
      return { results: [await toResult(out, `${baseName(files[0].name)}-redacted.pdf`)], summary: `${hits} text span${hits > 1 ? 's' : ''} redacted on ${rectsByPage.size} page${rectsByPage.size > 1 ? 's' : ''}. Output is flattened — hidden text is removed.` };
    },
  },
  {
    id: 'extract-images', name: 'Extract Images', icon: 'images', category: 'Convert',
    tagline: 'Pull the original embedded pictures out of a PDF.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [],
    hint: 'Extracts embedded raster images (not vector art). Tiny icons are skipped.',
    async run({ files, onProgress }) {
      const pdf = await loadPdfJs(await bytesOf(files[0]));
      const results = [];
      const seen = new Set();
      const base = baseName(files[0].name);
      try {
        for (let n = 1; n <= pdf.numPages && results.length < 100; n++) {
          onProgress((n - 1) / pdf.numPages, `Scanning page ${n}…`);
          const page = await pdf.getPage(n);
          const ops = await page.getOperatorList();
          for (let i = 0; i < ops.fnArray.length && results.length < 100; i++) {
            const fn = ops.fnArray[i];
            if (fn !== pdfjs.OPS.paintImageXObject && fn !== pdfjs.OPS.paintJpegXObject) continue;
            const name = ops.argsArray[i][0];
            if (typeof name !== 'string' || seen.has(name)) continue;
            seen.add(name);
            const obj = await Promise.race([
              new Promise((resolve) => { try { page.objs.get(name, resolve); } catch { resolve(null); } }),
              new Promise((resolve) => setTimeout(() => resolve(null), 4000)),
            ]);
            const canvas = await imageObjToCanvas(obj);
            if (!canvas || canvas.width < 64 || canvas.height < 64) continue;
            const blob = await canvasToBlob(canvas, 'image/png');
            results.push({ blob, name: `${base}-p${n}-img${results.length + 1}.png`, mime: 'image/png' });
            canvas.width = canvas.height = 0;
          }
          page.cleanup();
        }
      } finally { pdf.destroy(); }
      if (!results.length) throw new Error('No embedded raster images found (vector graphics are not extractable this way).');
      return { results, summary: `${results.length} image${results.length > 1 ? 's' : ''} extracted.` };
    },
  },
  {
    id: 'resize-pages', name: 'Resize Pages', icon: 'resize', category: 'Organize', livePreview: true,
    tagline: 'Scale every page to A4, Letter or Legal.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'size', label: 'Target size', type: 'select', default: 'a4', choices: [['a4', 'A4'], ['letter', 'US Letter'], ['legal', 'US Legal']] },
    ],
    async run({ files, options, onProgress }) {
      onProgress(0.3, 'Resizing…');
      const src = await loadPdfLib(files[0]);
      const out = await PDFDocument.create();
      const embedded = await out.embedPdf(await src.save(), src.getPageIndices());
      const dims = options.size === 'letter' ? LETTER : options.size === 'legal' ? LEGAL : A4;
      for (const e of embedded) {
        const landscape = e.width > e.height;
        const [pw, ph] = landscape ? [dims[1], dims[0]] : dims;
        const scale = Math.min(pw / e.width, ph / e.height);
        const w = e.width * scale, h = e.height * scale;
        const page = out.addPage([pw, ph]);
        page.drawPage(e, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
      }
      return { results: [await toResult(out, `${baseName(files[0].name)}-${options.size}.pdf`)], summary: `${embedded.length} pages resized to ${options.size.toUpperCase()}.` };
    },
  },
  {
    id: 'reverse-pages', name: 'Reverse Order', icon: 'reverse', category: 'Organize', livePreview: true,
    tagline: 'Flip the page order — last page first.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [],
    async run({ files, onProgress }) {
      onProgress(0.3, 'Reversing…');
      const src = await loadPdfLib(files[0]);
      const out = await PDFDocument.create();
      const idx = src.getPageIndices().reverse();
      (await out.copyPages(src, idx)).forEach((p) => out.addPage(p));
      return { results: [await toResult(out, `${baseName(files[0].name)}-reversed.pdf`)], summary: `${idx.length} pages reversed.` };
    },
  },
  {
    id: 'booklet', name: 'Booklet Maker', icon: 'book', category: 'Organize', livePreview: true,
    tagline: 'Reorder & impose pages for fold-in-half booklet printing.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [],
    hint: 'Print double-sided (flip on short edge), fold the stack in half and staple the spine.',
    async run({ files, onProgress }) {
      onProgress(0.3, 'Imposing booklet…');
      const src = await loadPdfLib(files[0]);
      const count = src.getPageCount();
      const n = Math.ceil(count / 4) * 4;
      const out = await PDFDocument.create();
      const embedded = await out.embedPdf(await src.save(), src.getPageIndices());
      const [pw, ph] = [A4[1], A4[0]]; // landscape A4
      const half = pw / 2;
      const pairs = [];
      for (let i = 0; i < n / 4; i++) {
        pairs.push([n - 1 - 2 * i, 2 * i]);       // sheet front
        pairs.push([2 * i + 1, n - 2 - 2 * i]);   // sheet back
      }
      for (const [left, right] of pairs) {
        const sheet = out.addPage([pw, ph]);
        for (const [idx, slot] of [[left, 0], [right, 1]]) {
          if (idx >= count) continue; // blank padding
          const e = embedded[idx];
          const scale = Math.min((half - 20) / e.width, (ph - 20) / e.height);
          const w = e.width * scale, h = e.height * scale;
          sheet.drawPage(e, { x: slot * half + (half - w) / 2, y: (ph - h) / 2, width: w, height: h });
        }
      }
      return { results: [await toResult(out, `${baseName(files[0].name)}-booklet.pdf`)], summary: `${count} pages → ${pairs.length} booklet sides (${n / 4} sheets${n > count ? `, ${n - count} blank pads` : ''}).` };
    },
  },
  {
    id: 'interleave', name: 'Interleave PDFs', icon: 'shuffle', category: 'Organize', livePreview: true,
    tagline: 'Zip two PDFs together — perfect for duplex scans.',
    accept: '.pdf,application/pdf', multiple: true, minFiles: 2,
    options: [
      { key: 'reverseSecond', label: 'Reverse the second file (back sides scanned backwards)', type: 'checkbox', default: false },
    ],
    async run({ files, options, onProgress }) {
      onProgress(0.3, 'Interleaving…');
      const a = await loadPdfLib(files[0]);
      const b = await loadPdfLib(files[1]);
      const out = await PDFDocument.create();
      const ai = a.getPageIndices();
      let bi = b.getPageIndices();
      if (options.reverseSecond) bi = bi.reverse();
      const pa = await out.copyPages(a, ai);
      const pb = await out.copyPages(b, bi);
      const max = Math.max(pa.length, pb.length);
      for (let i = 0; i < max; i++) {
        if (i < pa.length) out.addPage(pa[i]);
        if (i < pb.length) out.addPage(pb[i]);
      }
      return { results: [await toResult(out, 'interleaved.pdf')], summary: `${pa.length} + ${pb.length} pages interleaved into ${out.getPageCount()}.` };
    },
  },
  {
    id: 'overlay', name: 'Overlay / Letterhead', icon: 'layers', category: 'Edit', livePreview: true,
    tagline: 'Stamp one PDF (letterhead, logo) on top of another.',
    accept: '.pdf,application/pdf', multiple: true, minFiles: 2,
    options: [
      { key: 'scope', label: 'Apply overlay to', type: 'select', default: 'all', choices: [['all', 'Every page'], ['first', 'First page only']] },
    ],
    hint: 'File 1 = your document. File 2 = the overlay (its first page is drawn on top, scaled to fit).',
    async run({ files, options, onProgress }) {
      onProgress(0.3, 'Overlaying…');
      const base = await loadPdfLib(files[0]);
      const over = await loadPdfLib(files[1]);
      const out = await PDFDocument.create();
      const pages = await out.copyPages(base, base.getPageIndices());
      const [overlay] = await out.embedPdf(await over.save(), [0]);
      pages.forEach((page, i) => {
        out.addPage(page);
        if (options.scope === 'first' && i > 0) return;
        const { width, height } = page.getSize();
        page.drawPage(overlay, { x: 0, y: 0, width, height });
      });
      return { results: [await toResult(out, `${baseName(files[0].name)}-overlay.pdf`)], summary: `Overlay applied to ${options.scope === 'first' ? 1 : pages.length} page${options.scope === 'first' ? '' : 's'}.` };
    },
  },
  {
    id: 'add-blank', name: 'Insert Blank Pages', icon: 'blank', category: 'Organize', livePreview: true,
    tagline: 'Add empty pages at the start or end (for duplex printing).',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'where', label: 'Position', type: 'select', default: 'end', choices: [['end', 'At the end'], ['start', 'At the start']] },
      { key: 'count', label: 'How many', type: 'number', default: 1, min: 1, max: 20 },
    ],
    async run({ files, options, onProgress }) {
      onProgress(0.3, 'Inserting…');
      const src = await loadPdfLib(files[0]);
      const out = await PDFDocument.create();
      const count = Math.max(1, Math.min(20, Number(options.count) || 1));
      const first = src.getPage(0);
      const { width, height } = first.getSize();
      const addBlanks = () => { for (let i = 0; i < count; i++) out.addPage([width, height]); };
      if (options.where === 'start') addBlanks();
      (await out.copyPages(src, src.getPageIndices())).forEach((p) => out.addPage(p));
      if (options.where === 'end') addBlanks();
      return { results: [await toResult(out, `${baseName(files[0].name)}-blanks.pdf`)], summary: `${count} blank page${count > 1 ? 's' : ''} inserted at the ${options.where}.` };
    },
  },
];
