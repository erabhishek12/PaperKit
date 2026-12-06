# Build from source

## Requirements

- Node.js 24+ and npm; run `npm ci` at the repository root.
- Python 3 for the promo generator; Pillow is optional for regenerating the already-committed OG image.
- Android: JDK 21, Android SDK 35, build-tools and platform-tools. Set `ANDROID_HOME` and `JAVA_HOME`.
- Windows packaging: install the separate dependencies in `desktop/` with `npm ci` there.

The original build workspace used Linux. Native Windows/Android dialogs still need real-device testing. Build reproducibility means a documented recipe, not a guarantee of byte-identical signed outputs.

## Web

```bash
npm ci
cp .env.example .env
# Edit .env with your own public Supabase URL and publishable key.
npm run dev
npm run build
npm run preview
```

Output: `dist/`. Vite's dev server accepts network hosts for remote preview; restrict this setting if deploying development tooling on an untrusted network. Do not deploy a dev server as production hosting.

## Android

```bash
npm ci
npm run build
npx cap sync android
cd android
# Set JAVA_HOME and ANDROID_HOME; use your SDK path in local.properties if needed.
./gradlew assembleDebug
```

On Windows use `gradlew.bat`. Debug output is `android/app/build/outputs/apk/debug/app-debug.apk`.

### Your own release signing

Copy `android/keystore.properties.example` to `android/keystore.properties` and point it at **your private** keystore. Then run:

```bash
cd android
./gradlew assembleRelease
# Optional Play Console upload bundle (not supplied as a prebuilt artifact):
./gradlew bundleRelease
```

The original release signing key is deliberately excluded. A newly generated key cannot update an existing installation signed with the author's key. Never commit signing passwords or the keystore. The existing Gradle configuration disables release lint checks from the constrained build environment; perform a separate Android lint/security review before a production release.

## Windows portable application

```bash
npm ci
npm run build
cd desktop
npm ci
```

Stage the web build (cross-platform):

```bash
node -e "const fs=require('fs');fs.rmSync('app',{recursive:true,force:true});fs.cpSync('../dist','app',{recursive:true})"
npx electron-builder --win portable
```

Output: `desktop/release/PaperKit-Desktop-1.15.0.exe`. The current config uses store compression and no executable signing. The release is portable, not an installer. Windows may show an unknown-publisher warning. Do not claim code-signing or SmartScreen reputation that has not been established.

## Promo website

```bash
python3 promo/build-site.py
python3 -m http.server 5174 --directory promo
```

The generator includes persisted tool-catalogue and APK metadata in `promo/gen/data/`. Temporary metadata under `/tmp` is used when present; remove stale temporary inputs for a clean regeneration. `promo/_redirects` maps APK/EXE paths to GitHub Release downloads on Netlify. Other hosts must configure equivalent redirects or copy the release binaries into the deployed site root.

Screenshots can be regenerated with `node make-setup-screens.mjs`; run the app dev server on port 5173 first. OS warning screens in the guides are explicitly labelled recreations.
