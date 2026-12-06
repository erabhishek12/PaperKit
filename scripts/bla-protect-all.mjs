// Parent: harden every dist artifact at bankrupt intensity, one isolated child
// process per file so peak memory stays within the sandbox. Mirrors harden's
// per-artifact protect step; vendored engines/WASM are excluded (public code).
import { spawnSync } from 'child_process';
import { readdirSync, mkdirSync, statSync, writeFileSync } from 'fs';
import { join, dirname, relative } from 'path';
import { fileURLToPath } from 'url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const mirror = join(dist, '.bla-hardened');

const EXCLUDE = [
  /^assets\/ort/, /^assets\/pdf\.worker\.min-/, /^assets\/pdfjs-/, /^assets\/office-/,
  /^assets\/xlsx-/, /^assets\/qpdf-.*\.wasm$/,
  /^vendor\/tess-core\//, /^vendor\/worker\.min\.js$/,
];
const isExcluded = (rel) => EXCLUDE.some((re) => re.test(rel));

// Collect JS/MJS/HTML artifacts (the protectable web build outputs).
function walk(dir, base = '') {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name === '.bla-hardened') continue;
    const rel = base ? `${base}/${name}` : name;
    const abs = join(dir, name);
    if (statSync(abs).isDirectory()) out.push(...walk(abs, rel));
    else if (/\.(js|mjs|cjs|html)$/.test(name)) out.push(rel);
  }
  return out;
}

const all = walk(dist);
const targets = all.filter((rel) => !isExcluded(rel));
const excluded = all.filter(isExcluded);
console.log(`Harden plan: ${targets.length} artifacts, ${excluded.length} excluded (vendored/WASM)`);

const results = [];
for (let i = 0; i < targets.length; i++) {
  const rel = targets[i];
  const input = join(dist, rel);
  const output = join(mirror, rel);
  mkdirSync(dirname(output), { recursive: true });
  const size = statSync(input).size;
  process.stdout.write(`[${i + 1}/${targets.length}] ${rel} (${(size / 1024).toFixed(0)} KB) … `);
  const intensity = process.env.BLA_INTENSITY || 'bankrupt';
  const r = spawnSync(process.execPath, ['--max-old-space-size=950', join(root, 'scripts/bla-protect-one.mjs'), input, output, intensity], {
    encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
  });
  let parsed = null;
  try { parsed = JSON.parse((r.stdout || '').trim().split('\n').pop()); } catch {}
  if (r.status === 0 && parsed?.ok) {
    const outSize = statSync(output).size;
    console.log(`OK score=${parsed.defenseScore ?? '?'} ×${parsed.tokenAmplificationFactor ?? '?'} → ${(outSize / 1024).toFixed(0)} KB`);
    results.push({ rel, ok: true, defenseScore: parsed.defenseScore, inSize: size, outSize });
  } else {
    console.log(`FAILED: ${parsed?.error || r.stderr?.slice(-300) || 'exit ' + r.status}`);
    results.push({ rel, ok: false, error: parsed?.error || r.stderr?.slice(-300) });
  }
}

writeFileSync(join(root, 'bla-protect-report.json'), JSON.stringify({ intensity: 'bankrupt', targets: results, excluded }, null, 2));
const okCount = results.filter((r) => r.ok).length;
console.log(`\nDONE: ${okCount}/${results.length} hardened. Report: bla-protect-report.json`);
process.exit(okCount === results.length ? 0 : 1);
