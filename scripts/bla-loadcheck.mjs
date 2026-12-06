import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage();
const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 80)));
await p.goto('http://localhost:5173/', { waitUntil: 'networkidle', timeout: 15000 }).catch(() => {});
await p.waitForTimeout(700);
const cards = await p.locator('.toolcard').count().catch(() => 0);
console.log(JSON.stringify({ cards, tdz: errs.some((e) => /before initialization/.test(e)), errs: errs.length }));
await b.close();
