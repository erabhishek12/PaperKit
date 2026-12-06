import { useState } from 'react';
import { Icon } from '../Icons';

const rand = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };

export default function RandomPicker() {
  const [mode, setMode] = useState('pick');
  const [list, setList] = useState('Pizza\nBurger\nSushi\nTacos\nBiryani');
  const [min, setMin] = useState(1);
  const [max, setMax] = useState(100);
  const [result, setResult] = useState('');
  const [spin, setSpin] = useState(false);

  const go = () => {
    setSpin(true);
    setTimeout(() => {
      if (mode === 'pick') {
        const items = list.split('\n').map((s) => s.trim()).filter(Boolean);
        setResult(items.length ? items[rand(items.length)] : 'Add some options');
      } else if (mode === 'number') {
        const lo = Math.min(+min, +max), hi = Math.max(+min, +max);
        setResult(String(lo + rand(hi - lo + 1)));
      } else if (mode === 'dice') {
        setResult('🎲 ' + (1 + rand(6)));
      } else {
        setResult(rand(2) ? ' Heads' : ' Tails');
      }
      setSpin(false);
    }, 350);
  };

  return (
    <div className="daily__widget glass">
      <div className="daily__btnrow daily__modes">
        {[['pick', 'Pick winner'], ['number', 'Number'], ['dice', 'Dice'], ['coin', 'Coin']].map(([m, l]) => (
          <button key={m} className={`chip ${mode === m ? 'chip--on' : ''}`} onClick={() => { setMode(m); setResult(''); }}>{l}</button>
        ))}
      </div>
      {mode === 'pick' && (
        <label className="field"><span className="field__label">Options (one per line)</span>
          <textarea rows={5} value={list} onChange={(e) => setList(e.target.value)} />
        </label>
      )}
      {mode === 'number' && (
        <div className="daily__pair">
          <label className="field"><span className="field__label">Min</span><input type="number" value={min} onChange={(e) => setMin(e.target.value)} /></label>
          <label className="field"><span className="field__label">Max</span><input type="number" value={max} onChange={(e) => setMax(e.target.value)} /></label>
        </div>
      )}
      <div className={`daily__randomresult ${spin ? 'daily__randomresult--spin' : ''}`}>{result || '—'}</div>
      <button className="btn btn--primary" onClick={go} disabled={spin}>
        <Icon name="dice" size={18} /> {mode === 'pick' ? 'Pick a winner' : mode === 'number' ? 'Generate number' : mode === 'dice' ? 'Roll dice' : 'Flip coin'}
      </button>
      <p className="daily__note"><Icon name="shield" size={13} /> Uses secure on-device randomness.</p>
    </div>
  );
}
