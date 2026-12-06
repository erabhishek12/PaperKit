import { useEffect, useState } from 'react';
import { Icon } from '../Icons';

const ZONES = [
  ['Asia/Kolkata', 'India (IST)'], ['America/New_York', 'New York'], ['America/Los_Angeles', 'Los Angeles'],
  ['Europe/London', 'London'], ['Europe/Paris', 'Paris'], ['Europe/Berlin', 'Berlin'],
  ['Asia/Dubai', 'Dubai'], ['Asia/Singapore', 'Singapore'], ['Asia/Tokyo', 'Tokyo'],
  ['Australia/Sydney', 'Sydney'], ['Pacific/Auckland', 'Auckland'], ['UTC', 'UTC'],
];

export default function WorldClock() {
  const [selected, setSelected] = useState(['Asia/Kolkata', 'America/New_York', 'Europe/London', 'Asia/Tokyo']);
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);

  const toggle = (z) => setSelected((s) => s.includes(z) ? s.filter((x) => x !== z) : [...s, z]);

  return (
    <div className="daily__widget glass">
      <div className="daily__zones">
        {ZONES.map(([z, name]) => (
          <button key={z} className={`chip ${selected.includes(z) ? 'chip--on' : ''}`} onClick={() => toggle(z)}>{name}</button>
        ))}
      </div>
      <div className="daily__clocks">
        {selected.map((z) => {
          const time = now.toLocaleTimeString('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit', second: '2-digit' });
          const date = now.toLocaleDateString('en-IN', { timeZone: z, weekday: 'short', day: 'numeric', month: 'short' });
          const name = ZONES.find(([zz]) => zz === z)?.[1] || z;
          return (
            <div className="daily__clock" key={z}>
              <div><strong>{name}</strong><small>{date}</small></div>
              <span className="mono daily__clocktime">{time}</span>
            </div>
          );
        })}
        {selected.length === 0 && <p className="daily__note">Select at least one time zone above.</p>}
      </div>
      <p className="daily__note"><Icon name="globe" size={13} /> Live local times, computed on-device.</p>
    </div>
  );
}
