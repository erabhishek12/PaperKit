// Office conversion tools: PDF → Word (.docx) and Word (.docx) → PDF.
import { loadPdfJs } from './pdfjs';
import { bytesOf, toResult } from './tools';
import { baseName } from './ranges';

// Group PDF text items into visual lines (by y, then x).
function itemsToLines(items) {
  const rows = [];
  for (const it of items) {
    if (typeof it.str !== 'string' || !it.str.trim()) continue;
    const y = it.transform[5];
    let row = rows.find((r) => Math.abs(r.y - y) < 3);
    if (!row) { row = { y, parts: [] }; rows.push(row); }
    row.parts.push({ x: it.transform[4], str: it.str });
  }
  rows.sort((a, b) => b.y - a.y);
  return rows.map((r) => r.parts.sort((a, b) => a.x - b.x).map((p) => p.str).join(' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
}

export const OFFICE_TOOLS = [
  {
    id: 'pdf-to-word', name: 'PDF → Word', icon: 'word', category: 'Convert',
    tagline: 'Turn a PDF into an editable .docx document.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [],
    hint: 'Extracts the text layer into a real Word file with page breaks. Scanned PDFs need OCR first; complex layouts are simplified to flowing text.',
    async run({ files, onProgress }) {
      const { Document, Packer, Paragraph, TextRun, PageBreak } = await import('docx');
      const pdf = await loadPdfJs(await bytesOf(files[0]));
      const totalPages = pdf.numPages;
      const children = [];
      try {
        for (let n = 1; n <= totalPages; n++) {
          onProgress((n - 1) / totalPages, `Reading page ${n} of ${totalPages}…`);
          const page = await pdf.getPage(n);
          const content = await page.getTextContent();
          const lines = itemsToLines(content.items);
          if (n > 1) children.push(new Paragraph({ children: [new PageBreak()] }));
          if (!lines.length) children.push(new Paragraph({ children: [new TextRun({ text: '[No selectable text on this page — run OCR first]', italics: true, color: '888888' })] }));
          for (const line of lines) children.push(new Paragraph({ children: [new TextRun(line)], spacing: { after: 120 } }));
        }
      } finally { pdf.destroy(); }
      const doc = new Document({ creator: 'PaperKit', title: baseName(files[0].name), sections: [{ children }] });
      const blob = await Packer.toBlob(doc);
      return { results: [{ blob, name: `${baseName(files[0].name)}.docx`, mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }], summary: `Word document created from ${totalPages} page${totalPages > 1 ? 's' : ''}. Open it in Word, Google Docs or LibreOffice.` };
    },
  },
  {
    id: 'word-to-pdf', name: 'Word → PDF', icon: 'word', category: 'Convert', livePreview: true,
    tagline: 'Convert a .docx file into a clean PDF.',
    accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document', multiple: false,
    options: [],
    hint: 'Preserves headings, paragraphs, lists, bold/italic and embedded images. Complex tables/columns are simplified.',
    async run({ files, onProgress }) {
      onProgress(0.2, 'Reading Word document…');
      const mammoth = await import('mammoth');
      const arrayBuffer = await files[0].arrayBuffer();
      const { value: html } = await mammoth.convertToHtml({ arrayBuffer });
      onProgress(0.5, 'Typesetting PDF…');
      const { typesetHtmlToPdf } = await import('./html-pdf');
      const doc = await typesetHtmlToPdf(html, { onProgress: (f, label) => onProgress(0.5 + f * 0.5, label) });
      return { results: [await toResult(doc, `${baseName(files[0].name)}.pdf`)], summary: `PDF created (${doc.getPageCount()} pages) with headings, lists, tables and images preserved.` };
    },
  },
];
