// PaperKit Desktop shell integration (Electron on Windows/macOS/Linux).
// Every hook here is a no-op in the Android APK and on the website, so the
// mobile/web behaviour is untouched. The desktop shell identifies itself with a
// "PaperKitDesktop/<ver>" token in the user agent (set by the Electron main).
import { getSettings, setSettings } from './history';
import { setIncoming } from './incoming';
import { toast } from './toast';

export const isDesktop = () =>
  typeof navigator !== 'undefined' && /PaperKitDesktop\//.test(navigator.userAgent);

// Native bridge exposed by the Electron preload via contextBridge (optional).
const bridge = () => (typeof window !== 'undefined' ? window.paperkitDesktop : null);

// Route a batch of File objects to the most suitable tool, exactly like the
// Android "Open with" hand-off.
function filesToTool(files) {
  if (!files || !files.length) return;
  setIncoming(files);
  const allPdf = files.every((f) => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name));
  const allImg = files.every((f) => /^image\//i.test(f.type) || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name));
  const target = allPdf ? (files.length > 1 ? '/tool/merge' : '/tool/read-pdf')
    : allImg ? '/tool/images-to-pdf' : '/tool/merge';
  window.location.hash = '#' + target;
  toast(`Opened ${files.length} file${files.length > 1 ? 's' : ''} in PaperKit`);
}

// Turn {name,type,data(base64)} payloads from the native Open dialog into Files.
function payloadsToFiles(list) {
  const out = [];
  for (const f of list || []) {
    try {
      const bin = atob(f.data);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      out.push(new File([bytes], f.name || 'file', { type: f.type || 'application/octet-stream' }));
    } catch { /* skip unreadable */ }
  }
  return out;
}

export function initDesktop() {
  if (!isDesktop()) return;
  document.body.classList.add('desktop');

  // A windowed app reads best with the persistent left rail. Seed it once; the
  // user can still switch back to the top bar in Settings.
  try {
    if (!localStorage.getItem('paperkit:desktop-init')) {
      const s = getSettings();
      if (s.navStyle === 'top') setSettings({ navStyle: 'left' });
      localStorage.setItem('paperkit:desktop-init', '1');
    }
  } catch { /* storage unavailable */ }

  // Global drag & drop: drop files anywhere on the window to open them.
  let depth = 0;
  const overlay = document.createElement('div');
  // NOTE: unique class — the app's own per-tool file picker also uses
  // ".dropzone", so the overlay must never reuse that name (doing so hid
  // every tool's picker in v1.15.0).
  overlay.className = 'pk-drop-overlay';
  overlay.innerHTML = '<div class="pk-drop-overlay__card"><strong>Drop files to open</strong><span>PDF, images, Office documents</span></div>';
  document.body.appendChild(overlay);
  const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
  window.addEventListener('dragenter', (e) => { if (!hasFiles(e)) return; e.preventDefault(); depth++; overlay.classList.add('on'); });
  window.addEventListener('dragover', (e) => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  window.addEventListener('dragleave', (e) => { if (!hasFiles(e)) return; depth = Math.max(0, depth - 1); if (!depth) overlay.classList.remove('on'); });
  window.addEventListener('drop', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault(); depth = 0; overlay.classList.remove('on');
    filesToTool(Array.from(e.dataTransfer.files || []));
  });

  // Native "File > Open" dialog -> main reads the files -> here.
  const b = bridge();
  if (b && typeof b.onOpenFiles === 'function') {
    b.onOpenFiles((list) => filesToTool(payloadsToFiles(list)));
  }

  // Keep external links opening in the system browser, never inside the app.
  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (/^https?:\/\//i.test(href) && b && typeof b.openExternal === 'function') {
      e.preventDefault();
      b.openExternal(href);
    }
  });
}
