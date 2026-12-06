# Main pages: slim home, features, tools, download hub, android, desktop.
import json, os
from layout import (SITE, VER, CODE, APK, DESKTOP, DESKTOP_MB, EXE_SHA, TODAY, icon, esc, layout, subhero,
                    close_cta, faq_html, crumbs_html, org_ld, app_ld, desktop_ld, crumbs_ld, faq_ld, howto_ld)

_DATA = os.path.join(os.path.dirname(__file__), 'data')

def _load(name, fallback=None):
    for p in (f'/tmp/{name}', os.path.join(_DATA, name)):
        try:
            return json.load(open(p))
        except Exception:
            continue
    return fallback

def apk_meta():
    return _load('apk-meta.json', {'size': 35791814, 'sha256': '36686d11c3dde21caee489b4f935c03e5a7c8c9f5f42996059c6cacba9412b66'})

def mb(n):
    return round(n / 1048576, 1)

TOOLS = _load('tools-catalog.json')

def disp_name(n):
    n = n.replace(" \u2014 ", ": ").replace("\u2014", ", ")
    n = n.replace(" \u2013 ", " to ").replace("\u2013", " to ")
    return n.replace(" ,", ",").replace(" :", ":").replace("  ", " ").strip()

def tool_icon(t, size=46, prefix=''):
    return f'<img src="{prefix}assets/icons/{t["id"]}.png" alt="" width="{size}" height="{size}" loading="lazy">'

# ---------------------------------------------------------------- HOME (slim)
def home():
    m = apk_meta()
    size_mb = mb(m['size'])
    cards = [
        ('setup.html', 'download', 'Install & setup', 'Step-by-step installation for phone and PC, including warning screens.'),
        ('how-to-use.html', 'grid', 'How to use', 'Pick a tool, add files, run, save or share — on Android and Windows.'),
        ('tools.html', 'search', 'All 99 tools', 'Search the full catalogue: 48 PDF, 21 image and 30 everyday tools.'),
        ('desktop.html', 'cpu', 'Windows app', 'The same toolkit as a native computer app, running fully offline.'),
        ('features.html', 'zap', 'Features', 'The on-device PDF studio, image lab and the details that make it feel finished.'),
        ('privacy.html', 'lock', 'Privacy', 'Why nothing is uploaded, and what stays on your device. The whole model.'),
        ('guides.html', 'file', 'Guides', 'Step-by-step help for merging, compressing and converting on Android.'),
        ('about.html', 'heart', 'The maker', 'Who builds PaperKit, why it exists, and the principles behind it.'),
    ]
    explore = ''.join(
        f'<a class="xcard" href="{href}" data-reveal><span class="xcard__ic">{icon(ic, 20)}</span>'
        f'<span class="xcard__body"><strong>{t}</strong><span>{d}</span></span>'
        f'<span class="xcard__go">{icon("arrow", 18)}</span></a>'
        for href, ic, t, d in cards)
    body = f'''
<section class="hero" id="hero">
  <div class="hero__media" aria-hidden="true">
    <img src="assets/hero-poster.jpg" alt="" fetchpriority="high" width="1376" height="768">
    <video class="hero__video" muted loop playsinline preload="none" data-src="assets/hero.mp4" poster="assets/hero-poster.jpg" tabindex="-1"></video>
  </div>
  <div class="wrap hero__inner">
    <div class="hero__copy">
      <h1>A kinder way to handle your <span class="accent">documents.</span></h1>
      <p class="hero__lead">99 PDF, image and everyday tools that run entirely on your device. On your Android phone and your Windows computer. Nothing is uploaded.</p>
      <div class="hero__cta">
        <a class="btn btn--ink" href="download.html">{icon('download', 18)} Get PaperKit</a>
        <a class="btn btn--white" href="tools.html">See the tools</a>
      </div>
      <div class="hero__facts">
        <span class="fact"><b>99</b> tools</span>
        <span class="fact"><b>0</b> uploads</span>
        <span class="fact"><b>2</b> platforms</span>
      </div>
    </div>
  </div>
  <span class="hero__scroll" aria-hidden="true">Scroll<i></i></span>
</section>

<section class="section">
  <div class="wrap">
    <div class="section__head" data-reveal>
      <h2>Everything in its own place</h2>
      <p>Each part of PaperKit has a dedicated page, so you can go straight to what you need.</p>
    </div>
    <div class="explore">{explore}</div>
  </div>
</section>

{close_cta()}
'''
    ld = [org_ld(),
          {'@context': 'https://schema.org', '@type': 'WebSite', 'name': 'PaperKit', 'url': SITE + '/'},
          app_ld(size_mb), faq_ld(HOME_FAQ)]
    return layout(path='', title='PaperKit, every PDF & image tool, on your phone and computer',
                  desc='99 PDF, image and everyday tools that run entirely on your device. For Android and Windows. Merge, compress, convert, crop, sign and OCR, no uploads, no cloud.',
                  keywords='PaperKit, PDF tools Android, PDF tools Windows, merge PDF, compress PDF, image to PDF, OCR offline, private PDF app, on-device PDF editor, free PDF tools, desktop PDF app',
                  body=body, ld=ld, active='')

HOME_FAQ = [
    ('Is PaperKit really free?', 'Yes, every one of the 99 tools is free, with no ads, no watermarks on your output files and no subscription. The project is supported by optional donations.'),
    ('Do my files get uploaded anywhere?', 'No. All processing happens on your device. PaperKit has no file server at all, so there is nowhere for your documents to be uploaded to.'),
    ('Is there a computer version?', 'Yes. PaperKit Desktop brings the same 99 tools to Windows 10 and 11 as a native app that runs fully offline, including the AI background removal.'),
]

# ---------------------------------------------------------------- FEATURES
def features():
    rows = [
        ('A real on-device engine', 'PaperKit is not a web wrapper around an upload site. PDF parsing, rendering, compression and OCR all run locally, so even large files process in seconds.',
         ['No upload or download wait, files are read straight from storage', 'Works in airplane mode once installed', 'Handles multi-file jobs like batch merges and image sets'], 'assets/home-light.png', False),
        ('A complete PDF studio', 'Everything the popular PDF websites do, minus the upload: merge, split, rotate, reorder, compress, convert, watermark, sign, protect and OCR.',
         ['Merge and split with drag-to-reorder pages', 'PDF to image conversion with quality control', 'Text extraction and searchable OCR scans'], 'assets/home-dark.png', True),
        ('An image lab for real life', 'Resize for form portals, compress for WhatsApp, make passport-size ID photos, convert formats and apply clean effects, all without a cloud.',
         ['Exact KB targets for government and exam portals', 'ID photo sizes with background options', 'Batch-friendly tools for whole galleries'], 'assets/image-light.png', False),
        ('Yours to customize', 'Choose accent colours, light or dark theme, rounded or sharp corners, grid or list tool layouts, font sizes and navigation style. PaperKit adapts to you.',
         ['Twelve accent colours plus a custom colour picker', 'Grid, list, circle and compact tool layouts', 'Content size control for readability'], 'assets/settings-dark.png', True),
    ]
    splits = ''
    for title, desc, bullets, img, rev in rows:
        lis = ''.join(f'<div class="feat__item"><span class="feat__ic">{icon("check", 15)}</span><div><p>{esc(b)}</p></div></div>' for b in bullets)
        splits += f'''<div class="split{' split--rev' if rev else ''}" style="padding:clamp(36px,5vw,60px) 0">
      <div class="split__text" data-reveal><h2 class="h3like">{esc(title)}</h2><p>{esc(desc)}</p><div class="feat">{lis}</div></div>
      <div class="split__media" data-reveal data-delay="1"><div class="phone"><div class="phone__notch"></div><div class="phone__screen"><img src="{img}" alt="{esc(title)} screen" loading="lazy" width="230" height="490"></div></div></div>
    </div>'''
    extras = [
        ('bell', 'Smart notifications', 'Announcements arrive in a tidy centre you control. Delete items anytime; the app never asks for permission twice.'),
        ('refresh', 'Verified auto-updates', 'New versions are published by the developer and delivered in-app. Every download is SHA-256 checked before the installer opens.'),
        ('lock', 'Sign-in that stays out of the way', 'Browse every tool without an account. Signing in only unlocks running tools and syncs preferences, never your files.'),
        ('phone', 'Share-sheet integration', 'Share a PDF or photo from any app straight into the right PaperKit tool. Open-with files land on the correct screen.'),
    ]
    extra_html = ''.join(
        f'<div class="feat__item" data-reveal><span class="feat__ic">{icon(n, 16)}</span><div><strong>{t}</strong><p>{d}</p></div></div>'
        for n, t, d in extras)
    body = subhero('Features that put privacy first',
                   'Every capability in PaperKit exists to make document work faster without handing your files to a server.',
                   crumbs_html([('Home', 'index.html'), ('Features', 'features.html')])) + f'''
<section class="section"><div class="wrap">{splits}</div></section>

<section class="section section--tint">
  <div class="wrap">
    <div class="section__head" data-reveal>
      <h2>Designed to feel native</h2>
      <p>A calm dark mode, a clean light mode, and a settings page that bends to you. These are actual screens from the app.</p>
    </div>
    <div class="shots" data-reveal>
      <div><div class="phone"><div class="phone__notch"></div><div class="phone__screen"><img src="assets/home-dark.png" alt="PaperKit home in dark mode" loading="lazy" width="300" height="640"></div></div></div>
      <div><div class="phone"><div class="phone__notch"></div><div class="phone__screen"><img src="assets/image-light.png" alt="PaperKit image tools in light mode" loading="lazy" width="300" height="640"></div></div></div>
      <div><div class="phone"><div class="phone__notch"></div><div class="phone__screen"><img src="assets/settings-dark.png" alt="PaperKit appearance settings" loading="lazy" width="300" height="640"></div></div></div>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="section__head" data-reveal>
      <h2>Your colour, your layout</h2>
      <p>Pick any accent, move the menu, reshape the tool grid. The whole app follows instantly, in light and dark.</p>
    </div>
    <div class="split">
      <div class="split__media" data-reveal>
        <div class="phone"><div class="phone__notch"></div><div class="phone__screen"><img src="assets/settings-dark.png" alt="Appearance settings" loading="lazy" width="230" height="490"></div></div>
        <div class="phone"><div class="phone__notch"></div><div class="phone__screen"><img src="assets/home-light.png" alt="Light theme home" loading="lazy" width="230" height="490"></div></div>
      </div>
      <div class="feat" data-reveal>
        <div class="feat__item"><span class="feat__ic">{icon('palette', 16)}</span><div><strong>Any accent colour</strong><p>Twelve presets or a full colour picker. Cards, borders and glows all follow.</p><div class="swatchrow"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div></div>
        <div class="feat__item"><span class="feat__ic">{icon('grid', 16)}</span><div><strong>Four tool layouts</strong><p>Grid, list, circle bubbles or compact, whichever reads fastest.</p></div></div>
        <div class="feat__item"><span class="feat__ic">{icon('phone', 16)}</span><div><strong>Top bar or left rail</strong><p>Hide the top bar, or move navigation to a vertical rail on wide screens.</p></div></div>
        <div class="feat__item"><span class="feat__ic">{icon('check', 16)}</span><div><strong>Comfort controls</strong><p>Content size, corner roundness, animations and haptic feedback.</p></div></div>
      </div>
    </div>
  </div>
</section>

<section class="section section--tint">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>The details that make it feel finished</h2></div>
    <div class="feat" style="max-width:760px">{extra_html}</div>
  </div>
</section>
{close_cta()}
'''
    return layout(path='features.html', title='PaperKit features, on-device PDF studio, image lab and daily tools',
                  desc='Explore PaperKit features: offline PDF merge, split, compress and OCR, image resize and ID photos, dark mode, custom themes, verified updates and share-sheet support.',
                  keywords='PaperKit features, offline PDF editor, PDF OCR Android, compress PDF offline, ID photo maker, private document tools, dark mode PDF app',
                  body=body, ld=[crumbs_ld([('Home', ''), ('Features', 'features.html')])], active='features.html')

# ---------------------------------------------------------------- TOOLS
def tools():
    cards = ''
    for t in TOOLS:
        kind = t['kind']
        cards += (f'<article class="toolcard" data-kind="{kind}" data-name="{esc(t["name"].lower())}" data-cat="{esc((t["category"] + " " + t["tagline"]).lower())}">'
                  f'{tool_icon(t, 44)}'
                  f'<div><b>{esc(disp_name(t["name"]))}</b><p>{esc(disp_name(t["tagline"]))}</p>'
                  f'<span class="tag">{esc(t["category"] or kind)}</span></div></article>')
    body = subhero('All 99 tools, one search away',
                   'PDF studio, image lab and the daily toolbox. Every tool below runs entirely on your device.',
                   crumbs_html([('Home', 'index.html'), ('Tools', 'tools.html')])) + f'''
<section class="section">
  <div class="wrap">
    <div class="catalog__bar" data-reveal>
      <label class="search">{icon('search', 18)}<input type="search" placeholder="Search tools, e.g. merge, compress, EMI" aria-label="Search tools" data-toolsearch></label>
      <div class="filterchips" role="group" aria-label="Filter by toolkit">
        <button class="fchip on" data-kind="all">All</button>
        <button class="fchip" data-kind="pdf">PDF</button>
        <button class="fchip" data-kind="image">Image</button>
        <button class="fchip" data-kind="daily">Daily</button>
      </div>
    </div>
    <p class="toolcount" data-toolcount></p>
    <div class="toolgrid" data-catalog>{cards}</div>
  </div>
</section>
{close_cta()}
'''
    itemlist = {'@context': 'https://schema.org', '@type': 'ItemList',
                'name': 'PaperKit tools', 'numberOfItems': len(TOOLS),
                'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': t['name']} for i, t in enumerate(TOOLS)]}
    return layout(path='tools.html', title='All 99 tools, PDF, image and daily utilities | PaperKit',
                  desc='Browse every PaperKit tool: merge and compress PDF, OCR, sign, watermark, image resize, ID photos, EMI and GST calculators, converters and generators. All offline.',
                  keywords='PDF tools list, merge PDF, split PDF, compress PDF, PDF to JPG, image to PDF, OCR, sign PDF, watermark, resize image, ID photo, EMI calculator, GST calculator, unit converter',
                  body=body, ld=[crumbs_ld([('Home', ''), ('Tools', 'tools.html')]), itemlist], active='tools.html')

# ---------------------------------------------------------------- DOWNLOAD HUB
def download():
    m = apk_meta()
    size_mb = mb(m['size'])
    body = subhero('Get PaperKit',
                   'One toolkit, two homes. Pick your platform. Both are free, signed and run entirely on your device.',
                   crumbs_html([('Home', 'index.html'), ('Download', 'download.html')])) + f'''
<section class="section">
  <div class="wrap">
    <div class="platforms">
      <a class="platform" href="android.html" data-reveal>
        <span class="platform__ic">{icon('phone', 30)}</span>
        <h2>Android</h2>
        <p>The full toolkit in your pocket. Install the signed APK and run all 99 tools on your phone.</p>
        <div class="platform__meta"><span>v{VER}</span><span>{size_mb} MB</span><span>Android 6.0+</span></div>
        <span class="btn btn--sky">Download APK {icon('arrow', 16)}</span>
      </a>
      <a class="platform" href="desktop.html" data-reveal data-delay="1">
        <span class="platform__ic">{icon('cpu', 30)}</span>
        <h2>Windows</h2>
        <p>The same toolkit as a native computer app. Drag, drop and save files, fully offline.</p>
        <div class="platform__meta"><span>v{VER}</span><span>{DESKTOP_MB} MB</span><span>Windows 10/11</span></div>
        <span class="btn btn--ink">Get the desktop app {icon('arrow', 16)}</span>
      </a>
    </div>
    <p class="platforms__note" data-reveal>{icon('shield', 16)} Both versions process every file locally. There is no upload, no account required to browse, and no subscription.</p>
    <div class="setup-actions" data-reveal>
      <a class="btn btn--ghost btn--sm" href="setup.html">{icon('download', 15)} Installation & setup</a>
      <a class="btn btn--ghost btn--sm" href="how-to-use.html">{icon('grid', 15)} How to use</a>
    </div>
  </div>
</section>
{close_cta()}
'''
    return layout(path='download.html', title='Download PaperKit, for Android and Windows',
                  desc='Download PaperKit for Android (APK) or Windows (desktop app). 99 offline PDF, image and everyday tools, free and private on both platforms.',
                  keywords='PaperKit download, PaperKit APK, PaperKit Windows, PaperKit desktop, offline PDF tools download, private PDF app',
                  body=body, ld=[crumbs_ld([('Home', ''), ('Download', 'download.html')]), app_ld(size_mb), desktop_ld()], active='download.html')

# ---------------------------------------------------------------- ANDROID
def android():
    m = apk_meta()
    size_mb = mb(m['size'])
    hashline = f'<p class="hashline">SHA-256: {esc(m["sha256"])}</p>' if m.get('sha256') else ''
    install_steps = [
        ('Download the APK', f'Tap the download button above. The file is about {size_mb} MB and saves to your Downloads folder.'),
        ('Allow this source', 'Android will ask to allow installs from your browser or file manager. Enable “Allow from this source”, this is standard for any direct APK.'),
        ('Install', 'Open the downloaded file and tap Install. PaperKit asks only for the permissions it needs: files you pick, and optional notifications.'),
        ('Open and go', 'Launch PaperKit and pick a tool. No sign-up is needed to browse; sign in only when you want to run tools.'),
    ]
    steps_html = ''.join(f'<div class="install__step" data-reveal><div><h2 class="h3like">{esc(t)}</h2><p>{esc(d)}</p></div></div>' for t, d in install_steps)
    body = subhero(f'PaperKit for Android, v{VER}',
                   'Free, signed and verified. One APK, 99 tools, zero uploads.',
                   crumbs_html([('Home', 'index.html'), ('Download', 'download.html'), ('Android', 'android.html')])) + f'''
<section class="section">
  <div class="wrap">
    <div class="dlbox" data-reveal>
      <img class="dlbox__icon" src="assets/logo.png" alt="PaperKit app icon" width="96" height="96">
      <div>
        <h2>PaperKit for Android</h2>
        <div class="dlbox__meta">
          <span>{icon('star', 15)} v{VER} (build {CODE})</span>
          <span>{icon('download', 15)} {size_mb} MB</span>
          <span>{icon('phone', 15)} Android 6.0+</span>
          <span>{icon('shield', 15)} Signed and SHA-256 verified</span>
        </div>
        <a class="btn btn--sky btn--lg" href="{APK}" download data-dl>{icon('download', 18)} Download {APK}</a>
        {hashline}
        <div class="setup-actions">
          <a class="btn btn--ghost btn--sm" href="setup-android.html">Full setup + warning screens</a>
          <a class="btn btn--ghost btn--sm" href="how-to-use.html#phone">How to use</a>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="section section--tint">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>Up and running in a minute</h2></div>
    <div class="callout" data-reveal><b>Seeing a “dangerous app” or Play Protect warning?</b> Open the <a href="setup-android.html#warnings">Android setup guide</a> for the exact screens and safe steps.</div>
    <div class="install">{steps_html}</div>
  </div>
</section>

<section class="section">
  <div class="wrap split">
    <div class="split__text" data-reveal>
      <h2 class="h3like">Updates arrive inside the app</h2>
      <p>PaperKit checks for new versions published by the developer. When one is available you see the release notes and size, and the download is verified with SHA-256 before the installer opens.</p>
      <div class="feat">
        <div class="feat__item"><span class="feat__ic">{icon('check', 15)}</span><div><p>Check anytime: Settings → About and legal → Check for updates</p></div></div>
        <div class="feat__item"><span class="feat__ic">{icon('check', 15)}</span><div><p>Same signing key across versions, updates install over the top, keeping your data</p></div></div>
        <div class="feat__item"><span class="feat__ic">{icon('check', 15)}</span><div><p>Corrupted or tampered downloads are rejected automatically</p></div></div>
      </div>
    </div>
    <div class="split__media" data-reveal data-delay="1"><div class="phone"><div class="phone__notch"></div><div class="phone__screen"><img src="assets/settings-dark.png" alt="Update check in Settings" loading="lazy" width="230" height="490"></div></div></div>
  </div>
</section>

<section class="section section--tint" id="changelog">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>What's new</h2></div>
    <div class="changelog">
      <div class="changelog__item" data-reveal><div class="changelog__head"><span class="v">v{VER}</span><h2 class="h3like">The polish release</h2><small>{TODAY}</small></div><ul>
        <li>Notification permission is asked at most once, already-granted or denied state is respected</li>
        <li>Every appearance option now applies live: tool layout, taglines, hero, corners and more</li>
        <li>Delete button added to the notification centre</li>
        <li>Fixed the top bar covering tool headers on phones; safe-area aware offsets at every content size</li>
        <li>Updates can now be published entirely from the admin panel</li>
      </ul></div>
      <div class="changelog__item" data-reveal><div class="changelog__head"><span class="v">v1.14</span><h2 class="h3like">Verified updates and sharing</h2><small>Nov 2026</small></div><ul>
        <li>In-app update checker with SHA-256 verified downloads</li>
        <li>Open-with and share-sheet support for PDFs and images</li>
        <li>99/99 tools audited; performance and security hardening</li>
      </ul></div>
      <div class="changelog__item" data-reveal><div class="changelog__head"><span class="v">v1.13</span><h2 class="h3like">The toolkit completes</h2><small>Nov 2026</small></div><ul>
        <li>Daily toolbox reaches 30 utilities; image lab reaches 21 tools</li>
        <li>Admin panel, notification centre and poster announcements</li>
      </ul></div>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>Installing safely</h2></div>
    {faq_html(DL_FAQ)}
  </div>
</section>
'''
    ld = [crumbs_ld([('Home', ''), ('Download', 'download.html'), ('Android', 'android.html')]), app_ld(size_mb),
          howto_ld('Install PaperKit on Android', 'Install the PaperKit APK in four steps.', install_steps),
          faq_ld(DL_FAQ)]
    return layout(path='android.html', title=f'Download PaperKit v{VER} APK, free, signed and verified for Android',
                  desc=f'Download the official PaperKit APK (v{VER}, {size_mb} MB). Step-by-step install guide, SHA-256 checksum, changelog and how in-app updates work.',
                  keywords='PaperKit APK download, PaperKit Android, PDF tools APK, offline PDF app download, PaperKit latest version, PaperKit update',
                  body=body, ld=ld, active='download.html')

DL_FAQ = [
    ('Is the APK safe to install?', 'Yes. The APK is release-signed with the developer key, and every in-app update is verified against a SHA-256 checksum before installation. Always download from this official site.'),
    ('Why does Android warn about unknown sources?', 'Android shows that warning for any app installed outside the Play Store. Allow installs from your browser or file manager for this one file, then you can turn the setting back off.'),
    ('Will updates keep my data?', 'Yes, updates use the same signing key and install over the existing app, keeping settings and history. Only the very first move from an old debug build (v1.13 or earlier) needs a one-time reinstall.'),
    ('Which Android versions are supported?', 'Android 6.0 (Marshmallow) and newer, including Android 15. The app targets SDK 35.'),
]

# ---------------------------------------------------------------- DESKTOP
def desktop():
    offline = [
        ('grid', 'All 99 tools', 'The complete PDF studio, image lab and daily toolbox, identical to the phone app.'),
        ('zap', 'AI background removal, offline', 'The neural model is bundled inside the app, so Remove Background needs no internet at all.'),
        ('file', 'OCR on board', 'The Tesseract engine and language data ship with the app; scans become searchable offline.'),
        ('lock', 'No account, no cloud', 'Desktop mode unlocks every tool locally. Nothing is sent to a server, ever.'),
        ('cpu', 'Multi-threaded speed', 'The engines use all your CPU cores, so big PDFs and photos process fast.'),
        ('wifi-off', 'Truly offline', 'Once downloaded, the app never needs a connection, not even on first run.'),
    ]
    offline_html = ''.join(
        f'<div class="feat__item" data-reveal><span class="feat__ic">{icon(n, 16)}</span><div><strong>{t}</strong><p>{d}</p></div></div>'
        for n, t, d in offline)
    essentials = [
        ('phone', 'A real window', 'Resizable native window with the app icon, single-instance, and a left sidebar that uses the width of your screen.'),
        ('file', 'Open and drag & drop', 'Ctrl+O opens a native file picker, or drop files anywhere on the window to send them to the right tool.'),
        ('download', 'Native Save-as dialogs', 'Every export asks where to save, just like any desktop program.'),
        ('grid', 'Menus and shortcuts', 'File, Edit and View menus, zoom, full-screen, undo/redo, and Ctrl+K to search tools.'),
    ]
    ess_html = ''.join(
        f'<div class="feat__item" data-reveal><span class="feat__ic">{icon(n, 16)}</span><div><strong>{t}</strong><p>{d}</p></div></div>'
        for n, t, d in essentials)
    know = [
        ('download', f'About {DESKTOP_MB} MB', 'The download bundles a full browser engine plus the AI model and OCR data, so every tool works with zero network.'),
        ('shield', 'Windows SmartScreen', 'The app is not code-signed yet, so Windows may show “unknown publisher”. Choose More info, then Run anyway. See the <a href="setup-windows.html#warnings">Windows setup guide</a> for screenshots.'),
        ('cpu', 'Windows 10/11, 64-bit', 'Runs on modern 64-bit Windows. No separate browser or runtime install is needed.'),
        ('refresh', 'First launch unpacks once', 'The first run prepares a local cache; later launches open fast. To update, install a newer release.'),
    ]
    know_html = ''.join(
        f'<div class="feat__item" data-reveal><span class="feat__ic">{icon(n, 16)}</span><div><strong>{t}</strong><p>{d}</p></div></div>'
        for n, t, d in know)
    body = subhero('PaperKit for Windows',
                   'The same 99 tools, now a native computer app. Drag, drop, save, and work fully offline.',
                   crumbs_html([('Home', 'index.html'), ('Download', 'download.html'), ('Windows', 'desktop.html')])) + f'''
<section class="section">
  <div class="wrap">
    <div class="dlbox" data-reveal>
      <img class="dlbox__icon" src="assets/logo.png" alt="PaperKit app icon" width="96" height="96">
      <div>
        <h2>PaperKit Desktop</h2>
        <div class="dlbox__meta">
          <span>{icon('star', 15)} v{VER}</span>
          <span>{icon('download', 15)} {DESKTOP_MB} MB</span>
          <span>{icon('cpu', 15)} Windows 10/11, 64-bit</span>
          <span>{icon('wifi-off', 15)} Fully offline</span>
        </div>
        <a class="btn btn--sky btn--lg" href="{DESKTOP}" download data-dl>{icon('download', 18)} Download for Windows</a>
        <p class="dlbox__note">Single file, no install needed. Double-click to run.</p>
        <p class="hashline">SHA-256: {EXE_SHA}</p>
        <div class="setup-actions">
          <a class="btn btn--ghost btn--sm" href="setup-windows.html">Full setup + SmartScreen help</a>
          <a class="btn btn--ghost btn--sm" href="how-to-use.html#pc">How to use</a>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="section section--tint">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>Everything works offline</h2>
      <p>The desktop app carries its own engines and models, so not a single tool needs the internet.</p></div>
    <div class="feat" style="max-width:820px">{offline_html}</div>
  </div>
</section>

<section class="section">
  <div class="wrap split">
    <div class="split__text" data-reveal>
      <h2 class="h3like">Made for your computer</h2>
      <p>It is the PaperKit you know, adapted to a window with the conveniences a desktop app should have.</p>
      <div class="feat">{ess_html}</div>
    </div>
    <div class="split__media" data-reveal data-delay="1">
      <div class="desktopframe"><img src="assets/desktop-app.png" alt="PaperKit Desktop running on Windows" loading="lazy" width="560" height="360"></div>
    </div>
  </div>
</section>

<section class="section section--tint">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>Good to know</h2></div>
    <div class="feat" style="max-width:820px">{know_html}</div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>Desktop questions</h2></div>
    {faq_html(DESKTOP_FAQ)}
  </div>
</section>
'''
    ld = [crumbs_ld([('Home', ''), ('Download', 'download.html'), ('Windows', 'desktop.html')]),
          desktop_ld(), faq_ld(DESKTOP_FAQ)]
    return layout(path='desktop.html', title='PaperKit Desktop for Windows, 99 offline tools on your computer',
                  desc='PaperKit Desktop brings all 99 PDF, image and everyday tools to Windows 10 and 11 as a native app that runs fully offline, including AI background removal and OCR.',
                  keywords='PaperKit Windows, PaperKit desktop, offline PDF tools Windows, PDF editor desktop, offline background removal, PaperKit for PC, Windows PDF app',
                  body=body, ld=ld, active='desktop.html')

DESKTOP_FAQ = [
    ('Does it really work without internet?', 'Yes. The app bundles its browser engine, the AI background-removal model and the OCR data, so every tool runs offline, including on the very first launch.'),
    ('Why is the download so large?', 'It includes a complete browser engine plus the on-device AI model and OCR language data. That is what lets every feature work with no connection and no separate install.'),
    ('Windows says “unknown publisher”, is it safe?', 'The app is not code-signed yet, so SmartScreen shows that warning for any unsigned app. Choose More info, then Run anyway. Always download from this official site.'),
    ('Do I need an account?', 'No. Desktop mode unlocks all 99 tools locally. There is no sign-in and no cloud sync; your files stay on your computer.'),
    ('How do I update it?', 'Download and run a newer release from this page. Your settings live in a local profile, so a new version picks up where you left off.'),
]
