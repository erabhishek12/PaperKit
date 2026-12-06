# Third-party notices

PaperKit's original code is AGPL-3.0-only. That does not replace the licences of its dependencies or assets. Package versions, resolved URLs, integrity strings and reported licences are recorded in [docs/dependency-manifest.json](docs/dependency-manifest.json) and npm lockfiles.

Preserved upstream licence texts for principal runtime libraries are in [docs/licenses/](docs/licenses/). npm installations include further package-specific notices; desktop dependencies have their own lockfile. This inventory is a practical record, not a legal certification of every transitive dependency or model asset.

| Component | Upstream licence / note |
|---|---|
| IMG.LY background removal 1.7.0 | AGPLv3; upstream licence and ThirdPartyLicenses.json preserved |
| qpdf WASM | Apache-2.0 package; review underlying qpdf notices |
| Tesseract.js and core | Apache-2.0; bundled OCR data carries its own upstream conditions |
| PDF.js | Apache-2.0 |
| pdf-lib, React, React DOM, ONNX Runtime | MIT upstream packages |
| SheetJS xlsx | Apache-2.0 package |
| Electron/Chromium | Electron's licence and Chromium third-party notices apply to packaged binaries |

## Vendored resources

`public/vendor/` contains OCR worker/core files, language data and IMG.LY runtime/model resource chunks. Keep their upstream licence obligations with redistributions. Resources are retained for the existing offline desktop behaviour; they are not authored by PaperKit. IMG.LY resource filenames are content hashes, with the resource map in `public/vendor/imgly/resources.json`.

Original PaperKit screenshots, branding and UI are part of the project; the setup guide's OS reference-screen recreations illustrate third-party operating systems and are labelled as such. Third-party trademarks remain their owners' property.

Before a new commercial or public binary distribution, review the full upstream notices and corresponding-source requirements, including Electron/Chromium and model/data licensing. Do not interpret the root licence as a blanket grant over third-party assets.
