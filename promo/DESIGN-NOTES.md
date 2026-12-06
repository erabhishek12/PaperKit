# PaperKit promo v4 — design notes

v4 restructure: **one topic per page.** Home is slim (hero + 6 explore cards + close CTA);
deep content lives on dedicated pages. New pages: `download.html` is now a two-platform hub,
`android.html` carries the full APK flow (install steps, changelog, SHA-256, FAQ), and
`desktop.html` carries the Windows app (offline engines, computer essentials, SmartScreen
note, real desktop-mode screenshot `assets/desktop-app.png`, 5-item FAQ, Windows JSON-LD).
Privacy stats band moved to `privacy.html`; developer hero moved to `about.html`; showcase
and customization sections moved to `features.html`. Nav: Features · Tools · Windows ·
Guides · About + "Get the app" → hub. The 371 MB `PaperKit-Desktop-1.15.0.exe` ships inside
`promo/` so one Netlify drag deploys site + APK + EXE together (note: ~100 GB/mo free
bandwidth ≈ 270 EXE downloads; move the EXE to GitHub Releases if that becomes a limit).
New CSS components: `.explore/.xcard`, `.platforms/.platform`, `.desktopframe` — all on
existing tokens, 4px spacing, nested radius = outer − padding.

Verification v4: `paperkit/audit-site-v4.mjs` — **119/119 PASS**; sloplint **0 FAIL / 0 WARN**
(17 files). Screenshots: `paperkit/audit-v20/v4-{home,download,android,desktop,mobile}.png`.

---

# PaperKit promo v3 — design notes (base)

Direction: **PaperKit sky.** The commissioned poster hero (chibi hiker, paper clouds, sky-to-sea)
is the brand world. Full-bleed media scene, left-aligned white copy, one cream italic accent word
(`documents.`), quiet ink/white chrome. Real product photography and the app's own full-colour tool
icons lead; no emoji, no decorative SVG, no gradient headlines, no aurora blobs.

## Anti-slop rules applied (distilled from three high-star repos)

Learned from these GitHub repos before designing. Repos pruned from the workspace to fit the
snapshot cap; their rules are preserved here. Credit where due:

- **hallmark** — github.com/nutlope/hallmark (MIT). Floor rules: all colour/font values as `:root`
  tokens; no `transition:all`; never animate width/height/top/left; `overflow-x:clip`; image tracks
  `minmax(0,1fr)`; instant `:focus-visible`; reduced-motion + no-JS content visible; no invented
  metrics; no tracked-caps labels, middle-dot meta, emoji icons, purple-blue gradients or
  card-in-card; hero headline + sentence + CTA visible at 1280×800; capped centred container.
  Verified with its `sloplint.mjs`: **0 FAIL, 0 WARN** across all 15 files (2 documented waivers,
  7 dismissals, product-data notes).
- **unslop** — github.com/heydamir/unslop (CC-BY-4.0, credit: Damir). Nine ordered passes: spacing
  on a 4px grid; one tinted neutral ramp + one accent ≥4.5:1; one icon set at 1.5 stroke; copy with
  no hype words, sentence case, no dashes; type 400–600; asymmetric hero with real app proportions;
  nested radius = outer − padding; real product/scene visuals; motion transform+opacity only, one
  entrance, no loops.
- **taste-skill** — github.com/Leonxlnx/taste-skill. House rules: no captions under images; every
  visual renders at 1440/1024/768/390; one section per screen; equal content edges; hover
  micro-anims (2px card lift, 1.02 photo zoom, button press); real photographs lead; real
  full-colour icons; copy first (h1 names category + buyer, one hard fact on the first screen,
  buttons = verb + object).

## Tokens (assets/styles.css)

sky `#2f6fe4` · sky-2 `#4d8bff` · sky-deep `#1b4fc0` · sky-ink `#17408f` · sky-soft `#e8f0fe`
ink `#10233f` · ink-2 `#41546f` · ink-3 `#7c8ba1` · paper `#fbfcff` · surface `#fdfeff`
surface-2 `#f2f5fb` · line `#e3e9f4` · sun `#f6b93b` · cream `#ffe9b0` · grass `#3f9d4f`
white `#f8faff` (tinted, never pure #fff). Wrap 1180px. Fonts self-hosted: Bricolage Grotesque
(display) + Hanken Grotesk (body). All rgba/hex literals lifted into `:root` (Hallmark floor 48).

## Verification

- `paperkit/audit-site-v5.mjs` — **165/165 PASS** (20 pages, SEO, JSON-LD, catalog search/filter,
  hero viewport fit, nav solid, reveals, toast, SHA-256, changelog, HowTo LD, mobile no-overflow,
  burger, no-JS visibility, reduced-motion, zero page errors, plus: setup/how-to pages with
  8+ screenshot steps each, lazy images decode, warning anchors, Get-FileHash block,
  every local link/image resolves on disk, sitemap covers the new pages).
- Hallmark sloplint: 0 FAIL / 0 WARN on all 20 HTML files + styles.css.
  Step numbers on setup pages are CSS counters (not HTML eyebrows) to satisfy the eyebrow rule.
- Screenshots: `paperkit/audit-v20/v4-*.png` and `v5-*.png` (incl. full-page setup guides).

## Setup-guide screenshots

`assets/setup/` holds 18 PNGs made by `paperkit/make-setup-screens.mjs` (Playwright, needs the
app dev server on :5173). 12 are labelled **"Reference screen"** recreations of OS dialogs
(Play Protect, unknown sources, SmartScreen, Edge download warning, PowerShell hash, Save-as) —
real OS dialogs cannot be captured in this environment, and exact wording varies by OS version,
so they are honestly badged and a callout explains this on each page. 6 are real app captures
(phone home/tool/image, desktop home/picker/result). Never present the recreations as genuine
device screenshots.

## Build

`python3 build-site.py` regenerates all 20 pages + sitemap/robots/manifest/_headers/app-update.json
+ og.png (composited from hero-poster.jpg). Catalog + APK meta load from `/tmp/*.json` when present,
else from the persisted copies in `gen/data/` (tools-catalog.json: 99 tools = 48 PDF + 21 image +
30 daily; apk-meta.json: size + sha256), so the folder rebuilds standalone.
