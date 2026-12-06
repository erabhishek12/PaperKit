// Layout regression: no horizontal overflow, top bar truly fixed & pinned while
// scrolling, bottom tab bar fixed, kind switch fits, 5 nav destinations.
import { chromium } from 'playwright';
const BASE = 'http://localhost:5173';
const b = await chromium.launch();
const results = [];
const check = (n, ok, i = '') => { results.push({ n, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${i ? ' — ' + i : ''}`); };

for (const vp of [{ width: 390, height: 844, name: 'mobile' }, { width: 760, height: 1000, name: 'tablet' }, { width: 1280, height: 900, name: 'desktop' }]) {
  const p = await b.newPage({ viewport: { width: vp.width, height: vp.height } });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  for (const route of ['/#/', '/#/images', '/#/daily', '/#/tool/emi-calculator', '/#/tool/stopwatch', '/#/tool/merge']) {
    await p.goto(BASE + route); await p.waitForSelector('.toolcard, .daily, .page__title', { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(350);
    const m = await p.evaluate(() => {
      const tb = document.querySelector('.topbar');
      return { sw: document.documentElement.scrollWidth, iw: window.innerWidth, pos: tb ? getComputedStyle(tb).position : 'none' };
    });
    check(`${vp.name} ${route}: no horizontal overflow`, m.sw <= m.iw + 1, `scrollW=${m.sw} innerW=${m.iw}`);
    check(`${vp.name} ${route}: top bar fixed`, m.pos === 'fixed', m.pos);
  }
  // scroll pin test on home
  await p.goto(BASE + '/#/'); await p.waitForSelector('.toolcard'); await p.waitForTimeout(300);
  await p.evaluate(() => window.scrollTo(0, 700)); await p.waitForTimeout(250);
  const pin = await p.evaluate(() => {
    const tb = document.querySelector('.topbar').getBoundingClientRect();
    const tab = document.querySelector('.tabbar');
    const tabVisible = tab && getComputedStyle(tab).display !== 'none';
    const tabGap = tabVisible ? Math.round(window.innerHeight - tab.getBoundingClientRect().bottom) : null;
    return { tbTop: Math.round(tb.top), tabGap, tabPos: tab ? getComputedStyle(tab).position : 'none', scrolled: document.querySelector('.topbar').classList.contains('topbar--scrolled') };
  });
  check(`${vp.name}: top bar stays pinned after scroll`, pin.tbTop >= 0 && pin.tbTop <= 20, `top=${pin.tbTop}`);
  check(`${vp.name}: scroll shadow activates`, pin.scrolled === true);
  if (vp.name === 'mobile') {
    check('mobile: bottom tab bar fixed & pinned', pin.tabPos === 'fixed' && pin.tabGap >= 0 && pin.tabGap <= 20, `pos=${pin.tabPos} gap=${pin.tabGap}`);
    const tabs = await p.locator('.tabbar .tab').count();
    check('mobile: 5 tab destinations', tabs === 5, `${tabs}`);
    const ksOverflow = await p.evaluate(() => { const k = document.querySelector('.kindswitch'); return k ? k.scrollWidth > window.innerWidth : false; });
    check('mobile: kind switch fits viewport', !ksOverflow);
  } else {
    const nav = await p.locator('.topbar__nav .navlink').count();
    const settingsAction = await p.locator('.topbar__action[aria-label="Settings"]').count();
    check(`${vp.name}: 5 nav destinations (4 links + settings)`, nav === 4 && settingsAction === 1, `${nav}+${settingsAction}`);
  }
  check(`${vp.name}: zero browser errors`, errs.length === 0, errs.slice(0, 2).join('; '));
  await p.close();
}
await b.close();
const passed = results.filter((r) => r.ok).length;
console.log(`\n==== ${passed}/${results.length} LAYOUT CHECKS PASSED ====`);
const failed = results.filter((r) => !r.ok); if (failed.length) { console.log('FAILURES:'); failed.forEach((f) => console.log('  ' + f.n)); }
if (passed < results.length) process.exitCode = 1;
