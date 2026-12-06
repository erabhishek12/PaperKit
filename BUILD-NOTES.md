# PaperKit v1.13 — Build & Release Notes

## What's new in v1.13 (fix batch)
1. **Google login/signup fixed.** Root causes: (a) supabase-js defaulted to the `implicit` flow while the native callback only parsed PKCE `?code=`, so no session was created; (b) `paperkit://auth-callback` was **not** in Supabase → Auth → URL Configuration → Redirect URLs, so Supabase fell back to the project **Site URL** (the other/BEU BABA project). Fix: explicit `flowType:'pkce'`, callback handles both `?code=` and `#access_token`, cold-start `getLaunchUrl()` handled, browser auto-closes, errors surfaced. **One-time dashboard step:** add `paperkit://auth-callback` (and your web origin) to Redirect URLs — see `SUPABASE-SETUP.md`.
2. **Navbar touch interactions.** Desktop-only hover lifts/sticky hover are disabled under `@media (hover:none),(pointer:coarse)`; replaced with native-feeling `:active` press feedback.
3. **Status bar area.** System status + navigation bars now match the live app surface (`native.js` reads `--bg`; `values/` + `values-night/` colors + `windowLightStatusBar/NavigationBar`), and on phones the top bar sits flush under the status bar so they read as one native header.
4. **Admin image uploads + URL support.** Root cause: the `paperkit` storage bucket did not exist (`NoSuchBucket`). Added idempotent `supabase/fix-storage.sql` (bucket + policies + grants). `adminUpload` now validates type/size, sets contentType, and returns actionable errors. `ImageField` gained **Upload file / Image link** modes with preview + validation, used by posters, banner and toolbox icons.
5. **Dark-mode customization.** `accentVars` now scales luminance **preserving hue** (the old white-mix loop made every accent a similar pale tint). Surfaces, borders, glass and glows are accent-tinted via `color-mix(var(--primary))`, so each colour visibly re-skins cards/containers/text/borders. Verified: blue/rose/green produce 3 distinct primaries AND 3 distinct surfaces.
6. **Settings outlines.** Removed the partial top-highlight `::before` on settings containers and gave `.setrows/.setid` complete, unbroken borders + consistent spacing; segmented rows wrap cleanly.
7. **Toolbox moved to Settings.** Removed from the default navbar/tab bar. Settings → "Other Toolbox" has an Open row plus a per-user "Show Toolbox in navbar" switch (namespaced by account id); enabling adds it back to the navbar.
8. **File share caption + link.** Native share now passes `text` (bilingual caption) **and** `url` explicitly; caption+link also copied to clipboard as a fallback for receivers that drop `EXTRA_TEXT` with a file stream.
9. **Share Plus popup.** Opens immediately (auto delay 6s→1.2s; post-task 900ms→250ms; task debounce 10min→20s), shows **English + Hindi** together, Esc/backdrop close, focus management. Verified open ≈65ms.


## Deliverables (in `/home/user`)
| File | Size | What |
|---|---|---|
| `PaperKit.apk` | 39,060,106 B | Installable Android APK (v1.13 / versionCode 14, targetSdk 35) |
| `PaperKit.aab` | 35807027 B | **Signed** Android App Bundle for Play Store upload (jar verified) |
| `paperkit/supabase/fix-storage.sql` | — | One-shot fix for Admin image uploads (creates `paperkit` bucket + policies) |
| `promo/` | folder | Self-contained premium promo page (`index.html` + `PaperKit.apk` + source `assets/`) |
| `paperkit/supabase/schema.sql` | 7.7 KB | One-shot backend: tables + RLS + storage + admin seed |

## What's new in v1.12
- **Accounts (Supabase).** Google + email/password login & signup on your existing project. Browsing every tool is open; **using** a tool requires a completed profile (proper name, working profession, auto-synced email, compulsory contact number). Only PaperKit rows are touched (`paperkit_*` tables) — the other project's data is untouched. See `SUPABASE-SETUP.md`.
- **Admin panel (in-app).** Logging in with the admin email (`abhishekyadav954698@gmail.com`) reveals an Admin Panel; regular users never see it. Manage user records, send notifications, edit the hero banner, add/delete posters (image + optional redirect button + close button + visibility duration), and a **Toolbox** section where each tool's icon / link / about is editable — no code changes needed.
- **Notifications.** Admin-sent notifications reach users via an in-app inbox + native local notifications (`@capacitor/local-notifications`). No FCM server needed.
- **Share.** Auto "share with friends/family" prompt with the live download link (`https://paperkittoll.netlify.app/`) and the PLISS bear GIF; a share prompt after completing a save/share; and a cute caption + APK link attached when a user shares their own file.
- **Toolbox.** A dedicated, admin-manageable section of external tools (icon + link + about per entry).
- **Dark-mode fix.** Removed the zigzag/jagged banding inside cards/containers — solid stage + tuned dark glass (72% opacity, blur 18, saturate 115%).
- **Customization restored.** All previously requested appearance controls are present (12 accents incl. custom, 4 font scales, 3 corner styles, 4 tool layouts, nav/topbar modes, animations, haptics).
- **Developer contact cleanup.** WhatsApp/phone number removed app-wide and from the promo.

## What's new in v1.11
- **Full app customization** (Settings → new groups):
  - *Your colour* — 10 accent presets + a native colour picker for **any** colour. Buttons, chips, glow and ambient light all derive from the pick (auto-brightened for dark mode, auto-darkened for light to keep contrast).
  - *Navigation* — Top bar **or** vertical left rail (wide screens); option to **hide the top bar** (bottom bar stays).
  - *Tool layout* — Grid / List / Circle bubbles / Compact.
  - *Comfort* — content size (S/M/L/XL), corner roundness (Round/Soft/Sharp), animations on/off, **haptic feedback** on/off, tool descriptions on/off, animated hero on/off, and a one-tap appearance reset.
- **Haptics** — `@capacitor/haptics` wired into nav taps, theme/accent/layout picks, toggles, and tool success/failure. Respects the user's switch; web fallback uses `navigator.vibrate`.
- **Source protection (BLA)** — see below.
- Bundle split into per-package vendor chunks (faster granular loading + enables low-memory hardening).

## BLA (bla-agents 3.6.1) hardening — what was done
Exact 5-step protocol executed:
1. **setup** — MCP server + `blind-llm-agents` skill registered (Claude Code + Codex).
2. **audit + lint** — pre-flight exposure score **98/100 UNPROTECTED**, 4,851 exposed items, 9,903 plaintext strings. Lint flagged the vendored SheetJS chunk (lane-independence gate).
3. **weave-plan → encrypt_strings + bind_scope** — AST workorder emitted; **209 sensitive strings** XOR-encrypted with the project seed; a **public bind-scope** contract injected into the entry (domains: `localhost`, `127.0.0.1`, `*.e2b.app`, `erabhi.in`, `*.erabhi.in`, `paperkittoll.netlify.app`, `*.netlify.app` — **no expiry**, so the app never time-bombs). Re-apply after any rebuild with `node scripts/bla-bind.mjs`.
4. **harden** — proprietary code shielded with decoy flows, tarpits, budget traps and opaque predicates.
5. **verify + full test battery** — equivalence proven **before** applying (see below).

### What is protected vs. left original (honest scope)
- **Protected (our code):** the app entry `index-*.js` (balanced intensity, ~1.95 MB) and `html-pdf-*.js` (balanced). These contain all of PaperKit's proprietary logic.
- **Left original (public open-source engines):** pdf-lib, PDF.js, ONNX Runtime, SheetJS, Tesseract, docx/mammoth, Lottie, React, the WASM binaries and OCR traineddata. These are third-party Apache/MIT libraries with **no proprietary IP** — hardening them only adds size and risk, so they ship unchanged.

### Equivalence proof (the gate you asked for)
Run against the hardened build vs. a fresh unhardened baseline, same environment:
- layout **50/50**, upgrade **34/34**, daily **32/32**, lottie **7/7**, real-file **35/35**, native **PASS**, customization **43/43**.
- full-e2e: hardened **54/69** == baseline **54/69** — *identical*. The 15 "failures" are an environmental crash in the AI background-removal tool (it loads a ~50 MB CDN ONNX model and the 2 GB sandbox tab OOMs); it crashes the **same way with zero hardening**, so it is not a BLA regression.
- `bla verify`: **Defense Score 92/100, all Counter-REA gates passed**, ~346× token amplification on the entry (bankrupt chunks reach ~1600×).

### Honest limitations
- **Intensity:** `bankrupt` was attempted first but its decoy weave needs >1 GB RAM per chunk and the sandbox has ~1 GB free, so the two large chunks use `balanced` (still strong: decoys + string encryption + tarpits + opaque predicates). Smaller chunks ran at bankrupt during testing.
- **Self-seal / sidecar-entangle:** BLA itself skips these for **browser ESM bundles** (they need Node `fs`/`crypto`); the engine caps the score at 92 and recommends server-side SRI for the web. This is expected, not a misconfiguration.
- A `ReferenceError: Cannot access 'C' before initialization` seen mid-build was traced to an over-aggressive **source chunk split** (circular cross-chunk deps), **not** BLA — fixed by splitting only `node_modules` vendors.

### Restore / re-harden
- Original (pre-hardening) entry/html-pdf backed up at `/tmp/bla-original-backup/` (session-local).
- Re-harden scripts: `scripts/bla-protect-one.mjs`, `scripts/bla-protect-all.mjs`, `scripts/bla-loadcheck.mjs`, `scripts/serve-hardened.mjs`.
- Project seed: `bla.config.json`. BLA needs Node 22+ (used `/tmp/node24`).

## Play Store signing — KEEP THESE SAFE
The AAB is signed with a release keystore. **You need this exact keystore + passwords to publish updates.**
- Keystore: `android/app/paperkit-release.keystore`
- Alias: `paperkit`
- Store & key password: `YOUR_PRIVATE_SIGNING_PASSWORD`
- Validity: 10,000 days (until 2054) · CN=Abhishek Kumar, O=erabhi, L=Patna, ST=Bihar, C=IN
- SHA-256: `8D:24:D1:A3:9D:A4:EC:84:36:3D:6D:4B:FF:4C:AF:0F:44:21:21:A6:AF:49:9E:F5:38:42:B9:F9:F1:C9:42:23`
- Credentials also stored in `android/keystore.properties` (referenced by `app/build.gradle`).
- **Back up the keystore file off-device.** If you lose it, you cannot update the Play Store listing. For Play App Signing, upload this AAB and let Google manage the app-signing key (this becomes your upload key).

## Rebuild recipe (low-memory sandbox)
```bash
cd paperkit
export PATH=/tmp/node24/bin:$PATH
npm run build                 # vite build (vendor-split)
node scripts/bla-bind.mjs     # re-inject bind-scope into fresh dist
node --max-old-space-size=900 scripts/bla-protect-one.mjs dist/assets/index-*.js /tmp/entry-hardened.js balanced
node --max-old-space-size=900 scripts/bla-protect-one.mjs dist/assets/html-pdf-*.js /tmp/htmlpdf-hardened.js balanced
cp /tmp/entry-hardened.js dist/assets/index-*.js && cp /tmp/htmlpdf-hardened.js dist/assets/html-pdf-*.js
node scripts/bla-loadcheck.mjs        # expect {cards:48, tdz:false, errs:0}
npx cap sync android
cd android
export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 ANDROID_HOME=/opt/android-sdk
./gradlew assembleDebug --no-daemon --max-workers=1     # APK
./gradlew bundleRelease --no-daemon --max-workers=1     # signed AAB (SEPARATE invocation)
```
`gradle.properties` is tuned to `-Xmx450m -XX:MaxMetaspaceSize=280m -XX:+UseSerialGC -XX:ReservedCodeCacheSize=64m -XX:MaxDirectMemorySize=64m` for the 2 GB sandbox. Build APK and AAB in **separate** invocations, and **stop the dev/static server first** to free RAM (the kernel OOM-killed a 974 MB java process when the server was running). Always harden from the **pristine** backup, never re-harden an already-hardened file. Use **balanced** intensity (bankrupt OOMs).
