import { useEffect, useState } from 'react';
import { Icon } from '../Icons';

const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };

export default function LocalList({ tool }) {
  const isNotes = tool.listKind === 'notes';
  const storeKey = `paperkit:daily:${tool.id}`;
  const [items, setItems] = useState(() => load(storeKey, []));
  const [text, setText] = useState('');

  useEffect(() => { try { localStorage.setItem(storeKey, JSON.stringify(items)); } catch {} }, [items, storeKey]);

  const add = () => {
    const t = text.trim(); if (!t) return;
    setItems((l) => [{ id: Date.now() + '' + rand(), text: t, done: false, ts: Date.now() }, ...l]);
    setText('');
  };
  const rand = () => Math.floor(Math.random() * 1e6);
  const toggle = (id) => setItems((l) => l.map((it) => it.id === id ? { ...it, done: !it.done } : it));
  const remove = (id) => setItems((l) => l.filter((it) => it.id !== id));
  const clearDone = () => setItems((l) => l.filter((it) => !it.done));

  const doneCount = items.filter((i) => i.done).length;

  return (
    <div className="daily__widget glass">
      <div className="daily__addrow">
        {isNotes ? (
          <textarea rows={2} value={text} placeholder="Write a note…" onChange={(e) => setText(e.target.value)} />
        ) : (
          <input value={text} placeholder={tool.id === 'shopping-list' ? 'Add an item…' : 'Add a task…'} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        )}
        <button className="btn btn--primary" onClick={add}><Icon name="plus" size={18} /> Add</button>
      </div>

      {!isNotes && items.length > 0 && (
        <div className="daily__listmeta">
          <span>{doneCount} of {items.length} done</span>
          {doneCount > 0 && <button className="linklike" onClick={clearDone}>Clear completed</button>}
        </div>
      )}

      <div className="daily__list">
        {items.length === 0 && <p className="daily__note">{isNotes ? 'No notes yet — add your first above.' : 'Nothing here yet. Add one above.'}</p>}
        {items.map((it) => (
          <div className={`daily__item ${it.done ? 'daily__item--done' : ''}`} key={it.id}>
            {!isNotes && (
              <button className="daily__tick" onClick={() => toggle(it.id)} aria-label="Toggle done">
                {it.done ? <Icon name="check" size={16} /> : null}
              </button>
            )}
            <span className="daily__itemtext">{it.text}</span>
            <button className="iconbtn" onClick={() => remove(it.id)} aria-label="Delete"><Icon name="trash" size={16} /></button>
          </div>
        ))}
      </div>
      <p className="daily__note"><Icon name="shield" size={13} /> Saved only on this device.</p>
    </div>
  );
}
