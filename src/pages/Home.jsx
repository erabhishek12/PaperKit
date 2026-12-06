import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES, IMAGE_CATEGORIES, DAILY_CATEGORIES, PDF_TOOLS, DAILY_TOOLS } from '../lib/toolRegistry';
import { IMAGE_TOOLS } from '../lib/tools-image';
import { getToolUsage, sortByUsage, getSettings } from '../lib/history';
import { Icon } from '../components/Icons';
import ToolIcon from '../components/ToolIcon';
import HeroPipeline from '../components/HeroPipeline';

const META = {
  pdf: { title: 'PDF Tools', icon: 'file', pool: PDF_TOOLS, cats: CATEGORIES, noun: 'PDF' },
  image: { title: 'Image Tools', icon: 'image', pool: IMAGE_TOOLS, cats: IMAGE_CATEGORIES, noun: 'image' },
  daily: { title: 'Daily Tools', icon: 'sparkle', pool: DAILY_TOOLS, cats: DAILY_CATEGORIES, noun: 'daily' },
};

export default function Home({ kind = 'pdf' }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [, bump] = useState(0);
  const [ui, setUi] = useState(getSettings());
  const meta = META[kind] || META.pdf;
  const { pool, cats } = meta;

  // Re-sort live when a tool gets used, and re-render when appearance changes.
  useEffect(() => {
    const on = () => bump((n) => n + 1);
    const onSettings = () => { setUi(getSettings()); bump((n) => n + 1); };
    window.addEventListener('paperkit:usage', on);
    window.addEventListener('paperkit:settings', onSettings);
    return () => { window.removeEventListener('paperkit:usage', on); window.removeEventListener('paperkit:settings', onSettings); };
  }, []);

  const usage = getToolUsage();
  const anyUsage = pool.some((t) => usage[t.id]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = pool.filter((t) =>
      (category === 'All' || t.category === category) &&
      (!q || t.name.toLowerCase().includes(q) || t.tagline.toLowerCase().includes(q))
    );
    return sortByUsage(filtered);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, category, pool, usage]);

  return (
    <div className="home" key={kind}>
      {ui.hero !== false && <HeroPipeline />}

      <div className="homebar">
        <h2 className="homebar__title">{meta.title} <span>{pool.length}</span></h2>
        <span className="homehead__badge"><Icon name="shield" size={14} /> On-device</span>
      </div>

      <div className="kindswitch">
        <Link to="/" className={`kindswitch__btn ${kind === 'pdf' ? 'kindswitch__btn--on' : ''}`}><Icon name="file" size={17} /> PDF <em>{PDF_TOOLS.length}</em></Link>
        <Link to="/images" className={`kindswitch__btn ${kind === 'image' ? 'kindswitch__btn--on' : ''}`}><Icon name="image" size={17} /> Image <em>{IMAGE_TOOLS.length}</em></Link>
        <Link to="/daily" className={`kindswitch__btn ${kind === 'daily' ? 'kindswitch__btn--on' : ''}`}><Icon name="sparkle" size={17} /> Daily <em>{DAILY_TOOLS.length}</em></Link>
      </div>

      <div className="searchbar glass">
        <Icon name="search" size={18} />
        <input
          type="search" placeholder={`Search ${meta.title.toLowerCase()}…`} value={query}
          onChange={(e) => setQuery(e.target.value)} aria-label="Search tools"
        />
      </div>

      <div className="chips" role="tablist">
        {['All', ...cats].map((c) => (
          <button
            key={c} role="tab" aria-selected={category === c}
            className={`chip ${category === c ? 'chip--on' : ''}`}
            onClick={() => setCategory(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {anyUsage && !query && category === 'All' && (
        <p className="toolgrid__note"><Icon name="flame" size={13} /> Your most-used tools are at the top.</p>
      )}

      <div className={`toolgrid toolgrid--${ui.toolLayout || 'grid'} ${ui.taglines === false ? 'toolgrid--notag' : ''}`}>
        {visible.map((t) => (
          <Link key={t.id} to={`/tool/${t.id}`} className="toolcard glass">
            {usage[t.id] > 0 && <span className="toolcard__uses" title={`Used ${usage[t.id]}×`}><Icon name="flame" size={11} /> {usage[t.id]}</span>}
            <ToolIcon tool={t} size={50} />
            <span className="toolcard__body">
              <span className="toolcard__name">{t.name}</span>
              <span className="toolcard__tag">{t.tagline}</span>
            </span>
            <Icon name="right" size={16} className="toolcard__chev" />
          </Link>
        ))}
        {visible.length === 0 && <p className="empty">No tools match “{query}”.</p>}
      </div>
    </div>
  );
}
