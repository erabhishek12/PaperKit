import { useEffect, useState } from 'react';
import { Icon } from '../Icons';

const pad = (n) => String(n).padStart(2, '0');

export default function Countdown() {
  const [target, setTarget] = useState(() => {
    const d = new Date(Date.now() + 86400000);
    return d.toISOString().slice(0, 16);
  });
  const [label, setLabel] = useState('My event');
  const [now, setNow] = useState(Date.now());

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  const diff = new Date(target).getTime() - now;
  const done = diff <= 0;
  const abs = Math.abs(diff);
  const d = Math.floor(abs / 86400000), h = Math.floor((abs % 86400000) / 3600000), m = Math.floor((abs % 3600000) / 60000), s = Math.floor((abs % 60000) / 1000);

  return (
    <div className="daily__widget glass">
      <label className="field"><span className="field__label">Event name</span><input value={label} onChange={(e) => setLabel(e.target.value)} /></label>
      <label className="field"><span className="field__label">Target date &amp; time</span><input type="datetime-local" value={target} onChange={(e) => setTarget(e.target.value)} /></label>
      <div className="daily__countlabel">{label}{done ? ' — time reached!' : ''}</div>
      <div className="daily__count">
        {[[d, 'days'], [h, 'hours'], [m, 'mins'], [s, 'secs']].map(([v, u]) => (
          <div className="daily__countbox" key={u}><strong className="mono">{pad(v)}</strong><span>{u}</span></div>
        ))}
      </div>
      <p className="daily__note"><Icon name="clock" size={13} /> {done ? 'Counting up since the target.' : 'Live countdown, updates every second.'}</p>
    </div>
  );
}
