// qpdf (Apache-2.0) compiled to WASM — powers encryption, decryption,
// lossless optimization and linearization. Loaded lazily on first use.
import qpdfJsUrl from '@jspawn/qpdf-wasm/qpdf.js?url';
import qpdfWasmUrl from '@jspawn/qpdf-wasm/qpdf.wasm?url';

let modulePromise = null;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error('Could not load the qpdf engine.'));
    document.head.appendChild(s);
  });
}

async function getQpdf() {
  if (!modulePromise) {
    modulePromise = (async () => {
      // Load qpdf.js as a classic script so its UMD export lands on globalThis.exports,
      // independent of bundler CJS interop.
      globalThis.exports = {};
      await loadScript(qpdfJsUrl);
      const factory = globalThis.exports.Module;
      delete globalThis.exports;
      if (typeof factory !== 'function') throw new Error('qpdf engine failed to initialize.');
      return factory({ locateFile: () => qpdfWasmUrl });
    })();
  }
  return modulePromise;
}

// Run qpdf with args; input/output handled via the virtual FS.
// Returns output bytes. qpdf exit codes: 0 ok, 2 error, 3 warnings (output still valid).
export async function runQpdf(inputBytes, args, { password } = {}) {
  const qpdf = await getQpdf();
  const FS = qpdf.FS;
  const stamp = `${Date.now()}`;
  const inPath = `/in-${stamp}.pdf`;
  const outPath = `/out-${stamp}.pdf`;
  FS.writeFile(inPath, inputBytes);
  const fullArgs = [...args];
  if (password != null) fullArgs.unshift(`--password=${password}`);
  fullArgs.push(inPath, outPath);
  let code = 0;
  let stderr = '';
  const origErr = console.error;
  console.error = (...a) => { stderr += a.join(' ') + '\n'; };
  try {
    code = qpdf.callMain(fullArgs) ?? 0;
  } catch (e) {
    code = e?.status ?? 2;
    if (e?.message && !/exit/i.test(e.message)) stderr += e.message;
  } finally {
    console.error = origErr;
  }
  let out = null;
  try { out = FS.readFile(outPath); } catch { /* no output */ }
  try { FS.unlink(inPath); } catch { /* ignore */ }
  try { FS.unlink(outPath); } catch { /* ignore */ }
  if (code === 2 || !out) {
    if (/invalid password/i.test(stderr)) throw new Error('Wrong password — could not unlock this PDF.');
    if (/encrypted/i.test(stderr) && password == null) throw new Error('This PDF is password-protected. Use the Unlock tool first.');
    throw new Error(stderr.trim() || 'qpdf could not process this file.');
  }
  return out;
}
