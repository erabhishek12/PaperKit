# Verification

Historical workspace verification for the shipped builds:

| Suite | Recorded result | Scope |
|---|---|---|
| Promo v5 | 165/165 | Pages, SEO/structured data, links, setup media and mobile layouts |
| Desktop picker regression | 14/14 | Desktop-mode browser checks including picker visibility |
| Android/app suite | 29/29 | Recorded app verification; not a replacement for full device QA |

These are recorded results for the prepared release, **not invented live GitHub CI badges**, nor a guarantee for every future clone. The first GitHub CI run checks a fresh dependency install, the web build and promo generation. Additional native checks should be run before subsequent releases.

Developer Playwright scripts are included at the root and in `desktop/`. Many historical scripts used workspace-specific paths/ports; inspect each before running. `audit-site-v5.mjs` supports `PROMO_DIR`, `PROMO_BASE` and `AUDIT_OUTPUT` in this publication.

```bash
# In one terminal:
python3 -m http.server 5174 --directory promo
# In another, after npm ci:
npx playwright install chromium
node audit-site-v5.mjs
```

The v5 suite checks local release binaries too. Download the APK/EXE into `promo/` from Releases before running the full suite; binaries are intentionally not Git-tracked. Desktop checks also need the web build and their documented serving environment.

## Manual release QA

- Android install/update, native OAuth callback, permission prompts and file sharing.
- Windows first launch, file picker, drag/drop, Save As and unsigned-app warning behaviour.
- Keyboard navigation, reduced motion, no overflow and accessible names.
- Supabase RLS, admin/regular-user separation and update feed validation.
- Dependency vulnerability and licence review (not replaced by the functional tests).

## Publication dependency audit

`npm audit` reported 11 findings (1 critical, 8 high, 1 moderate, 1 low). See [known issues](KNOWN-ISSUES.md). A successful build is not a clean security audit.
