import { useEffect, useRef, useState, useCallback } from 'react';
import { loadCanvas, resizeCanvas, encode, encodeTargetKB } from '../lib/image-engine';
import { formatBytes } from '../lib/ranges';
import { Icon } from './Icons';
import Lottie from './Lottie';
import { STATE_ANIM } from '../lib/animations';

function aspectRatio(options) {
  const a = options.aspect;
  if (!a || a === 'free') return null;
  const [w, h] = a.split(':').map(Number);
  return w && h ? w / h : null;
}
function defaultCrop(srcW, srcH, ratio) {
  if (!ratio) return { x: 0, y: 0, w: 1, h: 1 };
  const imgRatio = srcW / srcH;
  let w, h;
  if (imgRatio > ratio) { h = 1; w = ratio / imgRatio; } else { w = 1; h = imgRatio / ratio; }
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}

// Draggable / resizable crop box over the source image.
function CropOverlay({ srcUrl, crop, ratio, onChange }) {
  const wrapRef = useRef(null);
  const drag = useRef(null);

  const start = (e, mode) => {
    e.preventDefault(); e.stopPropagation();
    const rect = wrapRef.current.getBoundingClientRect();
    drag.current = { mode, startX: e.clientX, startY: e.clientY, crop: { ...crop }, rect };
    e.target.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    const d = drag.current; if (!d) return;
    const dx = (e.clientX - d.startX) / d.rect.width;
    const dy = (e.clientY - d.startY) / d.rect.height;
    let { x, y, w, h } = d.crop;
    if (d.mode === 'move') {
      x = Math.min(Math.max(0, x + dx), 1 - w);
      y = Math.min(Math.max(0, y + dy), 1 - h);
    } else {
      w = Math.min(Math.max(0.05, w + dx), 1 - x);
      h = Math.min(Math.max(0.05, h + dy), 1 - y);
      if (ratio) {
        // Lock aspect using the display box pixel ratio.
        const pxW = w * d.rect.width, pxH = pxW / ratio;
        h = Math.min(pxH / d.rect.height, 1 - y);
        w = (h * d.rect.height * ratio) / d.rect.width;
      }
    }
    onChange({ x, y, w, h });
  };
  const end = () => { drag.current = null; };

  if (!crop) return null;
  const pct = (v) => `${v * 100}%`;
  return (
    <div className="cropwrap" ref={wrapRef} onPointerMove={move} onPointerUp={end} onPointerLeave={end}>
      <img src={srcUrl} alt="Source" draggable={false} />
      <div className="cropshade" />
      <div
        className="cropbox"
        style={{ left: pct(crop.x), top: pct(crop.y), width: pct(crop.w), height: pct(crop.h) }}
        onPointerDown={(e) => start(e, 'move')}
      >
        <span className="cropbox__grid" />
        <span className="cropbox__handle" onPointerDown={(e) => start(e, 'resize')} aria-label="Resize crop" />
      </div>
    </div>
  );
}

export default function ImageStudio({ tool, files, options, setOpt }) {
  const [srcCanvases, setSrcCanvases] = useState(null);
  const [srcUrl, setSrcUrl] = useState(null);
  const [preview, setPreview] = useState(null); // {url,size,width,height}
  const [working, setWorking] = useState(false);
  const [error, setError] = useState(null);
  const jobRef = useRef(0);
  const prevUrl = useRef(null);

  // Load source canvases when files change.
  useEffect(() => {
    let cancelled = false;
    setSrcCanvases(null); setPreview(null); setError(null);
    if (!files?.length) { setSrcUrl(null); return; }
    (async () => {
      try {
        const cs = [];
        for (const f of files) cs.push(await loadCanvas(f));
        if (cancelled) return;
        setSrcCanvases(cs);
        const disp = resizeCanvas(cs[0], Math.min(cs[0].width, 900), cs[0].height * (Math.min(cs[0].width, 900) / cs[0].width));
        setSrcUrl(disp.toDataURL('image/jpeg', 0.85));
      } catch (e) { if (!cancelled) setError(e?.message || 'Could not read image.'); }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files]);

  // Initialize / re-initialize the crop box when the source loads OR the aspect
  // changes. Keying on both avoids a race where the aspect was picked before the
  // image finished loading (which previously left the crop at full-frame).
  useEffect(() => {
    if (tool.interactiveCrop && srcCanvases?.length) {
      setOpt('crop', defaultCrop(srcCanvases[0].width, srcCanvases[0].height, aspectRatio(options)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [srcCanvases, options.aspect]);

  // Live preview: re-run the tool's process whenever options change.
  useEffect(() => {
    if (!srcCanvases?.length || !tool.process) return;
    const job = ++jobRef.current;
    setWorking(true);
    const t = setTimeout(async () => {
      try {
        const workingCs = tool.sizeAware ? srcCanvases : srcCanvases.map((c) => {
          const s = Math.min(1, 800 / Math.max(c.width, c.height));
          return s < 1 ? resizeCanvas(c, c.width * s, c.height * s) : c;
        });
        const descriptors = await tool.process({ canvases: workingCs, options });
        if (job !== jobRef.current) return;
        const d = descriptors[0];
        const blob = d.targetKB ? (await encodeTargetKB(d.canvas, d.mime || 'image/jpeg', d.targetKB)).blob : await encode(d.canvas, d.mime || 'image/jpeg', d.quality ?? 0.92);
        if (job !== jobRef.current) return;
        if (prevUrl.current) URL.revokeObjectURL(prevUrl.current);
        const url = URL.createObjectURL(blob);
        prevUrl.current = url;
        setPreview({ url, size: blob.size, width: d.canvas.width, height: d.canvas.height, count: descriptors.length });
        setError(null);
      } catch (e) { if (job === jobRef.current) setError(e?.message || 'Preview failed.'); }
      finally { if (job === jobRef.current) setWorking(false); }
    }, 280);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [srcCanvases, options]);

  useEffect(() => () => { if (prevUrl.current) URL.revokeObjectURL(prevUrl.current); }, []);

  const onCrop = useCallback((c) => setOpt('crop', c), [setOpt]);

  if (!files?.length) return null;
  const origSize = files.reduce((s, f) => s + f.size, 0);

  return (
    <div className="studio">
      <div className="studio__head">
        <span className="studio__label"><Icon name="eye" size={15} /> Live preview</span>
        {working && <span className="studio__working"><Lottie src={STATE_ANIM.process} size={22} /> updating…</span>}
        {preview && !working && (
          <span className="studio__meta">
            {preview.width}×{preview.height}px · <strong>{formatBytes(preview.size)}</strong>
            {preview.size < origSize && <span className="studio__save"> −{Math.round((1 - preview.size / origSize) * 100)}%</span>}
            {preview.count > 1 && ` · ${preview.count} files`}
          </span>
        )}
      </div>
      {error && <p className="errorbox">{error}</p>}
      {tool.interactiveCrop && srcUrl ? (
        <>
          <CropOverlay srcUrl={srcUrl} crop={options.crop} ratio={aspectRatio(options)} onChange={onCrop} />
          <p className="tip">Drag the box to move it, drag the corner to resize. The result below updates live.</p>
        </>
      ) : null}
      <div className="studio__stage">
        {preview ? (
          <img src={preview.url} alt="Output preview" className={tool.interactiveCrop ? 'studio__thumb' : ''} />
        ) : srcUrl ? (
          <img src={srcUrl} alt="Preview" />
        ) : (
          <div className="studio__loading"><span className="spinner" /> Loading image…</div>
        )}
      </div>
    </div>
  );
}
