// v1.15 FIX VERIFICATION — device-reported issues 1/2/4 + update fallback + notif delete.
import { chromium } from 'playwright';
import fs from 'fs';

const BASE = 'http://localhost:5173';
const SESS = JSON.parse(fs.readFileSync('/tmp/audit-session.json', 'utf8'));
const payload = { access_token: SESS.access_token, refresh_token: SESS.refresh_token, expires_at: SESS.expires_at, expires_in: SESS.expires_in, token_type: 'bearer', user: SESS.user };

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { if (cond) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name, extra); } };

const mkCtx = async (opts = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 873 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, ...opts });
  const page = await ctx.newPage();
  await page.addInitScript((pl) => { try { localStorage.setItem('paperkit:auth', JSON.stringify(pl)); } catch {} }, payload);
  page.on('pageerror', (e) => console.log('  pageerror:', e.message.slice(0, 160)));
  return { ctx, page };
};
const setSettings = (page, obj) => page.addInitScript((o) => { try { localStorage.setItem('paperkit:settings', JSON.stringify(o)); } catch {} }, obj);

// ---------- ISSUE 4: topbar must never cover the page header ----------
for (const scale of ['m', 's', 'xl']) {
  const { ctx, page } = await mkCtx();
  await setSettings(page, { fontScale: scale });
  for (const route of ['/tool/merge', '/']) {
    await page.goto(BASE + '/#' + route, { waitUntil: 'load' });
    await page.waitForSelector('.page__head, .homebar, .pipe', { timeout: 9000 }).catch(() => {});
    await page.waitForTimeout(400);
    const m = await page.evaluate(() => {
      const bar = document.querySelector('.topbar');
      const head = document.querySelector('.page__head') || document.querySelector('.homebar') || document.querySelector('.pipe');
      if (!bar || !head) return null;
      return { barBottom: bar.getBoundingClientRect().bottom, headTop: head.getBoundingClientRect().top };
    });
    ok(`overlap ${route} scale=${scale}`, m && m.headTop >= m.barBottom - 1, JSON.stringify(m));
  }
  await ctx.close();
}

// ---------- ISSUE 2: every appearance option applies ----------
{
  const { ctx, page } = await mkCtx();
  // tool layouts
  for (const layout of ['grid', 'list', 'circle', 'compact']) {
    await page.goto(BASE + '/#/', { waitUntil: 'load' });
    await page.evaluate((l) => { localStorage.setItem('paperkit:settings', JSON.stringify({ toolLayout: l })); window.dispatchEvent(new Event('paperkit:settings')); }, layout);
    await page.waitForTimeout(350);
    const r = await page.evaluate(() => {
      const g = document.querySelector('.toolgrid');
      const chev = document.querySelector('.toolcard__chev');
      return { cls: g?.className || '', chevShown: chev ? getComputedStyle(chev).display !== 'none' : false };
    });
    ok(`layout=${layout} class`, r.cls.includes(`toolgrid--${layout}`), r.cls);
    if (layout === 'list') ok('layout=list chevron visible', r.chevShown);
  }
  // taglines off
  await page.evaluate(() => { localStorage.setItem('paperkit:settings', JSON.stringify({ taglines: false })); window.dispatchEvent(new Event('paperkit:settings')); });
  await page.waitForTimeout(300);
  const tag = await page.evaluate(() => {
    const g = document.querySelector('.toolgrid');
    const t = document.querySelector('.toolcard__tag');
    return { cls: g?.className || '', hidden: t ? getComputedStyle(t).display === 'none' : null };
  });
  ok('taglines=false class+hidden', tag.cls.includes('toolgrid--notag') && tag.hidden === true, JSON.stringify(tag));
  // hero off/on — live event
  await page.evaluate(() => { localStorage.setItem('paperkit:settings', JSON.stringify({ hero: false })); window.dispatchEvent(new Event('paperkit:settings')); });
  await page.waitForTimeout(300);
  ok('hero=false removes pipeline', await page.evaluate(() => !document.querySelector('.pipe')));
  await page.evaluate(() => { localStorage.setItem('paperkit:settings', JSON.stringify({ hero: true })); window.dispatchEvent(new Event('paperkit:settings')); });
  await page.waitForTimeout(300);
  ok('hero=true restores pipeline', await page.evaluate(() => !!document.querySelector('.pipe')));
  // corners
  for (const [c, want] of [['sharp', 6], ['soft', 12], ['round', 18]]) {
    await page.evaluate((cc) => { localStorage.setItem('paperkit:settings', JSON.stringify({ corners: cc })); window.dispatchEvent(new Event('paperkit:settings')); }, c);
    await page.waitForTimeout(250);
    const r = await page.evaluate(() => ({
      card: parseFloat(getComputedStyle(document.querySelector('.toolcard')).borderRadius),
      varv: getComputedStyle(document.documentElement).getPropertyValue('--radius-card').trim(),
    }));
    ok(`corners=${c} card radius=${want}`, Math.abs(r.card - want) < 1.5, JSON.stringify(r));
  }
  // font scale zoom on inner wrapper (not .main)
  await page.evaluate(() => { localStorage.setItem('paperkit:settings', JSON.stringify({ fontScale: 'xl' })); window.dispatchEvent(new Event('paperkit:settings')); });
  await page.waitForTimeout(250);
  const z = await page.evaluate(() => ({
    inner: getComputedStyle(document.querySelector('.main__inner')).zoom,
    main: getComputedStyle(document.querySelector('.main')).zoom,
  }));
  ok('fontScale=xl zoom on inner only', String(z.inner) === '1.16' && (String(z.main) === '1' || z.main === 'normal'), JSON.stringify(z));
  // animations off
  await page.evaluate(() => { localStorage.setItem('paperkit:settings', JSON.stringify({ animations: false })); window.dispatchEvent(new Event('paperkit:settings')); });
  await page.waitForTimeout(250);
  ok('animations=false pk-noanim', await page.evaluate(() => document.documentElement.classList.contains('pk-noanim') || !!document.querySelector('.pk-noanim')));
  // accent
  await page.evaluate(() => { localStorage.setItem('paperkit:settings', JSON.stringify({ accent: 'emerald' })); window.dispatchEvent(new Event('paperkit:settings')); });
  await page.waitForTimeout(250);
  const acc = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--primary').trim());
  ok('accent=emerald var set', !!acc && acc !== '#7c6cff', acc);
  // hide topbar
  await page.evaluate(() => { localStorage.setItem('paperkit:settings', JSON.stringify({ hideTopbar: true })); window.dispatchEvent(new Event('paperkit:settings')); });
  await page.waitForTimeout(250);
  ok('hideTopbar data-attr + bar hidden', await page.evaluate(() => {
    const off = document.documentElement.getAttribute('data-topbar') === 'off';
    const bar = document.querySelector('.topbar');
    return off && (!bar || getComputedStyle(bar).display === 'none');
  }));
  await ctx.close();
}
// navStyle=left on desktop
{
  const { ctx, page } = await mkCtx({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false });
  await setSettings(page, { navStyle: 'left' });
  await page.goto(BASE + '/#/', { waitUntil: 'load' });
  await page.waitForTimeout(600);
  const r = await page.evaluate(() => ({
    attr: document.documentElement.getAttribute('data-nav'),
    rail: !!document.querySelector('.rail') && getComputedStyle(document.querySelector('.rail')).display !== 'none',
    headTop: (document.querySelector('.homebar') || document.querySelector('.pipe'))?.getBoundingClientRect().top ?? 0,
  }));
  ok('navStyle=left rail shown', r.attr === 'left' && r.rail, JSON.stringify(r));
  ok('navStyle=left content not under status area', r.headTop >= 20, JSON.stringify(r));
  await ctx.close();
}

// ---------- Notification inbox: delete button ----------
{
  const { ctx, page } = await mkCtx();
  const fake = [
    { id: '11111111-1111-4111-8111-111111111111', title: 'Test notice A', body: 'First', url: null, active: true, created_at: new Date().toISOString() },
    { id: '22222222-2222-4222-8222-222222222222', title: 'Test notice B', body: 'Second', url: null, active: true, created_at: new Date().toISOString() },
  ];
  await page.route('**/rest/v1/paperkit_notifications*', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(fake) }));
  await page.goto(BASE + '/#/', { waitUntil: 'load' });
  await page.waitForTimeout(900);
  await page.click('.topbar .iconbtn[aria-label*="otification"], .topbar button:has(.iconbtn), .notifbtn').catch(() => {});
  // find the bell button robustly
  const bellSel = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('.topbar button')];
    const b = btns.find((x) => (x.getAttribute('aria-label') || '').toLowerCase().includes('notif'));
    if (b) { b.setAttribute('data-test-bell', '1'); return true; }
    return false;
  });
  if (bellSel) await page.click('[data-test-bell]');
  await page.waitForTimeout(500);
  const n0 = await page.locator('.notinbox__item').count();
  ok('inbox shows 2 items', n0 === 2, `got ${n0}`);
  const delCount = await page.locator('.notinbox__del').count();
  ok('delete buttons present', delCount === 2, `got ${delCount}`);
  if (delCount) {
    await page.locator('.notinbox__del').first().click();
    await page.waitForTimeout(300);
    const n1 = await page.locator('.notinbox__item').count();
    ok('delete removes item', n1 === 1, `got ${n1}`);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('paperkit:notif-deleted') || '[]'));
    ok('delete persisted locally', stored.includes('11111111-1111-4111-8111-111111111111'), JSON.stringify(stored));
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(900);
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('.topbar button')].find((x) => (x.getAttribute('aria-label') || '').toLowerCase().includes('notif'));
      b?.setAttribute('data-test-bell', '1');
    });
    await page.click('[data-test-bell]').catch(() => {});
    await page.waitForTimeout(400);
    const n2 = await page.locator('.notinbox__item').count();
    ok('deleted stays hidden after reload', n2 === 1, `got ${n2}`);
  }
  await ctx.close();
}

// ---------- Update check: admin table missing → static manifest fallback ----------
{
  const { ctx, page } = await mkCtx();
  await page.route('**/rest/v1/paperkit_app_update*', (route) => route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: '42P01', message: 'relation does not exist' }) }));
  const manifest = JSON.parse(fs.readFileSync('public/app-update.json', 'utf8'));
  await page.route('**/app-update.json', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(manifest) }));
  await page.goto(BASE + '/#/settings', { waitUntil: 'load' });
  await page.waitForTimeout(800);
  // open About & legal group then click Check for updates
  const clicked = true;
  const upd = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('button, .setrow')];
    const u = rows.find((x) => /check for updates/i.test(x.textContent || ''));
    u?.click();
    return !!u;
  });
  await page.waitForTimeout(1500);
  const toastText = await page.evaluate(() => document.querySelector('.toaster')?.textContent || '');
  ok('update fallback works (same-version toast)', upd && /latest version/i.test(toastText), `about=${clicked} upd=${upd} toast="${toastText.slice(0, 80)}"`);
  await ctx.close();
}

console.log(`\nRESULT: ${pass} pass, ${fail} fail`);
await browser.close();
process.exit(fail ? 1 : 0);
