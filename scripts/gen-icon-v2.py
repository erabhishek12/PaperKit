#!/usr/bin/env python3
"""PaperKit v1.9 launcher icon — 'Paper P' monogram.
Flat, geometric, print-shop style: solid indigo squircle, two rotated sheets,
folded corner, geometric P. No gradients, no gloss. Regenerates logo.png,
all legacy launcher densities, round icons, adaptive foregrounds, and the
branded splash screens. Idempotent."""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(__file__), '..')
RES = os.path.join(ROOT, 'android/app/src/main/res')

INDIGO = (79, 70, 229, 255)      # #4F46E5
INDIGO_DEEP = (55, 48, 163, 255) # #3730A3 flat shadow
INDIGO_BACK = (129, 140, 248, 255)  # #818CF8 back sheet
FOLD = (199, 210, 254, 255)      # #C7D2FE
WHITE = (255, 255, 255, 255)
S = 4  # supersample

def rounded(draw, box, r, fill):
    draw.rounded_rectangle(box, radius=r, fill=fill)

def sheet_layer(w, h, fold, with_p, shadow=None):
    """Upright sheet with folded top-right corner; optional geometric P.
    All inner geometry is proportional to the sheet so it scales cleanly."""
    im = Image.new('RGBA', (w * S, h * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    W, H, F = w * S, h * S, fold * S
    R = max(2, int(w * 40 / 430)) * S
    col = shadow if shadow else WHITE
    rounded(d, (0, 0, W - 1, H - 1), R, col)
    # cut the corner, then draw the folded flap
    d.polygon([(W - F, 0), (W, 0), (W, F)], fill=(0, 0, 0, 0))
    if not shadow:
        d.polygon([(W - F, 0), (W, F), (W - F, F)], fill=FOLD)
    if with_p and not shadow:
        # geometric P: stem + half-ring bowl, sized relative to the sheet
        stem_w = max(1, int(w * 62 / 430)) * S
        Ro = max(2, int(w * 122 / 430)) * S
        Ri = max(1, int(w * 60 / 430)) * S
        ph = max(4, int(h * 360 / 560)) * S
        x0 = (W - (stem_w + Ro)) // 2
        y0 = (H - ph) // 2 + int(h * 10 / 560) * S
        cx, cy = x0 + stem_w, y0 + Ro
        d.rectangle((x0, y0, x0 + stem_w, y0 + ph), fill=INDIGO)
        d.pieslice((cx - Ro, cy - Ro, cx + Ro, cy + Ro), -90, 90, fill=INDIGO)
        d.pieslice((cx - Ri, cy - Ri, cx + Ri, cy + Ri), -90, 90, fill=WHITE)
    return im.resize((w, h), Image.LANCZOS)

def compose(size, bg=True, round_mask=False, foreground=False):
    """Full icon composition at `size` px."""
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    if bg:
        d = ImageDraw.Draw(im)
        if round_mask:
            d.ellipse((0, 0, size - 1, size - 1), fill=INDIGO)
        else:
            rounded(d, (0, 0, size - 1, size - 1), int(size * 0.225), INDIGO)
    # Sheet is ~55% of the canvas at this scale — already inside the adaptive
    # 66/108 (61%) safe zone, so foreground uses the same scale as legacy.
    k = size / 1024.0
    sw, sh = int(430 * k), int(560 * k)
    fold = max(2, int(105 * k))
    cx, cy = size / 2, size / 2 + (12 * k if not foreground else 0)

    def place(layer, ox, oy, ang):
        rot = layer.rotate(ang, resample=Image.BICUBIC, expand=True)
        im.alpha_composite(rot, (int(cx + ox * k - rot.width / 2), int(cy + oy * k - rot.height / 2)))

    if not foreground:
        back = sheet_layer(sw, sh, fold, with_p=False)
        back_solid = Image.new('RGBA', back.size, (0, 0, 0, 0))
        # tint back sheet flat indigo-400
        mask = back.split()[3]
        back_solid.paste(INDIGO_BACK, (0, 0), mask)
        place(back_solid, 40, 34, -7)
    shadow = sheet_layer(sw, sh, fold, with_p=False, shadow=INDIGO_DEEP)
    place(shadow, 14, 22, 4)
    front = sheet_layer(sw, sh, fold, with_p=True)
    place(front, 0, 0, 4)
    return im

def save(im, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path)
    print('wrote', os.path.relpath(path, ROOT))

# 1) brand logo (top bar / about / splash source)
save(compose(512), os.path.join(ROOT, 'public/logo.png'))

# 2) legacy launcher + round, all densities
DENS = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}
for d, px in DENS.items():
    save(compose(px), f'{RES}/mipmap-{d}/ic_launcher.png')
    save(compose(px, round_mask=True), f'{RES}/mipmap-{d}/ic_launcher_round.png')

# 3) adaptive foregrounds (transparent, safe-zone content)
FDENS = {'mdpi': 108, 'hdpi': 162, 'xhdpi': 216, 'xxhdpi': 324, 'xxxhdpi': 432}
for d, px in FDENS.items():
    save(compose(px, bg=False, foreground=True), f'{RES}/mipmap-{d}/ic_launcher_foreground.png')

# 4) flat adaptive background
with open(f'{RES}/drawable/ic_launcher_background.xml', 'w') as f:
    f.write('<?xml version="1.0" encoding="utf-8"?>\n<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">\n  <solid android:color="#4F46E5"/>\n</shape>\n')
with open(f'{RES}/values/ic_launcher_background.xml', 'w') as f:
    f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#4F46E5</color>\n</resources>\n')
print('flat adaptive background set to #4F46E5')

# 5) branded splash screens (flat indigo + new logo + wordmark)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
FONT_R = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
SPLASH = {
    'drawable-port-mdpi': (320, 480), 'drawable-port-hdpi': (480, 800),
    'drawable-port-xhdpi': (720, 1280), 'drawable-port-xxhdpi': (960, 1600),
    'drawable-port-xxxhdpi': (1280, 1920),
    'drawable-land-mdpi': (480, 320), 'drawable-land-hdpi': (800, 480),
    'drawable-land-xhdpi': (1280, 720), 'drawable-land-xxhdpi': (1600, 960),
    'drawable-land-xxxhdpi': (1920, 1280),
}
logo_src = Image.open(os.path.join(ROOT, 'public/logo.png')).convert('RGBA')
for folder, (w, h) in SPLASH.items():
    im = Image.new('RGBA', (w, h), INDIGO)
    short = min(w, h)
    ls = int(short * 0.30)
    logo = logo_src.resize((ls, ls), Image.LANCZOS)
    im.alpha_composite(logo, ((w - ls) // 2, int(h * 0.30)))
    d = ImageDraw.Draw(im)
    f1 = ImageFont.truetype(FONT, int(short * 0.085))
    f2 = ImageFont.truetype(FONT_R, int(short * 0.038))
    t1, t2 = 'PaperKit', 'Private PDF & Image Tools'
    b1, b2 = d.textbbox((0, 0), t1, font=f1), d.textbbox((0, 0), t2, font=f2)
    d.text(((w - (b1[2] - b1[0])) / 2, int(h * 0.30) + ls + int(short * 0.05)), t1, font=f1, fill=WHITE)
    d.text(((w - (b2[2] - b2[0])) / 2, int(h * 0.30) + ls + int(short * 0.16)), t2, font=f2, fill=(224, 231, 255, 255))
    save(im.convert('RGB'), f'{RES}/{folder}/splash.png')
save(Image.open(os.path.join(ROOT, 'public/logo.png')).convert('RGB'), f'{RES}/drawable/splash.png')
print('done — Paper P icon + splash regenerated')
