import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TOOLS } from '../lib/toolRegistry';
import { getToolUsage, sortByUsage } from '../lib/history';
import { Icon } from './Icons';
import ToolIcon from './ToolIcon';

// App-style search sheet opened from the top bar. Searches all 99 tools,
// shows the most-used ones first, and is fully keyboard navigable.
export default function ToolSearch({ open, onClose }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setQ(''); setActive(0);
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  const results = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) {
      const usage = getToolUsage();
      const used = sortByUsage(TOOLS.filter((t) => usage[t.id]));
      return (used.length ? used : sortByUsage(TOOLS)).slice(0, 8);
    }
    const matches = TOOLS.filter((t) =>
      t.name.toLowerCase().includes(query) || (t.tagline || '').toLowerCase().includes(query) || t.id.includes(query)
    );
    return sortByUsage(matches).slice(0, 12);
  }, [q, open]);

  useEffect(() => { setActive(0); }, [q]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!open) return null;

  const go = (t) => { onClose(); navigate(`/tool/${t.id}`); };

  const onKey = (e) => {
    if (e.key === 'Escape') onClose();
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    if (e.key === 'Enter' && results[active]) go(results[active]);
  };

  const usage = getToolUsage();
  const heading = q.trim() ? `${results.length} result${results.length === 1 ? '' : 's'}` : (Object.keys(usage).length ? 'Most used' : 'Popular tools');

  return (
    <div className="searchsheet" role="dialog" aria-modal="true" aria-label="Search tools" onClick={onClose}>
      <div className="searchsheet__panel glass" onClick={(e) => e.stopPropagation()}>
        <div className="searchsheet__input">
          <Icon name="search" size={19} />
          <input
            ref={inputRef} type="search" placeholder="Search all 99 tools…"
            value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey}
            aria-label="Search all tools"
          />
          <button className="iconbtn" onClick={onClose} aria-label="Close search"><Icon name="x" size={18} /></button>
        </div>
        <p className="searchsheet__heading">{heading}</p>
        <div className="searchsheet__list" ref={listRef}>
          {results.map((t, i) => (
            <button
              key={t.id} data-i={i}
              className={`searchsheet__item ${i === active ? 'searchsheet__item--on' : ''}`}
              onClick={() => go(t)} onMouseEnter={() => setActive(i)}
            >
              <ToolIcon tool={t} size={34} />
              <span className="searchsheet__text">
                <strong>{t.name}</strong>
                <small>{t.tagline}</small>
              </span>
              <span className={`searchsheet__kind searchsheet__kind--${t.kind}`}>{t.kind === 'pdf' ? 'PDF' : t.kind === 'image' ? 'Image' : 'Daily'}</span>
              {usage[t.id] > 0 && <span className="searchsheet__uses"><Icon name="flame" size={12} /> {usage[t.id]}</span>}
            </button>
          ))}
          {results.length === 0 && <p className="empty">Nothing matches “{q}”.</p>}
        </div>
        <p className="searchsheet__foot">↑↓ to move · Enter to open · Esc to close</p>
      </div>
    </div>
  );
}
