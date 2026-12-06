// v0.6 upgrade acceptance test: navbar, footer, live previews, watermark
// image+color, interactive crop, info pages, version, animations.
import { chromium } from 'playwright';
import fs from 'fs';

const BASE = 'http://localhost:5173';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 2000 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? ' — ' + info : ''}`); };
// React-compatible range setter (fill() doesn't support type=range).
const setRange = (loc, v) => loc.evaluate((el, val) => {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(el, val);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}, String(v));

// 1. Navbar (desktop) + tabbar (mobile) have the 5 required destinations.
await page.goto(BASE + '/'); await page.waitForSelector('.toolcard');
const navTexts = await page.locator('.topbar__nav .navlink').allTextContents();
const hasSettingsAction = await page.locator('.topbar__action[aria-label="Settings"]').count() === 1;
check('navbar: PDF / Image / Daily / Recent + Settings action',
  ['PDF Tools', 'Image Tools', 'Daily Tools', 'Recent'].every((t) => navTexts.some((n) => n.includes(t))) && hasSettingsAction, navTexts.join(' | '));
const tabTexts = await page.locator('.tabbar .tab').allTextContents();
check('mobile tabbar: 5 destinations', tabTexts.length === 5, tabTexts.join(' | '));

// 2. Footer with legal links + social/donate buttons.
const footLinks = await page.locator('.footer__links a').allTextContents();
check('footer: About/Privacy/Terms/Support links',
  ['About developer', 'Privacy policy', 'Terms', 'Support'].every((t) => footLinks.some((f) => f.includes(t))), footLinks.join(' | '));
check('footer: coffee/donate button', (await page.locator('.footer .btn--coffee').count()) === 1);
check('footer: social buttons (github/instagram/whatsapp/mail/web)', (await page.locator('.footer__social .socialchip').count()) >= 5);
check('footer: Coffee Lottie animation renders', (await page.locator('.footer__coffee svg').count()) === 1);

// 3. Tool counts + kind switch.
const pdfCount = await page.locator('.toolcard').count();
check('home: 48 PDF tools', pdfCount === 48, `${pdfCount} cards`);
await page.click('.kindswitch__btn[href="#/images"]');
await page.waitForSelector('.toolcard');
const imgCount = await page.locator('.toolcard').count();
check('image home: 21 image tools', imgCount === 21, `${imgCount} cards`);
check('image home header (pipeline hero)', (await page.locator('.homebar__title').textContent()).includes('Image') && (await page.locator('.pipe').count()) === 1);
await page.click('.kindswitch__btn[href="#/daily"]');
await page.waitForSelector('.toolcard');
const dailyCount = await page.locator('.toolcard').count();
check('daily home: 30 daily tools', dailyCount === 30, `${dailyCount} cards`);
check('daily home: raster icons (no SVG)', (await page.locator('.toolgrid img.toolicon--img').count()) === 30 && (await page.locator('.toolgrid svg.toolicon').count()) === 0);

// 4. PDF watermark: image type + color picker + live preview reacts to changes.
await page.goto(BASE + '/#/tool/watermark'); await page.waitForSelector('.page__title');
await page.setInputFiles('input[type=file]', '/tmp/pk-a.pdf');
await page.waitForSelector('.studio img', { timeout: 30000 });
const wmSrc1 = await page.locator('.studio img').getAttribute('src');
check('watermark: live preview renders', !!wmSrc1 && wmSrc1.length > 100);
check('watermark: color picker present', (await page.locator('.colorfield input[type=color]').count()) === 1);
await page.locator('.colorfield input[type=text]').fill('#ff0000');
await page.waitForTimeout(2500);
const wmSrc2 = await page.locator('.studio img').getAttribute('src');
check('watermark: preview updates on color change', wmSrc1 !== wmSrc2);
const typeOpts = await page.locator('select').first().locator('option').allTextContents();
check('watermark: Text + Image/logo types', typeOpts.some((o) => /image/i.test(o)) && typeOpts.some((o) => /text/i.test(o)), typeOpts.join(' | '));
await page.locator('select').first().selectOption('image');
check('watermark: image picker appears for image type', (await page.locator('.imagefile').count()) === 1);
await page.locator('select').first().selectOption('text');
// opacity slider changes preview too
const op = page.locator('input[type=range]').nth(1);
await setRange(op, 0.6);
await page.waitForTimeout(2500);
const wmSrc3 = await page.locator('.studio img').getAttribute('src');
check('watermark: preview updates on opacity change', wmSrc2 !== wmSrc3);

// 5. Image tool live preview reacts to option changes (compress quality).
await page.goto(BASE + '/#/tool/image-compress'); await page.waitForSelector('.page__title');
await page.setInputFiles('input[type=file]', '/tmp/pk-img.png');
await page.waitForSelector('.studio img', { timeout: 30000 });
await page.waitForTimeout(800);
const meta1 = await page.locator('.studio__meta').textContent().catch(() => '');
const src1 = await page.locator('.studio img').getAttribute('src');
await setRange(page.locator('input[type=range]').first(), 0.2);
await page.waitForTimeout(1500);
const src2 = await page.locator('.studio img').getAttribute('src');
const meta2 = await page.locator('.studio__meta').textContent().catch(() => '');
check('image-compress: live preview present', !!src1);
check('image-compress: preview updates on quality change', src1 !== src2, `${meta1} → ${meta2}`);

// 6. Interactive crop overlay.
await page.goto(BASE + '/#/tool/image-crop'); await page.waitForSelector('.page__title');
await page.setInputFiles('input[type=file]', '/tmp/pk-img.png');
await page.waitForSelector('.cropbox', { timeout: 30000 });
await page.locator('select').first().selectOption('1:1'); // smaller-than-image box → movable
await page.waitForTimeout(900);
await page.locator('.cropbox').scrollIntoViewIfNeeded();
const box = await page.locator('.cropbox').boundingBox();
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await page.mouse.down();
await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2 + 25, { steps: 6 });
await page.mouse.up();
await page.waitForTimeout(1200);
const box2 = await page.locator('.cropbox').boundingBox();
check('crop: drag moves the crop box', Math.abs(box2.x - box.x) > 10, `Δx=${Math.round(box2.x - box.x)} Δy=${Math.round(box2.y - box.y)}`);
check('crop: live result preview present', (await page.locator('.studio__stage img').count()) >= 1);

// 7. Info pages.
await page.goto(BASE + '/#/about'); await page.waitForSelector('.devcard');
const aboutTxt = await page.locator('.devcard').textContent();
check('about: developer name + role', aboutTxt.includes('Abhishek Kumar') && aboutTxt.includes('B.Tech'));
check('about: portfolio/github/instagram buttons', (await page.locator('.devcard__actions .btn').count()) >= 6);
await page.goto(BASE + '/#/privacy'); await page.waitForSelector('.policy');
const privTxt = await page.locator('.policy').textContent();
check('privacy: no-collection policy + permissions + contact',
  privTxt.includes('None') && privTxt.includes('Permissions') && privTxt.includes('abhishekyadav954698@gmail.com'));
await page.goto(BASE + '/#/terms'); await page.waitForSelector('.policy');
check('terms: liability + acceptable use', (await page.locator('.policy').textContent()).includes('Limitation of liability'));
await page.goto(BASE + '/#/support'); await page.waitForSelector('.support-hero');
check('support: donate button + buy-me-a-coffee link', (await page.locator('.btn--coffee').count()) >= 1);
check('support: Coffee Lottie hero animation', (await page.locator('.support-hero__anim svg').count()) === 1);
check('support: 4 ways-to-help rows', (await page.locator('.supportlist .supportrow').count()) === 4);

// 8. Settings version + links.
await page.goto(BASE + '/#/settings'); await page.waitForSelector('.settings');
const setTxt = await page.locator('.page').textContent();
const APPVER = (fs.readFileSync('./src/lib/developer.js', 'utf8').match(/version:\s*'([^']+)'/) || [])[1];
check(`settings: version ${APPVER}`, setTxt.includes(APPVER));
check('settings: about/privacy/terms/support links', (await page.locator('.setrow--link').count()) === 4);
check('settings: theme preview cards', (await page.locator('.themecard').count()) === 3);
await page.click('.setgroup__toggle'); // expand the engines list
check('settings: SheetJS engine listed', (await page.locator('.page').textContent()).includes('SheetJS'));

// 9. Excel → PDF live preview.
await page.goto(BASE + '/#/tool/excel-to-pdf'); await page.waitForSelector('.page__title');
await page.setInputFiles('input[type=file]', '/tmp/pk-sheet.xlsx');
await page.waitForSelector('.studio img', { timeout: 30000 });
check('excel-to-pdf: live preview renders', (await page.locator('.studio img').count()) === 1);

// 10. Animations present in CSS (spinner/shimmer/rise) + progress markup on a run.
const css = fs.readFileSync('./src/styles.css', 'utf8');
check('animations: spin/shimmer/pulse/rise keyframes', ['pk-spin', 'pk-shimmer', 'pk-pulse', 'pk-rise'].every((k) => css.includes(k)));

await browser.close();
const passed = results.filter((r) => r.ok).length;
console.log(`\n==== ${passed}/${results.length} UPGRADE CHECKS PASSED ====`);
const failed = results.filter((r) => !r.ok);
if (failed.length) { console.log('FAILURES:'); failed.forEach((f) => console.log('  ' + f.name)); }
console.log('BROWSER ERRORS:', errors.length ? errors.slice(0, 5) : 'none');
fs.writeFileSync('/tmp/upgrade-e2e-results.json', JSON.stringify(results, null, 2));
process.exit(failed.length || errors.length ? 1 : 0);
