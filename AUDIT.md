# PaperKit — Complete Audit & Engineering Record

App: **PaperKit v1.13** · `com.paperkit.app` · https://paperkittoll.netlify.app
Method: every claim below is backed by a real build + a Playwright probe against the
running app (screenshots + geometry in `audit-v20/`). No tool/feature is marked fixed
unless it was actually exercised.

---

## 0. Source recovery (prerequisite — was blocking everything)

The working tree could **not build**: `src/App.jsx` imported 10 modules that did not
exist, and `Settings.jsx` / `history.js` predated the v1.13 feature set.

Recovered the reference implementation from the **shipped v1.13 APK**
(`promo/PaperKit.apk` → `assets/public/assets/index-*.js`), de-obfuscated the BLA
hardening (opaque predicates + encoded strings), and reconstructed readable source:

| Module | Status |
|---|---|
| `lib/history.js` | upgraded — full v1.13 DEFAULTS, `getNavPref`/`setNavPref`, `APPEARANCE_KEYS` |
| `lib/appearance.js` | reconstructed — accent derivation, `applyAppearance`, `resetAppearance`, ACCENTS/FONT_SCALES/CORNERS/LAYOUTS |
| `lib/haptics.js` | reconstructed — `tap`/`select`/`success`, native + vibrate fallback |
| `lib/account.jsx` | reconstructed — Supabase auth (email+Google), profiles, notifications, posters, banners, toolbox, admin CRUD, `AccountProvider`/`useAccount` |
| `lib/fileio.js` | upgraded — bilingual share captions, `shareApp`, promo text on share |
| `lib/notifications.js` | **new** — real Android permission flow + local-notification scheduling |
| `components/NotificationBell.jsx` | reconstructed **+ portal fix** |
| `components/SharePrompt.jsx` | reconstructed |
| `components/PosterPopup.jsx` | reconstructed |
| `components/Icons.jsx` | added 10 missing icons (bell, close, google, user, briefcase, phone, send, link, edit, logout) |
| `pages/Login.jsx` | reconstructed |
| `pages/Profile.jsx` | reconstructed |
| `pages/Settings.jsx` | upgraded — Account, Your colour, Navigation, Toolbox, Tool layout, Comfort, notification re-enable |
| `pages/Admin.jsx` | reconstructed — 5-tab CRUD console |
| `pages/Toolbox.jsx` | reconstructed |

**Result:** `vite build` passes (885 modules, ~10.6 s). Import graph: 0 missing files/exports.
Rebuilt bundle served and probed clean (`pageerrors: []`). Supabase reachable (bell shows a live notification).

---

## 1. Top navbar — responsiveness / alignment / safe areas  ✅ FIXED

**Root cause:** the mobile (touch) `.topbar` rule kept `left:12px; right:12px` from the
floating-glass era **and** set `width:100%`. With `position:fixed`, `width:100%` resolves
to the viewport, so the bar started at x=12 and ended at x=12+viewport → **12 px clipped
off the right edge on every phone size.**

**Fix:** `left:0; right:0` on the full-width mobile rule (safe-area padding preserved).

**Verified (probe, touch emulation):**
| Viewport | before (right edge) | after | overflowX |
|---|---|---|---|
| 360×640 | 372 (> 360) | **360** | false |
| 393×873 | 405 (> 393) | **393** | false |
| 412×915 | 424 (> 412) | **412** | false |

Top bar now reads edge-to-edge as one native header; status-bar safe-area inset kept.

## 2. Notification panel — position / overlay / close / scroll  ✅ FIXED

**Root cause:** the inbox reused `.confirm` (`position:fixed; inset:0`) but was rendered
**inside the top bar**, whose `backdrop-filter` creates a containing block for fixed
descendants. The overlay therefore sized to the **bar (≈58 px tall)** instead of the
viewport, pushing the panel to **y = −60 px** (off the top of the screen), behind the bar.

**Fix:** render the inbox via `createPortal(…, document.body)` so it escapes the bar's
containing block; added dedicated `.notifinbox` styles (full-screen scrim, z-index 120 >
bar's 60, panel anchored top-right under the bell, `max-height` + scrollable list,
outside-click + Escape close, body scroll-lock).

**Verified (probe):**
- Overlay: `x:0 y:0 w:360 h:640 z:120 position:fixed` (full screen, above bar).
- Panel: `y:66` (below the bell) — was `y:−60.1`. Fully visible, close button present,
  real Supabase notification rendered ("Hi 👋 / Hey 👋 thank you").

## 3. Android notification permission — real runtime flow  ✅ IMPLEMENTED (device test pending)

`lib/notifications.js` + first-launch explanation in `NotificationBell`:
- On first launch (native, state `unknown`): one-time in-app explanation → "Enable
  notifications" triggers the real Android 13+ `POST_NOTIFICATIONS` request via
  `@capacitor/local-notifications`.
- Denial / "Not now" is remembered (`paperkit:notif-perm`) → **never nags again**.
- Settings → Comfort → **Notifications** row re-requests explicitly (`force:true`).
- System-notification taps route to the attached URL.

> Native runtime behaviour must be confirmed on a physical Android 13+ device; the
> browser sandbox cannot exercise the OS permission dialog. Logic is real, not mocked.

## 4. Sign-out black vertical line + border defects  ✅ FIXED

**Root cause:** the global reset was `button { font; color; cursor }` — it never reset
`border`/`background`. Every styled button (`.btn`, `.iconbtn`, …) sets its own, but the
Sign-out row is a bare `<button class="setrow setrow--link">`, so it inherited the
**browser default button border** (the black vertical lines) and default background, and
shrank to content width.

**Fix:** global `button { background:none; border:0 }` + `.setrow { width:100%; text-align:left }`.

**Verified (synthetic button.setrow probe):** `borderTop/Right/Bottom/Left = 0px`,
`background = transparent`, `width = 99.4%` of container. Black line gone; row matches
the anchor rows exactly.

---

## 7. All-99-tools audit — real fixtures  ✅ 99/99 PASS

Every tool was run one-by-one in the rebuilt app, signed in with a **real Supabase
test account** (complete profile) so the login wall opens exactly as in production.
Outputs + result screenshots saved per tool.

**File tools — 69/69** (`audit-v20/tools/`, harness `audit-all.mjs`):
48 PDF + 21 image, on real fixtures (3-page PDF w/ text + embedded photo, 800×600 photo,
420×520 portrait, OCR text image, real .docx/.xlsx/.html, AES-256 protected PDF).
Each output validated by magic bytes + page count / dimensions / alpha / text content.
Highlights: merge→6pp, split→3 files, protect/unlock round-trip, remove-bg transparency
0.563, pdf-to-word→real .docx, pdf-to-excel→real .xlsx, split-image→9 tiles. **Browser errors: none.**

**Daily tools — 30/30** (`audit-v20/daily/`, harness `audit-daily.mjs`):
21 calculators/converters verified to render a real result **and react to input changes**;
9 widgets exercised end-to-end (QR generated, stopwatch ran + lapped, countdown boxes,
4 world-clock zones, random picker, notes/to-do/shopping add, expense ₹250 logged).
**Browser errors: none.**

### Bug found & fixed during the audit — OCR language model 404  ✅ FIXED
`ocr` and `image-to-text` initially failed: tesseract fetched
`/vendor/tessdata/eng.traineddata` → **404**. Root cause: the shipped APK ships **plain**
`.traineddata` files (code uses `gzip:false`), but the working tree stored them
**gzipped** (`.traineddata.gz`) — a mismatch. tesseract.js v7 auto-detects gzip by magic
bytes and decompresses; the `gzip` flag only controls the `.gz` URL suffix.
**Fix:** `gzip:true` in `tools-image.js` + `tools-advanced.js` so it fetches the existing
`.gz` assets (also keeps the bundle ~12 MB lighter than plain). Re-tested: image-to-text
extracted "PaperKit Real OCR"; ocr produced a searchable PDF. Both pass, no errors.

> Minor observation (not a bug): calculators accept extreme inputs without crashing
> (e.g. age 12345 → negative calorie estimate, mathematically correct). Optional future
> polish: clamp physiological inputs to sane ranges.

## 9. Full UI/UX screen audit — light + dark  ✅ 44/44 PASS

Every route rendered in **both themes** at **393×873 (phone)** and **1280×900 (desktop)**,
signed in. Checked: horizontal overflow, console errors, key content present.
Screenshots in `audit-v20/screens/` (harness `audit-screens.mjs`).

Routes: home, images, daily, recent, toolbox, settings, profile, admin, login,
tool/merge (PDF), tool/emi-calculator (daily). **44/44 passed — zero overflow, zero errors.**
- Toolbox correctly shows the "being stocked 🧰" empty state (admin hasn't added tools).
- Admin correctly shows the "Admin only" gate for a non-admin account.
- Dark theme verified visually: deep-navy surfaces, readable contrast, purple accents,
  edge-to-edge top bar, bottom nav intact.

## Security probe — Supabase RLS  ✅ BACKEND SOLID (1 low-sev hardening note)

Probed the live backend with the test account (reverted all changes afterward):
- **Profile reads are row-scoped** — a user sees only their own profile (no PII leak). ✅
- **Admin-only writes are RLS-protected** — inserting into `paperkit_posters` /
  `paperkit_banners` returns **403** even after self-setting `is_admin=true`. ✅
- **Low-severity hardening note:** the `is_admin` column on `paperkit_profiles` is
  self-settable, so a user can make the **admin console UI** appear (client gate
  `isAdminEmail(email) || profile.is_admin`). But every privileged operation is still
  blocked by RLS and no extra data is readable, so there is **no real escalation**.
  Recommend a column guard so the UI gate can't be spoofed:
  ```sql
  -- prevent non-admins from changing their own is_admin
  create or replace function paperkit_guard_is_admin() returns trigger language plpgsql as $$
  begin
    if new.is_admin is distinct from old.is_admin
       and coalesce(auth.jwt()->>'email','') <> 'abhishekyadav954698@gmail.com' then
      new.is_admin := old.is_admin;
    end if;
    return new;
  end $$;
  create trigger paperkit_profiles_guard_admin before update on paperkit_profiles
    for each row execute function paperkit_guard_is_admin();
  ```

## 8. Performance pass  ✅ WITHIN BUDGET

Harness `audit-perf.mjs`, report `audit-v20/perf/`.
- **Cold load: TTI ≈ 363–386 ms**, DOMContentLoaded ≈ 131 ms (well under the 2.5 s budget).
- **Initial JS ≈ 629 KB gzipped** (1.9 MB raw) — under the master-prompt budget of 1.5 MB gz.
- **Code-splitting works:** the 3 largest engines — ONNX runtime (879 KB), xlsx (429 KB),
  office (232 KB) — are **NOT** loaded on home; they lazy-load only when a tool needs them.
- **Large-file stress, all pass, no crashes / no console errors:**
  | Tool | Input | Time | Output |
  |---|---|---|---|
  | compress | 50-page PDF | 5.6 s | 6.8 MB |
  | merge | 2×50 → 100 pages | 0.55 s | 94 KB |
  | pdf-to-images | 50-page PDF | 5.8 s | 243 KB |
  | image-resize | 4000×3000 | 0.77 s | 30 KB |
  | image-compress | 4000×3000 | 1.2 s | 128 KB |
- Heavy work runs off the UI thread (pdf.js worker, tesseract worker, ONNX wasm);
  progress is reported via `onProgress`.

> Optional optimization (not done, to avoid regressing 69/69): `pdf-lib` (376 KB) +
> `pdfjs` (350 KB) load on home because the tool registry statically imports the PDF
> tool modules. Converting their top-level imports to lazy `await import()` inside each
> `run()` would defer ~726 KB raw. TTI is already excellent, so this is left as a note.

## 5. Native "Open with" / "Share to"  ✅ IMPLEMENTED IN SOURCE (device test pending)

PaperKit now registers as a handler for PDFs and images so it appears in Android's
"Open with" chooser and the share sheet.
- **`AndroidManifest.xml`**: added `VIEW` intent filters for `application/pdf` and
  `image/*`, plus `SEND` / `SEND_MULTIPLE` filters (receive shared files).
- **`MainActivity.java`**: on cold start (`onCreate`) and warm start (`onNewIntent`),
  copies the incoming `content://` stream into the app cache and dispatches a
  `paperkit:open-file` event (retried to cover the cold-start race).
- **`lib/native.js` + `lib/incoming.js`**: reads the cached file(s) via Filesystem into
  `File` objects and routes to a sensible tool (1 PDF → reader, many PDFs → merge,
  images → images-to-pdf). **`ToolPage`** consumes them on mount (survives the login
  wall until sign-in).
- Also fixed the **auth deep-link filter** (`paperkit://auth-callback`) which was missing
  from the manifest — without it Google OAuth never returns to the native app.

## 6. In-app update system  ✅ IMPLEMENTED (JS verified; native install device-test pending)

- **`lib/update.js`**: `checkForUpdate()` polls a static JSON manifest and compares
  versions (numeric, so 1.9 < 1.10); `downloadAndInstall()` downloads the APK with
  progress, **verifies SHA-256** (refuses to install on mismatch), writes to cache, and
  opens the system installer via FileOpener.
- **`AndroidManifest.xml`**: `REQUEST_INSTALL_PACKAGES` permission + package-visibility
  `<queries>` for the installer. Android 8+ "install unknown apps" is handled by the
  system installer prompt.
- **Settings → About & legal → "Check for updates"** row + confirm dialog.
- **`public/app-update.json`**: sample manifest seeded with the real shipped APK's
  SHA-256 (`201e4fb9…`) + size (39,060,106 B), version 1.13/vc14.
- **Verified in-browser:** row renders; "up to date" toast when manifest == current;
  "Update to v1.14?" dialog with size + correct action when a newer manifest is served;
  `compareVersions` unit-checked. **No errors.**

> ✅ **APK BUILT & SIGNED** — `PaperKit-1.14.apk` (versionCode 15 / versionName 1.14,
> targetSdk 35, release-signed `CN=PaperKit`). SDK 21 + JDK 21 provisioned via
> `setup-env.sh`; `aapt` confirms all intent filters + `REQUEST_INSTALL_PACKAGES` +
> `POST_NOTIFICATIONS` are present. **On-device verification still pending** (no emulator
> here): chooser entry, cold/warm-start file delivery, the unknown-sources install prompt,
> and the Google OAuth round-trip. See `RELEASE.md` for distribution + the one-time
> reinstall caveat (v1.13 was debug-signed; the original key was lost).

## 10. Final verification record

| # | Area | Status | Evidence |
|---|------|--------|----------|
| 0 | Source recovery → buildable | ✅ | `vite build` 885 modules, 0 missing imports |
| 1 | Top navbar responsiveness | ✅ fixed | probe: right edge == viewport, no overflow (3 sizes) |
| 2 | Notification panel position | ✅ fixed | portal: overlay full-screen z120, panel y=66 |
| 3 | Android notification permission | ✅ implemented | one-time explainer + real request; POST_NOTIFICATIONS merged from plugin |
| 4 | Sign-out black line / borders | ✅ fixed | probe: border 0px, transparent bg, full width |
| 5 | Open-with / share-to + auth deep link | ✅ source | manifest + MainActivity + routing; **device test pending** |
| 6 | In-app update system | ✅ JS verified | check/download/SHA-256/install + Settings UI; **native install device test pending** |
| 7 | All 99 tools | ✅ 99/99 | `audit-v20/tools` 69/69 + `audit-v20/daily` 30/30, 0 errors |
| 8 | Performance | ✅ within budget | TTI ~370 ms, ~629 KB gz, large files pass |
| 9 | UI/UX all screens, light+dark | ✅ 44/44 | `audit-v20/screens`, 0 overflow, 0 errors |
| — | Supabase RLS security | ✅ backend solid | row-scoped profiles, admin writes 403; 1 low-sev hardening note |

### Bugs found & fixed this audit
1. Top bar 12 px right clip (left/right + width:100%) → `left:0;right:0`.
2. Notification panel trapped by top bar's backdrop-filter → portal to `<body>`.
3. Sign-out row UA border (black line) → global `button{border:0;background:none}`.
4. **OCR + image-to-text 404** on `eng.traineddata` → `gzip:true` (assets are `.gz`).
5. Missing `paperkit://auth-callback` intent filter → added (fixes native Google OAuth).
6. Stale `build.gradle` version 11/1.10 → 14/1.13.

### Pending user-side actions
- Supabase redirect URLs += `paperkit://auth-callback` (and production origin).
- Run `supabase/fix-storage.sql` (storage bucket `paperkit` 404 → admin image upload blocked).
- Apply the `is_admin` column-guard trigger (low-sev hardening, SQL above).
- Host `app-update.json` + `PaperKit.apk` at the manifest URL; bump them per release.
- Build the APK with Android SDK 21 (`setup-env.sh`): `npm run build` → `npx cap sync
  android` (regenerates `android/app/src/main/assets/public`, removed here as a stale
  build artifact) → Gradle assemble. Then run the on-device checks for §5/§6.
- A test account `paperkit.audit.tester@gmail.com` (profile only, non-admin) was created
  for the audit; delete it from the Supabase dashboard when done.

### Pending user-side actions (unchanged)
- Supabase redirect URLs += `paperkit://auth-callback`.
- Run `supabase/fix-storage.sql` (storage bucket `paperkit` currently 404 → image upload blocked).
