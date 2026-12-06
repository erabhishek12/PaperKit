// Shared HTML → PDF typesetter (used by Word → PDF and HTML → PDF).
// Original code: lays out headings, paragraphs, lists, quotes, rules, images
// and real grid tables onto A4 pages with pdf-lib standard fonts.
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const A4 = [595.28, 841.89];

function inlineRuns(node, style = {}) {
  const runs = [];
  for (const child of node.childNodes) {
    if (child.nodeType === 3) {
      const text = child.textContent.replace(/\s+/g, ' ');
      if (text.trim()) runs.push({ text, ...style });
    } else if (child.nodeType === 1) {
      const tag = child.tagName.toLowerCase();
      if (tag === 'br') { runs.push({ text: ' ', ...style }); continue; }
      if (tag === 'script' || tag === 'style') continue;
      const s = { ...style };
      if (tag === 'strong' || tag === 'b' || tag === 'th') s.bold = true;
      if (tag === 'em' || tag === 'i') s.italic = true;
      runs.push(...inlineRuns(child, s));
    }
  }
  return runs;
}

export async function typesetHtmlToPdf(html, { onProgress } = {}) {
  const dom = new DOMParser().parseFromString(html, 'text/html');
  const doc = await PDFDocument.create();
  doc.setCreator('PaperKit');
  const fonts = {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
    boldItalic: await doc.embedFont(StandardFonts.HelveticaBoldOblique),
  };
  const [pw, ph] = A4;
  const margin = 56;
  const ink = rgb(0.13, 0.13, 0.18);
  const lineColor = rgb(0.78, 0.79, 0.85);
  let page = doc.addPage([pw, ph]);
  let y = ph - margin;
  const ensure = (h) => { if (y - h < margin) { page = doc.addPage([pw, ph]); y = ph - margin; } };
  const fontFor = (r) => (r.bold && r.italic ? fonts.boldItalic : r.bold ? fonts.bold : r.italic ? fonts.italic : fonts.regular);
  const spaceW = (size) => fonts.regular.widthOfTextAtSize(' ', size);

  const wrapWords = (words, size, maxW) => {
    const lines = []; let line = [], lineW = 0;
    for (const w of words) {
      const ww = fontFor(w).widthOfTextAtSize(w.text, size);
      if (lineW + ww > maxW && line.length) { lines.push(line); line = []; lineW = 0; }
      line.push(w); lineW += ww + spaceW(size);
    }
    if (line.length) lines.push(line);
    return lines;
  };
  const drawLines = (lines, size, x0, color = ink) => {
    for (const line of lines) {
      ensure(size * 1.3);
      let x = x0;
      for (const w of line) {
        const f = fontFor(w);
        page.drawText(w.text, { x, y: y - size, size, font: f, color });
        x += f.widthOfTextAtSize(w.text, size) + spaceW(size);
      }
      y -= size * 1.35;
    }
  };
  const drawParagraph = (runs, { size = 11, indent = 0, bullet = null, spacing = 7, color = ink } = {}) => {
    const words = [];
    for (const r of runs) for (const w of r.text.split(/\s+/).filter(Boolean)) words.push({ ...r, text: w });
    const lines = wrapWords(words, size, pw - margin * 2 - indent);
    if (bullet) { ensure(size * 1.3); page.drawText(bullet, { x: margin + indent - 14, y: y - size, size, font: fonts.regular, color }); }
    drawLines(lines, size, margin + indent, color);
    y -= spacing;
  };

  const embedImage = async (src) => {
    try {
      const m = /^data:image\/(png|jpe?g);base64,(.+)$/i.exec(src || '');
      if (!m) return;
      const bytes = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
      const img = /png/i.test(m[1]) ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
      const maxW = pw - margin * 2;
      const scale = Math.min(maxW / img.width, 400 / img.height, 1);
      const w = img.width * scale, h = img.height * scale;
      ensure(h + 10);
      page.drawImage(img, { x: margin, y: y - h, width: w, height: h });
      y -= h + 12;
    } catch { /* unsupported image */ }
  };

  // Real grid table: proportional column widths, wrapped cells, ruled lines.
  const drawTable = (tableEl) => {
    const rows = [...tableEl.querySelectorAll('tr')].map((tr) =>
      [...tr.querySelectorAll('td,th')].map((c) => ({ text: c.textContent.replace(/\s+/g, ' ').trim(), bold: !!c.closest('th') || c.tagName.toLowerCase() === 'th' }))
    ).filter((r) => r.length);
    if (!rows.length) return;
    const cols = Math.max(...rows.map((r) => r.length));
    const size = 9.5, pad = 5, maxW = pw - margin * 2;
    const weights = Array.from({ length: cols }, (_, c) => Math.max(4, ...rows.map((r) => (r[c]?.text || '').length)));
    const total = weights.reduce((a, b) => a + b, 0);
    const widths = weights.map((w) => Math.max(34, (w / total) * maxW));
    const scale = maxW / widths.reduce((a, b) => a + b, 0);
    const cw = widths.map((w) => w * scale);
    for (const row of rows) {
      const cellLines = Array.from({ length: cols }, (_, c) => {
        const cell = row[c] || { text: '' };
        const words = cell.text.split(/\s+/).filter(Boolean).map((t) => ({ text: t, bold: cell.bold }));
        return wrapWords(words, size, cw[c] - pad * 2);
      });
      const rowH = Math.max(1, ...cellLines.map((l) => l.length)) * size * 1.3 + pad * 2;
      ensure(rowH);
      const top = y;
      let x = margin;
      for (let c = 0; c < cols; c++) {
        let ty = top - pad;
        for (const line of cellLines[c]) {
          let tx = x + pad;
          for (const w of line) {
            const f = fontFor(w);
            page.drawText(w.text, { x: tx, y: ty - size, size, font: f, color: ink });
            tx += f.widthOfTextAtSize(w.text, size) + spaceW(size);
          }
          ty -= size * 1.3;
        }
        page.drawRectangle({ x, y: top - rowH, width: cw[c], height: rowH, borderColor: lineColor, borderWidth: 0.6 });
        x += cw[c];
      }
      y = top - rowH;
    }
    y -= 10;
  };

  const blocks = dom.body.children;
  for (let i = 0; i < blocks.length; i++) {
    const el = blocks[i];
    const tag = el.tagName.toLowerCase();
    onProgress?.(i / Math.max(1, blocks.length), 'Typesetting…');
    const imgs = el.querySelectorAll('img');
    if (imgs.length && !el.textContent.trim()) { for (const im of imgs) await embedImage(im.getAttribute('src')); continue; }
    if (/^h[1-6]$/.test(tag)) {
      drawParagraph(inlineRuns(el, { bold: true }), { size: Math.max(12, 24 - 2 * parseInt(tag[1], 10)), spacing: 10 });
    } else if (tag === 'ul' || tag === 'ol') {
      let n = 1;
      for (const li of el.querySelectorAll(':scope > li')) drawParagraph(inlineRuns(li), { indent: 18, bullet: tag === 'ul' ? '•' : `${n++}.`, spacing: 4 });
      y -= 4;
    } else if (tag === 'table') {
      drawTable(el);
    } else if (tag === 'blockquote') {
      drawParagraph(inlineRuns(el), { indent: 24, color: rgb(0.35, 0.35, 0.4) });
    } else if (tag === 'hr') {
      ensure(12); page.drawLine({ start: { x: margin, y }, end: { x: pw - margin, y }, thickness: 0.6, color: lineColor }); y -= 14;
    } else if (tag === 'script' || tag === 'style' || tag === 'noscript') {
      continue;
    } else {
      // Flatten generic containers (div/section/article/main) so nested content isn't dropped.
      if ((tag === 'div' || tag === 'section' || tag === 'article' || tag === 'main' || tag === 'header' || tag === 'footer') && el.children.length) {
        for (const child of el.children) {
          const ct = child.tagName.toLowerCase();
          if (ct === 'table') drawTable(child);
          else if (/^h[1-6]$/.test(ct)) drawParagraph(inlineRuns(child, { bold: true }), { size: Math.max(12, 24 - 2 * parseInt(ct[1], 10)), spacing: 10 });
          else if (ct === 'ul' || ct === 'ol') { let n = 1; for (const li of child.querySelectorAll(':scope > li')) drawParagraph(inlineRuns(li), { indent: 18, bullet: ct === 'ul' ? '•' : `${n++}.`, spacing: 4 }); }
          else drawParagraph(inlineRuns(child), {});
        }
      } else {
        drawParagraph(inlineRuns(el), {});
      }
    }
  }
  if (!blocks.length) drawParagraph([{ text: '(No readable content found.)', italic: true }], {});
  return doc;
}
