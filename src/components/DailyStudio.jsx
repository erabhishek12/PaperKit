import { useMemo, useState } from 'react';
import { UNIT_TABLES } from '../lib/tools-daily';
import { Icon } from './Icons';
import QrWidget from './daily/QrWidget';
import Stopwatch from './daily/Stopwatch';
import Countdown from './daily/Countdown';
import WorldClock from './daily/WorldClock';
import RandomPicker from './daily/RandomPicker';
import LocalList from './daily/LocalList';
import ExpenseTracker from './daily/ExpenseTracker';

const WIDGETS = { qr: QrWidget, stopwatch: Stopwatch, countdown: Countdown, worldclock: WorldClock, random: RandomPicker, list: LocalList, expenses: ExpenseTracker };

function defaults(tool) { return Object.fromEntries((tool.fields || []).map((f) => [f.key, f.default])); }

function Field({ f, values, set }) {
  if (f.showIf) {
    const cur = values[f.showIf.key];
    const ok = Array.isArray(f.showIf.value) ? f.showIf.value.includes(cur) : cur === f.showIf.value;
    if (!ok) return null;
  }
  const v = values[f.key];
  if (f.type === 'button') {
    return (
      <div className="field">
        <button type="button" className="btn btn--small daily-regen" onClick={() => set(f.key, (v || 0) + 1)}>
          <Icon name="rotate" size={15} /> {f.label}
        </button>
      </div>
    );
  }
  const choices = f.type === 'unit' ? Object.keys(UNIT_TABLES[values.type] || UNIT_TABLES.Length).map((u) => [u, u]) : f.choices;
  const rangePct = f.type === 'range' && f.max > f.min
    ? Math.max(0, Math.min(100, ((Number(v) - f.min) / (f.max - f.min)) * 100)) : 0;
  return (
    <label className={`field field--${f.type} ${f.type === 'checkbox' ? 'field--check' : ''}`}>
      <span className="field__label">{f.label}{f.type === 'range' && <output className="field__value">{v}</output>}</span>
      {f.type === 'select' || f.type === 'unit' ? (
        <select value={v} onChange={(e) => set(f.key, e.target.value)}>{(choices || []).map(([val, lab]) => <option key={val} value={val}>{lab}</option>)}</select>
      ) : f.type === 'checkbox' ? (
        <span className="switch">
          <input type="checkbox" checked={!!v} onChange={(e) => set(f.key, e.target.checked)} />
          <span className="switch__track" aria-hidden="true"><span className="switch__knob" /></span>
        </span>
      ) : f.type === 'range' ? (
        <span className="rangewrap">
          <input type="range" min={f.min} max={f.max} step={f.step ?? 1} value={v} style={{ '--fill': `${rangePct}%` }} onChange={(e) => set(f.key, Number(e.target.value))} />
        </span>
      ) : f.type === 'textarea' ? (
        <textarea rows={5} value={v} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)} />
      ) : (
        <input type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'} value={v} placeholder={f.placeholder} step={f.step} onChange={(e) => set(f.key, e.target.value)} />
      )}
      {f.hint && <span className="field__hint">{f.hint}</span>}
    </label>
  );
}

export default function DailyStudio({ tool }) {
  const [values, setValues] = useState(() => defaults(tool));
  const [copied, setCopied] = useState(false);
  const set = (key, val) => setValues((prev) => {
    const next = { ...prev, [key]: typeof val === 'function' ? val(prev[key]) : val };
    const resets = tool.optionResets?.[key]?.[next[key]];
    if (resets) Object.assign(next, resets);
    return next;
  });

  const result = useMemo(() => {
    if (tool.component || !tool.compute) return null;
    try { return tool.compute(values); } catch { return null; }
  }, [tool, values]);

  const copy = async (text) => {
    try { await navigator.clipboard.writeText(String(text)); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch {}
  };

  // Interactive widget tools.
  if (tool.component) {
    const W = WIDGETS[tool.component];
    return <div className="daily"><W tool={tool} /></div>;
  }

  return (
    <div className="daily">
      <div className="daily__grid">
        <div className="daily__inputs card">
          <h3 className="card__title">Inputs</h3>
          {(tool.fields || []).map((f) => <Field key={f.key} f={f} values={values} set={set} />)}
        </div>

        <div className="daily__result glass" aria-live="polite">
          <span className="daily__resultlabel">Result</span>
          {result ? (
            <>
              <div className={`daily__headline ${result.mono ? 'daily__headline--mono' : ''}`}>{result.headline}</div>
              {result.rows?.length > 0 && (
                <div className="daily__rows">
                  {result.rows.map((r, i) => (
                    <div className="daily__row" key={i}><span>{r.label}</span><strong>{r.value}</strong></div>
                  ))}
                </div>
              )}
              {result.copy != null && (
                <button className="btn btn--small daily__copy" onClick={() => copy(result.copy)}>
                  <Icon name={copied ? 'check' : 'copy'} size={15} /> {copied ? 'Copied!' : 'Copy result'}
                </button>
              )}
            </>
          ) : <div className="daily__headline">…</div>}
          <p className="daily__note"><Icon name="shield" size={13} /> Calculated instantly on your device.</p>
        </div>
      </div>
    </div>
  );
}
