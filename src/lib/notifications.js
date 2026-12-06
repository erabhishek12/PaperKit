// Android notification permission + local-notification scheduling.
// Real Capacitor LocalNotifications flow — no mocks. Tracks the user's decision
// so we never nag after a denial; Settings can re-request explicitly.
import { isNative } from './fileio';

const PERM_KEY = 'paperkit:notif-perm';   // 'granted' | 'denied' | 'dismissed'
const SEEN_KEY = 'paperkit:notif-seen';   // ids already pushed as native notifications

export function getNotifPermState() {
  try { return localStorage.getItem(PERM_KEY) || 'unknown'; } catch { return 'unknown'; }
}
function setPermState(v) {
  try { localStorage.setItem(PERM_KEY, v); } catch {}
}

// The OS permission is the source of truth (WebView localStorage can be evicted,
// which previously made the prompt reappear on every launch). Sync it into our
// cached state and return 'granted' | 'denied' | 'prompt' | 'unknown'.
export async function syncNotifPermState() {
  if (!isNative()) return 'unknown';
  try {
    const LN = await plugin();
    const cur = await LN.checkPermissions();
    const d = cur.display; // 'granted' | 'denied' | 'prompt'
    if (d === 'granted') setPermState('granted');
    else if (d === 'denied') setPermState('denied');
    return d;
  } catch { return 'unknown'; }
}

// Which notifications have already been delivered as system notifications.
export function getNotifSeen() {
  try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); } catch { return []; }
}
export function markNotifSeen(ids) {
  try { localStorage.setItem(SEEN_KEY, JSON.stringify([...new Set([...getNotifSeen(), ...ids])])); } catch {}
}

async function plugin() {
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  return LocalNotifications;
}

// Request the Android 13+ POST_NOTIFICATIONS runtime permission.
// - If already granted, returns granted.
// - If the user previously denied/dismissed, does NOT re-prompt unless force.
// - force=true is used when the user explicitly taps "Enable" in Settings.
export async function ensureNotifPermission({ force = false } = {}) {
  if (!isNative()) return { granted: false, native: false };
  try {
    const LN = await plugin();
    const cur = await LN.checkPermissions();
    if (cur.display === 'granted') { setPermState('granted'); return { granted: true, native: true }; }
    const state = getNotifPermState();
    if ((state === 'denied' || state === 'dismissed') && !force) {
      return { granted: false, native: true, blocked: true };
    }
    const res = await LN.requestPermissions();
    const granted = res.display === 'granted';
    setPermState(granted ? 'granted' : 'denied');
    return { granted, native: true, denied: !granted };
  } catch {
    return { granted: false, native: true };
  }
}

// User chose "Not now" on the explanation — remember so we don't nag again.
export function dismissNotifPrompt() { setPermState('dismissed'); }

// Stable 32-bit id from a notification's string/uuid id.
function hashId(id) {
  let h = 0;
  const s = String(id);
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h) % 2147483647;
}

// Schedule a system notification ONLY if permission is already granted.
// Never requests permission here — requesting happens solely via the first-launch
// explainer or the explicit Settings toggle, so opening the app never nags.
export async function scheduleNativeNotification(n) {
  if (!isNative()) return;
  try {
    const LN = await plugin();
    const cur = await LN.checkPermissions();
    if (cur.display !== 'granted') return;
    await LN.schedule({
      notifications: [{
        id: hashId(n.id),
        title: n.title || 'PaperKit',
        body: n.body || '',
        extra: { url: n.url || null },
        smallIcon: 'ic_stat_icon_config_sample',
      }],
    });
  } catch {}
}

// Listen for taps on system notifications → open the attached URL in-app.
export async function onNotificationTap(handler) {
  if (!isNative()) return () => {};
  try {
    const LN = await plugin();
    const sub = await LN.addListener('localNotificationActionPerformed', (e) => {
      const url = e.notification?.extra?.url;
      if (url) handler(url);
    });
    return () => sub.remove();
  } catch {
    return () => {};
  }
}
