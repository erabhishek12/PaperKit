// v1.13 SCREEN AUDIT — every route in light + dark, signed in. Checks horizontal
// overflow, console errors, key content, and saves a screenshot per screen/theme.
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const BASE = 'http://localhost:5173';
const OUT = '/home/user/paperkit/audit-v20/screens';
fs.mkdirSync(OUT, { recursive: true });
const SESS = JSON.parse(fs.readFileSync('/tmp/audit-session.json', 'utf8'));
const payload = { access_token: SESS.access_token, refresh_token: SESS.refresh_token, expires_at: SESS.expires_at, expires_in: SESS.expires_in, token_type: 'bearer', user: SESS.user };

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const results = [];
const SIZES = [{ n: 'phone', w: 393, h: 873 }, { n: 'desktop', w: 1280, h: 900 }];
const ROUTES = [
  { id: 'home', hash: '/', want: '.toolcard' },
  { id: 'images', hash: '/images', want: '.toolcard' },
  { id: 'daily', hash: '/daily', want: '.toolcard' },
  { id: 'recent', hash: '/recent', want: '.page__title, .empty, .recent' },
  { id: 'toolbox', hash: '/toolbox', want: '.homebar__title, .toolbox__empty, .toolbox__card' },
  { id: 'settings', hash: '/settings', want: '.setrow' },
  { id: 'profile', hash: '/profile', want: '.page__title, .auth, input' },
  { id: 'admin', hash: '/admin', want: '.admin-denied, .admin__bar, .admin__form' },
  { id: 'login', hash: '/login', want: '.auth, input', signOut: true },
  { id: 'tool-merge', hash: '/tool/merge', want: '.page__title' },
  { id: 'tool-emi', hash: '/tool/emi-calculator', want: '.daily__headline' },
];

for (const size of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: size.w, height: size.h }, deviceScaleFactor: 2, isMobile: size.n === 'phone', hasTouch: size.n === 'phone' });
  const page = await ctx.newPage();
  await page.addInitScript((pl) => { try { localStorage.setItem('paperkit:auth', JSON.stringify(pl)); } catch {} }, payload);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 140)); });

  for (const theme of ['light', 'dark']) {
    for (const r of ROUTES) {
      const errsBefore = errors.length;
      try {
        await page.goto(BASE + '/#' + r.hash, { waitUntil: 'load' });
        await page.evaluate((t) => { document.documentElement.dataset.theme = t; try { localStorage.setItem('paperkit:theme', t); } catch {} }, theme);
        await page.waitForTimeout(500);
        let wantOk = true;
        try { await page.waitForSelector(r.want, { timeout: 6000 }); } catch { wantOk = false; }
        const geo = await page.evaluate(() => ({
          overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
          scrollW: document.documentElement.scrollWidth, vw: window.innerWidth,
          topbarRight: (() => { const b = document.querySelector('.topbar'); return b ? +b.getBoundingClientRect().right.toFixed(1) : null; })(),
          theme: document.documentElement.dataset.theme,
        }));
        const newErrs = errors.slice(errsBefore);
        const ok = wantOk && !geo.overflowX && newErrs.length === 0;
        const name = `${r.id}_${theme}_${size.n}`;
        await page.screenshot({ path: path.join(OUT, name + '.png'), fullPage: false });
        results.push({ screen: r.id, theme, size: size.n, ok, wantOk, overflowX: geo.overflowX, scrollW: geo.scrollW, vw: geo.vw, topbarRight: geo.topbarRight, errors: newErrs });
        console.log(`${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(30)} overflow=${geo.overflowX} want=${wantOk} errs=${newErrs.length}`);
      } catch (e) {
        results.push({ screen: r.id, theme, size: size.n, ok: false, errors: [e.message.split('\n')[0]] });
        console.log(`FAIL  ${r.id}_${theme}_${size.n}  EXCEPTION ${e.message.split('\n')[0]}`);
      }
    }
  }
  await ctx.close();
}
await browser.close();
const passed = results.filter((r) => r.ok).length;
console.log(`\n==== ${passed}/${results.length} SCREEN CHECKS PASSED ====`);
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ passed, total: results.length, results }, null, 2));
let md = `# PaperKit v1.13 — Screen Audit (light + dark, phone + desktop)\n\n**${passed}/${results.length} checks passed.** Each route rendered in both themes at 393×873 (phone) and 1280×900 (desktop); checked for horizontal overflow, console errors, and key content.\n\n| Screen | Theme | Size | Result | Notes |\n|---|---|---|---|---|\n`;
results.forEach((r) => { md += `| ${r.screen} | ${r.theme} | ${r.size} | ${r.ok ? '✅' : '❌'} | overflow=${r.overflowX}, content=${r.wantOk}, errs=${(r.errors || []).length} |\n`; });
fs.writeFileSync(path.join(OUT, 'AUDIT.md'), md);
if (passed < results.length) process.exitCode = 1;
