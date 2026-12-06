// Search for a project seed whose bankrupt weave is TDZ-safe for app-comp.
import { spawnSync } from 'child_process';
import { copyFileSync } from 'fs';
import { chromium } from 'playwright';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const target = 'assets/app-comp-BwcNmCWI.js';
const browser = await chromium.launch();
const seeds = process.argv.slice(2);
let winner = null;
for (const seed of seeds) {
  const out = '/tmp/ac-seed.js';
  const r = spawnSync(process.execPath, ['--max-old-space-size=950', join(root, 'scripts/bla-protect-one.mjs'), join(root, 'dist', target), out, 'bankrupt', seed], { encoding: 'utf8' });
  if (r.status !== 0) { console.log(seed, '→ protect failed'); continue; }
  copyFileSync(out, '/tmp/hardened-app/' + target);
  const p = await browser.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 80)));
  await p.goto('http://localhost:5173/', { waitUntil: 'networkidle', timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(800);
  const cards = await p.locator('.toolcard').count().catch(() => 0);
  const tdz = errs.some((e) => /before initialization/.test(e));
  console.log(`${seed} → cards=${cards} tdz=${tdz} errs=${errs.length}`);
  await p.close();
  if (cards > 0 && !tdz) { winner = seed; break; }
}
await browser.close();
console.log(winner ? `\nWINNER: ${winner}` : '\nNo TDZ-safe seed found in this batch');
