import { useEffect, useRef, useState } from 'react';
import { Icon } from '../Icons';

const fmt = (ms) => {
  const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000), cs = Math.floor((ms % 1000) / 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
};

export default function Stopwatch() {
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [laps, setLaps] = useState([]);
  const startRef = useRef(0);
  const raf = useRef(0);

  useEffect(() => {
    if (!running) return;
    startRef.current = performance.now() - elapsed;
    const tick = () => { setElapsed(performance.now() - startRef.current); raf.current = requestAnimationFrame(tick); };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const reset = () => { setRunning(false); setElapsed(0); setLaps([]); };
  const lap = () => setLaps((l) => [elapsed, ...l]);

  return (
    <div className="daily__widget glass">
      <div className="daily__big mono">{fmt(elapsed)}</div>
      <div className="daily__btnrow">
        <button className={`btn ${running ? 'btn--ghost' : 'btn--primary'}`} onClick={() => setRunning((r) => !r)}>
          <Icon name={running ? 'pause' : 'play'} size={18} /> {running ? 'Pause' : elapsed ? 'Resume' : 'Start'}
        </button>
        <button className="btn btn--ghost" onClick={lap} disabled={!running}><Icon name="flag" size={17} /> Lap</button>
        <button className="btn btn--ghost" onClick={reset} disabled={!elapsed && !laps.length}><Icon name="rotate" size={17} /> Reset</button>
      </div>
      {laps.length > 0 && (
        <div className="daily__laps">
          {laps.map((l, i) => (
            <div className="daily__row" key={i}><span>Lap {laps.length - i}</span><strong className="mono">{fmt(l)}</strong></div>
          ))}
        </div>
      )}
    </div>
  );
}
