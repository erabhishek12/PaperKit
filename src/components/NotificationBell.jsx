import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icons';
import { tap } from '../lib/haptics';
import { openExternal } from '../lib/links';
import { isNative } from '../lib/fileio';
import {
  fetchNotifications, getReadNotifs, markNotifRead, markNotifsRead,
} from '../lib/account';
import {
  getNotifSeen, markNotifSeen, scheduleNativeNotification, onNotificationTap,
  getNotifPermState, ensureNotifPermission, dismissNotifPrompt, syncNotifPermState,
} from '../lib/notifications';
import { deleteNotifLocal, getDeletedNotifs } from '../lib/account';

export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(getReadNotifs());
  const [permPrompt, setPermPrompt] = useState(false);
  const firstFetch = useRef(false);

  const load = useCallback(async () => {
    const list = await fetchNotifications();
    const deleted = getDeletedNotifs();
    const visible = list.filter((n) => !deleted.includes(n.id));
    setItems(visible);
    if (!firstFetch.current) {
      firstFetch.current = true;
      const already = getNotifSeen();
      const fresh = visible.filter((n) => !already.includes(n.id));
      if (fresh.length) {
        markNotifSeen(fresh.map((n) => n.id));
        scheduleNativeNotification(fresh[0]);
      }
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 5 * 60 * 1000);
    const onFocus = () => load();
    window.addEventListener('focus', onFocus);
    return () => { clearInterval(t); window.removeEventListener('focus', onFocus); };
  }, [load]);

  // Tap on a system notification opens its link.
  useEffect(() => {
    let remove;
    onNotificationTap((url) => openExternal(url)).then((fn) => { remove = fn; });
    return () => { remove?.(); };
  }, []);

  // First-launch: explain, then ask for the Android notification permission.
  // The OS permission is the source of truth — if it's already granted or denied
  // (even from a previous install), we NEVER show the prompt again. Only the
  // never-asked ('prompt') state, and only if the user hasn't tapped "Not now".
  useEffect(() => {
    if (!isNative()) return undefined;
    let cancelled = false;
    let timer;
    (async () => {
      const os = await syncNotifPermState();
      if (cancelled) return;
      if (os === 'granted' || os === 'denied') return;       // already decided → no nag
      if (getNotifPermState() === 'dismissed') return;        // user said "Not now"
      timer = setTimeout(() => { if (!cancelled) setPermPrompt(true); }, 1800);
    })();
    return () => { cancelled = true; clearTimeout(timer); };
  }, []);

  const unread = items.filter((n) => !seen.includes(n.id)).length;

  const openInbox = () => {
    tap();
    setOpen(true);
    markNotifsRead(items.map((n) => n.id));
    setSeen(getReadNotifs());
  };

  const openItem = (n) => {
    markNotifRead(n.id);
    setSeen(getReadNotifs());
    if (n.url) openExternal(n.url);
  };

  const removeItem = (e, id) => {
    e.stopPropagation();
    tap();
    deleteNotifLocal(id);
    setItems((prev) => prev.filter((n) => n.id !== id));
  };

  // Lock body scroll + close on Escape while the inbox is open.
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open]);

  const allowPerm = async () => { setPermPrompt(false); await ensureNotifPermission({ force: true }); };
  const skipPerm = () => { setPermPrompt(false); dismissNotifPrompt(); };

  // The inbox is portalled to <body> so the top bar's backdrop-filter does not
  // become its containing block (which previously clipped it to the bar).
  const inbox = open && createPortal(
    <div className="notifinbox" role="dialog" aria-modal="true" aria-label="Notifications" onClick={() => setOpen(false)}>
      <div className="notifinbox__panel glass" onClick={(e) => e.stopPropagation()}>
        <div className="notinbox__head">
          <h3 className="confirm__title"><Icon name="bell" size={18} /> Notifications</h3>
          <button className="iconbtn" onClick={() => setOpen(false)} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        </div>
        <div className="notinbox__list">
          {items.length === 0 && <p className="empty">No notifications yet. 🎈</p>}
          {items.map((n) => (
            <div
              key={n.id}
              className={`notinbox__item ${seen.includes(n.id) ? '' : 'notinbox__item--new'}`}
            >
              <button className="notinbox__open" onClick={() => openItem(n)}>
                <span className="setrow__icon"><Icon name="bell" size={16} /></span>
                <span className="notinbox__text">
                  <strong>{n.title}</strong>
                  {n.body && <small>{n.body}</small>}
                  <em>{`${new Date(n.created_at).toLocaleDateString()}${n.url ? ' · tap to open' : ''}`}</em>
                </span>
              </button>
              <button className="notinbox__del iconbtn" onClick={(e) => removeItem(e, n.id)} aria-label="Delete notification" title="Delete">
                <Icon name="trash" size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );

  const permDialog = permPrompt && createPortal(
    <div className="confirm" role="dialog" aria-modal="true" aria-label="Enable notifications">
      <div className="confirm__panel glass">
        <span className="confirm__icon"><Icon name="bell" size={26} /></span>
        <h3 className="confirm__title">Stay in the loop?</h3>
        <p className="confirm__body">
          PaperKit can notify you about new tools and important updates. You can change this anytime in Settings.
        </p>
        <div className="confirm__actions">
          <button className="btn btn--ghost" onClick={skipPerm}>Not now</button>
          <button className="btn btn--primary" onClick={allowPerm}>Enable notifications</button>
        </div>
      </div>
    </div>,
    document.body,
  );

  return (
    <>
      <button
        className="topbar__action notifbell"
        onClick={openInbox}
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ''}`}
        title="Notifications"
      >
        <Icon name="bell" size={19} />
        {unread > 0 && <span className="notifbell__badge">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {inbox}
      {permDialog}
    </>
  );
}
