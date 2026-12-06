#!/usr/bin/env python3
"""PaperKit website generator. Run:  python3 build-site.py
Reads APK metadata from /tmp/apk-meta.json if present (size/sha256),
otherwise uses sensible defaults. Re-run after each APK build.
"""
import json, os, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / 'gen'))

from layout import SITE, VER, CODE, APK, TODAY, DEV_EMAIL
import content_main as cm
import content_more as mo
import content_setup as cs

def apk_meta():
    for p in ('/tmp/apk-meta.json', os.path.join(os.path.dirname(__file__), 'gen', 'data', 'apk-meta.json')):
        try:
            return json.load(open(p))
        except Exception:
            continue
    return {'size': 35791814, 'sha256': '36686d11c3dde21caee489b4f935c03e5a7c8c9f5f42996059c6cacba9412b66'}

PAGES = {
    'index.html': cm.home,
    'features.html': cm.features,
    'tools.html': cm.tools,
    'download.html': cm.download,
    'android.html': cm.android,
    'desktop.html': cm.desktop,
    'setup.html': cs.setup_hub,
    'setup-android.html': cs.setup_android,
    'setup-windows.html': cs.setup_windows,
    'how-to-use.html': cs.how_to_use,
    'guides.html': mo.guides_index,
    'guides/merge-pdf-on-android.html': mo.guide_merge,
    'guides/compress-pdf-on-android.html': mo.guide_compress,
    'guides/images-to-pdf-android.html': mo.guide_images,
    'faq.html': mo.faq_page,
    'about.html': mo.about,
    'privacy.html': mo.privacy,
    'terms.html': mo.terms,
    'contact.html': mo.contact,
    '404.html': mo.notfound,
}

def write_pages():
    for path, fn in PAGES.items():
        out = ROOT / path
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(fn(), encoding='utf-8')
        print('  wrote', path)

def write_seo_files():
    m = apk_meta()
    urls = [p for p in PAGES if p != '404.html']
    prio = {'index.html': '1.0', 'download.html': '0.9', 'android.html': '0.9', 'desktop.html': '0.9',
            'setup.html': '0.9', 'setup-android.html': '0.8', 'setup-windows.html': '0.8', 'how-to-use.html': '0.8',
            'tools.html': '0.9', 'features.html': '0.8',
            'guides.html': '0.7', 'faq.html': '0.6', 'about.html': '0.5', 'contact.html': '0.5',
            'privacy.html': '0.3', 'terms.html': '0.3'}
    sm = ['<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for p in urls:
        loc = SITE + '/' + ('' if p == 'index.html' else p)
        sm.append(f'  <url><loc>{loc}</loc><lastmod>{TODAY}</lastmod>'
                  f'<changefreq>{"weekly" if p in ("index.html","download.html") else "monthly"}</changefreq>'
                  f'<priority>{prio.get(p, "0.6")}</priority></url>')
    sm.append('</urlset>')
    (ROOT / 'sitemap.xml').write_text('\n'.join(sm), encoding='utf-8')

    (ROOT / 'robots.txt').write_text(
        f'User-agent: *\nAllow: /\nDisallow: /404.html\n\nSitemap: {SITE}/sitemap.xml\n', encoding='utf-8')

    manifest = {
        'name': 'PaperKit — PDF & Image Tools', 'short_name': 'PaperKit',
        'description': '99 PDF, image and everyday tools, 100% on-device. For Android and Windows.',
        'start_url': '/index.html', 'display': 'standalone',
        'background_color': '#fbfcff', 'theme_color': '#2f6fe4',
        'icons': [{'src': '/assets/logo.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'}],
    }
    (ROOT / 'site.webmanifest').write_text(json.dumps(manifest, indent=2), encoding='utf-8')

    (ROOT / '_headers').write_text('''/assets/*
  Cache-Control: public, max-age=604800, stale-while-revalidate=86400

/*.apk
  Cache-Control: public, max-age=86400
  Content-Type: application/vnd.android.package-archive

/*.exe
  Cache-Control: public, max-age=86400
  Content-Type: application/octet-stream

/app-update.json
  Cache-Control: no-cache

/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
''', encoding='utf-8')

    # Netlify-side update manifest (the app's static fallback source).
    upd = {
        'version': VER, 'versionCode': CODE,
        'apkUrl': f'{SITE}/{APK}',
        'sha256': m.get('sha256', ''), 'size': m['size'],
        'notes': f'PaperKit {VER}: notification permission asked at most once; every appearance option applies live; delete notifications; fixed top-bar overlap; admin-published updates.',
        'mandatory': False,
    }
    (ROOT / 'app-update.json').write_text(json.dumps(upd, indent=2), encoding='utf-8')
    print('  wrote sitemap.xml, robots.txt, site.webmanifest, _headers, app-update.json')

def write_favicon():
    svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#4d8bff"/><stop offset="1" stop-color="#1b4fc0"/></linearGradient></defs>
<rect width="64" height="64" rx="15" fill="url(#g)"/>
<path d="M22 46V18h13a9.5 9.5 0 010 19h-7" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>'''
    (ROOT / 'favicon.svg').write_text(svg, encoding='utf-8')

def write_og():
    """Social card built on the commissioned hero artwork — the brand's real face."""
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        print('  PIL missing — skipping og.png')
        return
    W, H = 1200, 630
    poster = Image.open(ROOT / 'assets/hero-poster.jpg').convert('RGB')
    # cover-crop the poster to 1200x630
    scale = max(W / poster.width, H / poster.height)
    poster = poster.resize((int(poster.width * scale), int(poster.height * scale)))
    left = (poster.width - W) // 2
    top = (poster.height - H) // 2
    img = poster.crop((left, top, left + W, top + H))
    # left scrim so the type reads over the sky
    scrim = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(scrim)
    for x in range(W):
        a = int(150 * max(0.0, 1.0 - x / (W * 0.62)))
        sd.line([(x, 0), (x, H)], fill=(16, 35, 63, a))
    img = Image.alpha_composite(img.convert('RGBA'), scrim).convert('RGB')
    d = ImageDraw.Draw(img)
    def font(sz, bold=True):
        p = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
        return ImageFont.truetype(p, sz) if os.path.exists(p) else ImageFont.load_default()
    try:
        logo = Image.open(ROOT / 'assets/logo.png').convert('RGBA').resize((72, 72))
        img.paste(logo, (64, 56), logo)
    except Exception:
        pass
    d.text((152, 70), 'PaperKit', font=font(46), fill='#ffffff')
    d.text((64, 220), 'A kinder way to handle', font=font(56), fill='#ffffff')
    d.text((64, 290), 'your documents.', font=font(56), fill='#ffe9b0')
    d.text((64, 400), '99 PDF, image and daily tools. Phone and computer.', font=font(26, False), fill='#eaf0fb')
    x = 64
    for label in ['99 tools', '0 uploads', 'Free']:
        f = font(22, False)
        tw = d.textlength(label, font=f)
        d.rounded_rectangle((x, 470, x + tw + 36, 516), radius=23, fill=(255, 255, 255, 40), outline=(255, 255, 255, 120), width=2)
        d.text((x + 18, 480), label, font=f, fill='#ffffff')
        x += tw + 52
    d.text((64, 560), 'paperkittoll.netlify.app', font=font(22, False), fill='#cfe0ff')
    img.save(ROOT / 'assets/og.png', optimize=True)
    print('  wrote assets/og.png (from hero artwork)')

if __name__ == '__main__':
    print('Building PaperKit website…')
    write_pages()
    write_seo_files()
    write_favicon()
    write_og()
    print('Done.')
