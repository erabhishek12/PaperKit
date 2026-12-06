// PaperKit tool engine — original implementation on open-source libraries:
// pdf-lib (MIT), pdfjs-dist (Apache-2.0). Everything runs locally in the browser/WebView.
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { loadPdfJs, renderPage, canvasToBlob } from './pdfjs';
import { parseRangeGroups, flattenGroups, baseName } from './ranges';

export const bytesOf = async (file) => new Uint8Array(await file.arrayBuffer());

export async function loadPdfLib(file) {
  try {
    return await PDFDocument.load(await bytesOf(file), { updateMetadata: false });
  } catch (e) {
    if (/encrypt/i.test(String(e?.message || e))) {
      throw new Error(`"${file.name}" is password-protected. Password support is on the roadmap.`);
    }
    throw new Error(`Could not read "${file.name}" as a PDF. ${e?.message || ''}`);
  }
}

export async function toResult(doc, name) {
  const out = await doc.save();
  return { blob: new Blob([out], { type: 'application/pdf' }), name, mime: 'application/pdf' };
}

export function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return rgb(0.3, 0.3, 0.35);
  const n = parseInt(m[1], 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

export function requirePages(selected, pageCount, verb) {
  if (!selected?.length) throw new Error(`Select at least one page to ${verb}.`);
  if (selected.length >= pageCount) throw new Error(`You cannot ${verb} every page — keep at least one.`);
}

export const CORE_TOOLS = [
  {
    id: 'merge', name: 'Merge PDF', icon: 'merge', category: 'Organize',
    tagline: 'Combine several PDFs into one, in your order.',
    accept: '.pdf,application/pdf', multiple: true, minFiles: 2,
    options: [],
    async run({ files, onProgress }) {
      const out = await PDFDocument.create();
      for (let i = 0; i < files.length; i++) {
        onProgress(i / files.length, `Adding ${files[i].name}…`);
        const src = await loadPdfLib(files[i]);
        const pages = await out.copyPages(src, src.getPageIndices());
        pages.forEach((p) => out.addPage(p));
      }
      onProgress(0.95, 'Saving…');
      return { results: [await toResult(out, 'merged.pdf')], summary: `${files.length} files combined.` };
    },
  },
  {
    id: 'split', name: 'Split PDF', icon: 'split', category: 'Organize',
    tagline: 'Break one PDF into several files.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'mode', label: 'Split mode', type: 'select', default: 'each',
        choices: [['each', 'Every page becomes its own PDF'], ['ranges', 'Custom ranges (one PDF per range)']] },
      { key: 'ranges', label: 'Ranges', type: 'text', default: '1-2,3-5',
        placeholder: 'e.g. 1-3,4-6,7', showIf: { key: 'mode', value: 'ranges' },
        hint: 'Each comma-separated range becomes one output file.' },
    ],
    async run({ files, options, onProgress }) {
      const src = await loadPdfLib(files[0]);
      const count = src.getPageCount();
      const groups = options.mode === 'each'
        ? Array.from({ length: count }, (_, i) => [i])
        : parseRangeGroups(options.ranges, count);
      const results = [];
      const base = baseName(files[0].name);
      for (let i = 0; i < groups.length; i++) {
        onProgress(i / groups.length, `Writing part ${i + 1} of ${groups.length}…`);
        const out = await PDFDocument.create();
        const pages = await out.copyPages(src, groups[i]);
        pages.forEach((p) => out.addPage(p));
        const label = groups[i].length === 1 ? `page-${groups[i][0] + 1}` : `pages-${groups[i][0] + 1}-${groups[i][groups[i].length - 1] + 1}`;
        results.push(await toResult(out, `${base}-${label}.pdf`));
      }
      return { results, summary: `${results.length} files created from ${count} pages.` };
    },
  },
  {
    id: 'extract', name: 'Extract Pages', icon: 'extract', category: 'Organize',
    tagline: 'Pick pages visually and save them as a new PDF.',
    accept: '.pdf,application/pdf', multiple: false, pageMode: 'select',
    options: [],
    async run({ files, pages: selected, pageCount, onProgress }) {
      if (!selected?.length) throw new Error('Select at least one page to extract.');
      onProgress(0.3, 'Extracting…');
      const src = await loadPdfLib(files[0]);
      const out = await PDFDocument.create();
      const ordered = [...selected].sort((a, b) => a - b);
      const pages = await out.copyPages(src, ordered);
      pages.forEach((p) => out.addPage(p));
      return { results: [await toResult(out, `${baseName(files[0].name)}-extract.pdf`)], summary: `${ordered.length} of ${pageCount} pages extracted.` };
    },
  },
  {
    id: 'delete-pages', name: 'Delete Pages', icon: 'delete', category: 'Organize',
    tagline: 'Remove the pages you select.',
    accept: '.pdf,application/pdf', multiple: false, pageMode: 'select',
    options: [],
    async run({ files, pages: selected, pageCount, onProgress }) {
      requirePages(selected, pageCount, 'delete');
      onProgress(0.3, 'Removing pages…');
      const src = await loadPdfLib(files[0]);
      const drop = new Set(selected);
      const keep = src.getPageIndices().filter((i) => !drop.has(i));
      const out = await PDFDocument.create();
      const pages = await out.copyPages(src, keep);
      pages.forEach((p) => out.addPage(p));
      return { results: [await toResult(out, `${baseName(files[0].name)}-trimmed.pdf`)], summary: `${selected.length} pages removed, ${keep.length} kept.` };
    },
  },
  {
    id: 'reorder', name: 'Reorder Pages', icon: 'reorder', category: 'Organize',
    tagline: 'Drag pages into a new order with the arrows.',
    accept: '.pdf,application/pdf', multiple: false, pageMode: 'order',
    options: [],
    async run({ files, order, onProgress }) {
      if (!order?.length) throw new Error('Load a PDF first.');
      onProgress(0.3, 'Reordering…');
      const src = await loadPdfLib(files[0]);
      const out = await PDFDocument.create();
      const pages = await out.copyPages(src, order);
      pages.forEach((p) => out.addPage(p));
      return { results: [await toResult(out, `${baseName(files[0].name)}-reordered.pdf`)], summary: `${order.length} pages reordered.` };
    },
  },
  {
    id: 'rotate', name: 'Rotate Pages', icon: 'rotate', category: 'Organize', livePreview: true,
    tagline: 'Rotate selected pages (or all of them).',
    accept: '.pdf,application/pdf', multiple: false, pageMode: 'select',
    options: [
      { key: 'angle', label: 'Rotation', type: 'select', default: '90',
        choices: [['90', '90° clockwise'], ['180', '180°'], ['270', '90° counter-clockwise']] },
    ],
    hint: 'Tip: leave the selection empty to rotate every page.',
    async run({ files, pages: selected, options, onProgress }) {
      onProgress(0.3, 'Rotating…');
      const doc = await loadPdfLib(files[0]);
      const targets = selected?.length ? selected : doc.getPageIndices();
      const angle = parseInt(options.angle, 10);
      for (const i of targets) {
        const page = doc.getPage(i);
        page.setRotation(degrees((page.getRotation().angle + angle) % 360));
      }
      return { results: [await toResult(doc, `${baseName(files[0].name)}-rotated.pdf`)], summary: `${targets.length} pages rotated ${angle}°.` };
    },
  },
  {
    id: 'images-to-pdf', name: 'Images → PDF', icon: 'image', category: 'Convert', livePreview: true,
    tagline: 'Turn JPG / PNG / WebP photos into a single PDF.',
    accept: 'image/*', multiple: true, minFiles: 1,
    options: [
      { key: 'pageSize', label: 'Page size', type: 'select', default: 'fit',
        choices: [['fit', 'Fit page to each image'], ['a4', 'A4 with margins']] },
    ],
    async run({ files, options, onProgress }) {
      const out = await PDFDocument.create();
      for (let i = 0; i < files.length; i++) {
        onProgress(i / files.length, `Placing ${files[i].name}…`);
        const file = files[i];
        let img;
        if (/jpe?g$/i.test(file.type) || /\.jpe?g$/i.test(file.name)) {
          img = await out.embedJpg(await bytesOf(file));
        } else if (/png$/i.test(file.type) || /\.png$/i.test(file.name)) {
          img = await out.embedPng(await bytesOf(file));
        } else {
          const bitmap = await createImageBitmap(file);
          const canvas = document.createElement('canvas');
          canvas.width = bitmap.width; canvas.height = bitmap.height;
          canvas.getContext('2d').drawImage(bitmap, 0, 0);
          const png = await canvasToBlob(canvas, 'image/png');
          img = await out.embedPng(new Uint8Array(await png.arrayBuffer()));
          bitmap.close();
        }
        if (options.pageSize === 'a4') {
          const landscape = img.width > img.height;
          const pw = landscape ? 841.89 : 595.28;
          const ph = landscape ? 595.28 : 841.89;
          const margin = 28;
          const scale = Math.min((pw - margin * 2) / img.width, (ph - margin * 2) / img.height);
          const w = img.width * scale, h = img.height * scale;
          const page = out.addPage([pw, ph]);
          page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
        } else {
          const page = out.addPage([img.width, img.height]);
          page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
        }
      }
      return { results: [await toResult(out, 'images.pdf')], summary: `${files.length} image${files.length > 1 ? 's' : ''} placed.` };
    },
  },
  {
    id: 'pdf-to-images', name: 'PDF → Images', icon: 'images', category: 'Convert',
    tagline: 'Export every page as a PNG or JPG picture.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'format', label: 'Format', type: 'select', default: 'png', choices: [['png', 'PNG (lossless)'], ['jpeg', 'JPG (smaller)']] },
      { key: 'dpi', label: 'Resolution', type: 'select', default: '150', choices: [['96', '96 DPI — screen'], ['150', '150 DPI — balanced'], ['300', '300 DPI — print']] },
    ],
    async run({ files, options, onProgress }) {
      const pdf = await loadPdfJs(await bytesOf(files[0]));
      const results = [];
      const base = baseName(files[0].name);
      const scale = parseInt(options.dpi, 10) / 72;
      const mime = options.format === 'jpeg' ? 'image/jpeg' : 'image/png';
      const ext = options.format === 'jpeg' ? 'jpg' : 'png';
      try {
        for (let n = 1; n <= pdf.numPages; n++) {
          onProgress((n - 1) / pdf.numPages, `Rendering page ${n} of ${pdf.numPages}…`);
          const page = await pdf.getPage(n);
          const canvas = await renderPage(page, scale);
          const blob = await canvasToBlob(canvas, mime, 0.92);
          results.push({ blob, name: `${base}-page-${n}.${ext}`, mime });
          canvas.width = canvas.height = 0;
        }
      } finally { pdf.destroy(); }
      return { results, summary: `${results.length} images at ${options.dpi} DPI.` };
    },
  },
  {
    id: 'extract-text', name: 'Extract Text', icon: 'text', category: 'Convert',
    tagline: 'Pull the text layer out of a PDF into a .txt file.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [],
    async run({ files, onProgress }) {
      const pdf = await loadPdfJs(await bytesOf(files[0]));
      const chunks = [];
      try {
        for (let n = 1; n <= pdf.numPages; n++) {
          onProgress((n - 1) / pdf.numPages, `Reading page ${n} of ${pdf.numPages}…`);
          const page = await pdf.getPage(n);
          const content = await page.getTextContent();
          let text = '';
          for (const item of content.items) {
            if (typeof item.str === 'string') {
              text += item.str;
              text += item.hasEOL ? '\n' : ' ';
            }
          }
          chunks.push(`--- Page ${n} ---\n${text.trim()}`);
        }
      } finally { pdf.destroy(); }
      const blob = new Blob([chunks.join('\n\n')], { type: 'text/plain;charset=utf-8' });
      return { results: [{ blob, name: `${baseName(files[0].name)}.txt`, mime: 'text/plain' }], summary: `Text extracted from ${chunks.length} pages. Scanned pages need OCR (roadmap).` };
    },
  },
  {
    id: 'compress', name: 'Compress PDF', icon: 'compress', category: 'Optimize', livePreview: true,
    tagline: 'Shrink scanned / image-heavy PDFs by re-encoding pages.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'dpi', label: 'Resolution', type: 'select', default: '150', choices: [['96', '96 DPI — smallest'], ['150', '150 DPI — balanced'], ['200', '200 DPI — sharper']] },
      { key: 'quality', label: 'Image quality', type: 'select', default: '0.7', choices: [['0.5', '50% — smaller'], ['0.7', '70% — balanced'], ['0.85', '85% — better']] },
    ],
    hint: 'Pages are re-encoded as images, so text is no longer selectable. Best for scans. Lossless compression (qpdf) is on the roadmap.',
    async run({ files, options, onProgress }) {
      const inputBytes = await bytesOf(files[0]);
      const pdf = await loadPdfJs(inputBytes);
      const out = await PDFDocument.create();
      const scale = parseInt(options.dpi, 10) / 72;
      const quality = parseFloat(options.quality);
      try {
        for (let n = 1; n <= pdf.numPages; n++) {
          onProgress((n - 1) / pdf.numPages, `Re-encoding page ${n} of ${pdf.numPages}…`);
          const page = await pdf.getPage(n);
          const base = page.getViewport({ scale: 1 });
          const canvas = await renderPage(page, scale);
          const jpeg = await canvasToBlob(canvas, 'image/jpeg', quality);
          const img = await out.embedJpg(new Uint8Array(await jpeg.arrayBuffer()));
          const p = out.addPage([base.width, base.height]);
          p.drawImage(img, { x: 0, y: 0, width: base.width, height: base.height });
          canvas.width = canvas.height = 0;
        }
      } finally { pdf.destroy(); }
      const result = await toResult(out, `${baseName(files[0].name)}-compressed.pdf`);
      const before = files[0].size, after = result.blob.size;
      const pct = before ? Math.round((1 - after / before) * 100) : 0;
      return {
        results: [result],
        summary: pct > 0 ? `${(before / 1048576).toFixed(2)} MB → ${(after / 1048576).toFixed(2)} MB (−${pct}%).` : `Output is not smaller (${(after / 1048576).toFixed(2)} MB). Try a lower DPI/quality.`,
      };
    },
  },
  {
    id: 'page-numbers', name: 'Page Numbers', icon: 'numbers', category: 'Edit', livePreview: true,
    tagline: 'Stamp page numbers where you want them.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'position', label: 'Position', type: 'select', default: 'bottom-center',
        choices: [['bottom-center', 'Bottom center'], ['bottom-left', 'Bottom left'], ['bottom-right', 'Bottom right'], ['top-center', 'Top center'], ['top-left', 'Top left'], ['top-right', 'Top right']] },
      { key: 'format', label: 'Format', type: 'select', default: 'n', choices: [['n', '1'], ['n-total', '1 / 10'], ['page-n', 'Page 1']] },
      { key: 'start', label: 'First number', type: 'number', default: 1, min: 0, max: 99999 },
      { key: 'size', label: 'Font size', type: 'number', default: 11, min: 6, max: 36 },
    ],
    async run({ files, options, onProgress }) {
      const doc = await loadPdfLib(files[0]);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      const size = Number(options.size) || 11;
      const start = Number(options.start) || 1;
      const margin = 24;
      const color = rgb(0.25, 0.25, 0.3);
      for (let i = 0; i < pages.length; i++) {
        onProgress(i / pages.length, `Numbering page ${i + 1}…`);
        const page = pages[i];
        const n = start + i;
        const text = options.format === 'n-total' ? `${n} / ${start + pages.length - 1}` : options.format === 'page-n' ? `Page ${n}` : `${n}`;
        const w = font.widthOfTextAtSize(text, size);
        const { width, height } = page.getSize();
        const [vert, horiz] = options.position.split('-');
        const x = horiz === 'left' ? margin : horiz === 'right' ? width - margin - w : (width - w) / 2;
        const y = vert === 'bottom' ? margin : height - margin - size;
        page.drawText(text, { x, y, size, font, color });
      }
      return { results: [await toResult(doc, `${baseName(files[0].name)}-numbered.pdf`)], summary: `${pages.length} pages numbered.` };
    },
  },
  {
    id: 'watermark', name: 'Watermark', icon: 'watermark', category: 'Edit', livePreview: true,
    tagline: 'Stamp text or a logo over your PDF — pick color, opacity, angle & position.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'type', label: 'Watermark type', type: 'select', default: 'text', choices: [['text', 'Text'], ['image', 'Image / logo']] },
      { key: 'text', label: 'Text', type: 'text', default: 'CONFIDENTIAL', placeholder: 'e.g. DRAFT', showIf: { key: 'type', value: 'text' } },
      { key: 'image', label: 'Logo image (PNG/JPG)', type: 'imagefile', default: '', showIf: { key: 'type', value: 'image' } },
      { key: 'color', label: 'Text color', type: 'color', default: '#888888', showIf: { key: 'type', value: 'text' } },
      { key: 'size', label: 'Text size', type: 'range', default: 48, min: 8, max: 200, step: 2, showIf: { key: 'type', value: 'text' } },
      { key: 'scale', label: 'Logo size', type: 'range', default: 0.3, min: 0.05, max: 1, step: 0.05, showIf: { key: 'type', value: 'image' } },
      { key: 'opacity', label: 'Opacity', type: 'range', default: 0.15, min: 0.05, max: 1, step: 0.05 },
      { key: 'rotation', label: 'Rotation', type: 'range', default: 45, min: -90, max: 90, step: 5 },
      { key: 'position', label: 'Position', type: 'select', default: 'center', choices: [['center', 'Center'], ['top-left', 'Top left'], ['top-right', 'Top right'], ['bottom-left', 'Bottom left'], ['bottom-right', 'Bottom right']] },
      { key: 'tile', label: 'Repeat across the page', type: 'checkbox', default: false },
    ],
    hint: 'Switch between text and an image/logo. Everything updates in the live preview below.',
    async run({ files, options, onProgress }) {
      const type = options.type || 'text';
      const doc = await loadPdfLib(files[0]);
      const opacity = Number(options.opacity);
      const angle = Number(options.rotation);
      const rad = (angle * Math.PI) / 180;
      const scale = Number(options.scale) || 0.3;
      let img = null, font = null, text = '';
      if (type === 'image') {
        const m = /^data:image\/(png|jpe?g);base64,(.+)$/i.exec(options.image || '');
        if (!m) throw new Error('Choose a PNG or JPG logo image first.');
        const bytes = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
        img = /png/i.test(m[1]) ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
      } else {
        text = String(options.text || '').trim();
        if (!text) throw new Error('Enter the watermark text.');
        font = await doc.embedFont(StandardFonts.HelveticaBold);
      }
      const size = Number(options.size) || 48;
      const color = hexToRgb(options.color);
      const posMap = { center: [0.5, 0.5], 'top-left': [0.18, 0.85], 'top-right': [0.82, 0.85], 'bottom-left': [0.18, 0.15], 'bottom-right': [0.82, 0.15] };
      const pages = doc.getPages();
      for (let i = 0; i < pages.length; i++) {
        onProgress(i / pages.length, `Watermarking page ${i + 1}…`);
        const page = pages[i];
        const { width, height } = page.getSize();
        const drawAt = (fx, fy) => {
          if (img) {
            const w = width * scale, h = (img.height / img.width) * w;
            page.drawImage(img, { x: fx * width - w / 2, y: fy * height - h / 2, width: w, height: h, opacity, rotate: degrees(angle) });
          } else {
            const tw = font.widthOfTextAtSize(text, size);
            page.drawText(text, { x: fx * width - (tw / 2) * Math.cos(rad), y: fy * height - (tw / 2) * Math.sin(rad), size, font, color, opacity, rotate: degrees(angle) });
          }
        };
        if (options.tile) { for (const fy of [0.2, 0.5, 0.8]) for (const fx of [0.2, 0.5, 0.8]) drawAt(fx, fy); }
        else { const [fx, fy] = posMap[options.position] || [0.5, 0.5]; drawAt(fx, fy); }
      }
      return { results: [await toResult(doc, `${baseName(files[0].name)}-watermarked.pdf`)], summary: `${type === 'image' ? 'Image' : 'Text'} watermark added to ${pages.length} pages.` };
    },
  },
  {
    id: 'metadata', name: 'Edit Metadata', icon: 'metadata', category: 'Edit',
    tagline: 'Set or wipe the title, author and other hidden fields.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'title', label: 'Title', type: 'text', default: '', placeholder: 'Document title' },
      { key: 'author', label: 'Author', type: 'text', default: '', placeholder: 'Author name' },
      { key: 'subject', label: 'Subject', type: 'text', default: '', placeholder: 'Subject' },
      { key: 'keywords', label: 'Keywords', type: 'text', default: '', placeholder: 'comma, separated, keywords' },
      { key: 'wipe', label: 'Remove all existing metadata instead', type: 'checkbox', default: false },
    ],
    async run({ files, options, onProgress }) {
      onProgress(0.4, 'Updating metadata…');
      const doc = await loadPdfLib(files[0]);
      if (options.wipe) {
        doc.setTitle(''); doc.setAuthor(''); doc.setSubject(''); doc.setKeywords([]);
        doc.setCreator(''); doc.setProducer('PaperKit');
      } else {
        if (options.title) doc.setTitle(String(options.title));
        if (options.author) doc.setAuthor(String(options.author));
        if (options.subject) doc.setSubject(String(options.subject));
        if (options.keywords) doc.setKeywords(String(options.keywords).split(',').map((s) => s.trim()).filter(Boolean));
        doc.setProducer('PaperKit');
      }
      doc.setModificationDate(new Date());
      return { results: [await toResult(doc, `${baseName(files[0].name)}-metadata.pdf`)], summary: options.wipe ? 'Metadata cleared.' : 'Metadata updated.' };
    },
  },
];


