// Daily Tools audit: every one of the 30 daily utilities, one by one.
// Compute tools are checked for correct math on known inputs; interactive
// widgets are exercised (start stopwatch, add list items, generate QR, etc.).
import { chromium } from 'playwright';
const BASE = 'http://localhost:5173';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 1600 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? ' — ' + info : ''}`); };
async function open(id) { await p.goto(BASE + '/#/'); await p.goto(BASE + '/#/tool/' + id); await p.waitForSelector('.page__title', { timeout: 20000 }); }
const head = () => p.locator('.daily__headline').textContent();
const setNum = async (idx, val) => { const loc = p.locator('.daily__inputs input[type=number]').nth(idx); await loc.fill(String(val)); };

// ---- compute tools: correctness ----
await open('emi-calculator'); await p.waitForSelector('.daily__headline');
check('emi: ₹5L @9% 5yr ≈ ₹10,379/mo', (await head()).includes('10,379'), await head());

await open('sip-calculator'); await p.waitForSelector('.daily__headline');
check('sip: ₹5k @12% 10yr ≈ ₹11.6L', /11,6\d,\d\d\d/.test(await head()), await head());

await open('gst-calculator'); await p.waitForSelector('.daily__headline');
check('gst add: 1000 @18% = 1180', (await head()).includes('1,180'), await head());

await open('discount-calculator'); await p.waitForSelector('.daily__headline');
check('discount: 2499 −30% = 1749.3', (await head()).includes('1,749.3'), await head());

await open('tip-split'); await p.waitForSelector('.daily__headline');
check('tip: 1200 +10% /4 = 330/person', (await head()).includes('330'), await head());

await open('fuel-cost'); await p.waitForSelector('.daily__headline');
check('fuel: 250km /18 ×104 ≈ 1444', (await head()).includes('1,444'), await head());

await open('electricity-bill'); await p.waitForSelector('.daily__headline');
check('electricity: 220×7.5+80 = 1730', (await head()).includes('1,730'), await head());

await open('salary-calculator'); await p.waitForSelector('.daily__headline');
check('salary: converts to monthly', (await head()).includes('/ month'), await head());

await open('percentage-calculator'); await p.waitForSelector('.daily__headline');
check('percentage: 25% of 200 = 50', (await head()).trim() === '50', await head());

await open('age-calculator'); await p.waitForSelector('.daily__headline');
check('age: 2000-01-01 → years', /years/.test(await head()), await head());

await open('bmi-calculator'); await p.waitForSelector('.daily__headline');
check('bmi: 68kg/170cm ≈ 23.5 Normal', (await head()).includes('23.5') && (await head()).includes('Normal'), await head());

await open('calorie-calculator'); await p.waitForSelector('.daily__headline');
check('calorie: kcal/day', /kcal \/ day/.test(await head()), await head());

await open('gpa-calculator'); await p.waitForSelector('.daily__headline');
check('gpa: 78,85,92,69,88 → 82.4%', (await head()).includes('82.4'), await head());

await open('unit-converter'); await p.waitForSelector('.daily__headline');
check('unit: 1 km = 0.6214 mile', (await head()).includes('0.6214'), await head());
// switch quantity → Weight, verify reset + compute
await p.locator('.daily__inputs select').first().selectOption('Weight'); await p.waitForTimeout(200);
check('unit: switches to Weight (kg→pound)', (await head()).includes('pound'), await head());

await open('temperature-converter'); await p.waitForSelector('.daily__headline');
check('temperature: 30°C = 86°F', (await p.locator('.daily__rows').textContent()).includes('86'), await head());

await open('number-to-words'); await p.waitForSelector('.daily__headline');
check('number-to-words: 125000 → lakh', /lakh/i.test(await head()), await head());

await open('roman-converter'); await p.waitForSelector('.daily__headline');
check('roman: 2026 → MMXXVI', (await head()).trim() === 'MMXXVI', await head());

await open('date-difference'); await p.waitForSelector('.daily__headline');
check('date-difference: days between', /days/.test(await head()), await head());

await open('word-counter'); await p.waitForSelector('.daily__headline');
await p.locator('.daily__inputs textarea').fill('Hello world this is a test');
await p.waitForTimeout(150);
check('word-counter: 6 words', (await head()).includes('6 words'), await head());

await open('case-converter'); await p.waitForSelector('.daily__headline');
await p.locator('.daily__inputs select').first().selectOption('upper'); await p.waitForTimeout(150);
check('case-converter: UPPER', (await head()).includes('HELLO WORLD'), await head());

// ---- interactive widgets ----
await open('qr-generator'); await p.waitForSelector('.daily__qrimg', { timeout: 15000 }); await p.waitForTimeout(400);
check('qr: code image generated', await p.evaluate(() => { const i = document.querySelector('.daily__qrimg'); return i && i.naturalWidth > 50; }));

await open('password-generator'); await p.waitForSelector('.daily__headline');
const pw = (await head()).trim();
check('password: 16-char generated', pw.length === 16, pw.length + ' chars');

await open('stopwatch'); await p.waitForSelector('.daily__big');
await p.click('button:has-text("Start")'); await p.waitForTimeout(400);
const sw = await p.locator('.daily__big').textContent();
check('stopwatch: runs', sw !== '00:00.00', sw);
await p.click('button:has-text("Lap")'); await p.waitForTimeout(150);
check('stopwatch: lap recorded', (await p.locator('.daily__laps .daily__row').count()) >= 1);

await open('countdown-timer'); await p.waitForSelector('.daily__count');
check('countdown: 4 time boxes', (await p.locator('.daily__countbox').count()) === 4);

await open('world-clock'); await p.waitForSelector('.daily__clocks');
check('world-clock: live clocks', (await p.locator('.daily__clock').count()) >= 3);

await open('random-picker'); await p.waitForSelector('.daily__randomresult');
await p.click('button:has-text("Pick a winner")'); await p.waitForTimeout(600);
const pick = (await p.locator('.daily__randomresult').textContent()).trim();
check('random-picker: picks a winner', pick.length > 0 && pick !== '—', pick);

await open('quick-notes'); await p.waitForSelector('.daily__addrow');
await p.locator('.daily__addrow textarea').fill('My first note'); await p.click('button:has-text("Add")'); await p.waitForTimeout(200);
check('notes: item added', (await p.locator('.daily__item').count()) === 1);

await open('todo-list'); await p.waitForSelector('.daily__addrow');
await p.locator('.daily__addrow input').fill('Buy milk'); await p.click('button:has-text("Add")'); await p.waitForTimeout(200);
await p.locator('.daily__tick').first().click(); await p.waitForTimeout(150);
check('todo: add + tick done', (await p.locator('.daily__item--done').count()) === 1);

await open('shopping-list'); await p.waitForSelector('.daily__addrow');
await p.locator('.daily__addrow input').fill('Rice'); await p.click('button:has-text("Add")'); await p.waitForTimeout(200);
check('shopping: item added', (await p.locator('.daily__item').count()) >= 1);

await open('expense-tracker'); await p.waitForSelector('.daily__expstats');
await p.locator('.daily__addrow input[type=number]').fill('250'); await p.click('.daily__addrow button.btn--primary'); await p.waitForTimeout(200);
check('expense: total updates', (await p.locator('.daily__expstats strong').first().textContent()).includes('250'), await p.locator('.daily__expstats strong').first().textContent());

await b.close();
const passed = results.filter((r) => r.ok).length;
console.log(`\n==== ${passed}/${results.length} DAILY CHECKS PASSED ====`);
console.log('BROWSER ERRORS:', errs.length ? errs.slice(0, 5) : 'none');
const failed = results.filter((r) => !r.ok); if (failed.length) { console.log('FAILURES:'); failed.forEach((f) => console.log('  ' + f.name)); }
import('fs').then((fs) => fs.writeFileSync('/tmp/daily-e2e-results.json', JSON.stringify(results, null, 2)));
if (passed < results.length || errs.length) process.exitCode = 1;
