import { Link } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { DEVELOPER, APP } from '../lib/developer';
import { openExternal, mailto } from '../lib/links';

export default function About() {
  return (
    <div className="page">
      <header className="page__head">
        <Link to="/settings" className="iconbtn iconbtn--lg" aria-label="Back"><Icon name="back" size={22} /></Link>
        <div>
          <h2 className="page__title">About the developer</h2>
          <p className="page__sub">The person behind {APP.name}.</p>
        </div>
      </header>

      <section className="card devcard">
        <img
          className="devcard__photo" src={DEVELOPER.photo} alt={DEVELOPER.name}
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
        />
        <div className="devcard__avatar" aria-hidden="true">{DEVELOPER.name.split(' ').map((w) => w[0]).join('')}</div>
        <h3>{DEVELOPER.name}</h3>
        <p className="devcard__role">{DEVELOPER.role} · {DEVELOPER.location}</p>
        <p className="devcard__bio">{DEVELOPER.bio}</p>
        <div className="devcard__actions">
          <button className="btn btn--primary" onClick={() => openExternal(DEVELOPER.portfolio)}><Icon name="web" size={17} /> Portfolio</button>
          <button className="btn" onClick={() => openExternal(DEVELOPER.github)}><Icon name="github" size={17} /> GitHub</button>
          <button className="btn" onClick={() => openExternal(DEVELOPER.instagram)}><Icon name="instagram" size={17} /> Instagram</button>
        </div>
        <div className="devcard__actions">
          <button className="btn" onClick={() => openExternal(DEVELOPER.whatsapp)}><Icon name="whatsapp" size={17} /> WhatsApp</button>
          <button className="btn" onClick={() => openExternal(mailto(DEVELOPER.email))}><Icon name="mail" size={17} /> Email</button>
          <button className="btn btn--coffee" onClick={() => openExternal(DEVELOPER.donate)}><Icon name="coffee" size={17} /> Support my work</button>
        </div>
      </section>

      <section className="card">
        <h3 className="card__title">About {APP.name}</h3>
        <p>{APP.name} {APP.version} is an original, privacy-first toolbox: {`48 PDF tools + 21 image tools`} that run entirely on your device. No accounts, no uploads, no ads, no tracking. Built with open-source engines (pdf-lib, PDF.js, qpdf, Tesseract, SheetJS) and a lot of care.</p>
        <div className="devcard__actions">
          <Link className="btn" to="/privacy"><Icon name="shield" size={17} /> Privacy policy</Link>
          <Link className="btn" to="/terms"><Icon name="file" size={17} /> Terms of use</Link>
          <Link className="btn" to="/support"><Icon name="heart" size={17} /> Support</Link>
        </div>
      </section>
    </div>
  );
}
