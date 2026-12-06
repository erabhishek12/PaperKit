import { useEffect, useRef, useState } from 'react';
import { loadPdfJs, renderPage } from '../lib/pdfjs';
import { Icon } from './Icons';

const FIELD_SIZES = { text: [200, 26], checkbox: [18, 18], dropdown: [200, 26] };

// Click-on-page placement of AcroForm fields.
export default function FormBuilder({ file, value = [], onChange }) {
  const [pageNum, setPageNum] = useState(1);
  const [total, setTotal] = useState(0);
  const [img, setImg] = useState(null);
  const [pageDims, setPageDims] = useState([595, 842]);
  const [type, setType] = useState('text');
  const [error, setError] = useState(null);
  const pdfRef = useRef(null);
  const imgRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    setImg(null); setError(null); setPageNum(1); onChange([]);
    if (!file) return;
    (async () => {
      try {
        const pdf = await loadPdfJs(await file.arrayBuffer());
        if (cancelled) { pdf.destroy(); return; }
        pdfRef.current = pdf;
        setTotal(pdf.numPages);
      } catch (e) {
        if (!cancelled) setError(e?.message?.includes('password') ? 'Password-protected PDF — unlock it first.' : (e?.message || 'Could not read this PDF.'));
      }
    })();
    return () => { cancelled = true; pdfRef.current?.destroy(); pdfRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  useEffect(() => {
    let cancelled = false;
    const pdf = pdfRef.current;
    if (!pdf || !total) return;
    (async () => {
      try {
        const page = await pdf.getPage(pageNum);
        const vp = page.getViewport({ scale: 1 });
        if (cancelled) return;
        setPageDims([vp.width, vp.height]);
        const canvas = await renderPage(page, Math.min(640 / vp.width, 2));
        if (cancelled) return;
        setImg(canvas.toDataURL('image/jpeg', 0.8));
        canvas.width = canvas.height = 0;
      } catch (e) {
        if (!cancelled) setError(e?.message || 'Could not render page.');
      }
    })();
    return () => { cancelled = true; };
  }, [pageNum, total]);

  const place = (e) => {
    if (!img || !imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const fx = (e.clientX - rect.left) / rect.width;   // 0..1 across page
    const fy = (e.clientY - rect.top) / rect.height;   // 0..1 down page
    const [w, h] = FIELD_SIZES[type];
    const x = fx * pageDims[0];
    const y = pageDims[1] - fy * pageDims[1] - h; // PDF bottom-left origin
    const field = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type, page: pageNum,
      x: Math.max(0, Math.min(x, pageDims[0] - w)),
      y: Math.max(0, y),
      w, h,
      name: `${type}_${value.length + 1}`,
      choices: type === 'dropdown' ? 'Option 1, Option 2, Option 3' : '',
    };
    onChange([...value, field]);
  };

  const remove = (id) => onChange(value.filter((f) => f.id !== id));
  const rename = (id, name) => onChange(value.map((f) => (f.id === id ? { ...f, name } : f)));

  if (!file) return null;
  const dispScale = imgRef.current ? imgRef.current.getBoundingClientRect().width / pageDims[0] : 1;

  return (
    <div className="formbuilder">
      <div className="formbuilder__bar">
        <div className="chips">
          {[['text', 'Text field'], ['checkbox', 'Checkbox'], ['dropdown', 'Dropdown']].map(([v, label]) => (
            <button key={v} className={`chip ${type === v ? 'chip--on' : ''}`} onClick={() => setType(v)}>{label}</button>
          ))}
        </div>
        <span className="reader__page">
          <button className="iconbtn" onClick={() => setPageNum((p) => Math.max(1, p - 1))} disabled={pageNum <= 1} aria-label="Previous page"><Icon name="left" size={16} /></button>
          <span>Page {pageNum} / {total}</span>
          <button className="iconbtn" onClick={() => setPageNum((p) => Math.min(total, p + 1))} disabled={pageNum >= total} aria-label="Next page"><Icon name="right" size={16} /></button>
        </span>
      </div>
      <p className="tip">Tap anywhere on the page to place a <strong>{type}</strong> field there.</p>
      {error && <p className="errorbox">{error}</p>}
      <div className="formbuilder__stage">
        {img ? (
          <div className="formbuilder__page" onClick={place} role="button" tabIndex={0} aria-label="Place a field">
            <img ref={imgRef} src={img} alt={`Page ${pageNum}`} draggable={false} />
            {value.filter((f) => f.page === pageNum).map((f) => (
              <span
                key={f.id}
                className={`formbuilder__marker formbuilder__marker--${f.type}`}
                style={{
                  left: `${(f.x / pageDims[0]) * 100}%`,
                  top: `${((pageDims[1] - f.y - f.h) / pageDims[1]) * 100}%`,
                  width: `${(f.w / pageDims[0]) * 100}%`,
                  height: `${(f.h / pageDims[1]) * 100}%`,
                }}
                title={f.name}
              />
            ))}
          </div>
        ) : <p className="empty">Rendering page…</p>}
      </div>
      {value.length > 0 && (
        <ul className="filelist">
          {value.map((f) => (
            <li key={f.id} className="filelist__item">
              <Icon name={f.type === 'checkbox' ? 'check' : f.type === 'dropdown' ? 'header' : 'text'} size={18} className="filelist__icon" />
              <input className="formbuilder__name" value={f.name} onChange={(e) => rename(f.id, e.target.value)} aria-label="Field name" />
              <span className="filelist__size">p{f.page} · {f.type}</span>
              <button className="iconbtn" onClick={() => remove(f.id)} aria-label={`Remove ${f.name}`}><Icon name="x" size={16} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
