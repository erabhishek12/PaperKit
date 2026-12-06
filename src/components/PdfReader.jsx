import { useEffect, useRef, useState } from 'react';
import { loadPdfJs } from '../lib/pdfjs';
import { Icon } from './Icons';

// Standalone PDF reader: page navigation + zoom, fully local.
export default function PdfReader({ file }) {
  const [pdf, setPdf] = useState(null);
  const [pageNum, setPageNum] = useState(1);
  const [total, setTotal] = useState(0);
  const [scale, setScale] = useState(1.2);
  const [baseWidth, setBaseWidth] = useState(595);
  const [error, setError] = useState(null);
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const taskRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    let doc;
    setPdf(null); setError(null); setPageNum(1);
    if (!file) return;
    (async () => {
      try {
        doc = await loadPdfJs(await file.arrayBuffer());
        if (cancelled) { doc.destroy(); return; }
        setPdf(doc);
        setTotal(doc.numPages);
        const first = await doc.getPage(1);
        const vp = first.getViewport({ scale: 1 });
        setBaseWidth(vp.width);
        const wrapW = wrapRef.current?.clientWidth || 700;
        setScale(Math.min(2.5, Math.max(0.5, (wrapW - 24) / vp.width)));
      } catch (e) {
        if (!cancelled) setError(e?.message?.includes('password') ? 'This PDF is password-protected — unlock it first.' : (e?.message || 'Could not open this PDF.'));
      }
    })();
    return () => { cancelled = true; doc?.destroy(); };
  }, [file]);

  useEffect(() => {
    if (!pdf) return;
    let cancelled = false;
    (async () => {
      try {
        const page = await pdf.getPage(pageNum);
        if (cancelled) return;
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const ctx = canvas.getContext('2d', { alpha: false });
        taskRef.current?.cancel();
        const task = page.render({ canvasContext: ctx, viewport });
        taskRef.current = task;
        await task.promise;
      } catch (e) {
        if (e?.name !== 'RenderingCancelledException' && !cancelled) setError(e?.message || 'Render failed.');
      }
    })();
    return () => { cancelled = true; taskRef.current?.cancel(); };
  }, [pdf, pageNum, scale]);

  if (!file) return null;
  const fit = () => {
    const wrapW = wrapRef.current?.clientWidth || 700;
    setScale(Math.min(3, Math.max(0.4, (wrapW - 24) / baseWidth)));
  };

  return (
    <div className="reader">
      <div className="reader__bar">
        <button className="iconbtn" onClick={() => setPageNum((p) => Math.max(1, p - 1))} disabled={pageNum <= 1} aria-label="Previous page"><Icon name="left" size={18} /></button>
        <span className="reader__page">
          <input
            type="number" min={1} max={total} value={pageNum}
            onChange={(e) => setPageNum(Math.min(total, Math.max(1, parseInt(e.target.value, 10) || 1)))}
            aria-label="Page number"
          />
          <span>/ {total}</span>
        </span>
        <button className="iconbtn" onClick={() => setPageNum((p) => Math.min(total, p + 1))} disabled={pageNum >= total} aria-label="Next page"><Icon name="right" size={18} /></button>
        <span className="reader__sep" />
        <button className="iconbtn" onClick={() => setScale((s) => Math.max(0.4, s - 0.2))} aria-label="Zoom out">−</button>
        <span className="reader__zoom">{Math.round(scale * 100)}%</span>
        <button className="iconbtn" onClick={() => setScale((s) => Math.min(3, s + 0.2))} aria-label="Zoom in">+</button>
        <button className="btn btn--small btn--ghost" onClick={fit}>Fit</button>
      </div>
      {error && <p className="errorbox">{error}</p>}
      <div className="reader__stage" ref={wrapRef}>
        <canvas ref={canvasRef} className="reader__canvas" />
      </div>
    </div>
  );
}
