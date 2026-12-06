# PaperKit 1.15 — Release & Update Guide

## 📦 The APK
- **File:** `promo/PaperKit-1.15.apk` (34.1 MB / 35,791,814 bytes) — kept in the website
  folder so the Netlify deploy is drag-and-drop ready.
- **Package:** `com.paperkit.app` · **versionName 1.15** · **versionCode 16**
- **minSdk 23** (Android 6+) · **targetSdk 35** (Android 15)
- **SHA-256:** `36686d11c3dde21caee489b4f935c03e5a7c8c9f5f42996059c6cacba9412b66`
- **Signed:** release key `CN=PaperKit` (cert SHA-256 `175b7c81dfad19ddcf56ebba72e716ab9733e33ee44c9b7fd060798d712bcb53`)
- Same key as v1.14 → **installs seamlessly over v1.14**, keeping all data.

### What's new in 1.15 (all device-reported issues fixed & browser-verified 29/29)
1. **Notification permission** — asked at most once. The OS permission state is the
   source of truth; granted/denied is respected on every launch. Background notification
   scheduling never requests permission.
2. **Appearance** — every option now applies live: tool layout (grid/list/circle/compact),
   taglines, hero, corners (cards + bars), accent, content size, animations, nav style,
   hide top bar. **Delete button** added to the notification centre (per-device).
3. **Admin-published updates** — new Admin Panel → **App Update** tab. Version, notes,
   URL, size and SHA-256 are all set there; the app reads them from Supabase.
4. **Top-bar overlap fixed** — content offset is safe-area aware and no longer scaled by
   the content-size setting; tool headers (back arrow / name / description) are always visible.
5. **Promo website rebuilt** — see `promo/` (14 pages, full SEO, animations).

---

## ⚠️ Signing — keep the keystore safe
- v1.14+ uses the release keystore `android/app/paperkit-release.keystore`.
- **Back it up off-device** together with `android/keystore.properties`.
  - store/key password: `YOUR_PRIVATE_SIGNING_PASSWORD` · alias: `paperkit` · valid until 2054.
- Losing it means users can never get a seamless update again.
- (Historical: v1.13 was debug-signed; those users needed one uninstall/reinstall for v1.14.)

---

## 🔧 ONE-TIME setup for admin-published updates (5 minutes)
1. Open **Supabase → SQL Editor → New query**.
2. Paste the contents of **`supabase/app-update.sql`** and run it.
   - Creates `paperkit_app_update` with row-level security: anyone can read the active
     release; only your admin email can write.
3. Done. You never touch SQL or JSON again.

> Until this is run, the app falls back to the static `app-update.json` on Netlify,
> and the Admin tab shows a friendly "Table missing" hint.

---

## 🚀 Shipping a new version (the easy flow)
**Your only manual file step is uploading the APK to Netlify.** Everything else is in the app.

1. **Build** the new APK (bump `versionName`/`versionCode` first — see below).
2. **Upload** `PaperKit-<ver>.apk` to the Netlify site (drag-and-drop the file into the
   site's Deploys, or add it to the `promo/` folder and redeploy the folder).
3. In the app: **Admin Panel → App Update tab**:
   - New version name (e.g. `1.16`) and version code (e.g. `17` — must increase).
   - APK URL: `https://paperkittoll.netlify.app/PaperKit-1.16.apk`
   - Tap **“Auto-fill size & SHA-256 from URL”** (or leave SHA-256 empty to skip verification).
   - Release notes → **Publish release**.
4. Users: **Settings → About & legal → Check for updates** → see notes + size →
   Download & install (SHA-256 verified, same key → data preserved).

The app checks the Supabase config first; the Netlify `app-update.json` is only a fallback.

### Building the APK (workspace toolchain)
```bash
cd paperkit
# bump src/lib/developer.js (version/versionCode) + android/app/build.gradle
NODE_OPTIONS=--max-old-space-size=1400 npx vite build
npx cap sync android
cd android
export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 ANDROID_HOME=/opt/android-sdk
./gradlew assembleRelease --no-daemon --max-workers=1
# output: app/build/outputs/apk/release/app-release.apk
cp app/build/outputs/apk/release/app-release.apk ../../promo/PaperKit-<ver>.apk
```
If the sandbox was reset, run `/home/user/setup-env.sh` first (JDK 21 / Node 24 / SDK 35).

---

## 🌐 The website (`promo/` folder)
The folder is a complete Netlify-ready site:
- 14 pages: home, features, tools (all 99, searchable), download, 3 SEO guides + guides
  index, FAQ, about, privacy, terms, contact, 404.
- Full SEO: per-page titles/descriptions/canonicals, Open Graph + Twitter cards,
  JSON-LD (SoftwareApplication, FAQPage, HowTo, Article, BreadcrumbList, ItemList),
  `sitemap.xml`, `robots.txt`, `_headers` (cache + security), web manifest, OG image.
- Already contains `PaperKit-1.15.apk` + `app-update.json` (fallback manifest).
- **Deploy:** drag the whole `promo/` folder onto Netlify (same site: paperkittoll).
- Regenerate after a version bump: `python3 promo/build-site.py`
  (reads `/tmp/apk-meta.json` for size/hash; edit `gen/layout.py` VER/CODE/APK first).

---

## ✅ Device checklist for v1.15
- [ ] Install over v1.14 → opens with data intact (no uninstall needed)
- [ ] First launch: notification prompt appears once; deny it → relaunch → no prompt
- [ ] Settings → Appearance: try layout list/circle, taglines off, hero off, corners sharp
- [ ] Open Merge PDF → back arrow + title fully visible below the top bar
- [ ] Notification centre → trash button deletes an item; stays deleted after restart
- [ ] Run `supabase/app-update.sql`, then Admin → App Update → publish a test entry
- [ ] Settings → Check for updates → sees the admin-published entry
