import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icons';
import { useAccount,
  fetchProfiles,
  createNotification, fetchAllNotifications, deleteNotification, setNotificationActive,
  uploadImage, normalizeImageUrl,
  savePoster, fetchAllPosters, deletePoster,
  saveBanner, fetchAllBanners, deleteBanner,
  saveToolboxItem, fetchAllToolbox, deleteToolboxItem,
  fetchAppUpdateAdmin, saveAppUpdate,
} from '../lib/account';
import { tap } from '../lib/haptics';
import { toast } from '../lib/toast';
import { APP } from '../lib/developer';
import { formatBytes } from '../lib/ranges';

const TABS = [
  { id: 'users', label: 'Users', icon: 'user' },
  { id: 'notify', label: 'Notify', icon: 'bell' },
  { id: 'posters', label: 'Posters', icon: 'image' },
  { id: 'banner', label: 'Banner', icon: 'header' },
  { id: 'toolbox', label: 'Toolbox', icon: 'grid' },
  { id: 'update', label: 'App Update', icon: 'download' },
];

function adminError(err) {
  const s = String(err?.message || err || 'Something went wrong.');
  if (/PGRST205|schema cache|does not exist|relation/i.test(s)) return 'Table missing — run the SQL schema in Supabase first (see SETUP.md).';
  if (/row-level security|RLS|permission|policy/i.test(s)) return 'Permission denied — your account needs admin rights in Supabase.';
  if (/Bucket not found|bucket/i.test(s)) return 'Storage bucket missing — create the "paperkit" bucket (see SETUP.md).';
  if (/fetch|network/i.test(s)) return 'No internet connection.';
  return s;
}

const toLocalInput = (t) => t ? new Date(new Date(t).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
const toISO = (t) => t ? new Date(t).toISOString() : null;

export default function Admin() {
  const { isAdmin, loading, email } = useAccount();
  const [tab, setTab] = useState('users');

  if (loading) return <div className="page"><p className="empty">Loading…</p></div>;
  if (!isAdmin) {
    return (
      <div className="page">
        <div className="admin-denied glass">
          <Icon name="lock" size={40} />
          <h2>Admin only</h2>
          <p>This area is restricted to the app administrator.{email ? ` Signed in as ${email}.` : ''}</p>
          <Link className="btn btn--primary" to="/">Back to tools</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page admin">
      <header className="page__head">
        <Link to="/settings" className="iconbtn iconbtn--lg" aria-label="Back"><Icon name="back" size={22} /></Link>
        <div>
          <h2 className="page__title">Admin Panel</h2>
          <p className="page__sub">Manage PaperKit — users, content &amp; tools.</p>
        </div>
        <span className="kindbadge kindbadge--daily">Admin</span>
      </header>
      <div className="admin__tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id}
            className={`admin__tab ${tab === t.id ? 'admin__tab--on' : ''}`}
            onClick={() => { tap(); setTab(t.id); }}>
            <Icon name={t.icon} size={16} /> {t.label}
          </button>
        ))}
      </div>
      {tab === 'users' && <UsersTab />}
      {tab === 'notify' && <NotifyTab />}
      {tab === 'posters' && <PostersTab />}
      {tab === 'banner' && <BannerTab />}
      {tab === 'toolbox' && <ToolboxTab />}
      {tab === 'update' && <UpdateTab />}
    </div>
  );
}

// ---- App Update tab: publish a release entirely from here ----
function UpdateTab() {
  const [form, setForm] = useState({ id: null, version: '', version_code: '', apk_url: '', sha256: '', size: '', notes: '', mandatory: false, active: true });
  const [busy, setBusy] = useState(false);
  const [hashing, setHashing] = useState(false);
  const [error, setError] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetchAppUpdateAdmin().then((r) => {
      if (r) setForm({ id: r.id, version: r.version || '', version_code: r.version_code ?? '', apk_url: r.apk_url || '', sha256: r.sha256 || '', size: r.size ?? '', notes: r.notes || '', mandatory: !!r.mandatory, active: r.active !== false });
      setLoaded(true);
    }).catch((e) => { setError(adminError(e)); setLoaded(true); });
  }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  // Convenience: fetch the APK from its URL and auto-fill size + SHA-256, so the
  // admin never has to compute the hash by hand. Optional (needs CORS on the host).
  const autoHash = async () => {
    if (!form.apk_url) { toast('Paste the APK URL first', 'error'); return; }
    setHashing(true);
    try {
      const res = await fetch(form.apk_url);
      if (!res.ok) throw new Error(`Download ${res.status}`);
      const buf = await res.arrayBuffer();
      const digest = await crypto.subtle.digest('SHA-256', buf);
      const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
      setForm((f) => ({ ...f, sha256: hex, size: buf.byteLength }));
      toast('Size & SHA-256 filled automatically ✓');
    } catch (e) {
      toast('Could not auto-hash (host may block CORS). You can leave SHA-256 empty.', 'error');
    } finally { setHashing(false); }
  };

  const save = async () => {
    if (!form.version || !form.apk_url) { toast('Version and APK URL are required', 'error'); return; }
    setBusy(true); setError(null);
    try {
      const saved = await saveAppUpdate(form);
      setForm((f) => ({ ...f, id: saved.id }));
      toast('Update published ✓ Users will see it on their next check.');
    } catch (e) { setError(adminError(e)); toast(adminError(e), 'error'); }
    finally { setBusy(false); }
  };

  const nextCode = (Number(APP.versionCode) || 0) + 1;

  return (
    <div className="admin__form glass">
      <h3 className="card__title"><Icon name="download" size={18} /> Publish an app update</h3>
      <p className="admin__hint">Upload your new <code>.apk</code> to Netlify (or any host), then fill this in. Every installed app picks it up automatically — no code, no JSON editing. Current installed version: <strong>v{APP.version}</strong> (code {APP.versionCode}).</p>
      {error && <div className="errorbox">{error}</div>}
      <label className="field"><span className="field__label">New version name</span>
        <input value={form.version} placeholder="e.g. 1.15" onChange={(e) => set('version', e.target.value)} /></label>
      <label className="field"><span className="field__label">Version code (integer, must increase)</span>
        <input type="number" value={form.version_code} placeholder={`e.g. ${nextCode}`} onChange={(e) => set('version_code', e.target.value)} /></label>
      <label className="field"><span className="field__label">APK download URL</span>
        <input value={form.apk_url} placeholder="https://paperkittoll.netlify.app/PaperKit-1.15.apk" onChange={(e) => set('apk_url', e.target.value)} /></label>
      <div className="admin__row">
        <button className="btn btn--small btn--ghost" onClick={autoHash} disabled={hashing}>
          {hashing ? <span className="spinner spinner--sm" /> : <Icon name="shield" size={15} />} {hashing ? 'Reading APK…' : 'Auto-fill size & SHA-256 from URL'}
        </button>
      </div>
      <label className="field"><span className="field__label">SHA-256 (optional but recommended — verifies the download)</span>
        <input value={form.sha256} placeholder="auto-filled, or leave empty to skip verification" onChange={(e) => set('sha256', e.target.value)} /></label>
      <label className="field"><span className="field__label">Size in bytes {form.size ? `(${formatBytes(Number(form.size))})` : ''}</span>
        <input type="number" value={form.size} placeholder="auto-filled" onChange={(e) => set('size', e.target.value)} /></label>
      <label className="field"><span className="field__label">Release notes (shown to users)</span>
        <textarea rows={3} value={form.notes} placeholder="What's new in this version…" onChange={(e) => set('notes', e.target.value)} /></label>
      <label className="field field--check"><span className="switch"><input type="checkbox" checked={form.mandatory} onChange={(e) => set('mandatory', e.target.checked)} /><span className="switch__track"><span className="switch__knob" /></span></span><span className="field__label">Mandatory update</span></label>
      <label className="field field--check"><span className="switch"><input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} /><span className="switch__track"><span className="switch__knob" /></span></span><span className="field__label">Published (active)</span></label>
      <button className="btn btn--primary btn--block" onClick={save} disabled={busy || !loaded}>
        {busy ? <span className="spinner spinner--sm spinner--light" /> : <Icon name="send" size={17} />} {form.id ? 'Update release' : 'Publish release'}
      </button>
      <p className="admin__hint">Tip: keep the same signing keystore for every build so updates install seamlessly over the previous version.</p>
    </div>
  );
}

function UsersTab() {
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState('');
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    fetchProfiles().then((list) => { setUsers(list); setError(null); })
      .catch((e) => setError(adminError(e))).finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const filtered = users.filter((u) => {
    const s = q.toLowerCase();
    return !s || [u.full_name, u.email, u.profession, u.phone].some((v) => String(v || '').toLowerCase().includes(s));
  });

  return (
    <div className="admin__section">
      <div className="admin__bar">
        <div className="searchbar glass admin__search">
          <Icon name="search" size={16} />
          <input type="search" placeholder="Search name, email, phone…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button className="btn btn--small" onClick={load}><Icon name="rotate" size={15} /> Refresh</button>
      </div>
      <p className="admin__count">{filtered.length} PaperKit user{filtered.length === 1 ? '' : 's'}</p>
      {error && <p className="auth__error"><Icon name="x" size={15} /> {error}</p>}
      {loading ? <p className="empty">Loading users…</p> : (
        <div className="admin__list">
          {filtered.map((u) => (
            <button key={u.id} className="admin__row glass" onClick={() => setDetail(u)}>
              <span className="admin__avatar">{(u.full_name || u.email || '?')[0].toUpperCase()}</span>
              <span className="admin__rowtext">
                <strong>{u.full_name || 'Unnamed'}</strong>
                <small>{u.email} · {u.profession || '—'}</small>
              </span>
              <Icon name="right" size={16} />
            </button>
          ))}
          {!filtered.length && <p className="empty">No users yet.</p>}
        </div>
      )}
      {detail && (
        <div className="confirm" onClick={() => setDetail(null)}>
          <div className="confirm__panel glass admin__detail" onClick={(e) => e.stopPropagation()}>
            <span className="admin__avatar admin__avatar--lg">{(detail.full_name || detail.email || '?')[0].toUpperCase()}</span>
            <h3 className="confirm__title">{detail.full_name || 'Unnamed user'}</h3>
            <dl className="admin__dl">
              <div><dt>Email</dt><dd>{detail.email}</dd></div>
              <div><dt>Profession</dt><dd>{detail.profession || '—'}</dd></div>
              <div><dt>Contact</dt><dd>{detail.phone || '—'}</dd></div>
              <div><dt>Joined</dt><dd>{detail.created_at ? new Date(detail.created_at).toLocaleString() : '—'}</dd></div>
              <div><dt>User ID</dt><dd className="admin__mono">{detail.id}</dd></div>
            </dl>
            <button className="btn btn--primary btn--block" onClick={() => setDetail(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

function NotifyTab() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [url, setUrl] = useState('');
  const [list, setList] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    fetchAllNotifications().then(setList).catch((e) => setError(adminError(e)));
  }, []);
  useEffect(load, [load]);

  const send = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true); setError(null); tap();
    try {
      await createNotification({ title: title.trim(), body: body.trim(), url: url.trim() });
      toast('Notification sent to all users 📣', 'success');
      setTitle(''); setBody(''); setUrl('');
      load();
    } catch (err) {
      setError(adminError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin__section">
      <form className="admin__form glass" onSubmit={send}>
        <h3 className="admin__formtitle"><Icon name="send" size={16} /> Send a notification</h3>
        <label className="auth__field"><span>Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. New tool added!" required /></label>
        <label className="auth__field"><span>Message</span>
          <textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="What should users see?" /></label>
        <label className="auth__field"><span>Link (optional)</span>
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://… opens when tapped" /></label>
        {error && <p className="auth__error"><Icon name="x" size={15} /> {error}</p>}
        <button className="btn btn--primary" disabled={busy}>
          {busy ? 'Sending…' : <><Icon name="send" size={16} /> Send to all users</>}
        </button>
      </form>
      <h3 className="admin__subtitle">Sent notifications</h3>
      <div className="admin__list">
        {list.map((n) => (
          <div key={n.id} className="admin__row glass admin__row--static">
            <span className="setrow__icon"><Icon name="bell" size={17} /></span>
            <span className="admin__rowtext">
              <strong>{n.title}</strong>
              <small>{n.body || '—'} · {new Date(n.created_at).toLocaleDateString()}</small>
            </span>
            <button className="iconbtn" title={n.active ? 'Active — tap to hide' : 'Hidden — tap to show'}
              onClick={async () => { await setNotificationActive(n.id, !n.active); load(); }}>
              <Icon name={n.active ? 'eye' : 'lock'} size={16} />
            </button>
            <button className="iconbtn" title="Delete"
              onClick={async () => { await deleteNotification(n.id); load(); toast('Deleted'); }}>
              <Icon name="trash" size={16} />
            </button>
          </div>
        ))}
        {!list.length && <p className="empty">Nothing sent yet.</p>}
      </div>
    </div>
  );
}

// Shared image picker: upload a file OR paste an image URL.
function ImageField({ value, onChange, folder, label = 'Image' }) {
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState('upload');
  const [url, setUrl] = useState('');
  const [error, setError] = useState(null);

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true); setError(null);
    try {
      const publicUrl = await uploadImage(file, folder);
      onChange(publicUrl);
      toast('Image uploaded ✓');
    } catch (err) {
      toast(adminError(err), 'error');
    } finally {
      setBusy(false); e.target.value = '';
    }
  };

  const useUrl = () => {
    setError(null);
    try {
      const normalized = normalizeImageUrl(url);
      if (!normalized) { setError('Paste an image link first.'); return; }
      onChange(normalized); setUrl('');
      toast('Image link applied ✓');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="auth__field">
      <span>{label}</span>
      <div className="admin__imgmode" role="tablist" aria-label={`${label} source`}>
        <button type="button" role="tab" aria-selected={mode === 'upload'}
          className={`admin__imgmode-btn ${mode === 'upload' ? 'admin__imgmode-btn--on' : ''}`} onClick={() => setMode('upload')}>
          <Icon name="download" size={14} /> Upload file
        </button>
        <button type="button" role="tab" aria-selected={mode === 'url'}
          className={`admin__imgmode-btn ${mode === 'url' ? 'admin__imgmode-btn--on' : ''}`} onClick={() => setMode('url')}>
          <Icon name="link" size={14} /> Image link
        </button>
      </div>
      <div className="admin__imgfield">
        {value
          ? <img src={value} alt="" className="admin__imgpreview" onError={(e) => { e.currentTarget.style.opacity = 0.35; }} />
          : <span className="admin__imgempty"><Icon name="image" size={22} /></span>}
        <div className="admin__imgcontrols">
          {mode === 'upload' ? (
            <label className="btn btn--small">
              <Icon name="download" size={15} /> {busy ? 'Uploading…' : value ? 'Change file' : 'Choose file'}
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/avif" hidden onChange={onFile} disabled={busy} />
            </label>
          ) : (
            <div className="admin__imgurlrow">
              <input className="admin__imgurl" type="url" inputMode="url" value={url}
                onChange={(e) => { setUrl(e.target.value); setError(null); }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); useUrl(); } }}
                placeholder="https://example.com/image.png" aria-label={`${label} URL`} />
              <button type="button" className="btn btn--small btn--primary" onClick={useUrl}>Use link</button>
            </div>
          )}
          {value && (
            <button type="button" className="btn btn--small btn--ghost" onClick={() => onChange('')}>
              <Icon name="trash" size={14} /> Remove
            </button>
          )}
        </div>
      </div>
      {error && <p className="auth__error"><Icon name="x" size={14} /> {error}</p>}
      {value && <p className="admin__hint admin__imgsrc">{value.startsWith('data:') ? 'Using embedded image' : value}</p>}
    </div>
  );
}

function PostersTab() {
  const blank = { title: '', image_url: '', button_text: '', button_url: '', closable: true, starts_at: '', ends_at: '', active: true };
  const [form, setForm] = useState(blank);
  const [list, setList] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    fetchAllPosters().then(setList).catch((e) => setError(adminError(e)));
  }, []);
  useEffect(load, [load]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.image_url) return setError('Upload a poster image first.');
    setBusy(true); setError(null); tap();
    try {
      await savePoster({ ...form, id: form.id || undefined, starts_at: toISO(form.starts_at), ends_at: toISO(form.ends_at) });
      toast(form.id ? 'Poster updated' : 'Poster live 🎉', 'success');
      setForm(blank); load();
    } catch (err) {
      setError(adminError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin__section">
      <form className="admin__form glass" onSubmit={save}>
        <h3 className="admin__formtitle"><Icon name="image" size={16} /> {form.id ? 'Edit poster' : 'New poster popup'}</h3>
        <ImageField value={form.image_url} onChange={(v) => set('image_url', v)} folder="posters" label="Poster image" />
        <label className="auth__field"><span>Title (optional)</span>
          <input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Shown above the image" /></label>
        <div className="admin__two">
          <label className="auth__field"><span>Button text (optional)</span>
            <input value={form.button_text} onChange={(e) => set('button_text', e.target.value)} placeholder="e.g. Visit site" /></label>
          <label className="auth__field"><span>Button link</span>
            <input value={form.button_url} onChange={(e) => set('button_url', e.target.value)} placeholder="https://" /></label>
        </div>
        <div className="admin__two">
          <label className="auth__field"><span>Visible from</span>
            <input type="datetime-local" value={toLocalInput(form.starts_at)} onChange={(e) => set('starts_at', e.target.value)} /></label>
          <label className="auth__field"><span>Visible until</span>
            <input type="datetime-local" value={toLocalInput(form.ends_at)} onChange={(e) => set('ends_at', e.target.value)} /></label>
        </div>
        <div className="admin__checks">
          <label className="admin__check"><input type="checkbox" checked={form.closable} onChange={(e) => set('closable', e.target.checked)} /> Show close button</label>
          <label className="admin__check"><input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} /> Active</label>
        </div>
        {error && <p className="auth__error"><Icon name="x" size={15} /> {error}</p>}
        <div className="admin__formactions">
          <button className="btn btn--primary" disabled={busy}>{busy ? 'Saving…' : form.id ? 'Update poster' : 'Publish poster'}</button>
          {form.id && <button type="button" className="btn btn--ghost" onClick={() => setForm(blank)}>Cancel edit</button>}
        </div>
      </form>
      <h3 className="admin__subtitle">All posters</h3>
      <div className="admin__list">
        {list.map((p) => (
          <div key={p.id} className="admin__row glass admin__row--static">
            {p.image_url ? <img src={p.image_url} alt="" className="admin__thumb" /> : <span className="setrow__icon"><Icon name="image" size={17} /></span>}
            <span className="admin__rowtext">
              <strong>{p.title || 'Untitled poster'}</strong>
              <small>{p.active ? 'Active' : 'Hidden'}{p.ends_at ? ` · until ${new Date(p.ends_at).toLocaleDateString()}` : ''}</small>
            </span>
            <button className="iconbtn" title="Edit" onClick={() => setForm({ ...p, starts_at: p.starts_at || '', ends_at: p.ends_at || '' })}>
              <Icon name="edit" size={16} />
            </button>
            <button className="iconbtn" title="Delete" onClick={async () => { await deletePoster(p.id); load(); toast('Deleted'); }}>
              <Icon name="trash" size={16} />
            </button>
          </div>
        ))}
        {!list.length && <p className="empty">No posters yet.</p>}
      </div>
    </div>
  );
}

function BannerTab() {
  const blank = { title: '', subtitle: '', image_url: '', link_url: '', starts_at: '', ends_at: '', active: true };
  const [form, setForm] = useState(blank);
  const [list, setList] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    fetchAllBanners().then(setList).catch((e) => setError(adminError(e)));
  }, []);
  useEffect(load, [load]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setError(null); tap();
    try {
      await saveBanner({ ...form, id: form.id || undefined, starts_at: toISO(form.starts_at), ends_at: toISO(form.ends_at) });
      toast(form.id ? 'Banner updated' : 'Banner live 🎉', 'success');
      setForm(blank); load();
    } catch (err) {
      setError(adminError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin__section">
      <form className="admin__form glass" onSubmit={save}>
        <h3 className="admin__formtitle"><Icon name="header" size={16} /> {form.id ? 'Edit hero banner' : 'New hero banner'}</h3>
        <p className="admin__hint">Replaces the animated hero on the home screen while active.</p>
        <ImageField value={form.image_url} onChange={(v) => set('image_url', v)} folder="banners" label="Banner image (optional)" />
        <label className="auth__field"><span>Title</span>
          <input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Big update is here!" /></label>
        <label className="auth__field"><span>Subtitle</span>
          <input value={form.subtitle} onChange={(e) => set('subtitle', e.target.value)} placeholder="A short line under the title" /></label>
        <label className="auth__field"><span>Tap link (optional)</span>
          <input value={form.link_url} onChange={(e) => set('link_url', e.target.value)} placeholder="https://…" /></label>
        <div className="admin__two">
          <label className="auth__field"><span>From</span>
            <input type="datetime-local" value={toLocalInput(form.starts_at)} onChange={(e) => set('starts_at', e.target.value)} /></label>
          <label className="auth__field"><span>Until</span>
            <input type="datetime-local" value={toLocalInput(form.ends_at)} onChange={(e) => set('ends_at', e.target.value)} /></label>
        </div>
        <label className="admin__check"><input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} /> Active</label>
        {error && <p className="auth__error"><Icon name="x" size={15} /> {error}</p>}
        <div className="admin__formactions">
          <button className="btn btn--primary" disabled={busy}>{busy ? 'Saving…' : form.id ? 'Update banner' : 'Publish banner'}</button>
          {form.id && <button type="button" className="btn btn--ghost" onClick={() => setForm(blank)}>Cancel edit</button>}
        </div>
      </form>
      <h3 className="admin__subtitle">All banners</h3>
      <div className="admin__list">
        {list.map((b) => (
          <div key={b.id} className="admin__row glass admin__row--static">
            <span className="setrow__icon"><Icon name="header" size={17} /></span>
            <span className="admin__rowtext">
              <strong>{b.title || 'Untitled banner'}</strong>
              <small>{b.active ? 'Active' : 'Hidden'}</small>
            </span>
            <button className="iconbtn" title="Edit" onClick={() => setForm({ ...b, starts_at: b.starts_at || '', ends_at: b.ends_at || '' })}>
              <Icon name="edit" size={16} />
            </button>
            <button className="iconbtn" title="Delete" onClick={async () => { await deleteBanner(b.id); load(); toast('Deleted'); }}>
              <Icon name="trash" size={16} />
            </button>
          </div>
        ))}
        {!list.length && <p className="empty">No banners yet.</p>}
      </div>
    </div>
  );
}

function ToolboxTab() {
  const blank = { name: '', icon_url: '', link_url: '', about: '', sort: 0, active: true };
  const [form, setForm] = useState(blank);
  const [list, setList] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    fetchAllToolbox().then(setList).catch((e) => setError(adminError(e)));
  }, []);
  useEffect(load, [load]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.link_url.trim()) return setError('Name and link are required.');
    setBusy(true); setError(null); tap();
    try {
      await saveToolboxItem({ ...form, id: form.id || undefined, sort: Number(form.sort) || 0 });
      toast(form.id ? 'Tool updated' : 'Tool added 🧰', 'success');
      setForm(blank); load();
    } catch (err) {
      setError(adminError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin__section">
      <form className="admin__form glass" onSubmit={save}>
        <h3 className="admin__formtitle"><Icon name="grid" size={16} /> {form.id ? 'Edit toolbox item' : 'Add a toolbox item'}</h3>
        <p className="admin__hint">These appear in the app's Toolbox tab. Each opens its link in the browser.</p>
        <ImageField value={form.icon_url} onChange={(v) => set('icon_url', v)} folder="toolbox" label="Icon" />
        <label className="auth__field"><span>Name</span>
          <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Resume Builder" required /></label>
        <label className="auth__field"><span>Link</span>
          <input value={form.link_url} onChange={(e) => set('link_url', e.target.value)} placeholder="https://…" required /></label>
        <label className="auth__field"><span>About / description</span>
          <textarea rows={2} value={form.about} onChange={(e) => set('about', e.target.value)} placeholder="What does this tool do?" /></label>
        <div className="admin__two">
          <label className="auth__field"><span>Sort order</span>
            <input type="number" value={form.sort} onChange={(e) => set('sort', e.target.value)} /></label>
          <label className="admin__check admin__check--end"><input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} /> Active</label>
        </div>
        {error && <p className="auth__error"><Icon name="x" size={15} /> {error}</p>}
        <div className="admin__formactions">
          <button className="btn btn--primary" disabled={busy}>{busy ? 'Saving…' : form.id ? 'Update tool' : 'Add tool'}</button>
          {form.id && <button type="button" className="btn btn--ghost" onClick={() => setForm(blank)}>Cancel edit</button>}
        </div>
      </form>
      <h3 className="admin__subtitle">Toolbox items</h3>
      <div className="admin__list">
        {list.map((t) => (
          <div key={t.id} className="admin__row glass admin__row--static">
            {t.icon_url ? <img src={t.icon_url} alt="" className="admin__thumb" /> : <span className="setrow__icon"><Icon name="grid" size={17} /></span>}
            <span className="admin__rowtext">
              <strong>{t.name}</strong>
              <small>{t.about || t.link_url}</small>
            </span>
            <button className="iconbtn" title="Edit" onClick={() => setForm({ ...t })}>
              <Icon name="edit" size={16} />
            </button>
            <button className="iconbtn" title="Delete" onClick={async () => { await deleteToolboxItem(t.id); load(); toast('Deleted'); }}>
              <Icon name="trash" size={16} />
            </button>
          </div>
        ))}
        {!list.length && <p className="empty">No toolbox items yet.</p>}
      </div>
    </div>
  );
}
