import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from './Icons';

// Three flat, hand-drawn mini "photos" used in the pipeline animation.
const PhotoA = () => (
  <svg viewBox="0 0 80 60" aria-hidden="true"><rect width="80" height="60" rx="6" fill="#dbe7fb"/><circle cx="60" cy="16" r="8" fill="#ffd166"/><path d="M0 60 24 26l16 22 10-14 30 26z" fill="#5d84c4"/><path d="M0 60 18 38l14 16 8-10 20 16z" fill="#3f639f"/></svg>
);
const PhotoB = () => (
  <svg viewBox="0 0 80 60" aria-hidden="true"><rect width="80" height="60" rx="6" fill="#ffe9c7"/><circle cx="58" cy="15" r="7" fill="#ff9f68"/><rect y="34" width="80" height="14" fill="#5fb3d4"/><rect y="48" width="80" height="12" fill="#f2d29b"/><path d="M0 34h80" stroke="#8fd0e8" strokeWidth="2"/></svg>
);
const PhotoC = () => (
  <svg viewBox="0 0 80 60" aria-hidden="true"><rect width="80" height="60" rx="6" fill="#e4defb"/><rect x="10" y="22" width="14" height="38" fill="#7a6fc0"/><rect x="30" y="12" width="16" height="48" fill="#9a8fd0"/><rect x="52" y="28" width="16" height="32" fill="#6a5fb5"/><g fill="#efeaff"><rect x="13" y="26" width="3" height="3"/><rect x="19" y="26" width="3" height="3"/><rect x="34" y="17" width="3" height="3"/><rect x="40" y="17" width="3" height="3"/><rect x="56" y="33" width="3" height="3"/></g></svg>
);
const Doc = ({ label = 'PDF' }) => (
  <svg viewBox="0 0 60 76" aria-hidden="true"><path d="M6 2h36l14 14v58a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#fff" stroke="#d9dcef"/><path d="M42 2v14h14" fill="#eef0fa"/><rect x="12" y="34" width="36" height="4" rx="2" fill="#e3e6f4"/><rect x="12" y="44" width="28" height="4" rx="2" fill="#e3e6f4"/><rect x="12" y="54" width="32" height="4" rx="2" fill="#e3e6f4"/><rect x="10" y="12" width="26" height="12" rx="3" fill="#e5484d"/><text x="23" y="21" textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff" fontFamily="inherit">{label}</text></svg>
);

const PHASES = [
  { label: 'Images merged into a PDF', tool: 'image-to-pdf', icon: 'file', name: 'Image → PDF' },
  { label: 'PDF pages extracted as images', tool: 'pdf-to-images', icon: 'images', name: 'PDF → Images' },
  { label: 'Photo cropped & compressed', tool: 'image-crop', icon: 'crop', name: 'Crop & compress' },
];

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Up late';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

// The hero is a live, tappable model of what PaperKit does: photos become a PDF,
// a PDF becomes photos, a photo is cropped & shrunk — on a loop. The three
// shortcuts on the right stay in sync with the animation and jump straight into
// the matching tool. Motion is disabled under prefers-reduced-motion.
export default function HeroPipeline() {
  const [phase, setPhase] = useState(0);
  const [paused, setPaused] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (paused) return undefined;
    const t = setInterval(() => setPhase((p) => (p + 1) % 3), 3200);
    return () => clearInterval(t);
  }, [paused]);

  return (
    <section className="hero3 glass" aria-label="What PaperKit does">
      <div
        className="pipe" data-phase={phase}
        onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      >
        {/* scene 0 — merge */}
        <div className={`pipe__scene ${phase === 0 ? 'pipe__scene--on' : ''}`}>
          <div className="pipe__stack">
            <span className="pipe__ph pipe__ph--1"><PhotoA /></span>
            <span className="pipe__ph pipe__ph--2"><PhotoB /></span>
            <span className="pipe__ph pipe__ph--3"><PhotoC /></span>
          </div>
          <span className="pipe__flow"><Icon name="right" size={16} /></span>
          <span className="pipe__doc"><Doc /></span>
        </div>
        {/* scene 1 — extract */}
        <div className={`pipe__scene ${phase === 1 ? 'pipe__scene--on' : ''}`}>
          <span className="pipe__doc pipe__doc--left"><Doc /></span>
          <span className="pipe__flow"><Icon name="right" size={16} /></span>
          <div className="pipe__fan">
            <span className="pipe__pg pipe__pg--1"><PhotoA /></span>
            <span className="pipe__pg pipe__pg--2"><PhotoB /></span>
            <span className="pipe__pg pipe__pg--3"><PhotoC /></span>
          </div>
        </div>
        {/* scene 2 — crop + compress */}
        <div className={`pipe__scene ${phase === 2 ? 'pipe__scene--on' : ''}`}>
          <span className="pipe__crop-ph">
            <PhotoB />
            <span className="pipe__frame">
              <i className="pipe__corner pipe__corner--tl" /><i className="pipe__corner pipe__corner--tr" />
              <i className="pipe__corner pipe__corner--bl" /><i className="pipe__corner pipe__corner--br" />
            </span>
          </span>
          <span className="pipe__chip">−62%</span>
        </div>
        <span className="pipe__caption">{PHASES[phase].label}</span>
      </div>

      <div className="hero3__side">
        <p className="hero3__hello">{greeting()} — what shall we make?</p>
        <div className="hero3__shortcuts">
          {PHASES.map((p, i) => (
            <button
              key={p.tool}
              className={`hero3__sc ${i === phase ? 'hero3__sc--on' : ''}`}
              onClick={() => navigate(`/tool/${p.tool}`)}
            >
              <span className="hero3__scicon"><Icon name={p.icon} size={17} /></span>
              <span className="hero3__sctext">{p.name}</span>
              <Icon name="right" size={14} className="hero3__scarrow" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
