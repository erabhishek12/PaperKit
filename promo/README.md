# PaperKit website (Netlify-ready)

This whole folder is the site. Deploy by dragging it onto Netlify (site: **paperkittoll**).

## What's inside
- **20 pages** — home, features, tools (all 99, live search + filters), download,
  android, desktop, **setup hub + Android setup + Windows setup + how-to-use**,
  guides index + 3 SEO guide articles, FAQ, about, privacy, terms, contact, 404.
- **Setup guides with screenshots** — `setup-android.html` and `setup-windows.html`
  walk through install step by step, including the "dangerous app" / Play Protect /
  SmartScreen "unknown publisher" warnings (More info → Run anyway, Install anyway),
  SHA-256 verification, and first-run setup. `how-to-use.html` covers daily use on
  phone and PC. Screenshots live in `assets/setup/` (18 PNGs): real app captures plus
  labelled "Reference screen" recreations of OS dialogs (exact wording varies by
  OS version). Regenerate them with `cd ../paperkit && node make-setup-screens.mjs`
  while the app dev server runs on :5173.
- **SEO** — unique titles/descriptions/canonicals, Open Graph + Twitter cards,
  JSON-LD (SoftwareApplication, FAQPage, HowTo, Article, BreadcrumbList, ItemList),
  `sitemap.xml`, `robots.txt`, `site.webmanifest`, `_headers` (cache + security),
  `favicon.svg`, `assets/og.png` (1200×630 social card).
- **Animations** — aurora hero, scroll reveals, animated counters, typing rotator,
  tool marquee, floating phone mockups, hover lifts. All respect reduced-motion.
- **`PaperKit-1.15.apk`** — the current release (34.1 MB, signed, SHA-256 in download page).
- **`app-update.json`** — fallback update manifest (the app prefers the Admin Panel config).

## Deploy
1. Netlify → your site → **Deploys** → drag this folder.
2. After deploy, submit `https://paperkittoll.netlify.app/sitemap.xml` in Google Search Console.

## Publishing a new app version
1. Upload the new `PaperKit-<ver>.apk` into this folder (or Netlify directly).
2. In the app: **Admin Panel → App Update** → fill version/URL → auto-fill hash → Publish.
   (One-time setup: run `paperkit/supabase/app-update.sql` in Supabase.)
3. Optionally regenerate the site so the download page shows the new version:
   edit `gen/layout.py` (VER/CODE/APK), then `python3 build-site.py`.

## Regenerating the site
```bash
python3 build-site.py
```
Reads APK size/hash from `/tmp/apk-meta.json` when present. Content lives in
`gen/content_main.py` and `gen/content_more.py`; design in `assets/styles.css`.
