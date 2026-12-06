// Account layer: Supabase auth (email + Google), profiles, notifications,
// posters, banners, toolbox and admin CRUD. Files never touch this layer —
// all document processing stays on-device.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { isNative } from './fileio';
import { isDesktop } from './desktop';
import { toast } from './toast';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://example.supabase.co';
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'configure-your-public-key';
const ADMIN_EMAILS = ['abhishekyadav954698@gmail.com'];
export const SITE_URL = 'https://paperkittoll.netlify.app/';

const TABLES = {
  profiles: 'paperkit_profiles',
  notifications: 'paperkit_notifications',
  posters: 'paperkit_posters',
  banners: 'paperkit_banners',
  toolbox: 'paperkit_toolbox',
  admins: 'paperkit_admins',
  events: 'paperkit_events',
  appUpdate: 'paperkit_app_update',
};

export const isAdminEmail = (email) =>
  !!email && ADMIN_EMAILS.map((e) => e.toLowerCase()).includes(String(email).toLowerCase());

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    flowType: 'pkce',
    detectSessionInUrl: !isNative(),
    storageKey: 'paperkit:auth',
  },
});

const AUTH_REDIRECT = 'paperkit://auth-callback';
const webRedirect = () => window.location.origin + window.location.pathname;

export async function getSession() {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session || null;
  } catch {
    return null;
  }
}

export async function signUp(email, password) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  return data;
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signInWithGoogle() {
  const redirectTo = isNative() ? AUTH_REDIRECT : webRedirect();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: isNative(),
      queryParams: { access_type: 'offline', prompt: 'select_account' },
    },
  });
  if (error) throw error;
  if (isNative() && data?.url) {
    const { Browser } = await import('@capacitor/browser');
    await Browser.open({ url: data.url, presentationStyle: 'popover' });
  }
  return data;
}

// Handle the OAuth redirect (PKCE ?code=… or implicit #access_token=…).
export async function handleAuthRedirect(url) {
  let u;
  try { u = new URL(url); } catch { return null; }
  const err = u.searchParams.get('error') || new URLSearchParams(u.hash.replace(/^#/, '')).get('error');
  if (err) {
    const desc = u.searchParams.get('error_description') || err;
    throw new Error(desc.replace(/\+/g, ' '));
  }
  const code = u.searchParams.get('code');
  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw error;
    return data.session;
  }
  const hash = new URLSearchParams(u.hash.replace(/^#/, ''));
  const access_token = hash.get('access_token');
  const refresh_token = hash.get('refresh_token');
  if (access_token && refresh_token) {
    const { data, error } = await supabase.auth.setSession({ access_token, refresh_token });
    if (error) throw error;
    return data.session;
  }
  return null;
}

export async function signOutRemote() {
  try { await supabase.auth.signOut(); } catch {}
}

const now = () => new Date().toISOString();

// ---- notifications (user-facing) ----
export async function fetchNotifications(limit = 30) {
  if (isDesktop()) return [];
  try {
    const { data, error } = await supabase.from(TABLES.notifications)
      .select('*').eq('active', true).order('created_at', { ascending: false }).limit(limit);
    if (error) throw error;
    return data || [];
  } catch { return []; }
}

export async function fetchActivePosters() {
  if (isDesktop()) return [];
  try {
    const { data, error } = await supabase.from(TABLES.posters).select('*').eq('active', true);
    if (error) throw error;
    const t = Date.now();
    return (data || []).filter((p) => !(
      (p.starts_at && new Date(p.starts_at).getTime() > t) ||
      (p.ends_at && new Date(p.ends_at).getTime() < t)
    ));
  } catch { return []; }
}

export async function fetchActiveBanner() {
  if (isDesktop()) return null;
  try {
    const { data, error } = await supabase.from(TABLES.banners)
      .select('*').eq('active', true).order('created_at', { ascending: false }).limit(1);
    if (error) throw error;
    const b = (data || [])[0];
    if (!b) return null;
    const t = Date.now();
    return (b.starts_at && new Date(b.starts_at).getTime() > t) ||
      (b.ends_at && new Date(b.ends_at).getTime() < t) ? null : b;
  } catch { return null; }
}

export async function fetchToolbox() {
  if (isDesktop()) return [];
  try {
    const { data, error } = await supabase.from(TABLES.toolbox)
      .select('*').eq('active', true).order('sort', { ascending: true });
    if (error) throw error;
    return data || [];
  } catch { return []; }
}

// ---- local read/dismiss state ----
const READ_KEY = 'paperkit:notif-read';
const DISMISS_KEY = 'paperkit:poster-dismissed';
export const getReadNotifs = () => {
  try { return JSON.parse(localStorage.getItem(READ_KEY) || '[]'); } catch { return []; }
};
export const markNotifRead = (id) => {
  try {
    const s = new Set(getReadNotifs()); s.add(id);
    localStorage.setItem(READ_KEY, JSON.stringify([...s]));
  } catch {}
};
export const markNotifsRead = (ids) => {
  try { localStorage.setItem(READ_KEY, JSON.stringify([...new Set([...getReadNotifs(), ...ids])])); } catch {}
};
// Per-device hidden notifications. Admin notifications are shared, so a user
// "deleting" one only hides it on their own device (never touches the server).
const NOTIF_DEL_KEY = 'paperkit:notif-deleted';
export const getDeletedNotifs = () => {
  try { return JSON.parse(localStorage.getItem(NOTIF_DEL_KEY) || '[]'); } catch { return []; }
};
export const deleteNotifLocal = (id) => {
  try { localStorage.setItem(NOTIF_DEL_KEY, JSON.stringify([...new Set([...getDeletedNotifs(), id])])); } catch {}
};
export const clearDeletedNotifs = () => {
  try { localStorage.removeItem(NOTIF_DEL_KEY); } catch {}
};
export const getDismissedPosters = () => {
  try { return JSON.parse(localStorage.getItem(DISMISS_KEY) || '[]'); } catch { return []; }
};
export const dismissPoster = (id) => {
  try {
    const s = new Set(getDismissedPosters()); s.add(id);
    localStorage.setItem(DISMISS_KEY, JSON.stringify([...s]));
  } catch {}
};

// ---- admin: profiles ----
export async function fetchProfiles() {
  const { data, error } = await supabase.from(TABLES.profiles)
    .select('*').eq('app', 'paperkit').order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

// ---- admin: notifications ----
export async function createNotification({ title, body, url, audience }) {
  const { data, error } = await supabase.from(TABLES.notifications)
    .insert({ title, body, url: url || null, audience: audience || 'all', active: true })
    .select().single();
  if (error) throw error;
  return data;
}
export async function fetchAllNotifications() {
  const { data, error } = await supabase.from(TABLES.notifications).select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}
export async function deleteNotification(id) {
  const { error } = await supabase.from(TABLES.notifications).delete().eq('id', id);
  if (error) throw error;
}
export async function setNotificationActive(id, active) {
  const { error } = await supabase.from(TABLES.notifications).update({ active }).eq('id', id);
  if (error) throw error;
}

// ---- admin: image upload ----
const BUCKET = 'paperkit';
const IMG_EXT = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'avif'];
export async function uploadImage(file, folder = 'uploads') {
  if (!file) throw new Error('No file selected.');
  if (file.size > 8 * 1024 * 1024) throw new Error('Image is larger than 8 MB. Compress it or use an image URL instead.');
  const ext = (file.name.split('.').pop() || 'png').toLowerCase();
  if (!IMG_EXT.includes(ext)) throw new Error('Unsupported image type. Use PNG, JPG, WEBP, GIF, SVG or AVIF.');
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: '3600', upsert: false,
    contentType: file.type || `image/${ext === 'jpg' ? 'jpeg' : ext}`,
  });
  if (error) {
    const msg = String(error.message || error);
    throw /NoSuchBucket|Bucket not found/i.test(msg)
      ? new Error('Storage bucket "paperkit" is missing. Run supabase/fix-storage.sql in the Supabase SQL Editor, then retry.')
      : /row-level security|policy|permission/i.test(msg)
        ? new Error('Upload blocked by storage policy. Sign in with the admin email and run supabase/fix-storage.sql.')
        : error;
  }
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export function normalizeImageUrl(input) {
  const s = String(input || '').trim();
  if (!s) return '';
  if (/^data:image\/[a-z+.-]+;base64,/i.test(s)) return s;
  let u;
  try { u = new URL(s); } catch { throw new Error('Enter a full image URL starting with https://'); }
  if (!/^https?:$/.test(u.protocol)) throw new Error('Image URL must start with http:// or https://');
  return u.toString();
}

// ---- admin: posters ----
export async function savePoster(row) {
  const payload = { ...row, updated_at: now() };
  const q = row.id
    ? supabase.from(TABLES.posters).update(payload).eq('id', row.id)
    : supabase.from(TABLES.posters).insert(payload);
  const { data, error } = await q.select().single();
  if (error) throw error;
  return data;
}
export async function fetchAllPosters() {
  const { data, error } = await supabase.from(TABLES.posters).select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}
export async function deletePoster(id) {
  const { error } = await supabase.from(TABLES.posters).delete().eq('id', id);
  if (error) throw error;
}

// ---- admin: banners ----
export async function saveBanner(row) {
  const payload = { ...row, updated_at: now() };
  const q = row.id
    ? supabase.from(TABLES.banners).update(payload).eq('id', row.id)
    : supabase.from(TABLES.banners).insert(payload);
  const { data, error } = await q.select().single();
  if (error) throw error;
  return data;
}
export async function fetchAllBanners() {
  const { data, error } = await supabase.from(TABLES.banners).select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}
export async function deleteBanner(id) {
  const { error } = await supabase.from(TABLES.banners).delete().eq('id', id);
  if (error) throw error;
}

// ---- app update config (admin publishes; app reads) ----
// Returns the latest active release config, or null. Never throws.
export async function fetchAppUpdate() {
  try {
    const { data, error } = await supabase.from(TABLES.appUpdate)
      .select('*').eq('active', true).order('version_code', { ascending: false }).limit(1);
    if (error || !data || !data.length) return null;
    const r = data[0];
    return {
      id: r.id, version: r.version, versionCode: r.version_code, apkUrl: r.apk_url,
      sha256: (r.sha256 || '').toLowerCase(), size: r.size || 0, notes: r.notes || '',
      mandatory: !!r.mandatory, active: !!r.active,
    };
  } catch { return null; }
}
// Admin: read the raw current row (even if inactive) for editing.
export async function fetchAppUpdateAdmin() {
  const { data, error } = await supabase.from(TABLES.appUpdate)
    .select('*').order('updated_at', { ascending: false }).limit(1);
  if (error) throw error;
  return data && data.length ? data[0] : null;
}
// Admin: create/update the single release config.
export async function saveAppUpdate(row) {
  const payload = {
    version: row.version, version_code: Number(row.version_code) || 0,
    apk_url: row.apk_url, sha256: row.sha256 || null, size: Number(row.size) || null,
    notes: row.notes || null, mandatory: !!row.mandatory, active: row.active !== false,
    updated_at: now(),
  };
  const q = row.id
    ? supabase.from(TABLES.appUpdate).update(payload).eq('id', row.id)
    : supabase.from(TABLES.appUpdate).insert(payload);
  const { data, error } = await q.select().single();
  if (error) throw error;
  return data;
}

// ---- admin: toolbox ----
export async function saveToolboxItem(row) {
  const payload = { ...row, updated_at: now() };
  const q = row.id
    ? supabase.from(TABLES.toolbox).update(payload).eq('id', row.id)
    : supabase.from(TABLES.toolbox).insert(payload);
  const { data, error } = await q.select().single();
  if (error) throw error;
  return data;
}
export async function fetchAllToolbox() {
  const { data, error } = await supabase.from(TABLES.toolbox).select('*').order('sort', { ascending: true });
  if (error) throw error;
  return data || [];
}
export async function deleteToolboxItem(id) {
  const { error } = await supabase.from(TABLES.toolbox).delete().eq('id', id);
  if (error) throw error;
}

// ---- account context ----
const AccountContext = createContext(null);
export const useAccount = () => useContext(AccountContext);
const isProfileComplete = (p) => !!(p && p.full_name && p.profession && p.phone);

export function AccountProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileLoaded, setProfileLoaded] = useState(false);

  const loadProfile = useCallback(async (uid) => {
    if (!uid) { setProfile(null); setProfileLoaded(true); return; }
    try {
      const { data, error } = await supabase.from(TABLES.profiles).select('*').eq('id', uid).maybeSingle();
      if (error) throw error;
      setProfile(data || null);
    } catch { setProfile(null); }
    setProfileLoaded(true);
  }, []);

  useEffect(() => {
    let alive = true;
    // Desktop shell: fully offline. No Supabase session/profile calls — every
    // tool is unlocked locally and nothing ever touches the network.
    if (isDesktop()) {
      setProfile({ full_name: 'PaperKit Desktop', email: 'offline@paperkit.local', profession: 'Offline' });
      setProfileLoaded(true);
      setLoading(false);
      return;
    }
    getSession().then((s) => {
      if (!alive) return;
      setSession(s);
      loadProfile(s?.user?.id).finally(() => alive && setLoading(false));
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s); setProfileLoaded(false); loadProfile(s?.user?.id);
    });

    let urlListener;
    const onUrl = async (url) => {
      if (!url || !url.startsWith('paperkit://')) return;
      try {
        const s = await handleAuthRedirect(url);
        if (s && alive) { setSession(s); loadProfile(s.user.id); }
      } catch (e) {
        toast(`Google sign-in failed: ${e?.message || 'try again'}`, 'error', 5000);
      } finally {
        try { const { Browser } = await import('@capacitor/browser'); await Browser.close(); } catch {}
      }
    };
    if (isNative()) {
      (async () => {
        const { App } = await import('@capacitor/app');
        urlListener = await App.addListener('appUrlOpen', ({ url }) => onUrl(url));
        try { const launch = await App.getLaunchUrl(); if (launch?.url) onUrl(launch.url); } catch {}
      })();
    }
    return () => { alive = false; sub.subscription.unsubscribe(); urlListener?.remove(); };
  }, [loadProfile]);

  const saveProfile = useCallback(async (patch) => {
    if (isDesktop()) { setProfile((p) => ({ ...(p || {}), ...patch })); return { ...(profile || {}), ...patch }; }
    const uid = session?.user?.id;
    if (!uid) throw new Error('Not signed in');
    const row = { id: uid, email: session.user.email, app: 'paperkit', ...patch, updated_at: new Date().toISOString() };
    const { data, error } = await supabase.from(TABLES.profiles).upsert(row).select().single();
    if (error) throw error;
    setProfile(data);
    return data;
  }, [session, profile]);

  const signOut = useCallback(async () => {
    if (isDesktop()) return;
    await signOutRemote(); setSession(null); setProfile(null);
  }, []);

  const user = session?.user || null;
  const email = user?.email || profile?.email || '';
  const isAdmin = isAdminEmail(email) || profile?.is_admin === true;
  const complete = isDesktop() ? true : isProfileComplete(profile);
  const value = {
    session, user, email: isDesktop() ? 'Offline · Desktop' : email, profile, loading, profileLoaded, isAdmin,
    canUse: isDesktop() || (!!session && complete),
    needsProfile: !isDesktop() && !!session && profileLoaded && !complete,
    complete,
    saveProfile, signOut,
    refreshProfile: () => loadProfile(user?.id),
  };
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}
