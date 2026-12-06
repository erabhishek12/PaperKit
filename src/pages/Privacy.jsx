import { Link } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { DEVELOPER, APP } from '../lib/developer';
import { openExternal, mailto } from '../lib/links';

export default function Privacy() {
  return (
    <div className="page">
      <header className="page__head">
        <Link to="/settings" className="iconbtn iconbtn--lg" aria-label="Back"><Icon name="back" size={22} /></Link>
        <div>
          <h2 className="page__title">Privacy policy</h2>
          <p className="page__sub">Last updated: {APP.privacyUpdated}</p>
        </div>
      </header>

      <section className="card policy">
        <p className="policy__lede"><Icon name="shield" size={18} /> <strong>The short version:</strong> {APP.name} does not collect, upload, or share your files or personal data. Everything happens on your device.</p>

        <h3>1. Who we are</h3>
        <p>{APP.name} (“the app”) is developed by {DEVELOPER.name} ({DEVELOPER.location}). Contact: <button className="linklike" onClick={() => openExternal(mailto(DEVELOPER.email))}>{DEVELOPER.email}</button>.</p>

        <h3>2. Data we collect</h3>
        <p><strong>None.</strong> The app has no accounts, no analytics, no advertising SDKs, no crash reporters, and no servers. We cannot see your files, your usage, or any personal information.</p>

        <h3>3. Your files</h3>
        <p>All PDF and image processing runs locally using engines bundled inside the app. Files you open are read into memory, processed on-device, and saved only where you choose. Nothing is transmitted over the network.</p>

        <h3>4. Recent files & settings</h3>
        <p>If you enable “Keep recent results”, outputs are stored in the app’s private on-device storage (IndexedDB / app sandbox). You can delete them anytime in Settings → “Delete all recent files”. Theme and preferences are stored locally only.</p>

        <h3>5. Permissions</h3>
        <ul>
          <li><strong>Storage / files:</strong> used only to open files you pick and to save results to your Documents folder. The app never scans or reads other files.</li>
          <li><strong>Internet:</strong> declared by the WebView framework; the app itself makes no network requests for processing. External links (portfolio, donation page) open in your browser only when you tap them.</li>
        </ul>

        <h3>6. Third-party components</h3>
        <p>The app bundles open-source libraries (pdf-lib, PDF.js, qpdf WASM, Tesseract WASM, SheetJS, React). They run locally and do not phone home. Their licenses are listed in Settings.</p>

        <h3>7. Children</h3>
        <p>The app collects no data from anyone, including children under 13, and is safe for general audiences.</p>

        <h3>8. Changes</h3>
        <p>If this policy changes, the updated version ships with an app update and the date above changes. Continued use means you accept the updated policy.</p>

        <h3>9. Contact</h3>
        <p>Questions? Email <button className="linklike" onClick={() => openExternal(mailto(DEVELOPER.email))}>{DEVELOPER.email}</button> or reach out via <button className="linklike" onClick={() => openExternal(DEVELOPER.portfolio)}>erabhi.in</button>.</p>
      </section>
    </div>
  );
}
