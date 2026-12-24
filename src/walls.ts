import { C, THREAT, mix, poly, type G } from './draw';
import { wordPath } from './font';
import { CARD as P, Cut, box, cog, disc, petals, seeded } from './paper';
import { at } from './paso';

/**
 * The scenery that closes in on you. Each wall is one long cut-out, painted
 * standing up: its tip at y 0 and its root far below. It is `THICK` either side
 * of the middle at the tip and steps outward ledge by ledge, the way a cliff or
 * a skyscraper does, so it grows out of the margin instead of floating there.
 */
export const THICK = 19;
const STEP = 78, LEDGE = 11, LEDGES = 4;
/** Half the thickness of a wall, `d` in from its tip. What you see is what you hit. */
export const bulk = (d: number) => THICK + LEDGE * Math.min(LEDGES, Math.max(0, Math.floor(d / STEP)));
/** Half the thickness at its very widest. */
export const BULK = THICK + LEDGE * LEDGES;
const outline = (len: number) => {
  const p = new Path2D();
  for (const s of [-1, 1]) {
    const pts: [number, number][] = [];
    for (let d = 0; d < len; d += STEP) pts.push([s * bulk(d), d], [s * bulk(d), Math.min(len, d + STEP)]);
    for (const [x, y] of s < 0 ? pts.reverse() : pts) p.lineTo(x, y);
  }
  return p;
};
const T = THICK, LONG = 660, TOP = 30, WIDE = (BULK + 14) * 2, K = 2;
interface Piece {
  /** 0 or 1, by turns. */
  v: number;
  /** Hanging from the top of a side view, so drawn upside down. */
  hung: boolean;
  /** Which of the columns that make up its width: 0 is the middle one. */
  col?: number;
}
type Paint = (c: Cut, q: Piece) => void;

/** Keeps signs the right way up on a wall that hangs. */
const upright = (c: Cut, q: Piece, y: number, fn: () => void) => { c.g.save(); c.g.translate(0, y); if (q.hung) c.g.scale(1, -1); fn(); c.g.restore(); };
/** Ragged slabs, one behind the other: rock, coral or ice. */
const slabs = (c: Cut, cols: string[], step: number, rough: number) => {
  c.put(box(-T, 0, T * 2, LONG), cols[0], 4, 1.2);
  for (let y = 0, i = 0; y < LONG; y += step, i++) {
    const w = T - c.num(0, rough), h = step + 8, p = poly(-T, y + 3, -w * 0.4, y, w, y + c.num(0, 7), T, y + 9, T, y + h, -T, y + h);
    c.put(p, cols[i % cols.length], c.num(-4, 8), 0.6);
    c.line(poly(-T + 3, y + 7, -w * 0.3, y + 4.5, w - 4, y + 9), '#ffffff', 1.6, 0.3);
  }
};

const WALLS: Record<number, Paint> = {
  // Pastel Playground: building blocks, one on top of the other.
  0(c, { v }) {
    for (let y = 0, i = v; y < LONG; y += 38, i++) {
      const col = [P.coral, P.sky, P.lemon, P.violet, P.mint][i % 5];
      c.put(box(-T, y, T * 2, 37, 3), col, 6, 1); c.dab(box(-13, y + 6, 26, 26, 2), '#ffffff', 0.35);
      c.dab([disc(0, y + 19, 8), poly(-9, y + 27, 9, y + 27, 0, y + 10), disc(0, y + 19, 8), box(-7, y + 12, 14, 14, 1)][i % 4], i % 4 === 2 ? col : mix(col, P.night, 0.35), i % 4 === 2 ? 0 : 1);
      if (i % 4 === 2) c.at(0, y + 19, 1, () => c.dab(petals(5, 9), mix(col, P.night, 0.35)));
    }
  },
  // Origami Skyway: a canyon wall folded out of one long sheet.
  1(c, { v }) {
    const [a, b] = v ? ['#c8a0dc', '#a880c8'] : ['#e8b0a0', '#cc8c88'];
    c.put(box(-T, 0, T * 2, LONG), a, undefined, 1.2);
    for (let y = 0; y < LONG; y += 52) { c.dab(poly(-T, y, 2, y + 26, -T, y + 52), b); c.dab(poly(T, y + 26, 2, y + 26, -T, y + 52, T, y + 78), mix(b, P.night, 0.16)); c.line(poly(-T, y, 2, y + 26, -T, y + 52), '#ffffff', 1.6, 0.55); c.line(poly(2, y + 26, T, y + 26), '#ffffff', 1.4, 0.45); }
  },
  // Neon Candy Factory: wafer and cream, then a stick of rock.
  2(c, { v }) {
    if (v) { c.put(box(-T, 0, T * 2, LONG, 4), P.cream, 4, 1.2); for (let y = -20; y < LONG; y += 46) c.dab(poly(-T, y + 22, T, y, T, y + 22, -T, y + 44), P.violet); for (const x of [-13, -9]) c.line(poly(x, 6, x, LONG), '#ffffff', 2, 0.5); return; }
    c.put(box(-T, 0, T * 2, LONG, 3), '#d89a64', 5, 1.2);
    for (let y = 0; y < LONG; y += 30) { c.dab(box(-T, y + 19, T * 2, 9), y % 60 ? P.mint : P.pink); for (const x of [-13, 0, 13]) for (const q of [4, 12]) c.dab(box(x - 5, y + q, 10, 5, 1), '#a86a48', 0.8); }
  },
  // Toy Box Bay: a pile of planks and crates lashed together.
  3(c) {
    for (let y = 0, i = 0; y < LONG; y += 42, i++) { const col = ['#c8885c', '#a87058', '#d8a070'][i % 3]; c.put(box(-T, y, T * 2, 41, 2), col, 6, 1); c.line(poly(-T + 4, y + 4, T - 4, y + 37), mix(col, P.night, 0.4), 5); c.line(box(-T + 3, y + 3, T * 2 - 6, 35, 1), mix(col, '#ffffff', 0.35), 3); if (i % 3 === 1) c.put(disc(0, y + 20, 9), P.sky, undefined, 0.5), c.line(poly(0, y + 14, 0, y + 27), P.cream, 2.4), c.line(poly(-5, y + 18, 5, y + 18), P.cream, 2); }
  },
  // Moonlit Carnival: striped drums and star-spangled plinths.
  4(c, { v }) {
    for (let y = 0, i = v; y < LONG; y += 66, i++) {
      const col = [P.violet, '#4f8ac0', '#5fa88c'][i % 3];
      c.put(box(-T, y, T * 2, 64, 3), col, 6, 1); for (const x of [-T, -4, 10]) c.dab(box(x, y + 9, 8, 46), P.cream, 0.85);
      c.put(box(-T, y, T * 2, 9, 2), P.lemon, undefined, 0.5); c.put(box(-T, y + 55, T * 2, 9, 2), P.lemon, undefined, 0.5);
      for (const x of [-12, 0, 12]) c.bulb(x, y + 4.5, 2);
    }
  },
  // Bathtub Reef: coral and rock, stalactites above and stalagmites below.
  5(c, { v }) {
    slabs(c, v ? ['#5f8fa8', '#6fa0b0', '#507c98'] : ['#8a78b8', '#9a88c4', '#7868a4'], 34, 12);
    for (let i = 0; i < 26; i++) { const x = c.num(-15, 15), y = c.num(18, LONG); c.at(x, y, 1, () => c.put(petals(6, c.num(4, 7)), [P.pink, P.mint, P.lemon][i % 3], undefined, 0.4)); }
  },
  // Clockwork Garden: clipped hedge, with roses.
  6(c, { v }) {
    c.put(box(-T, 0, T * 2, LONG, 5), '#4f8f68', 6, 1.2);
    for (let i = 0; i < 260; i++) c.dab(disc(c.num(-16, 16), c.num(3, LONG), c.num(2.5, 5)), i % 2 ? '#7fc08a' : '#3f7a58', 0.7);
    for (let y = 26; y < LONG; y += 40) c.at((y / 40) % 2 < 1 ? -8 : 8, y, 1, () => { c.put(petals(5, 8), v ? P.lemon : P.pink, undefined, 0.4); c.dab(disc(0, 0, 2.4), P.cream); });
    c.put(box(-T, 0, T * 2, 8, 2), P.brass, undefined, 0.5);
  },
  // Frosting Peaks: icicles and layered sponge.
  7(c, { hung }) {
    if (hung) { slabs(c, ['#b8d8f0', '#d4ecf8', '#9cc4e4'], 46, 10); for (let y = 20; y < LONG; y += 46) c.line(poly(-10, y, -12, y + 26), '#ffffff', 3, 0.8); return; }
    c.put(box(-T, 0, T * 2, LONG, 3), '#d8a884', 5, 1.2);
    for (let y = 26; y < LONG; y += 52) { c.dab(box(-T, y, T * 2, 12), P.cream); c.dab(box(-T, y + 12, T * 2, 5), P.pink); }
    c.put(new Path2D(`M-19 0H19V20A6 7 0 0 1 7 20A6 9 0 0 1-6 24A6.5 8 0 0 1-19 18Z`), '#f6f4fc', undefined, 0.5);
  },
  // Midnight Arcade: circuit board and stacked game cartridges.
  8(c, { v }) {
    c.put(box(-T, 0, T * 2, LONG, 2), v ? '#3f6a7c' : '#5a4a90', undefined, 1.2);
    for (let y = 8, i = 0; y < LONG; y += 48, i++) { c.put(box(-14, y, 28, 36, 3), ['#6fc0b0', '#c890d8', '#e0b068'][i % 3], 4, 0.6); c.dab(box(-10, y + 5, 20, 14, 1), P.night); for (const [x, q] of [[-6, 0], [0, 4], [4, 0]]) c.dab(box(x - 1, y + 9 + q, 4, 4), P.mint); for (let x = -10; x < 12; x += 5) c.dab(box(x, y + 29, 3, 7), P.brass); }
  },
  // The Grand Music Box: brass drum, pins and cogs.
  9(c, { v }) {
    c.put(box(-T, 0, T * 2, LONG, 3), v ? '#c89a5c' : '#8a6ab0', 6, 1.2);
    for (let y = 22; y < LONG; y += 44) { c.at(0, y, 1, () => { c.put(cog(12, 10), v ? '#8a5a78' : P.brass, 2, 0.6); c.put(disc(0, 0, 4), P.cream, undefined, 0.2); }, y); c.line(poly(-T, y + 22, T, y + 22), P.cream, 2, 0.6); }
  },
  // El Paso: red canyon rock overhead, layered adobe rising from the ground.
  10(c, { hung, v }) {
    if (hung || v) return slabs(c, ['#b86a58', '#d08a68', '#a05a5c', '#c87a5c'], 38, 12);
    for (let y = 0, i = 0; y < LONG; y += 78, i++) {
      c.put(box(-T, y, T * 2, 80, 4), ['#e0b088', '#d09a74', '#ecc49c'][i % 3], 5, 1); c.put(box(-T, y, T * 2, 8, 3), '#f4dcb8', undefined, 0.5);
      for (const x of [-12, 0, 12]) c.put(disc(x, y + 17, 3.6), P.brown, undefined, 0.6); // beam ends
      c.put(box(-8, y + 32, 16, 24, 2), i % 2 ? P.mint : P.sky, undefined, 0.4); c.line(poly(0, y + 32, 0, y + 56), P.brown, 1.6); c.line(poly(-8, y + 44, 8, y + 44), P.brown, 1.6);
    }
  },
  // New York: skyscraper ledges and a water tower below; a fire escape or scaffolding above.
  11(c, q) {
    if (!q.hung) {
      const col = q.v ? '#b8705c' : '#a8a4b0';
      c.put(box(-T, 0, T * 2, LONG, 1), col, 6, 1.2);
      for (let y = 20; y < LONG; y += 25) for (const x of [-14, -3.5, 7]) c.pane(x, y, 7, 14, 0.5, (x * 2 + y) % 3 !== 0);
      for (let y = 0; y < LONG; y += 125) c.put(box(-T - 4, y, T * 2 + 8, 11, 2), mix(col, P.cream, 0.55), undefined, 0.8); // ledges
      return;
    }
    if (q.v) { // a bosun's cradle: poles, boards and netting
      c.dab(box(-T, 0, T * 2, LONG), '#5f8a7c', 0.72); for (let y = 0; y < LONG; y += 13) c.line(poly(-T, y, T, y + 13), '#a8d0b8', 1, 0.5);
      for (const x of [-15, 15]) c.put(box(x - 3, 0, 6, LONG), P.lemon, x + 1, 0.8); for (let y = 6; y < LONG; y += 60) { c.put(box(-T, y, T * 2, 8, 1), '#c08a5c', undefined, 0.8); c.line(poly(-13, y + 10, 13, y + 58), '#8c94a4', 3.4); }
      return;
    }
    c.put(box(-T, 0, T * 2, LONG, 1), '#94606a', undefined, 1.2);
    for (let y = 6, r = 0; y < LONG; y += 9, r++) for (let x = -T + (r % 2) * 8; x < T - 5; x += 16) c.dab(box(x, y, 8, 3), '#ffffff', 0.13);
    for (let y = 8, i = 0; y < LONG; y += 62, i++) { c.pane(-7, y + 16, 14, 26, 1, i % 3 !== 1); c.put(box(-T - 5, y, T * 2 + 10, 6, 1), P.night, undefined, 0.9); for (let x = -T - 3; x < T + 6; x += 7) c.line(poly(x, y + 3, x, y + 17), P.night, 1.8); c.line(poly(-T - 4, y + 17, T + 4, y + 17), P.night, 2.4); c.line(poly(i % 2 ? -15 : 15, y + 18, i % 2 ? 12 : -12, y + 62), P.night, 3.4); }
  },
  // Detroit, from above: I-beams on one side, an assembly arm on the other, or a smokestack.
  12(c, { v, hung }) {
    if (v) { // brick smokestack laid across the yard
      c.put(box(-T, 0, T * 2, LONG, 2), '#b0604c', 5, 1.2); for (let y = 6, r = 0; y < LONG; y += 9, r++) for (let x = -T + (r % 2) * 7; x < T - 5; x += 14) c.dab(box(x, y, 8, 3), '#ffffff', 0.14);
      for (let y = 0; y < LONG; y += 96) { c.put(box(-T, y, T * 2, 14, 2), P.cream, 4, 0.6); c.put(box(-T, y + 14, T * 2, 5, 1), '#5c6478', undefined, 0.4); }
      return;
    }
    if (hung) { // robot arm: segments, bolts and hoses
      for (let y = 0, i = 0; y < LONG; y += 92, i++) { c.put(box(-T, y, T * 2, 90, 9), i % 2 ? '#d8904c' : '#c87c40', 5, 1); c.dab(box(-9, y + 26, 18, 52, 6), P.night, 0.3); c.put(disc(0, y + 12, 11), '#8c9cb0', 2, 0.6); c.dab(disc(0, y + 12, 4), P.night); for (const x of [-14, 14]) for (const k of [30, 74]) c.dab(disc(x, y + k, 2), P.cream); }
      return;
    }
    c.put(box(-T, 0, T * 2, LONG, 1), '#6c7c94', undefined, 1.2); c.dab(box(-11, 0, 22, LONG), '#4c5a74'); c.line(poly(-11, 0, -11, LONG), P.night, 2, 0.6); c.line(poly(11, 0, 11, LONG), '#ffffff', 1.6, 0.4);
    for (let y = 12; y < LONG; y += 24) for (const x of [-15, 15]) c.dab(disc(x, y, 2.2), P.cream, 0.85);
    for (let y = 50; y < LONG; y += 120) c.put(disc(0, y, 7), '#2c3850', undefined, 0);
  },
  // Los Angeles: stucco terraces below; a freeway sign or a curtain of fronds above.
  13(c, q) {
    if (!q.hung) {
      for (let y = 0, i = q.v; y < LONG; y += 64, i++) { c.put(box(-T, y, T * 2, 66, 2), ['#f4dcc0', '#f0a898', '#ffc8a0'][i % 3], 5, 1); c.put(box(-T - 5, y, T * 2 + 10, 8, 2), i % 2 ? '#d88868' : '#fff4e0', undefined, 0.8); for (const x of [-14, 2]) c.pane(x, y + 18, 12, 20, 1, (i + x) % 3 !== 0); for (let k = 0; k < 6; k++) c.at(-15 + k * 6, y + 50 + (k % 2) * 4, 1, () => c.put(petals(5, 6), k % 3 ? '#4fa070' : P.pink, undefined, 0.3)); }
      return;
    }
    if (q.v) { // dry skirt of a palm, frond over frond
      c.put(box(-T, 0, T * 2, LONG, 6), '#7a5a4c', undefined, 1.2);
      for (let y = LONG; y > -10; y -= 22) for (const s of [-1, 1]) c.at(0, y + (s > 0 ? 0 : 10), 1, () => c.put(new Path2D(`M0 14Q${s * 16} 12 ${s * 27}-6Q${s * 14}-8 0 2Z`), (y / 22) % 2 < 1 ? '#4fa070' : '#6fc088', undefined, 0.6));
      return;
    }
    // The gantry, and the sign it carries.
    c.put(box(-T, 0, T * 2, LONG, 2), '#5a5478', undefined, 1.2); for (let y = 0; y < LONG; y += 38) { c.line(poly(-15, y, 15, y + 38), '#a8a4c8', 3); c.line(poly(15, y, -15, y + 38), '#a8a4c8', 3); } for (const x of [-16, 16]) c.line(poly(x, 0, x, LONG), P.cream, 3);
    if (!q.col) for (let y = 44; y < LONG; y += 170) upright(c, q, y, () => { c.put(box(-T - 14, -28, T * 2 + 28, 56, 5), '#3f8a6c', undefined, 1); c.line(box(-T - 10, -24, T * 2 + 20, 48, 4), P.cream, 2); c.line(at(wordPath('EXIT', 12), 0, -16), P.cream, 2.4); c.line(at(wordPath('101', 14), 0, 4), P.cream, 2.6); });
  },
};

/** What the ledges are capped with. */
const LIPS: Record<number, string> = { 1: '#f4d8ec', 3: '#e8c088', 5: '#a8d0d0', 6: '#8fd09a', 7: '#f6f4fc', 8: '#8fe0d0', 9: P.brass, 10: '#f0b890', 12: '#b8c4d4' };
const baked = new Map<string, HTMLCanvasElement>();
function picture(look: number, loop: number, q: Piece) {
  const key = `${look}.${loop}.${q.v}.${q.hung}`, have = baked.get(key);
  if (have) return have;
  // Only one stage's worth is ever needed.
  if (baked.size > 7) baked.clear();
  const img = Object.assign(document.createElement('canvas'), { width: WIDE * K, height: (LONG + TOP) * K }), g = img.getContext('2d')!;
  g.scale(K, K);
  g.translate(WIDE / 2, TOP);
  g.lineCap = g.lineJoin = 'round';
  const cut = new Cut(g, K, seeded(look * 7 + q.v), loop), whole = outline(LONG);
  whole.closePath();
  g.save();
  g.clip(whole);
  // Column beside column, the outer ones first so the middle overlaps them.
  for (const col of [-2, 2, -1, 1, 0]) {
    g.save();
    g.translate(col * T * 2, col ? STEP * Math.abs(col) - 24 + (col > 0 ? 17 : 0) : 0);
    WALLS[look](cut, { ...q, col });
    g.restore();
    if (Math.abs(col) !== 1) continue;
    g.fillStyle = 'rgba(20,8,50,0.16)';
    g.fillRect(col * T * 2 - T, 0, T * 2, LONG);
  }
  // Light from one side, and a fold where the outer columns turn away.
  const l = g.createLinearGradient(-BULK, 0, BULK, 0);
  l.addColorStop(0, 'rgba(255,255,255,0.2)'); l.addColorStop(0.35, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(20,8,50,0.36)');
  g.fillStyle = l;
  g.fillRect(-BULK, 0, BULK * 2, LONG);
  g.restore();
  // A lip of paler card on every ledge.
  for (let i = 1; i <= LEDGES; i++) cut.put(box(-bulk(i * STEP), i * STEP, bulk(i * STEP) * 2, 9, 2), LIPS[look] ?? P.cream, undefined, 0.8);
  baked.set(key, img);
  return img;
}
/** Paints walls ahead of time, so the first of a stage doesn't cost a frame. */
export function bakeWalls(look: number, loop: number, side: boolean) {
  for (const v of [0, 1]) for (const hung of side || look === 12 ? [true, false] : [false]) picture(look, loop, { v, hung });
}
/** One wall `len` long, in a space where its tip is at the origin and its root is straight down. */
export function drawWall(g: G, look: number, loop: number, q: Piece, len: number) {
  const img = picture(look, loop, q), h = Math.min(LONG, len) + TOP;
  g.save();
  g.translate(8, 5);
  g.fillStyle = 'rgba(10,4,32,0.4)';
  g.fill(outline(len));
  g.restore();
  g.drawImage(img, 0, 0, WIDE * K, h * K, -WIDE / 2, -TOP, WIDE, h);
  // Where the solid part ends, to the pixel: a pale cut edge inside a hot one, and a bright lip at the tip.
  const edge = outline(len);
  g.lineJoin = 'miter';
  for (const [col, w] of [['#1c0626', 7.5], [THREAT.rim, 4], ['#ffe9ee', 1.4]] as const) { g.strokeStyle = col; g.lineWidth = w; g.stroke(edge); }
  const lip = box(-T - 3, -2, T * 2 + 6, 10, 3);
  g.fillStyle = C.lemon;
  g.fill(lip);
  g.strokeStyle = '#1c0626';
  g.lineWidth = 2;
  g.stroke(lip);
}
