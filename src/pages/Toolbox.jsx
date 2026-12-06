import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { useAccount, fetchToolbox } from '../lib/account';
import { openExternal } from '../lib/links';
import { tap } from '../lib/haptics';

export default function Toolbox() {
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const { canUse } = useAccount();
  const navigate = useNavigate();

  useEffect(() => {
    let alive = true;
    fetchToolbox().then((list) => { if (alive) { setItems(list); setLoaded(true); } });
    const onFocus = () => fetchToolbox().then((list) => alive && setItems(list));
    window.addEventListener('focus', onFocus);
    return () => { alive = false; window.removeEventListener('focus', onFocus); };
  }, []);

  const openItem = (item) => {
    tap();
    if (!canUse) { navigate('/login'); return; }
    if (item.link_url) openExternal(item.link_url);
  };

  return (
    <div className="home">
      <div className="homebar">
        <h2 className="homebar__title">Toolbox <span>{items.length}</span></h2>
        <span className="homehead__badge"><Icon name="grid" size={14} /> Curated</span>
      </div>
      <p className="toolbox__intro">Hand-picked tools &amp; shortcuts, added by the PaperKit team. Tap to open.</p>
      {loaded ? (
        items.length === 0 ? (
          <div className="toolbox__empty glass">
            <Icon name="grid" size={38} />
            <h3>Toolbox is being stocked 🧰</h3>
            <p>The admin hasn't added any tools here yet. Check back soon!</p>
          </div>
        ) : (
          <div className="toolgrid">
            {items.map((item) => (
              <button key={item.id} className="toolcard glass toolbox__card" onClick={() => openItem(item)}>
                {item.icon_url
                  ? <img className="toolbox__icon" src={item.icon_url} alt="" />
                  : <span className="toolbox__icon toolbox__icon--fallback"><Icon name="link" size={26} /></span>}
                <span className="toolcard__body">
                  <span className="toolcard__name">{item.name}</span>
                  {item.about && <span className="toolcard__tag">{item.about}</span>}
                </span>
                <Icon name="right" size={16} className="toolcard__chev" />
              </button>
            ))}
          </div>
        )
      ) : (
        <p className="empty">Loading toolbox…</p>
      )}
    </div>
  );
}
