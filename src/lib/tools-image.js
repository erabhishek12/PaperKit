// Image tools (pi7-inspired). kind:'image'. Each tool defines a `process` that
// returns output descriptors; a shared runner encodes them. ImageStudio reuses
// `process` for live preview, so what you see is exactly what you get.
import {
  loadCanvas, resizeCanvas, cropCanvas, rotateCanvas, flipCanvas, filterCanvas,
  pixelateCanvas, roundCornersCanvas, circleCropCanvas, addBorderCanvas,
  removeBackgroundCanvas, flattenOnColor, addTextCanvas, watermarkCanvas,
  joinCanvases, encode, encodeTargetKB, fitToSize, mmToPx, cloneCanvas,
} from './image-engine';
import { baseName, formatBytes } from './ranges';
import { aiRemoveBackground } from './bg-removal';

const JPEG = 'image/jpeg', PNG = 'image/png', WEBP = 'image/webp';
const mimeExt = (m) => (m === PNG ? 'png' : m === WEBP ? 'webp' : 'jpg');

async function dataUrlToCanvas(dataUrl) {
  if (!dataUrl) return null;
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = dataUrl; });
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  c.getContext('2d').drawImage(img, 0, 0); return c;
}

// Passport / ID presets (width x height in mm).
export const PASSPORT_PRESETS = [
  ['in35x45', 'India Passport — 35 × 45 mm', 35, 45],
  ['us2x2', 'US Visa / Green Card — 2 × 2 in', 50.8, 50.8],
  ['eu35x45', 'UK / EU / Schengen — 35 × 45 mm', 35, 45],
  ['cn33x48', 'China Visa — 33 × 48 mm', 33, 48],
  ['ca50x70', 'Canada — 50 × 70 mm', 50, 70],
  ['au35x45', 'Australia — 35 × 45 mm', 35, 45],
  ['in2x2', 'India OCI — 2 × 2 in', 51, 51],
];
// Exam / form presets: [id, label, wmm, hmm, targetKB].
export const FORM_PRESETS = [
  ['ssc-photo', 'SSC / Railway Photo — 3.5 × 4.5 cm (≤50 KB)', 35, 45, 50],
  ['ssc-sign', 'SSC Signature — 6 × 2 cm (≤20 KB)', 60, 20, 20],
  ['pan', 'PAN Card Photo — 2.5 × 3.5 cm (≤50 KB)', 25, 35, 50],
  ['upsc-photo', 'UPSC Photo — 3.5 × 4.5 cm (≤300 KB)', 35, 45, 300],
  ['upsc-sign', 'UPSC Signature — 6 × 2 cm (≤300 KB)', 60, 20, 300],
  ['ibps-photo', 'IBPS / Bank Photo — 4.5 × 3.5 cm (≤50 KB)', 45, 35, 50],
  ['ibps-sign', 'IBPS Signature — 6 × 2 cm (≤20 KB)', 60, 20, 20],
  ['sign50x20', 'Signature — 50 × 20 mm (≤20 KB)', 50, 20, 20],
  ['neet', 'NEET / JEE Photo — 3.5 × 4.5 cm (≤100 KB)', 35, 45, 100],
];

const fmtOpt = { key: 'format', label: 'Output format', type: 'select', default: 'jpeg', choices: [['jpeg', 'JPG (small)'], ['png', 'PNG (lossless)'], ['webp', 'WebP (modern)']] };
const mimeOf = (o) => (o.format === 'png' ? PNG : o.format === 'webp' ? WEBP : JPEG);

// Shared runner: load -> process -> encode descriptors into result files.
export async function runImageTool(tool, { files, options, onProgress }) {
  if (tool.run) return tool.run({ files, options, onProgress });
  onProgress?.(0.15, 'Reading image…');
  const canvases = [];
  for (let i = 0; i < files.length; i++) {
    onProgress?.(0.15 + 0.2 * (i / files.length), `Loading ${files[i].name}…`);
    canvases.push(await loadCanvas(files[i]));
  }
  onProgress?.(0.45, 'Processing…');
  const descriptors = await tool.process({ canvases, options, onProgress });
  const results = [];
  for (let i = 0; i < descriptors.length; i++) {
    const d = descriptors[i];
    onProgress?.(0.5 + 0.45 * (i / descriptors.length), `Encoding ${i + 1}/${descriptors.length}…`);
    let blob;
    if (d.targetKB) blob = (await encodeTargetKB(d.canvas, d.mime || JPEG, d.targetKB)).blob;
    else blob = await encode(d.canvas, d.mime || JPEG, d.quality ?? 0.92);
    const name = d.name || `${baseName(files[0].name)}.${mimeExt(d.mime || JPEG)}`;
    results.push({ blob, name, mime: d.mime || JPEG });
  }
  const total = results.reduce((s, r) => s + r.blob.size, 0);
  return { results, summary: tool.summary ? tool.summary(results, options) : `${results.length} image${results.length > 1 ? 's' : ''} · ${formatBytes(total)}.` };
}

export const IMAGE_TOOLS = [
  {
    id: 'image-compress', name: 'Compress Image', icon: 'compress', category: 'Compress', kind: 'image', sizeAware: true,
    tagline: 'Shrink JPG/PNG/WebP — or hit an exact target like 50 KB.',
    accept: 'image/*', multiple: false,
    options: [
      { key: 'targetKB', label: 'Target size (KB) — 0 = auto', type: 'number', default: 0, min: 0, max: 10000 },
      { key: 'quality', label: 'Quality (when auto)', type: 'range', default: 0.7, min: 0.1, max: 0.95, step: 0.05 },
      fmtOpt,
    ],
    hint: 'Set a target (e.g. 20, 50, 100 KB) for form uploads, or leave 0 and pick a quality. Live preview shows the real output size.',
    process: ({ canvases, options }) => [{ canvas: canvases[0], mime: mimeOf(options), quality: +options.quality, targetKB: +options.targetKB > 0 ? +options.targetKB : null }],
    summary: (r) => `Compressed to ${formatBytes(r[0].blob.size)}.`,
  },
  {
    id: 'image-resize', name: 'Resize Image', icon: 'resize', category: 'Resize', kind: 'image', sizeAware: true,
    tagline: 'Resize by pixels, percent, cm, mm or inches — with an optional KB target.',
    accept: 'image/*', multiple: false,
    // When the unit changes, reset width/height to sensible values for that unit
    // (otherwise "800" left over from pixels becomes 800 cm → a giant canvas).
    optionResets: {
      unit: {
        px: { width: 800, height: 600 }, percent: { width: 50, height: 50 },
        cm: { width: 10, height: 15 }, mm: { width: 100, height: 150 }, inch: { width: 4, height: 6 },
      },
    },
    options: [
      { key: 'unit', label: 'Unit', type: 'select', default: 'px', choices: [['px', 'Pixels'], ['percent', 'Percent'], ['cm', 'Centimeters'], ['mm', 'Millimeters'], ['inch', 'Inches']] },
      { key: 'width', label: 'Width', type: 'number', default: 800, min: 0.1, max: 20000, step: 'any' },
      { key: 'height', label: 'Height', type: 'number', default: 600, min: 0.1, max: 20000, step: 'any' },
      { key: 'keepAspect', label: 'Lock aspect ratio (use width)', type: 'checkbox', default: true },
      { key: 'dpi', label: 'DPI (for cm/mm/inch)', type: 'select', default: '300', choices: [['72', '72'], ['96', '96'], ['150', '150'], ['300', '300'], ['600', '600']], showIf: { key: 'unit', value: ['cm', 'mm', 'inch'] } },
      { key: 'targetKB', label: 'Target size (KB) — 0 = none', type: 'number', default: 0, min: 0, max: 20000 },
      fmtOpt,
    ],
    hint: 'Pick a unit, then set the size. cm/mm/inch use the DPI to compute pixels. Lock aspect to set width only.',
    process: ({ canvases, options }) => {
      const src = canvases[0]; const dpi = +options.dpi || 300; let w, h;
      const num = (v, fb) => { const n = parseFloat(v); return Number.isFinite(n) && n > 0 ? n : fb; };
      const toPx = (v) => options.unit === 'cm' ? mmToPx(v * 10, dpi) : options.unit === 'mm' ? mmToPx(v, dpi) : options.unit === 'inch' ? Math.round(v * dpi) : Math.round(v);
      if (options.unit === 'percent') { const p = num(options.width, 100) / 100; w = src.width * p; h = src.height * p; }
      else { w = toPx(num(options.width, 800)); h = options.keepAspect ? w * (src.height / src.width) : toPx(num(options.height, 600)); }
      // Safety clamp so an oversized value can never crash the canvas encoder.
      const MAX = 12000;
      w = Math.max(1, Math.min(MAX, Math.round(w)));
      h = Math.max(1, Math.min(MAX, Math.round(h)));
      return [{ canvas: resizeCanvas(src, w, h), mime: mimeOf(options), quality: 0.92, targetKB: +options.targetKB > 0 ? +options.targetKB : null }];
    },
    summary: (r) => `Resized · ${formatBytes(r[0].blob.size)}.`,
  },
  {
    id: 'image-crop', name: 'Crop Image', icon: 'crop', category: 'Edit', kind: 'image', interactiveCrop: true,
    tagline: 'Drag to crop — freehand or fixed aspect ratios.',
    accept: 'image/*', multiple: false,
    options: [
      { key: 'aspect', label: 'Aspect ratio', type: 'select', default: 'free', choices: [['free', 'Free'], ['1:1', 'Square 1:1'], ['4:3', '4:3'], ['3:4', '3:4'], ['16:9', '16:9'], ['3.5:4.5', 'Passport 3.5:4.5'], ['2:2', '2 × 2 in']] },
      fmtOpt,
    ],
    hint: 'Drag the box on the preview to choose the crop area. Pick an aspect ratio to lock its shape.',
    process: ({ canvases, options }) => {
      const src = canvases[0]; const c = options.crop || { x: 0, y: 0, w: 1, h: 1 };
      return [{ canvas: cropCanvas(src, c.x * src.width, c.y * src.height, c.w * src.width, c.h * src.height), mime: mimeOf(options), quality: 0.92 }];
    },
  },
  {
    id: 'passport-photo', name: 'Passport Photo', icon: 'form', category: 'ID Photos', kind: 'image', interactiveCrop: true, sizeAware: true,
    tagline: 'Perfect passport/visa photos with the right size & background.',
    accept: 'image/*', multiple: false,
    options: [
      { key: 'preset', label: 'Photo size', type: 'select', default: 'in35x45', choices: PASSPORT_PRESETS.map(([id, label]) => [id, label]) },
      { key: 'dpi', label: 'Print DPI', type: 'select', default: '300', choices: [['150', '150'], ['300', '300'], ['600', '600']] },
      { key: 'bg', label: 'Background', type: 'select', default: 'keep', choices: [['keep', 'Keep original'], ['white', 'White'], ['red', 'Red'], ['blue', 'Light blue']] },
      { key: 'threshold', label: 'BG removal sensitivity', type: 'range', default: 32, min: 8, max: 90, step: 1, showIf: { key: 'bg', value: 'white' } },
      { key: 'targetKB', label: 'Max file size (KB) — 0 = none', type: 'number', default: 0, min: 0, max: 5000 },
    ],
    hint: 'Frame your face in the crop box. Choose a size preset; optionally swap a plain background to white/red/blue.',
    process: ({ canvases, options }) => {
      const src = canvases[0]; const c = options.crop || { x: 0, y: 0, w: 1, h: 1 };
      let work = cropCanvas(src, c.x * src.width, c.y * src.height, c.w * src.width, c.h * src.height);
      const p = PASSPORT_PRESETS.find(([id]) => id === options.preset) || PASSPORT_PRESETS[0];
      const dpi = +options.dpi;
      if (options.bg !== 'keep') {
        work = removeBackgroundCanvas(work, { threshold: +options.threshold || 32 });
        const color = options.bg === 'red' ? '#c0392b' : options.bg === 'blue' ? '#aed6f1' : '#ffffff';
        work = flattenOnColor(work, color);
      }
      const out = fitToSize(work, mmToPx(p[2], dpi), mmToPx(p[3], dpi));
      return [{ canvas: out, mime: JPEG, quality: 0.95, targetKB: +options.targetKB > 0 ? +options.targetKB : null, name: `passport-${p[0]}.jpg` }];
    },
    summary: (r) => `Passport photo ready · ${formatBytes(r[0].blob.size)}.`,
  },
  {
    id: 'form-photo', name: 'Form / Exam Photo', icon: 'form', category: 'ID Photos', kind: 'image', interactiveCrop: true, sizeAware: true,
    tagline: 'SSC, PAN, UPSC, IBPS, NEET photo & signature sizes under the KB limit.',
    accept: 'image/*', multiple: false,
    options: [
      { key: 'preset', label: 'Form requirement', type: 'select', default: 'ssc-photo', choices: FORM_PRESETS.map(([id, label]) => [id, label]) },
      { key: 'dpi', label: 'DPI', type: 'select', default: '300', choices: [['150', '150'], ['300', '300'], ['600', '600']] },
      { key: 'bg', label: 'Background', type: 'select', default: 'keep', choices: [['keep', 'Keep original'], ['white', 'White']] },
    ],
    hint: 'Pick your exam/form requirement — the tool crops, resizes and compresses to the official size and KB limit automatically.',
    process: ({ canvases, options }) => {
      const src = canvases[0]; const c = options.crop || { x: 0, y: 0, w: 1, h: 1 };
      let work = cropCanvas(src, c.x * src.width, c.y * src.height, c.w * src.width, c.h * src.height);
      const p = FORM_PRESETS.find(([id]) => id === options.preset) || FORM_PRESETS[0];
      if (options.bg === 'white') work = flattenOnColor(removeBackgroundCanvas(work, { threshold: 32 }), '#ffffff');
      const out = fitToSize(work, mmToPx(p[2], +options.dpi), mmToPx(p[3], +options.dpi));
      return [{ canvas: out, mime: JPEG, quality: 0.92, targetKB: p[4], name: `${p[0]}.jpg` }];
    },
    summary: (r) => `Form photo ready · ${formatBytes(r[0].blob.size)} (within limit).`,
  },
  {
    id: 'image-convert', name: 'Convert Format', icon: 'image', category: 'Convert', kind: 'image',
    tagline: 'Convert between JPG, PNG and WebP.',
    accept: 'image/*', multiple: true,
    options: [fmtOpt, { key: 'quality', label: 'Quality (JPG/WebP)', type: 'range', default: 0.92, min: 0.1, max: 1, step: 0.02 }],
    process: ({ canvases, options }) => canvases.map((canvas, i) => ({ canvas, mime: mimeOf(options), quality: +options.quality })),
  },
  {
    id: 'remove-bg', name: 'Remove Background', icon: 'redact', category: 'Edit', kind: 'image',
    tagline: 'AI cut-out of any subject — people, products & logos — with clean edges.',
    accept: 'image/*', multiple: false,
    options: [
      { key: 'mode', label: 'Engine', type: 'select', default: 'ai', choices: [['ai', 'AI — works on any photo'], ['quick', 'Quick — solid backgrounds (offline)']] },
      { key: 'threshold', label: 'Sensitivity', type: 'range', default: 42, min: 8, max: 160, step: 1, showIf: { key: 'mode', value: 'quick' } },
      { key: 'feather', label: 'Edge softness', type: 'range', default: 2, min: 0, max: 6, step: 1, showIf: { key: 'mode', value: 'quick' } },
      { key: 'bg', label: 'Replace with', type: 'select', default: 'transparent', choices: [['transparent', 'Transparent (PNG)'], ['white', 'White'], ['red', 'Red'], ['blue', 'Light blue']] },
    ],
    hint: 'AI mode runs a neural network on your device (the photo never uploads). The model downloads once, then is cached. Quick mode is instant & fully offline for plain backgrounds.',
    process: async ({ canvases, options, onProgress }) => {
      let out;
      if (options.mode === 'quick') {
        out = removeBackgroundCanvas(canvases[0], { threshold: +options.threshold, feather: +options.feather });
      } else {
        try {
          out = await aiRemoveBackground(canvases[0], onProgress);
        } catch (e) {
          // Graceful offline fallback if the AI model can't be fetched.
          out = removeBackgroundCanvas(canvases[0], { threshold: 42, feather: 2 });
        }
      }
      if (options.bg === 'transparent') return [{ canvas: out, mime: PNG, name: 'no-bg.png' }];
      const color = options.bg === 'red' ? '#c0392b' : options.bg === 'blue' ? '#aed6f1' : '#ffffff';
      return [{ canvas: flattenOnColor(out, color), mime: JPEG, quality: 0.95, name: 'new-bg.jpg' }];
    },
  },
  {
    id: 'image-rotate', name: 'Rotate & Flip', icon: 'rotate', category: 'Edit', kind: 'image',
    tagline: 'Rotate by any angle and flip horizontally/vertically.',
    accept: 'image/*', multiple: false,
    options: [
      { key: 'angle', label: 'Rotation', type: 'select', default: '90', choices: [['0', 'None'], ['90', '90° clockwise'], ['180', '180°'], ['270', '90° counter-clockwise']] },
      { key: 'flipH', label: 'Flip horizontal', type: 'checkbox', default: false },
      { key: 'flipV', label: 'Flip vertical', type: 'checkbox', default: false },
      fmtOpt,
    ],
    process: ({ canvases, options }) => {
      let out = canvases[0];
      if (+options.angle) out = rotateCanvas(out, +options.angle);
      if (options.flipH || options.flipV) out = flipCanvas(out, options.flipH, options.flipV);
      return [{ canvas: out, mime: mimeOf(options), quality: 0.92 }];
    },
  },
  {
    id: 'image-watermark', name: 'Watermark Image', icon: 'watermark', category: 'Edit', kind: 'image',
    tagline: 'Stamp text or a logo over your photo.',
    accept: 'image/*', multiple: false,
    options: [
      { key: 'type', label: 'Watermark type', type: 'select', default: 'text', choices: [['text', 'Text'], ['image', 'Image / logo']] },
      { key: 'text', label: 'Text', type: 'text', default: '© PaperKit', showIf: { key: 'type', value: 'text' } },
      { key: 'image', label: 'Logo image', type: 'imagefile', default: '', showIf: { key: 'type', value: 'image' } },
      { key: 'color', label: 'Text color', type: 'color', default: '#ffffff', showIf: { key: 'type', value: 'text' } },
      { key: 'size', label: 'Text size', type: 'range', default: 48, min: 12, max: 200, step: 2, showIf: { key: 'type', value: 'text' } },
      { key: 'scale', label: 'Logo size', type: 'range', default: 0.3, min: 0.05, max: 1, step: 0.05, showIf: { key: 'type', value: 'image' } },
      { key: 'opacity', label: 'Opacity', type: 'range', default: 0.35, min: 0.05, max: 1, step: 0.05 },
      { key: 'rotation', label: 'Rotation', type: 'range', default: -30, min: -90, max: 90, step: 5 },
      { key: 'position', label: 'Position', type: 'select', default: 'center', choices: [['center', 'Center'], ['top-left', 'Top left'], ['top-right', 'Top right'], ['bottom-left', 'Bottom left'], ['bottom-right', 'Bottom right']] },
      { key: 'tile', label: 'Repeat across image', type: 'checkbox', default: false },
      fmtOpt,
    ],
    process: async ({ canvases, options }) => {
      const image = options.type === 'image' ? await dataUrlToCanvas(options.image) : null;
      return [{ canvas: watermarkCanvas(canvases[0], { text: options.text, image, opacity: +options.opacity, size: +options.size, color: options.color, rotation: +options.rotation, position: options.position, tile: options.tile, scale: +options.scale }), mime: mimeOf(options), quality: 0.92 }];
    },
  },
  {
    id: 'add-text', name: 'Add Text / Name & DOB', icon: 'text', category: 'Edit', kind: 'image',
    tagline: 'Write a name, date or caption on a photo.',
    accept: 'image/*', multiple: false,
    options: [
      { key: 'text', label: 'Text', type: 'text', default: 'Name — 01/01/2000' },
      { key: 'size', label: 'Font size', type: 'range', default: 32, min: 10, max: 160, step: 2 },
      { key: 'color', label: 'Text color', type: 'color', default: '#ffffff' },
      { key: 'x', label: 'Horizontal position', type: 'range', default: 0.5, min: 0, max: 1, step: 0.01 },
      { key: 'y', label: 'Vertical position', type: 'range', default: 0.92, min: 0, max: 1, step: 0.01 },
      { key: 'bold', label: 'Bold', type: 'checkbox', default: true },
      { key: 'bg', label: 'Background strip', type: 'checkbox', default: true },
      fmtOpt,
    ],
    process: ({ canvases, options }) => [{ canvas: addTextCanvas(canvases[0], { text: options.text, x: +options.x, y: +options.y, size: +options.size, color: options.color, bold: options.bold, bg: options.bg ? 'rgba(0,0,0,0.55)' : null }), mime: mimeOf(options), quality: 0.92 }],
  },
  {
    id: 'image-adjust', name: 'Adjust / Effects', icon: 'contrast', category: 'Effects', kind: 'image',
    tagline: 'Brightness, contrast, saturation, blur, grayscale & more.',
    accept: 'image/*', multiple: false,
    options: [
      { key: 'brightness', label: 'Brightness', type: 'range', default: 100, min: 0, max: 200, step: 1 },
      { key: 'contrast', label: 'Contrast', type: 'range', default: 100, min: 0, max: 200, step: 1 },
      { key: 'saturate', label: 'Saturation', type: 'range', default: 100, min: 0, max: 200, step: 1 },
      { key: 'grayscale', label: 'Grayscale', type: 'range', default: 0, min: 0, max: 100, step: 1 },
      { key: 'sepia', label: 'Sepia', type: 'range', default: 0, min: 0, max: 100, step: 1 },
      { key: 'blur', label: 'Blur (px)', type: 'range', default: 0, min: 0, max: 20, step: 0.5 },
      { key: 'invert', label: 'Invert colors', type: 'checkbox', default: false },
      fmtOpt,
    ],
    process: ({ canvases, options }) => {
      const f = `brightness(${options.brightness}%) contrast(${options.contrast}%) saturate(${options.saturate}%) grayscale(${options.grayscale}%) sepia(${options.sepia}%) blur(${options.blur}px)${options.invert ? ' invert(100%)' : ''}`;
      return [{ canvas: filterCanvas(canvases[0], f), mime: mimeOf(options), quality: 0.92 }];
    },
  },
  {
    id: 'pixelate', name: 'Pixelate / Censor', icon: 'grid', category: 'Effects', kind: 'image',
    tagline: 'Pixelate the whole image to hide details.',
    accept: 'image/*', multiple: false,
    options: [{ key: 'block', label: 'Block size', type: 'range', default: 12, min: 2, max: 60, step: 1 }, fmtOpt],
    process: ({ canvases, options }) => [{ canvas: pixelateCanvas(canvases[0], +options.block), mime: mimeOf(options), quality: 0.92 }],
  },
  {
    id: 'round-corners', name: 'Round Corners / Circle', icon: 'crop', category: 'Effects', kind: 'image',
    tagline: 'Round the corners or crop to a circle (PNG).',
    accept: 'image/*', multiple: false,
    options: [
      { key: 'shape', label: 'Shape', type: 'select', default: 'rounded', choices: [['rounded', 'Rounded corners'], ['circle', 'Circle']] },
      { key: 'radius', label: 'Corner radius', type: 'range', default: 40, min: 0, max: 300, step: 2, showIf: { key: 'shape', value: 'rounded' } },
    ],
    process: ({ canvases, options }) => [{ canvas: options.shape === 'circle' ? circleCropCanvas(canvases[0]) : roundCornersCanvas(canvases[0], +options.radius), mime: PNG, name: 'rounded.png' }],
  },
  {
    id: 'add-border', name: 'Add Border', icon: 'crop', category: 'Effects', kind: 'image',
    tagline: 'Frame your photo with a solid border.',
    accept: 'image/*', multiple: false,
    options: [
      { key: 'size', label: 'Border width (px)', type: 'range', default: 20, min: 1, max: 200, step: 1 },
      { key: 'color', label: 'Border color', type: 'color', default: '#ffffff' },
      fmtOpt,
    ],
    process: ({ canvases, options }) => [{ canvas: addBorderCanvas(canvases[0], +options.size, options.color), mime: mimeOf(options), quality: 0.92 }],
  },
  {
    id: 'merge-photo-signature', name: 'Merge Photo + Signature', icon: 'merge', category: 'Combine', kind: 'image',
    tagline: 'Stack a photo and signature into one image for forms.',
    accept: 'image/*', multiple: true, minFiles: 2,
    options: [
      { key: 'direction', label: 'Layout', type: 'select', default: 'vertical', choices: [['vertical', 'Vertical (photo above signature)'], ['horizontal', 'Horizontal (side by side)']] },
      { key: 'gap', label: 'Gap (px)', type: 'range', default: 10, min: 0, max: 100, step: 1 },
      { key: 'bg', label: 'Background', type: 'color', default: '#ffffff' },
      { key: 'targetKB', label: 'Max size (KB) — 0 = none', type: 'number', default: 0, min: 0, max: 5000 },
    ],
    hint: 'Add the photo first, then the signature. They are joined into a single image.',
    process: ({ canvases, options }) => [{ canvas: joinCanvases(canvases, options.direction, +options.gap, options.bg), mime: JPEG, quality: 0.92, targetKB: +options.targetKB > 0 ? +options.targetKB : null, name: 'photo-signature.jpg' }],
  },
  {
    id: 'join-images', name: 'Join Images', icon: 'merge', category: 'Combine', kind: 'image',
    tagline: 'Combine several images into one (collage strip).',
    accept: 'image/*', multiple: true, minFiles: 2,
    options: [
      { key: 'direction', label: 'Layout', type: 'select', default: 'vertical', choices: [['vertical', 'Vertical'], ['horizontal', 'Horizontal']] },
      { key: 'gap', label: 'Gap (px)', type: 'range', default: 8, min: 0, max: 100, step: 1 },
      { key: 'bg', label: 'Background', type: 'color', default: '#ffffff' },
      fmtOpt,
    ],
    process: ({ canvases, options }) => [{ canvas: joinCanvases(canvases, options.direction, +options.gap, options.bg), mime: mimeOf(options), quality: 0.92, name: 'joined.jpg' }],
  },
  {
    id: 'split-image', name: 'Split Image (Grid)', icon: 'split', category: 'Combine', kind: 'image',
    tagline: 'Cut an image into a grid of tiles (e.g. Instagram grid).',
    accept: 'image/*', multiple: false,
    options: [
      { key: 'cols', label: 'Columns', type: 'number', default: 3, min: 1, max: 10 },
      { key: 'rows', label: 'Rows', type: 'number', default: 3, min: 1, max: 10 },
      fmtOpt,
    ],
    process: ({ canvases, options }) => {
      const src = canvases[0]; const cols = Math.max(1, +options.cols), rows = Math.max(1, +options.rows);
      const out = []; const tw = src.width / cols, th = src.height / rows;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
        out.push({ canvas: cropCanvas(src, c * tw, r * th, tw, th), mime: mimeOf(options), quality: 0.92, name: `tile-${r + 1}-${c + 1}.${mimeExt(mimeOf(options))}` });
      return out;
    },
    summary: (r) => `${r.length} tiles created.`,
  },
  {
    id: 'image-to-pdf', name: 'Image → PDF', icon: 'file', category: 'Convert', kind: 'image', livePreview: true,
    tagline: 'Turn photos into a single PDF document.',
    accept: 'image/*', multiple: true,
    options: [
      { key: 'pageSize', label: 'Page size', type: 'select', default: 'fit', choices: [['fit', 'Fit to image'], ['a4', 'A4 with margins']] },
      { key: 'targetKB', label: 'Max PDF size (KB) — 0 = none', type: 'number', default: 0, min: 0, max: 20000 },
    ],
    async run({ files, options, onProgress }) {
      const { PDFDocument } = await import('pdf-lib');
      const out = await PDFDocument.create();
      for (let i = 0; i < files.length; i++) {
        onProgress?.(i / files.length, `Placing ${files[i].name}…`);
        const canvas = await loadCanvas(files[i]);
        const jpeg = await encode(canvas, JPEG, 0.9);
        const img = await out.embedJpg(new Uint8Array(await jpeg.arrayBuffer()));
        if (options.pageSize === 'a4') {
          const landscape = img.width > img.height;
          const pw = landscape ? 841.89 : 595.28, ph = landscape ? 595.28 : 841.89, m = 28;
          const s = Math.min((pw - m * 2) / img.width, (ph - m * 2) / img.height);
          const page = out.addPage([pw, ph]);
          page.drawImage(img, { x: (pw - img.width * s) / 2, y: (ph - img.height * s) / 2, width: img.width * s, height: img.height * s });
        } else {
          const page = out.addPage([img.width, img.height]);
          page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
        }
      }
      let bytes = await out.save();
      if (+options.targetKB > 0 && bytes.length > +options.targetKB * 1024) {
        // Re-encode pages at lower quality to approach the target.
        const doc2 = await PDFDocument.create();
        for (let i = 0; i < files.length; i++) {
          const canvas = await loadCanvas(files[i]);
          const jpeg = await encode(canvas, JPEG, 0.5);
          const img = await doc2.embedJpg(new Uint8Array(await jpeg.arrayBuffer()));
          const page = doc2.addPage([img.width, img.height]);
          page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
        }
        bytes = await doc2.save();
      }
      return { results: [{ blob: new Blob([bytes], { type: 'application/pdf' }), name: 'images.pdf', mime: 'application/pdf' }], summary: `${files.length} image${files.length > 1 ? 's' : ''} → PDF · ${formatBytes(bytes.length)}.` };
    },
  },
  {
    id: 'image-to-text', name: 'Image → Text (OCR)', icon: 'scan', category: 'Convert', kind: 'image',
    tagline: 'Extract text from a photo (English / Hindi), on-device.',
    accept: 'image/*', multiple: false,
    options: [{ key: 'lang', label: 'Language', type: 'select', default: 'eng', choices: [['eng', 'English'], ['hin', 'Hindi'], ['eng+hin', 'English + Hindi']] }],
    async run({ files, options, onProgress }) {
      const { createWorker } = await import('tesseract.js');
      const canvas = await loadCanvas(files[0]);
      const worker = await createWorker(options.lang, 1, {
        workerPath: '/vendor/worker.min.js', corePath: '/vendor/tess-core', langPath: '/vendor/tessdata', gzip: true,
        logger: (m) => { if (m.status === 'recognizing text') onProgress?.(m.progress, `Recognizing… ${Math.round(m.progress * 100)}%`); },
      });
      const { data } = await worker.recognize(canvas);
      await worker.terminate();
      const text = (data.text || '').trim();
      return { results: [{ blob: new Blob([text], { type: 'text/plain;charset=utf-8' }), name: `${baseName(files[0].name)}.txt`, mime: 'text/plain' }], summary: `Extracted ${text.length} characters.` };
    },
  },
  {
    id: 'dpi-convert', name: 'Change DPI', icon: 'optimize', category: 'Resize', kind: 'image', sizeAware: true,
    tagline: 'Resample an image to 72 / 150 / 300 / 600 DPI.',
    accept: 'image/*', multiple: false,
    options: [
      { key: 'dpi', label: 'Target DPI', type: 'select', default: '300', choices: [['72', '72 (screen)'], ['96', '96'], ['150', '150'], ['300', '300 (print)'], ['600', '600 (fine print)']] },
      { key: 'base', label: 'Assume current DPI', type: 'select', default: '96', choices: [['72', '72'], ['96', '96'], ['150', '150'], ['300', '300']] },
      fmtOpt,
    ],
    hint: 'Resamples pixels so the image prints at the chosen DPI at the same physical size.',
    process: ({ canvases, options }) => {
      const src = canvases[0]; const factor = +options.dpi / +options.base;
      return [{ canvas: resizeCanvas(src, src.width * factor, src.height * factor), mime: mimeOf(options), quality: 0.95 }];
    },
  },
  {
    id: 'increase-kb', name: 'Increase Size (KB)', icon: 'optimize', category: 'Compress', kind: 'image', sizeAware: true,
    tagline: 'Grow a file to meet a minimum KB requirement.',
    accept: 'image/*', multiple: false,
    options: [
      { key: 'targetKB', label: 'Minimum size (KB)', type: 'number', default: 100, min: 1, max: 10000 },
      fmtOpt,
    ],
    hint: 'Some portals require a minimum file size. This upscales/raises quality until the file is at least the target.',
    async process({ canvases, options }) {
      const src = canvases[0]; const target = +options.targetKB * 1024; const mime = mimeOf(options);
      let scale = 1, work = src, blob = await encode(work, mime, 0.98);
      for (let i = 0; i < 8 && blob.size < target; i++) {
        scale *= 1.3; work = resizeCanvas(src, src.width * scale, src.height * scale);
        blob = await encode(work, mime, 0.98);
      }
      return [{ canvas: work, mime, quality: 0.98, name: `increased.${mimeExt(mime)}` }];
    },
    summary: (r) => `Increased to ${formatBytes(r[0].blob.size)}.`,
  },
];
