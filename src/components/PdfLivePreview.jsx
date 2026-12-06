import { useEffect, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { loadPdfJs, renderPage } from '../lib/pdfjs';
import { formatBytes } from '../lib/ranges';
import { Icon } from './Icons';
import Lottie from './Lottie';
import { STATE_ANIM } from '../lib/animations';

const isPdf = (f) => /\.pdf$/i.test(f.name) || f.type === 'application/pdf';

// Trim each input PDF to its first 2 pages so previews stay fast on big files.
async function makePreviewFiles(files) {
  const out = [];
  for (const f of files.slice(0, 3)) {
    if (!isPdf(f)) { out.push(f); continue; }
    try {
      const src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
      const total = src.getPageCount();
      if (total <= 2) { out.push(f); continue; }
      const small = await PDFDocument.create();
      const pages = await small.copyPages(src, [0, 1]);
      pages.forEach((p) => small.addPage(p));
      const bytes = await small.save();
      out.push(new File([bytes], f.name, { type: 'application/pdf' }));
    } catch { out.push(f); }
  }
  return out;
}

export default function PdfLivePreview({ tool, files, options, selected, order }) {
  const [preview, setPreview] = useState(null); // {url,pages,size}
  const [working, setWorking] = useState(false);
  const [hint, setHint] = useState(null);
  const jobRef = useRef(0);

  const enoughFiles = tool.noInput || files.length >= (tool.minFiles || 1);

  useEffect(() => {
    if (!enoughFiles) { setPreview(null); setHint(null); return; }
    const job = ++jobRef.current;
    setWorking(true);
    const t = setTimeout(async () => {
      let pdf = null;
      try {
        const previewFiles = tool.noInput ? [] : await makePreviewFiles(files);
        if (job !== jobRef.current) return;
        const out = await tool.run({
          files: previewFiles, options,
          pages: selected || [], order: order || [],
          pageCount: undefined,
          onProgress: () => {},
        });
        if (job !== jobRef.current) return;
        const blob = out.results?.[0]?.blob;
        if (!blob || !/pdf/i.test(out.results[0].mime || 'application/pdf')) {
          setHint('This tool’s output is shown after you run it.');
          setPreview(null); setWorking(false); return;
        }
        pdf = await loadPdfJs(await blob.arrayBuffer());
        const page = await pdf.getPage(1);
        const base = page.getViewport({ scale: 1 });
        const canvas = await renderPage(page, Math.min(1.4, 760 / base.width));
        if (job !== jobRef.current) { canvas.width = canvas.height = 0; return; }
        setPreview({ url: canvas.toDataURL('image/jpeg', 0.82), pages: pdf.numPages, size: blob.size });
        setHint(null);
        canvas.width = canvas.height = 0;
      } catch (e) {
        if (job === jobRef.current) { setHint(e?.message || 'Adjust the options to see a preview.'); setPreview(null); }
      } finally {
        pdf?.destroy?.();
        if (job === jobRef.current) setWorking(false);
      }
    }, 550);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files, options, selected, order, enoughFiles]);

  if (!enoughFiles) return null;

  return (
    <div className="studio">
      <div className="studio__head">
        <span className="studio__label"><Icon name="eye" size={15} /> Live preview</span>
        {working && <span className="studio__working"><Lottie src={STATE_ANIM.process} size={22} /> updating…</span>}
        {preview && !working && (
          <span className="studio__meta">page 1 of {preview.pages} · ~{formatBytes(preview.size)}</span>
        )}
      </div>
      {hint && !preview && <p className="tip tip--soft">{hint}</p>}
      <div className="studio__stage studio__stage--pdf">
        {preview ? <img src={preview.url} alt="Live PDF preview" /> : (
          <div className="studio__loading"><span className="spinner" /> {working ? 'Rendering preview…' : 'Waiting for input…'}</div>
        )}
      </div>
      {!tool.noInput && files[0] && isPdf(files[0]) && (
        <p className="tip tip--soft">Preview uses the first pages for speed — the final run processes the whole document.</p>
      )}
    </div>
  );
}
