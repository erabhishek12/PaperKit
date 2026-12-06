<p align="center"><img src="public/logo.png" width="88" alt="PaperKit logo"></p>
<h1 align="center">PaperKit</h1>
<p align="center"><strong>Your documents. Your device.</strong><br>PDF, image and everyday tools for Android, Windows and the web.</p>
<p align="center"><a href="https://github.com/erabhishek12/PaperKit/releases/tag/v1.15.0">Download v1.15</a> · <a href="https://paperkittoll.netlify.app/">Website</a> · <a href="docs/BUILDING.md">Build from source</a> · <a href="docs/SETUP.md">Installation guide</a></p>

## A practical toolbox, not another upload form

PaperKit brings **99 tools** together: **48 PDF**, **21 image**, and **30 everyday utilities**. File processing runs on-device. Optional web/Android accounts, announcements and update metadata use Supabase; these services are separate from document processing.

The Windows edition bundles its OCR engines and background-removal model and skips account login. Web/Android features may need an initial engine/model download; authentication and update checks need a connection. See [architecture and privacy boundaries](docs/ARCHITECTURE.md).

<p align="center"><img src="promo/assets/setup/desktop-home.png" width="880" alt="PaperKit desktop home with the tool catalogue"></p>

### What is included

| Area | Highlights |
|---|---|
| PDF | Merge, split, reorder, compress, OCR, annotate/sign, protect and conversion workflows |
| Images | Resize, crop, compress, format conversion, passport photos and on-device background removal |
| Everyday | Calculators, converters, notes, timers, text tools and QR generation |
| Android | Capacitor app, native sharing/file handling, notifications and update flow |
| Windows | Portable Electron app, Ctrl+O, drag-and-drop and native Save As |
| Website | 20 static pages, searchable tool catalogue, setup/how-to guides and SEO metadata |

> **Security status:** the existing dependency lockfile has known advisories. The APK/EXE are the existing release builds, not security-hardened rebuilds. Review [known issues](docs/KNOWN-ISSUES.md) before using untrusted documents.

## Downloads

Download from [GitHub Releases](https://github.com/erabhishek12/PaperKit/releases/tag/v1.15.0), not from an unknown mirror.

| File | Target | Notes |
|---|---|---|
| `PaperKit-1.15.apk` | Android 6.0+ | Release-signed APK, version code 16 |
| `PaperKit-Desktop-1.15.0.exe` | Windows 10/11 x64 | Portable app; **not an MSI/NSIS installer** |
| `PaperKit-Website-1.15.0.zip` | Static hosting | Complete promo site; Netlify redirects fetch binaries from this release |
| `SHA256SUMS.txt` | Verification | Exact SHA-256 hashes of the release assets |
| Source code | Developers | GitHub provides ZIP/tar.gz archives for the release tag |

The Windows file is approximately 370 MiB because it includes Chromium, OCR and model assets. Source code stays in Git; installable binaries live in Releases rather than bloating repository history.

## Run locally

Requires **Node.js 24+** and npm.

```bash
git clone https://github.com/erabhishek12/PaperKit.git
cd PaperKit
npm ci
# Copy .env.example to .env and configure your own Supabase project for account features.
npm run dev
```

```bash
npm run build
npm run preview
```

Do not put a Supabase service-role key in a Vite environment variable. A clean checkout uses placeholder public configuration until `.env` is provided. [Backend setup](docs/CONFIGURATION.md) covers SQL migrations, OAuth redirects and admin access.

## Repository map

```text
src/                 React UI, tools, account and native integration
public/              App icons, animations and vendored runtime/model assets
android/             Native Capacitor Android project (no private signing keys)
desktop/             Electron main/preload, packaging and desktop checks
promo/               Generated website, assets, guides and Python generator
supabase/            Schema, storage policies and app-update SQL
scripts/             Asset generation and developer utilities
docs/                Build, architecture, configuration, setup and release docs
.github/             Build checks, issue forms and pull-request template
```

## Documentation

- [Build web, Android and Windows](docs/BUILDING.md)
- [Configure accounts and the backend](docs/CONFIGURATION.md)
- [Installation, warnings and first run](docs/SETUP.md)
- [Architecture and privacy](docs/ARCHITECTURE.md)
- [Release checklist and checksums](docs/RELEASING.md)
- [Verification status and limitations](docs/TESTING.md)
- [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md)

## Licence and acknowledgements

PaperKit's original code is published under **AGPL-3.0-only**, with the author's approval. Third-party code, models, fonts and assets retain their respective licences. See [LICENSE](LICENSE), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), and the preserved [licence texts](docs/licenses/). Publishing this source does not imply that every third-party asset has been independently relicensed or legally audited.

Built by [Abhishek Kumar](https://erabhi.in) · [GitHub](https://github.com/erabhishek12) · [Contact](mailto:abhishekyadav954698@gmail.com)
