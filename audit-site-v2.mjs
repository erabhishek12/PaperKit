// PaperKit website verification — pages, links, SEO, catalog, mobile.
import { chromium } from 'playwright';
import fs from 'fs';

const BASE = 'http://localhost:5174';
const PAGES = ['index.html', 'features.html', 'tools.html', 'download.html', 'guides.html',
  'guides/merge-pdf-on-android.html', 'guides/compress-pdf-on-android.html', 'guides/images-to-pdf-android.html',
  'faq.html', 'about.html', 'privacy.html', 'terms.html', 'contact.html', '404.html'];

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
let pass = 0, fail = 0;
const ok = (n, c, x = '') => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n, x); } };

const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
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
      h1: document.querySelectorAll('h1').length,
      robots: q('meta[name="robots"]'),
    };
  });
  ok(`seo ${p}`, seo.title.length > 10 && seo.title.length <= 70 && seo.desc.length > 50 && seo.desc.length <= 170 && seo.canon.startsWith('https://paperkittoll.netlify.app/') && seo.og.includes('og.png') && seo.tw === 'summary_large_image' && seo.h1 === 1, JSON.stringify(seo).slice(0, 200));
  if (p !== '404.html') ok(`jsonld ${p}`, seo.ldOk && seo.ldCount >= 1, `count=${seo.ldCount}`);
  else ok('404 noindex', seo.robots.includes('noindex'));
  const links = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => h && !h.startsWith('http') && !h.startsWith('mailto:') && !h.startsWith('#')));
  links.forEach((l) => allLinks.add(JSON.stringify([p, l])));
}

// internal link resolution
let broken = [];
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

// APK + manifest + sitemap + robots reachable
for (const f of ['PaperKit-1.15.apk', 'app-update.json', 'sitemap.xml', 'robots.txt', 'site.webmanifest', 'favicon.svg', 'assets/og.png', 'assets/styles.css', 'assets/app.js']) {
  const r = await page.request.get(`${BASE}/${f}`);
  ok(`asset ${f}`, r.status() === 200, String(r.status()));
}
const upd = await (await page.request.get(`${BASE}/app-update.json`)).json();
ok('manifest v1.15/vc16 + sha', upd.version === '1.15' && upd.versionCode === 16 && /^[0-9a-f]{64}$/.test(upd.sha256) && upd.size > 30000000, JSON.stringify(upd).slice(0, 120));

// tools catalog: search + filter
await page.goto(`${BASE}/tools.html`, { waitUntil: 'load' });
await page.waitForTimeout(400);
const total = await page.locator('.tool:visible').count();
ok('catalog shows 99', total === 99, String(total));
await page.fill('[data-toolsearch]', 'merge');
await page.waitForTimeout(250);
const merged = await page.locator('.tool:visible').count();
ok('search merge filters', merged > 0 && merged < 10, String(merged));
await page.fill('[data-toolsearch]', '');
await page.click('[data-kind="daily"]');
await page.waitForTimeout(250);
const daily = await page.locator('.tool:visible').count();
ok('daily filter = 30', daily === 30, String(daily));

// FAQ accordion
await page.goto(`${BASE}/faq.html`, { waitUntil: 'load' });
await page.locator('.faq summary').first().click();
ok('faq opens', await page.locator('.faq details[open]').count() === 1);

// reveal animation fires
await page.goto(`${BASE}/index.html`, { waitUntil: 'load' });
await page.waitForTimeout(600);
await page.evaluate(() => window.scrollTo(0, 900));
await page.waitForTimeout(900);
const revealed = await page.locator('[data-reveal].in').count();
ok('scroll reveals fire', revealed > 3, String(revealed));
const counter = await page.locator('[data-count="99"]').textContent();
ok('counter animates to 99', counter.trim() === '99', counter);

// mobile layout: no horizontal overflow on key pages + burger works
const mctx = await browser.newContext({ viewport: { width: 393, height: 873 }, isMobile: true, hasTouch: true });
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

// screenshots for delivery
await page.goto(`${BASE}/index.html`, { waitUntil: 'load' });
await page.waitForTimeout(1200);
await page.screenshot({ path: '/home/user/paperkit/audit-v20/site-home.png' });
await page.goto(`${BASE}/download.html`, { waitUntil: 'load' });
await page.waitForTimeout(900);
await page.screenshot({ path: '/home/user/paperkit/audit-v20/site-download.png' });
await mp.goto(`${BASE}/index.html`, { waitUntil: 'load' });
await mp.waitForTimeout(1000);
await mp.screenshot({ path: '/home/user/paperkit/audit-v20/site-mobile.png' });

ok('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log(`\nRESULT: ${pass} pass, ${fail} fail`);
await browser.close();
process.exit(fail ? 1 : 0);
