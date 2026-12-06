import { useState } from 'react';

// The hero opens with the most characteristic object in PaperKit's world:
// paper. Three sheets float gently while a rubber "Private" stamp thumps
// down once on load. Tapping the scene replays the stamp. All motion is
// disabled under prefers-reduced-motion (see styles.css).
export default function HeroScene() {
  const [take, setTake] = useState(0);
  return (
    <button
      type="button" className="heroscene" key={take}
      onClick={() => setTake((t) => t + 1)}
      aria-label="PaperKit — private by design. Tap to replay the stamp."
      title="Tap to replay"
    >
      <svg viewBox="0 0 210 150" className="heroscene__svg" aria-hidden="true">
        {/* back sheet */}
        <g className="heroscene__sheet heroscene__sheet--back">
          <rect x="34" y="22" width="92" height="116" rx="9" transform="rotate(-8 80 80)" />
        </g>
        {/* middle sheet */}
        <g className="heroscene__sheet heroscene__sheet--mid">
          <rect x="46" y="16" width="92" height="118" rx="9" transform="rotate(5 92 75)" />
        </g>
        {/* front sheet with content */}
        <g className="heroscene__sheet heroscene__sheet--front">
          <rect x="56" y="14" width="94" height="122" rx="9" />
          <path className="heroscene__rule" d="M68 34h62M68 46h70M68 58h54" />
          <rect className="heroscene__photo" x="68" y="70" width="34" height="26" rx="5" />
          <path className="heroscene__photo-line" d="m72 90 8-8 6 6 5-5 7 7" />
          <circle className="heroscene__photo-sun" cx="94" cy="77" r="3" />
          <path className="heroscene__rule" d="M110 76h32M110 86h24" />
          <path className="heroscene__sig" d="M68 116c6-8 10 6 16-2s8 4 14-2 10 2 16-3" />
        </g>
        {/* rubber stamp */}
        <g className="heroscene__stamp">
          <circle cx="163" cy="103" r="27" className="heroscene__stamp-ring" />
          <circle cx="163" cy="103" r="21" className="heroscene__stamp-inner" />
          <path className="heroscene__stamp-check" d="m154 102 6 6 12-12" />
          <text x="163" y="119" textAnchor="middle" className="heroscene__stamp-text">PRIVATE</text>
        </g>
        {/* sparkles */}
        <path className="heroscene__spark heroscene__spark--a" d="M24 44v10M19 49h10" />
        <path className="heroscene__spark heroscene__spark--b" d="M192 26v8M188 30h8" />
      </svg>
    </button>
  );
}
