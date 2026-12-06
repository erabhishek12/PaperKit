// Appearance engine: derives a full accent palette from one hex colour and
// applies comfort settings (content size, corners, nav, animations) to :root.
import { getSettings, setSettings, APPEARANCE_KEYS } from './history';

export const ACCENTS = [
  { id: 'classic', label: 'Classic', hex: null },
  { id: 'indigo', label: 'Indigo', hex: '#5b4fe0' },
  { id: 'blue', label: 'Blue', hex: '#2563eb' },
  { id: 'sky', label: 'Sky', hex: '#0284c7' },
  { id: 'teal', label: 'Teal', hex: '#0d9488' },
  { id: 'green', label: 'Green', hex: '#16a34a' },
  { id: 'amber', label: 'Amber', hex: '#d97706' },
  { id: 'orange', label: 'Orange', hex: '#ea580c' },
  { id: 'rose', label: 'Rose', hex: '#e11d48' },
  { id: 'pink', label: 'Pink', hex: '#db2777' },
  { id: 'violet', label: 'Violet', hex: '#7c3aed' },
];

export const FONT_SCALES = [
  { id: 's', label: 'S', zoom: 0.92 },
  { id: 'm', label: 'M', zoom: 1 },
  { id: 'l', label: 'L', zoom: 1.08 },
  { id: 'xl', label: 'XL', zoom: 1.16 },
];

export const CORNERS = [
  { id: 'round', label: 'Round', card: 18, bar: 20 },
  { id: 'soft', label: 'Soft', card: 12, bar: 14 },
  { id: 'sharp', label: 'Sharp', card: 6, bar: 8 },
];

export const LAYOUTS = [
  { id: 'grid', label: 'Grid', hint: 'Classic cards' },
  { id: 'list', label: 'List', hint: 'One per row' },
  { id: 'circle', label: 'Circle', hint: 'Icon bubbles' },
  { id: 'compact', label: 'Compact', hint: 'Dense grid' },
];

const clamp255 = (n) => Math.max(0, Math.min(255, Math.round(n)));

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}
const rgbToHex = (rgb) => '#' + rgb.map((n) => clamp255(n).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => v * t + b[i] * (1 - t));

function luminance(rgb) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const WHITE = [255, 255, 255];
const NEAR_BLACK = [15, 17, 23];

// Nudge the colour until it has enough contrast against the theme background.
function adjustForTheme(rgb, dark) {
  let out = rgb.slice();
  let guard = 0;
  if (dark) {
    while (luminance(out) < 0.34 && guard++ < 30) out = out.map((v) => clamp255(v * 1.09 + 5));
  } else {
    while (luminance(out) > 0.4 && guard++ < 30) out = out.map((v) => clamp255(v * 0.9));
  }
  return out;
}

function deriveAccentVars(hex, dark) {
  const rgb = adjustForTheme(hexToRgb(hex), dark);
  const primary = rgbToHex(rgb);
  const primary2 = rgbToHex(mix(rgb, WHITE, dark ? 0.16 : 0.1));
  const soft = rgbToHex(dark ? mix(rgb, NEAR_BLACK, 0.22) : mix(rgb, WHITE, 0.13));
  const onPrimary = luminance(rgb) > 0.45 ? '#14102e' : '#ffffff';
  return {
    '--primary': primary,
    '--primary-2': primary2,
    '--primary-soft': soft,
    '--on-primary': onPrimary,
    '--accent-rgb': rgb.map((n) => clamp255(n)).join(', '),
  };
}

const ACCENT_VARS = ['--primary', '--primary-2', '--primary-soft', '--on-primary', '--accent-rgb'];

export function applyAppearance() {
  const s = getSettings();
  const root = document.documentElement;
  const dark = root.dataset.theme === 'dark';
  const preset = ACCENTS.find((a) => a.id === s.accent);
  const hex = s.accent === 'custom' ? s.customAccent : preset?.hex;
  if (hex) {
    const vars = deriveAccentVars(hex, dark);
    Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  } else {
    ACCENT_VARS.forEach((k) => root.style.removeProperty(k));
  }
  const scale = FONT_SCALES.find((f) => f.id === s.fontScale) || FONT_SCALES[1];
  root.style.setProperty('--zoom', String(scale.zoom));
  const corner = CORNERS.find((c) => c.id === s.corners) || CORNERS[0];
  root.style.setProperty('--radius-card', corner.card + 'px');
  root.style.setProperty('--radius-bar', corner.bar + 'px');
  root.dataset.nav = s.navStyle === 'left' ? 'left' : 'top';
  root.dataset.topbar = s.hideTopbar ? 'off' : 'on';
  root.classList.toggle('pk-noanim', !s.animations);
}

// Snapshot of the visual defaults (kept in sync with history.js DEFAULTS).
const DEFAULTS_COPY = {
  accent: 'classic', customAccent: '#5b4fe0', navStyle: 'top', hideTopbar: false,
  toolLayout: 'grid', fontScale: 'm', corners: 'round', animations: true,
  haptics: true, taglines: true, hero: true,
};

// Restore every visual setting to its default (files & account untouched).
export function resetAppearance() {
  const defaults = {};
  APPEARANCE_KEYS.forEach((k) => { defaults[k] = DEFAULTS_COPY[k]; });
  const next = setSettings(defaults);
  applyAppearance();
  return next;
}
