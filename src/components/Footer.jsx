import { Link } from 'react-router-dom';
import { Icon, Logo } from './Icons';
import Lottie from './Lottie';
import { DEVELOPER, APP } from '../lib/developer';
import { STATE_ANIM } from '../lib/animations';
import { openExternal } from '../lib/links';

const SOCIALS = [
  ['web', 'Portfolio', DEVELOPER.portfolio],
  ['github', 'GitHub', DEVELOPER.github],
  ['instagram', 'Instagram', DEVELOPER.instagram],
  ['whatsapp', 'WhatsApp', DEVELOPER.whatsapp],
  ['mail', 'Email', `mailto:${DEVELOPER.email}`],
];

export default function Footer() {
  return (
    <footer className="footer glass">
      <div className="footer__grid">
        {/* Developer shoutout */}
        <div className="footer__shout">
          <div className="footer__brand">
            <Logo size={42} />
            <div>
              <strong>{APP.name} <span className="footer__ver">{APP.version}</span></strong>
              <p>{APP.tagline}</p>
            </div>
          </div>
          <p className="footer__crafted">
            Crafted with <span className="footer__heart">♥</span> by{' '}
            <button className="linklike" onClick={() => openExternal(DEVELOPER.portfolio)}>{DEVELOPER.name}</button>
            <span className="footer__role">{DEVELOPER.role} · {DEVELOPER.location}</span>
          </p>
          <div className="footer__social">
            {SOCIALS.map(([icon, label, url]) => (
              <button key={label} className="socialchip" onClick={() => openExternal(url)} title={label}>
                <Icon name={icon} size={16} /> <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Coffee / support spotlight */}
        <div className="footer__support">
          <Lottie src={STATE_ANIM.coffee} size={104} className="footer__coffee" />
          <h4>Enjoying {APP.name}?</h4>
          <p>Free &amp; private forever. A little coffee keeps it growing.</p>
          <button className="btn btn--coffee" onClick={() => openExternal(DEVELOPER.donate)}>
            <Icon name="coffee" size={17} /> Buy me a coffee
          </button>
        </div>
      </div>

      <div className="footer__bottom">
        <nav className="footer__links" aria-label="Footer">
          <Link to="/about">About developer</Link>
          <Link to="/privacy">Privacy policy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/support">Support</Link>
        </nav>
        <p className="footer__note"><Icon name="shield" size={13} /> No uploads. No tracking. Your files never leave this device.</p>
      </div>
    </footer>
  );
}
