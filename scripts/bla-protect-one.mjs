// Child: protect ONE artifact at bankrupt intensity (bounded memory).
import { protectTarget } from '../node_modules/bla-agents/dist/index.js';
import { readFileSync } from 'fs';
const [input, output] = process.argv.slice(2);
const intensity = process.argv[4] || process.env.BLA_INTENSITY || 'bankrupt';
const cfg = JSON.parse(readFileSync(new URL('../bla.config.json', import.meta.url), 'utf8'));
const seed = process.argv[5] || process.env.BLA_SEED || cfg.seed;
try {
  const r = protectTarget({
    inputPath: input, outputPath: output,
    intensity, seed,
    selfSeal: false, // browser ESM bundles: engine skips self-seal (SRI is the web path)
  });
  console.log(JSON.stringify({ ok: true, input, output, defenseScore: r.defenseScore, tokenAmplificationFactor: r.tokenAmplificationFactor, format: r.format }));
} catch (e) {
  console.log(JSON.stringify({ ok: false, input, error: String(e?.message || e) }));
  process.exit(1);
}
