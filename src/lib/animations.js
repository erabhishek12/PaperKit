// Maps every tool to its own themed Lottie animation, plus the three global
// state animations supplied by the user (process / success / failed).
// All files live in public/animations and are bundled into the APK → offline.

export const STATE_ANIM = {
  process: '/animations/process.json',
  success: '/animations/success.json',
  failed: '/animations/failed.json',
  coffee: '/animations/coffee.json',
};

// Per-tool overrides (each tool gets a distinct, relevant animation).
const TOOL_ANIM = {
  // PDF — organize
  merge: 'merge', split: 'split', extract: 'split', 'delete-pages': 'split',
  reorder: 'organize', rotate: 'rotate', 'reverse-pages': 'organize', interleave: 'organize',
  nup: 'grid', booklet: 'grid', overlay: 'merge', 'add-blank': 'edit',
  // PDF — convert
  'images-to-pdf': 'convert', 'pdf-to-images': 'convert', 'text-to-pdf': 'convert',
  'pdf-to-word': 'convert', 'word-to-pdf': 'convert', 'excel-to-pdf': 'convert',
  'pdf-to-excel': 'convert', 'html-to-pdf': 'convert',
  // PDF — text / scan
  'extract-text': 'scan', ocr: 'scan',
  // PDF — optimize
  compress: 'compress', optimize: 'compress', linearize: 'compress',
  // PDF — edit
  'page-numbers': 'edit', watermark: 'watermark', metadata: 'edit',
  'header-footer': 'edit', crop: 'crop', grayscale: 'image', flatten: 'grid',
  'remove-blank': 'split', repair: 'edit', 'resize-pages': 'resize',
  'extract-images': 'image', 'make-fillable': 'edit', sign: 'sign',
  // PDF — security
  protect: 'protect', unlock: 'unlock', sanitize: 'protect', redact: 'protect',
  // PDF — business / analyze
  invoice: 'business', quote: 'business', receipt: 'business',
  'pdfa-info': 'analyze', compare: 'analyze', 'read-pdf': 'analyze',
  // Image suite
  'image-compress': 'compress', 'increase-kb': 'compress',
  'image-resize': 'resize', 'dpi-convert': 'resize', 'add-border': 'resize',
  'image-crop': 'crop', 'passport-photo': 'crop', 'form-photo': 'crop', 'round-corners': 'crop',
  'image-convert': 'convert', 'image-to-pdf': 'convert',
  'remove-bg': 'image', 'image-adjust': 'image', pixelate: 'image',
  'image-rotate': 'rotate', 'image-watermark': 'watermark', 'add-text': 'edit',
  'merge-photo-signature': 'merge', 'join-images': 'merge', 'split-image': 'grid',
  'image-to-text': 'scan',
  // Daily tools
  'emi-calculator': 'business', 'sip-calculator': 'business', 'gst-calculator': 'business',
  'discount-calculator': 'business', 'tip-split': 'business', 'fuel-cost': 'business',
  'electricity-bill': 'business', 'salary-calculator': 'business',
  'percentage-calculator': 'analyze', 'age-calculator': 'analyze', 'gpa-calculator': 'analyze',
  'bmi-calculator': 'image', 'calorie-calculator': 'image',
  'unit-converter': 'convert', 'temperature-converter': 'convert', 'number-to-words': 'convert', 'roman-converter': 'convert',
  'date-difference': 'organize', 'countdown-timer': 'rotate', 'stopwatch': 'rotate', 'world-clock': 'organize',
  'qr-generator': 'grid', 'password-generator': 'protect', 'random-picker': 'grid',
  'word-counter': 'edit', 'case-converter': 'edit',
  'quick-notes': 'edit', 'todo-list': 'organize', 'shopping-list': 'organize', 'expense-tracker': 'business',
};

// Category fallbacks (used if a tool id isn't listed above).
const CATEGORY_ANIM = {
  Organize: 'organize', Convert: 'convert', Optimize: 'compress', Edit: 'edit',
  Security: 'protect', Business: 'business', Analyze: 'analyze',
  Resize: 'resize', Compress: 'compress', 'ID Photos': 'crop', Convert_: 'convert',
  Effects: 'image', Combine: 'grid',
  Money: 'business', Calculators: 'analyze', Health: 'image', Converters: 'convert',
  'Date & Time': 'organize', Generators: 'edit', Text: 'edit', Productivity: 'organize',
};

export function toolAnimName(tool) {
  if (!tool) return 'edit';
  return TOOL_ANIM[tool.id] || CATEGORY_ANIM[tool.category] || (tool.kind === 'image' ? 'image' : 'edit');
}
export const toolAnimSrc = (tool) => `/animations/tools/${toolAnimName(tool)}.json`;
