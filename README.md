<p align="center"><img src="docs/media/paperkit-cover.png" width="100%" alt="PaperKit — Your files. Your device. Your flow. Real desktop and phone app screens. 99 tools across Android, Windows and web."></p>

<p align="center">
  <a href="https://github.com/erabhishek12/PaperKit/releases/tag/v1.15.0"><strong>GET PAPERKIT ↗</strong></a> &nbsp; / &nbsp;
  <a href="https://paperkittoll.netlify.app/">Website</a> &nbsp; / &nbsp;
  <a href="#see-it-in-action">See it in action</a> &nbsp; / &nbsp;
  <a href="docs/BUILDING.md">Build it yourself</a>
</p>
<p align="center"><a href="https://github.com/erabhishek12/PaperKit/actions/workflows/ci.yml"><img src="https://github.com/erabhishek12/PaperKit/actions/workflows/ci.yml/badge.svg" alt="Live GitHub build-check status"></a></p>

## Less uploading. More getting things done.

**PaperKit is a practical, local-processing toolbox for your documents and everyday work.** Merge a PDF, resize a photo, scan text, prepare a document or work through a daily calculation—without hopping between dozens of single-purpose sites.

The shared React application runs on the **web**, inside **Capacitor on Android**, and in a **portable Electron app on Windows**. File processing runs on-device; optional accounts, announcements, update checks and some initial runtime downloads have their own network requirements. [Understand the privacy boundaries →](docs/ARCHITECTURE.md)

<p align="center"><img src="docs/media/feature-board.png" width="100%" alt="99 tools: 48 PDF tools, 21 image tools and 30 everyday utilities, with original PaperKit tool icons."></p>

> [!WARNING]
> **Known dependency advisories:** the publication audit recorded **11 findings, including 1 critical**. The downloadable APK/EXE are existing release builds, not newly security-hardened rebuilds. Review [known issues](docs/KNOWN-ISSUES.md) before using untrusted documents. A passing build is not a clean security audit.

## See it in action

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/merge-workflow-static.png">
  <img src="docs/media/merge-workflow.gif" width="100%" alt="Animated edited walkthrough using real PaperKit app captures: open Merge PDF, add two sample documents, run the tool and see the successful merged result.">
</picture>

<sub>Real app captures, edited into a short looping walkthrough. The two documents are generated, non-sensitive samples. This is not a live interactive embed.</sub>

## Pick your platform

<p align="center">
  <a href="https://github.com/erabhishek12/PaperKit/releases/download/v1.15.0/PaperKit-1.15.apk"><img src="docs/media/download-android.svg" width="32%" alt="Download Android APK, Android 6.0 or newer"></a>
  <a href="https://github.com/erabhishek12/PaperKit/releases/download/v1.15.0/PaperKit-Desktop-1.15.0.exe"><img src="docs/media/download-windows.svg" width="32%" alt="Download Windows portable EXE, Windows 10/11 x64"></a>
  <a href="docs/BUILDING.md"><img src="docs/media/browse-source.svg" width="32%" alt="Build PaperKit from the complete source"></a>
</p>

| Android | Windows | Developers & hosting |
| :--- | :--- | :--- |
| Signed APK · **v1.15 / code 16** | Portable EXE · **v1.15.0** | Complete source, native projects and website |
| Native files, sharing and device integration | Ctrl+O, drag/drop and native Save As | React + Vite, Capacitor, Electron, Supabase SQL |
| [Phone setup →](docs/SETUP.md#android) | [PC setup →](docs/SETUP.md#windows) | [Build guide →](docs/BUILDING.md) |

**[All release assets & checksums →](https://github.com/erabhishek12/PaperKit/releases/tag/v1.15.0)** · **[Website bundle →](https://github.com/erabhishek12/PaperKit/releases/download/v1.15.0/PaperKit-Website-1.15.0.zip)**

The Windows executable is **unsigned and portable, not an MSI/NSIS installer**. It is approximately 370 MiB because it includes Chromium, OCR and model resources. Verify the SHA-256 checksum, inspect security warnings and never disable antivirus/Play Protect/SmartScreen globally. A matching hash proves file integrity, not safety.

## A shared core. Three ways to use it.

<img src="docs/media/architecture.svg" width="100%" alt="Architecture: shared React UI and local-processing workflows power Android via Capacitor, Windows via Electron and the web in a browser.">

- **PDF workflows:** merge, split, reorder, compress, OCR, sign/protect and conversions.
- **Image workflows:** crop, resize, compress, format conversion, passport photos and on-device background removal.
- **Everyday utilities:** calculators, converters, notes, timers, text tools and QR generation.
- **Desktop offline resources:** OCR engines and the background-removal model are bundled; desktop tools skip account login.
- **Separate account services:** web/Android can use Supabase for accounts, admin announcements and updates—not document processing.

## Start building

Requires **Node.js 24+** and npm.

```bash
git clone https://github.com/erabhishek12/PaperKit.git
cd PaperKit
npm ci
cp .env.example .env
# Set your own Supabase public URL and publishable key for account features.
npm run dev
```

```bash
npm run build       # production web bundle
npm run preview     # preview the build
```

Only a **public publishable key** belongs in Vite configuration. Never add a service-role key, signing password or token. [Backend configuration →](docs/CONFIGURATION.md) · [Native Android & Windows builds →](docs/BUILDING.md)

<details>
<summary><strong>Explore the repository structure</strong></summary>

```text
src/                 Shared React screens, tools and native integration
public/              Icons, animations and runtime/model assets
android/             Capacitor native project; private signing keys excluded
desktop/             Electron shell, preload and packaging
promo/               20-page setup/marketing site and Python generator
supabase/            Schema, storage policies and update SQL
scripts/             Asset generation and developer utilities
docs/                Build, setup, architecture, release and media docs
.github/             CI, issue forms and pull-request template
```

</details>

## The documentation desk

| Get started | Understand the system | Ship responsibly |
| :--- | :--- | :--- |
| [Install & first run](docs/SETUP.md) | [Architecture & privacy](docs/ARCHITECTURE.md) | [Release checklist](docs/RELEASING.md) |
| [Build from source](docs/BUILDING.md) | [Backend configuration](docs/CONFIGURATION.md) | [Verification & tests](docs/TESTING.md) |
| [Illustrated usage guide](https://paperkittoll.netlify.app/how-to-use.html) | [Third-party notices](THIRD_PARTY_NOTICES.md) | [Known dependency issues](docs/KNOWN-ISSUES.md) |

The website contains **18 setup images**, including **12 explicitly labelled OS-dialog recreations** and **6 app captures**. OS wording varies. No reference dialog is presented as a genuine native-device capture.

## Contribute with care

Found a bug, an awkward interaction or a better workflow? [Open an issue](https://github.com/erabhishek12/PaperKit/issues) or read the [contribution guide](CONTRIBUTING.md). Please use non-sensitive sample documents and keep local-first processing, accessibility and cross-platform behaviour intact.

**Security issue?** Follow [SECURITY.md](SECURITY.md)—never post credentials or private documents in public issues.

---

<p align="center"><img src="public/logo.png" width="44" alt="PaperKit"><br><strong>Your documents. Your device.</strong><br>Built by <a href="https://erabhi.in">Abhishek Kumar</a> · <a href="https://github.com/erabhishek12">GitHub</a> · <a href="mailto:abhishekyadav954698@gmail.com">Contact</a></p>

<sub>Original project code: <a href="LICENSE">AGPL-3.0-only</a>, published with the author's approval. Third-party code, models and assets retain their own licences; see <a href="THIRD_PARTY_NOTICES.md">third-party notices</a>. Release binaries are not rebuilt by a README change. No prebuilt AAB or traditional Windows installer is supplied.</sub>
