# PaperKit design plan — v1.9 (frontend-design skill, anthropics/skills)

Skill applied: `skills/frontend-design/SKILL.md` (downloaded from GitHub).
Subject: a private paper-and-photo workshop that lives on an Android phone.
Audience: everyday users doing file chores (merge, sign, compress, ID photos)
plus quick daily math. Primary job: finish a file task fast, without uploading.

## Tokens
- Color: Ink `#4f46e5` (primary), Deep ink `#1a1b2e` (text), Paper `#f6f7fb`
  (base), Sheet `#ffffff` (cards), Stamp amber `#f59e0b` (one warm accent,
  used only for the "private" stamp + most-used flame). Dark: `#12131f` base.
- Type: system-ui stack — deliberate: a native Android app should speak
  Roboto/system, not a webfont. Scale 12 / 13 / 15 / 17 / 22 / 28, headings
  weight 700 with -0.02em tracking. No all-caps eyebrows; "DAILY" badge → "Daily".
- Layout: fixed top bar (brand + search + theme), one content column,
  grouped-card option rows (settings-app style), bottom tab bar on mobile.
- Motion: ONE orchestrated moment — the hero paper scene (sheets float,
  a rubber "Private" stamp presses down on load; tapping replays it).
  Everything else moves only in answer to an action (press, drag, toggle).
  Removed the staggered fade-up on every tool card (templated tell).
  `prefers-reduced-motion` disables the scene.

## Hero (the one bold element)
Opens with the most characteristic object in the subject's world: paper.
Three floating sheets (rules, photo block, signature squiggle) + a rubber
stamp that thumps down once. Text is a quiet time-of-day greeting, not a
marketing headline. Scene is inline SVG + CSS keyframes (no assets).

## Self-critique vs generic defaults
- Not cream/serif/terracotta; not acid-on-black; not broadsheet.
- Cards keep radius hierarchy (cards 18, controls 12, chips full).
- No middle-dot meta strings: copy is concrete ("48 tools on this phone").
- Boldness spent only on the hero; option rows are quiet and disciplined.
- Keyboard focus visible (`:focus-visible` ring), reduced motion respected.
