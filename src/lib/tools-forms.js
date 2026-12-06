// Fillable form builder + standalone reader.
import { rgb } from 'pdf-lib';
import { loadPdfLib, toResult } from './tools';
import { baseName } from './ranges';

export const FORM_TOOLS = [
  {
    id: 'make-fillable', name: 'Make Fillable (Forms)', icon: 'form', category: 'Edit',
    tagline: 'Add text fields, checkboxes and dropdowns to any PDF.',
    accept: '.pdf,application/pdf', multiple: false,
    options: [
      { key: 'fields', label: 'Form fields', type: 'formfields', default: [] },
    ],
    hint: 'Tap the page to place fields. The output is a real AcroForm — fillable in any PDF viewer. Use Flatten afterwards to lock answers in.',
    async run({ files, options, onProgress }) {
      const fields = options.fields || [];
      if (!fields.length) throw new Error('Place at least one field on the page first.');
      onProgress(0.3, 'Building form…');
      const doc = await loadPdfLib(files[0]);
      const form = doc.getForm();
      const used = new Set();
      const unique = (n) => { let name = n || 'field'; let i = 1; while (used.has(name)) name = `${n}_${i++}`; used.add(name); return name; };
      const border = { borderWidth: 1, borderColor: rgb(0.55, 0.55, 0.65) };
      fields.forEach((f, idx) => {
        const page = doc.getPage(Math.min(f.page, doc.getPageCount()) - 1);
        const rect = { x: f.x, y: f.y, width: f.w, height: f.h, ...border };
        const name = unique(f.name || `field_${idx + 1}`);
        if (f.type === 'checkbox') {
          form.createCheckBox(name).addToPage(page, rect);
        } else if (f.type === 'dropdown') {
          const dd = form.createDropdown(name);
          const choices = String(f.choices || '').split(',').map((s) => s.trim()).filter(Boolean);
          dd.addOptions(choices.length ? choices : ['Option 1', 'Option 2']);
          dd.addToPage(page, rect);
        } else {
          const tf = form.createTextField(name);
          tf.addToPage(page, rect);
        }
      });
      form.updateFieldAppearances();
      return { results: [await toResult(doc, `${baseName(files[0].name)}-fillable.pdf`)], summary: `${fields.length} fillable field${fields.length > 1 ? 's' : ''} added. Open in any PDF viewer to fill it.` };
    },
  },
  {
    id: 'read-pdf', name: 'PDF Reader', icon: 'eye', category: 'Analyze',
    tagline: 'Read any PDF with page navigation and zoom — no upload.',
    accept: '.pdf,application/pdf', multiple: false,
    viewer: true,
    options: [],
    async run() { return { results: [], summary: '' }; },
  },
];
