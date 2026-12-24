import { C, THREAT, clamp, mix, poly, reg, type G } from './draw';
import { CARD as P, Cut, box, cog, disc, petals, seeded } from './paper';

/**
 * The scenery that closes in on you. Every stage has its own cut-outs: palms
 * leaning in over Los Angeles, desert ridges, organ pipes, stacked toys. Each
 * is painted standing up, its tip at y 0 and its root far below, and described
 * by one function: how far it reaches to either side of its middle, `d` in from
 * the tip. The same function draws it and decides what you crash into.
 */
export interface Piece {
  /** 0 or 1, by turns. */
  v: number;
  /** Hanging from the top of a side view (or reaching in from the left of Detroit). */
  hung: boolean;
}
type Reach = [lo: number, hi: number];
type Shape = (d: number) => Reach;
/** Furthest any wall reaches from its middle, and how long one can be. */
export const BULK = 84;
const LONG = 1180, FINE = 2, TOP = 34, WIDE = (BULK + 14) * 2, K = 2;

const { sin, PI, sqrt, floor, abs, min, max } = Math;
/** Random, but always the same for the same place. */
const chance = (i: number, by = 0) => { const q = sin(i * 127.1 + by * 311.7) * 43758.5; return q - floor(q); };
const round = (d: number, r: number) => sqrt(max(0, r * r - (d - r) ** 2));
/** Straight lines through a list of [depth, lo, hi]. */
const through = (...pts: [number, number, number][]): Shape => (d) => {
  const i = pts.findIndex((q) => q[0] > d);
  if (i < 0) return [pts[pts.length - 1][1], pts[pts.length - 1][2]];
  if (!i) return [pts[0][1], pts[0][2]];
  const a = pts[i - 1], b = pts[i], k = (d - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};
const even = (half: (d: number) => number, mid: (d: number) => number = () => 0): Shape => (d) => [mid(d) - half(d), mid(d) + half(d)];
/** A ragged run of rock or ice, `step` tall layers each a little off from the last. */
const crags = (seed: number, step: number, rough: number, left: (d: number) => number, right: (d: number) => number): Shape => (d) => {
  const i = floor(d / step), k = d / step - i, at = (s: number) => chance(i, seed + s) * rough * (0.55 + 0.45 * k);
  return [-left(d) - at(1), right(d) + at(2)];
};
/** Trunk of a palm: which way it bows, and how far. */
const bow = (by: number) => (d: number) => by * sin(min(1, d / 380) * PI);
/** Leaf tips all along an edge. */
const teeth = (d: number, step: number) => 1 - (d % step) / step;
/** A palm's crown, tip by drooping tip, and the bowed trunk it sways on. A second, smaller crown may grow lower down. */
const CROWN: [number, number, number][] = [[0, -20, 17], [13, -56, 50], [24, -36, 34], [43, -82, 78], [53, -48, 44], [80, -74, 68], [86, -44, 40], [106, -36, 32], [112, -11, 11]];
const palm = (by: number, second: number): Shape => {
  const crown = through(...CROWN), mid = bow(by), start = mid(56);
  return (d) => {
    const m = clamp(mid(d) - start, -62, 62), w = 10 + min(9, d * 0.012);
    let lo = m - w, hi = m + w;
    if (d < 112) { const [a, b] = crown(d); lo = min(lo, a); hi = max(hi, b); }
    const e = (d - second) / 0.72;
    if (second && e > 0 && e < 112) { const [a, b] = crown(e); lo = min(lo, m + a * 0.5); hi = max(hi, m + b * 0.8); }
    return [lo, hi];
  };
};
/** Fronds arching from the heart of a crown out to every tip. */
const fronds = (c: Cut, x: number, y: number, k: number, squash = 1) => c.at(x, y, k, () => {
  c.dab(box(-90, -20, 180, 134), '#2f7458');
  const tips = [[-36, 105], [32, 105], [-74, 80], [68, 80], [-82, 43], [78, 43], [-56, 13], [50, 13], [-14, -2], [12, -1]];
  tips.forEach(([tx, ty], i) => {
    tx *= tx < 0 ? squash : 1;
    const p = new Path2D(), up = min(ty, 40) - 34, rib = new Path2D(`M0 38Q${tx * 0.55} ${34 + up * 0.7 - 12} ${tx} ${ty}`);
    p.moveTo(0, 30); p.quadraticCurveTo(tx * 0.55, 12 + up * 0.75, tx * 1.04, ty + 2); p.quadraticCurveTo(tx * 0.5, 44 + up * 0.55 + ty * 0.1, 0, 47); p.closePath();
    c.put(p, ['#4fa070', '#6fc088', '#5fb07c', '#46976a'][i % 4], undefined, 0.8);
    c.line(rib, '#d8f0c8', 2, 0.7);
  });
  for (const [cx, cy] of [[-9, 44], [8, 46], [0, 53]]) c.put(disc(cx, cy, 8), '#8a5a3c', cx + 2, 0.6);
});

/** [ground or right side, hanging or left side], two of each. */
const SHAPES: Record<number, [Shape[], Shape[]?]> = {
  // Pastel Playground: wobbling building blocks; stacking rings with a ball on top.
  0: [[
    (d) => { const i = floor(d / 44), o = (chance(i, 1) - 0.5) * 24 * min(1, i), w = 20 + chance(i, 2) * 7 + min(13, i * 2.4); return [o - w, o + w]; },
    even((d) => d < 34 ? max(9, round(d, 17)) : (() => { const i = floor((d - 34) / 28), k = ((d - 34) % 28) / 28; return min(58, 22 + i * 5) - 9 * (1 - sqrt(max(0, 1 - (2 * k - 1) ** 2))); })()),
  ]],
  // Origami Skyway: an accordion fold; a crane's wing, feather behind feather.
  1: [[
    even((d) => 17 + min(24, d * 0.07), (d) => (abs(((d / 58) % 2) - 1) - 0.5) * 34),
    (d) => { const i = floor(d / 88), k = (d % 88) / 88; return [-12 - min(22, d * 0.05) - k * 8, min(60, 10 + k * (34 + i * 7))]; },
  ]],
  // Neon Candy Factory: a lollipop in a bank of gumdrops; a twisted candy cane.
  2: [[
    even((d) => d < 76 ? max(9, round(d, 38)) : d < 150 ? 9 : 20 + 38 * sqrt(sin((((d - 150) % 74) / 74) * PI)) * min(1, (d - 130) / 60)),
    even((d) => 15 + 6 * abs(sin(d / 17)) + min(22, max(0, d - 200) * 0.1), (d) => 20 * sin(d / 62)),
  ]],
  // Toy Box Bay: a lighthouse; a mast in full sail. Above: an anchor; a net full of floats.
  3: [[
    even((d) => d < 24 ? 8 + d * 0.5 : d < 58 ? 15 : d < 70 ? 29 : min(60, 17 + (d - 70) * 0.075)),
    (d) => d < 22 ? [-9, 9] : d < 48 ? [-24, 24] : d < 70 ? [-10, 10] : d < 250 ? [-12, 12 + 50 * sin(((d - 70) / 180) * PI) ** 0.7] : d < 268 ? [-34, 34] : d < 460 ? [-12 - 48 * sin(((d - 268) / 192) * PI) ** 0.7, 12] : [-50, 50],
  ], [
    even((d) => d < 12 ? 9 + d : d < 26 ? 30 + d * 1.1 : d < 44 ? 58 - (d - 26) * 2.4 : d < 104 ? 9.5 : d < 122 ? 28 : d < 140 ? 10 : min(56, 24 + floor((d - 140) / 52) * 8)),
    even((d) => 11 + min(28, d * 0.09) + 15 * abs(sin(d / 26))),
  ]],
  // Moonlit Carnival: a big top; a tower of drums. Above: paper lanterns; a tied-back drape.
  4: [[
    even((d) => d < 26 ? 9 : d < 170 ? 10 + 50 * ((d - 26) / 144) ** 1.7 : d < 186 ? 62 : 48),
    even((d) => d < 32 ? max(9, round(d, 16)) : (() => { const i = floor((d - 32) / 58), k = (d - 32) % 58; return min(54, 24 + i * 6) + (k < 9 || k > 49 ? 7 : 0); })()),
  ], [
    even((d) => { const i = floor(d / 92), k = (d % 92) / 78; return k < 1 ? max(9, (24 + min(24, i * 9)) * sin(k * PI) ** 0.6) : 9; }),
    (d) => d < 150 ? [-10 - 30 * sin((d / 150) * PI) ** 0.8, 12 + d * 0.03] : [-12 - min(46, (d - 150) * 0.26), 16 + min(40, (d - 150) * 0.12)],
  ]],
  // Bathtub Reef: branching coral; tube sponges. Above: a stalactite; a rocky shelf.
  5: [[
    (d) => [-11 - min(26, d * 0.09) - 13 * max(0, sin(d / 19 + 1)), 11 + min(26, d * 0.07) + 15 * max(0, sin(d / 23 + 3))],
    (d) => [d < 58 ? -13 : d < 150 ? -34 : -56, d < 28 ? 13 : d < 108 ? 32 : d < 230 ? 44 : 58],
  ], [
    even((d) => 8 + min(50, d * 0.17) + 4 * sin(d / 9), (d) => 12 * sin(d / 75)),
    crags(5, 40, 13, (d) => 12 + min(34, d * 0.16), (d) => 9 + min(36, d * 0.1)),
  ]],
  // Clockwork Garden: topiary balls, one above the other; a climbing rose.
  6: [[
    even((d) => d < 50 ? max(9, round(d, 25)) : d < 64 ? 9 : d < 132 ? max(9, round(d - 64, 34)) : d < 146 ? 10 : d < 238 ? max(10, round(d - 146, 46)) : d < 252 ? 14 : 52),
    even((d) => 16 + min(20, d * 0.06) + 6 * abs(sin(d / 15)), (d) => 21 * sin(d / 48)),
  ]],
  // Frosting Peaks: a snowy pine; soft ice in a swirl. Above: a bunch of icicles; dripping icing.
  7: [[
    even((d) => { const i = floor(d / 56), k = (d % 56) / 56; return min(62, 7 + i * 7 + k * (24 + i * 3)); }),
    even((d) => { const i = floor(d / 38), k = ((d % 38) / 38); return min(48, 8 + (i + k) * 5) + 9 * sin(k * PI); }, (d) => 5 * sin(floor(d / 38) * 2.4) * min(1, d / 60)),
  ], [
    (d) => [d < 84 ? -7 - d * 0.1 : d < 210 ? -30 - (d - 84) * 0.09 : -50 - min(12, (d - 210) * 0.05), d < 46 ? 7 + d * 0.1 : d < 160 ? 26 + (d - 46) * 0.09 : 46 + min(16, (d - 160) * 0.06)],
    (d) => [-12 - min(30, d * 0.1) - 13 * abs(sin(d / 31 + 0.6)), 10 + min(30, d * 0.08) + 14 * abs(sin(d / 24))],
  ]],
  // Midnight Arcade: steps of pixels; a joystick on its cabinet.
  8: [[
    (d) => { const i = floor(d / 24), q = (s: number) => 8 * floor(1.6 + min(4, i * 0.32) + chance(i, s) * 2.6); return [-q(4), q(9)]; },
    even((d) => d < 44 ? max(9, round(d, 22)) : d < 96 ? 9 : d < 112 ? 26 : d < 128 ? 34 : 56),
  ]],
  // The Grand Music Box: organ pipes; a violin. Above: chimes; a gathered curtain.
  9: [[
    (d) => [d < 66 ? -12 : d < 176 ? -34 : -58, d < 22 ? 12 : d < 118 ? 34 : 58],
    (d) => { if (d < 36) { const r = max(9, round(d, 18)); return [-r, r + 5]; } if (d < 128) return [-10, 10]; const w = through([128, -10, 10], [150, -40, 40], [190, -44, 44], [222, -26, 26], [250, -28, 28], [276, -56, 56], [340, -60, 60], [380, -46, 46], [396, -14, 14], [440, -14, 14], [460, -54, 54])(d); return w; },
  ], [
    (d) => [d < 34 ? -12 : d < 144 ? -35 : -58, d < 78 ? 12 : d < 200 ? 35 : 58],
    even((d) => d < 96 ? 30 - 19 * sin((d / 96) * (PI / 2)) : d < 112 ? 17 : min(60, 12 + (d - 112) * 0.3)),
  ]],
  // El Paso: a mountain ridge; a mesa. Above: the lip of a canyon; a leaning rock spire.
  10: [[
    crags(2, 36, 13, (d) => 6 + min(62, d * 0.42), (d) => 6 + min(62, d * 0.24)),
    (d) => { const i = floor(max(0, d - 74) / 30), k = min(6, i); return d < 9 ? [-26, 21] : d < 74 ? [-23 - 3 * sin(d / 9), 19 + 3 * sin(d / 7)] : [-30 - k * 7 - (d % 30) * 0.2, 25 + k * 8 + (d % 30) * 0.2]; },
  ], [
    crags(7, 34, 16, (d) => 13 + min(32, d * 0.1), (d) => 9 + min(38, d * 0.22)),
    (d) => { const m = 22 * sin(d / 78), w = 11 + min(34, d * 0.12) + 5 * chance(floor(d / 28), 3); return [m - w, min(62, m + w)]; },
  ]],
  // New York: a skyscraper, setback by setback, up to its mast; a rooftop water tower. Above: a fire escape; a crane's hook.
  11: [[
    even((d) => d < 40 ? 8 + d * 0.06 : d < 58 ? 14 : d < 96 ? 21 : d < 168 ? 31 : d < 290 ? 43 : 56),
    even((d) => d < 24 ? 9 + d * 0.9 : d < 90 ? 27 : d < 126 ? 21 : d < 138 ? 54 : 47),
  ], [
    (d) => { const k = d % 76, left = floor(d / 76) % 2 ? 1 : -1, m = left * (24 - (k - 12) * 0.75); return k < 12 ? [-46, 46] : [min(-10, m - 15), max(10, m + 15)]; },
    (d) => d < 9 ? [-10, 14] : d < 44 ? [-19, 19] : d < 62 ? [-15, 15] : d < 124 ? [-9, 9] : d < 168 ? [-33, 33] : [-21, 21 + 5 * (floor(d / 40) % 2)],
  ]],
  // Detroit: a smokestack; a stack of girders. From the left: a robot arm; gears off the line.
  12: [[
    even((d) => d < 18 ? 28 : min(48, 18 + d * 0.055) + ((d - 18) % 96 < 10 ? 5 : 0)),
    (d) => { const i = floor(d / 70), o = (chance(i, 6) - 0.5) * 22; return [max(-60, o - 20 - i * 5), min(60, o + 20 + i * 5)]; },
  ], [
    (d) => { const m = d < 120 ? d * 0.16 : d < 300 ? 19 - (d - 120) * 0.24 : -24, j = (at: number, r: number) => (abs(d - at) < r ? sqrt(r * r - (d - at) ** 2) : 0), w = max(d < 34 ? 27 - abs(d - 17) * 0.5 : d < 52 ? 12 : 16 + min(12, d * 0.03), j(120, 32), j(300, 38)); return [max(-62, m - w), min(62, m + w)]; },
    even((d) => { const i = d < 62 ? 0 : d < 146 ? 1 : 2, r = [31, 42, 56][i], y = [31, 104, 0][i]; return i === 2 ? 52 : max(12, sqrt(max(0, r * r - (d - y) ** 2))) + (floor(d / 9) % 2 ? 0 : 5); }),
  ]],
  // Los Angeles: palms bending in over the lane, one bowed each way. Above: great hanging fronds.
  13: [[
    palm(-46, 0), palm(44, 128),
  ], [
    (d) => { const m = 24 * sin(d / 105), w = 8 + min(34, d * 0.24), t = min(13, 4 + d * 0.05) * teeth(d, 17); return [max(-62, m - w - t), min(62, m + w * 0.9 + t)]; },
    (d) => { const m = -20 * sin(d / 88), w = 8 + 30 * sin(min(1, d / 210) * PI) ** 0.7 + (d > 120 ? min(38, (d - 120) * 0.24) : 0), t = 10 * teeth(d, 15); return [max(-62, m - w - t), min(62, m + w + t)]; },
  ]],
  // Cartridge Kingdom: a castle keep, square by square; a pixel oak. Above: blocks breaking away; a lamp on a chain.
  14: [[
    even((d) => d < 16 ? 16 : d < 32 ? 24 : d < 96 ? 16 : d < 112 ? 32 : d < 128 ? 40 : d < 256 ? 32 : d < 272 ? 48 : d < 288 ? 56 : 48),
    (d) => { const k = [16, 32, 48, 56, 56, 48, 40, 24][floor(d / 16)] ?? (d < 260 ? 10 : 16 + 8 * min(4, floor((d - 260) / 48))); return [-k, k - (d < 128 && floor(d / 16) % 2 ? 8 : 0)]; },
  ], [
    (d) => { const i = floor(d / 16), q = (s: number) => 8 * floor(1.4 + min(4, i * 0.26) + chance(i, s) * 2.4); return [-q(3), q(8)]; },
    even((d) => d < 16 ? 16 : d < 64 ? 24 : d < 80 ? 32 : d < 240 ? (floor(d / 16) % 2 ? 14 : 9) : 48),
  ]],
  // The Paintbox Gallery: a pencil, freshly sharpened; a loaded brush in its jar.
  15: [[
    even((d) => d < 78 ? 5 + d * 0.27 : 28 + (floor(d / 210) % 2 ? 5 : 0)),
    even((d) => d < 82 ? max(6, 25 * sin(min(1, d / 104) * PI) ** 0.75) : d < 128 ? 17 : d < 262 ? 11 : d < 284 ? 52 : 46),
  ]],
  // The Blue Plate Diner: a skewer, straight off the grill; cups and saucers, stacked with more hope than sense.
  16: [[
    even((d) => d < 34 ? 5 + d * 0.05 : (() => { const i = floor((d - 34) / 52), k = ((d - 34) % 52) / 46; return k < 1 ? max(8, (i % 3 === 1 ? 31 : 41) * sqrt(sqrt(sin(k * PI)))) : 7; })()),
    (d) => { const i = floor(d / 58), k = d % 58, o = (chance(i, 4) - 0.5) * 18 * min(1, i); return k < 42 ? [o - 32 + k * 0.24, o + 32 - k * 0.24 + (k > 8 && k < 32 ? 12 : 0)] : [o - 50, o + 50]; },
  ]],
  // The Storybook Library: books in a teetering pile; a candle in its stick. Above: spilled ink; a reading lamp.
  17: [[
    (d) => { const i = floor(d / 34), o = (chance(i, 2) - 0.5) * 30 * min(1, i), w = 27 + chance(i, 5) * 13 + min(10, i * 1.6); return [max(-62, o - w), min(62, o + w)]; },
    even((d) => d < 40 ? max(6, 15 * sin((d / 46) * PI) ** 0.8) : d < 190 ? 15 + 4 * abs(sin(d / 30)) : d < 206 ? 38 : d < 236 ? 13 : d < 262 ? 23 : d < 330 ? 12 : 48),
  ], [
    (d) => [-9 - min(42, d * 0.17) - 7 * abs(sin(d / 34 + 0.5)), 9 + min(38, d * 0.13) + 8 * abs(sin(d / 27))],
    even((d) => d < 14 ? 11 : d < 74 ? 50 - (d - 14) * 0.52 : d < 92 ? 13 : d < 250 ? 7 + 3 * (floor(d / 13) % 2) : 50),
  ]],
  // Thunder Rock Festival: a microphone on its stand; speakers stacked to the sky. Above: a guitar by its strap; a lighting rig.
  18: [[
    even((d) => d < 52 ? max(10, round(d, 26)) : d < 66 ? 20 : d < 116 ? 15 - (d - 66) * 0.08 : d < 250 ? 8 : d < 268 ? 30 : 50),
    (d) => { const i = floor(d / 72), o = (chance(i, 7) - 0.5) * 14 * min(1, i), w = 31 + min(20, i * 6); return [o - w, o + w]; },
  ], [
    even((d) => d < 40 ? 19 - abs(d - 18) * 0.2 : d < 186 ? 11 : d < 300 ? 11 + 38 * sin(((d - 186) / 114) * PI) ** 0.5 : d < 410 ? 26 + 34 * sin(((d - 300) / 110) * PI) ** 0.6 : 12),
    even((d) => d < 12 ? 22 : d < 58 ? 28 : d < 74 ? 10 : d < 150 ? 34 : 34 + min(18, floor((d - 150) / 60) * 6)),
  ]],
  // The Holiday Mash-Up: a year of parties, one on top of another; presents.
  19: [[
    even((d) => d < 56 ? max(8, round(d, 28)) : d < 126 ? max(16, 27 * sqrt(sin(((d - 56) / 72) * PI)) + 3) : d < 194 ? max(18, 45 * sqrt(sin(((d - 126) / 70) * PI))) : d < 276 ? max(18, 40 * sqrt(sin(((d - 194) / 84) * PI))) : 54),
    (d) => { if (d < 22) return [-22, 22]; const i = floor((d - 22) / 64), k = (d - 22) % 64, o = (chance(i, 3) - 0.5) * 20 * min(1, i), w = 28 + min(18, i * 5) + (k < 15 ? 5 : 0); return [o - w, o + w]; },
  ]],
};
interface Cutting { lo: Float32Array; hi: Float32Array; whole: Path2D; cap: Path2D }
const cuttings = new Map<string, Cutting>();
/** The shape measured once, with its outline and the bright cap at its tip. */
function cutting(look: number, { v, hung }: Piece): Cutting {
  const key = `${look}.${v}.${hung}`, have = cuttings.get(key);
  if (have) return have;
  const [ground, above = ground] = SHAPES[look], f = (hung ? above : ground)[v], n = LONG / FINE + 1, lo = new Float32Array(n), hi = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const [a, b] = f(i * FINE);
    lo[i] = clamp(a, -BULK, -4);
    hi[i] = clamp(b, 4, BULK);
  }
  // Bent shapes may have both sides left of the middle.
  for (let i = 0; i < n; i++) { const [a, b] = f(i * FINE); if (b < 4) hi[i] = b; if (a > -4) lo[i] = a; }
  const line = (from: Float32Array, to: number) => { const pts: [number, number][] = []; for (let i = 0; i <= to; i++) if (!i || i === to || abs(from[i + 1] - 2 * from[i] + from[i - 1]) > 0.02) pts.push([from[i], i * FINE]); return pts; };
  const join = (to: number) => { const p = new Path2D(); for (const [x, y] of line(lo, to).reverse()) p.lineTo(x, y); for (const [x, y] of line(hi, to)) p.lineTo(x, y); return p; };
  const made = { lo, hi, whole: join(n - 1), cap: join(8) };
  cuttings.set(key, made);
  return made;
}
/** How far a wall reaches to either side of its middle, `d` in from its tip. What you see is what you hit. */
export function reach(look: number, q: Piece, d: number): Reach {
  const { lo, hi } = cutting(look, q), i = clamp(Math.round(d / FINE), 0, lo.length - 1);
  return [lo[i], hi[i]];
}

// --- what they are made of ---------------------------------------------------------------
type Paint = (c: Cut, q: Piece, at: Shape) => void;
const FULL = BULK * 2 + 20;
/** The whole sheet in one colour, for detail to go on. */
const sheet = (c: Cut, col: string) => c.put(box(-FULL / 2, -20, FULL, LONG + 40), col, undefined, 0);
/** Layer upon layer, each with a pale top edge. */
const layers = (c: Cut, step: number, cols: string[], tilt = 0, from = -20) => {
  for (let y = from, i = 0; y < LONG; y += step, i++) c.put(poly(-FULL / 2, y + tilt, FULL / 2, y - tilt, FULL / 2, y + step + 14, -FULL / 2, y + step + 14), cols[i % cols.length], undefined, 0.6);
};
/** Something every `step` down the middle. */
const down = (step: number, from: number, fn: (y: number, i: number) => void) => { for (let y = from, i = 0; y < LONG; y += step, i++) fn(y, i); };
/** Lit windows, as many as fit at each floor. */
const panes = (c: Cut, at: Shape, from: number, step = 25) => down(step, from, (y) => { const [a, b] = at(y + 7), n = floor((b - a - 8) / 11); for (let i = 0; i < n; i++) c.pane((a + b) / 2 + (i - (n - 1) / 2) * 11 - 3.5, y, 7, 14, 0.5, (i * 5 + y) % 3 !== 0); });
/** Leaves fanning from a middle rib. */
const leaves = (c: Cut, at: Shape, from: number, to: number, step: number, cols: string[]) => {
  for (let y = to, i = 0; y > from; y -= step, i++) { const [a, b] = at(y), m = (a + b) / 2; for (const [e, s] of [[a, -1], [b, 1]] as const) c.put(new Path2D(`M${m} ${y - 14}Q${(m + e) / 2} ${y - 16} ${e + s * 5} ${y + 9}Q${(m + e) / 2} ${y + 5} ${m} ${y}Z`), cols[(i + (s > 0 ? 1 : 0)) % cols.length], undefined, 0.6); }
  const p = new Path2D(); for (let y = from; y <= to; y += 6) { const [a, b] = at(y); p.lineTo((a + b) / 2, y); } c.line(p, P.cream, 2.6, 0.7);
};
const trunk = (c: Cut, at: Shape, from: number) => { sheet(c, '#a87850'); down(13, from, (y, i) => { const [a, b] = at(y); c.put(new Path2D(`M${a - 3} ${y}Q${(a + b) / 2} ${y + 9} ${b + 3} ${y}V${y + 12}H${a - 3}Z`), i % 2 ? '#b98a5c' : '#986a48', (a + b) / 2, 0.4); }); };

const WALLS: Record<number, Paint> = {
  0(c, { v }) {
    if (v) { sheet(c, P.coral); down(28, 34, (y, i) => { c.put(box(-FULL / 2, y, FULL, 28, 0), [P.sky, P.lemon, P.mint, P.violet, P.coral][i % 5], undefined, 0.8); c.dab(box(-FULL / 2, y + 5, FULL, 5), '#ffffff', 0.4); }); c.dab(disc(-6, 11, 4), '#ffffff', 0.7); return; }
    down(44, 0, (y, i) => { const col = [P.coral, P.sky, P.lemon, P.violet, P.mint][i % 5]; c.put(box(-FULL / 2, y, FULL, 44), col, undefined, 0.8); c.at((chance(i, 1) - 0.5) * 24 * min(1, i), y + 22, 1, () => { c.dab(box(-15, -15, 30, 30, 3), '#ffffff', 0.36); c.dab([disc(0, 0, 10), reg(3, 13), petals(5, 11), reg(5, 13, 0, 0.5)][i % 4], mix(col, P.night, 0.4)); }); });
  },
  1(c, { v }, at) {
    if (v) { down(88, 0, (y, i) => { const col = ['#f0b8a8', '#e8a0b0', '#f4cc98'][i % 3]; c.put(poly(-70, y, 0, y, 70, y + 100, -70, y + 100), col, undefined, 1); for (let k = 1; k < 5; k++) c.line(poly(-6, y + 4, 8 + k * 13, y + 88), '#ffffff', 1.8, 0.45); c.dab(poly(-70, y, -6, y, -10, y + 100, -70, y + 100), P.night, 0.16); }); return; }
    sheet(c, '#c8a0dc');
    down(58, 0, (y, i) => { const [a, b] = at(y), [e, f] = at(y + 58), m = (a + b) / 2, n = (e + f) / 2; c.put(poly(-80, y, m, y, n, y + 58, -80, y + 58), i % 2 ? '#b48cd0' : '#dcb8ec', undefined, 0.5); c.dab(poly(80, y, m, y, n, y + 58, 80, y + 58), i % 2 ? '#e8c8f0' : '#a47cc4'); c.line(poly(-80, y, 80, y), '#ffffff', 1.8, 0.6); });
  },
  2(c, { v }, at) {
    if (v) { sheet(c, P.cream); down(34, -60, (y) => { const [a, b] = at(y + 30), m = (a + b) / 2; c.put(poly(m - 60, y + 46, m + 60, y, m + 60, y + 17, m - 60, y + 63), y % 68 ? P.pink : P.mint, undefined, 0.3); }); return; }
    sheet(c, P.cream);
    c.put(disc(0, 38, 40), P.pink, undefined, 0); for (let r = 33, i = 0; r > 4; r -= 8, i++) c.put(disc(0, 38, r), i % 2 ? P.pink : P.cream, undefined, 0.3);
    down(74, 150, (y, i) => { const col = [P.mint, P.violet, P.lemon, P.pink][i % 4]; c.put(box(-FULL / 2, y, FULL, 78, 0), col, 10, 0.9); for (let k = 0; k < 16; k++) c.dab(disc(c.num(-50, 50), y + c.num(8, 68), 1.8), '#ffffff', 0.8); c.dab(disc(-20, y + 22, 7, 11), '#ffffff', 0.4); });
  },
  3(c, { v, hung }, at) {
    if (hung && v) { sheet(c, '#4f7f9c'); down(15, 0, (y) => { c.line(poly(-70, y, 70, y + 70), '#c8dce4', 1.6, 0.7); c.line(poly(70, y, -70, y + 70), '#c8dce4', 1.6, 0.7); }); down(82, 41, (y, i) => { const [a, b] = at(y); for (const x of [a + 13, b - 13]) c.put(disc(x, y, 12), [P.coral, P.lemon, P.mint][i % 3], x + 2, 0.7), c.dab(disc(x - 4, y - 4, 3), '#ffffff', 0.7); }); return; }
    if (hung) { sheet(c, '#8c9cb8'); c.line(poly(0, 8, 0, 130), '#ffffff', 3, 0.4); c.put(box(-34, 104, 68, 18, 5), P.brown, undefined, 0.5); down(52, 140, (y, i) => { const col = ['#c8885c', '#a87058', '#d8a070'][i % 3]; c.put(box(-70, y, 140, 52), col, undefined, 0.8); const w = min(56, 24 + i * 8); c.line(box(-w + 6, y + 6, w * 2 - 12, 40, 2), mix(col, '#ffffff', 0.4), 3.4); c.line(poly(-w + 8, y + 8, w - 8, y + 44), mix(col, P.night, 0.4), 5); }); return; }
    if (v) { sheet(c, '#a87058'); for (const [y, col, col2] of [[72, P.cream, P.coral], [270, P.cream, P.sky]] as const) { c.put(box(-70, y, 140, y > 200 ? 188 : 176), col, undefined, 0.6); for (let k = 14; k < 176; k += 48) c.dab(box(-70, y + k, 140, 22), col2); } c.put(box(-7, 0, 14, 470), '#8a5a4c', 1, 0.8); c.put(box(-24, 22, 48, 26, 3), '#c8885c', 4, 0.8); c.put(box(-34, 250, 68, 18, 4), '#8a5a4c', undefined, 0.6); down(34, 462, (y, i) => c.put(box(-70, y, 140, 33, 2), i % 2 ? '#c8885c' : '#b87a54', undefined, 0.5)); return; }
    sheet(c, P.cream); c.put(poly(-24, 25, 24, 25, 0, -8), P.coral, 2, 0.6); c.pane(-11, 28, 22, 26, 2); c.put(box(-32, 58, 64, 12, 2), P.night, undefined, 0.5);
    down(92, 70, (y, i) => { c.put(poly(-70, y + 46, 70, y + 34, 70, y + 80, -70, y + 92), i > 4 ? '#8a7a9c' : P.coral, undefined, 0.4); if (i % 2) c.pane(-5, y + 12, 10, 15, 5); }); c.dab(box(9, 70, 80, LONG), P.night, 0.13);
  },
  4(c, { v, hung }, at) {
    if (hung && v) { sheet(c, P.violet); for (let x = -66, i = 0; x < 66; x += 15, i++) { const p = new Path2D(); for (let y = 0; y < LONG; y += 14) { const [a, b] = at(y); p.lineTo((a + b) / 2 + (x / 66) * ((b - a) / 2 + 4), y); } c.line(p, i % 2 ? P.cream : '#8a6cc8', 7, i % 2 ? 0.75 : 1); } c.put(box(-24, 142, 48, 15, 6), P.lemon, 2, 0.8); c.bulb(0, 149, 4); return; }
    if (hung) { sheet(c, P.night); down(92, 0, (y, i) => { const col = [P.coral, P.lemon, P.mint, P.pink][i % 4]; c.put(box(-70, y + 5, 140, 68), col, undefined, 0); for (let k = 12; k < 72; k += 12) c.line(new Path2D(`M-70 ${y + k}Q0 ${y + k + 7} 70 ${y + k}`), '#ffffff', 2, 0.55); c.glow(0, y + 39, 60, '#ffd080', 0.5); c.put(box(-16, y - 2, 32, 9, 2), P.night, undefined, 0.3); c.put(box(-16, y + 70, 32, 9, 2), P.night, undefined, 0.3); }); return; }
    if (v) { sheet(c, P.coral); c.dab(disc(-5, 10, 4), '#ffffff', 0.7); down(58, 32, (y, i) => { const col = [P.violet, '#4f8ac0', '#5fa88c'][i % 3]; c.put(box(-70, y, 140, 58), col, undefined, 0.7); for (let x = -60; x < 60; x += 24) c.put(poly(x, y + 9, x + 12, y + 49, x + 24, y + 9), P.cream, undefined, 0.2); for (const q of [0, 49]) { c.put(box(-70, y + q, 140, 9), P.lemon, undefined, 0.5); for (let x = -48; x <= 48; x += 16) c.bulb(x, y + q + 4.5, 2); } }); return; }
    sheet(c, P.coral); for (let i = -4; i < 5; i++) if (i % 2) c.put(poly(0, 10, i * 15 - 8, 178, i * 15 + 8, 178), P.cream, undefined, 0.3); c.put(box(-9, -4, 18, 32), P.lemon, 1, 0.4);
    for (let x = -60; x < 64; x += 15.5) c.put(disc(x + 7, 176, 8.5, 12), (x + 60) % 31 ? P.lemon : P.mint, undefined, 0.5);
    for (let x = -48, i = 0; x < 48; x += 16, i++) c.dab(box(x, 190, 16, LONG), i % 2 ? P.cream : P.coral); down(150, 230, (y) => { c.put(box(-15, y, 30, 74, 14), P.night, undefined, 0.3); c.bulb(0, y - 12, 4); });
  },
  5(c, { v, hung }, at) {
    if (hung) { layers(c, v ? 40 : 30, v ? ['#5f8fa8', '#6fa0b0', '#507c98'] : ['#8a78b8', '#9a88c4', '#7868a4'], v ? 7 : 3); down(46, 24, (y, i) => { const [a, b] = at(y); c.at(i % 2 ? a + 13 : b - 13, y, 1, () => c.put(petals(6, 8), [P.pink, P.mint, P.lemon][i % 3], undefined, 0.4)); }); return; }
    if (v) { sheet(c, '#d890b8'); for (const [x, y, w, col] of [[-35, 150, 22, '#c878a8'], [-24, 58, 22, '#e8a0c0'], [0, 0, 26, '#f4b8c8'], [22, 28, 20, '#d890b8'], [38, 108, 22, '#e8a0c0'], [52, 230, 20, '#c878a8']] as const) { c.put(box(x - w / 2, y, w, LONG, 9), col, x + 2, 0.9); c.put(disc(x, y + 8, w / 2 - 3, 5), P.plum, undefined, 0); down(40, y + 34, (q) => c.dab(disc(x - 3, q, 2.6), '#ffffff', 0.5)); } return; }
    sheet(c, '#f08a78'); down(26, 14, (y, i) => { const [a, b] = at(y), m = (a + b) / 2; c.line(new Path2D(`M${m} ${y + 26}Q${m} ${y + 6} ${i % 2 ? a : b} ${y - 6}`), '#ffc4b0', 7); for (let k = 0; k < 4; k++) c.dab(disc(c.num(a, b), y + c.num(0, 24), 2.4), P.cream, 0.9); });
  },
  6(c, { v }, at) {
    sheet(c, v ? '#5f9c74' : '#4f8f68');
    for (let i = 0; i < 620; i++) c.dab(disc(c.num(-62, 62), c.num(0, LONG), c.num(3, 7)), i % 2 ? '#7fc08a' : '#3f7a58', 0.6);
    if (v) { down(30, 16, (y, i) => { const [a, b] = at(y), x = (a + b) / 2 + (i % 2 ? 11 : -11); c.at(x, y, 1, () => { c.put(petals(5, 12), [P.pink, P.lemon, P.coral][i % 3], undefined, 0.5); c.put(petals(5, 6), P.cream, undefined, 0.2); }); }); return; }
    for (const y of [57, 139, 245]) c.put(box(-16, y - 6, 32, 11, 3), P.brass, undefined, 0.5);
    for (const [y, r] of [[25, 17], [98, 24], [192, 34]]) c.line(new Path2D(`M${-r} ${y + 4}Q0 ${y + r * 0.8} ${r} ${y + 4}`), '#c8e8b0', 3, 0.6);
    down(78, 290, (y, i) => c.at(i % 2 ? -20 : 20, y, 1, () => { c.put(cog(17, 9), P.brass, 2, 0.6); c.put(petals(5, 9), P.pink, undefined, 0.3); }));
  },
  7(c, { v, hung }) {
    if (hung) { if (v) { sheet(c, '#f8f6fc'); down(30, 10, (y, i) => c.line(new Path2D(`M-60 ${y}Q0 ${y + 16} 60 ${y}`), i % 2 ? P.pink : '#d8e4f8', 6, 0.8)); return; } sheet(c, '#c4e0f4'); for (const [x, y, w] of [[-44, 210, 24], [44, 160, 28], [-22, 84, 24], [18, 46, 22], [0, 0, 22]]) { c.put(poly(x, y - 4, x + w * 0.75, LONG, x - w * 0.75, LONG), '#d8ecf8', x + 3, 1); c.line(poly(x - 2, y + 20, x - 6, y + 150), '#ffffff', 3.4, 0.85); } return; }
    if (v) { sheet(c, '#f4c8d8'); down(38, 0, (y, i) => { c.put(poly(-80, y + 12, 80, y - 8, 80, y + 34, -80, y + 54), i % 2 ? '#fbeef4' : '#f4c0d4', undefined, 0.8); c.dab(poly(-80, y + 16, 80, y - 4, 80, y + 1, -80, y + 21), '#ffffff', 0.7); }); for (let i = 0; i < 70; i++) c.at(c.num(-46, 46), c.num(20, LONG), 1, () => c.dab(box(-4, -1.5, 8, 3, 1), c.pick(P.mint, P.lemon, P.coral, P.violet)), c.r() * 3); return; }
    sheet(c, '#4f9484'); for (let i = 20; i >= 0; i--) { const y = i * 56, w = min(66, 34 + i * 10); c.put(poly(0, y - 6, w, y + 60, -w, y + 60), i % 2 ? '#5fa892' : '#4a8c7c', 3, 0.8); c.put(poly(0, y - 6, w * 0.34, y + 17, w * 0.16, y + 25, 0, y + 17, -w * 0.18, y + 26, -w * 0.34, y + 17), '#f8f6fc', undefined, 0.3); for (const x of [-0.6, -0.1, 0.5]) c.bulb(x * w, y + 48, 2.4, [P.coral, P.lemon, P.pink][(i + Math.round(x * 5) + 9) % 3]); }
  },
  8(c, { v }) {
    if (v) { sheet(c, P.coral); c.dab(disc(-7, 14, 6), '#ffffff', 0.65); c.put(box(-70, 44, 140, 52), '#c8cce0', undefined, 0); c.put(box(-70, 96, 140, 34), P.night, undefined, 0.6); down(96, 128, (y, i) => { c.put(box(-70, y, 140, 96), ['#5a4a90', '#3f6a8c'][i % 2], undefined, 0.8); c.put(box(-40, y + 12, 80, 48, 5), P.night, undefined, 0.6); c.dab(box(-34, y + 17, 68, 38, 3), ['#6fc0b0', '#c890d8'][i % 2], 0.8); for (const [k, x] of [-26, 0, 26].entries()) c.bulb(x, y + 77, 6, [P.pink, P.lemon, P.mint][k]); }); return; }
    down(24, 0, (y, i) => { for (let x = -72; x < 72; x += 24) { const col = ['#5c4cb0', '#3f7a9c', '#8a58b8', '#4a3c98'][(i * 3 + floor(x / 24) * 2 + 12) % 4]; c.put(box(x, y, 23, 23, 1), col, x + 17, 0.3); c.dab(box(x + 3, y + 3, 6, 6), '#ffffff', 0.35); if ((i * 7 + x / 24 + 20) % 5 === 0) c.dab(box(x + 8, y + 8, 8, 8), P.mint); } });
  },
  9(c, { v, hung }) {
    if (v && hung) { sheet(c, '#a83c64'); for (let x = -60; x <= 60; x += 13) c.line(new Path2D(`M${x * 0.5} 0Q${x * 0.12} 96 ${x * 0.2} 112Q${x} 200 ${x} 330V${LONG}`), (x + 60) % 26 ? '#c45a80' : '#8c2f5c', 6); c.put(box(-22, 94, 44, 18, 7), P.brass, 2, 0.8); c.put(reg(5, 8, 0, 0.5), P.lemon); return; }
    if (v) { sheet(c, '#c07848'); c.line(new Path2D('M8 18A8 8 0 1 0-6 24A14 14 0 1 0 0 4'), P.night, 3.4, 0.7); c.put(box(-7, 36, 14, 250), P.night, undefined, 0.6); for (const x of [-4, 0, 4]) c.line(poly(x, 40, x, 390), P.cream, 1.4, 0.9); for (const s of [-1, 1]) c.line(new Path2D(`M${s * 24} 250Q${s * 14} 268 ${s * 26} 284T${s * 26} 318`), P.night, 5); c.put(box(-16, 300, 32, 9, 2), P.cream, undefined, 0.6); down(80, 460, (y, i) => { c.put(box(-70, y, 140, 80), i % 2 ? '#8a6ab0' : '#7a5aa0', undefined, 0.7); c.at(0, y + 40, 1, () => { c.put(cog(26, 11), P.brass, 3, 0.6); c.put(disc(0, 0, 9), P.cream, undefined, 0.3); }); }); return; }
    const pipes: [number, number][] = hung ? [[-47, 144], [47, 200], [-24, 34], [24, 78], [0, 0]] : [[-46, 176], [46, 118], [-23, 66], [23, 22], [0, 0]];
    sheet(c, P.brass); for (const [x, y] of pipes) { c.put(box(x - 12, y, 24, LONG, hung ? 3 : 6), x ? '#d8a860' : '#ecc47c', x + 3, 1); c.line(poly(x - 6, y + 12, x - 6, LONG), '#ffffff', 3, 0.5); if (hung) c.put(disc(x, y + 14, 5), P.cream, undefined, 0.3); else c.put(poly(x - 7, y + 50, x + 7, y + 50, x + 4, y + 34, x - 4, y + 34), P.night, undefined, 0); }
    down(190, 280, (y) => c.put(box(-70, y, 140, 24, 3), '#8a4a68', undefined, 0.9));
  },
  10(c, { v, hung }, at) {
    const cols = hung ? ['#b86a58', '#d08a68', '#a05a5c', '#c87a5c', '#e0a078'] : v ? ['#d88a60', '#c47454', '#e8ac7c', '#b8645a'] : ['#a86470', '#bc7468', '#d08c6c', '#946078'];
    layers(c, hung ? 34 : v ? 30 : 36, cols, hung ? 5 : v ? 0 : 6, v && !hung ? -16 : -20);
    // Sunlight down one face, and a dark gully on the other.
    down(72, 20, (y, i) => { const [a, b] = at(y), m = (a + b) / 2; c.dab(poly(m - 4, y, m + 9, y + 34, m + 2, y + 72, b + 6, y + 74, b + 6, y - 8), P.night, 0.15); c.line(poly(a + 5, y + 6, m - 8, y + 2 + (i % 3) * 3), '#ffffff', 2.2, 0.4); });
    if (!hung) down(118, 96, (y, i) => { const [a, b] = at(y); c.at(i % 2 ? a + 20 : b - 20, y, 0.8, () => { c.put(box(-5, -22, 10, 40, 5), P.leaf, 1, 0.6); c.put(box(-14, -10, 6, 14, 3), P.leaf, undefined, 0.4); c.put(box(-14, 0, 12, 5, 2), P.leaf, undefined, 0.2); c.put(box(8, -16, 6, 14, 3), P.leaf, undefined, 0.4); c.put(box(3, -6, 11, 5, 2), P.leaf, undefined, 0.2); }); });
  },
  11(c, { v, hung }, at) {
    if (hung && v) { sheet(c, P.lemon); c.line(new Path2D('M0 40V54M-8 30A10 10 0 1 0 6 18'), P.night, 5); c.put(box(-70, 44, 140, 18), '#8c94a4', undefined, 0.5); c.put(box(-70, 62, 140, 62), P.night, undefined, 0); c.put(box(-33, 124, 66, 44, 4), P.coral, 4, 0.8); c.pane(-24, 132, 30, 24, 3); down(40, 168, (y) => { c.line(poly(-22, y, 24, y + 40), '#a8742c', 5); c.line(poly(24, y, -22, y + 40), '#a8742c', 5); c.line(poly(-30, y, 30, y), '#a8742c', 5); }); return; }
    if (hung) { sheet(c, '#94606a'); down(9, 0, (y, i) => { for (let x = -70 + (i % 2) * 8; x < 70; x += 16) c.dab(box(x, y, 13, 6), '#ffffff', 0.09); }); down(76, 0, (y, i) => { c.put(box(-50, y, 100, 12, 1), P.night, undefined, 0.8); c.line(poly(-46, y + 4, 46, y + 4), '#8c94a4', 2); const s = i % 2 ? 1 : -1; for (const o of [-9, 9]) c.line(poly(s * 24 + o, y + 12, s * -24 + o, y + 76), P.night, 4); for (let k = 0; k < 7; k++) { const x = s * (24 - k * 7); c.line(poly(x - 9, y + 17 + k * 9, x + 9, y + 17 + k * 9), '#c8ccd8', 2.6); } }); return; }
    if (v) { sheet(c, '#a8745c'); c.put(poly(-34, 24, 34, 24, 0, -8), '#7c5a68', 3, 0.7); for (let x = -26; x < 28; x += 9) c.line(poly(x, 26, x, 90), P.night, 1.6, 0.45); for (const y of [40, 74]) c.line(poly(-30, y, 30, y), '#5c5c78', 4); c.put(box(-70, 90, 140, 36), P.night, undefined, 0); for (const x of [-17, 0, 17]) c.line(poly(x, 90, x, 128), '#c08a5c', 5); c.put(box(-60, 126, 120, 12, 2), P.cream, undefined, 0.8); c.put(box(-70, 138, 140, LONG), '#b8705c', undefined, 0.6); panes(c, at, 152); return; }
    sheet(c, '#b4b0c0'); c.put(box(-9, 0, 18, 40), '#dcdce8', 1, 0.4); for (const [y, w] of [[40, 16], [58, 23], [96, 33], [168, 45], [290, 58]]) { c.put(box(-w, y, w * 2, LONG, 1), y % 4 ? '#c4c0cc' : '#a8a4b8', w * 0.5, 0.8); c.put(box(-w, y, w * 2, 6), P.cream, undefined, 0.4); } panes(c, at, 66);
  },
  12(c, { v, hung }, at) {
    if (hung && v) { sheet(c, '#5c6c88'); for (const [y, r, col] of [[31, 24, P.brass], [104, 34, '#8c9cb8']] as const) c.at(0, y, 1, () => { c.put(disc(0, 0, r), col, 3, 0.6); c.put(disc(0, 0, r * 0.62), mix(col, P.night, 0.35), undefined, 0.3); for (let k = 0; k < 5; k++) c.put(disc(Math.cos(k * 1.257) * r * 0.4, sin(k * 1.257) * r * 0.4, 4), P.cream, undefined, 0.2); }); down(84, 146, (y, i) => { c.put(box(-70, y, 140, 82, 3), i % 2 ? '#64789c' : '#56688a', undefined, 0.8); for (const x of [-40, 40]) for (const k of [14, 68]) c.dab(disc(x, y + k, 3.4), P.cream, 0.8); c.put(cog(22, 10), P.brass, undefined, 0); c.at(0, y + 41, 1, () => { c.put(cog(20, 10), P.brass, 2, 0.6); c.put(disc(0, 0, 7), P.night, undefined, 0); }); }); return; }
    if (hung) { sheet(c, '#d8904c'); down(30, 60, (y) => { const [a, b] = at(y); c.dab(poly(a, y + 14, b, y, b, y + 8, a, y + 22), P.night, 0.14); }); c.put(box(-34, -4, 68, 38, 6), '#8c9cb0', 2, 0.6); c.put(box(-6, -8, 12, 22, 3), P.night, undefined, 0.2); c.put(box(-20, 34, 44, 18, 2), '#56688a', undefined, 0.5); for (const [y, r] of [[120, 24], [300, 29]]) { const [a, b] = at(y); c.at((a + b) / 2, y, 1, () => { c.put(disc(0, 0, r), '#8c9cb0', 2, 0.7); c.put(disc(0, 0, r * 0.55), '#3c4a68', undefined, 0.4); c.put(reg(6, r * 0.3), P.cream, undefined, 0.2); }); } const p = new Path2D(); for (let y = 52; y < LONG; y += 8) { const [a, b] = at(y); p.lineTo((a + b) / 2 + 7, y); } c.line(p, P.night, 5, 0.6); return; }
    if (v) { down(70, 0, (y, i) => { const [a, b] = at(y + 8); c.put(box(-70, y, 140, 72), i % 2 ? '#7c8ca8' : '#64789c', undefined, 0.8); c.dab(box(a + 9, y + 14, b - a - 18, 42), '#465674'); c.line(poly(a + 9, y + 14, b - 9, y + 14), P.night, 2.4, 0.6); c.line(poly(a + 9, y + 56, b - 9, y + 56), '#ffffff', 2, 0.4); for (let x = a + 8; x < b; x += 15) for (const k of [7, 63]) c.dab(disc(x, y + k, 2.4), P.cream, 0.85); }); return; }
    sheet(c, '#b0604c'); down(9, 0, (y, i) => { for (let x = -70 + (i % 2) * 8; x < 70; x += 16) c.dab(box(x, y, 12, 6), '#ffffff', 0.13); }); c.put(box(-70, -4, 140, 22), '#5c6478', undefined, 0.6); c.dab(disc(0, 3, 18, 5), P.night, 0.8); down(96, 18, (y) => c.put(box(-70, y, 140, 10, 1), P.cream, undefined, 0.7)); down(192, 60, (y) => c.put(box(-70, y, 140, 28), P.cream, undefined, 0.3));
  },
  13(c, { v, hung }, at) {
    const green = ['#4fa070', '#6fc088', '#5fb07c', '#3f8f64'];
    if (hung) { sheet(c, '#3f8060'); leaves(c, at, 0, LONG, v ? 15 : 17, green); return; }
    trunk(c, at, 50);
    if (v) { const [a, b] = at(212); fronds(c, (a + b) / 2, 128, 0.72, 0.7); }
    fronds(c, 0, 0, 1);
  },
  14(c, { v, hung }) {
    const bricks = (cols: string[], from = 0) => down(16, from, (y, i) => { for (let x = -88 + (i % 2) * 16; x < 88; x += 32) { c.put(box(x, y, 31, 15, 0), cols[(i * 3 + floor(x / 32) + 9) % cols.length], undefined, 0.3); c.dab(box(x + 3, y + 3, 6, 4), '#ffffff', 0.3); } });
    if (hung && v) {
      sheet(c, '#5a6288'); down(32, 80, (y) => { c.dab(box(-14, y + 16, 28, 16), '#8c94b8'); c.dab(box(-6, y + 20, 12, 8), P.night, 0.7); }); bricks(['#6a78b8', '#7886c4'], 240);
      c.put(box(-40, 0, 80, 80, 0), P.brass, undefined, 0); c.put(box(-16, 14, 32, 48, 0), '#fff0b0', undefined, 0.3); c.glow(0, 38, 60, '#ffd880', 0.7); for (const y of [16, 60]) c.dab(box(-40, y, 80, 6), P.night, 0.45); return;
    }
    if (hung) { bricks(['#8a78c8', '#7866b4', '#9a88d4']); down(16, 0, (y, i) => { if (i % 3 === 1) c.dab(box(-8 + (i % 5) * 8 - 16, y + 4, 8, 8), P.mint, 0.9); }); return; }
    if (v) { sheet(c, '#8a5a4c'); down(24, 128, (y, i) => c.dab(box(i % 2 ? -10 : 2, y, 6, 14), P.night, 0.25)); c.put(box(-88, -20, 176, 148, 0), '#4fa070', undefined, 0); for (let y = 0, i = 0; y < 128; y += 16) for (let x = -64; x < 64; x += 16, i++) { const k = (i * 7 + y) % 5; c.dab(box(x, y, 16, 16), ['#5fb07c', '#4fa070', '#78c48c', '#3f8f64', '#5fb07c'][k]); if (k === 2) c.dab(box(x + 4, y + 4, 8, 8), P.coral); } return; }
    bricks(['#8c9cd0', '#7a8ac0', '#9cacdc']);
    for (const [y, h] of [[48, 28], [150, 40], [320, 40], [460, 40]]) { c.dab(box(-8, y, 16, h), '#241a50'); c.dab(box(-4, y - 8, 8, 8), '#241a50'); c.dab(box(-4, y + 4, 8, h - 10), P.lemon, 0.9); } for (const y of [112, 272]) c.dab(box(-90, y, 180, 8), '#ffffff', 0.3);
  },
  15(c, { v }) {
    if (v) {
      sheet(c, '#d8a070'); c.put(box(-60, -20, 120, 102), P.coral, undefined, 0); for (const x of [-15, -6, 4, 13]) c.line(new Path2D(`M${x * 0.2} 2Q${x * 1.5} 40 ${x} 86`), '#ffffff', 2.6, 0.35); c.dab(new Path2D('M-30 -10H30V22Q12 40 0 26Q-12 14-30 30Z'), P.lemon, 0.9);
      c.put(box(-60, 82, 120, 46), '#b8c4d8', undefined, 0.5); for (const y of [92, 114]) c.line(poly(-30, y, 30, y), P.night, 2.4, 0.4); c.line(poly(-4, 130, -4, 262), '#ffffff', 4, 0.4);
      c.put(box(-70, 262, 140, LONG), '#9cc8dc', undefined, 0.8); c.put(box(-70, 262, 140, 22, 3), '#d8ecf4', undefined, 0.5); c.dab(box(-70, 330, 140, LONG), P.sky, 0.75); c.dab(box(-34, 296, 8, 700, 4), '#ffffff', 0.5); down(90, 370, (y, i) => c.dab(disc(i % 2 ? 14 : -8, y, 22, 13), [P.coral, P.lemon, P.violet][i % 3], 0.45)); return;
    }
    sheet(c, P.lemon); for (const [x, w, a] of [[-30, 14, 0.18], [12, 24, 0.13]] as const) c.dab(box(x, 60, w, LONG), P.night, a); c.dab(box(-10, 78, 7, LONG), '#ffffff', 0.5);
    c.put(new Path2D('M-60-20H60V80Q46 66 34 80Q18 64 0 80Q-18 64-34 80Q-46 66-60 80Z'), '#f0cc9c', undefined, 0.6); c.dab(poly(-20, -20, 20, -20, 12, 24, -12, 24), P.violet); for (let k = 0; k < 6; k++) c.line(poly(-20 + k * 8, 72, -5 + k * 2.4, 34), '#c89868', 1.6, 0.6);
    down(420, 210, (y) => { c.put(box(-70, y, 140, 210), P.coral, undefined, 0.6); c.dab(box(-16, y, 8, 210), '#ffffff', 0.45); for (const q of [0, 188]) c.put(box(-70, y + q, 140, 22), P.brass, undefined, 0.4); });
  },
  16(c, { v }, at) {
    if (v) {
      sheet(c, P.cream); down(58, 0, (y, i) => { const col = [P.coral, '#4a9a9c', P.lemon, P.sky][i % 4], [a, b] = at(y + 50), m = (a + b) / 2; c.put(box(-90, y, 180, 58), col, undefined, 0.5); c.dab(box(-90, y + 15, 180, 13), '#fff4e0'); c.dab(poly(m - 24, y + 6, m - 17, y + 6, m - 13, y + 42, m - 20, y + 42), '#ffffff', 0.4); c.dab(box(-90, y - 1, 180, 6), '#6a4030', 0.75); c.dab(disc(m + 34, y + 20, 5, 8), P.night, 0.7); c.put(box(-90, y + 42, 180, 16), '#dfe8f0', undefined, 0.5); c.line(poly(-90, y + 50, 90, y + 50), col, 3.4); }); return;
    }
    sheet(c, '#c8ccd8'); c.line(poly(-1, 0, -1, 34), '#ffffff', 3);
    down(52, 34, (y, i) => { const k = i % 3, col = ['#b86a48', P.lemon, '#5fa860'][k]; c.put(box(-70, y, 140, 47, 8), col, 4, 0.5); if (!k) for (const q of [11, 23, 35]) c.line(poly(-44, y + q + 6, 44, y + q - 6), '#5a2c28', 4.4, 0.75); else if (k === 1) for (const x of [-16, 0, 16]) c.line(new Path2D(`M${x} ${y + 4}Q${x + 8} ${y + 24} ${x} ${y + 44}`), '#c8902c', 3, 0.6); else { c.dab(disc(-15, y + 15, 9, 6), '#ffffff', 0.45); c.line(new Path2D(`M8 ${y + 3}Q24 ${y + 24} 8 ${y + 44}`), '#3f7a4a', 3, 0.7); } });
  },
  17(c, { v, hung }, at) {
    if (hung && v) { sheet(c, P.brass); c.put(box(-70, 10, 140, 66), '#3f8a68', undefined, 0); c.dab(poly(-36, 12, -14, 12, -8, 76, -20, 76), '#ffffff', 0.3); c.put(box(-70, 8, 140, 9), P.brass, undefined, 0.4); c.glow(0, 6, 58, '#ffe0a0', 0.75); c.dab(box(-12, -6, 24, 15), '#fff4cc'); down(26, 98, (y) => c.dab(disc(0, y, 4, 7), P.night, 0.55)); c.put(box(-70, 250, 140, LONG), '#7a4a38', undefined, 0.8); down(60, 268, (y) => c.dab(box(-50, y, 100, 5), P.night, 0.25)); return; }
    if (hung) { sheet(c, '#3a4aa0'); down(34, 20, (y, i) => { const [a, b] = at(y), m = (a + b) / 2; c.line(new Path2D(`M${a + 7} ${y - 12}Q${a + 13} ${y + 8} ${a + 8} ${y + 26}`), '#a8b8f8', 4, 0.75); if (i % 2) { c.dab(disc(m + 8, y, 6), '#5a6ccc'); c.dab(disc(m + 6, y - 2, 2), '#ffffff', 0.8); } }); return; }
    if (v) { sheet(c, P.brass); c.put(box(-60, -20, 120, 60), '#7a4a38', undefined, 0); c.put(new Path2D('M0-6C18 16 16 40 0 42C-16 40-18 16 0-6Z'), P.orange, undefined, 0); c.dab(new Path2D('M0 10C9 24 8 38 0 39C-8 38-9 24 0 10Z'), P.lemon); c.glow(0, 22, 62, '#ffc060', 0.7); c.put(box(-60, 40, 120, 150), P.cream, undefined, 0.4); for (const [x, h] of [[-13, 60], [2, 96], [13, 44]]) c.put(box(x - 4, 36, 8, h, 4), '#ffffff', undefined, 0.5); for (const y of [190, 236]) c.dab(box(-60, y, 120, 5), '#ffffff', 0.5); down(56, 350, (y) => c.dab(box(-60, y, 120, 5), P.night, 0.28)); return; }
    down(34, 0, (y, i) => { const [a, b] = at(y + 12), col = ['#c0605c', '#4f8a90', '#d8a04c', '#7a5a9c', '#5f8f5c'][i % 5]; c.put(box(-90, y, 180, 34), col, undefined, 0.7); if (i % 3 === 2) { c.put(box(a - 6, y + 5, b - a - 6, 24, 2), '#f8ecd0', undefined, 0.3); for (const q of [11, 17, 23]) c.dab(box(a, y + q, b - a - 14, 1.6), '#a88a68', 0.6); } else { for (const x of [a + 10, b - 14]) c.dab(box(x, y, 5, 34), P.brass, 0.95); c.dab(box((a + b) / 2 - 12, y + 12, 24, 9, 2), P.cream, 0.85); } });
  },
  18(c, { v, hung }, at) {
    if (hung && v) { sheet(c, '#8c94b8'); c.put(box(-60, 0, 120, 58, 6), '#3c3468', undefined, 0.6); c.dab(box(-22, -6, 44, 16), '#fff4c0'); c.glow(0, 2, 62, '#ff9ad8', 0.8); for (const y of [24, 34, 44]) c.dab(box(-28, y, 56, 4), '#7a70b0'); c.put(box(-60, 74, 120, LONG), '#5a5488', undefined, 0.5); down(60, 78, (y) => { const [a, b] = at(y + 30); for (const [p, q] of [[a + 5, b - 5], [b - 5, a + 5]]) c.line(poly(p, y, q, y + 60), '#d8dcf0', 5); c.dab(box(-60, y - 3, 120, 6), '#d8dcf0'); for (const x of [a + 5, b - 5]) c.line(poly(x, y, x, y + 60), '#f0f2fc', 6); }); return; }
    if (hung) { sheet(c, '#7a4a3c'); c.put(box(-40, -20, 80, 62), P.lemon, undefined, 0); for (const y of [10, 26]) for (const x of [-13, 13]) c.put(disc(x, y, 4), P.cream, undefined, 0.3); down(14, 48, (y) => { if (y < 186) c.dab(box(-14, y, 28, 2.6), P.cream, 0.8); }); c.put(box(-80, 186, 160, 226), P.sky, undefined, 0.4); c.dab(new Path2D('M-30 200Q-60 260-20 300Q-70 350-20 412H-90V190Z'), '#ffffff', 0.35); c.put(box(-15, 250, 30, 12, 2), P.night, undefined, 0.3); c.put(box(-15, 330, 30, 12, 2), P.night, undefined, 0.3); for (const x of [-5, 0, 5]) c.line(poly(x, 20, x, 370), '#ffffff', 1.4, 0.9); c.put(box(-18, 366, 36, 9, 2), P.cream, undefined, 0.3); c.dab(box(-14, 412, 28, LONG), P.coral); down(24, 420, (y) => c.dab(poly(-14, y + 10, 0, y, 14, y + 10, 0, y + 20), P.lemon)); return; }
    if (v) { down(72, 0, (y, i) => { const [a, b] = at(y + 30), m = (a + b) / 2, r = min(29, (b - a) / 2 - 6); c.put(box(-90, y, 180, 72), ['#4a3f80', '#3c3468'][i % 2], undefined, 0.8); c.put(disc(m, y + 37, r), '#1e1640', undefined, 0.3); c.line(disc(m, y + 37, r - 1.5), [P.pink, P.sky, P.lemon][i % 3], 3); c.put(disc(m, y + 37, r * 0.55), '#6a5ea8', undefined, 0.4); c.put(disc(m, y + 37, r * 0.24), P.cream, undefined, 0.2); for (const x of [a + 7, b - 7]) for (const q of [8, 65]) c.dab(disc(x, y + q, 2.6), P.cream); }); return; }
    sheet(c, '#9ca4c4'); c.put(box(-60, -20, 120, 72), '#c8d0e4', undefined, 0); for (let y = 0; y < 54; y += 9) for (let x = -32 + (y % 2) * 4; x < 34; x += 9) c.dab(box(x, y, 6.4, 6.4, 1), '#5a5488', 0.8); c.put(box(-60, 52, 120, 14), P.lemon, undefined, 0.5); c.put(box(-60, 66, 120, 50), '#3c3468', undefined, 0.4); c.dab(box(-5, 80, 9, 15, 2), P.coral); c.line(poly(-3, 118, -3, 250), '#ffffff', 3, 0.6); c.put(box(-60, 250, 120, 18, 4), '#3c3468', undefined, 0.6);
    down(84, 268, (y, i) => { c.put(box(-70, y, 140, 84), i % 2 ? '#5a4a90' : '#6a58a4', undefined, 0.8); c.line(box(-42, y + 9, 84, 66, 3), '#c8d0e4', 3, 0.7); c.at(0, y + 42, 1, () => c.dab(poly(4, -24, -14, 4, -2, 4, -6, 24, 14, -6, 2, -6, 9, -24), P.lemon)); });
  },
  19(c, { v }, at) {
    if (v) { down(64, 22, (y, i) => { const [a, b] = at(y + 30), m = (a + b) / 2, k = i % 4, col = ['#4f9c84', '#c0587c', '#5f7cc0', '#d8904c'][k], tie = [P.coral, P.lemon, P.cream, P.violet][k]; c.put(box(-90, y, 180, 64), col, undefined, 0.8); if (k % 2) for (let n = 0; n < 9; n++) c.dab(disc(m - 44 + (n * 31) % 90, y + 20 + (n * 17) % 40, 4), '#ffffff', 0.5); else for (let x = -80; x < 80; x += 18) c.dab(poly(x, y + 15, x + 6, y + 15, x + 6, y + 64, x, y + 64), '#ffffff', 0.25); c.put(box(-90, y, 180, 15), mix(col, '#ffffff', 0.25), undefined, 0.4); c.put(box(m - 7, y, 14, 64), tie, undefined, 0.4); }); c.put(box(-60, -20, 120, 42), P.coral, undefined, 0); for (const s of [-1, 1]) c.dab(disc(s * 11, 11, 6, 5), '#8a2f44'); c.put(disc(0, 14, 5), P.lemon, undefined, 0.3); return; }
    // A bauble, an egg, a pumpkin and a heart-shaped box, on a cake.
    sheet(c, '#c0487c'); c.put(box(-90, -20, 180, 76), '#5f8ad0', undefined, 0); c.dab(box(-40, 22, 80, 10), '#ffffff', 0.85); c.dab(disc(-10, 12, 6), '#ffffff', 0.6); for (const x of [-18, -6, 6, 18]) c.dab(disc(x, 40, 3), P.lemon);
    c.put(box(-90, 56, 180, 70), P.lemon, undefined, 0.6); for (const [y, col] of [[72, P.pink], [98, P.mint]] as const) { const p = new Path2D(); for (let x = -40; x <= 40; x += 8) p.lineTo(x, y + ((x / 8) % 2 ? 7 : -3)); c.line(p, col, 5); }
    c.put(box(-90, 126, 180, 68), P.orange, undefined, 0.6); for (const x of [-24, 0, 24]) c.line(new Path2D(`M${x * 0.6} 126Q${x * 1.5} 160 ${x * 0.6} 194`), '#a8542c', 3, 0.6); for (const s of [-1, 1]) c.dab(poly(s * 9, 152, s * 24, 144, s * 23, 158), '#5a2430'); c.dab(poly(-24, 168, -10, 172, 0, 166, 10, 172, 24, 168, 12, 182, -12, 182), '#5a2430');
    c.put(box(-90, 194, 180, 82), '#e07898', undefined, 0.6); c.at(0, 236, 1, () => { c.put(new Path2D('M0 24C-42-8-24-34 0-14C24-34 42-8 0 24Z'), P.cream, undefined, 0.4); c.dab(new Path2D('M0 15C-28-6-16-22 0-8C16-22 28-6 0 15Z'), P.coral); });
    down(72, 276, (y, i) => { c.put(box(-90, y, 180, 72), i % 2 ? '#f4d0a8' : '#fbeee0', undefined, 0.7); for (let x = -60; x < 64; x += 20) c.put(box(x, y - 6, 19, 24 + ((x / 20 + i) % 2 ? 9 : 0), 9), i % 2 ? P.mint : P.pink, undefined, 0.3); for (let x = -40; x < 50; x += 20) c.dab(disc(x, y + 52, 4), P.lemon); });
  },
};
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
  const { whole } = cutting(look, q);
  g.save();
  g.clip(whole);
  WALLS[look](new Cut(g, K, seeded(look * 7 + q.v), loop), q, (d) => reach(look, q, d));
  // Thick card: lit along one edge, in shade along the other.
  g.lineJoin = 'round';
  for (const [by, col, w] of [[-5, 'rgba(20,8,50,0.3)', 13], [5, 'rgba(255,255,255,0.32)', 7]] as const) {
    g.save();
    g.translate(by, by > 0 ? 3 : 0);
    g.strokeStyle = col;
    g.lineWidth = w;
    g.stroke(whole);
    g.restore();
  }
  g.restore();
  baked.set(key, img);
  return img;
}
/** Paints walls ahead of time, so the first of a stage doesn't cost a frame. */
export function bakeWalls(look: number, loop: number, side: boolean) {
  for (const v of [0, 1]) for (const hung of side || look === 12 ? [true, false] : [false]) picture(look, loop, { v, hung });
}
/** One wall `len` long, in a space where its tip is at the origin and its root is straight down. */
export function drawWall(g: G, look: number, loop: number, q: Piece, len: number) {
  const img = picture(look, loop, q), h = Math.min(LONG, len) + TOP, { whole, cap } = cutting(look, q);
  g.save();
  g.beginPath();
  g.rect(-BULK - 40, -30, BULK * 2 + 80, len + 30);
  g.clip();
  g.save();
  g.translate(8, 5);
  g.fillStyle = 'rgba(10,4,32,0.4)';
  g.fill(whole);
  g.restore();
  g.drawImage(img, 0, 0, WIDE * K, h * K, -WIDE / 2, -TOP, WIDE, h);
  // Where the solid part ends, to the pixel: a pale cut edge inside a hot one, and a bright cap at the tip.
  g.lineJoin = 'round';
  for (const [col, w] of [['#1c0626', 8], [THREAT.rim, 4.4], ['#ffe9ee', 1.5]] as const) { g.strokeStyle = col; g.lineWidth = w; g.stroke(whole); }
  for (const [col, w] of [['#1c0626', 11], [C.lemon, 7]] as const) { g.strokeStyle = col; g.lineWidth = w; g.stroke(cap); }
  g.restore();
}
