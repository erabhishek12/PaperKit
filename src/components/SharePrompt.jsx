import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from './Icons';
import { tap } from '../lib/haptics';
import { shareApp } from '../lib/fileio';
import { getToolUsage } from '../lib/history';
import { toast } from '../lib/toast';

const SHARE_LAST = 'paperkit:share-last';
const SHARE_TASK_LAST = 'paperkit:share-task-last';
const DAY = 24 * 60 * 60 * 1000;
const TASK_THROTTLE = 20 * 1000;

export default function SharePrompt() {
  const [open, setOpen] = useState(false);
  const [context, setContext] = useState('auto');
  const panelRef = useRef(null);

  const show = useCallback((ctx) => { setContext(ctx || 'auto'); setOpen(true); }, []);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onPrompt = (e) => {
      const ctx = e.detail?.context || 'task';
      if (ctx === 'task') {
        const last = Number(localStorage.getItem(SHARE_TASK_LAST) || 0);
        if (Date.now() - last < TASK_THROTTLE) return;
        localStorage.setItem(SHARE_TASK_LAST, String(Date.now()));
      }
      show(ctx);
    };
    window.addEventListener('paperkit:share-prompt', onPrompt);
    // Gentle auto-prompt: once a day, after the user has used a few tools.
    const t = setTimeout(() => {
      try {
        const last = Number(localStorage.getItem(SHARE_LAST) || 0);
        const uses = Object.values(getToolUsage()).reduce((a, b) => a + b, 0);
        if (Date.now() - last > DAY && uses >= 3) {
          localStorage.setItem(SHARE_LAST, String(Date.now()));
          show('auto');
        }
      } catch {}
    }, 1200);
    return () => { window.removeEventListener('paperkit:share-prompt', onPrompt); clearTimeout(t); };
  }, [show]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    panelRef.current?.focus?.();
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  const doShare = async () => {
    tap();
    const res = await shareApp();
    if (res?.message) toast(res.message, 'success');
    setOpen(false);
  };

  if (!open) return null;
  const isTask = context === 'task';

  return (
    <div className="shareprompt" role="dialog" aria-modal="true" aria-label="Share PaperKit" onClick={close}>
      <div className="shareprompt__panel glass" ref={panelRef} tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <button className="shareprompt__close iconbtn" onClick={close} aria-label="Close">
          <Icon name="close" size={18} />
        </button>
        <img className="shareprompt__gif" src="pliss.gif" alt="Cute bear saying please" />
        <h3 className="shareprompt__title">{isTask ? 'Nice work! 🎉' : 'Share Plus 🐻'}</h3>
        <div className="shareprompt__bi">
          <p className="shareprompt__line">
            {isTask
              ? <>Your file is ready! If PaperKit helped, <b>share it with friends &amp; family</b> — everything on-device, free.</>
              : <>If PaperKit saved you time, <b>share it with friends &amp; family</b>. It saves their time too! 💙</>}
          </p>
          <p className="shareprompt__line shareprompt__line--hi" lang="hi">
            {isTask
              ? 'फ़ाइल तैयार है! अगर PaperKit पसंद आया तो दोस्तों और परिवार के साथ शेयर करें — सब कुछ फ़ोन पर, बिल्कुल फ़्री।'
              : 'अगर PaperKit ने आपका समय बचाया, तो इसे दोस्तों और परिवार के साथ शेयर करें। उनका समय भी बचेगा! 💙'}
          </p>
        </div>
        <button className="btn btn--primary btn--block" onClick={doShare}>
          <Icon name="share" size={18} />
          <span>Share with friends &amp; family
            <span className="shareprompt__btnhi" lang="hi">दोस्तों और परिवार के साथ शेयर करें</span>
          </span>
        </button>
        <button className="shareprompt__later" onClick={close}>Maybe later · बाद में</button>
      </div>
    </div>
  );
}
