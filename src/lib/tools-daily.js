// PaperKit Daily Tools — a section of everyday utilities (calculators, money,
// converters, generators, text, date/time, productivity). 100% on-device.
// Each tool defines `fields` + a pure `compute(inputs)` returning a live result,
// or a `component` key for an interactive widget. No file uploads required.

const num = (v, d = 0) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
const fmt = (n, dp = 2) => Number.isFinite(n) ? n.toLocaleString('en-IN', { maximumFractionDigits: dp, minimumFractionDigits: 0 }) : '—';
const money = (n) => '₹' + fmt(n, 2);
const R = (label, value) => ({ label, value });

// ---------- money ----------
const emi = {
  id: 'emi-calculator', name: 'EMI Calculator', icon: 'emi', category: 'Money', kind: 'daily',
  tagline: 'Loan EMI, total interest & payment.',
  fields: [
    { key: 'amount', label: 'Loan amount (₹)', type: 'number', default: 500000 },
    { key: 'rate', label: 'Interest rate (% / year)', type: 'number', default: 9, step: 0.1 },
    { key: 'years', label: 'Tenure (years)', type: 'number', default: 5 },
  ],
  compute: ({ amount, rate, years }) => {
    const P = num(amount), r = num(rate) / 1200, n = num(years) * 12;
    if (P <= 0 || n <= 0) return { headline: 'Enter loan details', rows: [] };
    const e = r === 0 ? P / n : P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
    const total = e * n, interest = total - P;
    return { headline: money(e) + ' / month', rows: [R('Principal', money(P)), R('Total interest', money(interest)), R('Total payment', money(total)), R('Months', fmt(n, 0))], copy: fmt(e, 2) };
  },
};
const sip = {
  id: 'sip-calculator', name: 'SIP Calculator', icon: 'sip', category: 'Money', kind: 'daily',
  tagline: 'Mutual-fund SIP future value.',
  fields: [
    { key: 'monthly', label: 'Monthly investment (₹)', type: 'number', default: 5000 },
    { key: 'rate', label: 'Expected return (% / year)', type: 'number', default: 12, step: 0.1 },
    { key: 'years', label: 'Duration (years)', type: 'number', default: 10 },
  ],
  compute: ({ monthly, rate, years }) => {
    const P = num(monthly), i = num(rate) / 1200, n = num(years) * 12;
    if (P <= 0 || n <= 0) return { headline: 'Enter SIP details', rows: [] };
    const fv = i === 0 ? P * n : P * ((Math.pow(1 + i, n) - 1) / i) * (1 + i);
    const invested = P * n;
    return { headline: money(fv), rows: [R('Invested', money(invested)), R('Estimated gains', money(fv - invested)), R('Months', fmt(n, 0))], copy: fmt(fv, 2) };
  },
};
const gst = {
  id: 'gst-calculator', name: 'GST Calculator', icon: 'gst', category: 'Money', kind: 'daily',
  tagline: 'Add or remove GST from a price.',
  fields: [
    { key: 'amount', label: 'Amount (₹)', type: 'number', default: 1000 },
    { key: 'rate', label: 'GST rate (%)', type: 'select', default: '18', choices: [['5', '5%'], ['12', '12%'], ['18', '18%'], ['28', '28%']] },
    { key: 'mode', label: 'Mode', type: 'select', default: 'add', choices: [['add', 'Add GST (exclusive)'], ['remove', 'Remove GST (inclusive)']] },
  ],
  compute: ({ amount, rate, mode }) => {
    const A = num(amount), r = num(rate) / 100;
    if (A <= 0) return { headline: 'Enter an amount', rows: [] };
    if (mode === 'add') { const g = A * r; return { headline: money(A + g), rows: [R('Base', money(A)), R('GST', money(g)), R('Total', money(A + g))] }; }
    const base = A / (1 + r); return { headline: money(base), rows: [R('Base (pre-GST)', money(base)), R('GST component', money(A - base)), R('Inclusive total', money(A))] };
  },
};
const discount = {
  id: 'discount-calculator', name: 'Discount Calculator', icon: 'discount', category: 'Money', kind: 'daily',
  tagline: 'Sale price & how much you save.',
  fields: [
    { key: 'price', label: 'Original price (₹)', type: 'number', default: 2499 },
    { key: 'off', label: 'Discount (%)', type: 'number', default: 30 },
    { key: 'extra', label: 'Extra coupon (%)', type: 'number', default: 0 },
  ],
  compute: ({ price, off, extra }) => {
    const P = num(price); let p = P * (1 - num(off) / 100); p = p * (1 - num(extra) / 100);
    if (P <= 0) return { headline: 'Enter a price', rows: [] };
    return { headline: money(p), rows: [R('You save', money(P - p)), R('Effective discount', fmt((1 - p / P) * 100, 1) + '%'), R('Original', money(P))], copy: fmt(p, 2) };
  },
};
const tip = {
  id: 'tip-split', name: 'Tip & Bill Split', icon: 'tip', category: 'Money', kind: 'daily',
  tagline: 'Tip amount and per-person share.',
  fields: [
    { key: 'bill', label: 'Bill amount (₹)', type: 'number', default: 1200 },
    { key: 'tip', label: 'Tip (%)', type: 'number', default: 10 },
    { key: 'people', label: 'Split between', type: 'number', default: 4 },
  ],
  compute: ({ bill, tip, people }) => {
    const B = num(bill), t = B * num(tip) / 100, total = B + t, n = Math.max(1, num(people, 1));
    if (B <= 0) return { headline: 'Enter the bill', rows: [] };
    return { headline: money(total / n) + ' / person', rows: [R('Tip', money(t)), R('Total with tip', money(total)), R('People', fmt(n, 0))], copy: fmt(total / n, 2) };
  },
};
const fuel = {
  id: 'fuel-cost', name: 'Fuel Cost', icon: 'fuel', category: 'Money', kind: 'daily',
  tagline: 'Trip fuel cost from distance & mileage.',
  fields: [
    { key: 'distance', label: 'Distance (km)', type: 'number', default: 250 },
    { key: 'mileage', label: 'Mileage (km / litre)', type: 'number', default: 18 },
    { key: 'price', label: 'Fuel price (₹ / litre)', type: 'number', default: 104 },
  ],
  compute: ({ distance, mileage, price }) => {
    const d = num(distance), m = num(mileage, 1), p = num(price);
    if (d <= 0 || m <= 0) return { headline: 'Enter trip details', rows: [] };
    const litres = d / m;
    return { headline: money(litres * p), rows: [R('Fuel needed', fmt(litres, 2) + ' L'), R('Cost per km', money((litres * p) / d)), R('Distance', fmt(d, 0) + ' km')], copy: fmt(litres * p, 2) };
  },
};
const electricity = {
  id: 'electricity-bill', name: 'Electricity Bill', icon: 'bolt', category: 'Money', kind: 'daily',
  tagline: 'Estimate your power bill from units.',
  fields: [
    { key: 'units', label: 'Units consumed (kWh)', type: 'number', default: 220 },
    { key: 'rate', label: 'Rate (₹ / unit)', type: 'number', default: 7.5, step: 0.1 },
    { key: 'fixed', label: 'Fixed charge (₹)', type: 'number', default: 80 },
  ],
  compute: ({ units, rate, fixed }) => {
    const u = num(units), energy = u * num(rate), total = energy + num(fixed);
    if (u < 0) return { headline: 'Enter units', rows: [] };
    return { headline: money(total), rows: [R('Energy charge', money(energy)), R('Fixed charge', money(num(fixed))), R('Units', fmt(u, 0) + ' kWh')], copy: fmt(total, 2) };
  },
};
const salary = {
  id: 'salary-calculator', name: 'Salary Converter', icon: 'salary', category: 'Money', kind: 'daily',
  tagline: 'Hourly ↔ monthly ↔ yearly salary.',
  fields: [
    { key: 'amount', label: 'Amount (₹)', type: 'number', default: 30000 },
    { key: 'period', label: 'This amount is', type: 'select', default: 'month', choices: [['hour', 'Per hour'], ['day', 'Per day'], ['month', 'Per month'], ['year', 'Per year']] },
    { key: 'hours', label: 'Work hours / day', type: 'number', default: 8 },
    { key: 'days', label: 'Work days / week', type: 'number', default: 6 },
  ],
  compute: ({ amount, period, hours, days }) => {
    const A = num(amount), h = num(hours, 8), d = num(days, 6);
    if (A <= 0) return { headline: 'Enter an amount', rows: [] };
    const perHour = period === 'hour' ? A : period === 'day' ? A / h : period === 'month' ? A / (d * 4.33 * h) : A / (d * 52 * h);
    return { headline: money(perHour * h * d * 4.33) + ' / month', rows: [R('Per hour', money(perHour)), R('Per day', money(perHour * h)), R('Per week', money(perHour * h * d)), R('Per year', money(perHour * h * d * 52))] };
  },
};

// ---------- calculators ----------
const percentage = {
  id: 'percentage-calculator', name: 'Percentage Calculator', icon: 'percent', category: 'Calculators', kind: 'daily',
  tagline: 'Everyday percentage maths, three ways.',
  fields: [
    { key: 'mode', label: 'What to find', type: 'select', default: 'of', choices: [['of', 'X% of a number'], ['is', 'X is what % of Y'], ['change', '% increase / decrease']] },
    { key: 'a', label: 'X', type: 'number', default: 25 },
    { key: 'b', label: 'Y / number', type: 'number', default: 200 },
  ],
  compute: ({ mode, a, b }) => {
    const x = num(a), y = num(b);
    if (mode === 'of') return { headline: fmt(x * y / 100, 2), rows: [R(`${fmt(x)}% of ${fmt(y)}`, fmt(x * y / 100, 2))], copy: fmt(x * y / 100, 2) };
    if (mode === 'is') return y === 0 ? { headline: 'Y cannot be 0', rows: [] } : { headline: fmt(x / y * 100, 2) + '%', rows: [R(`${fmt(x)} of ${fmt(y)}`, fmt(x / y * 100, 2) + '%')], copy: fmt(x / y * 100, 2) };
    return x === 0 ? { headline: 'X cannot be 0', rows: [] } : { headline: fmt((y - x) / x * 100, 2) + '%', rows: [R('From → To', `${fmt(x)} → ${fmt(y)}`), R('Change', fmt(y - x, 2)), R('Direction', y >= x ? 'Increase' : 'Decrease')] };
  },
};
const age = {
  id: 'age-calculator', name: 'Age Calculator', icon: 'age', category: 'Calculators', kind: 'daily',
  tagline: 'Exact age & days to next birthday.',
  fields: [
    { key: 'dob', label: 'Date of birth', type: 'date', default: '2000-01-01' },
    { key: 'on', label: 'Age as of', type: 'date', default: new Date().toISOString().slice(0, 10) },
  ],
  compute: ({ dob, on }) => {
    const b = new Date(dob), t = new Date(on);
    if (isNaN(b) || isNaN(t) || t < b) return { headline: 'Pick valid dates', rows: [] };
    let y = t.getFullYear() - b.getFullYear(), m = t.getMonth() - b.getMonth(), d = t.getDate() - b.getDate();
    if (d < 0) { m--; d += new Date(t.getFullYear(), t.getMonth(), 0).getDate(); }
    if (m < 0) { y--; m += 12; }
    const days = Math.floor((t - b) / 86400000);
    let next = new Date(t.getFullYear(), b.getMonth(), b.getDate());
    if (next < t) next = new Date(t.getFullYear() + 1, b.getMonth(), b.getDate());
    const toNext = Math.ceil((next - t) / 86400000);
    return { headline: `${y} years, ${m} months, ${d} days`, rows: [R('Total days', fmt(days, 0)), R('Total weeks', fmt(Math.floor(days / 7), 0)), R('Next birthday in', toNext === 0 ? 'Today! 🎉' : fmt(toNext, 0) + ' days')], copy: `${y} years, ${m} months, ${d} days` };
  },
};
const bmi = {
  id: 'bmi-calculator', name: 'BMI Calculator', icon: 'bmi', category: 'Health', kind: 'daily',
  tagline: 'Body-mass index & healthy range.',
  fields: [
    { key: 'weight', label: 'Weight (kg)', type: 'number', default: 68 },
    { key: 'height', label: 'Height (cm)', type: 'number', default: 170 },
  ],
  compute: ({ weight, height }) => {
    const w = num(weight), h = num(height) / 100;
    if (w <= 0 || h <= 0) return { headline: 'Enter weight & height', rows: [] };
    const v = w / (h * h);
    const cat = v < 18.5 ? 'Underweight' : v < 25 ? 'Normal ✓' : v < 30 ? 'Overweight' : 'Obese';
    return { headline: fmt(v, 1) + ' — ' + cat, rows: [R('Healthy BMI range', '18.5 – 24.9'), R('Healthy weight', `${fmt(18.5 * h * h, 1)} – ${fmt(24.9 * h * h, 1)} kg`)], copy: fmt(v, 1) };
  },
};
const calorie = {
  id: 'calorie-calculator', name: 'Calorie Needs', icon: 'calorie', category: 'Health', kind: 'daily',
  tagline: 'Daily calories (BMR + activity).',
  fields: [
    { key: 'sex', label: 'Sex', type: 'select', default: 'male', choices: [['male', 'Male'], ['female', 'Female']] },
    { key: 'age', label: 'Age (years)', type: 'number', default: 25 },
    { key: 'weight', label: 'Weight (kg)', type: 'number', default: 68 },
    { key: 'height', label: 'Height (cm)', type: 'number', default: 170 },
    { key: 'activity', label: 'Activity level', type: 'select', default: '1.375', choices: [['1.2', 'Sedentary'], ['1.375', 'Light exercise'], ['1.55', 'Moderate exercise'], ['1.725', 'Heavy exercise'], ['1.9', 'Athlete']] },
  ],
  compute: ({ sex, age, weight, height, activity }) => {
    const w = num(weight), h = num(height), a = num(age);
    if (w <= 0 || h <= 0 || a <= 0) return { headline: 'Enter your details', rows: [] };
    const bmr = sex === 'male' ? 10 * w + 6.25 * h - 5 * a + 5 : 10 * w + 6.25 * h - 5 * a - 161;
    const tdee = bmr * num(activity, 1.2);
    return { headline: fmt(tdee, 0) + ' kcal / day', rows: [R('BMR (at rest)', fmt(bmr, 0) + ' kcal'), R('Maintain weight', fmt(tdee, 0) + ' kcal'), R('Mild loss (−0.25kg/wk)', fmt(tdee - 250, 0) + ' kcal'), R('Gain (+0.25kg/wk)', fmt(tdee + 250, 0) + ' kcal')] };
  },
};
const gpa = {
  id: 'gpa-calculator', name: 'GPA / Marks', icon: 'gpa', category: 'Calculators', kind: 'daily',
  tagline: 'Average marks → percentage & grade.',
  fields: [
    { key: 'marks', label: 'Marks (comma separated, out of 100)', type: 'text', default: '78, 85, 92, 69, 88', placeholder: 'e.g. 78, 85, 92' },
  ],
  compute: ({ marks }) => {
    const arr = String(marks).split(/[, ]+/).map((s) => parseFloat(s)).filter((n) => Number.isFinite(n));
    if (!arr.length) return { headline: 'Enter marks', rows: [] };
    const avg = arr.reduce((s, n) => s + n, 0) / arr.length;
    const grade = avg >= 90 ? 'A+' : avg >= 80 ? 'A' : avg >= 70 ? 'B' : avg >= 60 ? 'C' : avg >= 50 ? 'D' : avg >= 40 ? 'E' : 'F';
    return { headline: fmt(avg, 2) + '% — ' + grade, rows: [R('Subjects', fmt(arr.length, 0)), R('Total', fmt(arr.reduce((s, n) => s + n, 0), 0)), R('Highest', fmt(Math.max(...arr), 0)), R('Lowest', fmt(Math.min(...arr), 0))], copy: fmt(avg, 2) };
  },
};

// ---------- converters ----------
const UNITS = {
  Length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mile: 1609.344, yard: 0.9144, foot: 0.3048, inch: 0.0254 },
  Weight: { kg: 1, g: 0.001, mg: 0.000001, tonne: 1000, pound: 0.453592, ounce: 0.0283495 },
  Area: { 'sq m': 1, 'sq km': 1e6, 'sq cm': 0.0001, hectare: 10000, acre: 4046.86, 'sq ft': 0.092903, 'sq in': 0.00064516 },
  Volume: { litre: 1, ml: 0.001, 'cu m': 1000, gallon: 3.78541, quart: 0.946353, pint: 0.473176, cup: 0.24 },
  Speed: { 'km/h': 1, 'm/s': 3.6, mph: 1.60934, knot: 1.852 },
  Data: { byte: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776 },
};
export const UNIT_TABLES = UNITS;
const unitconv = {
  id: 'unit-converter', name: 'Unit Converter', icon: 'convert', category: 'Converters', kind: 'daily',
  tagline: 'Length, weight, area, volume, speed, data.',
  optionResets: {
    type: {
      Length: { from: 'km', to: 'mile' }, Weight: { from: 'kg', to: 'pound' },
      Area: { 'sq m': 'sq m', from: 'sq m', to: 'sq ft' }, Volume: { from: 'litre', to: 'gallon' },
      Speed: { from: 'km/h', to: 'mph' }, Data: { from: 'MB', to: 'GB' },
    },
  },
  fields: [
    { key: 'type', label: 'Quantity', type: 'select', default: 'Length', choices: Object.keys(UNITS).map((k) => [k, k]) },
    { key: 'value', label: 'Value', type: 'number', default: 1 },
    { key: 'from', label: 'From', type: 'unit', default: 'km' },
    { key: 'to', label: 'To', type: 'unit', default: 'mile' },
  ],
  compute: ({ type, value, from, to }) => {
    const v = num(value);
    if (type === 'Temperature') return null;
    const table = UNITS[type] || UNITS.Length;
    const f = table[from] ?? 1, t = table[to] ?? 1;
    const res = v * f / t;
    return { headline: `${fmt(v)} ${from} = ${fmt(res, 4)} ${to}`, rows: Object.entries(table).filter(([u]) => u !== from).slice(0, 6).map(([u, fac]) => R(u, fmt(v * f / fac, 4))), copy: fmt(res, 4) };
  },
};
const temperature = {
  id: 'temperature-converter', name: 'Temperature', icon: 'temp', category: 'Converters', kind: 'daily',
  tagline: 'Celsius ↔ Fahrenheit ↔ Kelvin.',
  fields: [
    { key: 'value', label: 'Temperature', type: 'number', default: 30 },
    { key: 'from', label: 'From', type: 'select', default: 'C', choices: [['C', 'Celsius (°C)'], ['F', 'Fahrenheit (°F)'], ['K', 'Kelvin (K)']] },
  ],
  compute: ({ value, from }) => {
    const v = num(value);
    const c = from === 'C' ? v : from === 'F' ? (v - 32) * 5 / 9 : v - 273.15;
    return { headline: `${fmt(c, 2)} °C`, rows: [R('Celsius', fmt(c, 2) + ' °C'), R('Fahrenheit', fmt(c * 9 / 5 + 32, 2) + ' °F'), R('Kelvin', fmt(c + 273.15, 2) + ' K')], copy: fmt(c, 2) };
  },
};
const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const two = (n) => n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
const three = (n) => (n >= 100 ? ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' : '') : '') + (n % 100 ? two(n % 100) : '');
function intlWords(n) {
  if (n === 0) return 'zero';
  const scales = ['', 'thousand', 'million', 'billion', 'trillion'];
  let parts = [], i = 0;
  while (n > 0) { const chunk = n % 1000; if (chunk) parts.unshift(three(chunk) + (scales[i] ? ' ' + scales[i] : '')); n = Math.floor(n / 1000); i++; }
  return parts.join(' ');
}
function indianWords(n) {
  if (n === 0) return 'zero';
  const crore = Math.floor(n / 10000000); n %= 10000000;
  const lakh = Math.floor(n / 100000); n %= 100000;
  const thousand = Math.floor(n / 1000); n %= 1000;
  const hundred = n;
  let out = [];
  if (crore) out.push(intlWords(crore) + ' crore');
  if (lakh) out.push(two(lakh) + ' lakh');
  if (thousand) out.push(two(thousand) + ' thousand');
  if (hundred) out.push(three(hundred));
  return out.join(' ');
}
const numwords = {
  id: 'number-to-words', name: 'Number to Words', icon: 'words', category: 'Converters', kind: 'daily',
  tagline: 'Amount in words — Indian & international.',
  fields: [
    { key: 'value', label: 'Number', type: 'number', default: 125000 },
    { key: 'system', label: 'System', type: 'select', default: 'indian', choices: [['indian', 'Indian (lakh / crore)'], ['intl', 'International (million)']] },
  ],
  compute: ({ value, system }) => {
    let n = Math.floor(Math.abs(num(value)));
    if (!Number.isFinite(n) || n > 999999999999) return { headline: 'Enter a number up to 999 billion', rows: [] };
    const words = system === 'indian' ? indianWords(n) : intlWords(n);
    const cap = words.charAt(0).toUpperCase() + words.slice(1);
    return { headline: cap, rows: [R('Indian', indianWords(n)), R('International', intlWords(n)), R('Rupees ( cheque )', cap + ' rupees only')], copy: cap };
  },
};
function toRoman(n) {
  const map = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = ''; for (const [v, s] of map) while (n >= v) { out += s; n -= v; } return out;
}
function fromRoman(s) {
  const map = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0; const up = s.toUpperCase().replace(/[^IVXLCDM]/g, '');
  for (let i = 0; i < up.length; i++) { const cur = map[up[i]], next = map[up[i + 1]]; total += next > cur ? -cur : cur; }
  return total;
}
const roman = {
  id: 'roman-converter', name: 'Roman Numerals', icon: 'roman', category: 'Converters', kind: 'daily',
  tagline: 'Number ↔ Roman numeral.',
  fields: [
    { key: 'mode', label: 'Convert', type: 'select', default: 'to', choices: [['to', 'Number → Roman'], ['from', 'Roman → Number']] },
    { key: 'value', label: 'Value', type: 'text', default: '2026', placeholder: 'e.g. 2026 or MMXXVI' },
  ],
  compute: ({ mode, value }) => {
    if (mode === 'to') { const n = Math.floor(num(value)); if (n < 1 || n > 3999) return { headline: 'Enter 1 – 3999', rows: [] }; const r = toRoman(n); return { headline: r, rows: [R('Number', fmt(n, 0)), R('Roman', r)], copy: r }; }
    const n = fromRoman(String(value)); if (!n) return { headline: 'Enter a Roman numeral', rows: [] };
    return { headline: fmt(n, 0), rows: [R('Roman', String(value).toUpperCase()), R('Number', fmt(n, 0)), R('Back to Roman', toRoman(n))], copy: String(n) };
  },
};

// ---------- date & time (compute) ----------
const datediff = {
  id: 'date-difference', name: 'Date Difference', icon: 'calendar', category: 'Date & Time', kind: 'daily',
  tagline: 'Days between dates, or add / subtract.',
  fields: [
    { key: 'mode', label: 'Operation', type: 'select', default: 'between', choices: [['between', 'Days between two dates'], ['add', 'Add days to a date'], ['sub', 'Subtract days from a date']] },
    { key: 'start', label: 'Start date', type: 'date', default: new Date().toISOString().slice(0, 10) },
    { key: 'end', label: 'End date', type: 'date', default: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10), showIf: { key: 'mode', value: 'between' } },
    { key: 'days', label: 'Number of days', type: 'number', default: 30, showIf: { key: 'mode', value: ['add', 'sub'] } },
  ],
  compute: ({ mode, start, end, days }) => {
    const s = new Date(start); if (isNaN(s)) return { headline: 'Pick a start date', rows: [] };
    if (mode === 'between') {
      const e = new Date(end); if (isNaN(e)) return { headline: 'Pick an end date', rows: [] };
      const d = Math.round((e - s) / 86400000);
      return { headline: fmt(Math.abs(d), 0) + ' days', rows: [R('Weeks', fmt(Math.abs(d) / 7, 1)), R('Direction', d >= 0 ? 'End is later' : 'End is earlier'), R('Start', s.toDateString()), R('End', e.toDateString())], copy: String(Math.abs(d)) };
    }
    const n = num(days) * (mode === 'sub' ? -1 : 1);
    const res = new Date(s.getTime() + n * 86400000);
    return { headline: res.toDateString(), rows: [R('Result date', res.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })), R('ISO', res.toISOString().slice(0, 10)), R('Day of week', res.toLocaleDateString('en-IN', { weekday: 'long' }))], copy: res.toISOString().slice(0, 10) };
  },
};

// ---------- generators ----------
const password = {
  id: 'password-generator', name: 'Password Generator', icon: 'lock', category: 'Generators', kind: 'daily',
  tagline: 'Strong random passwords, on-device.',
  fields: [
    { key: 'length', label: 'Length', type: 'range', default: 16, min: 6, max: 48 },
    { key: 'upper', label: 'Uppercase (A–Z)', type: 'checkbox', default: true },
    { key: 'lower', label: 'Lowercase (a–z)', type: 'checkbox', default: true },
    { key: 'digits', label: 'Digits (0–9)', type: 'checkbox', default: true },
    { key: 'symbols', label: 'Symbols (!@#…)', type: 'checkbox', default: true },
    { key: 'seed', label: 'Regenerate', type: 'button', default: 0 },
  ],
  compute: ({ length, upper, lower, digits, symbols, seed }) => {
    let pool = '';
    if (upper) pool += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    if (lower) pool += 'abcdefghijkmnpqrstuvwxyz';
    if (digits) pool += '23456789';
    if (symbols) pool += '!@#$%^&*-_=+?';
    if (!pool) pool = 'abcdefghijkmnpqrstuvwxyz';
    const n = Math.max(6, Math.min(48, num(length, 16)));
    const arr = new Uint32Array(n); crypto.getRandomValues(arr);
    let pw = ''; for (let i = 0; i < n; i++) pw += pool[arr[i] % pool.length];
    const strength = n >= 16 && pool.length > 60 ? 'Very strong' : n >= 12 ? 'Strong' : n >= 8 ? 'Fair' : 'Weak';
    return { headline: pw, rows: [R('Length', fmt(n, 0)), R('Character pool', fmt(pool.length, 0) + ' chars'), R('Strength', strength)], copy: pw, mono: true, regen: seed };
  },
};
const wordcount = {
  id: 'word-counter', name: 'Word Counter', icon: 'text', category: 'Text', kind: 'daily',
  tagline: 'Words, characters, reading time.',
  fields: [
    { key: 'text', label: 'Your text', type: 'textarea', default: '', placeholder: 'Paste or type text here…' },
  ],
  compute: ({ text }) => {
    const t = String(text || '');
    const words = (t.match(/\S+/g) || []).length;
    const chars = t.length, noSpace = t.replace(/\s/g, '').length;
    const sentences = (t.match(/[.!?]+(\s|$)/g) || []).length || (words ? 1 : 0);
    const paras = t.split(/\n\s*\n/).filter((p) => p.trim()).length || (words ? 1 : 0);
    const mins = words / 200;
    return { headline: fmt(words, 0) + ' words', rows: [R('Characters', fmt(chars, 0)), R('Characters (no spaces)', fmt(noSpace, 0)), R('Sentences', fmt(sentences, 0)), R('Paragraphs', fmt(paras, 0)), R('Reading time', mins < 1 ? '< 1 min' : fmt(mins, 1) + ' min')], copy: String(words) };
  },
};
const caseconv = {
  id: 'case-converter', name: 'Text Case Converter', icon: 'case', category: 'Text', kind: 'daily',
  tagline: 'UPPER, lower, Title, camel, snake…',
  fields: [
    { key: 'text', label: 'Your text', type: 'textarea', default: 'hello world from paperkit', placeholder: 'Type text…' },
    { key: 'mode', label: 'Convert to', type: 'select', default: 'title', choices: [['upper', 'UPPERCASE'], ['lower', 'lowercase'], ['title', 'Title Case'], ['sentence', 'Sentence case'], ['camel', 'camelCase'], ['pascal', 'PascalCase'], ['snake', 'snake_case'], ['kebab', 'kebab-case'], ['alt', 'aLtErNaTiNg']] },
  ],
  compute: ({ text, mode }) => {
    const t = String(text || '');
    const wordsArr = t.trim().split(/\s+/).filter(Boolean);
    let out = t;
    if (mode === 'upper') out = t.toUpperCase();
    else if (mode === 'lower') out = t.toLowerCase();
    else if (mode === 'title') out = t.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
    else if (mode === 'sentence') out = t.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g, (c) => c.toUpperCase());
    else if (mode === 'camel') out = wordsArr.map((w, i) => i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
    else if (mode === 'pascal') out = wordsArr.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
    else if (mode === 'snake') out = wordsArr.join('_').toLowerCase();
    else if (mode === 'kebab') out = wordsArr.join('-').toLowerCase();
    else if (mode === 'alt') out = t.split('').map((c, i) => i % 2 ? c.toUpperCase() : c.toLowerCase()).join('');
    return { headline: out || '—', rows: [R('Characters', fmt(out.length, 0)), R('Words', fmt(wordsArr.length, 0))], copy: out, mono: true };
  },
};

// ---------- interactive widgets ----------
const qr = { id: 'qr-generator', name: 'QR Code Generator', icon: 'qr', category: 'Generators', kind: 'daily', tagline: 'Turn text / links / Wi-Fi into a QR code.', component: 'qr' };
const stopwatch = { id: 'stopwatch', name: 'Stopwatch', icon: 'stopwatch', category: 'Date & Time', kind: 'daily', tagline: 'Precise stopwatch with laps.', component: 'stopwatch' };
const countdown = { id: 'countdown-timer', name: 'Countdown Timer', icon: 'timer', category: 'Date & Time', kind: 'daily', tagline: 'Count down to any date & time.', component: 'countdown' };
const worldclock = { id: 'world-clock', name: 'World Clock', icon: 'globe', category: 'Date & Time', kind: 'daily', tagline: 'Live time across time zones.', component: 'worldclock' };
const randompick = { id: 'random-picker', name: 'Random Picker', icon: 'dice', category: 'Generators', kind: 'daily', tagline: 'Pick a winner, roll dice, flip a coin.', component: 'random' };
const notes = { id: 'quick-notes', name: 'Quick Notes', icon: 'note', category: 'Productivity', kind: 'daily', tagline: 'Jot notes — saved on this device.', component: 'list', listKind: 'notes' };
const todo = { id: 'todo-list', name: 'To-Do List', icon: 'check', category: 'Productivity', kind: 'daily', tagline: 'A simple checklist that persists.', component: 'list', listKind: 'todo' };
const shopping = { id: 'shopping-list', name: 'Shopping List', icon: 'cart', category: 'Productivity', kind: 'daily', tagline: 'Tick items off as you shop.', component: 'list', listKind: 'todo' };
const expenses = { id: 'expense-tracker', name: 'Expense Tracker', icon: 'wallet', category: 'Productivity', kind: 'daily', tagline: 'Log daily spending & see totals.', component: 'expenses' };

export const DAILY_TOOLS = [
  emi, sip, gst, discount, tip, fuel, electricity, salary,
  percentage, age, bmi, calorie, gpa,
  unitconv, temperature, numwords, roman,
  datediff, countdown, stopwatch, worldclock,
  qr, password, randompick,
  wordcount, caseconv,
  notes, todo, shopping, expenses,
];
export const DAILY_CATEGORIES = ['Money', 'Calculators', 'Health', 'Converters', 'Date & Time', 'Generators', 'Text', 'Productivity'];
