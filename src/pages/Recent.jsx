import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listRecords, deleteRecord, clearRecords } from '../lib/history';
import { formatBytes } from '../lib/ranges';
import { Icon } from '../components/Icons';
import ToolIcon from '../components/ToolIcon';
import { getTool } from '../lib/toolRegistry';
import { isNative, saveFile, openFile, shareFile } from '../lib/fileio';
import { toast } from '../lib/toast';

export default function Recent() {
  const [records, setRecords] = useState(null);

  const refresh = () => listRecords().then(setRecords).catch(() => setRecords([]));
  useEffect(() => {
    refresh();
    const on = () => refresh();
    window.addEventListener('paperkit:history', on);
    return () => window.removeEventListener('paperkit:history', on);
  }, []);

  const run = async (fn, r) => {
    try {
      const res = await fn(r.blob, r.name, r.mime);
      if (res && !res.ok) toast(res.message || 'Something went wrong.', 'error');
      else if (res?.message) toast(res.message, 'success');
    } catch (e) {
      toast(e?.message || 'Something went wrong.', 'error');
    }
  };

  return (
    <div className="page">
      <header className="page__head">
        <div>
          <h2 className="page__title">Recent files</h2>
          <p className="page__sub">Outputs are kept only on this device.</p>
        </div>
        {records?.length > 0 && (
          <button className="btn btn--ghost btn--small" onClick={() => clearRecords()}>
            <Icon name="trash" size={16} /> Clear all
          </button>
        )}
      </header>

      {records === null && <p className="empty">Loading…</p>}
      {records?.length === 0 && (
        <div className="empty empty--big">
          <Icon name="clock" size={40} />
          <p>Nothing here yet. Results from your tools will appear here.</p>
          <Link className="btn" to="/">Browse tools</Link>
        </div>
      )}

      {records?.length > 0 && (
        <ul className="filelist">
          {records.map((r) => (
            <li key={r.id} className="filelist__item">
              {getTool(r.toolId)
                ? <ToolIcon tool={getTool(r.toolId)} size={30} radius={8} className="filelist__icon" />
                : <Icon name="file" size={20} className="filelist__icon" />}
              <span className="filelist__name" title={r.name}>
                {r.name}
                <span className="filelist__meta">{new Date(r.createdAt).toLocaleString()} · {formatBytes(r.size)}</span>
              </span>
              <button className="iconbtn" onClick={() => run(openFile, r)} aria-label={`Open ${r.name}`}><Icon name="eye" size={18} /></button>
              <button className="iconbtn" onClick={() => run(shareFile, r)} aria-label={`Share ${r.name}`}><Icon name="share" size={18} /></button>
              <button className="iconbtn" onClick={() => run(saveFile, r)} aria-label={`Save ${r.name}`}><Icon name="download" size={18} /></button>
              <button className="iconbtn" onClick={() => deleteRecord(r.id)} aria-label={`Delete ${r.name}`}><Icon name="trash" size={18} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
