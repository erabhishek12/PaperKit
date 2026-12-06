# Architecture and privacy boundaries

## Layers

- **React + Vite:** shared tool catalogue, screens, configuration and client-side file workflows.
- **Processing engines:** pdf-lib/PDF.js/qpdf, Tesseract, IMG.LY/ONNX Runtime, document and spreadsheet libraries. Dependencies are pinned by npm lockfiles.
- **Capacitor Android:** native file opening, sharing, notification permissions, Android UI and deep links.
- **Electron Windows:** local web app, native open/save dialogs, isolated preload bridge and drag/drop integration.
- **Supabase:** accounts, profiles, admin announcements, storage for admin imagery and update metadata. This is not the document-processing pipeline.
- **Promo:** Python-generated static HTML, CSS/JS, screenshots, structured data and search catalogue.

## Privacy is scoped

Document processing is intended to run locally. This does **not** mean the app makes zero network requests in every edition: authentication, update feeds, external links, and some initial engine/model fetches can use the network. The Windows package includes offline OCR/model resources and disables account calls. Users should review the source and test their own build for their deployment's requirements.

## Security considerations

- Never commit Android signing material or personal access tokens.
- Frontend configuration is public; Supabase RLS and storage policies are essential.
- Electron must keep untrusted content out of the privileged process; review the preload API before extending it.
- Real devices are necessary for final notification, OAuth, OS-warning, file-picker and install/update validation.
- Model/runtime asset redistribution retains upstream licence obligations; see third-party notices.

## Build artifacts

Source is versioned in Git. Generated web bundles, node_modules and private credentials are not. APK/EXE, website bundle and checksums are published as release assets; GitHub also exposes tag-based source archives.
