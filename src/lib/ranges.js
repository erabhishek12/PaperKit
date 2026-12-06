// "1-3,5,8-10" -> groups of 0-based page indices, validated against pageCount.
export function parseRangeGroups(text, pageCount) {
  const trimmed = String(text || '').trim();
  if (!trimmed) throw new Error('Enter a page range, for example 1-3,5.');
  const groups = [];
  for (const part of trimmed.split(',')) {
    const seg = part.trim();
    if (!seg) continue;
    const m = seg.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!m) throw new Error(`"${seg}" is not a valid range. Use numbers like 2 or 2-5.`);
    const start = parseInt(m[1], 10);
    const end = m[2] ? parseInt(m[2], 10) : start;
    if (start < 1 || end < start || end > pageCount) {
      throw new Error(`Range "${seg}" is outside this document (1–${pageCount}).`);
    }
    const group = [];
    for (let i = start; i <= end; i++) group.push(i - 1);
    groups.push(group);
  }
  if (!groups.length) throw new Error('Enter at least one page range.');
  return groups;
}

export function flattenGroups(groups) {
  return [...new Set(groups.flat())];
}

export function formatBytes(n) {
  if (n == null) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function baseName(name) {
  return String(name || 'document').replace(/\.[^.]+$/, '');
}
