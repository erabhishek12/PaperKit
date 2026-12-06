import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Icon } from '../Icons';

export default function QrWidget() {
  const [mode, setMode] = useState('text');
  const [text, setText] = useState('https://erabhi.in');
  const [ssid, setSsid] = useState('');
  const [pass, setPass] = useState('');
  const [size, setSize] = useState(512);
  const [dark, setDark] = useState('#1e1b4b');
  const [dataUrl, setDataUrl] = useState('');
  const [err, setErr] = useState('');

  const payload = mode === 'wifi' ? `WIFI:T:WPA;S:${ssid};P:${pass};;` : text;

  useEffect(() => {
    let alive = true;
    if (!payload) { setDataUrl(''); return; }
    QRCode.toDataURL(payload, { width: size, margin: 2, color: { dark, light: '#ffffff' }, errorCorrectionLevel: 'M' })
      .then((u) => { if (alive) { setDataUrl(u); setErr(''); } })
      .catch((e) => { if (alive) setErr(e.message || 'Could not encode'); });
    return () => { alive = false; };
  }, [payload, size, dark]);

  const download = () => {
    const a = document.createElement('a'); a.href = dataUrl; a.download = 'paperkit-qr.png'; a.click();
  };

  return (
    <div className="daily__grid">
      <div className="daily__inputs card">
        <h3 className="card__title">Content</h3>
        <label className="field"><span className="field__label">Type</span>
          <select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="text">Text / URL</option><option value="wifi">Wi-Fi login</option>
          </select>
        </label>
        {mode === 'text' ? (
          <label className="field"><span className="field__label">Text or link</span>
            <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="https://… or any text" />
          </label>
        ) : (
          <>
            <label className="field"><span className="field__label">Network name (SSID)</span><input value={ssid} onChange={(e) => setSsid(e.target.value)} placeholder="MyWiFi" /></label>
            <label className="field"><span className="field__label">Password</span><input value={pass} onChange={(e) => setPass(e.target.value)} placeholder="password" /></label>
          </>
        )}
        <label className="field"><span className="field__label">Size <output className="field__value">{size}px</output></span>
          <input type="range" min={256} max={1024} step={64} value={size} onChange={(e) => setSize(Number(e.target.value))} />
        </label>
        <label className="field"><span className="field__label">QR color</span>
          <span className="colorfield"><input type="color" value={dark} onChange={(e) => setDark(e.target.value)} /><input type="text" value={dark} onChange={(e) => setDark(e.target.value)} /></span>
        </label>
      </div>
      <div className="daily__result glass daily__qr">
        <span className="daily__resultlabel">Your QR code</span>
        {err ? <p className="daily__err">{err}</p> : dataUrl ? <img src={dataUrl} alt="QR code" className="daily__qrimg" /> : <p className="daily__note">Enter content to generate.</p>}
        {dataUrl && !err && <button className="btn btn--primary btn--small" onClick={download}><Icon name="download" size={16} /> Download PNG</button>}
        <p className="daily__note"><Icon name="shield" size={13} /> Generated on-device. Scan to test.</p>
      </div>
    </div>
  );
}
