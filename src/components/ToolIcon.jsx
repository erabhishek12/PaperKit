import { useState } from 'react';

// Every tool icon is a real generated raster image (public/icons/<id>.png).
// No SVG is used for tool icons. If an image ever fails to load, we fall back to
// a plain category-colored tile with the tool's initial (still not an SVG).

const GRADIENTS = {
  Organize: ['#7c6cff', '#4b3fd6'], Convert: ['#4f9dff', '#2563eb'], Optimize: ['#2dd4bf', '#0d9488'],
  Edit: ['#fbbf24', '#d97706'], Security: ['#fb7185', '#e11d48'], Business: ['#4ade80', '#16a34a'],
  Analyze: ['#c084fc', '#9333ea'], Resize: ['#38bdf8', '#0284c7'], Compress: ['#34d399', '#059669'],
  'ID Photos': ['#f472b6', '#db2777'], Effects: ['#a78bfa', '#7c3aed'], Combine: ['#fb923c', '#ea580c'],
  Money: ['#34d399', '#059669'], Calculators: ['#818cf8', '#4f46e5'], Health: ['#fb7185', '#e11d48'],
  Converters: ['#38bdf8', '#0284c7'], 'Date & Time': ['#fbbf24', '#d97706'], Generators: ['#a78bfa', '#7c3aed'],
  Text: ['#22d3ee', '#0891b2'], Productivity: ['#fb923c', '#ea580c'],
};

export default function ToolIcon({ tool, size = 48, className = '' }) {
  const [failed, setFailed] = useState(false);
  const id = tool?.id;
  const cat = tool?.category || 'Edit';
  const [c1, c2] = GRADIENTS[cat] || GRADIENTS.Edit;

  if (!failed && id) {
    return (
      <img
        src={`/icons/${id}.png`} width={size} height={size}
        className={`toolicon toolicon--img ${className}`} alt="" aria-hidden="true" draggable={false}
        style={{ width: size, height: size, objectFit: 'contain', flex: 'none' }}
        onError={() => setFailed(true)}
      />
    );
  }
  // Non-SVG fallback: a gradient tile with the tool's initial.
  return (
    <span
      className={`toolicon toolicon--fallback ${className}`} aria-hidden="true"
      style={{
        width: size, height: size, flex: 'none', borderRadius: size * 0.24,
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        background: `linear-gradient(135deg, ${c1}, ${c2})`,
        color: '#fff', fontWeight: 800, fontSize: size * 0.42,
      }}
    >
      {(tool?.name || '?').charAt(0).toUpperCase()}
    </span>
  );
}
