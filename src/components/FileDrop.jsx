import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icons';
import { formatBytes } from '../lib/ranges';
import { useReorder, spliceMove } from '../lib/useReorder';

// Small preview tile: real image thumbnail for pictures, typed tile otherwise.
function FileThumb({ file }) {
  const [url, setUrl] = useState(null);
  const isImage = /^image\//.test(file.type);
  useEffect(() => {
    if (!isImage) return undefined;
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file, isImage]);
  if (isImage && url) {
    return <img className="filelist__thumb" src={url} alt="" draggable={false} />;
  }
  const ext = (file.name.split('.').pop() || '').slice(0, 4).toUpperCase();
  return (
    <span className={`filelist__thumb filelist__thumb--doc ${isImage ? '' : 'filelist__thumb--pdf'}`}>
      <Icon name={isImage ? 'image' : 'file'} size={18} />
      {ext && <em>{ext}</em>}
    </span>
  );
}

export default function FileDrop({ accept, multiple, files, setFiles, label }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const addFiles = (list) => {
    const incoming = Array.from(list || []);
    if (!incoming.length) return;
    setFiles((prev) => (multiple ? [...prev, ...incoming] : incoming.slice(0, 1)));
  };

  const move = (index, dir) => {
    setFiles((prev) => {
      const j = index + dir;
      if (j < 0 || j >= prev.length) return prev;
      return spliceMove(prev, index, j);
    });
  };

  const ro = useReorder({
    count: files.length,
    axis: 'y',
    move: (from, to) => setFiles((prev) => spliceMove(prev, from, to)),
  });

  const reorderable = multiple && files.length > 1;

  return (
    <div>
      <div
        className={`dropzone ${dragOver ? 'dropzone--over' : ''}`}
        role="button" tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
      >
        <Icon name="plus" size={28} />
        <p className="dropzone__title">{label || (multiple ? 'Drop files here or tap to choose' : 'Drop a file here or tap to choose')}</p>
        <p className="dropzone__hint">{accept?.includes('image') ? 'JPG, PNG, WebP…' : 'PDF files'} · stays on your device</p>
        <input
          ref={inputRef} type="file" accept={accept} multiple={multiple} hidden
          onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
        />
      </div>

      {files.length > 0 && (
        <>
          {reorderable && (
            <p className="filelist__tip"><Icon name="grip" size={13} /> Drag the handle to set the order — top to bottom.</p>
          )}
          <ul className={`filelist ${ro.dragging ? 'filelist--dragging' : ''}`}>
            {files.map((f, i) => (
              <li
                key={`${f.name}-${i}`}
                ref={ro.register(i)}
                style={ro.itemStyle(i)}
                className={`filelist__item ${ro.itemClass(i)}`}
              >
                {reorderable && (
                  <span className="grip" {...ro.handleProps(i)} role="button" aria-label={`Drag to reorder ${f.name}`} tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp') { e.preventDefault(); move(i, -1); }
                      if (e.key === 'ArrowDown') { e.preventDefault(); move(i, 1); }
                    }}
                  >
                    <Icon name="grip" size={16} />
                  </span>
                )}
                <span className="filelist__pos">{i + 1}</span>
                <FileThumb file={f} />
                <span className="filelist__name" title={f.name}>{f.name}</span>
                <span className="filelist__size">{formatBytes(f.size)}</span>
                {reorderable && (
                  <span className="filelist__order">
                    <button className="iconbtn" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><Icon name="up" size={15} /></button>
                    <button className="iconbtn" onClick={() => move(i, 1)} disabled={i === files.length - 1} aria-label="Move down"><Icon name="down" size={15} /></button>
                  </span>
                )}
                <button className="iconbtn" onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`}>
                  <Icon name="x" size={16} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
