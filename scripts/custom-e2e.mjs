// v1.11 customization e2e — accent colour, navigation, layouts, comfort.
// Run: node scripts/custom-e2e.mjs   (dev server on :5173)
import { chromium } from 'playwright';

const BASE = 'http://localhost:5173';
let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.log(`  ✗ FAIL: ${name}`); } };

const browser = await chromium.launch();
const errors = [];

async function fresh(viewport = { width: 390, height: 844 }) {
  const page = await browser.newPage({ viewport });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(BASE + '/#/');
  await page.waitForSelector('.toolcard');
  return page;
}
const setSettings = (page, patch) => page.evaluate((p) => {
  const cur = JSON.parse(localStorage.getItem('paperkit:settings') || '{}');
  localStorage.setItem('paperkit:settings', JSON.stringify({ ...cur, ...p }));
  window.dispatchEvent(new Event('paperkit:settings'));
}, patch);

console.log('— defaults unchanged —');
{
  const p = await fresh();
  ok(await p.locator('.topbar').isVisible(), 'top bar visible by default');
  ok(await p.locator('.toolgrid--grid').count() === 1, 'grid layout by default');
  ok(await p.locator('.hero3').count() === 1, 'hero present by default');
  ok(await p.locator('.toolcard__tag').first().isVisible(), 'taglines on by default');
  ok(await p.locator('.rail').count() === 0, 'no rail by default');
  await p.close();
}

console.log('— settings UI —');
{
  const p = await fresh();
  await p.goto(BASE + '/#/settings'); await p.waitForSelector('.settings');
  ok(await p.locator('.swatch').count() === 11, '10 presets + custom picker');
  ok(await p.locator('.layoutcard').count() === 4, '4 layout cards');
  ok(await p.locator('.seg').count() === 3, '3 segmented controls (nav, size, corners)');
  ok(await p.locator('input[type=color]').count() === 1, 'native colour picker present');
  const switches = await p.locator('.setrow--switch').count();
  ok(switches >= 6, `comfort + nav switches present (${switches})`);
  await p.close();
}

console.log('— accent colour —');
{
  const p = await fresh();
  await setSettings(p, { theme: 'light', accent: '#0d9488' });
  await p.waitForTimeout(250);
  const prim = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--primary').trim());
  ok(prim.length === 7 && prim !== '#5b4fe0', `light accent applied (${prim})`);
  const rgb = await p.evaluate(() => document.documentElement.style.getPropertyValue('--accent-rgb'));
  ok(/^\d+, \d+, \d+$/.test(rgb), 'ambient accent rgb set');
  // dark: same accent must be brightened for contrast
  await setSettings(p, { theme: 'dark' });
  await p.waitForTimeout(450);
  const primDark = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--primary').trim());
  const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; };
  ok(lum(primDark) >= 0.55, `dark accent auto-brightened (${primDark})`);
  // any custom colour via the native picker
  await p.goto(BASE + '/#/settings'); await p.waitForSelector('.swatches');
  await p.evaluate(() => {
    const inp = document.querySelector('input[type=color]');
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(inp, '#ff0000');
    inp.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await p.waitForTimeout(200);
  const stored = await p.evaluate(() => JSON.parse(localStorage.getItem('paperkit:settings')).accent);
  ok(stored === '#ff0000', 'custom colour persisted (#ff0000)');
  // reset to classic removes inline overrides
  await setSettings(p, { accent: '' });
  await p.waitForTimeout(200);
  const inline = await p.evaluate(() => document.documentElement.style.getPropertyValue('--primary'));
  ok(inline === '', 'classic restores built-in palette');
  await p.close();
}

console.log('— navigation —');
{
  const p = await fresh();
  await setSettings(p, { hideTopbar: true });
  await p.waitForTimeout(250);
  ok(await p.locator('.topbar').count() === 0, 'top bar hidden');
  ok(await p.locator('.tabbar').isVisible(), 'bottom bar still available (mobile)');
  await setSettings(p, { hideTopbar: false });
  await p.close();

  const d = await fresh({ width: 1280, height: 800 });
  await setSettings(d, { navStyle: 'left' });
  await d.waitForTimeout(300);
  ok(await d.locator('.rail').isVisible(), 'left rail visible on desktop');
  ok(await d.locator('.topbar').isHidden(), 'top bar replaced by rail');
  ok(await d.locator('.rail__indicator').count() === 1, 'rail sliding indicator present');
  await d.locator('.rail__nav .navlink').nth(1).click();
  await d.waitForTimeout(400);
  ok(d.url().includes('/images'), 'rail navigation works');
  const overflow = await d.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(overflow <= 0, 'no horizontal overflow with rail');
  await setSettings(d, { navStyle: 'top' });
  await d.waitForTimeout(250);
  ok(await d.locator('.topbar').isVisible(), 'back to top bar');
  await d.close();
}

console.log('— tool layouts —');
{
  const p = await fresh();
  for (const [id, dir] of [['list', 'row'], ['circle', 'column'], ['compact', 'column'], ['grid', 'column']]) {
    await setSettings(p, { toolLayout: id });
    await p.waitForTimeout(200);
    ok(await p.locator(`.toolgrid--${id}`).count() === 1, `${id} layout class`);
    const fd = await p.locator('.toolcard').first().evaluate((el) => getComputedStyle(el).flexDirection);
    ok(fd === dir, `${id} card direction (${fd})`);
  }
  await setSettings(p, { toolLayout: 'list' });
  await p.waitForTimeout(200);
  ok(await p.locator('.toolcard__chev').first().isVisible(), 'list rows show chevron');
  await setSettings(p, { toolLayout: 'circle', taglines: false });
  await p.waitForTimeout(200);
  ok(await p.locator('.toolcard__tag').count() === 0, 'taglines hidden');
  const radius = await p.locator('.toolgrid--circle .toolicon--img').first().evaluate((el) => getComputedStyle(el).borderRadius);
  ok(radius === '50%', 'circle bubbles are round');
  await p.close();
}

console.log('— comfort —');
{
  const p = await fresh();
  await setSettings(p, { fontScale: 1.25 });
  await p.waitForTimeout(200);
  const zoom = await p.locator('.main').evaluate((el) => getComputedStyle(el).zoom);
  ok(String(zoom) === '1.25', `content zoom XL (${zoom})`);
  await setSettings(p, { corners: 'sharp' });
  await p.waitForTimeout(200);
  const r = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--radius').trim());
  ok(r === '4px', 'sharp corners');
  await setSettings(p, { animations: false });
  await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.documentElement.classList.contains('pk-noanim')), 'animations-off class');
  const ph1 = await p.locator('.pipe').getAttribute('data-phase');
  await p.waitForTimeout(3600);
  const ph2 = await p.locator('.pipe').getAttribute('data-phase');
  ok(ph1 === ph2, 'hero loop paused when animations off');
  await setSettings(p, { hero: false });
  await p.waitForTimeout(200);
  ok(await p.locator('.hero3').count() === 0, 'hero can be hidden');
  await setSettings(p, { haptics: false });
  const hap = await p.evaluate(() => JSON.parse(localStorage.getItem('paperkit:settings')).haptics);
  ok(hap === false, 'haptics switch persists');
  await p.close();
}

console.log('— reset appearance —');
{
  const p = await fresh();
  await setSettings(p, { theme: 'dark', accent: '#dc2626', toolLayout: 'circle', hideTopbar: true, fontScale: 1.25 });
  await p.goto(BASE + '/#/settings'); await p.waitForSelector('.settings');
  await p.getByRole('button', { name: 'Reset', exact: true }).first().click();
  await p.waitForSelector('.confirm__panel');
  await p.getByRole('button', { name: 'Reset appearance' }).click();
  await p.waitForTimeout(350);
  const s = await p.evaluate(() => JSON.parse(localStorage.getItem('paperkit:settings')));
  ok(s.accent === '' && s.toolLayout === 'grid' && s.hideTopbar === false && s.fontScale === 1, 'appearance defaults restored');
  ok(s.theme === 'dark', 'theme preserved through reset');
  await p.close();
}

ok(errors.length === 0, `zero page errors (${errors.length})`);
if (errors.length) console.log(errors.slice(0, 5));
await browser.close();
console.log(`\nCUSTOM E2E: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
