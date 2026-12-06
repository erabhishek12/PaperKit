// Cross-platform file output. On the web we use blob downloads; on Android
// (Capacitor) blob: downloads and target=_blank are no-ops, so we write real
// files with the Filesystem plugin and open/share them natively.
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { FileOpener } from '@capacitor-community/file-opener';
import { Share } from '@capacitor/share';

export const isNative = () => Capacitor.isNativePlatform();

export const SITE_URL = 'https://paperkittoll.netlify.app/';

// Bilingual (English + Hindi) share captions, picked at random.
const SHARE_MESSAGES = [
  `Made this with PaperKit — thought you might need it too! 🐻✨ Free, and everything stays on your phone.
PaperKit se banaya hai — socha tumhe bhi chahiye hoga! 🐻✨ Free hai, sab kuch phone pe hi rehta hai.`,
  `Found a cute app that does all PDF/image work on your phone — no uploads! 🥹 Try it:
Ek pyaara app mila jo PDF/image ke saare kaam phone pe karta hai — bina upload ke! 🥹 Try karo:`,
  `This file is ready with PaperKit 💙 You can use it for your docs too — totally free:
Ye file PaperKit se ready ki 💙 Tum bhi apne docs ke liye use kar sakte ho — bilkul free:`,
  `Look what I made! ✨ PaperKit — PDF, image, everything in one app. Here’s the link for you:
Dekho kya banaya! ✨ PaperKit — PDF, image, sab ek app me. Tumhare liye bhi link:`,
];

export function shareText() {
  return `${SHARE_MESSAGES[Math.floor(Math.random() * SHARE_MESSAGES.length)]}\n${SITE_URL}`;
}

function safeName(name) {
  return String(name || 'file').replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, ' ').trim().slice(0, 120) || 'file';
}

// blob -> base64 (no data: prefix), chunked to avoid call-stack limits.
async function blobToBase64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function webDownload(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// Write to the app cache (always permitted) and return its file:// URI.
async function writeCache(blob, name) {
  const data = await blobToBase64(blob);
  const res = await Filesystem.writeFile({
    path: `PaperKit/${safeName(name)}`,
    data,
    directory: Directory.Cache,
    recursive: true,
  });
  return res.uri;
}

async function shareUri(uri, name, withPromo = true) {
  const text = withPromo ? shareText() : undefined;
  await Share.share({
    title: name,
    text,
    url: withPromo ? SITE_URL : undefined,
    files: [uri],
    dialogTitle: 'Share file',
  });
  if (withPromo && text) {
    try { await navigator.clipboard?.writeText(text); } catch {}
  }
}

// SAVE — persist the file so the user can find it later.
// Native: public Documents/PaperKit (falls back to the share sheet). Web: download.
export async function saveFile(blob, name) {
  const clean = safeName(name);
  if (!isNative()) {
    webDownload(blob, clean);
    return { ok: true, message: `Saved “${clean}” to your downloads.` };
  }
  try {
    const data = await blobToBase64(blob);
    await Filesystem.writeFile({
      path: `PaperKit/${clean}`,
      data,
      directory: Directory.Documents,
      recursive: true,
    });
    return { ok: true, message: `Saved to Documents/PaperKit/${clean}` };
  } catch (e) {
    // Older Android / scoped-storage denial: let the user save via the share sheet.
    try {
      const uri = await writeCache(blob, clean);
      await shareUri(uri, clean);
      return { ok: true, message: 'Choose where to save it in the share sheet.' };
    } catch (e2) {
      return { ok: false, message: `Could not save: ${e2?.message || e?.message || 'unknown error'}` };
    }
  }
}

// OPEN — show the file in a viewer.
// Native: write to cache + FileOpener (falls back to share). Web: new tab.
export async function openFile(blob, name, mime) {
  const clean = safeName(name);
  const type = mime || blob.type || 'application/octet-stream';
  if (!isNative()) {
    const url = URL.createObjectURL(blob);
    const w = window.open(url, '_blank');
    if (!w) webDownload(blob, clean); // popup blocked -> download instead
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return { ok: true, message: `Opening “${clean}”…` };
  }
  let uri;
  try {
    uri = await writeCache(blob, clean);
    await FileOpener.open({ filePath: uri, contentType: type });
    return { ok: true, message: `Opening “${clean}”…` };
  } catch (e) {
    try {
      if (!uri) uri = await writeCache(blob, clean);
      await shareUri(uri, clean);
      return { ok: true, message: 'Pick an app to open it.' };
    } catch (e2) {
      return { ok: false, message: `Could not open: ${e2?.message || e?.message || 'no app found'}` };
    }
  }
}

// SHARE — send the file to another app.
export async function shareFile(blob, name, mime) {
  const clean = safeName(name);
  if (!isNative()) {
    if (navigator.share) {
      try {
        const file = new File([blob], clean, { type: mime || blob.type || 'application/octet-stream' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: clean, text: shareText() });
          return { ok: true, message: 'Shared.' };
        }
      } catch (e) {
        if (e?.name === 'AbortError') return { ok: true, message: '' };
      }
    }
    webDownload(blob, clean);
    return { ok: true, message: `Saved “${clean}” to your downloads.` };
  }
  try {
    const uri = await writeCache(blob, clean);
    await shareUri(uri, clean);
    return { ok: true, message: '' };
  } catch (e) {
    if (/cancel/i.test(String(e?.message || e))) return { ok: true, message: '' };
    return { ok: false, message: `Could not share: ${e?.message || 'unknown error'}` };
  }
}

// SHARE THE APP itself (no file) — used by SharePrompt and Settings.
export async function shareApp() {
  const text = shareText();
  if (!isNative()) {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'PaperKit', text });
        return { ok: true };
      } catch (e) {
        if (e?.name === 'AbortError') return { ok: true };
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true, message: 'Link copied — paste it anywhere!' };
    } catch {
      return { ok: false, message: 'Could not share.' };
    }
  }
  try {
    await Share.share({ title: 'PaperKit', text, dialogTitle: 'Share PaperKit' });
    return { ok: true };
  } catch (e) {
    return /cancel/i.test(String(e?.message || e)) ? { ok: true } : { ok: false, message: 'Could not share.' };
  }
}
