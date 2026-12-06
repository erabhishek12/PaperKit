import { Link } from 'react-router-dom';
import { Icon, Logo } from '../components/Icons';
import Lottie from '../components/Lottie';
import { DEVELOPER, APP } from '../lib/developer';
import { STATE_ANIM } from '../lib/animations';
import { openExternal, mailto } from '../lib/links';

const WAYS = [
  ['github', 'Star on GitHub', 'Follow the code & report issues', DEVELOPER.github],
  ['instagram', 'Follow on Instagram', '@naturelensbyabhi', DEVELOPER.instagram],
  ['mail', 'Send feedback', 'Bugs, ideas, feature requests', mailto(DEVELOPER.email, 'PaperKit feedback / bug report')],
  ['whatsapp', 'WhatsApp', 'Quick questions & support', DEVELOPER.whatsapp],
];

export default function Support() {
  return (
    <div className="page">
      <header className="page__head">
        <Link to="/settings" className="iconbtn iconbtn--lg" aria-label="Back"><Icon name="back" size={22} /></Link>
        <div>
          <h2 className="page__title">Support {APP.name}</h2>
          <p className="page__sub">Free forever. Powered by coffee &amp; kindness.</p>
        </div>
      </header>

      <section className="support-hero glass">
        <Lottie src={STATE_ANIM.coffee} size={170} className="support-hero__anim" />
        <h3>Keep {APP.name} free &amp; private</h3>
        <p>No ads, no subscriptions, no data collection — ever. If {APP.name} saves you time, a small coffee helps {DEVELOPER.name} keep building and maintaining it for everyone.</p>
        <button className="btn btn--coffee btn--lg" onClick={() => openExternal(DEVELOPER.donate)}>
          <Icon name="coffee" size={20} /> Buy me a coffee
        </button>
        <p className="support-hero__hint">Opens {DEVELOPER.donate.replace('https://', '')} in your browser · completely optional</p>
      </section>

      <section className="card">
        <h3 className="card__title">More ways to help</h3>
        <div className="supportlist">
          {WAYS.map(([icon, title, sub, url]) => (
            <button key={title} className="supportrow" onClick={() => openExternal(url)}>
              <span className={`supportrow__icon supportrow__icon--${icon}`}><Icon name={icon} size={20} /></span>
              <span><strong>{title}</strong><small>{sub}</small></span>
              <Icon name="right" size={16} />
            </button>
          ))}
        </div>
      </section>

      <section className="support-dev glass">
        <Logo size={40} />
        <div>
          <strong>Meet the developer</strong>
          <p>{DEVELOPER.name} · {DEVELOPER.role}</p>
        </div>
        <Link className="btn btn--small" to="/about">About <Icon name="right" size={15} /></Link>
      </section>
    </div>
  );
}
