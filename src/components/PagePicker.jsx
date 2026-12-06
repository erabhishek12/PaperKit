import { useEffect, useRef, useState } from 'react';
import { loadPdfJs, renderPage } from '../lib/pdfjs';
import { Icon } from './Icons';
import { useReorder, spliceMove } from '../lib/useReorder';

// Visual page picker: 'select' toggles pages, 'order' rearranges them.
export default function PagePicker({ file, mode, selected, setSelected, order, setOrder }) {
  const [thumbs, setThumbs] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const cancelRef = useRef(0);

  useEffect(() => {
    const job = ++cancelRef.current;
    setThumbs([]); setError(null);
    setSelected?.([]);
    setOrder?.([]);
    if (!file) return;
    let pdf;
    (async () => {
      setLoading(true);
      try {
        pdf = await loadPdfJs(await file.arrayBuffer());
        const total = pdf.numPages;
        setOrder?.(Array.from({ length: total }, (_, i) => i));
        const rendered = [];
        for (let n = 1; n <= total; n++) {
          if (cancelRef.current !== job) return;
          const page = await pdf.getPage(n);
          const vp = page.getViewport({ scale: 1 });
          const canvas = await renderPage(page, Math.min(160 / vp.width, 2));
          rendered.push(canvas.toDataURL('image/jpeg', 0.75));
          canvas.width = canvas.height = 0;
          if (cancelRef.current !== job) return;
          setThumbs([...rendered]);
        }
      } catch (e) {
        if (cancelRef.current === job) setError(e?.message?.includes('password') ? 'This PDF is password-protected.' : (e?.message || 'Could not read this PDF.'));
      } finally {
        setLoading(false);
        pdf?.destroy();
      }
    })();
    return () => { cancelRef.current++; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  const ro = useReorder({
    count: order.length,
    axis: 'grid',
    move: (from, to) => setOrder?.((prev) => spliceMove(prev, from, to)),
  });

  if (!file) return null;

  const toggle = (i) => {
    setSelected((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));
  };

  const movePage = (pos, dir) => {
    setOrder((prev) => {
      const j = pos + dir;
      if (j < 0 || j >= prev.length) return prev;
      return spliceMove(prev, pos, j);
    });
  };

  const indices = mode === 'order' ? order : thumbs.map((_, i) => i);

  return (
    <div className="pagepicker">
      <div className="pagepicker__bar">
        <span className="pagepicker__count">
          {loading ? 'Rendering pages…' : `${thumbs.length} page${thumbs.length === 1 ? '' : 's'}`}
          {mode === 'select' && selected.length > 0 && ` · ${selected.length} selected`}
        </span>
        {mode === 'select' && thumbs.length > 0 && (
          <span className="pagepicker__actions">
            <button className="linkbtn" onClick={() => setSelected(thumbs.map((_, i) => i))}>Select all</button>
            <button className="linkbtn" onClick={() => setSelected([])}>Clear</button>
          </span>
        )}
      </div>
      {error && <p className="errorbox">{error}</p>}
      {mode === 'order' && indices.length > 1 && (
        <p className="filelist__tip"><Icon name="grip" size={13} /> Drag a page by its handle to reorder — or use the arrows.</p>
      )}
      <div className={`pagepicker__grid ${ro.dragging ? 'pagepicker__grid--dragging' : ''}`}>
        {indices.map((pageIdx, pos) => (
          <div
            key={pageIdx}
            ref={mode === 'order' ? ro.register(pos) : undefined}
            style={mode === 'order' ? ro.itemStyle(pos) : undefined}
            className={`thumb ${mode === 'select' && selected.includes(pageIdx) ? 'thumb--on' : ''} ${mode === 'order' ? ro.itemClass(pos) : ''}`}
            onClick={mode === 'select' ? () => toggle(pageIdx) : undefined}
            role={mode === 'select' ? 'checkbox' : undefined}
            aria-checked={mode === 'select' ? selected.includes(pageIdx) : undefined}
            tabIndex={mode === 'select' ? 0 : undefined}
            onKeyDown={mode === 'select' ? (e) => (e.key === 'Enter' || e.key === ' ') && toggle(pageIdx) : undefined}
          >
            {thumbs[pageIdx]
              ? <img src={thumbs[pageIdx]} alt={`Page ${pageIdx + 1}`} draggable={false} />
              : <div className="thumb__placeholder" />}
            <span className="thumb__num">{pageIdx + 1}</span>
            {mode === 'select' && selected.includes(pageIdx) && <span className="thumb__check"><Icon name="check" size={14} /></span>}
            {mode === 'order' && (
              <>
                <span className="thumb__grip grip" {...ro.handleProps(pos)} role="button" aria-label={`Drag page ${pageIdx + 1} to reorder`} tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); movePage(pos, -1); }
                    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); movePage(pos, 1); }
                  }}
                >
                  <Icon name="grip" size={15} />
                </span>
                <span className="thumb__pos">{pos + 1}</span>
                <span className="thumb__move">
                  <button className="iconbtn" onClick={(e) => { e.stopPropagation(); movePage(pos, -1); }} disabled={pos === 0} aria-label="Move earlier"><Icon name="left" size={14} /></button>
                  <button className="iconbtn" onClick={(e) => { e.stopPropagation(); movePage(pos, 1); }} disabled={pos === indices.length - 1} aria-label="Move later"><Icon name="right" size={14} /></button>
                </span>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
