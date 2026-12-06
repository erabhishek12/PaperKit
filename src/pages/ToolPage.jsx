import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getTool } from '../lib/toolRegistry';
import { getSettings, addRecord, recordToolUse } from '../lib/history';
import { runImageTool } from '../lib/tools-image';
import { useAccount } from '../lib/account';
import { takeIncoming } from '../lib/incoming';
import { Icon } from '../components/Icons';
import FileDrop from '../components/FileDrop';
import PagePicker from '../components/PagePicker';
import ResultList from '../components/ResultList';
import SignaturePad from '../components/SignaturePad';
import PdfReader from '../components/PdfReader';
import FormBuilder from '../components/FormBuilder';
import ImageStudio from '../components/ImageStudio';
import DailyStudio from '../components/DailyStudio';
import PdfLivePreview from '../components/PdfLivePreview';
import Lottie from '../components/Lottie';
import { toolAnimSrc, STATE_ANIM } from '../lib/animations';

function defaultOptions(tool) {
  return Object.fromEntries((tool.options || []).map((o) => [o.key, o.default]));
}

// File picker that stores the chosen image as a data URL in options (for logo watermarks).
function ImageFileField({ value, onChange }) {
  return (
    <div className="imagefile">
      {value ? (
        <div className="imagefile__preview">
          <img src={value} alt="Chosen logo" />
          <button type="button" className="iconbtn" onClick={() => onChange('')} aria-label="Remove image"><Icon name="trash" size={16} /></button>
        </div>
      ) : null}
      <label className="btn btn--small imagefile__pick">
        <Icon name="image" size={16} /> {value ? 'Change image' : 'Choose image'}
        <input
          type="file" accept="image/png,image/jpeg" hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const reader = new FileReader();
            reader.onload = () => onChange(String(reader.result));
            reader.readAsDataURL(f);
            e.target.value = '';
          }}
        />
      </label>
    </div>
  );
}

function OptionField({ o, options, setOpt, files }) {
  if (o.showIf) {
    const cur = options[o.showIf.key];
    const visible = Array.isArray(o.showIf.value) ? o.showIf.value.includes(cur) : cur === o.showIf.value;
    if (!visible) return null;
  }
  // Interactive widgets (signature pad, form builder, image picker) contain their own
  // buttons/canvas. Wrapping them in a <label> would forward every click to the first
  // button (e.g. the pad's "Clear"), wiping the signature.
  const Tag = ['signature', 'formfields', 'imagefile'].includes(o.type) ? 'div' : 'label';
  const v = options[o.key];
  const rangePct = o.type === 'range' && o.max > o.min
    ? Math.max(0, Math.min(100, ((Number(v) - o.min) / (o.max - o.min)) * 100))
    : 0;
  return (
    <Tag className={`field field--${o.type} ${o.type === 'checkbox' ? 'field--check' : ''}`}>
      <span className="field__label">
        {o.label}
        {o.type === 'range' && <output className="field__value">{v}{o.unit || ''}</output>}
      </span>
      {o.type === 'select' ? (
        <select value={v} onChange={(e) => setOpt(o.key, e.target.value)}>
          {o.choices.map(([val, label]) => <option key={val} value={val}>{label}</option>)}
        </select>
      ) : o.type === 'checkbox' ? (
        <span className="switch">
          <input type="checkbox" checked={!!v} onChange={(e) => setOpt(o.key, e.target.checked)} />
          <span className="switch__track" aria-hidden="true"><span className="switch__knob" /></span>
        </span>
      ) : o.type === 'range' ? (
        <span className="rangewrap">
          <input
            type="range" min={o.min} max={o.max} step={o.step ?? 1} value={v}
            style={{ '--fill': `${rangePct}%` }}
            onChange={(e) => setOpt(o.key, Number(e.target.value))}
          />
        </span>
      ) : o.type === 'color' ? (
        <span className="colorfield">
          <input type="color" value={v || '#888888'} onChange={(e) => setOpt(o.key, e.target.value)} aria-label={o.label} />
          <input type="text" value={v} onChange={(e) => setOpt(o.key, e.target.value)} placeholder="#888888" spellCheck={false} />
        </span>
      ) : o.type === 'imagefile' ? (
        <ImageFileField value={v} onChange={(val) => setOpt(o.key, val)} />
      ) : o.type === 'signature' ? (
        <SignaturePad value={v} onChange={(val) => setOpt(o.key, val)} />
      ) : o.type === 'formfields' ? (
        <FormBuilder file={files[0]} value={v} onChange={(val) => setOpt(o.key, val)} />
      ) : o.type === 'textarea' ? (
        <textarea rows={4} value={v} placeholder={o.placeholder} onChange={(e) => setOpt(o.key, e.target.value)} />
      ) : (
        <input
          type={o.type === 'number' ? 'number' : o.type === 'password' ? 'password' : 'text'}
          value={v} placeholder={o.placeholder}
          min={o.min} max={o.max}
          autoComplete={o.type === 'password' ? 'new-password' : undefined}
          onChange={(e) => setOpt(o.key, e.target.value)}
        />
      )}
      {o.hint && <span className="field__hint">{o.hint}</span>}
    </Tag>
  );
}

export default function ToolPage() {
  const { id } = useParams();
  const tool = getTool(id);
  const { canUse } = useAccount();
  const [files, setFiles] = useState([]);
  const [options, setOptions] = useState(() => (tool ? defaultOptions(tool) : {}));
  const [selected, setSelected] = useState([]);
  const [order, setOrder] = useState([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);
  const [output, setOutput] = useState(null);

  // Reset all state when switching between tools via URL.
  useEffect(() => {
    setFiles([]); setSelected([]); setOrder([]);
    setOptions(tool ? defaultOptions(tool) : {});
    setOutput(null); setError(null); setProgress(null);
    // Daily tools auto-calculate (no Run button), so opening one counts as use.
    if (tool?.kind === 'daily' && canUse) recordToolUse(tool.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Files opened/shared into the app from another app (Android "Open with").
  // Consumed once the user can run tools; survives the login wall until sign-in.
  useEffect(() => {
    if (!canUse) return;
    const inc = takeIncoming();
    if (inc && inc.length) setFiles(inc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canUse, id]);

  const ready = useMemo(() => {
    if (!tool) return false;
    if (tool.noInput) return true;
    const min = tool.minFiles || 1;
    if (files.length < min) return false;
    // Reorder needs the page order to finish loading before it can run.
    if (tool.pageMode === 'order' && order.length === 0) return false;
    return true;
  }, [tool, files, order]);

  if (!tool) {
    return (
      <div className="page">
        <p className="empty">Unknown tool.</p>
        <Link className="btn" to="/">Back to tools</Link>
      </div>
    );
  }

  const isImage = tool.kind === 'image';
  const isDaily = tool.kind === 'daily';
  const backTo = isDaily ? '/daily' : isImage ? '/images' : '/';

  // Login wall — anyone can browse every tool, but running one needs a signed-in
  // account with a completed profile. Files never leave the device regardless.
  if (!canUse) {
    return (
      <div className="page">
        <div className="loginwall glass">
          <span className="loginwall__icon"><Icon name="lock" size={34} /></span>
          <h2 className="loginwall__title">Sign in to use {tool.name}</h2>
          <p className="loginwall__sub">
            You can explore every tool for free. To actually run them, sign in and complete
            your profile — it takes under a minute. Your files still never leave your phone.
          </p>
          <Link className="btn btn--primary btn--block" to={`/login?next=/tool/${tool.id}`}>
            <Icon name="logout" size={17} /> Sign in / Create account
          </Link>
          <Link className="loginwall__browse" to={backTo}>← Keep browsing tools</Link>
        </div>
      </div>
    );
  }
  const setOpt = (key, value) => setOptions((prev) => {
    const next = { ...prev, [key]: value };
    // Some tools reset dependent fields when a controlling option changes
    // (e.g. Resize swaps width/height defaults when the unit changes).
    const resets = tool.optionResets?.[key]?.[value];
    if (resets) Object.assign(next, resets);
    return next;
  });

  const reset = () => {
    setFiles([]); setSelected([]); setOrder([]);
    setOptions(defaultOptions(tool));
    setOutput(null); setError(null); setProgress(null);
  };

  const run = async () => {
    setBusy(true); setError(null); setOutput(null);
    setProgress({ fraction: 0, label: 'Starting…' });
    try {
      const args = {
        files, options,
        pages: selected,
        order,
        pageCount: tool.pageMode ? order.length || undefined : undefined,
        onProgress: (fraction, label) => setProgress({ fraction, label }),
      };
      const out = isImage ? await runImageTool(tool, args) : await tool.run(args);
      recordToolUse(tool.id);
      setProgress({ fraction: 1, label: 'Finishing…' });
      if (getSettings().keepHistory) {
        for (const r of out.results.slice(0, 30)) {
          try { await addRecord({ name: r.name, mime: r.mime, blob: r.blob, toolId: tool.id }); } catch { /* storage full — keep going */ }
        }
      }
      setOutput(out);
    } catch (e) {
      setError(e?.message || 'Something went wrong while processing the file.');
    } finally {
      setBusy(false); setProgress(null);
    }
  };

  const pct = progress ? Math.round(progress.fraction * 100) : 0;

  return (
    <div className="page">
      <header className="page__head">
        <Link to={backTo} className="iconbtn iconbtn--lg" aria-label="Back to tools"><Icon name="back" size={22} /></Link>
        <Lottie src={toolAnimSrc(tool)} size={52} className="page__anim" />
        <div>
          <h2 className="page__title">{tool.name}</h2>
          <p className="page__sub">{tool.tagline}</p>
        </div>
        <span className={`kindbadge ${isImage ? 'kindbadge--image' : ''} ${isDaily ? 'kindbadge--daily' : ''}`}>{isDaily ? 'Daily' : isImage ? 'Image' : 'PDF'}</span>
      </header>

      {isDaily ? (
        <DailyStudio tool={tool} />
      ) : tool.viewer ? (
        <>
          <FileDrop
            accept={tool.accept} multiple={false} files={files}
            setFiles={(fn) => { setFiles(fn); setOutput(null); }}
          />
          <PdfReader file={files[0]} />
        </>
      ) : !output ? (
        <>
          {!tool.noInput && (
            <FileDrop
              accept={tool.accept} multiple={tool.multiple} files={files}
              setFiles={(fn) => { setFiles(fn); setOutput(null); }}
              label={tool.id === 'merge' ? 'Drop PDFs here — order below is the merge order' : undefined}
            />
          )}

          {tool.pageMode && files[0] && (
            <PagePicker
              file={files[0]} mode={tool.pageMode}
              selected={selected} setSelected={setSelected}
              order={order} setOrder={setOrder}
            />
          )}

          {tool.options.length > 0 && (
            <div className="options">
              {tool.options.map((o) => (
                <OptionField key={o.key} o={o} options={options} setOpt={setOpt} files={files} />
              ))}
            </div>
          )}

          {tool.hint && <p className="tip">{tool.hint}</p>}

          {/* Live previews — the result re-renders as you change anything. */}
          {!busy && isImage && tool.process && (
            <ImageStudio tool={tool} files={files} options={options} setOpt={setOpt} />
          )}
          {!busy && tool.livePreview && (
            <PdfLivePreview tool={tool} files={files} options={options} selected={selected} order={order} />
          )}

          {error && (
            <div className="errorbox errorbox--anim" role="alert">
              <Lottie src={STATE_ANIM.failed} size={66} loop={false} />
              <span>{error}</span>
            </div>
          )}

          {busy && progress && (
            <div className="processcard glass" role="status" aria-live="polite">
              <div className="processring" style={{ '--pct': pct }}>
                <Lottie src={STATE_ANIM.process} size={92} className="processcard__anim" />
              </div>
              <div className="progress progress--live">
                <div className="progress__top">
                  <span className="progress__label">{progress.label}</span>
                  <span className="progress__pct">{pct}%</span>
                </div>
                <div className="progress__track"><div className="progress__fill" style={{ width: `${Math.max(4, pct)}%` }} /></div>
              </div>
            </div>
          )}

          <button className="btn btn--primary btn--block" disabled={!ready || busy} onClick={run}>
            {busy ? <><span className="spinner spinner--sm spinner--light" /> Working…</> : `Run ${tool.name}`}
          </button>
          {!ready && files.length > 0 && tool.minFiles > 1 && (
            <p className="tip">Add at least {tool.minFiles} files.</p>
          )}
        </>
      ) : null}

      {output && <ResultList results={output.results} summary={output.summary} onReset={reset} />}
    </div>
  );
}
