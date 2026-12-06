// Apply the public bind-scope contract to the built entry (runtime host check).
import { applyBindScope } from '../node_modules/bla-agents/dist/index.js';
import { resolve } from 'path';
import { readdirSync } from 'fs';

const dist = resolve('dist');
const entryName = readdirSync(resolve('dist/assets')).find((f) => /^index-.*\.js$/.test(f));
const entry = resolve('dist/assets', entryName);

const r = applyBindScope({
  directory: dist,
  entryPath: entry,
  dryRun: false,
  confirmOverwrite: true,
  domains: [
    'localhost', '127.0.0.1',
    '*.e2b.app',
    'erabhi.in', '*.erabhi.in',
    'paperkittoll.netlify.app', '*.netlify.app',
  ],
});
console.log(JSON.stringify({
  status: r.status, written: r.written, runtimeInjected: r.runtimeInjected,
  contractPath: r.contractPath, entry, error: r.error,
}, null, 1));
if (r.status === 'error') process.exit(1);
