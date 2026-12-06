# Release checklist

1. Update app metadata (`src/lib/developer.js`), Android versionName/versionCode, root and desktop package versions/lockfiles.
2. Configure your own backend, OAuth allowlist and update feed; never commit private configuration.
3. Run functional, dependency/security and native-device checks. Review third-party licence obligations.
4. Build Android with private signing material and build the Windows portable executable. The public source is configured to use your backend; the original published binaries retain the release-time backend configuration. Exact byte-for-byte reproduction is not claimed.
5. Compute SHA-256 hashes of the final bytes. Update `promo/gen/data/apk-meta.json`, promo layout metadata and update feeds.
6. Regenerate the 20-page site. Update `promo/_redirects` to the target GitHub release.
7. Tag the corresponding source commit, create the release, and attach APK, EXE, website ZIP, checksums and dependency manifests.
8. Download assets again and verify hashes and sizes. Publish only after verification succeeds.
9. Deploy the static website separately. Uploading a GitHub repository does not automatically redeploy Netlify or run Supabase migrations.

## Published v1.15 artifacts

- Android APK: version 1.15 / code 16.
- Windows portable: version 1.15.0, fixed picker build.
- Website: 20 pages and 18 setup images.
- No prebuilt AAB or MSI/NSIS installer was available; build instructions are included instead.

Private Android signing keys are intentionally not published. Keep an encrypted offline backup under the owner's control. A public source repository is not a backup for credentials.
