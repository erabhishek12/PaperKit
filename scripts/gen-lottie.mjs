// Generates original, brand-colored Lottie animations for each tool family.
// Pure shape layers (no external assets, no expressions) → fully offline & tiny.
// Run: node scripts/gen-lottie.mjs  → writes public/animations/tools/*.json
import fs from 'fs';
import path from 'path';

const OUT = 'public/animations/tools';
fs.mkdirSync(OUT, { recursive: true });

// Brand palette (0..1 rgba)
const C = {
  purple: [0.416, 0.361, 1, 1],
  deep: [0.294, 0.247, 0.839, 1],
  soft: [0.925, 0.914, 1, 1],
  white: [1, 1, 1, 1],
  line: [0.85, 0.86, 0.92, 1],
  teal: [0.122, 0.663, 0.443, 1],
  amber: [1, 0.69, 0.4, 1],
  pink: [0.839, 0.271, 0.502, 1],
  ink: [0.16, 0.17, 0.23, 1],
};

const stat = (v) => ({ a: 0, k: v });
// Keyframed property with smooth ease-in-out. stops: [[frame, value], ...]
function kf(stops) {
  const dim = Array.isArray(stops[0][1]) ? stops[0][1].length : 1;
  const ix = Array(dim).fill(0.3), iy = Array(dim).fill(1);
  const ox = Array(dim).fill(0.7), oy = Array(dim).fill(0);
  return {
    a: 1,
    k: stops.map(([t, val], i) => {
      const s = Array.isArray(val) ? val : [val];
      if (i === stops.length - 1) return { t, s };
      return { t, s, i: { x: ix, y: iy }, o: { x: ox, y: oy } };
    }),
  };
}

const fill = (color, o = 100) => ({ ty: 'fl', c: stat(color), o: stat(o), r: 1 });
const stroke = (w, color, o = 100) => ({ ty: 'st', c: stat(color), o: stat(o), w: stat(w), lc: 2, lj: 2 });
const rc = (w, h, r = 0, pos = [0, 0]) => ({ ty: 'rc', d: 1, s: stat([w, h]), p: stat(pos), r: stat(r) });
const el = (w, h, pos = [0, 0]) => ({ ty: 'el', d: 1, s: stat([w, h]), p: stat(pos) });
const sh = (verts, closed = false, tangents = null) => ({
  ty: 'sh',
  ks: stat({
    i: tangents ? tangents.i : verts.map(() => [0, 0]),
    o: tangents ? tangents.o : verts.map(() => [0, 0]),
    v: verts, c: closed,
  }),
});
const trim = (s, e, o = 0) => ({ ty: 'tm', s, e, o: stat(o), m: 1 });
const grp = (items, tr = {}) => ({
  ty: 'gr',
  it: [...items, { ty: 'tr', p: stat([0, 0]), a: stat([0, 0]), s: stat([100, 100]), r: stat(0), o: stat(100), ...tr }],
});

let IND = 0;
function layer(name, shapes, ks = {}, op = 90) {
  return {
    ddd: 0, ind: ++IND, ty: 4, nm: name, sr: 1,
    ks: { o: stat(100), r: stat(0), p: stat([100, 100, 0]), a: stat([0, 0, 0]), s: stat([100, 100, 100]), ...ks },
    ao: 0, shapes, ip: 0, op, st: 0, bm: 0,
  };
}
function anim(name, layers, op = 90) {
  IND = 0;
  return { v: '5.7.4', fr: 30, ip: 0, op, w: 200, h: 200, nm: name, ddd: 0, assets: [], layers };
}

// Reusable bits -------------------------------------------------------------
const backdrop = () => layer('bg', [grp([el(150, 150), fill(C.soft, 55)])]);
const pageLines = (w = 40, n = 3, gap = 12, y0 = -14) =>
  Array.from({ length: n }, (_, i) => grp([rc(w - (i === n - 1 ? 12 : 0), 4, 2, [0, y0 + i * gap]), fill(C.line)]));
const whitePage = (w = 62, h = 80) => grp([rc(w, h, 7), fill(C.white), stroke(2, C.line), ...pageLines(w - 20, 3, 13, -16)]);
const purplePage = (w = 62, h = 80) => grp([rc(w, h, 7), fill(C.purple), ...pageLines(w - 20, 3, 13, -16).map((g) => { g.it[0].it ? null : null; return g; })]);

// 1. MERGE — two pages slide together, a merged page pops in.
const merge = anim('merge', [
  backdrop(),
  layer('left', [whitePage(50, 66)], { p: kf([[0, [52, 100, 0]], [40, [88, 100, 0]], [90, [88, 100, 0]]]) }),
  layer('right', [whitePage(50, 66)], { p: kf([[0, [148, 100, 0]], [40, [112, 100, 0]], [90, [112, 100, 0]]]) }),
  layer('merged', [grp([rc(64, 82, 8), fill(C.purple), grp([rc(36, 4, 2, [0, -16]), fill(C.white, 80)]), grp([rc(36, 4, 2, [0, -2]), fill(C.white, 80)]), grp([rc(24, 4, 2, [0, 12]), fill(C.white, 80)])])],
    { s: kf([[0, [0, 0, 100]], [42, [0, 0, 100]], [62, [112, 112, 100]], [74, [100, 100, 100]], [90, [100, 100, 100]]]), o: kf([[0, 0], [42, 0], [58, 100], [90, 100]]) }),
]);

// 2. SPLIT — one page divides into two.
const split = anim('split', [
  backdrop(),
  layer('center', [grp([rc(64, 82, 8), fill(C.purple)])],
    { s: kf([[0, [100, 100, 100]], [26, [100, 100, 100]], [44, [0, 0, 100]], [90, [0, 0, 100]]]), o: kf([[0, 100], [26, 100], [44, 0], [90, 0]]) }),
  layer('left', [whitePage(50, 66)], { p: kf([[0, [100, 100, 0]], [30, [100, 100, 0]], [66, [54, 100, 0]], [90, [54, 100, 0]]]), o: kf([[0, 0], [30, 0], [48, 100], [90, 100]]) }),
  layer('right', [whitePage(50, 66)], { p: kf([[0, [100, 100, 0]], [30, [100, 100, 0]], [66, [146, 100, 0]], [90, [146, 100, 0]]]), o: kf([[0, 0], [30, 0], [48, 100], [90, 100]]) }),
]);

// 3. COMPRESS — arrows squeeze a page.
const tri = (dir = 1) => sh([[-11, 0], [11, 0], [0, 13 * dir]], true);
const compress = anim('compress', [
  backdrop(),
  layer('page', [whitePage(66, 86)], { s: kf([[0, [100, 100, 100]], [38, [100, 52, 100]], [56, [100, 60, 100]], [90, [100, 60, 100]]]) }),
  layer('topArrow', [grp([tri(1), fill(C.purple)])], { p: kf([[0, [100, 26, 0]], [38, [100, 52, 0]], [90, [100, 52, 0]]]) }),
  layer('botArrow', [grp([tri(-1), fill(C.purple)])], { p: kf([[0, [100, 174, 0]], [38, [100, 148, 0]], [90, [100, 148, 0]]]) }),
  layer('badge', [grp([el(30, 30), fill(C.teal)]), grp([rc(14, 4, 2), fill(C.white)])],
    { p: stat([146, 140, 0]), s: kf([[0, [0, 0, 100]], [50, [0, 0, 100]], [66, [115, 115, 100]], [78, [100, 100, 100]], [90, [100, 100, 100]]]) }),
]);

// 4. ROTATE — a page spins inside a circular arrow.
const rotate = anim('rotate', [
  backdrop(),
  layer('ring', [grp([el(120, 120), stroke(5, C.purple, 45), trim(stat(0), stat(78))])], { r: kf([[0, 0], [90, 360]]) }),
  layer('page', [whitePage(54, 70)], { r: kf([[0, 0], [90, 360]]) }),
]);

// 5. PROTECT — shackle drops closed, body pulses.
const shackle = (open) => grp([sh([[-17, 0], [-17, -15], [17, -15], [17, 0]]), stroke(8, C.deep)]);
const protect = anim('protect', [
  backdrop(),
  layer('shackle', [shackle()], { p: kf([[0, [100, 88, 0]], [34, [100, 103, 0]], [44, [100, 100, 0]], [90, [100, 100, 0]]]) }),
  layer('body', [grp([rc(58, 46, 9), fill(C.purple)]), grp([el(11, 11, [0, -4]), fill(C.white)]), grp([rc(5, 12, 2, [0, 5]), fill(C.white)])],
    { p: stat([100, 122, 0]), s: kf([[0, [100, 100, 100]], [40, [100, 100, 100]], [50, [108, 108, 100]], [60, [100, 100, 100]], [90, [100, 100, 100]]]) }),
]);

// 6. UNLOCK — shackle lifts open.
const unlock = anim('unlock', [
  backdrop(),
  layer('shackle', [shackle()], { p: kf([[0, [100, 100, 0]], [30, [100, 100, 0]], [56, [100, 82, 0]], [90, [100, 82, 0]]]), r: kf([[0, 0], [30, 0], [56, -14], [90, -14]]) }),
  layer('body', [grp([rc(58, 46, 9), fill(C.teal)]), grp([el(11, 11, [0, -4]), fill(C.white)]), grp([rc(5, 12, 2, [0, 5]), fill(C.white)])], { p: stat([100, 122, 0]) }),
]);

// 7. SCAN — a beam sweeps down, text lines light up.
const scan = anim('scan', [
  backdrop(),
  layer('page', [grp([rc(70, 92, 7), fill(C.white), stroke(2, C.line)])]),
  ...[0, 1, 2, 3].map((i) => layer('line' + i, [grp([rc(44 - (i === 3 ? 12 : 0), 5, 2.5, [0, -27 + i * 18]), fill(C.purple)])],
    { o: kf([[0, 12], [18 + i * 16, 12], [30 + i * 16, 100], [90, 100]]) })),
  layer('beam', [grp([rc(84, 5, 2.5), fill(C.teal)]), grp([rc(84, 16, 8), fill(C.teal, 22)])],
    { p: kf([[0, [100, 52, 0]], [78, [100, 148, 0]], [90, [100, 148, 0]]]) }),
]);

// 8. CONVERT — doc ↔ image with cycling arrows.
const convert = anim('convert', [
  backdrop(),
  layer('doc', [whitePage(44, 58)], { p: stat([58, 100, 0]) }),
  layer('img', [grp([rc(46, 40, 6), fill(C.white), stroke(2, C.line)]), grp([el(11, 11, [-10, -7]), fill(C.amber)]), grp([sh([[-18, 12], [-4, -2], [4, 6], [12, -2], [18, 12]], true), fill(C.teal)])], { p: stat([142, 100, 0]) }),
  layer('arrows', [
    grp([sh([[-14, -8], [14, -8]]), stroke(4, C.purple), grp([sh([[8, -14], [16, -8], [8, -2]], true), fill(C.purple)])], { p: stat([0, -12]) }),
    grp([sh([[-14, 8], [14, 8]]), stroke(4, C.purple), grp([sh([[-8, 2], [-16, 8], [-8, 14]], true), fill(C.purple)])], { p: stat([0, 12]) }),
  ], { o: kf([[0, 40], [30, 100], [60, 40], [90, 100]]) }),
]);

// 9. EDIT — a pencil writes a line.
const edit = anim('edit', [
  backdrop(),
  layer('line', [grp([sh([[-38, 26], [38, 26]]), stroke(4, C.line), trim(stat(0), kf([[0, 0], [70, 100], [90, 100]]))])]),
  layer('pencil', [
    grp([rc(10, 40, 3, [0, -8]), fill(C.amber)]),
    grp([sh([[-5, 12], [5, 12], [0, 22]], true), fill(C.ink)]),
    grp([rc(10, 7, 2, [0, -30]), fill(C.pink)]),
  ], { p: kf([[0, [62, 96, 0]], [70, [138, 96, 0]], [90, [138, 96, 0]]]), r: stat(38) }),
]);

// 10. WATERMARK — a diagonal stamp presses onto a page.
const watermark = anim('watermark', [
  backdrop(),
  layer('page', [whitePage(72, 92)]),
  layer('stamp', [grp([rc(74, 24, 5), fill(C.purple, 55)]), grp([rc(52, 5, 2.5), fill(C.white, 85)])],
    { r: stat(-28), s: kf([[0, [170, 170, 100]], [26, [100, 100, 100]], [36, [106, 106, 100]], [90, [106, 106, 100]]]), o: kf([[0, 0], [20, 0], [30, 100], [90, 100]]) }),
]);

// 11. SIGN — a signature draws itself.
const sign = anim('sign', [
  backdrop(),
  layer('sig', [grp([
    sh([[52, 118], [72, 88], [92, 124], [112, 84], [132, 118], [150, 98]], false,
      { i: [[0, 0], [-9, 14], [-9, -16], [-9, 18], [-8, 12], [0, 0]], o: [[9, -14], [9, 16], [9, -18], [8, 14], [7, -9], [0, 0]] }),
    stroke(4.5, C.deep), trim(stat(0), kf([[0, 0], [68, 100], [90, 100]])),
  ])]),
  layer('dot', [grp([el(9, 9), fill(C.purple)])], { p: kf([[0, [52, 118, 0]], [68, [150, 98, 0]], [90, [150, 98, 0]]]), o: kf([[0, 100], [70, 100], [80, 0], [90, 0]]) }),
]);

// 12. IMAGE — photo with sun, mountains and a sparkle.
const image = anim('image', [
  backdrop(),
  layer('frame', [grp([rc(86, 68, 9), fill(C.white), stroke(2.5, C.line)])]),
  layer('sun', [grp([el(16, 16), fill(C.amber)])], { p: stat([78, 86, 0]), s: kf([[0, [100, 100, 100]], [45, [122, 122, 100]], [90, [100, 100, 100]]]) }),
  layer('hills', [grp([sh([[-34, 22], [-10, -2], [4, 12], [16, 0], [34, 22]], true), fill(C.teal)])], { p: stat([100, 112, 0]) }),
  layer('sparkle', [grp([sh([[0, -11], [3, -3], [11, 0], [3, 3], [0, 11], [-3, 3], [-11, 0], [-3, -3]], true), fill(C.purple)])],
    { p: stat([140, 66, 0]), s: kf([[0, [0, 0, 100]], [30, [0, 0, 100]], [50, [115, 115, 100]], [62, [100, 100, 100]], [90, [100, 100, 100]]]), r: kf([[0, 0], [90, 90]]) }),
]);

// 13. CROP — corner marks close in.
const cropMark = (rot) => grp([sh([[0, 22], [0, 0], [22, 0]]), stroke(6, C.purple)], { r: stat(rot) });
const crop = anim('crop', [
  backdrop(),
  layer('photo', [grp([rc(84, 66, 8), fill(C.white), stroke(2, C.line)]), grp([el(13, 13, [-20, -12]), fill(C.amber)]), grp([sh([[-30, 22], [-6, 0], [10, 16], [30, 22]], true), fill(C.teal, 70)])]),
  layer('tl', [cropMark(0)], { p: kf([[0, [50, 58, 0]], [44, [68, 74, 0]], [90, [68, 74, 0]]]) }),
  layer('br', [cropMark(180)], { p: kf([[0, [150, 142, 0]], [44, [132, 126, 0]], [90, [132, 126, 0]]]) }),
]);

// 14. RESIZE — a frame grows with corner handles.
const resize = anim('resize', [
  backdrop(),
  layer('frame', [
    grp([rc(74, 74, 8), stroke(5, C.purple)]),
    grp([el(12, 12, [-37, -37]), fill(C.purple)]), grp([el(12, 12, [37, -37]), fill(C.purple)]),
    grp([el(12, 12, [-37, 37]), fill(C.purple)]), grp([el(12, 12, [37, 37]), fill(C.purple)]),
  ], { s: kf([[0, [62, 62, 100]], [42, [108, 108, 100]], [62, [96, 96, 100]], [90, [96, 96, 100]]]) }),
]);

// 15. BUSINESS — a receipt prints line by line.
const business = anim('business', [
  backdrop(),
  layer('receipt', [grp([rc(64, 88, 6), fill(C.white), stroke(2, C.line)])]),
  ...[0, 1, 2].map((i) => layer('row' + i, [grp([rc(40 - i * 6, 5, 2.5, [0, -24 + i * 16]), fill(C.line)])],
    { o: kf([[0, 0], [16 + i * 16, 0], [28 + i * 16, 100], [90, 100]]) })),
  layer('total', [grp([rc(44, 9, 4, [0, 26]), fill(C.teal)])], { o: kf([[0, 0], [66, 0], [78, 100], [90, 100]]) }),
]);

// 16. ANALYZE — a magnifier roams over a page.
const analyze = anim('analyze', [
  backdrop(),
  layer('page', [whitePage(66, 86)]),
  layer('lens', [grp([el(40, 40), stroke(6, C.purple)]), grp([sh([[14, 14], [28, 28]]), stroke(7, C.deep)])],
    { p: kf([[0, [76, 82, 0]], [45, [124, 118, 0]], [90, [76, 82, 0]]]) }),
]);

// 17. GRID — four tiles cycle positions.
const corners = [[72, 72], [128, 72], [128, 128], [72, 128]];
const grid = anim('grid', [
  backdrop(),
  ...[0, 1, 2, 3].map((i) => {
    const seq = [0, 1, 2, 3].map((k) => corners[(i + k) % 4]);
    const stops = [[0, [...seq[0], 0]], [22, [...seq[1], 0]], [44, [...seq[2], 0]], [66, [...seq[3], 0]], [90, [...seq[0], 0]]];
    return layer('tile' + i, [grp([rc(42, 42, 8), fill(i % 2 ? C.purple : C.deep)])], { p: kf(stops) });
  }),
]);

// 18. ORGANIZE — three stacked bars reorder.
const organize = anim('organize', [
  backdrop(),
  ...[0, 1, 2].map((i) => {
    const ys = [70, 100, 130];
    const order = [[0, 1, 2], [2, 0, 1], [1, 2, 0], [0, 1, 2]][i];
    const stops = [[0, [100, ys[i], 0]], [30, [100, ys[order[0]], 0]], [60, [100, ys[order[1]], 0]], [90, [100, ys[i], 0]]];
    return layer('bar' + i, [grp([rc(76, 20, 6), fill(i === 1 ? C.purple : C.deep)])], { p: kf(stops) });
  }),
]);

const all = { merge, split, compress, rotate, protect, unlock, scan, convert, edit, watermark, sign, image, crop, resize, business, analyze, grid, organize };
for (const [name, data] of Object.entries(all)) {
  fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify(data));
  console.log(`${name}.json  ${(JSON.stringify(data).length / 1024).toFixed(1)} KB`);
}
console.log(`\nGenerated ${Object.keys(all).length} tool animations.`);
