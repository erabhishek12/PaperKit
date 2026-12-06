// PaperKit promo v5 verification — v4 suite plus setup/how-to-use pages, warning screens, link/asset integrity.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const SITE = path.resolve(process.env.PROMO_DIR || 'promo');
const BASE = process.env.PROMO_BASE || 'http://localhost:5174';
const PAGES = ['index.html', 'features.html', 'tools.html', 'download.html', 'android.html', 'desktop.html',
  'setup.html', 'setup-android.html', 'setup-windows.html', 'how-to-use.html',
  'guides.html', 'guides/merge-pdf-on-android.html', 'guides/compress-pdf-on-android.html', 'guides/images-to-pdf-android.html',
  'faq.html', 'about.html', 'privacy.html', 'terms.html', 'contact.html', '404.html'];
const SETUP_PAGES = ['setup.html', 'setup-android.html', 'setup-windows.html', 'how-to-use.html'];
const SHA = '36686d11c3dde21caee489b4f935c03e5a7c8c9f5f42996059c6cacba9412b66';

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n, x); } };

const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

const allLinks = new Set();
for (const p of PAGES) {
  const res = await page.goto(`${BASE}/${p}`, { waitUntil: 'load' });
  ok(`load ${p}`, res && res.status() === 200, String(res && res.status()));
  const seo = await page.evaluate(() => {
    const q = (s) => document.querySelector(s)?.getAttribute('content') || document.querySelector(s)?.getAttribute('href') || '';
    const lds = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { JSON.parse(s.textContent); return true; } catch { return false; } });
    return {
      title: document.title, desc: q('meta[name="description"]'), canon: q('link[rel="canonical"]'),
      og: q('meta[property="og:image"]'), tw: q('meta[name="twitter:card"]'),
      ldOk: lds.length > 0 && lds.every(Boolean), ldCount: lds.length,
      h1: document.querySelectorAll('h1').length, robots: q('meta[name="robots"]'),
    };
  });
  ok(`seo ${p}`, seo.title.length > 10 && seo.title.length <= 70 && seo.desc.length > 50 && seo.desc.length <= 170 && seo.canon.startsWith('https://paperkittoll.netlify.app/') && seo.og.includes('og.png') && seo.tw === 'summary_large_image' && seo.h1 === 1, JSON.stringify(seo).slice(0, 200));
  if (p !== '404.html') ok(`jsonld ${p}`, seo.ldOk && seo.ldCount >= 1, `count=${seo.ldCount}`);
  else ok('404 noindex', seo.robots.includes('noindex'));
  const links = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => h && !h.startsWith('http') && !h.startsWith('mailto:') && !h.startsWith('#')));
  links.forEach((l) => allLinks.add(JSON.stringify([p, l])));
}

// internal links (binaries checked separately with HEAD)
const broken = [];
for (const enc of allLinks) {
  const [from, href] = JSON.parse(enc);
  const baseDir = from.includes('/') ? from.slice(0, from.lastIndexOf('/') + 1) : '';
  let target = href.startsWith('/') ? href.slice(1) : baseDir + href;
  target = target.split('#')[0];
  if (!target || target.endsWith('.apk') || target.endsWith('.exe')) continue;
  const r = await page.request.get(`${BASE}/${target}`);
  if (r.status() !== 200) broken.push(`${from} -> ${href} (${r.status()})`);
}
ok('all internal links resolve', broken.length === 0, broken.slice(0, 5).join('; '));

// assets + binaries (HEAD so the 371 MB exe is not downloaded)
for (const f of ['app-update.json', 'sitemap.xml', 'robots.txt', 'site.webmanifest', 'assets/og.png', 'assets/styles.css', 'assets/app.js', 'assets/hero-poster.jpg', 'assets/hero.mp4', 'assets/logo.png', 'assets/desktop-app.png', 'assets/icons/merge.png', 'assets/icons/ocr.png']) {
  const r = await page.request.get(`${BASE}/${f}`);
  ok(`asset ${f}`, r.status() === 200, String(r.status()));
}
for (const f of ['PaperKit-1.15.apk', 'PaperKit-Desktop-1.15.0.exe']) {
  const r = await page.request.head(`${BASE}/${f}`);
  ok(`binary ${f}`, r.status() === 200 && Number(r.headers()['content-length']) > 1000000, `${r.status()} ${r.headers()['content-length']}`);
}
const fonts = await page.evaluate(() => [...document.querySelectorAll('link[rel="preload"][as="font"]')].map((l) => l.getAttribute('href')));
ok('self-hosted fonts preloaded', fonts.length >= 2, fonts.join(','));
const upd = await (await page.request.get(`${BASE}/app-update.json`)).json();
ok('manifest v1.15/vc16 + sha', upd.version === '1.15' && upd.versionCode === 16 && upd.sha256 === SHA && upd.size > 30000000, JSON.stringify(upd).slice(0, 120));
const sitemap = await (await page.request.get(`${BASE}/sitemap.xml`)).text();
ok('sitemap has android + desktop', sitemap.includes('/android.html') && sitemap.includes('/desktop.html'));
ok('sitemap has setup pages', SETUP_PAGES.every((p) => sitemap.includes(`/${p}`)), SETUP_PAGES.join(','));
for (const f of ['assets/setup/android-play-protect.png', 'assets/setup/windows-smartscreen-run.png', 'assets/setup/phone-tool.png', 'assets/setup/desktop-picker.png']) {
  const r = await page.request.get(`${BASE}/${f}`);
  ok(`setup asset ${f}`, r.status() === 200, String(r.status()));
}
// every local link + image on every page resolves on disk
{
  const missing = [];
  for (const p of PAGES) {
    const html = fs.readFileSync(path.join(SITE, p), 'utf8');
    const dir = path.dirname(path.join(SITE, p));
    for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      let u = m[1];
      if (/^(https?:|mailto:|tel:|data:|#|javascript:)/i.test(u)) continue;
      u = u.split('#')[0].split('?')[0];
      if (!u) continue;
      const target = u.startsWith('/') ? path.join(SITE, u) : path.resolve(dir, u);
      if (!fs.existsSync(target)) missing.push(`${p} -> ${u}`);
    }
  }
  ok('all local links + images resolve', missing.length === 0, missing.slice(0, 5).join('; '));
}

// catalog
await page.goto(`${BASE}/tools.html`, { waitUntil: 'load' });
await page.waitForTimeout(400);
ok('catalog shows 99', await page.locator('.toolcard:visible').count() === 99);
ok('toolcount label 99', (await page.locator('[data-toolcount]').textContent()).includes('99'));
await page.fill('[data-toolsearch]', 'merge');
await page.waitForTimeout(250);
const merged = await page.locator('.toolcard:visible').count();
ok('search merge filters', merged > 0 && merged < 10, String(merged));
ok('toolcount reflects search', (await page.locator('[data-toolcount]').textContent()).includes('matching'));
await page.fill('[data-toolsearch]', '');
await page.click('.fchip[data-kind="daily"]');
await page.waitForTimeout(250);
ok('daily filter = 30', await page.locator('.toolcard:visible').count() === 30);
await page.click('.fchip[data-kind="pdf"]');
await page.waitForTimeout(200);
ok('pdf filter = 48', await page.locator('.toolcard:visible').count() === 48);
await page.click('.fchip[data-kind="image"]');
await page.waitForTimeout(200);
ok('image filter = 21', await page.locator('.toolcard:visible').count() === 21);
await page.click('.fchip[data-kind="all"]');
await page.waitForTimeout(200);
ok('all restores 99', await page.locator('.toolcard:visible').count() === 99);
const iconBroken = await page.evaluate(() => [...document.querySelectorAll('.toolcard img')].filter((i) => !i.complete || i.naturalWidth === 0).length);
ok('all 99 tool icons load', iconBroken === 0, String(iconBroken));

// FAQ
await page.goto(`${BASE}/faq.html`, { waitUntil: 'load' });
await page.locator('.faq summary').first().click();
ok('faq opens', await page.locator('.faq details[open]').count() === 1);
ok('faq mentions desktop', (await page.locator('.faq').textContent()).includes('PaperKit Desktop'));

// home: slim, hero fits, explore links out, no duplicated deep sections
await page.goto(`${BASE}/index.html`, { waitUntil: 'load' });
await page.waitForTimeout(700);
const hero = await page.evaluate(() => {
  const r = (s) => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom }; };
  const v = document.querySelector('.hero__video');
  return { h1: r('.hero h1'), lead: r('.hero__lead'), cta: r('.hero__cta'), vh: innerHeight, poster: v?.getAttribute('poster'), dataSrc: v?.getAttribute('data-src'), facts: [...document.querySelectorAll('.fact b')].map((b) => b.textContent.trim()) };
});
ok('hero h1 in viewport', hero.h1 && hero.h1.top >= 0 && hero.h1.bottom <= hero.vh, JSON.stringify(hero.h1));
ok('hero lead in viewport', hero.lead && hero.lead.bottom <= hero.vh);
ok('hero CTA in viewport', hero.cta && hero.cta.bottom <= hero.vh);
ok('hero video poster + lazy src', hero.poster === 'assets/hero-poster.jpg' && hero.dataSrc === 'assets/hero.mp4');
ok('hero facts 99/0/2 platforms', JSON.stringify(hero.facts) === JSON.stringify(['99', '0', '2']), hero.facts.join(','));
ok('home explore has 8 topic cards', await page.locator('.explore .xcard').count() === 8);
ok('home explore links setup + how-to', await page.locator('.explore a[href="setup.html"]').count() === 1 && await page.locator('.explore a[href="how-to-use.html"]').count() === 1);
ok('home is slim (3 sections)', await page.locator('main > section').count() === 3, String(await page.locator('main > section').count()));
ok('home links to desktop + android via hub', await page.locator('a[href="download.html"]').count() >= 2 && await page.locator('.explore a[href="desktop.html"]').count() === 1);
ok('nav has Windows link', await page.locator('.nav__links a[href="desktop.html"]').count() === 1);
ok('nav has Setup link', await page.locator('.nav__links a[href="setup.html"]').count() === 1);
await page.evaluate(() => window.scrollTo(0, 900));
await page.waitForTimeout(900);
ok('nav turns solid on scroll', await page.locator('.nav--solid').count() === 1);
ok('scroll reveals fire', await page.locator('[data-reveal].in').count() > 3);

// download hub
await page.goto(`${BASE}/download.html`, { waitUntil: 'load' });
await page.waitForTimeout(500);
ok('hub has 2 platform cards', await page.locator('.platform').count() === 2);
ok('hub links android + desktop', await page.locator('.platform[href="android.html"]').count() === 1 && await page.locator('.platform[href="desktop.html"]').count() === 1);
const hubLd = await page.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent)).filter((o) => o['@type'] === 'SoftwareApplication').map((o) => o.operatingSystem));
ok('hub LD covers both platforms', hubLd.some((o) => o.includes('Android')) && hubLd.some((o) => o.includes('Windows')), hubLd.join(' | '));

// android page
await page.goto(`${BASE}/android.html`, { waitUntil: 'load' });
await page.waitForTimeout(500);
ok('APK button present', await page.locator('.dlbox a[href="PaperKit-1.15.apk"][download]').count() === 1);
ok('SHA-256 hashline matches APK', (await page.locator('.hashline').textContent()).includes(SHA));
ok('changelog has v1.15', await page.locator('.changelog .v', { hasText: 'v1.15' }).count() >= 1);
ok('install has 4 steps', await page.locator('.install__step').count() === 4);
await page.locator('.dlbox [data-dl]').first().click();
await page.waitForTimeout(300);
ok('download toast shows', await page.locator('#toast.show').count() === 1);

// desktop page
await page.goto(`${BASE}/desktop.html`, { waitUntil: 'load' });
await page.waitForTimeout(600);
ok('EXE button present', await page.locator('.dlbox a[href="PaperKit-Desktop-1.15.0.exe"][download]').count() === 1);
ok('desktop facts: offline + windows + size', (await page.locator('.dlbox__meta').textContent()).includes('Windows 10/11') && (await page.locator('.dlbox__meta').textContent()).includes('370 MB'));
ok('desktop screen image loads', await page.evaluate(() => { const i = document.querySelector('.desktopframe img'); return i && i.complete && i.naturalWidth > 0; }));
ok('desktop FAQ has 5 items', await page.locator('.faq details').count() === 5);
const deskLd = await page.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent)).find((o) => o['@type'] === 'SoftwareApplication'));
ok('desktop LD Windows + exe url', deskLd && deskLd.operatingSystem.includes('Windows') && deskLd.downloadUrl.endsWith('.exe'), JSON.stringify(deskLd || {}).slice(0, 120));
ok('desktop copy covers offline AI + SmartScreen', (await page.locator('main').textContent()).includes('AI background removal') && (await page.locator('main').textContent()).includes('SmartScreen'));

// privacy band moved to privacy page
await page.goto(`${BASE}/privacy.html`, { waitUntil: 'load' });
await page.waitForTimeout(400);
ok('privacy page has stats band', await page.locator('.privacy__grid .pcard').count() === 3);
ok('privacy covers desktop', (await page.locator('main').textContent()).includes('Windows desktop app'));

// about has the developer section
await page.goto(`${BASE}/about.html`, { waitUntil: 'load' });
await page.waitForTimeout(400);
ok('about has developer hero', await page.locator('.dev .dev__text').count() === 1);

// guide HowTo JSON-LD
await page.goto(`${BASE}/guides/merge-pdf-on-android.html`, { waitUntil: 'load' });
const guideLd = await page.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent)['@type']));
ok('guide has HowTo + FAQ LD', guideLd.includes('HowTo') && guideLd.includes('FAQPage'), guideLd.join(','));

// mobile
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const mp = await mctx.newPage();
for (const p of ['index.html', 'tools.html', 'download.html', 'android.html', 'desktop.html', 'setup.html', 'setup-android.html', 'setup-windows.html', 'how-to-use.html', 'guides/merge-pdf-on-android.html', 'faq.html']) {
  await mp.goto(`${BASE}/${p}`, { waitUntil: 'load' });
  await mp.waitForTimeout(400);
  const ov = await mp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(`mobile no-overflow ${p}`, ov <= 1, String(ov));
}
await mp.goto(`${BASE}/index.html`, { waitUntil: 'load' });
await mp.click('.nav__burger');
await mp.waitForTimeout(250);
ok('mobile menu opens', await mp.locator('.nav__links.open').count() === 1);

// no-JS: content visible without scripts
const njctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } });
const nj = await njctx.newPage();
await nj.goto(`${BASE}/index.html`, { waitUntil: 'load' });
const njVis = await nj.evaluate(() => {
  const els = [...document.querySelectorAll('[data-reveal]')];
  return els.length > 0 && els.every((el) => getComputedStyle(el).opacity === '1');
});
ok('no-JS content visible', njVis);
await njctx.close();

// reduced motion: reveals instant, no video autoload
const rmctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } });
const rm = await rmctx.newPage();
await rm.goto(`${BASE}/index.html`, { waitUntil: 'load' });
await rm.waitForTimeout(500);
const rmState = await rm.evaluate(() => ({
  allIn: [...document.querySelectorAll('[data-reveal]')].every((el) => el.classList.contains('in')),
  videoSrc: document.querySelector('.hero__video')?.getAttribute('src'),
}));
ok('reduced-motion reveals instant', rmState.allIn);
ok('reduced-motion skips video', !rmState.videoSrc);
await rmctx.close();

// setup / how-to-use pages
for (const [p, minSteps, minShots] of [['setup-android.html', 8, 8], ['setup-windows.html', 8, 8], ['how-to-use.html', 8, 6]]) {
  await page.goto(`${BASE}/${p}`, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  // scroll through the page so lazy screenshots + reveals load, then wait for decode
  await page.evaluate(async () => {
    const h = document.documentElement.scrollHeight;
    for (let y = 0; y <= h; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 150)); }
    window.scrollTo(0, 0);
  });
  await page.waitForFunction(() => [...document.querySelectorAll('.gstep__media img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(800);
  const st = await page.evaluate(() => ({
    steps: document.querySelectorAll('.gstep').length,
    shots: document.querySelectorAll('.gstep__media img').length,
    broken: [...document.querySelectorAll('.gstep__media img')].filter((i) => !i.complete || i.naturalWidth === 0).length,
    alt: [...document.querySelectorAll('.gstep__media img')].every((i) => (i.alt || '').length > 10),
    ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent)['@type']),
  }));
  ok(`${p} steps >= ${minSteps}`, st.steps >= minSteps, String(st.steps));
  ok(`${p} screenshots >= ${minShots}`, st.shots >= minShots, String(st.shots));
  ok(`${p} images load`, st.broken === 0, String(st.broken));
  ok(`${p} image alt text`, st.alt);
  ok(`${p} HowTo + FAQ LD`, st.ld.includes('HowTo') && st.ld.includes('FAQPage'), st.ld.join(','));
}
await page.goto(`${BASE}/setup.html`, { waitUntil: 'load' });
ok('setup hub links both guides', await page.locator('a[href="setup-android.html"]').count() >= 1 && await page.locator('a[href="setup-windows.html"]').count() >= 1);
ok('setup hub links how-to-use', await page.locator('a[href="how-to-use.html"]').count() >= 1);
await page.goto(`${BASE}/setup-android.html#warnings`, { waitUntil: 'load' });
ok('android warnings anchor', await page.locator('#warnings').count() === 1);
await page.goto(`${BASE}/setup-windows.html#warnings`, { waitUntil: 'load' });
ok('windows warnings anchor', await page.locator('#warnings').count() === 1);
ok('windows hash command shown', (await page.locator('.codeblock').textContent()).includes('Get-FileHash'));
await page.goto(`${BASE}/how-to-use.html#phone`, { waitUntil: 'load' });
ok('how-to phone anchor', await page.locator('#phone').count() === 1);
await page.goto(`${BASE}/how-to-use.html#pc`, { waitUntil: 'load' });
ok('how-to pc anchor', await page.locator('#pc').count() === 1);

// screenshots
await page.goto(`${BASE}/index.html`, { waitUntil: 'load' });
await page.waitForTimeout(1400);
await page.screenshot({ path: 'audit-v20/v4-home.png' });
await page.goto(`${BASE}/download.html`, { waitUntil: 'load' });
await page.waitForTimeout(800);
await page.screenshot({ path: 'audit-v20/v4-download.png' });
await page.goto(`${BASE}/android.html`, { waitUntil: 'load' });
await page.waitForTimeout(800);
await page.screenshot({ path: 'audit-v20/v4-android.png' });
await page.goto(`${BASE}/desktop.html`, { waitUntil: 'load' });
await page.waitForTimeout(800);
await page.screenshot({ path: 'audit-v20/v4-desktop.png' });
await mp.goto(`${BASE}/index.html`, { waitUntil: 'load' });
await mp.waitForTimeout(1200);
await mp.screenshot({ path: 'audit-v20/v4-mobile.png' });
for (const p of ['setup.html', 'setup-android.html', 'setup-windows.html', 'how-to-use.html']) {
  await page.goto(`${BASE}/${p}`, { waitUntil: 'load' });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `audit-v20/v5-${p.replace('.html', '')}.png` });
}
await mp.goto(`${BASE}/setup-android.html`, { waitUntil: 'load' });
await mp.waitForTimeout(700);
await mp.screenshot({ path: 'audit-v20/v5-mobile-setup-android.png' });

ok('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log(`\nRESULT: ${pass} pass, ${fail} fail`);
await browser.close();
process.exit(fail ? 1 : 0);
