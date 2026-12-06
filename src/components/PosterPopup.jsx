import { useEffect, useState } from 'react';
import { Icon } from './Icons';
import { tap } from '../lib/haptics';
import { openExternal } from '../lib/links';
import { fetchActivePosters, getDismissedPosters, dismissPoster } from '../lib/account';

export default function PosterPopup() {
  const [poster, setPoster] = useState(null);

  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      const list = await fetchActivePosters();
      if (!alive) return;
      const dismissed = getDismissedPosters();
      const next = list.find((p) => !dismissed.includes(p.id));
      if (next) setPoster(next);
    }, 2500);
    return () => { alive = false; clearTimeout(t); };
  }, []);

  if (!poster) return null;

  const dismiss = () => { tap(); dismissPoster(poster.id); setPoster(null); };
  const clickCta = () => {
    tap();
    if (poster.button_url) openExternal(poster.button_url);
    dismissPoster(poster.id);
    setPoster(null);
  };

  return (
    <div className="posterpop" role="dialog" aria-modal="true" aria-label={poster.title || 'Announcement'}>
      <div className="posterpop__panel glass">
        {poster.closable !== false && (
          <button className="posterpop__close iconbtn" onClick={dismiss} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        )}
        {poster.title && <h3 className="posterpop__title">{poster.title}</h3>}
        <img className="posterpop__img" src={poster.image_url} alt={poster.title || 'Announcement'} />
        {poster.button_text && (
          <button className="btn btn--primary btn--block posterpop__cta" onClick={clickCta}>
            {poster.button_text} {poster.button_url && <Icon name="right" size={16} />}
          </button>
        )}
        {poster.closable === false && !poster.button_text && (
          <button className="btn btn--block" onClick={dismiss}>OK</button>
        )}
      </div>
    </div>
  );
}
