// Additional PaperKit tools: security (qpdf), advanced edit/organize, business docs.
import { PDFDocument, StandardFonts, degrees, rgb, PDFName, PDFArray } from 'pdf-lib';
import { loadPdfJs, renderPage, canvasToBlob, pdfjs } from './pdfjs';
import { runQpdf } from './qpdf';
import { bytesOf, loadPdfLib, toResult } from './tools';
import { baseName, formatBytes } from './ranges';

const A4 = [595.28, 841.89];

function wrapText(text, font, size, maxWidth) {
  const lines = [];
  for (const raw of String(text).split('\n')) {
    let line = '';
    for (const word of raw.split(/\s+/).filter(Boolean)) {
      const test = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(test, size) <= maxWidth) line = test;
      else { if (line) lines.push(line); line = word; }
    }
    lines.push(line);
  }
  return lines;
}

// Rasterize every page (used by flatten / grayscale / sanitize style tools).
async function rasterize(bytes, { dpi = 150, quality = 0.9, gray = false, onProgress }) {
  const pdf = await loadPdfJs(bytes);
  const out = await PDFDocument.create();
  const scale = dpi / 72;
  try {
    for (let n = 1; n <= pdf.numPages; n++) {
      onProgress?.((n - 1) / pdf.numPages, `Processing page ${n} of ${pdf.numPages}…`);
      const page = await pdf.getPage(n);
      const base = page.getViewport({ scale: 1 });
      const canvas = await renderPage(page, scale);
      if (gray) {
        const ctx = canvas.getContext('2d');
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = img.data;
        for (let i = 0; i < d.length; i += 4) {
          const g = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
          d[i] = d[i + 1] = d[i + 2] = g;
        }
        ctx.putImageData(img, 0, 0);
      }
      const jpeg = await canvasToBlob(canvas, 'image/jpeg', quality);
      const img = await out.embedJpg(new Uint8Array(await jpeg.arrayBuffer()));
      const p = out.addPage([base.width, base.height]);
      p.drawImage(img, { x: 0, y: 0, width: base.width, height: base.height });
      canvas.width = canvas.height = 0;
    }
  } finally { pdf.destroy(); }
  return out;
}

export const MORE_TOOLS = [
  // ---------- SECURITY (qpdf) ----------
  {
    id: 'protect', name: 'Protect PDF', icon: 'lock', category: 'Security',
    tagline: 'Encrypt with a password (AES-256).',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'password', label: 'Password', type: 'password', default: '', placeholder: 'Password to open the PDF' },
      { key: 'confirm', label: 'Confirm password', type: 'password', default: '' },
    ],
    async run({ files, options, onProgress }) {
      if (!options.password || options.password.length < 4) throw new Error('Choose a password of at least 4 characters.');
      if (options.password !== options.confirm) throw new Error('Passwords do not match.');
      onProgress(0.3, 'Encrypting with AES-256…');
      const out = await runQpdf(await bytesOf(files[0]), ['--encrypt', options.password, options.password, '256', '--']);
      return { results: [{ blob: new Blob([out], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-protected.pdf`, mime: 'application/pdf' }], summary: 'Encrypted with AES-256. Keep the password safe — it cannot be recovered.' };
    },
  },
  {
    id: 'unlock', name: 'Unlock PDF', icon: 'unlock', category: 'Security',
    tagline: 'Remove protection from a PDF whose password you know.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'password', label: 'PDF password', type: 'password', default: '', placeholder: 'The password that opens this PDF' },
    ],
    hint: 'Only for PDFs you own or are authorized to open. The correct password is required.',
    async run({ files, options, onProgress }) {
      onProgress(0.3, 'Decrypting…');
      const out = await runQpdf(await bytesOf(files[0]), ['--decrypt'], { password: options.password || '' });
      return { results: [{ blob: new Blob([out], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-unlocked.pdf`, mime: 'application/pdf' }], summary: 'Password protection removed.' };
    },
  },
  {
    id: 'optimize', name: 'Lossless Compress', icon: 'optimize', category: 'Optimize',
    tagline: 'Shrink without touching quality — recompress streams & objects.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [],
    async run({ files, onProgress }) {
      onProgress(0.3, 'Optimizing structure…');
      const out = await runQpdf(await bytesOf(files[0]), ['--object-streams=generate', '--compress-streams=y', '--recompress-flate', '--compression-level=9']);
      const before = files[0].size, after = out.length;
      const pct = before ? Math.round((1 - after / before) * 100) : 0;
      return { results: [{ blob: new Blob([out], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-optimized.pdf`, mime: 'application/pdf' }], summary: pct > 0 ? `${formatBytes(before)} → ${formatBytes(after)} (−${pct}%), quality untouched.` : 'Already well optimized — no size reduction possible losslessly.' };
    },
  },
  {
    id: 'linearize', name: 'Fast Web View', icon: 'web', category: 'Optimize',
    tagline: 'Linearize so the first page loads instantly when shared online.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [],
    async run({ files, onProgress }) {
      onProgress(0.3, 'Linearizing…');
      const out = await runQpdf(await bytesOf(files[0]), ['--linearize']);
      return { results: [{ blob: new Blob([out], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-web.pdf`, mime: 'application/pdf' }], summary: 'Linearized for progressive (fast web) viewing.' };
    },
  },
  {
    id: 'sanitize', name: 'Sanitize PDF', icon: 'shield', category: 'Security',
    tagline: 'Strip metadata, attachments and embedded files for safe sharing.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [],
    hint: 'Removes document info, XMP metadata and embedded files. Page content is kept as-is.',
    async run({ files, onProgress }) {
      onProgress(0.3, 'Sanitizing…');
      const doc = await loadPdfLib(files[0]);
      doc.setTitle(''); doc.setAuthor(''); doc.setSubject(''); doc.setKeywords([]);
      doc.setCreator(''); doc.setProducer('PaperKit');
      try { doc.catalog.delete(PDFName.of('Metadata')); } catch { /* none */ }
      try {
        const names = doc.catalog.lookup(PDFName.of('Names'));
        if (names) names.delete(PDFName.of('EmbeddedFiles'));
      } catch { /* none */ }
      const out = await doc.save();
      return { results: [{ blob: new Blob([out], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-sanitized.pdf`, mime: 'application/pdf' }], summary: 'Metadata and embedded-file references removed.' };
    },
  },

  // ---------- ADVANCED EDIT / ORGANIZE ----------
  {
    id: 'crop', name: 'Crop Pages', icon: 'crop', category: 'Edit', livePreview: true,
    tagline: 'Trim margins from every page.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'top', label: 'Top (pt)', type: 'number', default: 20, min: 0, max: 400 },
      { key: 'bottom', label: 'Bottom (pt)', type: 'number', default: 20, min: 0, max: 400 },
      { key: 'left', label: 'Left (pt)', type: 'number', default: 20, min: 0, max: 400 },
      { key: 'right', label: 'Right (pt)', type: 'number', default: 20, min: 0, max: 400 },
    ],
    async run({ files, options, onProgress }) {
      onProgress(0.3, 'Cropping…');
      const doc = await loadPdfLib(files[0]);
      for (const page of doc.getPages()) {
        const { width, height } = page.getSize();
        const l = Number(options.left) || 0, r = Number(options.right) || 0;
        const t = Number(options.top) || 0, b = Number(options.bottom) || 0;
        if (l + r >= width || t + b >= height) throw new Error('Crop margins are larger than the page.');
        page.setCropBox(l, b, width - l - r, height - t - b);
      }
      return { results: [await toResult(doc, `${baseName(files[0].name)}-cropped.pdf`)], summary: `${doc.getPageCount()} pages cropped.` };
    },
  },
  {
    id: 'nup', name: 'N-up Pages', icon: 'grid', category: 'Organize', livePreview: true,
    tagline: 'Place 2 or 4 pages on each sheet — save paper when printing.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'n', label: 'Pages per sheet', type: 'select', default: '2', choices: [['2', '2 per sheet'], ['4', '4 per sheet']] },
    ],
    async run({ files, options, onProgress }) {
      onProgress(0.2, 'Imposing sheets…');
      const src = await loadPdfLib(files[0]);
      const out = await PDFDocument.create();
      const n = parseInt(options.n, 10);
      const embedded = await out.embedPdf(await src.save(), src.getPageIndices());
      const [pw, ph] = A4;
      const cols = 2, rows = n === 2 ? 1 : 2;
      const cw = pw / cols, ch = ph / rows;
      for (let i = 0; i < embedded.length; i += n) {
        const sheet = out.addPage([pw, ph]);
        for (let j = 0; j < n && i + j < embedded.length; j++) {
          const e = embedded[i + j];
          const scale = Math.min((cw - 24) / e.width, (ch - 24) / e.height);
          const w = e.width * scale, h = e.height * scale;
          const col = j % cols, row = Math.floor(j / cols);
          const x = col * cw + (cw - w) / 2;
          const y = ph - (row + 1) * ch + (ch - h) / 2;
          sheet.drawPage(e, { x, y, width: w, height: h });
        }
      }
      return { results: [await toResult(out, `${baseName(files[0].name)}-${n}up.pdf`)], summary: `${embedded.length} pages imposed on ${out.getPageCount()} sheets.` };
    },
  },
  {
    id: 'grayscale', name: 'Grayscale', icon: 'contrast', category: 'Convert', livePreview: true,
    tagline: 'Convert pages to black & white for cheap printing.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'dpi', label: 'Resolution', type: 'select', default: '150', choices: [['100', '100 DPI'], ['150', '150 DPI'], ['200', '200 DPI']] },
    ],
    hint: 'Pages are re-rendered as images; text stops being selectable.',
    async run({ files, options, onProgress }) {
      const out = await rasterize(await bytesOf(files[0]), { dpi: parseInt(options.dpi, 10), gray: true, onProgress });
      return { results: [await toResult(out, `${baseName(files[0].name)}-gray.pdf`)], summary: 'Converted to grayscale.' };
    },
  },
  {
    id: 'flatten', name: 'Flatten PDF', icon: 'layers', category: 'Edit', livePreview: true,
    tagline: 'Freeze annotations & form fields into the page.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [],
    hint: 'Renders each page (with its annotations) into a final image so nothing remains editable.',
    async run({ files, onProgress }) {
      const out = await rasterize(await bytesOf(files[0]), { dpi: 170, quality: 0.92, onProgress });
      return { results: [await toResult(out, `${baseName(files[0].name)}-flattened.pdf`)], summary: 'All pages flattened — annotations and fields are now permanent.' };
    },
  },
  {
    id: 'header-footer', name: 'Header & Footer', icon: 'header', category: 'Edit', livePreview: true,
    tagline: 'Stamp custom text at the top and bottom of every page.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'header', label: 'Header text', type: 'text', default: '', placeholder: 'e.g. Company Report' },
      { key: 'footer', label: 'Footer text', type: 'text', default: 'Page {page} of {total}', placeholder: 'Use {page} and {total}' },
      { key: 'size', label: 'Font size', type: 'number', default: 10, min: 6, max: 24 },
    ],
    async run({ files, options, onProgress }) {
      const doc = await loadPdfLib(files[0]);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const size = Number(options.size) || 10;
      const pages = doc.getPages();
      const color = rgb(0.35, 0.35, 0.4);
      pages.forEach((page, i) => {
        onProgress(i / pages.length, `Stamping page ${i + 1}…`);
        const { width, height } = page.getSize();
        const fill = (t) => t.replaceAll('{page}', String(i + 1)).replaceAll('{total}', String(pages.length));
        if (options.header) {
          const t = fill(String(options.header));
          page.drawText(t, { x: (width - font.widthOfTextAtSize(t, size)) / 2, y: height - 22, size, font, color });
        }
        if (options.footer) {
          const t = fill(String(options.footer));
          page.drawText(t, { x: (width - font.widthOfTextAtSize(t, size)) / 2, y: 12, size, font, color });
        }
      });
      return { results: [await toResult(doc, `${baseName(files[0].name)}-headered.pdf`)], summary: `Header/footer added to ${pages.length} pages.` };
    },
  },
  {
    id: 'remove-blank', name: 'Remove Blank Pages', icon: 'blank', category: 'Organize', livePreview: true,
    tagline: 'Detect and drop empty pages automatically.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'threshold', label: 'Sensitivity', type: 'select', default: '0.002', choices: [['0.001', 'Strict — only truly empty'], ['0.002', 'Normal'], ['0.01', 'Lenient — near-empty too']] },
    ],
    async run({ files, options, onProgress }) {
      const bytes = await bytesOf(files[0]);
      const pdf = await loadPdfJs(bytes);
      const blank = [];
      const threshold = parseFloat(options.threshold);
      try {
        for (let n = 1; n <= pdf.numPages; n++) {
          onProgress((n - 1) / pdf.numPages, `Checking page ${n}…`);
          const page = await pdf.getPage(n);
          const canvas = await renderPage(page, 0.4);
          const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
          let dark = 0, total = 0;
          for (let i = 0; i < d.length; i += 16) { total++; if (d[i] < 245) dark++; }
          if (dark / total < threshold) blank.push(n - 1);
          canvas.width = canvas.height = 0;
        }
      } finally { pdf.destroy(); }
      if (!blank.length) return { results: [{ blob: files[0], name: files[0].name, mime: 'application/pdf' }], summary: 'No blank pages detected — file unchanged.' };
      const src = await loadPdfLib(files[0]);
      const drop = new Set(blank);
      const keep = src.getPageIndices().filter((i) => !drop.has(i));
      if (!keep.length) throw new Error('Every page looks blank — nothing would remain. Lower the sensitivity.');
      const out = await PDFDocument.create();
      (await out.copyPages(src, keep)).forEach((p) => out.addPage(p));
      return { results: [await toResult(out, `${baseName(files[0].name)}-noblank.pdf`)], summary: `${blank.length} blank page${blank.length > 1 ? 's' : ''} removed.` };
    },
  },
  {
    id: 'pdfa-info', name: 'PDF Inspector', icon: 'inspect', category: 'Analyze',
    tagline: 'Encryption, fonts, page sizes, metadata — a full health report.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [],
    async run({ files, onProgress }) {
      onProgress(0.3, 'Inspecting…');
      const bytes = await bytesOf(files[0]);
      const lines = [`PaperKit inspection — ${files[0].name}`, `Size: ${formatBytes(files[0].size)}`, ''];
      const pdf = await loadPdfJs(bytes);
      try {
        const meta = await pdf.getMetadata().catch(() => null);
        lines.push(`Pages: ${pdf.numPages}`);
        lines.push(`PDF version: ${meta?.info?.PDFFormatVersion || 'unknown'}`);
        lines.push(`Encrypted: ${meta?.info?.IsEncrypted ?? 'unknown'}`);
        lines.push(`Linearized: ${meta?.info?.IsLinearized ?? 'unknown'}`);
        lines.push(`Title: ${meta?.info?.Title || '—'}`, `Author: ${meta?.info?.Author || '—'}`, `Producer: ${meta?.info?.Producer || '—'}`, `Creator: ${meta?.info?.Creator || '—'}`, '');
        const sizes = new Map();
        for (let n = 1; n <= Math.min(pdf.numPages, 50); n++) {
          const page = await pdf.getPage(n);
          const vp = page.getViewport({ scale: 1 });
          const key = `${Math.round(vp.width)}×${Math.round(vp.height)} pt`;
          sizes.set(key, (sizes.get(key) || 0) + 1);
        }
        lines.push('Page sizes (first 50):');
        for (const [k, v] of sizes) lines.push(`  ${k}: ${v} pages`);
      } finally { pdf.destroy(); }
      const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
      return { results: [{ blob, name: `${baseName(files[0].name)}-report.txt`, mime: 'text/plain' }], summary: 'Inspection report generated.' };
    },
  },
  {
    id: 'compare', name: 'Compare PDFs', icon: 'compare', category: 'Analyze',
    tagline: 'See what changed between two versions, page by page.',
    accept: '.pdf,application/pdf', multiple: true, minFiles: 2,
    options: [],
    async run({ files, onProgress }) {
      const textOf = async (file) => {
        const pdf = await loadPdfJs(await bytesOf(file));
        const pages = [];
        try {
          for (let n = 1; n <= pdf.numPages; n++) {
            const page = await pdf.getPage(n);
            const c = await page.getTextContent();
            pages.push(c.items.map((i) => i.str).join(' ').replace(/\s+/g, ' ').trim());
          }
        } finally { pdf.destroy(); }
        return pages;
      };
      onProgress(0.15, 'Reading first PDF…');
      const a = await textOf(files[0]);
      onProgress(0.55, 'Reading second PDF…');
      const b = await textOf(files[1]);
      const lines = [`PaperKit comparison`, `A: ${files[0].name} (${a.length} pages)`, `B: ${files[1].name} (${b.length} pages)`, ''];
      let changed = 0;
      const max = Math.max(a.length, b.length);
      for (let i = 0; i < max; i++) {
        if (i >= a.length) { lines.push(`Page ${i + 1}: ADDED in B`); changed++; }
        else if (i >= b.length) { lines.push(`Page ${i + 1}: REMOVED in B`); changed++; }
        else if (a[i] !== b[i]) {
          changed++;
          lines.push(`Page ${i + 1}: TEXT CHANGED`);
          const aw = new Set(a[i].split(' ')), bw = new Set(b[i].split(' '));
          const added = [...bw].filter((w) => !aw.has(w)).slice(0, 12);
          const removed = [...aw].filter((w) => !bw.has(w)).slice(0, 12);
          if (removed.length) lines.push(`  − ${removed.join(', ')}`);
          if (added.length) lines.push(`  + ${added.join(', ')}`);
        } else lines.push(`Page ${i + 1}: identical text`);
      }
      lines.unshift(`Summary: ${changed} of ${max} pages differ.`, '');
      const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
      return { results: [{ blob, name: 'comparison.txt', mime: 'text/plain' }], summary: `${changed} of ${max} pages have text differences. (Visual-only changes are not detected.)` };
    },
  },
  {
    id: 'repair', name: 'Repair PDF', icon: 'repair', category: 'Optimize',
    tagline: 'Rebuild a damaged file by re-parsing and re-serializing it.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [],
    async run({ files, onProgress }) {
      onProgress(0.3, 'Rebuilding structure…');
      let bytes;
      try {
        const doc = await PDFDocument.load(await bytesOf(files[0]), { throwOnInvalidObject: false, updateMetadata: false });
        bytes = await doc.save();
      } catch {
        onProgress(0.6, 'Trying qpdf recovery…');
        bytes = await runQpdf(await bytesOf(files[0]), ['--qdf', '--object-streams=disable']);
      }
      return { results: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: `${baseName(files[0].name)}-repaired.pdf`, mime: 'application/pdf' }], summary: 'File rebuilt. Check the result — severe corruption may be unrecoverable.' };
    },
  },

  // ---------- BUSINESS DOCUMENTS ----------
  {
    id: 'invoice', name: 'Invoice Maker', icon: 'invoice', category: 'Business', livePreview: true,
    tagline: 'Professional invoices as PDF — no PDF input needed.',
    accept: null, multiple: false, noInput: true,
    options: [
      { key: 'from', label: 'From (your business)', type: 'text', default: '', placeholder: 'Your name / company' },
      { key: 'to', label: 'Bill to', type: 'text', default: '', placeholder: 'Client name' },
      { key: 'number', label: 'Invoice #', type: 'text', default: 'INV-001' },
      { key: 'date', label: 'Date', type: 'text', default: new Date().toISOString().slice(0, 10) },
      { key: 'items', label: 'Items (one per line: description | qty | price)', type: 'textarea', default: 'Design work | 1 | 5000\nConsulting | 2 | 1500' },
      { key: 'tax', label: 'Tax %', type: 'number', default: 0, min: 0, max: 100 },
      { key: 'currency', label: 'Currency symbol', type: 'text', default: '₹' },
      { key: 'notes', label: 'Notes', type: 'textarea', default: 'Thank you for your business!' },
    ],
    async run({ options, onProgress }) { return buildBusinessDoc('INVOICE', options, onProgress); },
  },
  {
    id: 'quote', name: 'Quotation Maker', icon: 'quote', category: 'Business', livePreview: true,
    tagline: 'Send clean price quotes as PDF.',
    accept: null, multiple: false, noInput: true,
    options: [
      { key: 'from', label: 'From', type: 'text', default: '', placeholder: 'Your name / company' },
      { key: 'to', label: 'For', type: 'text', default: '', placeholder: 'Client name' },
      { key: 'number', label: 'Quote #', type: 'text', default: 'Q-001' },
      { key: 'date', label: 'Date', type: 'text', default: new Date().toISOString().slice(0, 10) },
      { key: 'items', label: 'Items (description | qty | price per line)', type: 'textarea', default: 'Website package | 1 | 25000' },
      { key: 'tax', label: 'Tax %', type: 'number', default: 18, min: 0, max: 100 },
      { key: 'currency', label: 'Currency symbol', type: 'text', default: '₹' },
      { key: 'notes', label: 'Terms', type: 'textarea', default: 'Valid for 30 days. 50% advance to begin work.' },
    ],
    async run({ options, onProgress }) { return buildBusinessDoc('QUOTATION', options, onProgress); },
  },
  {
    id: 'receipt', name: 'Receipt Maker', icon: 'receipt', category: 'Business', livePreview: true,
    tagline: 'Payment receipts in seconds.',
    accept: null, multiple: false, noInput: true,
    options: [
      { key: 'from', label: 'Received by', type: 'text', default: '', placeholder: 'Your name / company' },
      { key: 'to', label: 'Received from', type: 'text', default: '', placeholder: 'Payer name' },
      { key: 'number', label: 'Receipt #', type: 'text', default: 'R-001' },
      { key: 'date', label: 'Date', type: 'text', default: new Date().toISOString().slice(0, 10) },
      { key: 'items', label: 'Items (description | qty | price per line)', type: 'textarea', default: 'Payment received | 1 | 5000' },
      { key: 'tax', label: 'Tax %', type: 'number', default: 0, min: 0, max: 100 },
      { key: 'currency', label: 'Currency symbol', type: 'text', default: '₹' },
      { key: 'notes', label: 'Notes', type: 'textarea', default: 'Paid in full. Thank you!' },
    ],
    async run({ options, onProgress }) { return buildBusinessDoc('RECEIPT', options, onProgress); },
  },
  {
    id: 'text-to-pdf', name: 'Text → PDF', icon: 'text', category: 'Convert', livePreview: true,
    tagline: 'Paste text or notes and get a clean PDF document.',
    accept: null, multiple: false, noInput: true,
    options: [
      { key: 'title', label: 'Title', type: 'text', default: '', placeholder: 'Optional title' },
      { key: 'body', label: 'Text', type: 'textarea', default: '', placeholder: 'Paste or type your text here…' },
      { key: 'size', label: 'Font size', type: 'number', default: 12, min: 8, max: 24 },
    ],
    async run({ options, onProgress }) {
      const body = String(options.body || '').trim();
      if (!body) throw new Error('Enter some text first.');
      onProgress(0.3, 'Typesetting…');
      const doc = await PDFDocument.create();
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const bold = await doc.embedFont(StandardFonts.HelveticaBold);
      const size = Number(options.size) || 12;
      const [pw, ph] = A4;
      const margin = 56;
      let page = doc.addPage([pw, ph]);
      let y = ph - margin;
      if (options.title) {
        page.drawText(String(options.title), { x: margin, y: y - 20, size: 20, font: bold, color: rgb(0.1, 0.1, 0.15) });
        y -= 44;
      }
      for (const line of wrapText(body, font, size, pw - margin * 2)) {
        if (y < margin) { page = doc.addPage([pw, ph]); y = ph - margin; }
        if (line) page.drawText(line, { x: margin, y: y - size, size, font, color: rgb(0.15, 0.15, 0.2) });
        y -= size * 1.45;
      }
      return { results: [await toResult(doc, 'document.pdf')], summary: `${doc.getPageCount()} page document created.` };
    },
  },
];

async function buildBusinessDoc(kind, o, onProgress) {
  onProgress?.(0.3, `Building ${kind.toLowerCase()}…`);
  const items = String(o.items || '').split('\n').map((l) => {
    const [desc, qty, price] = l.split('|').map((s) => s?.trim());
    if (!desc) return null;
    return { desc, qty: parseFloat(qty) || 1, price: parseFloat(price) || 0 };
  }).filter(Boolean);
  if (!items.length) throw new Error('Add at least one item line: description | quantity | price');
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const [pw, ph] = A4;
  const page = doc.addPage([pw, ph]);
  const M = 50;
  const ink = rgb(0.12, 0.12, 0.18);
  const soft = rgb(0.45, 0.45, 0.52);
  const accent = rgb(0.36, 0.31, 0.88);
  // Currency: ₹ is not in standard PDF fonts — use "Rs." for it.
  const cur = String(o.currency || '₹').includes('₹') ? 'Rs.' : String(o.currency || 'Rs.');
  page.drawRectangle({ x: 0, y: ph - 8, width: pw, height: 8, color: accent });
  page.drawText(kind, { x: M, y: ph - 70, size: 26, font: bold, color: accent });
  page.drawText(`#${o.number || '—'}   ·   ${o.date || ''}`, { x: M, y: ph - 90, size: 10, font, color: soft });
  page.drawText('FROM', { x: M, y: ph - 130, size: 8, font: bold, color: soft });
  page.drawText(String(o.from || '—'), { x: M, y: ph - 144, size: 11, font, color: ink });
  page.drawText(kind === 'RECEIPT' ? 'RECEIVED FROM' : 'TO', { x: pw / 2, y: ph - 130, size: 8, font: bold, color: soft });
  page.drawText(String(o.to || '—'), { x: pw / 2, y: ph - 144, size: 11, font, color: ink });
  // table
  let y = ph - 190;
  page.drawRectangle({ x: M, y: y - 6, width: pw - M * 2, height: 22, color: rgb(0.94, 0.94, 0.97) });
  page.drawText('DESCRIPTION', { x: M + 8, y: y, size: 8, font: bold, color: soft });
  page.drawText('QTY', { x: pw - M - 190, y: y, size: 8, font: bold, color: soft });
  page.drawText('PRICE', { x: pw - M - 130, y: y, size: 8, font: bold, color: soft });
  page.drawText('AMOUNT', { x: pw - M - 62, y: y, size: 8, font: bold, color: soft });
  y -= 30;
  let subtotal = 0;
  for (const it of items) {
    const amount = it.qty * it.price;
    subtotal += amount;
    page.drawText(it.desc.slice(0, 60), { x: M + 8, y, size: 10, font, color: ink });
    page.drawText(String(it.qty), { x: pw - M - 190, y, size: 10, font, color: ink });
    page.drawText(`${cur} ${it.price.toFixed(2)}`, { x: pw - M - 130, y, size: 10, font, color: ink });
    page.drawText(`${cur} ${amount.toFixed(2)}`, { x: pw - M - 62, y, size: 10, font, color: ink });
    y -= 24;
    if (y < 140) break; // simple single-page layout
  }
  const taxPct = parseFloat(o.tax) || 0;
  const tax = subtotal * taxPct / 100;
  const total = subtotal + tax;
  y -= 8;
  page.drawLine({ start: { x: pw - M - 200, y }, end: { x: pw - M, y }, thickness: 0.7, color: rgb(0.85, 0.85, 0.9) });
  y -= 20;
  page.drawText('Subtotal', { x: pw - M - 200, y, size: 10, font, color: soft });
  page.drawText(`${cur} ${subtotal.toFixed(2)}`, { x: pw - M - 100, y, size: 10, font, color: ink });
  y -= 18;
  page.drawText(`Tax (${taxPct}%)`, { x: pw - M - 200, y, size: 10, font, color: soft });
  page.drawText(`${cur} ${tax.toFixed(2)}`, { x: pw - M - 100, y, size: 10, font, color: ink });
  y -= 24;
  page.drawText('TOTAL', { x: pw - M - 200, y, size: 12, font: bold, color: accent });
  page.drawText(`${cur} ${total.toFixed(2)}`, { x: pw - M - 100, y, size: 12, font: bold, color: accent });
  if (o.notes) {
    let ny = 120;
    for (const line of wrapText(String(o.notes), font, 9, pw - M * 2).slice(0, 4)) {
      page.drawText(line, { x: M, y: ny, size: 9, font, color: soft });
      ny -= 14;
    }
  }
  page.drawText('Made with PaperKit', { x: M, y: 36, size: 8, font, color: rgb(0.7, 0.7, 0.75) });
  return { results: [await toResult(doc, `${kind.toLowerCase()}-${o.number || 'doc'}.pdf`)], summary: `${kind} for ${cur} ${total.toFixed(2)} created.` };
}
