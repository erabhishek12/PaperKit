import re
# Shared layout, icons, SEO helpers for the PaperKit website generator.
# Design: brand-locked sky-and-paper world. Quiet chrome; the commissioned
# artwork and real product screens carry the richness. No eyebrows, no
# tracked-capital labels, no gradient text, no orbs.
import json, html

SITE = 'https://paperkittoll.netlify.app'
TODAY = '2026-11-28'
VER = '1.15'
CODE = 16
APK = f'PaperKit-{VER}.apk'
DESKTOP = f'PaperKit-Desktop-{VER}.0.exe'  # desktop artifact uses the full 3-part version (1.15.0)
DESKTOP_MB = 370
EXE_SHA = '877b2c893fe2221ce0a87fbb60bd2f87c9d241b57ed548fdffe746b555dff44f'
DEV_EMAIL = 'abhishekyadav954698@gmail.com'

# One line-icon language for functional affordances only (1.8 stroke).
# Tool/feature visuals use the app's real PNG icons, never drawn SVGs.
ICONS = {
 'download': '<path d="M12 4v11m0 0 4-4m-4 4-4-4"/><path d="M4 19h16"/>',
 'check': '<path d="M4.5 12.5l5 5 10-11"/>',
 'arrow': '<path d="M4 12h15m0 0l-6-6m6 6l-6 6"/>',
 'menu': '<path d="M4 7h16M4 12h16M4 17h16"/>',
 'search': '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
 'shield': '<path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6l7-3z"/><path d="M9.2 12l2 2 3.6-4"/>',
 'phone': '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
 'star': '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8L12 3z"/>',
 'lock': '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/>',
 'bell': '<path d="M6 9.5a6 6 0 0112 0c0 4 1.5 5.5 1.5 5.5h-15S6 13.5 6 9.5M10 18.5a2 2 0 004 0"/>',
 'refresh': '<path d="M20 12a8 8 0 11-2.3-5.6M20 3v4h-4"/>',
 'heart': '<path d="M12 20.5s-8-4.7-8-10.4C4 6.9 6.4 5 8.6 5c1.5 0 2.7.8 3.4 2 .7-1.2 1.9-2 3.4-2C17.6 5 20 6.9 20 10.1c0 5.7-8 10.4-8 10.4z"/>',
 'file': '<path d="M6 2.5h8L19 8v13.5H6V2.5z"/><path d="M13.5 2.5V8H19M9 13h6M9 16.5h6"/>',
 'cpu': '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M9 2.5v3M15 2.5v3M9 18.5v3M15 18.5v3M2.5 9h3M2.5 15h3M18.5 9h3M18.5 15h3"/>',
 'globe': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.7 2.6 4 5.6 4 9s-1.3 6.4-4 9c-2.7-2.6-4-5.6-4-9s1.3-6.4 4-9z"/>',
 'mail': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
 'chat': '<path d="M21 12a8 8 0 01-8 8H4l2.2-3.3A8 8 0 1121 12z"/>',
 'coffee': '<path d="M17 8h1a3 3 0 010 6h-1"/><path d="M4 8h13v6a4 4 0 01-4 4H8a4 4 0 01-4-4z"/><path d="M7 2v2m4-2v2m4-2v2"/>',
 'github': '<path d="M9 19c-4 1.5-4-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 00-1.3-3.2 4.2 4.2 0 00-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 00-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 00-.1 3.2A4.6 4.6 0 004 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
 'instagram': '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.2 6.8h.01"/>',
 'wifi-off': '<path d="M2 2l20 20M8.5 16.5a5 5 0 017 0M5 12.5a9.5 9.5 0 013.4-2.2M12 8c2.8 0 5.4 1.1 7.3 3M12 20h.01"/>',
 'palette': '<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.1"/><circle cx="12" cy="7.5" r="1.1"/><circle cx="15.5" cy="10" r="1.1"/><path d="M12 21c-1.5-1.6-.6-3.4 1-3.6 2.4-.3 4-1.4 4-3.4"/>',
 'grid': '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>',
 'zap': '<path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H13L13 2z"/>',
}

def icon(name, size=20, cls=''):
    body = ICONS.get(name, ICONS['grid'])
    c = f' class="{cls}"' if cls else ''
    return (f'<svg{c} width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" '
            f'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{typog(body)}</svg>')

NAV_LINKS = [
    ('features.html', 'Features'),
    ('tools.html', 'Tools'),
    ('setup.html', 'Setup'),
    ('desktop.html', 'Windows'),
    ('guides.html', 'Guides'),
    ('about.html', 'About'),
]

def esc(s):
    return html.escape(str(s), quote=True)

def jsonld(obj):
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + '</script>'

def org_ld():
    return {
        '@context': 'https://schema.org', '@type': 'Organization',
        'name': 'PaperKit', 'url': SITE + '/',
        'logo': SITE + '/assets/logo.png',
        'email': DEV_EMAIL,
        'founder': {'@type': 'Person', 'name': 'Abhishek Kumar', 'url': 'https://erabhi.in'},
        'sameAs': ['https://erabhi.in', 'https://github.com/erabhishek12', 'https://www.instagram.com/naturelensbyabhi'],
    }

def app_ld(size_mb):
    return {
        '@context': 'https://schema.org', '@type': 'SoftwareApplication',
        'name': 'PaperKit, PDF & Image Tools',
        'operatingSystem': 'Android 6.0+',
        'applicationCategory': 'UtilitiesApplication',
        'softwareVersion': VER,
        'fileSize': f'{size_mb}MB',
        'downloadUrl': f'{SITE}/{APK}',
        'installUrl': f'{SITE}/download.html',
        'screenshot': [SITE + '/assets/home-light.png', SITE + '/assets/image-light.png', SITE + '/assets/settings-dark.png'],
        'featureList': 'Merge PDF, Split PDF, Compress PDF, OCR, PDF to Image, Image to PDF, Sign PDF, Watermark, Resize Image, Compress Image, ID Photo Maker, EMI Calculator, GST Calculator, Unit Converter',
        'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'INR'},
        'author': {'@type': 'Person', 'name': 'Abhishek Kumar', 'url': 'https://erabhi.in'},
        'isAccessibleForFree': True,
        'inLanguage': 'en',
    }

def desktop_ld():
    return {
        '@context': 'https://schema.org', '@type': 'SoftwareApplication',
        'name': 'PaperKit Desktop for Windows',
        'operatingSystem': 'Windows 10, Windows 11 (64-bit)',
        'applicationCategory': 'UtilitiesApplication',
        'softwareVersion': VER,
        'fileSize': f'{DESKTOP_MB}MB',
        'downloadUrl': f'{SITE}/{DESKTOP}',
        'installUrl': f'{SITE}/desktop.html',
        'featureList': 'Offline PDF tools, Offline image tools, AI background removal, OCR, EMI and GST calculators, drag and drop, native save dialogs',
        'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'INR'},
        'author': {'@type': 'Person', 'name': 'Abhishek Kumar', 'url': 'https://erabhi.in'},
        'isAccessibleForFree': True,
        'inLanguage': 'en',
    }

def crumbs_ld(items):
    return {
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        'itemListElement': [
            {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': SITE + '/' + u}
            for i, (n, u) in enumerate(items)
        ],
    }

def faq_ld(pairs):
    return {
        '@context': 'https://schema.org', '@type': 'FAQPage',
        'mainEntity': [
            {'@type': 'Question', 'name': q,
             'acceptedAnswer': {'@type': 'Answer', 'text': a}}
            for q, a in pairs
        ],
    }

def howto_ld(name, desc, steps):
    return {
        '@context': 'https://schema.org', '@type': 'HowTo',
        'name': name, 'description': desc,
        'step': [{'@type': 'HowToStep', 'position': i + 1, 'name': s[0], 'text': s[1]} for i, s in enumerate(steps)],
    }

def article_ld(title, desc, path):
    return {
        '@context': 'https://schema.org', '@type': 'Article',
        'headline': title, 'description': desc,
        'image': SITE + '/assets/og.png',
        'datePublished': TODAY, 'dateModified': TODAY,
        'author': {'@type': 'Person', 'name': 'Abhishek Kumar', 'url': 'https://erabhi.in'},
        'publisher': {'@type': 'Organization', 'name': 'PaperKit', 'logo': {'@type': 'ImageObject', 'url': SITE + '/assets/logo.png'}},
        'mainEntityOfPage': SITE + '/' + path,
    }

def crumbs_html(items):
    parts = []
    for i, (n, u) in enumerate(items):
        if i < len(items) - 1:
            parts.append(f'<a href="{u}">{esc(n)}</a><span aria-hidden="true">›</span>')
        else:
            parts.append(f'<span aria-current="page">{esc(n)}</span>')
    return '<nav class="crumbs" aria-label="Breadcrumb">' + ''.join(parts) + '</nav>'

def typog(html):
    return re.sub(r"(?<=[A-Za-z])'(?=[A-Za-z])", "\u2019", html)

def layout(*, path, title, desc, keywords, body, ld=None, og_type='website', active='', noindex=False):
    """path: canonical path relative to site root ('' for home)."""
    canonical = SITE + '/' + path
    prefix = '../' if path.startswith('guides/') and path != 'guides.html' else ''
    nav_items = []
    for href, label in NAV_LINKS:
        cur = ' aria-current="page"' if active == href else ''
        nav_items.append(f'<a href="{prefix}{href}"{cur}>{label}</a>')
    lds = ''.join(jsonld(x) for x in (ld or []))
    robots = 'noindex,follow' if noindex else 'index,follow,max-image-preview:large,max-snippet:-1'
    return f'''<!DOCTYPE html>
<html lang="en" data-type="software">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="page-type" content="software">
<meta name="site-kind" content="software">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="keywords" content="{esc(keywords)}">
<meta name="robots" content="{robots}">
<meta name="author" content="Abhishek Kumar">
<meta name="theme-color" content="#2f6fe4">
<link rel="canonical" href="{canonical}">
<meta property="og:site_name" content="PaperKit">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:type" content="{og_type}">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{SITE}/assets/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="en_IN">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{SITE}/assets/og.png">
<link rel="icon" type="image/png" href="{prefix}assets/logo.png">
<link rel="apple-touch-icon" href="{prefix}assets/logo.png">
<link rel="manifest" href="{prefix}site.webmanifest">
<link rel="preload" href="{prefix}assets/fonts/bricolage-grotesque.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{prefix}assets/fonts/hanken-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{prefix}assets/styles.css">
{lds}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="nav" id="nav">
  <div class="wrap nav__in">
    <a class="brand" href="{prefix}index.html"><img src="{prefix}assets/logo.png" alt="PaperKit logo" width="34" height="34">PaperKit</a>
    <nav class="nav__links" aria-label="Main">{''.join(nav_items)}</nav>
    <a class="btn btn--white btn--sm" href="{prefix}download.html">Get the app</a>
    <button class="nav__burger" aria-label="Menu" aria-expanded="false">{icon('menu', 24)}</button>
  </div>
</header>
<main id="main">
{typog(body)}
</main>
<footer class="footer">
  <div class="wrap">
    <div class="footer__grid">
      <div>
        <a class="brand" href="{prefix}index.html"><img src="{prefix}assets/logo.png" alt="" width="34" height="34">PaperKit</a>
        <p class="footer__blurb">99 PDF, image and everyday tools that run 100% on your device. On Android and Windows, your files never leave your phone or computer.</p>
      </div>
      <div>
        <h2 class="fhead">Product</h2>
        <ul>
          <li><a href="{prefix}features.html">Features</a></li>
          <li><a href="{prefix}tools.html">All 99 tools</a></li>
          <li><a href="{prefix}android.html">Android APK</a></li>
          <li><a href="{prefix}desktop.html">Windows app</a></li>
          <li><a href="{prefix}android.html#changelog">Changelog</a></li>
        </ul>
      </div>
      <div>
        <h2 class="fhead">Resources</h2>
        <ul>
          <li><a href="{prefix}setup.html">Installation and setup</a></li>
          <li><a href="{prefix}how-to-use.html">How to use</a></li>
          <li><a href="{prefix}guides.html">Guides</a></li>
          <li><a href="{prefix}faq.html">FAQ</a></li>
          <li><a href="{prefix}contact.html">Contact and support</a></li>
          <li><a href="{prefix}about.html">About the developer</a></li>
        </ul>
      </div>
      <div>
        <h2 class="fhead">Legal</h2>
        <ul>
          <li><a href="{prefix}privacy.html">Privacy policy</a></li>
          <li><a href="{prefix}terms.html">Terms of use</a></li>
          <li><a href="https://github.com/erabhishek12" rel="noopener">GitHub</a></li>
          <li><a href="https://buymeacoffee.com/im_er_abhishek" rel="noopener">Support the project</a></li>
        </ul>
      </div>
    </div>
    <div class="footer__bottom">
      <span>© <span data-year>2026</span> PaperKit · Made in Bihar, India by <a href="https://erabhi.in" rel="noopener">Abhishek Kumar</a></span>
      <span>Hero artwork commissioned for PaperKit</span>
    </div>
  </div>
</footer>
<div class="toast" id="toast">Download started, check your downloads</div>
<script src="{prefix}assets/app.js" defer></script>
</body>
</html>'''

def subhero(title_html, sub, crumbs=None):
    return f'''<section class="subhero">
  <div class="wrap">
    {crumbs or ''}
    <h1>{title_html}</h1>
    <p>{sub}</p>
  </div>
</section>'''

def close_cta(prefix=''):
    """The old site's signature close: the pliss gif, one line, one action."""
    return f'''<section class="section close">
  <div class="wrap close__in" data-reveal>
    <img class="close__gif" src="{prefix}assets/pliss.gif" alt="" width="140" height="140" loading="lazy">
    <h2>Get PaperKit</h2>
    <p>Free, private, and ready in one install. On your phone and your computer.</p>
    <a class="btn btn--sky btn--lg" href="{prefix}download.html">{icon('download', 18)} Download PaperKit</a>
    <div class="close__facts">
      <span><b>v{VER}</b> latest</span>
      <span><b>Android 6+</b> and <b>Windows 10/11</b></span>
      <span><b>0</b> uploads</span>
    </div>
  </div>
</section>'''

def faq_html(pairs):
    items = ''.join(
        f'<details data-reveal><summary>{esc(q)}</summary><div class="faq__a">{a}</div></details>'
        for q, a in pairs)
    return f'<div class="faq">{items}</div>'
