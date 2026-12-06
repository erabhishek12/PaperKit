import { useEffect, useState } from 'react';
import { Icon } from './Icons';

export default function Toaster() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const on = (e) => {
      const t = e.detail;
      setItems((prev) => [...prev.slice(-3), t]);
      setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== t.id)), t.ms || 3800);
    };
    window.addEventListener('paperkit:toast', on);
    return () => window.removeEventListener('paperkit:toast', on);
  }, []);

  if (!items.length) return null;
  return (
    <div className="toaster" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast toast--${t.kind}`}>
          <Icon name={t.kind === 'error' ? 'x' : t.kind === 'success' ? 'check' : 'file'} size={16} />
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
