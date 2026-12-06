import { CORE_TOOLS } from './tools';
import { MORE_TOOLS } from './tools-more';
import { ADVANCED_TOOLS } from './tools-advanced';
import { OFFICE_TOOLS } from './tools-office';
import { SHEET_TOOLS } from './tools-sheets';
import { FORM_TOOLS } from './tools-forms';
import { IMAGE_TOOLS } from './tools-image';
import { DAILY_TOOLS, DAILY_CATEGORIES } from './tools-daily';

export const PDF_TOOLS = [...CORE_TOOLS, ...MORE_TOOLS, ...ADVANCED_TOOLS, ...OFFICE_TOOLS, ...SHEET_TOOLS, ...FORM_TOOLS].map((t) => ({ ...t, kind: t.kind || 'pdf' }));
export { DAILY_TOOLS, DAILY_CATEGORIES };
export const TOOLS = [...PDF_TOOLS, ...IMAGE_TOOLS, ...DAILY_TOOLS];
export const CATEGORIES = ['Organize', 'Convert', 'Optimize', 'Edit', 'Security', 'Business', 'Analyze'];
export const IMAGE_CATEGORIES = ['Resize', 'Compress', 'ID Photos', 'Convert', 'Edit', 'Effects', 'Combine'];
export const getTool = (id) => TOOLS.find((t) => t.id === id);
