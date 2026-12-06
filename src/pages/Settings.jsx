import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getSettings, setSettings, getNavPref, setNavPref, clearRecords, listRecords, getToolUsage, clearToolUsage } from '../lib/history';
import { applyAppearance, resetAppearance, ACCENTS, FONT_SCALES, CORNERS, LAYOUTS } from '../lib/appearance';
import { Logo, Icon } from '../components/Icons';
import ConfirmDialog from '../components/ConfirmDialog';
import { APP, DEVELOPER } from '../lib/developer';
import { TOOLS } from '../lib/toolRegistry';
import { formatBytes } from '../lib/ranges';
import { useAccount } from '../lib/account';
import { shareApp, isNative } from '../lib/fileio';
import { getNotifPermState, ensureNotifPermission } from '../lib/notifications';
import { checkForUpdate, downloadAndInstall } from '../lib/update';
import { tap, select } from '../lib/haptics';
import { toast } from '../lib/toast';

const ENGINES = [
  ['pdf-lib', 'MIT', 'PDF creation & editing'],
  ['PDF.js', 'Apache-2.0', 'PDF rendering & text'],
  ['qpdf (WASM)', 'Apache-2.0', 'Encrypt / decrypt / optimize'],
  ['Tesseract (WASM)', 'Apache-2.0', 'OCR — English & Hindi'],
  ['SheetJS', 'Apache-2.0', 'Excel ↔ PDF'],
  ['ISNet (imgly)', 'MIT', 'AI background removal'],
  ['React + Vite', 'MIT', 'Interface & build'],
];

const THEMES = [
  { id: 'light', label: 'Light', icon: 'sun' },
  { id: 'dark', label: 'Dark', icon: 'moon' },
  { id: 'system', label: 'Auto', icon: 'auto' },
];

function ThemePreview({ id }) {
  return (
    <span className={`themecard__pv ${id === 'system' ? 'themecard__pv--split' : ''}`} data-pv={id} aria-hidden="true">
      <span className="themecard__bar" /><span className="themecard__line" /><span className="themecard__line themecard__line--short" /><span className="themecard__dot" />
    </span>
  );
}

function SwitchRow({ icon, title, hint, checked, onChange }) {
  return (
    <label className="setrow setrow--switch">
      <span className="setrow__icon"><Icon name={icon} size={18} /></span>
      <span className="setrow__text"><strong>{title}</strong><small>{hint}</small></span>
      <span className="switch">
        <input type="checkbox" checked={checked} onChange={(e) => { tap(); onChange(e.target.checked); }} />
        <span className="switch__track" aria-hidden="true"><span className="switch__knob" /></span>
      </span>
    </label>
  );
}

function SegRow({ icon, title, hint, options, value, onChange }) {
  return (
    <div className="setrow setrow--seg">
      <span className="setrow__icon"><Icon name={icon} size={18} /></span>
      <span className="setrow__text"><strong>{title}</strong><small>{hint}</small></span>
      <span className="seg" role="group">
        {options.map((o) => (
          <button key={o.id} className={`seg__btn ${value === o.id ? 'seg__btn--on' : ''}`}
            aria-pressed={value === o.id} onClick={() => { select(); onChange(o.id); }}>
            {o.label}
          </button>
        ))}
      </span>
    </div>
  );
}

export default function Settings() {
  const [settings, setLocal] = useState(getSettings());
  const [recent, setRecent] = useState({ count: 0, size: 0 });
  const [storage, setStorage] = useState(null);
  const [usageCount, setUsageCount] = useState(Object.keys(getToolUsage()).length);
  const [enginesOpen, setEnginesOpen] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const { session, profile, email, isAdmin, complete, signOut, user } = useAccount();
  const [navPref, setNavPrefState] = useState(getNavPref(user?.id));
  const [notifState, setNotifState] = useState(getNotifPermState());
  const [updateBusy, setUpdateBusy] = useState(false);
  const [updateInfo, setUpdateInfo] = useState(null);

  const update = (patch) => { setLocal(setSettings(patch)); applyAppearance(); };
  const updateNav = (patch) => setNavPrefState(setNavPref(user?.id, patch));

  useEffect(() => { setNavPrefState(getNavPref(user?.id)); }, [user?.id]);

  const refreshRecent = () => listRecords().then((r) => setRecent({ count: r.length, size: r.reduce((s, x) => s + (x.size || 0), 0) })).catch(() => {});
  useEffect(() => {
    refreshRecent();
    const on = () => refreshRecent();
    window.addEventListener('paperkit:history', on);
    if (navigator.storage?.estimate) navigator.storage.estimate().then((e) => setStorage(e)).catch(() => {});
    return () => window.removeEventListener('paperkit:history', on);
  }, []);

  const pickTheme = (id) => { select(); update({ theme: id }); toast(`${THEMES.find((t) => t.id === id).label} theme on`); };
  const pickAccent = (id) => { select(); update({ accent: id }); };

  const doClearRecent = async () => { await clearRecords(); setConfirm(null); refreshRecent(); toast('Recent files cleared'); };
  const doResetUsage = () => { clearToolUsage(); setConfirm(null); setUsageCount(0); toast('Tool usage reset'); };
  const doResetAppearance = () => { resetAppearance(); setLocal(getSettings()); setConfirm(null); toast('Appearance reset to default'); };
  const doSignOut = async () => { await signOut(); setConfirm(null); toast('Signed out'); };
  const runUpdateCheck = async () => {
    if (updateBusy) return;
    setUpdateBusy(true); tap();
    const info = await checkForUpdate();
    setUpdateBusy(false);
    if (info.error) { toast('Could not check for updates. Try again later.'); return; }
    if (info.desktop) { toast(`PaperKit Desktop v${APP.version} — install a newer release to update.`); return; }
    if (!info.available) { toast(`You're on the latest version (v${APP.version})`); return; }
    setUpdateInfo(info); setConfirm('update');
  };
  const doUpdate = async () => {
    setConfirm(null);
    const info = updateInfo;
    setUpdateBusy(true);
    const res = await downloadAndInstall(info, (_f, label) => toast(label));
    setUpdateBusy(false);
    toast(res.message);
  };

  const enableNotifs = async () => {
    const res = await ensureNotifPermission({ force: true });
    setNotifState(getNotifPermState());
    toast(res.granted ? 'Notifications enabled ✓' : 'Notifications are blocked in system settings', res.granted ? 'success' : 'info');
  };

  const storagePct = storage?.quota ? Math.min(100, (storage.usage / storage.quota) * 100) : 0;
  const accentHex = settings.accent === 'custom' ? settings.customAccent : (ACCENTS.find((a) => a.id === settings.accent)?.hex || 'default');

  return (
    <div className="page settings">
      {/* identity */}
      <section className="setid glass">
        <Logo size={54} />
        <div className="setid__text">
          <strong>{APP.name} <span className="setid__ver">v{APP.version}</span></strong>
          <p>{APP.tagline}</p>
        </div>
        <span className="setid__stat"><b>{TOOLS.length}</b> tools</span>
      </section>

      {/* account */}
      <section className="setgroup">
        <h3 className="setgroup__title"><Icon name="user" size={16} /> Account</h3>
        <div className="setrows glass">
          {session ? (
            <>
              <div className="setrow">
                <span className="setrow__icon"><Icon name="user" size={18} /></span>
                <span className="setrow__text">
                  <strong>{profile?.full_name || email}</strong>
                  <small>{email}{profile?.profession ? ` · ${profile.profession}` : ''}</small>
                </span>
                {!complete && <Link className="btn btn--small btn--primary" to="/profile">Complete</Link>}
              </div>
              {isAdmin && (
                <Link className="setrow setrow--link" to="/admin">
                  <span className="setrow__icon setrow__icon--admin"><Icon name="shield" size={18} /></span>
                  <span className="setrow__text"><strong>Admin Panel</strong><small>Manage users, notifications, posters &amp; toolbox</small></span>
                  <Icon name="right" size={16} className="setrow__chev" />
                </Link>
              )}
              <button className="setrow setrow--link" onClick={() => setConfirm('signout')}>
                <span className="setrow__icon"><Icon name="logout" size={18} /></span>
                <span className="setrow__text"><strong>Sign out</strong><small>You'll need to sign in again to use tools</small></span>
                <Icon name="right" size={16} className="setrow__chev" />
              </button>
            </>
          ) : (
            <Link className="setrow setrow--link" to="/login">
              <span className="setrow__icon"><Icon name="logout" size={18} /></span>
              <span className="setrow__text"><strong>Sign in / Create account</strong><small>Required to use the tools</small></span>
              <Icon name="right" size={16} className="setrow__chev" />
            </Link>
          )}
        </div>
      </section>

      {/* appearance */}
      <section className="setgroup">
        <h3 className="setgroup__title"><Icon name="palette" size={16} /> Appearance</h3>
        <div className="themecards">
          {THEMES.map((t) => (
            <button key={t.id} className={`themecard ${settings.theme === t.id ? 'themecard--on' : ''}`}
              onClick={() => pickTheme(t.id)} aria-pressed={settings.theme === t.id}>
              <ThemePreview id={t.id} />
              <span className="themecard__label"><Icon name={t.icon} size={15} /> {t.label}</span>
              <span className="themecard__check"><Icon name="check" size={13} /></span>
            </button>
          ))}
        </div>
      </section>

      {/* your colour */}
      <section className="setgroup">
        <h3 className="setgroup__title"><Icon name="palette" size={16} /> Your colour</h3>
        <div className="swatches glass">
          <div className="swatches__row">
            {ACCENTS.map((a) => (
              <button key={a.id} title={a.label} aria-label={a.label} aria-pressed={settings.accent === a.id}
                className={`swatch ${a.id === 'classic' ? 'swatch--classic' : ''} ${settings.accent === a.id ? 'swatch--on' : ''}`}
                style={a.hex ? { '--sw': a.hex } : undefined} onClick={() => pickAccent(a.id)}>
                {settings.accent === a.id && <Icon name="check" size={15} />}
              </button>
            ))}
            <label className={`swatch swatch--custom ${settings.accent === 'custom' ? 'swatch--on' : ''}`} title="Any colour">
              <Icon name="palette" size={15} />
              <input type="color" value={settings.customAccent}
                onChange={(e) => update({ accent: 'custom', customAccent: e.target.value })} aria-label="Pick any colour" />
            </label>
          </div>
          <p className="swatches__hint">Pick a colour — or tap + for absolutely any colour. The whole app follows it. <span className="swatches__hex">{accentHex}</span></p>
        </div>
      </section>

      {/* navigation */}
      <section className="setgroup">
        <h3 className="setgroup__title"><Icon name="grid" size={16} /> Navigation</h3>
        <div className="setrows glass">
          <SegRow icon="layers" title="Menu position" hint="Left rail appears on wide screens"
            options={[{ id: 'top', label: 'Top bar' }, { id: 'left', label: 'Left rail' }]}
            value={settings.navStyle} onChange={(v) => update({ navStyle: v })} />
          <SwitchRow icon="header" title="Hide the top bar" hint="Bottom bar stays — nothing gets lost"
            checked={settings.hideTopbar} onChange={(v) => update({ hideTopbar: v })} />
        </div>
      </section>

      {/* other toolbox */}
      <section className="setgroup">
        <h3 className="setgroup__title"><Icon name="grid" size={16} /> Other Toolbox</h3>
        <div className="setrows glass">
          <Link className="setrow setrow--link" to="/toolbox">
            <span className="setrow__icon"><Icon name="grid" size={18} /></span>
            <span className="setrow__text"><strong>Open Toolbox</strong><small>Curated tools &amp; shortcuts added by the team</small></span>
            <Icon name="right" size={16} className="setrow__chev" />
          </Link>
          <SwitchRow icon="layers" title="Show Toolbox in navbar" hint="Off by default — Toolbox stays reachable here in Settings"
            checked={!!navPref.toolboxInNav} onChange={(v) => updateNav({ toolboxInNav: v })} />
        </div>
      </section>

      {/* tool layout */}
      <section className="setgroup">
        <h3 className="setgroup__title"><Icon name="grid" size={16} /> Tool layout</h3>
        <div className="layoutcards">
          {LAYOUTS.map((l) => (
            <button key={l.id} className={`layoutcard ${settings.toolLayout === l.id ? 'layoutcard--on' : ''}`}
              onClick={() => { select(); update({ toolLayout: l.id }); }} aria-pressed={settings.toolLayout === l.id}>
              <span className={`layoutpv layoutpv--${l.id}`} aria-hidden="true">
                {Array.from({ length: l.id === 'list' ? 3 : l.id === 'compact' ? 9 : 4 }).map((_, i) => <i key={i} />)}
              </span>
              <span className="layoutcard__label">{l.label}</span>
              <span className="layoutcard__hint">{l.hint}</span>
              <span className="themecard__check"><Icon name="check" size={13} /></span>
            </button>
          ))}
        </div>
      </section>

      {/* comfort */}
      <section className="setgroup">
        <h3 className="setgroup__title"><Icon name="settings" size={16} /> Comfort</h3>
        <div className="setrows glass">
          <SegRow icon="text" title="Content size" hint="Make everything bigger or smaller"
            options={FONT_SCALES} value={settings.fontScale} onChange={(v) => update({ fontScale: v })} />
          <SegRow icon="grid" title="Corner roundness" hint="How round the cards & bars are"
            options={CORNERS} value={settings.corners} onChange={(v) => update({ corners: v })} />
          <SwitchRow icon="sparkle" title="Animations" hint="Turn off for a calmer, faster feel"
            checked={settings.animations} onChange={(v) => update({ animations: v })} />
          <SwitchRow icon="phone" title="Haptic feedback" hint="Small vibrations on taps & results"
            checked={settings.haptics} onChange={(v) => update({ haptics: v })} />
          <SwitchRow icon="text" title="Tool descriptions" hint="Show the little tagline under each tool"
            checked={settings.taglines} onChange={(v) => update({ taglines: v })} />
          <SwitchRow icon="play" title="Animated hero" hint="The live pipeline on the home screen"
            checked={settings.hero} onChange={(v) => update({ hero: v })} />
          {isNative() && (
            <div className="setrow">
              <span className="setrow__icon"><Icon name="bell" size={18} /></span>
              <span className="setrow__text">
                <strong>Notifications</strong>
                <small>{notifState === 'granted' ? 'Enabled — new tools & updates' : notifState === 'denied' ? 'Blocked — enable in system settings' : 'Get notified about new tools & updates'}</small>
              </span>
              {notifState !== 'granted' && <button className="btn btn--small btn--primary" onClick={enableNotifs}>Enable</button>}
            </div>
          )}
          <button className="setrow setrow--link" onClick={() => setConfirm('reset')}>
            <span className="setrow__icon"><Icon name="rotate" size={18} /></span>
            <span className="setrow__text"><strong>Reset appearance</strong><small>Back to the default look</small></span>
            <Icon name="right" size={16} className="setrow__chev" />
          </button>
        </div>
      </section>

      {/* spread the word */}
      <section className="setgroup">
        <h3 className="setgroup__title"><Icon name="heart" size={16} /> Spread the word</h3>
        <div className="setrows glass">
          <button className="setrow setrow--link" onClick={async () => { tap(); const r = await shareApp(); if (r?.message) toast(r.message, 'success'); }}>
            <span className="setrow__icon setrow__icon--heart"><Icon name="share" size={18} /></span>
            <span className="setrow__text"><strong>Share PaperKit</strong><small>Tell friends &amp; family — it's free!</small></span>
            <Icon name="right" size={16} className="setrow__chev" />
          </button>
        </div>
      </section>

      {/* privacy & data */}
      <section className="setgroup">
        <h3 className="setgroup__title"><Icon name="shield" size={16} /> Privacy &amp; data</h3>
        <div className="setrows glass">
          <SwitchRow icon="clock" title="Keep recent results" hint="Store outputs on this device only"
            checked={settings.keepHistory} onChange={(v) => update({ keepHistory: v })} />
          <div className="setrow">
            <span className="setrow__icon"><Icon name="file" size={18} /></span>
            <span className="setrow__text"><strong>Recent files</strong><small>{recent.count} item{recent.count === 1 ? '' : 's'} · {formatBytes(recent.size)}</small></span>
            <button className="btn btn--small btn--ghost" disabled={!recent.count} onClick={() => setConfirm('recent')}>Clear</button>
          </div>
          <div className="setrow">
            <span className="setrow__icon"><Icon name="flame" size={18} /></span>
            <span className="setrow__text"><strong>Most-used ranking</strong><small>{usageCount} tool{usageCount === 1 ? '' : 's'} tracked</small></span>
            <button className="btn btn--small btn--ghost" disabled={!usageCount} onClick={() => setConfirm('usage')}>Reset</button>
          </div>
          {storage && (
            <div className="setrow setrow--meter">
              <span className="setrow__icon"><Icon name="layers" size={18} /></span>
              <span className="setrow__text">
                <strong>Device storage</strong>
                <small>{formatBytes(storage.usage || 0)} used by PaperKit</small>
                <span className="setmeter"><i style={{ width: `${Math.max(2, storagePct)}%` }} /></span>
              </span>
            </div>
          )}
        </div>
        <p className="setnote"><Icon name="shield" size={13} /> Files are processed in this app and never uploaded.</p>
      </section>

      {/* about & legal */}
      <section className="setgroup">
        <h3 className="setgroup__title"><Icon name="sparkle" size={16} /> About &amp; legal</h3>
        <div className="setrows glass">
          <button className="setrow setrow--link" onClick={runUpdateCheck} disabled={updateBusy}>
            <span className="setrow__icon"><Icon name="download" size={18} /></span>
            <span className="setrow__text"><strong>{updateBusy ? 'Checking…' : 'Check for updates'}</strong><small>Current version v{APP.version}</small></span>
            {updateBusy ? <span className="spinner spinner--sm" /> : <Icon name="right" size={16} className="setrow__chev" />}
          </button>
          <Link className="setrow setrow--link" to="/about">
            <span className="setrow__icon"><Icon name="sparkle" size={18} /></span>
            <span className="setrow__text"><strong>About the developer</strong><small>{DEVELOPER.name} · erabhi.in</small></span>
            <Icon name="right" size={16} className="setrow__chev" />
          </Link>
          <Link className="setrow setrow--link" to="/privacy">
            <span className="setrow__icon"><Icon name="shield" size={18} /></span>
            <span className="setrow__text"><strong>Privacy policy</strong><small>What we store &amp; why</small></span>
            <Icon name="right" size={16} className="setrow__chev" />
          </Link>
          <Link className="setrow setrow--link" to="/terms">
            <span className="setrow__icon"><Icon name="file" size={18} /></span>
            <span className="setrow__text"><strong>Terms of use</strong><small>The fine print</small></span>
            <Icon name="right" size={16} className="setrow__chev" />
          </Link>
          <Link className="setrow setrow--link" to="/support">
            <span className="setrow__icon setrow__icon--heart"><Icon name="heart" size={18} /></span>
            <span className="setrow__text"><strong>Support / donate</strong><small>Buy me a coffee ♥</small></span>
            <Icon name="right" size={16} className="setrow__chev" />
          </Link>
        </div>
      </section>

      {/* engines (collapsible) */}
      <section className="setgroup">
        <button className="setgroup__toggle" onClick={() => setEnginesOpen((v) => !v)} aria-expanded={enginesOpen}>
          <h3 className="setgroup__title"><Icon name="layers" size={16} /> Open-source engines</h3>
          <Icon name={enginesOpen ? 'up' : 'down'} size={16} />
        </button>
        {enginesOpen && (
          <div className="setrows glass">
            {ENGINES.map(([name, license, role]) => (
              <div className="setrow" key={name}>
                <span className="setrow__text"><strong>{name}</strong><small>{role}</small></span>
                <span className="licenses__badge">{license}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <p className="setfoot">PaperKit v{APP.version} · made with <Icon name="heart" size={12} /> in Bihar, India</p>

      <ConfirmDialog open={confirm === 'recent'} danger title="Clear recent files?"
        body={`This removes ${recent.count} saved result${recent.count === 1 ? '' : 's'} from this device. Your original files are untouched.`}
        confirmLabel="Clear all" onConfirm={doClearRecent} onCancel={() => setConfirm(null)} />
      <ConfirmDialog open={confirm === 'usage'} title="Reset most-used ranking?"
        body="Tools will go back to their default order until you use them again."
        confirmLabel="Reset" onConfirm={doResetUsage} onCancel={() => setConfirm(null)} />
      <ConfirmDialog open={confirm === 'reset'} title="Reset appearance?"
        body="Colour, layout, navigation and comfort settings go back to default. Your files and account are untouched."
        confirmLabel="Reset" onConfirm={doResetAppearance} onCancel={() => setConfirm(null)} />
      <ConfirmDialog open={confirm === 'signout'} title="Sign out?"
        body="You'll need to sign in again to use the tools. Your recent files stay on this device."
        confirmLabel="Sign out" onConfirm={doSignOut} onCancel={() => setConfirm(null)} />
      <ConfirmDialog open={confirm === 'update'} title={`Update to v${updateInfo?.latest || ''}?`}
        body={`${updateInfo?.notes || 'A new version is available.'}${updateInfo?.size ? ` Download size: ${formatBytes(updateInfo.size)}.` : ''} ${isNative() ? 'The installer will open after a verified download.' : 'We’ll open the download page.'}`}
        confirmLabel={isNative() ? 'Download & install' : 'Open download page'} onConfirm={doUpdate} onCancel={() => setConfirm(null)} />
    </div>
  );
}
