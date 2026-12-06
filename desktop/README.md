# PaperKit Desktop (Windows)

PaperKit as a native computer app — the same 99 tools and the same UI, adapted to a
window, running **fully offline**. Built with Electron (bundled Chromium, so it needs
no internet and no separate browser/WebView install).

> **Fixed build (replaces the first 1.15.0 exe):** the first build had a CSS class
> clash — the desktop drag-and-drop overlay reused the app's `.dropzone` class and
> hid the file picker in every tool. The overlay now uses a unique, scoped
> `pk-drop-overlay` class, so the "Drop a file here or tap to choose" picker is back
> in all tools. Verified by `test-desktop.mjs` (14/14, including picker-visibility
> checks). SHA-256 of the fixed exe:
> `877b2c893fe2221ce0a87fbb60bd2f87c9d241b57ed548fdffe746b555dff44f`

## Run it

1. Copy `PaperKit-Desktop-1.15.0.exe` to the PC (Windows 10/11, 64-bit).
2. Double-click it. The first launch unpacks once to a local cache; later launches
   reuse it and open fast.
3. No install, no admin rights, no account, no internet needed.

> The file is large (~371 MB) because it bundles a full browser engine plus the
> on-device AI model for Remove Background and the OCR engines, so every tool works
> with zero network. It is uncompressed (store) — the build machine did not have the
> RAM to LZMA-compress it.

## What works (all offline)

- All 99 tools: PDF (merge/split/compress/OCR/sign/protect/convert…), image
  (resize/crop/passport photo/**Remove Background AI**/format…), and the daily
  toolbox (EMI/GST/calculators/converters/notes…).
- Remove Background uses a **bundled** AI model (`public/vendor/imgly/`, ISNet
  quint8 + ONNX Runtime WASM) — no CDN call, verified.
- OCR uses the bundled Tesseract engines + `eng.traineddata`.
- No login wall: desktop mode unlocks every tool locally (no Supabase calls).
- Cross-origin isolation is on, so OCR / AI use multi-threaded WASM (faster).

## Desktop essentials

- Native window (1280×820, resizable, min 940×620), app icon, single-instance.
- Left sidebar navigation by default (the app's own rail), responsive grids that
  use the window width (4–5 tool columns on large monitors).
- **File ▸ Open files…** (Ctrl+O) → native open dialog → routes files to the right tool.
- **Drag & drop** files anywhere on the window to open them.
- Every export shows a native **Save-as** dialog.
- Edit menu (undo/redo/cut/copy/paste), View menu (zoom, full-screen, reload, DevTools).
- External links open in the system browser, never inside the app.
- Keyboard focus rings, native scrollbars, Ctrl+K tool search (the app's own).

## How desktop mode is wired (Android/web unaffected)

The Electron main sets a `PaperKitDesktop/1.15` user-agent token. `src/lib/desktop.js`
detects it; every desktop hook is a no-op otherwise, so the Android APK and website
behave exactly as before.

- `src/lib/account.jsx` — desktop skips Supabase session/profile; `canUse` is always
  true; notifications/posters/banner/toolbox fetches return empty (no network).
- `src/lib/update.js` — desktop update check returns "install a newer release".
- `src/lib/bg-removal.js` — desktop points imgly `publicPath` at the local bundle.
- `src/lib/native.js` — desktop wires drag & drop / native open, skips Android chrome.
- `src/desktop.css` — windowed polish, scoped to `body.desktop`.

## Rebuild from source

```bash
cd paperkit
npm install
npm run build                 # builds ../dist (includes public/vendor/imgly)
cd desktop
npm install                   # downloads Electron + electron-builder
cp -r ../dist app             # stage the web app
npx electron-builder --win portable   # -> release/PaperKit-Desktop-<ver>.exe
```

Notes:
- `signAndEditExecutable: false` lets it build on Linux without Wine.
- `compression: "store"` avoids the OOM that LZMA caused on the low-RAM build box.
  On a machine with more RAM, set `"compression": "maximum"` for a ~150 MB exe.
- Keep the same app icon (`icon.png` / `icon.ico`).

## Verify

- `node test-desktop.mjs` (from `desktop/`) serves `../dist` with the same isolation
  headers + desktop UA and checks: login bypass, tools render, Remove Background
  uses **no CDN**, no Supabase calls, cross-origin isolation, zero page errors.
  Last run: **11/11 PASS**.
