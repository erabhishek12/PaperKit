// In-app update system (Android). Checks a static JSON manifest for a newer
// version, downloads the APK with progress, verifies its SHA-256, and hands it to
// the system installer via FileOpener. On the web it just opens the releases page.
//
// Manifest shape (public/app-update.json):
//   { "version":"1.14", "versionCode":15, "apkUrl":"https://…/PaperKit.apk",
//     "sha256":"<hex>", "size":39060106, "notes":"…", "mandatory":false }
//
// NOTE: the native install path needs an SDK build + on-device verification
// (unknown-sources permission, FileProvider grant). See AUDIT.md §6.
import { Capacitor } from '@capacitor/core';
import { APP, UPDATE } from './developer';
import { fetchAppUpdate } from './account';

const isNative = () => Capacitor.isNativePlatform();

// Compare dotted numeric versions: -1 if a<b, 0 if equal, 1 if a>b.
export function compareVersions(a, b) {
  const pa = String(a || '0').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
}

// Returns { available, current, latest, versionCode, apkUrl, sha256, size, notes,
// mandatory } or { available:false, error } on failure. Never throws.
// Source of truth is the Admin Panel config (Supabase). Falls back to the static
// JSON manifest only if the admin table has no active row.
export async function checkForUpdate() {
  // The desktop app is updated by installing a newer release, not in-app.
  if (/PaperKitDesktop\//.test(navigator.userAgent)) {
    return { available: false, current: APP.version, desktop: true };
  }
  let m = null;
  try { m = await fetchAppUpdate(); } catch { /* table may not exist yet */ }
  if (!m) {
    try {
      const res = await fetch(UPDATE.manifestUrl, { cache: 'no-store' });
      if (res.ok) m = await res.json();
    } catch { /* ignore */ }
  }
  if (!m || !m.version) return { available: false, error: 'No update information available.' };
  const newerByCode = Number.isFinite(m.versionCode) && Number.isFinite(APP.versionCode)
    ? m.versionCode > APP.versionCode : false;
  const newerByName = compareVersions(m.version, APP.version) > 0;
  return {
    available: newerByCode || newerByName,
    current: APP.version,
    latest: m.version,
    versionCode: m.versionCode,
    apkUrl: m.apkUrl,
    sha256: (m.sha256 || '').toLowerCase(),
    size: m.size || 0,
    notes: m.notes || '',
    mandatory: !!m.mandatory,
  };
}

async function sha256Hex(buffer) {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Download the APK with progress, verify hash, write to cache, return a file URI.
async function downloadApk(info, onProgress) {
  const res = await fetch(info.apkUrl);
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  const total = info.size || Number(res.headers.get('content-length')) || 0;
  let buffer;
  if (res.body && res.body.getReader) {
    const reader = res.body.getReader();
    const chunks = [];
    let received = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      if (total) onProgress?.(Math.min(received / total, 0.99), `Downloading… ${Math.round((received / total) * 100)}%`);
    }
    const merged = new Uint8Array(received);
    let off = 0;
    for (const c of chunks) { merged.set(c, off); off += c.length; }
    buffer = merged.buffer;
  } else {
    buffer = await res.arrayBuffer();
  }
  if (info.sha256) {
    onProgress?.(0.99, 'Verifying…');
    const hex = await sha256Hex(buffer);
    if (hex !== info.sha256) throw new Error('Update failed integrity check (SHA-256 mismatch). Not installing.');
  }
  const { Filesystem, Directory } = await import('@capacitor/filesystem');
  const bytes = new Uint8Array(buffer);
  let bin = '';
  const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  const path = `update/PaperKit-${info.latest || 'new'}.apk`;
  const written = await Filesystem.writeFile({ directory: Directory.Cache, path, data: btoa(bin), recursive: true });
  return written.uri;
}

// Full flow. onProgress(fraction,label). Returns { ok, message }.
export async function downloadAndInstall(info, onProgress) {
  if (!isNative()) {
    // Web can't sideload — open the releases page instead.
    try { window.open(UPDATE.releasesUrl, '_blank', 'noopener'); } catch {}
    return { ok: true, message: 'Opened the download page.' };
  }
  if (!info?.apkUrl) return { ok: false, message: 'No download URL in the update manifest.' };
  try {
    const uri = await downloadApk(info, onProgress);
    onProgress?.(1, 'Opening installer…');
    const { FileOpener } = await import('@capacitor-community/file-opener');
    await FileOpener.open({ filePath: uri, contentType: 'application/vnd.android.package-archive' });
    // Android 8+ shows the "allow install from this source" prompt if needed;
    // the system installer handles that UX.
    return { ok: true, message: 'Installer opened. Follow the prompts to update.' };
  } catch (e) {
    return { ok: false, message: e?.message || 'Update failed.' };
  }
}
