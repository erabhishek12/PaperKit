import { useEffect, useMemo, useState } from 'react';
import { Icon } from '../Icons';

const load = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const money = (n) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
const CATS = ['Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Fun', 'Other'];

export default function ExpenseTracker() {
  const storeKey = 'paperkit:daily:expenses';
  const [items, setItems] = useState(() => load(storeKey, []));
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [cat, setCat] = useState('Food');

  useEffect(() => { try { localStorage.setItem(storeKey, JSON.stringify(items)); } catch {} }, [items]);

  const add = () => {
    const a = parseFloat(amount); if (!Number.isFinite(a) || a <= 0) return;
    setItems((l) => [{ id: Date.now() + '' + Math.floor(Math.random() * 1e6), amount: a, note: note.trim() || cat, cat, ts: Date.now() }, ...l]);
    setAmount(''); setNote('');
  };
  const remove = (id) => setItems((l) => l.filter((it) => it.id !== id));

  const total = useMemo(() => items.reduce((s, i) => s + i.amount, 0), [items]);
  const today = useMemo(() => { const d = new Date().toDateString(); return items.filter((i) => new Date(i.ts).toDateString() === d).reduce((s, i) => s + i.amount, 0); }, [items]);
  const byCat = useMemo(() => { const m = {}; items.forEach((i) => { m[i.cat] = (m[i.cat] || 0) + i.amount; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); }, [items]);

  return (
    <div className="daily__widget glass">
      <div className="daily__expstats">
        <div><span>Total spent</span><strong>{money(total)}</strong></div>
        <div><span>Today</span><strong>{money(today)}</strong></div>
        <div><span>Entries</span><strong>{items.length}</strong></div>
      </div>
      <div className="daily__addrow daily__addrow--exp">
        <input type="number" value={amount} placeholder="₹ amount" onChange={(e) => setAmount(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <input value={note} placeholder="note" onChange={(e) => setNote(e.target.value)} />
        <select value={cat} onChange={(e) => setCat(e.target.value)}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
        <button className="btn btn--primary" onClick={add}><Icon name="plus" size={18} /></button>
      </div>
      {byCat.length > 0 && (
        <div className="daily__cats">
          {byCat.map(([c, v]) => (
            <div className="daily__cat" key={c}><span>{c}</span><div className="daily__catbar"><i style={{ width: `${total ? (v / total) * 100 : 0}%` }} /></div><strong>{money(v)}</strong></div>
          ))}
        </div>
      )}
      <div className="daily__list">
        {items.length === 0 && <p className="daily__note">No expenses yet. Add your first above.</p>}
        {items.slice(0, 50).map((it) => (
          <div className="daily__item" key={it.id}>
            <span className="daily__expcat">{it.cat}</span>
            <span className="daily__itemtext">{it.note}<small>{new Date(it.ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</small></span>
            <strong className="daily__expamt">{money(it.amount)}</strong>
            <button className="iconbtn" onClick={() => remove(it.id)} aria-label="Delete"><Icon name="trash" size={16} /></button>
          </div>
        ))}
      </div>
      <p className="daily__note"><Icon name="shield" size={13} /> Stored only on this device.</p>
    </div>
  );
}
