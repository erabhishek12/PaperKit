import { useEffect, useState } from 'react';
import { Icon } from './Icons';
import { formatBytes } from '../lib/ranges';
import { isNative, saveFile, openFile, shareFile } from '../lib/fileio';
import { toast } from '../lib/toast';
import Lottie from './Lottie';
import { STATE_ANIM } from '../lib/animations';

export default function ResultList({ results, summary, onReset }) {
  const native = isNative();
  // Create object URLs inside the effect so React StrictMode's setup/cleanup/setup
  // cycle doesn't leave us holding revoked URLs. (Web preview/download only.)
  const [urls, setUrls] = useState([]);
  const [busy, setBusy] = useState(null); // index of the item being saved/opened
  useEffect(() => {
    const u = results.map((r) => URL.createObjectURL(r.blob));
    setUrls(u);
    return () => u.forEach((x) => URL.revokeObjectURL(x));
  }, [results]);

  const act = async (fn, r, i) => {
    setBusy(i);
    try {
      const res = await fn(r.blob, r.name, r.mime);
      if (res && !res.ok) toast(res.message || 'Something went wrong.', 'error');
      else if (res?.message) toast(res.message, 'success');
    } catch (e) {
      toast(e?.message || 'Something went wrong.', 'error');
    } finally {
      setBusy(null);
    }
  };

  const downloadAll = async () => {
    if (native) {
      let ok = 0;
      for (let i = 0; i < results.length; i++) {
        setBusy(i);
        const res = await saveFile(results[i].blob, results[i].name).catch(() => ({ ok: false }));
        if (res.ok) ok++;
      }
      setBusy(null);
      toast(`${ok} of ${results.length} files saved to Documents/PaperKit.`, ok ? 'success' : 'error');
      return;
    }
    results.forEach((r, i) => {
      setTimeout(() => {
        const a = document.createElement('a');
        a.href = urls[i];
        a.download = r.name;
        a.click();
      }, i * 350);
    });
  };

  return (
    <div className="results">
      <div className="results__head">
        <Lottie src={STATE_ANIM.success} size={76} loop={false} className="results__anim" />
        <div className="results__headtext">
          <span className="results__badge"><Icon name="check" size={16} /> Done</span>
          {summary && <p className="results__summary">{summary}</p>}
        </div>
      </div>
      <ul className="results__list">
        {results.map((r, i) => (
          <li key={r.name + i} className="results__item">
            <Icon name="file" size={20} className="filelist__icon" />
            <span className="filelist__name" title={r.name}>{r.name}</span>
            <span className="filelist__size">{formatBytes(r.blob.size)}</span>

            {native ? (
              <>
                <button className="iconbtn" disabled={busy === i} onClick={() => act(openFile, r, i)} aria-label={`Open ${r.name}`}>
                  <Icon name="eye" size={18} />
                </button>
                <button className="iconbtn" disabled={busy === i} onClick={() => act(shareFile, r, i)} aria-label={`Share ${r.name}`}>
                  <Icon name="share" size={18} />
                </button>
                <button className="btn btn--small" disabled={busy === i} onClick={() => act(saveFile, r, i)}>
                  <Icon name="download" size={16} /> {busy === i ? 'Working…' : 'Save'}
                </button>
              </>
            ) : (
              <>
                {(r.mime === 'application/pdf' || r.mime?.startsWith('image/')) && (
                  <a className="iconbtn" href={urls[i]} target="_blank" rel="noreferrer" aria-label={`Preview ${r.name}`}><Icon name="eye" size={18} /></a>
                )}
                <a className="btn btn--small" href={urls[i]} download={r.name}>
                  <Icon name="download" size={16} /> Save
                </a>
              </>
            )}
          </li>
        ))}
      </ul>
      <div className="results__actions">
        {results.length > 1 && (
          <button className="btn" onClick={downloadAll} disabled={busy !== null}><Icon name="download" size={18} /> Save all ({results.length})</button>
        )}
        <button className="btn btn--ghost" onClick={onReset}>Start over</button>
      </div>
    </div>
  );
}
