// PaperKit promo v3 verification — pages, SEO, catalog, hero, motion, a11y, mobile.
import { chromium } from 'playwright';

const BASE = 'http://localhost:5174';
const PAGES = ['index.html', 'features.html', 'tools.html', 'download.html', 'guides.html',
  'guides/merge-pdf-on-android.html', 'guides/compress-pdf-on-android.html', 'guides/images-to-pdf-android.html',
  'faq.html', 'about.html', 'privacy.html', 'terms.html', 'contact.html', '404.html'];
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

// internal links
const broken = [];
for (const enc of allLinks) {
  const [from, href] = JSON.parse(enc);
  const baseDir = from.includes('/') ? from.slice(0, from.lastIndexOf('/') + 1) : '';
  let target = href.startsWith('/') ? href.slice(1) : baseDir + href;
  target = target.split('#')[0];
  if (!target || target.endsWith('.apk')) continue;
  const r = await page.request.get(`${BASE}/${target}`);
  if (r.status() !== 200) broken.push(`${from} -> ${href} (${r.status()})`);
}
ok('all internal links resolve', broken.length === 0, broken.slice(0, 5).join('; '));

// assets
for (const f of ['PaperKit-1.15.apk', 'app-update.json', 'sitemap.xml', 'robots.txt', 'site.webmanifest', 'assets/og.png', 'assets/styles.css', 'assets/app.js', 'assets/hero-poster.jpg', 'assets/hero.mp4', 'assets/logo.png', 'assets/icons/merge.png', 'assets/icons/ocr.png']) {
  const r = await page.request.get(`${BASE}/${f}`);
  ok(`asset ${f}`, r.status() === 200, String(r.status()));
}
const fonts = await page.evaluate(() => [...document.querySelectorAll('link[rel="preload"][as="font"]')].map((l) => l.getAttribute('href')));
ok('self-hosted fonts preloaded', fonts.length >= 2, fonts.join(','));
const upd = await (await page.request.get(`${BASE}/app-update.json`)).json();
ok('manifest v1.15/vc16 + sha', upd.version === '1.15' && upd.versionCode === 16 && upd.sha256 === SHA && upd.size > 30000000, JSON.stringify(upd).slice(0, 120));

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

// home hero: fits 1280x800, poster + video, facts, nav solid, reveals, toast
await page.goto(`${BASE}/index.html`, { waitUntil: 'load' });
await page.waitForTimeout(700);
const hero = await page.evaluate(() => {
  const r = (s) => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, text: el.textContent.trim() }; };
  const v = document.querySelector('.hero__video');
  return { h1: r('.hero h1'), lead: r('.hero__lead'), cta: r('.hero__cta'), vh: innerHeight, poster: v?.getAttribute('poster'), dataSrc: v?.getAttribute('data-src'), facts: [...document.querySelectorAll('.fact b')].map((b) => b.textContent.trim()) };
});
ok('hero h1 in viewport', hero.h1 && hero.h1.top >= 0 && hero.h1.bottom <= hero.vh, JSON.stringify(hero.h1));
ok('hero lead in viewport', hero.lead && hero.lead.bottom <= hero.vh);
ok('hero CTA in viewport', hero.cta && hero.cta.bottom <= hero.vh);
ok('hero video poster + lazy src', hero.poster === 'assets/hero-poster.jpg' && hero.dataSrc === 'assets/hero.mp4');
ok('hero facts 99/0/34MB', JSON.stringify(hero.facts) === JSON.stringify(['99', '0', '34 MB']), hero.facts.join(','));
await page.evaluate(() => window.scrollTo(0, 900));
await page.waitForTimeout(900);
ok('nav turns solid on scroll', await page.locator('.nav--solid').count() === 1);
ok('scroll reveals fire', await page.locator('[data-reveal].in').count() > 3);
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(300);
await page.locator('.hero__cta [data-dl]').first().click();
await page.waitForTimeout(300);
ok('download toast shows', await page.locator('#toast.show').count() === 1);

// download page: hash, changelog, install steps
await page.goto(`${BASE}/download.html`, { waitUntil: 'load' });
await page.waitForTimeout(500);
ok('SHA-256 hashline matches APK', (await page.locator('.hashline').textContent()).includes(SHA));
ok('changelog has v1.15', await page.locator('.changelog .v', { hasText: 'v1.15' }).count() >= 1);
ok('install has 4 steps', await page.locator('.install__step').count() === 4);

// guide HowTo JSON-LD
await page.goto(`${BASE}/guides/merge-pdf-on-android.html`, { waitUntil: 'load' });
const guideLd = await page.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent)['@type']));
ok('guide has HowTo + FAQ LD', guideLd.includes('HowTo') && guideLd.includes('FAQPage'), guideLd.join(','));

// mobile
const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
const mp = await mctx.newPage();
for (const p of ['index.html', 'tools.html', 'download.html', 'guides/merge-pdf-on-android.html', 'faq.html']) {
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

// screenshots
await page.goto(`${BASE}/index.html`, { waitUntil: 'load' });
await page.waitForTimeout(1400);
await page.screenshot({ path: '/home/user/paperkit/audit-v20/v3-home.png' });
await page.goto(`${BASE}/tools.html`, { waitUntil: 'load' });
await page.waitForTimeout(800);
await page.screenshot({ path: '/home/user/paperkit/audit-v20/v3-tools.png' });
await page.goto(`${BASE}/download.html`, { waitUntil: 'load' });
await page.waitForTimeout(800);
await page.screenshot({ path: '/home/user/paperkit/audit-v20/v3-download.png' });
await page.goto(`${BASE}/guides/merge-pdf-on-android.html`, { waitUntil: 'load' });
await page.waitForTimeout(800);
await page.screenshot({ path: '/home/user/paperkit/audit-v20/v3-guide.png' });
await mp.goto(`${BASE}/index.html`, { waitUntil: 'load' });
await mp.waitForTimeout(1200);
await mp.screenshot({ path: '/home/user/paperkit/audit-v20/v3-mobile.png' });

ok('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log(`\nRESULT: ${pass} pass, ${fail} fail`);
await browser.close();
process.exit(fail ? 1 : 0);
