# PaperKit — Private PDF & Image Tools

An original, privacy-first toolbox with **48 PDF tools + 21 image tools + 30 daily-life tools (99 total)**, a built-in **PDF reader**, a **fillable-form builder**, and **live preview in every tool**. All file processing happens on-device (browser or Android WebView) — your documents are never uploaded. Optional accounts (Supabase) unlock tool usage, cloud sync and the admin panel; browsing is always open.

Built fresh with open-source engines. **No code, assets, or branding from any other app.** Feature categories (merge/split/convert…) are generic document operations.

## What's new in 1.13

- **Google login/signup fixed.** PKCE flow + robust deep-link callback; returns to *this* app instead of the shared project's Site URL. Requires the one-time Redirect-URL allow-list addition (see `SUPABASE-SETUP.md`, Step 3).
- **Admin image uploads fixed + Image-link option.** Run `supabase/fix-storage.sql` once; every Admin image field now supports **Upload file** or **Image link**.
- **Dark-mode colours are truly distinct** and re-skin surfaces, borders, cards and glows — not just buttons.
- **Touch-optimized navbar** (no desktop hover artifacts) and a **cohesive native status-bar/header**.
- **Settings polish:** complete container outlines, consistent spacing; **Toolbox moved into Settings** with a per-user "show in navbar" switch.
- **Sharing:** files carry a bilingual caption + download link; the **Share Plus** popup opens instantly and shows English + Hindi together.

## What's new in 1.12

- **Accounts & login.** Google + email/password via Supabase. Browse every tool freely; to **use** a tool you sign in and complete a short profile (name, profession, email, contact number). Only PaperKit's own tables are used, so a shared Supabase project stays safe. Setup: `SUPABASE-SETUP.md`.
- **Admin panel.** Sign in with the admin email to manage users, notifications, the hero banner, posters (image + redirect button + close + duration) and a fully editable **Toolbox** (icon / link / about per tool). Regular users never see it.
- **Notifications.** Admin announcements arrive in an in-app inbox and as native local notifications.
- **Sharing.** Friendly share prompts with the download link + PLISS bear, a post-task share nudge, and a cute caption + APK link when sharing your own files.
- **Dark-mode fix.** Card/container banding (zigzag lines) removed.
- **Full customization** restored: 12 accents (incl. custom), 4 content sizes, 3 corner styles, 4 tool layouts, nav/topbar modes, animations and haptics.
- **Promo rebuilt** in `promo/` with the taste-skill design system — real app UI, no AI-slop hero, no WhatsApp/phone contact.

## What's new in 1.11 (app 1.0.5)

- **Full customization.** Settings now lets you pick **any accent colour** (10 presets + a colour picker; the whole app re-skins instantly and stays readable in both themes), choose **Top bar or a vertical left rail**, **hide the top bar**, switch the tool grid between **Grid / List / Circle / Compact**, and tune **content size, corner roundness, animations, haptics, taglines and the hero** — with a one-tap reset.
- **Haptic feedback.** Native impact/notification vibrations on taps, picks and tool results (`@capacitor/haptics`), with a Settings switch and a web fallback.
- **Source protection (BLA).** Proprietary bundles hardened with `bla-agents` (decoy flows, tarpits, string encryption, public domain bind-scope); runtime equivalence proven against the full test battery before applying. Public open-source engines ship unchanged. See `BUILD-NOTES.md`.
- **Signed Play Store bundle.** Release keystore + `bundleRelease` produce a signed `PaperKit.aab`. Signing credentials and the rebuild recipe are in `BUILD-NOTES.md`.
- **Premium promo.** `promo.html` rebuilt with the taste-skill design system — real device screenshots, an images→PDF→extract→crop/compress animation, real tool icons and developer links.

## What's new in 1.10 (app 1.0.4)

- **Cooler "Midnight" dark mode.** A deeper blue-black base with layered surfaces, a periwinkle primary, and a single quiet indigo/teal ambient glow (the old four-colour rainbow wash is gone). Active nav, chips, cards and the bottom tab bar get subtle glows; the theme change fades smoothly. The native status bar matches.
- **Redesigned header.** The desktop nav is now a segmented control with a **pill that slides** to the active page; search became a labelled pill (with a Ctrl K hint on wide screens).
- **New interactive hero.** Instead of a static scene, the home opens with a **live pipeline** — photos merge into a PDF, a PDF fans back out into images, a photo is cropped & compressed — on a loop, with three **tappable shortcuts that stay in sync** and jump straight into the matching tool.
- **Settings, fully redesigned.** A native-style page: app identity card, **three theme preview cards** (Light / Dark / Auto with live mini-mockups), grouped rows with icons and toggle switches, a **device-storage meter**, recent-files and most-used-ranking management with **confirmation dialogs**, and a collapsible open-source engines list.
- **Standalone promo page** (`promo.html`, separate from the app): a self-contained landing page with an animated pipeline hero, real app screenshots (dark/light toggle), a **direct APK download button**, install steps and full developer details.

## What's new in 1.9 (app 1.0.3)

A deep UX & visual overhaul, guided by the **`frontend-design` skill** downloaded from GitHub (`anthropics/skills`) and applied via a written design plan (`DESIGN.md`).

- **Real AI background removal.** The old threshold-based remover is replaced with an on-device neural network (`@imgly/background-removal`, ISNet). It cleanly cuts out people, products and logos from *any* background — hair, hands and fine edges preserved. The photo **never uploads**: the model weights download once from the public CDN and inference runs locally. A **Quick (offline)** mode remains for plain backgrounds, and there's a graceful fallback if the model can't be fetched. Results are cached per image, so changing the replacement colour is instant in the live preview.
- **Animated hero, not website text.** The home now opens with a little *paper workshop*: three floating sheets and a rubber **"Private"** stamp that thumps down on load (tap to replay). One orchestrated motion moment; `prefers-reduced-motion` respected.
- **Redesigned header + real interactivity.** Search (opens a full **tool-search sheet** across all 99 tools, keyboard-navigable, `Ctrl/Cmd+K`), a **theme cycle** button (auto → light → dark) and Settings live in the top bar.
- **Redesigned controls.** Options are now a grouped settings-style card: **filled sliders** with a live value chip, **toggle switches** instead of checkboxes, and larger rounded dropdowns with chevrons. Applies to image, PDF and daily tools.
- **Drag-to-reorder + thumbnails.** In Image → PDF (and PDF page organize) you can **drag items by a grip handle** (mouse *and* touch) to set the order, in addition to arrows. Image files show **real thumbnails**, not just filenames.
- **Pages open at the top.** Route changes snap to the top instantly (no leftover scroll, no visible scroll-back).
- **Most-used tools rise to the top.** Usage is counted locally; grids and search re-sort so your favourites come first, with a small flame badge.
- **New app icon.** A flat, geometric **"Paper P"** monogram — a folded sheet on solid indigo, no gradients or gloss — regenerated at every launcher density (legacy, round, adaptive) plus a matching branded splash.

## What's new in 1.8 (app 1.0.2)

- **Feels like a native app, not a website.** Removed the web-like behaviours:
  - **No text selection on the UI** — long-press no longer highlights buttons/labels/cards like a web page (editing fields and explicit **Copy** buttons still work).
  - **No grey tap-flash**, **no long-press "copy/save image" callout**, **no image dragging**.
  - **No pinch / double-tap zoom** and **no rubber-band overscroll / pull-to-refresh** (`overscroll-behavior: none`, Android `overScrollMode: never`).
  - **Hidden web scrollbars**, keyboard-only focus rings, native-style number fields (no spinner arrows) and custom dropdown chevrons, subtle native press feedback.
  - Long-press / right-click context menu suppressed everywhere except editable fields.
- **Branded native splash screen** — PaperKit logo + wordmark on the brand gradient at every density (portrait & landscape), shown on launch and faded out once the app is ready (`@capacitor/splash-screen`).
- **Themed native status bar** — matches the light/dark app theme (`@capacitor/status-bar`), no webview overlay.

## What's new in 1.7 (app 1.0.1)

- **Fixed layout & navigation (no more left/right drift).** Root-caused and eliminated the horizontal overflow (the PDF/Image/Daily switch row was wider than the viewport on phones). Added `overflow-x: clip` guards so no page can scroll sideways.
- **Both nav bars are now truly fixed.** The top bar is `position: fixed` and stays pinned while you scroll (with a scroll-aware shadow); the bottom tab bar stays fixed above the content with safe-area padding. Content is offset so nothing hides under either bar.
- **Responsive polish:** the section switch is a centered segmented control on desktop and fits edge-to-edge on phones; the 5-item nav fits down to the mobile breakpoint; daily widgets, headlines, and tool headers scale/wrap gracefully on small screens.
- Verified by `layout-e2e.mjs` (**50/50 checks** across mobile/tablet/desktop: zero overflow, fixed & pinned bars, 5 destinations, zero browser errors).

## What's new in 1.6 (app 1.0.0)

- **New section: Daily Tools (30 everyday utilities).** A third top-level section beside PDF and Image, with its own navigation tab, search, and category chips:
  - **Money:** EMI, SIP, GST, Discount, Tip & Bill Split, Fuel Cost, Electricity Bill, Salary Converter.
  - **Calculators & Health:** Percentage, Age, GPA/Marks, BMI, Calorie Needs.
  - **Converters:** Unit (length/weight/area/volume/speed/data), Temperature, Number→Words (Indian & international), Roman Numerals.
  - **Date & Time:** Date Difference, Countdown Timer, Stopwatch (laps), World Clock.
  - **Generators:** QR Code (text/URL/Wi-Fi), Password, Random Picker (winner/number/dice/coin).
  - **Text:** Word Counter, Case Converter.
  - **Productivity (saved on-device):** Quick Notes, To-Do List, Shopping List, Expense Tracker.
  - Every calculator computes **live as you type**; widgets are fully interactive. Verified by `daily-e2e.mjs` (**32/32 checks**, correct math, zero browser errors).
- **Redesigned app icon — graphic-designer style.** A clean, intentional "paper kit" mark (stacked sheets + text lines + photo block) on a refined indigo→violet squircle, drawn precisely with canvas (`scripts/gen-logo.mjs`) — deliberately not the over-glossy AI look. Rasterized into all Android launcher densities.
- **Every tool icon is a pure raster image — no SVG.** `ToolIcon` now renders only `<img>` PNGs (with a non-SVG gradient-initial fallback). The 30 new daily icons are drawn **purely with canvas paths** (`scripts/gen-daily-icons.mjs`), matching the glass style of the existing 69. **99/99 tools have generated image icons.**

## What's new in 1.5 (app 0.9.0)

- **Original generated image icons for all 69 tools.** Every tool now has a real raster **crystal-glass PNG icon** (256×256): an AI-generated glass tile base, per-category color grading, and the tool's unique embossed glyph composited on top (`public/icons/<tool-id>.png`, generated by `scripts/gen-tool-icons.mjs`). The SVG tile remains only as an offline fallback.
- **Every tool verified one-by-one on real files.** `audit-all.mjs` runs all 69 tools individually on real fixtures (a 3-page PDF with text + embedded photo, an 800×600 photo, a 420×520 portrait, an OCR text image, real `.docx` / `.xlsx` / `.html`, and an AES-256 protected PDF), **saves every output plus a result screenshot** into `audit-v15/<tool-id>/`, and validates page counts, dimensions, formats, transparency and recognized text. **69/69 passed, zero browser errors** — see `audit-v15/AUDIT.md`.
- **Redesigned footer** — developer shoutout card (name, role, location, portfolio/GitHub/Instagram/WhatsApp/email chips) beside a **Coffee spotlight** using the supplied *Coffee love* Lottie animation, plus a legal-links bar with a privacy note.
- **Redesigned Support page** — Coffee-animation hero, "Buy me a coffee" CTA, four brand-colored ways-to-help rows, and a meet-the-developer card.
- **UI polish everywhere:** glass tool cards with category-tinted hover glow, staggered grid entrance, hairline top highlights on glass surfaces, button lift/glow micro-interactions, result-row hover states, and a shimmering coffee button. All motion respects `prefers-reduced-motion`.

## What's new in 1.4 (app 0.8.0)

- **Bug fixes (verified on real files):**
  - **Resize Image** no longer errors when you pick cm / mm / inch / percent — width/height now reset to sensible per-unit defaults, dimensions are safety-clamped, and a **Target size (KB)** option was added. DPI shows for all physical units.
  - **Remove Background** rewritten: border-median background estimation, edge-connected flood fill, **soft alpha matting + colour decontamination** and an **Edge softness** control. Verified to actually remove the background (≈73% transparent) while keeping the subject.
  - **Crop** aspect-ratio race fixed (picking an aspect before the image finished loading no longer leaves a full-frame crop).
- **Glassmorphism UI overhaul (iOS-style):** frosted-glass floating **navbar** and **bottom tab bar**, glass cards/search/chips/footer, ambient gradient backdrop, glossy glass **tool icons**, and an enhanced **processing card with a circular progress ring**.
- **Hero section removed** — replaced by a compact glass page header.
- **New generated glass app logo** (`public/logo.png`) used in-app and rasterized into all Android launcher icons (legacy / round / adaptive).
- **Real-file audit** added: `real-e2e.mjs` runs every image tool on real raster fixtures, exercises Resize across all five units, and checks Remove Background by alpha statistics (35 checks).

## What's new in 1.3 (app 0.7.0)

- **Lottie animations everywhere.** The three supplied animations are wired into the global states: **Process.json** during processing & live-preview updates, **Success.json** on completion, **Failed.json** on errors.
- **A distinct themed Lottie for every tool family** (18 original, brand-colored, fully-offline animations: merge, split, compress, rotate, protect, unlock, scan, convert, edit, watermark, sign, image, crop, resize, business, analyze, grid, organize). Each tool page shows its own animated identity in the header. Generated by `scripts/gen-lottie.mjs`; mapped per-tool in `src/lib/animations.js`.
- **Creative icon for every tool.** All 69 tools now have a unique gradient-tile SVG icon (`src/components/ToolIcon.jsx`) — category color-coding + a distinct hand-drawn glyph. Used on the tool grid and Recent files.
- **New app logo + Android launcher icons.** The logo now represents PDF + image tools (document + photo badge + sparkle). Branded legacy, round, and adaptive launcher icons generated at every density via `scripts/gen-icons.mjs`.
- Animations respect `prefers-reduced-motion` (static first frame) and fail silently if decorative.

## What's new in 1.2 (app 0.6.0)

- **Image tool suite (pi7-style, 21 tools):** compress to an exact KB target, increase to a minimum KB, resize (px / % / cm / mm / inch + DPI), interactive drag-to-crop, passport photos (7 presets), form/exam photos (SSC / PAN / UPSC / IBPS / NEET / signature presets with KB limits), format convert (JPG/PNG/WebP), background removal (transparent/white/red/blue), rotate & flip, image watermark (text **or logo**, color, opacity, angle, position, tiling), add text / name & DOB, adjust & effects, pixelate/censor, round corners / circle crop, borders, merge photo+signature, join images, split into a grid, image→PDF (with KB cap), image→text OCR (EN/HI), change DPI.
- **iLovePDF-parity additions:** **Excel → PDF**, **PDF → Excel** (SheetJS), **HTML → PDF** (shared typesetter with real grid tables; Word → PDF now uses it too).
- **Watermark upgrade (PDF):** text **or image/logo**, **color picker**, opacity/rotation sliders, 5 positions, repeat-tiling — all with live preview.
- **Live preview everywhere:** image tools re-render the actual output as you change any option (with size readout & savings %); visual PDF tools render a real first-page preview of the result; business docs & Excel/HTML/Word conversions preview too.
- **New navigation:** PDF Tools / Image Tools / Recent / Settings (top bar + mobile tab bar) and a **footer** with About / Privacy / Terms / Support.
- **Publish-ready pages:** About the developer (Abhishek Kumar · erabhi.in), a proper **Privacy Policy**, **Terms of Use**, and a **Support/Donate** page (Buy Me a Coffee) with portfolio / GitHub / Instagram / WhatsApp / email buttons. External links open in the system browser via the Capacitor Browser plugin.
- **More interactive animations:** shimmer progress bar with live %, pulsing status icon, spinners, card entrance/hover/press micro-interactions, heartbeat on Support — all respecting `prefers-reduced-motion`.

## PDF tools (48)

| Category | Tools |
|---|---|
| **Organize** (13) | Merge · Split · Extract Pages · Delete Pages · Reorder · Rotate · Reverse Order · N-up · Booklet · Interleave (duplex) · Resize Pages · Crop · Insert Blank Pages |
| **Convert** (12) | Images → PDF · PDF → Images · Extract Text · Extract Images · **OCR (EN/HI)** · Text → PDF · Grayscale · **PDF → Word** · **Word → PDF** · **Excel → PDF** · **PDF → Excel** · **HTML → PDF** |
| **Optimize** (4) | Compress (re-encode) · Lossless Compress (qpdf) · Fast Web View (linearize) · Repair |
| **Edit** (9) | Page Numbers · **Watermark (text/image, color, tiling)** · Metadata · Header & Footer · **Sign (draw)** · Flatten · Overlay / Letterhead · Remove Blank Pages · **Make Fillable** |
| **Security** (4) | **Protect (AES-256)** · **Unlock** · **Redact (true removal)** · Sanitize |
| **Business** (3) | Invoice · Quotation · Receipt |
| **Analyze** (3) | PDF Inspector · Compare PDFs · **PDF Reader** |

## Image tools (21)

Compress (target KB) · Increase Size (KB) · Resize · Crop (interactive) · Passport Photo · Form/Exam Photo · Convert Format · Remove Background · Rotate & Flip · Watermark Image · Add Text / Name & DOB · Adjust / Effects · Pixelate · Round Corners / Circle · Add Border · Merge Photo + Signature · Join Images · Split Image (Grid) · Image → PDF · Image → Text (OCR) · Change DPI.

## Engines (all open source, all local)

- **pdf-lib** (MIT) — create/edit, AcroForms
- **PDF.js** (Apache-2.0) — render/text
- **qpdf WASM** (Apache-2.0) — encrypt/decrypt/optimize/linearize
- **Tesseract WASM** (Apache-2.0) — OCR; English + Hindi models bundled in `public/vendor/tessdata`
- **SheetJS / xlsx** (Apache-2.0) — Excel ↔ PDF
- **docx** (MIT) / **mammoth** (BSD-2) — Word generation / parsing
- **Canvas 2D** — the entire image engine (no server, no AI API)

## Run on the web

```bash
npm install
npm run dev          # dev server
npm run build        # production build -> dist/
node full-e2e.mjs    # 69-tool headless functional test
node upgrade-e2e.mjs # 28-check upgrade acceptance test (navbar/footer/live preview/pages)
node native-e2e.mjs  # mocked Android bridge: Save/Open/Share
node lottie-e2e.mjs  # 21 Lottie files render + state wiring
```

## Android APK

Built with Capacitor 7 + Gradle (JDK 21, Android SDK 35). Debug APK: **`/home/user/PaperKit.apk`** — version **1.3 (versionCode 4)**, installs as an update over 1.0/1.1/1.2.

### Saving & opening files on Android

Android WebView ignores `blob:` downloads, so the app uses native plugins:

- **Save** → public **Documents/PaperKit/** (Filesystem). Falls back to the share sheet if storage permission is denied (Android ≤ 10).
- **Open** (eye) → stages in app cache, opens with your PDF/image viewer (FileOpener), falls back to share.
- **Share** → native share sheet.
- Toasts confirm each action. Works for PDFs **and images**.

### Rebuild

```bash
npm run build
npx cap sync android
cd android
JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 ANDROID_HOME=/opt/android-sdk ./gradlew assembleDebug --no-daemon --max-workers=1
# output: android/app/build/outputs/apk/debug/app-debug.apk
```

### Play Store publishing

- Set your own `appId` in `capacitor.config.json`, then `npx cap sync`.
- Generate launcher icons (Android Studio → New → Image Asset).
- Build a **signed release AAB**: `./gradlew bundleRelease` with your keystore.
- Privacy Policy / Terms / About pages are already in-app; host the privacy text at a public URL for the Play listing (the in-app page is the source of truth).
- WASM engines + language models ship inside the APK → OCR/encryption work fully offline.

## Tests

- `full-e2e.mjs` — **69/69 tools PASS** (real inputs → validated outputs).
- `upgrade-e2e.mjs` — **28/28 checks PASS** (navbar, footer, live previews reacting to option changes, watermark image+color, interactive crop drag, info pages, version, animations).
- `native-e2e.mjs` — **PASS** (Save→Documents/PaperKit with `%PDF-` magic, Open→cache+FileOpener, Share.share).

## Roadmap

PDF↔PowerPoint, full PDF text editor, PDF/A conversion, batch mode, more OCR languages. (Cloud/AI features from commercial suites are intentionally out of scope — PaperKit stays 100% on-device.)
