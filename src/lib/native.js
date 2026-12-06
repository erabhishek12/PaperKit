// Native-app shell behaviour: suppress web-like context menus / gestures, and on
// Android style the status bar + hide the branded splash so it feels like an app.
import { Capacitor } from '@capacitor/core';
import { getSettings } from './history';
import { setIncoming } from './incoming';
import { toast } from './toast';

const isNative = () => Capacitor.isNativePlatform();

// ---- "Open with" / "Share to" incoming files (Android) ----
// MainActivity copies the incoming stream to cache and fires this event (retried
// a few times on cold start), so we dedupe by token.
let lastOpenToken = null;
async function handleOpenFile(detail) {
  if (!isNative() || !detail || !Array.isArray(detail.files) || !detail.files.length) return;
  if (detail.token && detail.token === lastOpenToken) return;
  lastOpenToken = detail.token || String(Date.now());
  try {
    const { Filesystem, Directory } = await import('@capacitor/filesystem');
    const files = [];
    for (const f of detail.files) {
      try {
        const { data } = await Filesystem.readFile({ directory: Directory.Cache, path: f.path });
        const bin = atob(data);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        files.push(new File([bytes], f.name || 'file', { type: f.mime || 'application/octet-stream' }));
      } catch { /* skip unreadable entry */ }
    }
    if (!files.length) return;
    setIncoming(files);
    const allPdf = files.every((f) => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name));
    const allImg = files.every((f) => /^image\//i.test(f.type));
    const target = allPdf ? (files.length > 1 ? '/tool/merge' : '/tool/read-pdf')
      : allImg ? '/tool/images-to-pdf' : '/tool/merge';
    window.location.hash = '#' + target;
    toast(`Opened ${files.length} file${files.length > 1 ? 's' : ''} in PaperKit`);
  } catch { /* filesystem unavailable */ }
}
const isDark = () => {
  const t = getSettings().theme;
  return t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
};

// Block the long-press / right-click context menu everywhere except editable
// fields (so the UI doesn't behave like a web page). Editable fields keep theirs.
function suppressContextMenu() {
  document.addEventListener('contextmenu', (e) => {
    const t = e.target;
    const editable = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    if (!editable) e.preventDefault();
  });
  // iOS pinch-gesture zoom guard.
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  // Stop drag-start on images/links (web-like dragging).
  document.addEventListener('dragstart', (e) => {
    if (e.target && (e.target.tagName === 'IMG' || e.target.tagName === 'A')) e.preventDefault();
  });
}

async function styleStatusBar() {
  if (!isNative()) return;
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    const dark = isDark();
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setBackgroundColor({ color: dark ? '#0a0c13' : '#f6f7fb' });
    await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light });
  } catch { /* status bar is cosmetic */ }
}

async function hideSplash() {
  if (!isNative()) return;
  try {
    const { SplashScreen } = await import('@capacitor/splash-screen');
    await SplashScreen.hide({ fadeOutDuration: 300 });
  } catch { /* splash auto-hides anyway */ }
}

export function initNativeShell() {
  suppressContextMenu();
  // Desktop shell: wire drag & drop / native file open, skip all Android chrome.
  if (typeof navigator !== 'undefined' && /PaperKitDesktop\//.test(navigator.userAgent)) {
    import('./desktop').then(({ initDesktop }) => initDesktop());
    return;
  }
  styleStatusBar();
  // Receive files opened/shared into PaperKit from other apps.
  window.addEventListener('paperkit:open-file', (e) => handleOpenFile(e.detail));
  // Re-style the status bar when the theme changes.
  window.addEventListener('paperkit:settings', styleStatusBar);
  try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', styleStatusBar); } catch {}
  // Hide the splash once the first frame is ready.
  if (document.readyState === 'complete') setTimeout(hideSplash, 350);
  else window.addEventListener('load', () => setTimeout(hideSplash, 350));
}
