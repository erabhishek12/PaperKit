// Spreadsheet & web conversions: Excel → PDF, PDF → Excel, HTML → PDF.
// All on-device via SheetJS (xlsx), pdf-lib and PDF.js.
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { loadPdfJs } from './pdfjs';
import { bytesOf, toResult } from './tools';
import { baseName } from './ranges';

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export const SHEET_TOOLS = [
  {
    id: 'excel-to-pdf', name: 'Excel → PDF', icon: 'grid', category: 'Convert', livePreview: true,
    tagline: 'Turn .xlsx / .xls / .csv sheets into a clean tabular PDF.',
    accept: '.xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv',
    multiple: false,
    options: [
      { key: 'orientation', label: 'Orientation', type: 'select', default: 'landscape', choices: [['landscape', 'Landscape (wide tables)'], ['portrait', 'Portrait']] },
      { key: 'header', label: 'First row is a header', type: 'checkbox', default: true },
    ],
    hint: 'Each sheet becomes its own section with ruled grid lines. Very wide sheets are scaled to fit the page width.',
    async run({ files, options, onProgress }) {
      const XLSX = await import('xlsx');
      onProgress(0.15, 'Reading workbook…');
      const wb = XLSX.read(await files[0].arrayBuffer(), { type: 'array' });
      const doc = await PDFDocument.create();
      doc.setCreator('PaperKit');
      const regular = await doc.embedFont(StandardFonts.Helvetica);
      const bold = await doc.embedFont(StandardFonts.HelveticaBold);
      const landscape = options.orientation !== 'portrait';
      const [pw, ph] = landscape ? [841.89, 595.28] : [595.28, 841.89];
      const margin = 40, size = 9, pad = 4;
      const ink = rgb(0.13, 0.13, 0.18), line = rgb(0.75, 0.76, 0.82), headBg = rgb(0.93, 0.93, 0.97);
      let page = doc.addPage([pw, ph]);
      let y = ph - margin;
      const newPage = () => { page = doc.addPage([pw, ph]); y = ph - margin; };

      for (let s = 0; s < wb.SheetNames.length; s++) {
        const name = wb.SheetNames[s];
        onProgress(0.2 + 0.75 * (s / wb.SheetNames.length), `Typesetting sheet “${name}”…`);
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '' }).map((r) => r.map((c) => String(c ?? '')));
        if (!rows.length) continue;
        if (s > 0) newPage();
        page.drawText(name, { x: margin, y: y - 14, size: 14, font: bold, color: ink });
        y -= 26;
        const cols = Math.max(...rows.map((r) => r.length));
        const maxW = pw - margin * 2;
        const weights = Array.from({ length: cols }, (_, c) => Math.max(3, ...rows.map((r) => (r[c] || '').length)));
        const total = weights.reduce((a, b) => a + b, 0);
        const cw = weights.map((w) => Math.max(30, (w / total) * maxW));
        const fit = maxW / cw.reduce((a, b) => a + b, 0);
        const widths = cw.map((w) => w * fit);
        const wrap = (text, w) => {
          const words = String(text).split(/\s+/).filter(Boolean);
          const lines = []; let cur = '';
          for (const word of words) {
            const t = cur ? `${cur} ${word}` : word;
            if (regular.widthOfTextAtSize(t, size) > w - pad * 2 && cur) { lines.push(cur); cur = word; }
            else cur = t;
          }
          if (cur) lines.push(cur);
          return lines.length ? lines : [''];
        };
        for (let r = 0; r < rows.length; r++) {
          const isHead = options.header && r === 0;
          const f = isHead ? bold : regular;
          const cellLines = Array.from({ length: cols }, (_, c) => wrap(rows[r][c] || '', widths[c]));
          const rowH = Math.max(1, ...cellLines.map((l) => l.length)) * size * 1.25 + pad * 2;
          if (y - rowH < margin) newPage();
          const top = y;
          let x = margin;
          for (let c = 0; c < cols; c++) {
            if (isHead) page.drawRectangle({ x, y: top - rowH, width: widths[c], height: rowH, color: headBg, borderColor: line, borderWidth: 0.6 });
            else page.drawRectangle({ x, y: top - rowH, width: widths[c], height: rowH, borderColor: line, borderWidth: 0.6 });
            let ty = top - pad;
            for (const ln of cellLines[c]) {
              // Truncate overlong single words so they never overflow the cell.
              let text = ln;
              while (text.length > 1 && f.widthOfTextAtSize(text, size) > widths[c] - pad * 2) text = text.slice(0, -1);
              page.drawText(text, { x: x + pad, y: ty - size, size, font: f, color: ink });
              ty -= size * 1.25;
            }
            x += widths[c];
          }
          y = top - rowH;
        }
        y -= 18;
      }
      if (!doc.getPageCount()) throw new Error('The workbook has no readable rows.');
      return { results: [await toResult(doc, `${baseName(files[0].name)}.pdf`)], summary: `${wb.SheetNames.length} sheet${wb.SheetNames.length > 1 ? 's' : ''} → ${doc.getPageCount()} PDF page${doc.getPageCount() > 1 ? 's' : ''}.` };
    },
  },
  {
    id: 'pdf-to-excel', name: 'PDF → Excel', icon: 'grid', category: 'Convert',
    tagline: 'Extract tables from a PDF into an editable .xlsx workbook.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'gap', label: 'Column sensitivity', type: 'select', default: '20', choices: [['12', 'Tight (more columns)'], ['20', 'Balanced'], ['32', 'Loose (fewer columns)']] },
    ],
    hint: 'Detects rows and columns from text positions — best on real tables (reports, statements, invoices). One sheet per page. Scanned PDFs need OCR first.',
    async run({ files, options, onProgress }) {
      const XLSX = await import('xlsx');
      const pdf = await loadPdfJs(await bytesOf(files[0]));
      const totalPages = pdf.numPages;
      const wb = XLSX.utils.book_new();
      const gap = Number(options.gap) || 20;
      try {
        for (let n = 1; n <= totalPages; n++) {
          onProgress((n - 1) / totalPages, `Scanning page ${n} of ${totalPages}…`);
          const page = await pdf.getPage(n);
          const content = await page.getTextContent();
          const parts = content.items.filter((it) => typeof it.str === 'string' && it.str.trim()).map((it) => ({ x: it.transform[4], y: it.transform[5], str: it.str.trim() }));
          if (!parts.length) { XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['(no selectable text — run OCR first)']]), `Page ${n}`); continue; }
          // Cluster x positions into column anchors.
          const xs = [...new Set(parts.map((p) => Math.round(p.x)))].sort((a, b) => a - b);
          const anchors = [];
          for (const x of xs) {
            if (!anchors.length || x - anchors[anchors.length - 1] > gap) anchors.push(x);
          }
          // Group into visual rows by y.
          const rows = [];
          for (const p of parts.sort((a, b) => b.y - a.y || a.x - b.x)) {
            let row = rows.find((r) => Math.abs(r.y - p.y) < 3);
            if (!row) { row = { y: p.y, cells: new Array(anchors.length).fill('') }; rows.push(row); }
            let ci = 0;
            for (let i = 0; i < anchors.length; i++) if (anchors[i] <= p.x + 2) ci = i;
            row.cells[ci] = row.cells[ci] ? `${row.cells[ci]} ${p.str}` : p.str;
          }
          const aoa = rows.map((r) => r.cells);
          const ws = XLSX.utils.aoa_to_sheet(aoa);
          ws['!cols'] = anchors.map(() => ({ wch: 18 }));
          XLSX.utils.book_append_sheet(wb, ws, `Page ${n}`);
        }
      } finally { pdf.destroy(); }
      const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
      const blob = new Blob([out], { type: XLSX_MIME });
      return { results: [{ blob, name: `${baseName(files[0].name)}.xlsx`, mime: XLSX_MIME }], summary: `Workbook created with ${totalPages} sheet${totalPages > 1 ? 's' : ''}. Open in Excel, Google Sheets or LibreOffice.` };
    },
  },
  {
    id: 'html-to-pdf', name: 'HTML → PDF', icon: 'web', category: 'Convert', livePreview: true,
    tagline: 'Convert a saved .html page into a typeset PDF.',
    accept: '.html,.htm,text/html', multiple: false,
    options: [],
    hint: 'Headings, paragraphs, lists, tables and embedded (data-URI) images are preserved. External images/scripts are ignored — everything stays offline.',
    async run({ files, onProgress }) {
      onProgress(0.2, 'Reading HTML…');
      const html = await files[0].text();
      const { typesetHtmlToPdf } = await import('./html-pdf');
      const doc = await typesetHtmlToPdf(html, { onProgress: (f, label) => onProgress(0.2 + f * 0.8, label) });
      return { results: [await toResult(doc, `${baseName(files[0].name)}.pdf`)], summary: `PDF created (${doc.getPageCount()} pages).` };
    },
  },
];
