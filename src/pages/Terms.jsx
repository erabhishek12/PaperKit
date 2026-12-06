import { Link } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { DEVELOPER, APP } from '../lib/developer';
import { openExternal, mailto } from '../lib/links';

export default function Terms() {
  return (
    <div className="page">
      <header className="page__head">
        <Link to="/settings" className="iconbtn iconbtn--lg" aria-label="Back"><Icon name="back" size={22} /></Link>
        <div>
          <h2 className="page__title">Terms of use</h2>
          <p className="page__sub">Last updated: {APP.privacyUpdated}</p>
        </div>
      </header>

      <section className="card policy">
        <h3>1. Acceptance</h3>
        <p>By using {APP.name} you agree to these terms. If you do not agree, please do not use the app.</p>

        <h3>2. The service</h3>
        <p>{APP.name} provides on-device PDF and image utilities. It is provided <strong>“as is”</strong>, free of charge, without warranty of any kind. Always keep a backup of important documents before editing, compressing, or redacting.</p>

        <h3>3. Your content</h3>
        <p>You keep all rights to your files. You are responsible for having the right to process the documents and images you use with the app, and for complying with applicable laws.</p>

        <h3>4. Acceptable use</h3>
        <p>Do not use the app for unlawful purposes, including forging official documents, removing watermarks from content you do not own, or violating others’ privacy or intellectual-property rights.</p>

        <h3>5. Limitation of liability</h3>
        <p>To the maximum extent permitted by law, the developer is not liable for any data loss, document errors, or damages arising from use of the app. Output quality (compression, OCR, conversions) depends on your input files.</p>

        <h3>6. Open-source components</h3>
        <p>The app includes open-source software under their respective licenses (MIT, Apache-2.0). Those licenses apply to the components; this app’s interface and branding are original work by {DEVELOPER.name}.</p>

        <h3>7. Donations</h3>
        <p>Support via “Buy me a coffee” is voluntary, processed by a third-party platform, and non-refundable. It does not purchase any feature — everything stays free.</p>

        <h3>8. Contact</h3>
        <p><button className="linklike" onClick={() => openExternal(mailto(DEVELOPER.email))}>{DEVELOPER.email}</button> · <button className="linklike" onClick={() => openExternal(DEVELOPER.portfolio)}>erabhi.in</button></p>
      </section>
    </div>
  );
}
