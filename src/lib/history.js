// Local-only recent-files history backed by IndexedDB. Nothing leaves the device.
const DB_NAME = 'paperkit';
const STORE = 'files';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const store = t.objectStore(STORE);
    const out = fn(store);
    t.oncomplete = () => { db.close(); resolve(out?.result); };
    t.onerror = () => { db.close(); reject(t.error); };
  });
}

export async function addRecord({ name, mime, blob, toolId }) {
  const record = {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    name, mime, blob, toolId,
    size: blob.size,
    createdAt: Date.now(),
  };
  await tx('readwrite', (s) => s.put(record));
  window.dispatchEvent(new Event('paperkit:history'));
  return record;
}

export async function listRecords() {
  const all = (await tx('readonly', (s) => s.getAll())) || [];
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function deleteRecord(id) {
  await tx('readwrite', (s) => s.delete(id));
  window.dispatchEvent(new Event('paperkit:history'));
}

export async function clearRecords() {
  await tx('readwrite', (s) => s.clear());
  window.dispatchEvent(new Event('paperkit:history'));
}

// ---- settings ----
const SETTINGS_KEY = 'paperkit:settings';
const DEFAULTS = {
  theme: 'system',
  keepHistory: true,
  accent: 'classic',
  customAccent: '#5b4fe0',
  navStyle: 'top',
  hideTopbar: false,
  toolLayout: 'grid',
  fontScale: 'm',
  corners: 'round',
  animations: true,
  haptics: true,
  taglines: true,
  hero: true,
  toolboxInNav: false,
};

// Keys that "Reset appearance" restores (everything visual, not data/account).
export const APPEARANCE_KEYS = [
  'accent', 'customAccent', 'navStyle', 'hideTopbar', 'toolLayout',
  'fontScale', 'corners', 'animations', 'haptics', 'taglines', 'hero',
];

export function getSettings() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}

export function setSettings(patch) {
  const next = { ...getSettings(), ...patch };
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event('paperkit:settings'));
  return next;
}

// ---- per-user navigation preference (Toolbox in navbar) ----
const navPrefKey = (userId) => `paperkit:navpref:${userId || 'guest'}`;

export function getNavPref(userId) {
  try {
    return { toolboxInNav: DEFAULTS.toolboxInNav, ...JSON.parse(localStorage.getItem(navPrefKey(userId)) || '{}') };
  } catch {
    return { toolboxInNav: DEFAULTS.toolboxInNav };
  }
}

export function setNavPref(userId, patch) {
  const next = { ...getNavPref(userId), ...patch };
  try { localStorage.setItem(navPrefKey(userId), JSON.stringify(next)); } catch {}
  window.dispatchEvent(new Event('paperkit:settings'));
  return next;
}

// ---- tool usage (for "most used rises to the top") ----
const USAGE_KEY = 'paperkit:usage';
export function getToolUsage() {
  try { return JSON.parse(localStorage.getItem(USAGE_KEY) || '{}'); } catch { return {}; }
}
export function recordToolUse(toolId) {
  if (!toolId) return;
  const u = getToolUsage();
  u[toolId] = (u[toolId] || 0) + 1;
  try { localStorage.setItem(USAGE_KEY, JSON.stringify(u)); } catch {}
  window.dispatchEvent(new Event('paperkit:usage'));
}
export function clearToolUsage() {
  try { localStorage.removeItem(USAGE_KEY); } catch {}
  window.dispatchEvent(new Event('paperkit:usage'));
}
// Sort tools by usage (desc), keeping original order as a stable tie-breaker.
export function sortByUsage(tools) {
  const u = getToolUsage();
  return [...tools]
    .map((t, i) => ({ t, i, n: u[t.id] || 0 }))
    .sort((a, b) => (b.n - a.n) || (a.i - b.i))
    .map((x) => x.t);
}
