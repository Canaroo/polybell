import { TAU, mix, poly, reg, type G } from './draw';
import { CARD as P, Cut, arch, block, box, bush, cog, deck, disc, dome, flower, house, pad, petals } from './paper';
import type { Mood } from './scenery';
import type { Live } from './sets';

/** Model landscapes for the stages seen from above, laid out one section at a time and never repeated. */
export const SECTION = 1200;
const W = 600;
/** Ground prints first (0), then roads and rivers (1), then everything that stands up (2). `y` runs down the screen. */
export interface Prop { y: number; reach: number; layer: number; seed: number; draw(c: Cut): void }
/** Traffic: one every `gap` units, in its `lane` beside the middle of the road, only in the areas in `in`. */
export interface Rider { reach: number; gap: number; speed: number; lane: number; shift?: number; in: number[]; draw(c: Cut): void }
type Road = [col: string, trim: string, dash?: string];
export interface Land {
  /** Ground, light and road for each of the three areas. */
  ground: string[]; mood: Mood[]; road?: Road[];
  cloud: string;
  /** Middle of the road at a height, and how wide it is. */
  path?: (y: number) => number; wide?: number;
  /** Colours of the gateways into the second and third area. */
  gate?: [string, string][];
  riders?: Rider[];
  lay(l: Plot, area: number, s: number): void;
}
/** Something that moves, before it has a place. */
export type Toy = Pick<Live, 'reach' | 'draw' | 'move' | 'roam'>;

/** Collects one section's props, keeping them out of each other's way and off the roads. */
export class Plot {
  readonly out: Prop[] = [];
  readonly live: Live[] = [];
  private taken: { x: number; y: number; r: number }[] = [];
  private readonly base: number;
  constructor(readonly c: Cut, private land: Land, private area: number, s: number) {
    this.base = -(s + 1) * SECTION;
    if (land.path) this.road(land.wide!, land.road![area]);
  }
  add(y: number, reach: number, layer: number, draw: (c: Cut) => void) {
    this.out.push({ y: y + this.base, reach, layer, seed: (this.c.r() * 1e9) | 0, draw });
  }
  at = (y: number) => this.land.path!(y + this.base);
  /** Loose sheets laid flat on the ground, for patches of another colour. */
  patches(n: number, cols: string[], lo: number, hi: number) {
    for (let i = 0; i < n; i++) {
      const x = this.c.num(-20, W + 20), y = ((i + this.c.r()) / n) * SECTION, s = this.c.num(lo, hi), col = cols[i % cols.length];
      this.add(y, s * 1.5, 0, (c) => c.at(x, 0, 1, () => {
        c.put(blob(c, s), col, undefined, 0.8);
        c.line(blob(c, s * 0.7), '#ffffff', 1.4, 0.14, [5, 7]);
      }));
    }
  }
  private road(wide: number, [col, trim, dash]: Road) {
    const { at } = this, step = 100;
    for (let y = step / 2; y < SECTION; y += step) {
      const run = (by = 0) => { const p = new Path2D(); for (let d = -70; d <= 70; d += 7) p.lineTo(at(y + d) + by, d); return p; };
      this.add(y, 95, 0.5, (c) => c.line(run(), '#1c0c40', wide + 18, 0.16));
      this.add(y, 90, 0.6, (c) => c.line(run(), trim, wide + 9));
      this.add(y, 90, 1, (c) => { c.line(run(), col, wide); });
      this.add(y, 90, 1.1, (c) => { for (const s of [-1, 1]) c.line(run(s * (wide / 2 - 4)), '#ffffff', 1.6, 0.12); });
      if (dash) for (const d of [-25, 25]) this.add(y + d, 40, 1.5, (c) => { const p = new Path2D(); for (let q = -11; q <= 11; q += 2) p.lineTo(at(y + d + q), q); c.line(p, dash, 3, 0.85); });
    }
  }
  /** Bits set into the road, `every` units apart. */
  inlay(every: number, draw: (c: Cut, i: number) => void) {
    for (let y = every / 2, i = 0; y < SECTION; y += every, i++) { const n = i; this.add(y, 20, 1.5, (c) => c.at(this.at(y), 0, 1, () => draw(c, n))); }
  }
  /** Room for something of this size here? */
  private free(x: number, y: number, r: number) {
    if (this.land.path && Math.abs(this.at(y) - x) < this.land.wide! / 2 + r + 6) return false;
    return !this.taken.some((t) => Math.hypot(t.x - x, t.y - y) < t.r + r);
  }
  /** Scatters up to `n` things of size `r` wherever there is room. Big ones lean toward the edges, so the middle stays calm. */
  scatter(n: number, r: number, draw: (c: Cut, i: number) => void, layer = 2, lo = 0, hi = W) {
    for (let i = 0, tries = 0; i < n && tries < n * 14; tries++) {
      const u = this.c.r() * 2 - 1, v = r > 12 ? Math.sign(u) * Math.abs(u) ** 0.62 : u;
      const x = lo + ((v + 1) / 2) * (hi - lo), y = this.c.num(r * 0.8, SECTION - r * 0.8), id = i;
      if (!this.free(x, y, r)) continue;
      this.taken.push({ x, y, r });
      this.add(y, r * 2 + 34, layer, (c) => c.at(x, 0, 1, () => draw(c, id)));
      i++;
    }
  }
  /** The roomiest place near height `y` for something of size `r`: clear of landmarks, the road and the edges. */
  roomy(y: number, r: number): [number, number] {
    let best: [number, number] = [100, y], most = -Infinity;
    for (let v = Math.max(r, y - 340); v <= Math.min(SECTION - r, y + 340); v += 34) for (let x = r + 14; x <= W - r - 14; x += 22) {
      const road = this.land.path ? Math.abs(this.at(v) - x) - this.land.wide! / 2 - r : 60;
      const clear = Math.min(60, road, ...this.taken.map((t) => Math.hypot(t.x - x, t.y - v) - t.r - r)) - Math.abs(v - y) * 0.02;
      if (clear > most) [best, most] = [[x, v], clear];
    }
    return best;
  }
  /** Marks a spot as used without drawing anything. */
  hold(x: number, y: number, r: number) { this.taken.push({ x, y, r }); }
  /** A landmark at the left (-1) or right (1) edge, clear of the road. Returns where it went. */
  mark(side: number, y: number, r: number, draw: (c: Cut) => void, layer = 2) {
    let x = side < 0 ? r + 8 : W - r - 8;
    if (this.land.path) {
      const bend = [-1, -0.5, 0, 0.5, 1].map((k) => this.at(y + k * r)), gap = this.land.wide! / 2 + r + 12;
      x = side < 0 ? Math.min(x, Math.min(...bend) - gap) : Math.max(x, Math.max(...bend) + gap);
    }
    this.hold(x, y, r);
    this.add(y, r * 1.6 + 60, layer, (c) => c.at(x, 0, 1, () => draw(c)));
    return x;
  }
  /** Something that moves. It is drawn above the props, so give it a clear spot. */
  toy(x: number, y: number, as: Toy) { this.live.push({ ...as, x, y: y + this.base, as }); }
  /** A moving landmark at one edge. */
  ride(side: number, y: number, as: Toy, under: (c: Cut) => void = () => {}) { this.toy(this.mark(side, y, as.reach * 0.9, under, 1.8), y, as); }
  gateway([a, b]: [string, string]) {
    this.add(SECTION - 8, 90, 3, (c) => arch(c, this.at(SECTION - 8), 0, this.land.wide! + 52, a, b));
  }
  get zone() { return this.area; }
}
export function blob(c: Cut, s: number, squash = 0.8) {
  const p = new Path2D(), n = 9, k = Array.from({ length: n }, () => c.num(0.75, 1.15));
  const at = (i: number): [number, number] => { const a = (i / n) * TAU, q = s * k[(i + n) % n]; return [Math.cos(a) * q, Math.sin(a) * q * squash]; };
  for (let i = 0; i <= n; i++) {
    const [x, y] = at(i), [u, v] = at(i + 1);
    if (!i) p.moveTo((x + u) / 2, (y + v) / 2);
    else p.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2);
  }
  return p;
}
export const wave = (mid: number, a: number, long: number, b: number, short: number) => (y: number) => mid + Math.sin((y / long) * TAU) * a + Math.sin((y / short) * TAU + 1) * b;
export const spin = (rate: number) => (g: G, t: number) => g.rotate(t * rate);
export const spots = (c: Cut, n: number, w: number, h: number, r: number, col: string) => { for (let i = 0; i < n; i++) c.dab(disc(c.num(-w, w), c.num(-h, h), r), col); };
/** Smoke or steam: three puffs that rise, swell and fade. */
export const smoke = (col: string, i: number): Toy => ({
  reach: 26, roam: 80,
  draw: (c) => { for (const [x, y, r] of [[-7, 3, 12], [8, 2, 11], [0, -7, 13]]) c.put(disc(x, y, r), col, undefined, 0.6, false); },
  move: (g, t) => { const k = (t * 0.22 + i / 3) % 1; g.translate(k * 26, -k * 74); g.scale(0.45 + k, 0.45 + k); g.globalAlpha = Math.min(k * 5, 1 - k) * 0.7; },
});
export const SMOKE = (col: string) => [0, 1, 2].map((i) => smoke(col, i));
export const chug = (l: Plot, x: number, y: number, puffs: Toy[]) => puffs.forEach((p) => l.toy(x, y, p));
/** Bobs and turns a little where it floats. */
export const float = (rate: number, by = 0) => (g: G, t: number) => { g.translate(Math.sin(t * rate + by) * 5, Math.cos(t * rate * 0.8 + by) * 4); g.rotate(Math.sin(t * rate * 0.7 + by) * 0.12); };
export const lampPost = (c: Cut) => { c.stand(disc(0, 0, 5), 26, P.plum); c.at(0, -28, 1, () => c.bulb(0, 0, 6)); };
const car = (col: string) => (c: Cut) => {
  c.dab(box(-9, -14, 22, 34, 6), '#1c0c40', 0.3);
  c.put(box(-11, -18, 22, 36, 7), col, 3, 0.5);
  c.put(box(-8, -7, 16, 17, 4), mix(col, '#ffffff', 0.4), undefined, 0.4);
  c.dab(box(-7, -11, 14, 5, 2), P.night, 0.8);
  for (const x of [-7, 7]) c.dab(disc(x, -17, 2.4), P.lemon);
};

// --- 1: village, park, harbour ------------------------------------------------------
const ROOFS = [P.coral, P.violet, P.sky, P.orange, P.pink], WALLS = [P.cream, '#f6d0a8', '#cfe4ee'];
const homes = (l: Plot, n: number) => l.scatter(n, 40, (c, i) => {
  house(c, 0, 0, c.num(50, 66), c.num(38, 46), c.num(18, 34), WALLS[i % 3], ROOFS[(i + l.zone) % 5]);
  if (i % 2) for (let k = 0; k < 6; k++) c.at(-34 + k * 9, 34, 1, () => c.stand(box(-3, -1.5, 6, 3, 1), 7, P.cream)); // garden fence
  else for (const x of [-26, -14, 18]) c.at(x, 32, 1, () => c.stand(petals(5, 5), 4, P.leaf));
});
const sandpit = (c: Cut) => {
  c.put(disc(0, 0, 84, 60), '#8a5a56'); c.put(disc(0, 0, 75, 52), '#f2cf94', undefined, 0); spots(c, 12, 50, 30, 2, '#c89a64');
  c.at(-20, 8, 1, () => { c.stand(box(-15, -12, 30, 24), 14, '#e8b878'); c.at(0, -14, 1, () => c.stand(box(-8, -6, 16, 12), 12, '#e8b878')); });
  c.at(34, 14, 1, () => c.stand(disc(0, 0, 12), 14, P.coral)); c.at(34, 0, 1, () => c.dab(disc(0, 0, 8), '#f2cf94'));
};
const pond = (c: Cut) => {
  c.put(disc(0, 0, 88, 62), P.cream); c.put(disc(0, 0, 80, 54), P.sky, undefined, 0); c.put(disc(-6, 4, 58, 36), '#98c8f0', undefined, 0);
  for (const r of [20, 34]) c.line(disc(-4, 4, r * 1.3, r * 0.8), '#ffffff', 1.6, 0.35, [12, 9]);
  for (const [x, y] of [[50, -20], [-52, 18], [2, 34]]) pad(c, x, y, 11, P.leaf, x > 0 ? P.pink : '');
  for (let i = 0; i < 7; i++) c.at(Math.cos(i * 0.9 + 2) * 86, Math.sin(i * 0.9 + 2) * 60, 1, () => c.stand(disc(0, 0, c.num(5, 9)), 4, P.grey));
};
const rowboat = (col: string, by: number): Toy => ({ reach: 34, move: float(0.8, by), draw(c) { c.stand(poly(0, -24, 11, -8, 10, 18, -10, 18, -11, -8), 6, col); c.at(0, -6, 1, () => { c.dab(poly(0, -16, 7, -5, 6, 13, -6, 13, -7, -5), P.brown, 0.8); c.dab(box(-8, 0, 16, 4), P.cream); }); } });
const sail = (col: string, by: number): Toy => ({ reach: 46, move: float(0.7, by), draw(c) { c.line(poly(-9, 24, -18, 40), P.cream, 2, 0.5); c.line(poly(9, 24, 18, 40), P.cream, 2, 0.5); c.stand(poly(0, -30, 14, -8, 12, 24, -12, 24, -14, -8), 8, P.cream); c.at(0, -8, 1, () => { c.stand(disc(0, 2, 2), 24, P.brown); c.at(0, -10, 1, () => c.put(poly(0, -20, 22, 8, 0, 14), col, 10)); }); } });
const roundabout: Toy = { reach: 62, move: spin(0.5), draw(c) { c.put(disc(0, 0, 54), P.violet); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; c.dab(poly(0, 0, Math.cos(a) * 50, Math.sin(a) * 50, Math.cos(a + 0.4) * 50, Math.sin(a + 0.4) * 50), i % 2 ? P.cream : P.coral); } for (let i = 0; i < 4; i++) c.put(disc(Math.cos(i * 1.57) * 36, Math.sin(i * 1.57) * 36, 8), P.lemon); c.put(disc(0, 0, 12), P.sky); } };
const mill: Toy = { reach: 60, move: spin(0.9), draw(c) { for (let i = 0; i < 4; i++) c.at(0, 0, 1, () => { c.put(poly(-4, 0, 4, 0, 13, -52, -13, -52), i % 2 ? P.cream : P.coral); for (const y of [-22, -36]) c.line(poly(-9, y, 9, y), '#1c0c40', 1.4, 0.3); }, (i / 4) * TAU); c.put(disc(0, 0, 10), P.lemon); } };
const parasol = (c: Cut, i: number) => {
  c.at(12, 16, 1, () => c.put(box(-9, -16, 18, 32, 3), [P.sky, P.lemon, P.pink][i % 3], undefined, 0.4));
  c.at(0, 0, 1, () => { c.stand(reg(8, 22), 14, P.cream); c.at(0, -14, 1, () => { for (let k = 0; k < 8; k += 2) { const a = (k / 8) * TAU - Math.PI / 2; c.dab(poly(0, 0, Math.cos(a) * 22, Math.sin(a) * 22, Math.cos(a + 0.785) * 22, Math.sin(a + 0.785) * 22), [P.coral, P.sky, P.violet][i % 3]); } c.dab(disc(0, 0, 3), P.lemon); }); });
};
const town: Land = {
  ground: ['#4f8f86', '#5d9a78', '#cda57c'], cloud: '#ffffff',
  mood: [{ tint: '#241a5c', wash: 0.28, lamps: 0.1 }, { tint: '#1c2458', wash: 0.28, lamps: 0 }, { tint: '#3a1c5c', wash: 0.28, lamps: 0.6 }],
  path: wave(262, 46, 1500, 14, 620), wide: 50,
  road: [['#7a6bb4', P.cream, P.cream], ['#b89a7c', P.cream], ['#8a6a70', '#f0d8b0', P.cream]],
  gate: [[P.coral, P.lemon], [P.sky, P.cream]],
  riders: [
    { reach: 26, gap: 620, speed: -26, lane: 12, in: [0, 2], draw: car(P.coral) }, { reach: 26, gap: 620, speed: -26, lane: 12, shift: 0.42, in: [0, 2], draw: car(P.lemon) },
    { reach: 26, gap: 690, speed: 34, lane: -12, in: [0, 2], draw: car(P.sky) }, { reach: 26, gap: 690, speed: 34, lane: -12, shift: 0.56, in: [0, 2], draw: car(P.mint) },
  ],
  lay(l, z, s) {
    const side = s % 2 ? 1 : -1;
    if (z === 0) {
      l.patches(9, ['#5a9e8e', '#478479', '#69a88f'], 70, 130);
      l.mark(side, 330, 78, (c) => { // church square with a clock tower
        c.put(reg(8, 78), '#d8c4a8', undefined, 0.6); for (let i = 1; i < 4; i++) c.line(reg(8, i * 19), '#a8907c', 1.5, 0.5);
        house(c, 12, 14, 74, 48, 34, P.cream, P.plum); c.at(-36, 6, 1, () => { c.stand(box(-15, -15, 30, 30, 2), 74, P.cream); c.at(0, -52, 1, () => { c.put(disc(0, 14, 9), '#ffffff', undefined, 0.3); c.line(poly(0, 14, 0, 8), P.night, 1.8); c.line(poly(0, 14, 4, 15), P.night, 1.8); }); c.at(0, -74, 1, () => { c.stand(poly(-18, 14, 18, 14, 0, -26), 4, P.coral, 0); }); });
      });
      l.ride(-side, 760, mill, (c) => { c.at(0, 26, 1, () => c.stand(reg(8, 26), 40, P.cream)); c.at(0, -14, 1, () => c.stand(reg(8, 28), 6, P.coral)); });
      l.mark(side, 1010, 66, (c) => { // market stalls round a well
        for (const [x, y, col] of [[-34, -26, P.coral], [34, -26, P.sky], [-34, 34, P.lemon], [34, 34, P.pink]] as const) c.at(x, y, 1, () => { c.stand(box(-24, -16, 48, 32, 2), 18, P.cream); c.at(0, -18, 1, () => { for (let i = 0; i < 5; i++) c.dab(box(-24 + i * 10, -16, 5, 32), col); }); for (let i = 0; i < 4; i++) c.dab(disc(-16 + i * 11, 12, 4), [P.coral, P.leaf, P.lemon, P.orange][i]); });
        c.stand(disc(0, 4, 11), 9, P.grey); c.dab(disc(0, -5, 7), P.night);
      });
      homes(l, 24);
      l.scatter(5, 24, (c, i) => block(c, 0, 0, 30, c.num(16, 26), ROOFS[i % 5], i));
      l.scatter(5, 8, lampPost);
    } else if (z === 1) {
      l.patches(10, ['#69a884', '#528c6c', '#7ab48a'], 80, 140);
      const x = l.mark(side, 270, 90, s % 3 ? pond : sandpit);
      if (s % 3) { l.toy(x - 26, 262, rowboat(P.coral, 0)); l.toy(x + 22, 284, rowboat(P.lemon, 2)); }
      l.ride(-side, 480, roundabout, (c) => c.put(disc(0, 0, 66), '#d8b48c', undefined, 0.6));
      l.mark(side, 700, 84, (c) => { // slide and swings
        c.put(blob(c, 88), '#d8b48c', undefined, 0.6);
        c.stand(box(-60, -18, 26, 36, 3), 44, P.lemon); c.put(poly(-36, -56, -36, -30, 46, 32, 62, 14), P.coral); c.put(poly(-36, -50, -36, -38, 50, 24, 56, 18), P.pink, undefined, 0);
        for (let i = 0; i < 4; i++) c.dab(box(-57, -20 + i * 10 - 6, 20, 4), P.violet);
        c.at(6, -44, 1, () => { for (const q of [-36, 36]) c.at(q, 0, 1, () => c.stand(disc(0, 0, 4), 34, P.violet)); c.put(box(-38, -38, 76, 6, 3), P.violet); for (const q of [-16, 14]) { c.line(poly(q - 6, -33, q - 6, -8), P.cream, 1.6); c.line(poly(q + 6, -33, q + 6, -8), P.cream, 1.6); c.put(box(q - 9, -10, 18, 7, 2), P.sky, undefined, 0.6); } });
      });
      l.mark(-side, 930, 72, (c) => { // bandstand
        c.stand(reg(8, 66), 10, P.cream); c.at(0, -10, 1, () => { for (let i = 0; i < 8; i++) c.at(Math.cos((i + 0.5) * 0.785) * 52, Math.sin((i + 0.5) * 0.785) * 52, 1, () => c.stand(disc(0, 0, 3), 30, P.violet)); c.at(0, -30, 1, () => { for (let k = 0; k < 4; k++) c.at(0, -k * 7, 1, () => c.stand(reg(8, 62 - k * 17), 6, k % 2 ? P.cream : P.coral)); for (let i = 0; i < 8; i++) c.bulb(Math.cos(i * 0.785) * 58, Math.sin(i * 0.785) * 58, 2.6); }); });
      });
      l.scatter(5, 32, (c, i) => { // picnics
        c.at(0, 0, 1, () => { c.put(box(-24, -20, 48, 40, 2), P.cream, undefined, 0.5); for (let q = 0; q < 4; q++) { c.dab(box(-24 + q * 12, -20, 6, 40), [P.coral, P.sky, P.violet][i % 3], 0.6); c.dab(box(-24, -20 + q * 10, 48, 5), [P.coral, P.sky, P.violet][i % 3], 0.4); } c.stand(box(-9, -7, 18, 13, 3), 9, '#c98a5a'); for (const [x, y] of [[14, 10], [-14, 12], [15, -10]]) c.put(disc(x, y, 5), '#ffffff', undefined, 0.3); }, i * 0.7);
      });
      homes(l, 4);
      l.scatter(4, 8, lampPost);
    } else {
      const sea = l.at(0) > 0 ? 452 : 0;
      for (let y = 50; y < SECTION; y += 100) l.add(y, 120, 0.3, (c) => { // the shore, then the water
        for (const [by, col] of [[0, '#ecd0a0'], [26, '#8fc8d8'], [40, '#5f9cc8']] as const) { const p = new Path2D(); for (let d = -56; d <= 56; d += 8) p.lineTo(sea + by + Math.sin((y + d) * (TAU / 400)) * 12, d); p.lineTo(W + 40, 56); p.lineTo(W + 40, -56); c.dab(p, col); }
        for (let i = 0; i < 2; i++) c.line(poly(520 + i * 40, -20 + i * 40, 531 + i * 40, -27 + i * 40, 542 + i * 40, -20 + i * 40), P.cream, 2, 0.5);
      });
      for (const y of [260, 860]) {
        l.hold(500, y, 60);
        l.add(y, 90, 2, (c) => { deck(c, 505, 0, 170, 34, 9); for (const x of [440, 540]) c.at(x, -4, 1, () => c.stand(box(-9, -9, 18, 18, 2), 16, [P.orange, P.sky][x > 500 ? 1 : 0])); });
        l.toy(545, y + 70, sail(y > 500 ? P.pink : P.coral, y)); l.toy(545, y - 82, sail(y > 500 ? P.lemon : P.violet, y + 1));
        l.hold(545, y + 70, 40); l.hold(545, y - 82, 40);
      }
      l.mark(-1, 240, 72, (c) => { // lighthouse
        c.stand(blob(c, 72), 12, P.grey); c.at(0, -6, 1, () => { for (let k = 0; k < 5; k++) c.at(0, -k * 20, 1, () => c.stand(disc(0, 0, 28 - k * 2.6), 20, k % 2 ? P.coral : P.cream)); c.at(0, -100, 1, () => { c.stand(disc(0, 0, 21), 5, P.plum); c.bulb(0, -8, 11); c.glow(0, -8, 120, P.lemon, 0.35); c.at(0, -16, 1, () => c.stand(reg(8, 13), 7, P.coral)); }); });
      });
      l.mark(-1, 700, 66, (c) => { // fish market crates and nets
        c.put(box(-60, -44, 120, 88, 4), '#9a7a70', undefined, 0.6);
        for (let i = 0; i < 8; i++) c.at(-42 + (i % 4) * 28, i < 4 ? -16 : 22, 1, () => { c.stand(box(-11, -9, 22, 18, 2), 9 + (i % 3) * 7, ['#c98a5a', P.sky, P.orange][i % 3]); });
        for (let i = -2; i < 3; i++) { c.line(poly(-50, 44 + i * 5, 50, 36 + i * 5), P.cream, 1, 0.5); c.line(poly(i * 20 - 6, 30, i * 20 + 6, 54), P.cream, 1, 0.5); }
      });
      l.scatter(7, 30, (c, i) => { // striped beach huts
        c.stand(box(-19, -18, 38, 36, 2), 26, P.cream); for (let k = 0; k < 4; k++) c.dab(box(-17 + k * 10, -8, 5, 26), ROOFS[i % 5]); c.dab(box(-6, 0, 12, 18, 2), P.night, 0.7);
        c.at(0, -26, 1, () => { c.put(poly(-23, 0, 23, 0, 23, 22, -23, 22), ROOFS[i % 5], undefined, 0.5); c.put(poly(-23, -22, 23, -22, 23, 0, -23, 0), mix(ROOFS[i % 5], '#ffffff', 0.25), undefined, 0); });
      }, 2, 0, 430);
      l.scatter(10, 24, parasol, 2, 0, 440);
      l.scatter(5, 8, lampPost, 2, 0, 430);
      l.scatter(16, 8, (c, i) => (i % 2 ? c.put(petals(5, 7), P.pink, undefined, 0.4) : c.put(dome(0, 3, 7), P.cream, undefined, 0.4)), 1.6, 0, 440);
      return;
    }
    l.scatter(z ? 34 : 20, 17, (c, i) => bush(c, 0, 0, c.num(15, 20), [P.leaf, P.pine, '#8fc47a', '#e89a7a'][i % 4]));
    l.scatter(56, 7, (c, i) => flower(c, 0, 0, c.num(5, 7), [P.cream, P.pink, P.lemon, P.coral][i % 4]), 1.6);
    l.scatter(26, 6, (c) => { for (const a of [-0.4, 0, 0.4]) c.at(0, 0, 1, () => c.dab(poly(-1.6, 0, 1.6, 0, 0, -11), '#8fd0a0', 0.7), a); }, 1.6);
  },
};

// --- 2: lagoon, canyon, lantern valley -------------------------------------------------
const ROCK = ['#a85a5a', '#c8705f', '#e08a68', '#f0a878', '#f8c898'];
const pine = (c: Cut, s: number, col: string) => { // a cone of folded paper from above
  c.stand(reg(8, s), s * 0.5, col);
  c.at(0, -s * 0.5, 1, () => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU - Math.PI / 2; c.dab(poly(0, -s * 0.5, Math.cos(a) * s, Math.sin(a) * s, Math.cos(a + 0.785) * s, Math.sin(a + 0.785) * s), i % 2 ? '#ffffff' : '#1c0c40', 0.16); } });
};
/** Paper mesas: the same outline stepped upward, like contour lines cut from card. */
const mesa = (c: Cut, s: number, steps: number, top: (c: Cut) => void) => {
  const k = Array.from({ length: 10 }, () => c.num(0.78, 1.12));
  for (let i = 0; i < steps; i++) {
    const q = s * (1 - i / (steps + 0.6)), pts = k.flatMap((m, j) => { const a = (j / 10) * TAU; return [Math.cos(a) * q * m * 1.15, Math.sin(a) * q * m * 0.82]; });
    c.at(0, -i * 15, 1, () => { c.stand(poly(...pts), 13, ROCK[i % 5]); if (i) for (let j = 0; j < 5; j++) c.dab(disc(c.num(-q, q) * 0.6, c.num(-q, q) * 0.4, c.num(1.5, 4)), ROCK[(i + 4) % 5], 0.5); });
  }
  c.at(0, -steps * 15 + 2, 1, () => top(c));
};
const pagoda = (c: Cut, s: number, col: string, floors = 3) => {
  for (let i = 0; i < floors; i++) c.at(0, -i * 20, 1, () => {
    const q = s * (1 - i * 0.24);
    c.stand(box(-q * 0.6, -q * 0.5, q * 1.2, q, 2), 13, P.cream); for (const x of [-0.36, 0.1]) c.pane(q * x, q * 0.5 - 11, q * 0.26, 8);
    c.at(0, -13, 1, () => { const p = poly(-q, -q * 0.72, 0, -q * 0.84, q, -q * 0.72, q * 0.88, 0, q, q * 0.72, 0, q * 0.6, -q, q * 0.72, -q * 0.88, 0); c.stand(p, 5, col); c.at(0, -5, 1, () => { c.line(poly(-q, -q * 0.72, q, q * 0.72), '#ffffff', 1.4, 0.35); c.line(poly(q, -q * 0.72, -q, q * 0.72), '#ffffff', 1.4, 0.35); }); });
  });
  c.at(0, -floors * 20 - 2, 1, () => c.stand(disc(0, 0, 4), 9, P.lemon));
};
const crane = (c: Cut, i: number) => {
  const col = [P.pink, P.cream, P.lemon, P.mint, P.violet][i % 5];
  c.at(9, 16, 1, () => c.dab(poly(0, -26, 9, -4, 34, 10, 4, 8, 0, 28, -4, 8, -34, 10, -9, -4), '#1c0c40', 0.32), i);
  c.at(0, 0, 1, () => { c.put(poly(0, 0, 38, 12, 8, -8), col); c.put(poly(0, 0, -38, 12, -8, -8), mix(col, '#1c0c40', 0.16)); c.put(poly(-7, -4, 0, -30, 7, -4, 0, 8), mix(col, '#ffffff', 0.35), 0); c.put(poly(-5, 4, 5, 4, 0, 28), col, 0); }, i);
};
const folded = (cols: string[], rate: number): Toy => ({ reach: 60, move: spin(rate), draw(c) { for (let i = 0; i < 4; i++) c.at(0, 0, 1, () => { c.put(poly(0, 0, 0, -50, 30, -26), cols[i]); c.put(poly(0, 0, 0, -50, 12, -30), P.cream, undefined, 0); }, (i / 4) * TAU); c.put(disc(0, 0, 6), P.cream); } });
const MILLS = [folded([P.coral, P.lemon, P.mint, P.pink], 0.7), folded([P.violet, P.sky, P.orange, P.cream], -0.6)];
const paperBoats = [P.coral, P.lemon, P.pink].map((col, i): Toy => ({
  reach: 46, roam: 60,
  move: (g, t) => { g.translate(Math.sin(t * 0.25 + i * 2) * 26, Math.cos(t * 0.2 + i) * 30); g.rotate(Math.sin(t * 0.25 + i * 2 + 1.5) * 0.35); },
  draw(c) { c.line(poly(-10, 26, -20, 42), P.cream, 2, 0.5); c.line(poly(10, 26, 20, 42), P.cream, 2, 0.5); c.stand(poly(0, -30, 15, -6, 11, 22, -11, 22, -15, -6), 8, P.cream, 0); c.at(0, -10, 1, () => c.stand(poly(0, -14, 8, 6, -8, 6), 12, col, 0)); },
}));
const lotus = [P.coral, P.orange, P.pink].map((col, i): Toy => ({
  reach: 44, roam: 20, move: float(0.6, i * 2),
  draw(c) { for (const [r, a] of [[42, 0.08], [30, 0.13], [20, 0.2]]) c.dab(disc(0, 0, r), P.lemon, a); c.put(petals(8, 20), col, undefined, 0.6); c.put(petals(6, 13), mix(col, '#ffffff', 0.35), undefined, 0.4); c.dab(disc(0, 0, 7), P.lemon); c.dab(disc(0, 0, 4), '#ffffff'); },
}));
const canyon: Land = {
  ground: ['#4a98b4', '#3f82a8', '#3c5f9c'], cloud: '#ffffff',
  mood: [{ tint: '#1a2260', wash: 0.28, lamps: 0 }, { tint: '#4a1e54', wash: 0.30, lamps: 0.2 }, { tint: '#180e48', wash: 0.42, lamps: 1 }],
  lay(l, z, s) {
    for (let y = 25; y < SECTION; y += 50) l.add(y, 30, 0, (c) => { for (let x = -20 + ((y / 50) % 2 | 0) * 34; x < W + 30; x += 68) c.line(poly(x, 0, x + 13, -7, x + 26, 0), '#a8d8e8', 2.2, 0.36); });
    l.patches(8, z === 2 ? ['#44699f', '#35568e'] : ['#5aa8c0', '#4490b0'], 80, 150);
    const side = s % 2 ? 1 : -1;
    if (z === 0) {
      const isle = (n: number, y: number, r: number, top: (c: Cut) => void) => l.mark(n, y, r, (c) => { c.put(blob(c, r * 1.12), '#8fd0d8', undefined, 0, false); c.stand(blob(c, r), 9, '#f0d8a4'); c.at(0, -9, 1, () => { c.put(blob(c, r * 0.72), P.leaf, undefined, 0.7); top(c); }); });
      isle(side, 200, 84, (c) => { pagoda(c, 30, P.coral, 2); for (const [x, y] of [[-46, 6], [42, 18], [-24, 34]]) c.at(x, y, 1, () => pine(c, 14, P.pine)); });
      isle(-side, 480, 72, (c) => { for (let i = 0; i < 5; i++) c.at(Math.cos(i * 1.3) * 34, Math.sin(i * 1.3) * 22, 1, () => pine(c, 15, i % 2 ? P.leaf : P.pine)); house(c, 0, 0, 38, 30, 16, P.cream, P.violet); });
      l.ride(side, 640, MILLS[s % 2], (c) => { c.stand(blob(c, 44), 9, '#f0d8a4'); c.at(0, -9, 1, () => c.stand(disc(0, 0, 12), 18, P.cream)); });
      isle(-side, 1000, 88, (c) => { for (let i = 0; i < 3; i++) c.at(-34 + i * 34, i % 2 ? 14 : -10, 1, () => mesa(c, 26, 3, () => {})); });
      l.add(845, 90, 2, (c) => deck(c, side < 0 ? 40 : 560, 0, 150, 26));
      l.hold(side < 0 ? 40 : 560, 845, 60);
      l.scatter(14, 16, (c, i) => pad(c, 0, 0, c.num(11, 16), i % 2 ? P.leaf : P.pine, i % 3 ? '' : P.pink));
      for (let i = 0; i < 3; i++) l.toy(l.c.num(120, 480), 260 + i * 330, paperBoats[i]);
    } else if (z === 1) {
      const fall = (c: Cut, y: number) => { c.put(poly(-13, y, 13, y, 19, y + 78, -19, y + 78), '#a8dcf0', undefined, 0.5); for (let i = 0; i < 5; i++) c.dab(poly(-10 + i * 5, y, -8 + i * 5, y, -13 + i * 7, y + 78, -16 + i * 7, y + 78), '#ffffff', 0.75); for (let i = 0; i < 9; i++) c.put(disc(-24 + i * 6, y + 78 + (i % 2) * 6, 8), '#f0faff', undefined, 0.3); };
      const peaks: [number, number, number, number][] = [[side, 170, 118, 5], [-side, 420, 104, 4], [side, 690, 124, 5], [-side, 980, 112, 4]];
      peaks.forEach(([n, y, r, steps], i) => l.mark(n, y, r, (c) => {
        mesa(c, r, steps, () => { if (i === 2) pagoda(c, 24, P.coral); else for (let q = 0; q < 3; q++) c.at((q - 1) * r * 0.16, (q % 2) * 8, 1, () => pine(c, 13, q % 2 ? P.leaf : P.pine)); });
        if (i === 0 || i === 3) c.at(n * -r * 0.34, 0, 1, () => fall(c, -steps * 7));
      }));
      l.add(560, 90, 2.5, (c) => { for (let i = 0; i < 22; i++) c.at(-10 + i * 30, Math.sin((i / 21) * Math.PI) * 24 - 20, 1, () => c.stand(box(-13, -14, 26, 28, 2), 7, i % 2 ? P.cream : P.coral)); for (const q of [-16, 16]) { const p = new Path2D(); for (let i = 0; i < 22; i++) p.lineTo(-10 + i * 30, Math.sin((i / 21) * Math.PI) * 24 - 38 + q); c.line(p, P.brown, 2.4); } });
      l.hold(300, 560, 60);
      l.scatter(5, 26, crane, 2, 90, 510);
      l.scatter(9, 20, (c, i) => { c.stand(blob(c, 20), 10, ROCK[1 + (i % 4)]); c.at(0, -11, 1, () => pine(c, 10, i % 2 ? P.leaf : P.pine)); });
      l.toy(300, 820, paperBoats[s % 3]); l.toy(280, 260, paperBoats[(s + 1) % 3]);
    } else {
      const stilt = (n: number, y: number, col: string, floors: number) => l.mark(n, y, 70, (c) => {
        deck(c, 0, 10, 130, 96, 12, '#a87860'); c.at(0, -14, 1, () => pagoda(c, 40, col, floors));
        for (const x of [-52, 52]) c.at(x, 44, 1, () => { c.stand(disc(0, 0, 3), 26, P.brown); c.at(0, -28, 1, () => { c.put(disc(0, 0, 8, 10), P.orange, undefined, 0.5); c.bulb(0, 0, 5, P.lemon); c.glow(0, 0, 60, P.orange, 0.4); }); });
      });
      stilt(side, 220, P.coral, 3); stilt(-side, 520, P.violet, 2); stilt(side, 820, P.plum, 2); stilt(-side, 1080, P.coral, 3);
      l.add(680, 120, 2.5, (c) => { // lanterns strung from bank to bank
        const p = new Path2D(), y = (x: number) => -30 + (1 - ((x - 300) / 330) ** 2) * 36; for (let x = -20; x <= 620; x += 20) p.lineTo(x, y(x)); c.line(p, P.cream, 2, 0.7);
        for (let i = 0; i < 11; i++) { const x = 20 + i * 56; c.at(x, y(x) + 12, 1, () => { c.put(disc(0, 0, 9, 11), [P.coral, P.lemon, P.pink, P.orange][i % 4], undefined, 0.6); c.bulb(0, 0, 4); }); }
      });
      for (let i = 0; i < 9; i++) l.toy(l.c.num(110, 490), 90 + i * 128, lotus[i % 3]);
      l.scatter(16, 16, (c, i) => pad(c, 0, 0, c.num(11, 17), i % 2 ? '#4f9a8a' : P.pine, i % 4 ? '' : P.pink));
      l.scatter(5, 30, (c, i) => { c.stand(blob(c, 28), 9, ROCK[i % 3]); c.at(0, -9, 1, () => { pine(c, 13, P.pine); c.at(-16, 8, 1, () => pine(c, 9, P.leaf)); }); });
      return;
    }
    l.scatter(16, 11, (c, i) => { if (i % 3) pad(c, 0, 0, 10, P.leaf, i % 2 ? P.pink : ''); else c.stand(blob(c, 9), 7, ROCK[2]); });
  },
};

// --- 3: sweet market, factory, bubble works ----------------------------------------------
const SWEET = [P.pink, P.mint, P.lemon, P.sky, P.orange, P.violet];
const sweet = (c: Cut, i: number, s: number) => {
  const col = SWEET[i % 6];
  if (i % 4 === 0) { c.stand(disc(0, 0, s), s * 0.7, col); c.at(0, -s * 0.7, 1, () => { c.dab(disc(-s * 0.3, -s * 0.3, s * 0.3), '#ffffff', 0.6); }); }
  else if (i % 4 === 1) { c.put(poly(-s * 1.9, -s * 0.7, -s * 0.8, 0, -s * 1.9, s * 0.7), col); c.put(poly(s * 1.9, -s * 0.7, s * 0.8, 0, s * 1.9, s * 0.7), col); c.stand(disc(0, 0, s), 5, col); c.at(0, -5, 1, () => { for (const x of [-0.45, 0.25]) c.dab(box(s * x, -s * 0.8, s * 0.24, s * 1.6, 2), P.cream, 0.85); }); }
  else if (i % 4 === 2) { c.stand(disc(0, 0, s * 1.15), 7, '#e0a870'); c.at(0, -7, 1, () => { c.put(petals(9, s * 0.95, 0.42), col, undefined, 0); c.dab(disc(0, 0, s * 0.34), '#6a3a56'); for (let k = 0; k < 9; k++) c.dab(box(Math.cos(k * 0.7) * s * 0.7, Math.sin(k * 0.7) * s * 0.7, 4, 2), P.cream); }); }
  else { c.stand(box(-s, -s * 0.8, s * 2, s * 1.6, 3), 9, '#8a5046'); c.at(0, -9, 1, () => { for (const x of [-0.5, 0.5]) c.dab(box(s * x - s * 0.38, -s * 0.55, s * 0.76, s * 1.1, 2), '#b87a64'); }); }
};
/** Eight sweets riding one belt, `dir` 1 to the right. */
const CARGO = [1, -1].map((dir) => Array.from({ length: 9 }, (_, i): Toy => ({
  reach: 34, roam: 0, draw: (c) => sweet(c, i, 15),
  move: (g, t) => g.translate((((i * 76 + dir * t * 26) % 684) + 684) % 684 - 342, 0),
})));
const vat = (c: Cut, col: string) => {
  c.stand(disc(0, 0, 66, 54), 38, '#b8a8dc'); c.at(0, -38, 1, () => { c.put(disc(0, 0, 57, 46), col, undefined, 0); for (let k = 1; k < 4; k++) c.line(disc(k * 3, k * 2, 50 - k * 13, 40 - k * 11), P.cream, 3.5, 0.6); c.put(box(-60, -5, 120, 9, 3), P.grey, undefined, 0.6); c.put(disc(0, 0, 9), P.brass, undefined, 0.4); });
  for (let i = 0; i < 6; i++) c.bulb(-46 + i * 18, 40 - Math.abs(i - 2.5) * 5, 2.6);
};
const lolly = (c: Cut, i: number) => c.at(0, 0, 1, () => { c.stand(box(-4, 10, 8, 62, 3), 4, P.cream); c.stand(disc(0, -8, 32), 9, SWEET[i % 6]); c.at(0, -17, 1, () => { const p = new Path2D(); for (let a = 0; a < 15; a += 0.2) p.lineTo(Math.cos(a) * a * 1.9, Math.sin(a) * a * 1.9); c.line(p, P.cream, 5, 0.85); }); }, (i % 3) * 0.3 - 0.3);
const stick = (c: Cut, i: number) => { const p = new Path2D(); p.moveTo(-14, 38); p.lineTo(-14, -14); p.arc(4, -14, 18, Math.PI, 0); c.at(5, 8, 1, () => c.line(p, '#1c0c40', 15, 0.3)); c.line(p, P.cream, 14); c.line(p, i % 2 ? P.coral : P.leaf, 14, 1, [9, 13]); };
const gumdrop = (c: Cut, i: number) => { const col = SWEET[i % 6]; for (let k = 0; k < 5; k++) c.at(0, -k * 6, 1, () => c.stand(disc(0, 0, 25 - k * k * 0.95, 21 - k * k * 0.8), 6, mix(col, '#ffffff', k * 0.07))); for (let k = 0; k < 9; k++) c.dab(disc(Math.cos(k * 2.4) * 14, -16 + Math.sin(k * 1.7) * 13, 1.3), '#ffffff', 0.6); c.dab(disc(-7, -33, 4, 3), '#ffffff', 0.7); };
const cogs = (r: number, rate: number, face: string): Toy => ({ reach: r * 1.35, move: spin(rate), draw(c) { c.put(cog(r, 12), P.brass); c.put(disc(0, 0, r * 0.75), face, undefined, 0.4); for (let i = 0; i < 5; i++) c.dab(disc(Math.cos(i * 1.257) * r * 0.46, Math.sin(i * 1.257) * r * 0.46, r * 0.15), '#6a3a56'); c.put(disc(0, 0, r * 0.19), P.lemon); } });
const SWIRL: Toy = { reach: 66, move: spin(-0.5), draw(c) { c.put(disc(0, 0, 54), P.cream); for (let i = 0; i < 8; i++) { const p = new Path2D(); p.moveTo(0, 0); p.quadraticCurveTo(34, 10, Math.cos(0.7) * 54, Math.sin(0.7) * 54); p.arc(0, 0, 54, 0.7, 1.09); p.quadraticCurveTo(16, 24, 0, 0); c.at(0, 0, 1, () => c.dab(p, i % 2 ? P.coral : P.pink), (i / 8) * TAU); } } };
const COGS = [cogs(48, 0.45, P.orange), cogs(34, -0.62, P.pink)];
const suds = [16, 11, 21].map((r, i): Toy => ({
  reach: 30, roam: 90,
  draw(c) { c.dab(disc(0, 0, r), '#ffffff', 0.2); c.line(disc(0, 0, r), P.cream, 2, 0.8); c.line(disc(0, 0, r * 0.8), P.pink, 1.4, 0.4); c.dab(disc(-r * 0.35, -r * 0.35, r * 0.2), '#ffffff', 0.95); },
  move: (g, t) => { const k = (t * 0.13 + i * 0.37) % 1; g.translate(Math.sin(t + i * 3) * 16, 60 - k * 130); g.globalAlpha = Math.min(1, k * 6, (1 - k) * 6); },
}));
const pipe = (c: Cut, pts: number[], col: string) => { const open = new Path2D(); for (let i = 0; i < pts.length; i += 2) open.lineTo(pts[i], pts[i + 1]); c.at(4, 9, 1, () => c.line(open, '#1c0c40', 17, 0.32)); c.line(open, mix(col, '#1c0c40', 0.35), 17); c.line(open, col, 12); c.at(-2, -3, 1, () => c.line(open, '#ffffff', 2.6, 0.5)); for (let i = 0; i < pts.length; i += 2) c.put(disc(pts[i], pts[i + 1], 11), P.brass, undefined, 0.4); };
const works: Land = {
  ground: ['#8a5096', '#8a4a94', '#5a7fae'], cloud: '#ffffff',
  mood: [{ tint: '#1a0c4c', wash: 0.35, lamps: 0.9 }, { tint: '#260c44', wash: 0.32, lamps: 0.6 }, { tint: '#122a5c', wash: 0.30, lamps: 0.25 }],
  path: wave(306, 40, 1400, 14, 520), wide: 60,
  road: [['#6a3a44', '#f6d0b0'], ['#6a3a44', '#f6d0b0'], ['#8fc8e4', '#e8f6fa']],
  gate: [[P.pink, P.cream], [P.sky, P.mint]],
  lay(l, z, s) {
    const tiles = [['#9a5ca4', '#7e468a'], ['#9a58a2', '#7e4289'], ['#6a90bc', '#5078a6']][z], side = s % 2 ? 1 : -1;
    for (let y = 30; y < SECTION; y += 60) l.add(y, 31, 0, (c) => { for (let x = 0; x < 11; x++) c.dab(box(x * 60 + 2 - 12, -28, 56, 56, 6), (x + y / 60) % 2 >= 1 ? tiles[0] : tiles[1]); });
    l.inlay(75, (c) => c.line(poly(-16, 0, -2, 5, 12, 0), z > 1 ? '#ffffff' : '#a86a62', 4, 0.8));
    if (z === 0) {
      const stall = (n: number, y: number, a: string) => l.mark(n, y, 62, (c) => { // striped sweet stalls
        c.stand(box(-50, -26, 100, 60, 4), 14, '#c98a7a'); for (let i = 0; i < 6; i++) c.at(-40 + i * 16, 22, 1, () => sweet(c, i + y, 6));
        c.at(0, -8, 1, () => { for (const x of [-48, 48]) c.at(x, 24, 1, () => c.stand(disc(0, 0, 3), 26, P.cream)); }); c.at(0, -40, 1, () => { for (let i = 0; i < 7; i++) c.put(box(-56 + i * 16, -30, 16, 58), i % 2 ? P.cream : a, undefined, 0.4); for (let i = 0; i < 7; i++) c.put(dome(-48 + i * 16, 28, 8, true), i % 2 ? P.cream : a, undefined, 0.3); for (let i = 0; i < 6; i++) c.bulb(-40 + i * 16, 20, 2.8); });
      });
      stall(side, 150, P.pink); stall(-side, 380, P.mint); stall(side, 760, P.lemon); stall(-side, 1000, P.sky);
      l.ride(side, 480, SWIRL, (c) => c.stand(disc(0, 0, 60), 10, P.violet));
      l.scatter(10, 27, (c, i) => { c.stand(box(-3, -3, 6, 6), 16, P.cream); c.at(0, -16, 1, () => bush(c, 0, 0, 24, [P.pink, P.sky, '#f8c8e0'][i % 3])); }); // candyfloss trees
      l.scatter(6, 48, lolly); l.scatter(5, 40, stick); l.scatter(8, 8, lampPost);
    } else if (z === 1) {
      for (const [y, dir] of [[230, 0], [820, 1]] as const) {
        l.hold(300, y, 50); l.hold(100, y, 50); l.hold(500, y, 50);
        l.add(y, 70, 2, (c) => { c.stand(box(-20, -27, W + 40, 54), 16, '#5a4a88'); c.at(0, -16, 1, () => { c.put(box(-20, -20, W + 40, 40), '#7a6ab0', undefined, 0); for (let x = 0; x < W + 20; x += 24) c.line(poly(x, -18, x + (dir ? -9 : 9), 0, x, 18), '#a89ad4', 3, 0.7); for (let x = 10; x < W; x += 58) c.bulb(x, 25, 2.6, P.cream); }); });
        CARGO[dir].forEach((t) => l.toy(300, y - 18, t));
      }
      l.mark(side, 440, 76, (c) => vat(c, P.pink)); l.mark(-side, 1040, 76, (c) => vat(c, P.mint));
      l.ride(-side, 500, COGS[0], (c) => c.stand(box(-40, -40, 80, 80, 8), 8, '#5a4a88')); l.ride(side, 640, COGS[1], (c) => c.stand(box(-30, -30, 60, 60, 8), 8, '#5a4a88'));
      const x = l.mark(side, 1040, 60, (c) => { // boiler house
        house(c, 0, 10, 96, 60, 36, '#c8788a', P.plum); c.at(26, -34, 1, () => { c.stand(disc(0, 0, 12), 44, P.cream); c.at(0, -44, 1, () => c.dab(disc(0, 0, 8), P.night)); });
      });
      chug(l, x + 26, 1040 - 84, SMOKE('#f8d8ec'));
      l.mark(-side, 640, 54, (c) => { pipe(c, [-50, -40, -50, 30, 10, 30, 10, -20, 48, -20], P.mint); pipe(c, [-20, 52, 40, 52, 40, 10], P.orange); });
    } else {
      l.mark(side, 210, 82, (c) => { // a foaming tub
        c.stand(box(-76, -44, 152, 88, 42), 34, P.cream); c.at(0, -34, 1, () => { c.dab(box(-66, -35, 132, 70, 34), '#7fc4e4'); for (let i = 0; i < 16; i++) c.put(disc(c.num(-50, 50), c.num(-22, 22), c.num(8, 17)), i % 3 ? '#f4fbff' : '#d0ecf8', undefined, 0.4); }); for (const q of [-46, 46]) c.at(q, 46, 1, () => c.stand(disc(0, 0, 7), 6, P.brass));
      });
      l.mark(-side, 450, 66, (c) => { pipe(c, [-60, -50, 0, -50, 0, 10, 52, 10, 52, 54], P.sky); pipe(c, [-60, 40, -20, 40, -20, -16], P.pink); });
      l.mark(side, 690, 66, (c) => vat(c, '#8fd4f0'));
      l.mark(-side, 930, 70, (c) => { for (const [x, y, col] of [[-34, 0, P.pink], [32, -16, P.mint], [20, 36, P.lemon]] as const) c.at(x, y, 1, () => { c.stand(box(-28, -17, 56, 34, 12), 14, col); c.at(0, -14, 1, () => { c.line(box(-20, -10, 40, 20, 8), '#ffffff', 2, 0.6); c.dab(reg(5, 6, 0, 0.5), '#ffffff', 0.7); }); }, 0.2); });
      l.scatter(9, 34, (c) => { for (let i = 0; i < 11; i++) c.put(disc(c.num(-26, 26), c.num(-18, 18), c.num(8, 16)), i % 3 ? '#f4fbff' : '#c8e8f6', undefined, 0.5); });
      l.scatter(8, 22, (c, i) => { c.stand(box(-19, -13, 38, 26, 5), 13, i % 2 ? P.lemon : P.orange); c.at(0, -13, 1, () => spots(c, 9, 14, 9, 2.4, '#c8884a')); }); // sponges
      l.scatter(14, 15, (c, i) => { c.stand(disc(0, 0, 9), 18, SWEET[i % 6]); c.at(0, -18, 1, () => c.stand(disc(0, 0, 5), 8, P.cream)); }); // bottles
      for (let i = 0; i < 9; i++) l.toy(l.c.num(40, 560), 80 + i * 126, suds[i % 3]);
    }
    if (z < 2) {
      l.scatter(12, 27, gumdrop);
      l.scatter(16, 23, (c, i) => sweet(c, i, 14));
      l.scatter(44, 7, (c, i) => c.at(0, 0, 1, () => c.put(box(-7, -2.5, 14, 5, 2.5), SWEET[i % 6], undefined, 0.4), i), 1.6);
    }
  },
};

// --- 4: lily pond, clockwork garden, winter garden ---------------------------------------
const HEDGE = '#4f9a6a', SNOW = '#e8f0fc';
/** A clipped hedge, with a cap of snow in winter. */
const row = (c: Cut, x: number, y: number, w: number, d: number, snow = false) => c.at(x, y, 1, () => {
  c.stand(box(-w / 2, -d / 2, w, d, 6), 18, HEDGE);
  c.at(0, -18, 1, () => { if (snow) { c.put(box(-w / 2 + 1, -d / 2 + 1, w - 2, d - 2, 6), SNOW, undefined, 0.3); return; } for (let i = 0; i < (w * d) / 260; i++) { const [q, v] = [c.num(-w / 2 + 6, w / 2 - 6), c.num(-d / 2 + 6, d / 2 - 6)]; c.dab(disc(q, v, 4), i % 5 ? '#8fd08a' : P.pink, 0.6); } });
});
const topiary = (snow: boolean) => (c: Cut, i: number) => {
  c.stand(box(-13, -13, 26, 26, 3), 12, '#c8785a');
  for (let k = 0; k < 4; k++) c.at(0, -12 - k * 10, 1, () => { c.stand(disc(0, 0, 19 - k * 4), 10, i % 2 ? P.leaf : '#7fb86a'); if (snow) c.at(0, -10, 1, () => c.put(petals(6, 17 - k * 4), SNOW, undefined, 0.2)); });
  c.at(0, -54, 1, () => (snow ? c.bulb(0, 0, 4) : c.dab(disc(0, 0, 4), P.lemon)));
};
const fountain = (ice: boolean) => (c: Cut) => { c.stand(reg(12, 82), 12, P.cream); c.at(0, -12, 1, () => { c.put(reg(12, 70), ice ? '#c8e4f8' : P.sky, undefined, 0); c.line(disc(0, 0, 50), P.cream, 2.5, 0.6); c.stand(disc(0, 0, 30, 26), 24, P.cream); c.at(0, -24, 1, () => { c.put(disc(0, 0, 23, 19), '#98c8f0', undefined, 0); c.stand(disc(0, 0, 9), 18, P.cream); }); }); };
const spray: Toy = { reach: 40, move: (g, t) => { const k = 1 + Math.sin(t * 5) * 0.08; g.scale(k, k); g.rotate(t * 0.4); }, draw(c) { for (let i = 0; i < 9; i++) { const p = new Path2D(); p.moveTo(0, 0); p.quadraticCurveTo(Math.cos(i * 0.7) * 16, Math.sin(i * 0.7) * 16, Math.cos(i * 0.7 + 0.35) * 30, Math.sin(i * 0.7 + 0.35) * 30); c.line(p, '#ffffff', 2.4, 0.7); c.dab(disc(Math.cos(i * 0.7 + 0.35) * 32, Math.sin(i * 0.7 + 0.35) * 32, 3.4), '#ffffff', 0.9); } } };
const gear = (r: number, n: number, rate: number, frost = false): Toy => ({ reach: r * 1.3, move: spin(rate), draw(c) { c.put(cog(r, n), P.brass, undefined, 1.4); c.put(disc(0, 0, r * 0.76), '#b8803f', undefined, 0.5); for (let i = 0; i < 5; i++) c.dab(disc(Math.cos(i * 1.257) * r * 0.46, Math.sin(i * 1.257) * r * 0.46, r * 0.18), frost ? '#6a80b0' : '#3f6348'); if (frost) for (let i = 0; i < n; i++) c.dab(disc(Math.cos((i / n) * TAU) * r * 0.98, Math.sin((i / n) * TAU) * r * 0.98, r * 0.1), SNOW, 0.95); c.put(disc(0, 0, r * 0.22), P.lemon); } });
const GEARS = [gear(60, 14, 0.35), gear(74, 16, -0.28), gear(56, 12, -0.4)], COLD = [gear(60, 14, 0.2, true), gear(48, 12, -0.26, true)];
const skater = (col: string, by: number): Toy => ({ reach: 16, roam: 60, move: (g, t) => { const a = t * 0.9 + by; g.translate(Math.cos(a) * 44, Math.sin(a) * 26); g.scale(Math.sin(a) > 0 ? -1 : 1, 1); }, draw(c) { c.dab(disc(3, 9, 7, 3), '#1c0c40', 0.3); c.put(poly(-6, 8, 6, 8, 4, -5, -4, -5), col, 0, 0.5); c.put(disc(0, -9, 5), P.cream, undefined, 0.3); c.dab(dome(0, -10, 5.5), P.lemon); c.line(poly(-5, 0, 7, -3), P.lemon, 2.4); } });
const SKATERS = [skater(P.coral, 0), skater(P.violet, 2.2), skater(P.mint, 4)];
const bed = (c: Cut) => { c.stand(reg(8, 58), 7, '#8a6a52'); c.at(0, -7, 1, () => { for (const [r, n, col] of [[44, 13, P.pink], [29, 9, P.lemon], [14, 5, P.coral]] as const) for (let i = 0; i < n; i++) flower(c, Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r, 8, col); bush(c, 0, 0, 9, P.leaf); }); };
const garden: Land = {
  ground: ['#3f8c94', '#5a8a5a', '#8ea6cc'], cloud: '#ffffff',
  mood: [{ tint: '#0e2c50', wash: 0.32, lamps: 0.1 }, { tint: '#14264a', wash: 0.32, lamps: 0.15 }, { tint: '#26205e', wash: 0.40, lamps: 0.85 }],
  path: wave(304, 48, 1700, 12, 560), wide: 46,
  road: [['#a87a5c', '#6a4a44'], ['#d8c090', '#8a7458'], ['#c8d4ec', '#7088b4']],
  gate: [[HEDGE, P.brass], [P.sky, SNOW]],
  lay(l, z, s) {
    const side = s % 2 ? 1 : -1;
    if (z === 0) {
      for (let y = 40; y < SECTION; y += 80) l.add(y, 40, 0, (c) => { for (let i = 0; i < 6; i++) c.line(disc(c.num(0, W), c.num(-30, 30), c.num(16, 30), c.num(6, 11)), '#a8e0dc', 1.8, 0.3); });
      l.inlay(12, (c) => c.dab(box(-22, -5, 44, 1.8), '#5a3a3a', 0.6)); // boardwalk
      l.inlay(100, (c) => { for (const x of [-26, 26]) c.at(x, 0, 1, () => { c.stand(disc(0, 0, 4), 14, P.cream); }); });
      const bank = (n: number, y: number, r: number, top: (c: Cut) => void) => l.mark(n, y, r, (c) => { c.stand(blob(c, r), 8, '#6aa86a'); c.at(0, -8, 1, () => top(c)); });
      bank(side, 190, 86, (c) => { bush(c, -30, 4, 24, P.pine); bush(c, 30, -8, 28, P.leaf); bush(c, 6, 30, 18, '#8fc47a'); for (let i = 0; i < 8; i++) flower(c, Math.cos(i * 0.8) * 58, Math.sin(i * 0.8) * 42, 6, [P.pink, P.cream, P.lemon][i % 3]); });
      bank(-side, 470, 76, (c) => { c.stand(reg(6, 40), 8, P.cream); c.at(0, -8, 1, () => { for (let i = 0; i < 6; i++) c.at(Math.cos(i * 1.047) * 32, Math.sin(i * 1.047) * 32, 1, () => c.stand(disc(0, 0, 3), 26, P.cream)); c.at(0, -26, 1, () => { c.stand(reg(6, 42), 7, P.violet); c.at(0, -7, 1, () => c.stand(reg(6, 20), 8, P.pink)); }); }); }); // summerhouse
      bank(side, 780, 72, (c) => { for (let i = 0; i < 13; i++) c.at(c.num(-46, 46), c.num(-30, 34), 1, () => { c.line(poly(0, 0, c.num(-3, 3), -34), P.leaf, 3); c.put(box(-3, -44, 6, 15, 3), P.brown, undefined, 0.4); }); }); // reeds
      l.ride(-side, 1010, GEARS[2], (c) => c.stand(blob(c, 70), 8, '#6aa86a'));
      l.scatter(20, 26, (c, i) => pad(c, 0, 0, c.num(20, 28), ['#5fb58a', '#4f9f7c', '#7fc88a'][i % 3], i % 3 ? '' : [P.pink, P.cream, P.lemon][(i / 3) % 3 | 0]));
      l.scatter(34, 12, (c, i) => pad(c, 0, 0, c.num(8, 13), i % 2 ? '#6fc08a' : '#4f9f7c', i % 5 ? '' : P.pink));
      return;
    }
    if (z === 1) {
      for (let y = 30; y < SECTION; y += 60) l.add(y, 31, 0, (c) => c.dab(box(-20, -30, W + 40, 60), (y / 60) % 2 >= 1 ? '#639464' : '#548355')); // mown stripes
      l.patches(5, ['#70a068', '#4c7a56'], 60, 110);
      l.inlay(30, (c, i) => c.dab(box(-16 + (i % 3) * 8, -4, 13, 8, 3), '#b89a6c', 0.7));
      if (s % 2) l.mark(-1, 260, 112, (c) => { // hedge maze with a sundial at its heart
        for (const [x, y, w, d] of [[0, -84, 200, 18], [-91, 0, 18, 150], [91, -20, 18, 108], [-10, -46, 120, 16], [-50, 10, 16, 96], [48, 20, 16, 70], [-14, 84, 172, 18]]) row(c, x, y, w, d);
        c.at(0, 24, 1, () => { c.stand(reg(8, 21), 9, P.cream); c.at(0, -9, 1, () => { for (let i = 0; i < 8; i++) c.dab(disc(Math.cos(i * 0.785) * 14, Math.sin(i * 0.785) * 14, 1.8), P.plum); c.put(poly(-3, 0, 3, 0, 0, -26), P.brass); }); });
      });
      else l.mark(-1, 260, 90, (c) => { c.stand(box(-80, -48, 160, 96, 4), 34, '#b8e0dc'); c.at(0, -34, 1, () => { c.put(poly(-84, 0, 84, 0, 84, 52, -84, 52), '#a8d8dc'); c.put(poly(-84, -52, 84, -52, 84, 0, -84, 0), '#d0f0ec', undefined, 0); for (let i = 0; i <= 6; i++) c.line(poly(-84 + i * 28, -52, -84 + i * 28, 52), P.cream, 3); for (let i = 0; i < 10; i++) c.dab(disc(-66 + (i % 5) * 33, i < 5 ? -26 : 26, 8), [P.pink, P.leaf, P.coral][i % 3], 0.55); }); });
      const x = l.mark(1, 520, 86, fountain(false)); l.toy(x, 520 - 54, spray);
      l.ride(-1, 620, GEARS[0]); l.ride(1, 830, GEARS[1]); l.mark(1, 160, 62, bed); l.mark(-1, 900, 62, bed); l.ride(-1, 1090, GEARS[2]);
      l.scatter(6, 44, (c, i) => (i % 2 ? row(c, 0, 0, 84, 20) : row(c, 0, 0, 20, 74)));
      l.scatter(10, 27, topiary(false));
      l.scatter(5, 26, (c) => { c.stand(box(-22, -9, 44, 18, 3), 9, '#c98a6a'); c.at(0, -9, 1, () => { for (const q of [-5, 0, 5]) c.dab(box(-20, q - 1, 40, 2), '#7a4a4a', 0.5); c.stand(box(-22, -12, 44, 5, 2), 10, '#c98a6a'); }); }); // benches
      l.scatter(20, 18, (c, i) => bush(c, 0, 0, c.num(15, 21), [P.leaf, '#8fc47a', P.pine, '#d88fb0'][i % 4]));
      l.scatter(60, 8, (c, i) => flower(c, 0, 0, c.num(6, 9), [P.pink, P.lemon, P.cream, P.violet, P.coral][i % 5]), 1.6);
      return;
    }
    l.patches(11, ['#a4b8da', '#7f98c2', '#b8c8e4'], 70, 130);
    const x = l.mark(side, 220, 88, (c) => { c.stand(blob(c, 88), 5, SNOW); c.at(0, -5, 1, () => { c.put(disc(0, 0, 74, 50), '#a8d4f0', undefined, 0); for (let i = 0; i < 5; i++) c.line(disc(c.num(-20, 20), c.num(-12, 12), c.num(20, 44), c.num(12, 28)), '#ffffff', 1.6, 0.5); }); });
    SKATERS.forEach((t) => l.toy(x, 214, t));
    l.mark(-side, 440, 84, fountain(true));
    l.ride(side, 620, COLD[0], (c) => c.put(blob(c, 74), SNOW, undefined, 0.6)); l.ride(-side, 800, COLD[1], (c) => c.put(blob(c, 60), SNOW, undefined, 0.6));
    l.mark(side, 980, 76, (c) => { house(c, 0, 0, 92, 58, 34, '#c8a0a8', SNOW); for (const q of [-58, 60]) c.at(q, 30, 1, () => topiary(true)(c, 1)); });
    l.scatter(8, 44, (c, i) => (i % 2 ? row(c, 0, 0, 84, 20, true) : row(c, 0, 0, 20, 74, true)));
    l.scatter(12, 27, topiary(true));
    l.scatter(16, 21, (c, i) => { for (let k = 0; k < 3; k++) c.at(0, -k * 11, 1, () => { c.stand(reg(8, 21 - k * 6, k * 0.4), 10, i % 2 ? P.pine : '#5a9ab0'); c.at(0, -10, 1, () => c.put(petals(7, 16 - k * 5), SNOW, undefined, 0.2)); }); if (i % 3 === 0) for (let k = 0; k < 5; k++) c.bulb(Math.cos(k * 1.26) * 15, Math.sin(k * 1.26) * 13 - 8, 2.4, SWEET[k]); });
    l.scatter(9, 8, lampPost);
    l.scatter(40, 7, (c) => c.put(disc(0, 0, c.num(3, 8), c.num(3, 5)), SNOW, undefined, 0.3), 1.6);
  },
};

// --- 5: neon street, arcade, red carpet -----------------------------------------------------
const NEON = ['#5fd8f0', '#f078c8', '#ffd966', '#7fe0b0', '#f59a5c'];
const cabinet = (c: Cut, i: number) => {
  const col = [P.coral, P.sky, P.lemon, P.mint, P.pink, P.violet][i % 6];
  c.stand(box(-23, -20, 46, 44, 3), 46, col);
  c.at(0, 24, 1, () => { c.dab(box(-19, -44, 38, 27, 3), '#1c0c40'); c.dab(box(-16, -41, 32, 21, 2), NEON[(i + 2) % 5], 0.9); c.glow(0, -30, 46, NEON[(i + 2) % 5], 0.6); for (let k = 0; k < 6; k++) c.dab(box(-13 + ((k * 11) % 26), -38 + ((k * 7) % 15), 4, 3), '#ffffff', 0.9); c.dab(poly(-20, -14, 20, -14, 23, -6, -23, -6), '#1c0c40', 0.7); c.dab(disc(-10, -10, 3), P.coral); for (const x of [3, 10]) c.dab(disc(x, -10, 2.2), P.lemon); });
  c.at(0, -46, 1, () => { c.dab(box(-19, -16, 38, 14, 2), P.cream, 0.95); c.dab(reg(5, 6, 0, 0.5), P.coral); });
};
const FLOOR = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i): Toy => ({ // light-up dance floor
  reach: 32,
  draw(c) { c.stand(box(-23, -23, 46, 46, 4), 5, SWEET[(i * 5) % 6]); c.at(0, -5, 1, () => c.dab(box(-15, -15, 30, 30, 3), '#ffffff', 0.45)); },
  move: (g, t) => { g.globalAlpha = 0.55 + 0.45 * Math.max(0, Math.sin(t * 2.2 + i * 2.4)); },
}));
const PRIZE: Toy = { reach: 66, move: spin(0.6), draw(c) { c.put(disc(0, 0, 58), P.lemon, undefined, 1.4); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.dab(poly(0, 0, Math.cos(a) * 51, Math.sin(a) * 51, Math.cos(a + 0.5236) * 51, Math.sin(a + 0.5236) * 51), SWEET[i % 6]); } for (let i = 0; i < 12; i++) c.bulb(Math.cos((i / 12) * TAU) * 54, Math.sin((i / 12) * TAU) * 54, 2.6, P.cream); c.put(disc(0, 0, 12), P.cream); } };
/** A searchlight sweeping the carpet. */
const beam = (by: number): Toy => ({ reach: 190, move: (g, t) => { g.rotate(Math.sin(t * 0.5 + by) * 0.7); g.globalAlpha = 0.55; }, draw(c) { for (const [w, a] of [[46, 0.1], [30, 0.13], [14, 0.16]]) c.dab(poly(-4, 0, 4, 0, w, -180, -w, -180), P.lemon, a); } });
const BEAMS = [beam(0), beam(2.5)];
const arcade: Land = {
  ground: ['#46488c', '#3f3486', '#5e2c62'], cloud: '#c8c0f0',
  mood: [{ tint: '#120a44', wash: 0.35, lamps: 1 }, { tint: '#180a48', wash: 0.28, lamps: 1 }, { tint: '#2a0a3a', wash: 0.32, lamps: 1 }],
  path: wave(300, 52, 1600, 14, 540), wide: 46,
  road: [['#3a3a68', '#c8d0ec', '#ffd966'], ['#6a58b8', '#5fd8f0', '#ffd966'], ['#b0344e', P.brass]],
  gate: [['#5a4aa0', '#5fd8f0'], [P.brass, P.coral]],
  riders: [{ reach: 26, gap: 520, speed: -30, lane: 11, in: [0], draw: car('#f0b84a') }, { reach: 26, gap: 610, speed: 36, lane: -11, in: [0], draw: car('#7a8ae0') }, { reach: 26, gap: 520, speed: -30, lane: 11, shift: 0.5, in: [0], draw: car('#e08ac0') }],
  lay(l, z, s) {
    const side = s % 2 ? 1 : -1;
    if (z === 0) {
      l.patches(8, ['#565a9e', '#c0cce8', '#3e407e'], 40, 80);
      const tower = (c: Cut, i: number, w: number, d: number, up: number) => { // city roofs, with the lit front below
        const col = ['#6a5aa8', '#8a5a98', '#4f6ab0', '#a8607c'][i % 4];
        c.stand(box(-w / 2, -d / 2, w, d, 2), up, col);
        for (let y = 0; y < Math.floor(up / 13); y++) for (let x = 0; x < Math.floor(w / 13); x++) if ((x * 7 + y * 5 + i) % 4) c.pane(-w / 2 + 5 + x * 13, d / 2 - up + 6 + y * 13, 6, 7);
        c.at(0, -up, 1, () => {
          c.put(box(-w / 2 + 4, -d / 2 + 4, w - 8, d - 8, 2), mix(col, '#ffffff', 0.2), undefined, 0); c.put(blob(c, Math.min(w, d) * 0.4), SNOW, undefined, 0.3);
          if (i % 3 === 0) { c.at(-w * 0.2, 0, 1, () => { c.stand(disc(0, 0, 10), 18, '#c98a6a'); c.at(0, -18, 1, () => c.stand(reg(10, 11), 5, P.plum)); }); } // water tower
          else if (i % 3 === 1) { c.at(-w * 0.18, 6, 1, () => { c.stand(box(-9, -7, 18, 14, 2), 9, '#c98a6a'); c.at(0, -9, 1, () => c.put(box(-10, -8, 20, 12, 3), SNOW, undefined, 0.3)); }); for (const y of [-8, 4, 16]) c.at(w * 0.2, y, 1, () => c.stand(box(-9, -3, 18, 6, 2), 4, P.leaf)); }
          else c.at(0, 4, 1, () => { const n = NEON[i % 5]; c.stand(box(-w * 0.36, -4, w * 0.72, 8, 2), 26, '#241a56'); c.at(0, -13, 1, () => { c.line(box(-w * 0.31, -6, w * 0.62, 14, 4), n, 3); c.dab(reg(5, 6, 0, 0.5), P.cream); c.glow(0, 0, 70, n, 0.6); }); });
        });
      };
      for (const [n, y] of [[side, 170], [-side, 330], [side, 520], [-side, 700], [side, 880], [-side, 1060]]) l.mark(n, y, 78, (c) => { tower(c, y, 74, 70, 60 + (y % 5) * 12); c.at(n * -8, 66, 1, () => tower(c, y + 1, 92, 44, 34)); });
      l.scatter(9, 46, (c, i) => tower(c, i, 66, 56, 46 + (i % 3) * 16));
      l.scatter(12, 17, (c, i) => { bush(c, 0, 0, 16, P.pine); for (let k = 0; k < 5; k++) c.bulb(Math.cos(k * 1.26) * 10, Math.sin(k * 1.26) * 10 - 9, 2, SWEET[(k + i) % 6]); });
      l.scatter(12, 8, lampPost);
      l.scatter(30, 8, (c) => c.put(disc(0, 0, c.num(4, 9), c.num(3, 6)), SNOW, undefined, 0.3), 1.6);
      return;
    }
    if (z === 1) {
      for (let i = 0; i < 96; i++) { // that carpet
        const x = l.c.num(0, W), y = l.c.r() * SECTION, col = NEON[i % 5], k = i % 6, a = l.c.r() * 6;
        l.add(y, 30, 0, (c) => c.at(x, 0, 1, () => {
          if (k === 0) { const p = new Path2D(); for (let q = 0; q <= 40; q += 2) p.lineTo(q - 20, Math.sin(q * 0.35) * 6); c.line(p, col, 3.5, 0.5); }
          else if (k === 1) c.line(reg(3, 11), col, 3, 0.5);
          else if (k === 2) c.dab(reg(5, 11, 0, 0.45), col, 0.45);
          else if (k === 3) c.line(disc(0, 0, 8), col, 3, 0.45);
          else if (k === 4) c.dab(poly(-3, -12, 6, -12, 1, -2, 8, -2, -5, 13, -1, 2, -7, 2), col, 0.45);
          else for (const q of [-9, 0, 9]) c.dab(disc(q, 0, 2.6), col, 0.5);
        }, a));
      }
      const wall = (n: number, y: number) => l.mark(n, y, 80, (c) => { for (let i = 0; i < 3; i++) c.at(-54 + i * 54, 0, 1, () => cabinet(c, i + y)); for (let i = 0; i < 3; i++) c.at(-54 + i * 54, 44, 1, () => { c.stand(disc(0, 0, 11), 14, P.coral); }); });
      wall(side, 130); wall(-side, 620);
      l.mark(-side, 270, 88, (c) => { // air hockey
        c.stand(box(-54, -80, 108, 160, 16), 22, P.sky); c.at(0, -22, 1, () => { c.put(box(-45, -71, 90, 142, 12), P.cream, undefined, 0); c.line(poly(-44, 0, 44, 0), P.coral, 4); c.line(disc(0, 0, 21), P.coral, 4); c.dab(box(-18, -73, 36, 7), P.night); c.dab(box(-18, 66, 36, 7), P.night); c.at(-12, 40, 1, () => c.stand(disc(0, 0, 11), 8, P.coral)); c.at(14, -42, 1, () => c.stand(disc(0, 0, 11), 8, P.leaf)); c.put(disc(18, 10, 6), P.night); });
      });
      l.mark(side, 390, 76, (c) => { // prize grabber
        c.stand(box(-50, -40, 100, 86, 5), 78, P.pink); c.at(0, 46, 1, () => { c.dab(box(-43, -74, 86, 48, 3), '#c8ecf4', 0.92); c.glow(0, -50, 80, '#c8ecf4', 0.5); for (let i = 0; i < 9; i++) c.dab(disc(-34 + (i % 5) * 17, -36 - (i > 4 ? 11 : 0), 8), SWEET[i % 6]); c.line(poly(6, -74, 6, -62), P.grey, 3); c.put(poly(-4, -62, 16, -62, 12, -52, 6, -58, 0, -52), P.grey, undefined, 0); c.dab(box(-38, -18, 30, 13, 3), P.night); });
        c.at(0, -78, 1, () => { c.dab(box(-40, -30, 80, 60, 4), P.lemon, 0.9); c.dab(reg(5, 22, 0, 0.5), P.coral); });
      });
      const x = l.mark(side, 720, 82, (c) => c.stand(box(-80, -80, 160, 160, 8), 4, '#241a56')); FLOOR.forEach((t, i) => l.toy(x - 50 + (i % 3) * 50, 666 + ((i / 3) | 0) * 50, t));
      l.mark(-side, 830, 82, (c) => { for (let i = 0; i < 3; i++) c.at(-50 + i * 50, 0, 1, () => { c.stand(box(-21, -72, 42, 144, 5), 14, [P.orange, P.mint, P.violet][i]); c.at(0, -14, 1, () => { c.dab(box(-15, -10, 30, 76, 4), '#f0c890'); c.put(dome(0, -14, 19, false, 48), P.night, undefined, 0); for (const [q, r] of [[-26, 13], [-38, 8], [-51, 5]]) c.line(disc(0, q, r), P.lemon, 3); }); }); });
      l.ride(side, 950, PRIZE, (c) => c.stand(box(-50, -50, 100, 100, 10), 10, P.plum));
      l.mark(-side, 1080, 76, (c) => { c.stand(box(-76, -26, 152, 56, 6), 28, P.brown); c.at(0, -28, 1, () => { c.put(box(-70, -20, 140, 44, 4), '#d8a878', undefined, 0); for (let i = 0; i < 6; i++) c.at(-56 + i * 22, 2, 1, () => { c.stand(petals(5, 9), 9, SWEET[i]); c.dab(disc(0, -9, 3), P.cream); }); }); }); // prize counter
      l.scatter(6, 32, cabinet);
      l.scatter(9, 17, (c, i) => { c.stand(disc(0, 0, 14), 16, [P.coral, P.sky, P.mint][i % 3]); c.at(0, -16, 1, () => c.dab(disc(0, 0, 10), '#ffffff', 0.3)); });
      l.scatter(14, 13, (c, i) => { for (let k = 0; k < 3; k++) c.at((k - 1) * 7, (k % 2) * 6, 1, () => c.stand(disc(0, 0, 7), 3 + ((k * i) % 3) * 4, P.brass)); });
      l.scatter(8, 24, (c, i) => c.at(0, 0, 1, () => { const p = new Path2D(); for (let q = -24; q <= 24; q += 3) p.lineTo(q, Math.sin(q * 0.16) * 9); c.line(p, '#1c0c40', 13, 0.2); c.line(p, [P.coral, P.lemon][i % 2], 10); c.line(p, P.cream, 7, 0.7, [2, 8]); }, i), 1.6);
      return;
    }
    // A theatre lobby: patterned carpet, brass posts and velvet rope along the way in.
    for (let y = 37; y < SECTION; y += 74) l.add(y, 30, 0, (c) => { for (let x = (y / 74) % 2 < 1 ? 20 : 57; x < W + 20; x += 74) c.at(x, 0, 1, () => { c.dab(petals(4, 13), '#8a4a7c', 0.7); c.dab(disc(0, 0, 4), P.brass, 0.6); }); });
    for (let y = 40; y < SECTION; y += 80) for (const n of [-1, 1]) l.add(y, 60, 2, (c) => { const x = l.at(y) + n * 38, X = l.at(y + 80) + n * 38, p = new Path2D(); p.moveTo(x, -16); p.quadraticCurveTo((x + X) / 2 + n * 12, 34, X, 64); c.line(p, '#1c0c40', 6, 0.3); c.line(p, P.coral, 4.5); c.at(x, 0, 1, () => { c.stand(disc(0, 0, 7), 3, P.brass); c.stand(disc(0, 0, 2.6), 17, P.brass); c.at(0, -18, 1, () => c.bulb(0, 0, 4)); }); });
    const seats = (n: number, y: number) => l.mark(n, y, 82, (c) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) c.at(-60 + i * 40, -44 + j * 44, 1, () => { c.stand(box(-16, -4, 32, 22, 5), 7, '#c8405c'); c.stand(box(-17, -13, 34, 10, 5), 22, '#a82f4c'); c.at(0, -22, 1, () => c.dab(box(-13, -11, 26, 4, 2), P.brass, 0.8)); }); });
    seats(side, 170); seats(-side, 760);
    l.mark(-side, 330, 74, (c) => { // popcorn cart
      c.stand(box(-36, -28, 72, 58, 5), 22, P.coral); for (const q of [-30, 30]) c.at(q, 32, 1, () => c.put(disc(0, 0, 12), P.brass, undefined, 0.5)); c.at(0, -22, 1, () => { c.dab(box(-31, 10, 62, 34, 3), '#ffe8b0', 0.9); c.glow(0, 24, 80, P.lemon, 0.6); for (let i = 0; i < 26; i++) c.put(disc(c.num(-26, 26), c.num(18, 40), 4.5), i % 3 ? P.cream : P.lemon, undefined, 0.2); }); c.at(0, -50, 1, () => { for (let i = 0; i < 6; i++) c.put(box(-42 + i * 14, -26, 14, 46), i % 2 ? P.cream : P.coral, undefined, 0.4); });
    });
    l.mark(side, 480, 72, (c) => { // ticket booth
      c.stand(reg(6, 46), 48, P.plum); c.at(0, 34, 1, () => { c.pane(-20, -44, 40, 26, 8); c.dab(box(-8, -40, 16, 22, 5), P.brown, 0.8); }); c.at(0, -48, 1, () => { c.stand(reg(6, 54), 8, P.brass); c.at(0, -8, 1, () => { c.stand(reg(6, 34), 12, P.coral); c.at(0, -12, 1, () => c.dab(reg(5, 16, 0, 0.5), P.lemon)); }); for (let i = 0; i < 6; i++) c.bulb(Math.cos(i * 1.047 - 0.52) * 46, Math.sin(i * 1.047 - 0.52) * 46 - 6, 3.4); });
    });
    const bx = l.mark(side, 930, 58, (c) => { c.stand(box(-30, -20, 60, 40, 6), 12, P.night); for (const q of [-14, 14]) c.at(q, -10, 1, () => { c.stand(disc(0, 0, 11), 12, P.grey); c.at(0, -12, 1, () => c.bulb(0, 0, 7)); }); });
    BEAMS.forEach((t, i) => l.toy(bx - 14 + i * 28, 908, t));
    l.mark(-side, 1060, 62, (c) => { c.stand(reg(8, 52), 10, P.cream); c.at(0, -10, 1, () => { c.stand(reg(8, 34), 16, P.brass); c.at(0, -16, 1, () => { for (let k = 0; k < 4; k++) c.at(0, -k * 13, 1, () => c.stand(disc(0, 0, 20 - k * 4), 12, k === 2 ? P.pink : P.lemon)); }); }); }); // golden trophy
    l.scatter(12, 22, (c, i) => { c.stand(box(-12, -12, 24, 24, 4), 16, P.brass); c.at(0, -16, 1, () => bush(c, 0, 0, 19, [P.pine, P.leaf, '#c8607c'][i % 3])); });
    l.scatter(12, 18, (c, i) => c.at(0, 0, 1, () => { c.put(box(-17, -9, 34, 18, 3), i % 2 ? P.lemon : P.pink, undefined, 0.5); c.line(poly(8, -8, 8, 8), P.night, 1.4, 0.5, [3, 3]); c.dab(reg(5, 5, 0, 0.5), P.night, 0.5); }, i), 1.6);
    l.scatter(34, 5, (c, i) => c.at(0, 0, 1, () => c.dab(box(-5, -2, 10, 4, 1), [P.lemon, P.pink, P.sky, P.mint][i % 4], 0.8), i), 1.6);
  },
};

// --- Detroit: the bridge, the line, downtown --------------------------------------------
const RUST = '#b0604c', STEEL = '#8c9cb0', TEAL = '#5fc8c0', AMBER = '#ffc070', SMUT = '#5c6478';
/** A tall building leaning toward you: the front below, floor after lit floor, and the roof on top. */
const high = (c: Cut, w: number, d: number, up: number, col: string, roof: () => void = () => {}) => {
  c.stand(box(-w / 2, -d / 2, w, d, 2), up, col);
  c.dab(box(-w / 2, d / 2 - up, w, up, 1), mix(col, P.night, 0.3));
  for (let y = d / 2 - up + 8, r = 0; y < d / 2 - 8; y += 12, r++) for (let x = -w / 2 + 6, k = 0; x < w / 2 - 8; x += 11, k++) c.pane(x, y, 6, 7, 0.5, (k * 5 + r * 3) % 7 > 1);
  c.at(0, -up, 1, () => { c.line(box(-w / 2 + 5, -d / 2 + 5, w - 10, d - 10, 1), '#ffffff', 1.6, 0.35); roof(); });
};
const stack = (c: Cut, x: number, y: number, up: number, col = RUST) => c.at(x, y, 1, () => {
  c.stand(disc(0, 0, 15), 8, SMUT); c.stand(disc(0, 0, 12), up, col);
  for (const q of [up - 10, up - 24]) c.dab(box(-12, -q, 24, 6), P.cream, 0.75);
  c.at(0, -up, 1, () => { c.dab(disc(0, 0, 8), P.night); c.glow(0, 0, 30, AMBER, 0.5); });
});
/** Old brick, saw-toothed skylights, all of them lit. */
const plant = (c: Cut, w: number, d: number, up = 26) => {
  c.stand(box(-w / 2, -d / 2, w, d, 1), up, RUST);
  for (let x = -w / 2 + 8; x < w / 2 - 12; x += 17) c.pane(x, d / 2 - up + 6, 11, up - 11, 1, x % 3 !== 0);
  c.at(0, -up, 1, () => { for (let y = -d / 2 + 3; y < d / 2 - 12; y += 19) { c.put(box(-w / 2 + 3, y, w - 6, 17, 1), mix(RUST, P.night, 0.25), undefined, 0.4); c.dab(box(-w / 2 + 7, y + 3, w - 14, 7), '#a8e8e0', 0.8); for (let x = -w / 2 + 12; x < w / 2 - 8; x += 12) c.dab(box(x, y + 3, 1.6, 7), P.night, 0.6); c.glow(0, y + 6, w * 0.6, TEAL, 0.22); } });
};
const BODY = ['#5f9ac8', '#d8a050', '#b8c4d0', '#6fb0a0'];
/** Cars taking shape as they ride the line: frame, body, paint, glass. */
const LINE = [1, -1].map((dir) => Array.from({ length: 7 }, (_, i): Toy => ({
  reach: 40, roam: 0,
  draw(c) {
    const done = dir > 0 ? i % 4 : 3 - (i % 4);
    for (const [x, y] of [[-19, -13], [19, -13], [-19, 13], [19, 13]]) c.put(box(x - 6, y - 3, 12, 6, 2), P.night, undefined, 0.3);
    c.stand(box(-31, -13, 62, 26, 9), 5 + done, done ? BODY[i % 4] : STEEL);
    c.at(0, -5 - done, 1, () => { if (!done) { for (const x of [-16, 0, 16]) c.dab(box(x - 5, -8, 10, 16, 1), P.night, 0.7); return; } if (done > 1) c.put(box(-14, -10, 26, 20, 5), mix(BODY[i % 4], '#ffffff', 0.35), undefined, 0.4); if (done > 2) { c.dab(box(-14, -8, 5, 16, 1), P.night, 0.85); c.dab(box(8, -8, 5, 16, 1), P.night, 0.85); for (const y of [-8, 8]) c.dab(disc(29 * dir, y, 2.6), AMBER); } });
  },
  move: (g, t) => g.translate((((i * 100 + dir * t * 24) % 700) + 700) % 700 - 350, 0),
})));
const helper: Toy = { reach: 62, move: (g, t) => g.rotate(Math.sin(t * 0.9) * 0.7), draw(c) { c.stand(box(-9, -50, 18, 50, 7), 7, '#d8904c'); c.at(0, -7, 1, () => { c.dab(box(-3, -44, 6, 38, 3), P.night, 0.35); c.stand(disc(0, 0, 15), 7, STEEL); c.put(disc(0, -49, 9), STEEL, undefined, 0.4); for (const q of [-1, 1]) c.put(poly(q * 3, -54, q * 11, -57, q * 8, -66, q * 4, -65), P.lemon, undefined, 0.3); }); } };
const freighter: Toy = { reach: 104, roam: 30, move: float(0.35), draw(c) { c.line(poly(-15, 70, -44, 100), P.cream, 3, 0.4); c.line(poly(15, 70, 44, 100), P.cream, 3, 0.4); c.stand(poly(0, -92, 24, -66, 25, 74, 14, 86, -14, 86, -25, 74, -24, -66), 13, '#8a4c50'); c.at(0, -13, 1, () => { c.put(poly(0, -84, 18, -62, 19, 72, -19, 72, -18, -62), '#c8b8a8', undefined, 0); for (let y = -36; y < 44; y += 17) c.put(box(-13, y, 26, 12, 1), SMUT, undefined, 0.3); c.stand(box(-14, -64, 28, 17, 3), 12, P.cream); c.at(0, -12, 1, () => c.dab(box(-11, -50, 22, 4), P.night)); c.at(0, 60, 1, () => { c.stand(disc(0, 0, 6), 18, P.coral); }); c.bulb(0, -74, 3); }); } };
const detroit: Land = {
  ground: ['#35658a', '#596080', '#56608c'], cloud: '#d8dce8',
  mood: [{ tint: '#1c2458', wash: 0.24, lamps: 0.35 }, { tint: '#181c44', wash: 0.2, lamps: 0.75 }, { tint: '#141848', wash: 0.24, lamps: 1 }],
  path: wave(300, 22, 1900, 8, 760), wide: 78,
  road: [['#6c7488', STEEL, AMBER], ['#565c70', '#8a90a4', AMBER], ['#545a72', '#9aa0b8', P.cream]],
  gate: [[RUST, AMBER], [STEEL, TEAL]],
  riders: [
    { reach: 26, gap: 560, speed: -34, lane: 18, in: [0, 1, 2], draw: car('#5f9ac8') }, { reach: 26, gap: 560, speed: -34, lane: 18, shift: 0.45, in: [0, 1, 2], draw: car('#b8c4d0') },
    { reach: 26, gap: 610, speed: 44, lane: -18, in: [0, 1, 2], draw: car('#d8a050') }, { reach: 26, gap: 610, speed: 44, lane: -18, shift: 0.52, in: [0, 1, 2], draw: car('#6fb0a0') },
  ],
  lay(l, z, s) {
    const side = s % 2 ? 1 : -1;
    if (z === 0) {
      // Over the Detroit River on the Ambassador Bridge: the road is its deck.
      l.patches(9, ['#386a8c', '#2a5070', '#3f7694'], 80, 150);
      for (let y = 30; y < SECTION; y += 58) l.add(y, 30, 0.2, (c) => { for (let i = 0; i < 4; i++) { const x = c.num(0, W); c.line(poly(x, 0, x + 11, -6, x + 22, 0, x + 33, -6), '#a8d8e0', 2, 0.35); } });
      for (let y = 60; y < SECTION; y += 40) l.add(y, 60, 1.7, (c) => { // cables and hangers either side
        const near = Math.min(Math.abs(y - 300), Math.abs(y - 900)) / 300, out = 48 + (1 - near) * 26, next = 48 + (1 - Math.min(Math.abs(y + 40 - 300), Math.abs(y + 40 - 900)) / 300) * 26;
        for (const q of [-1, 1]) { const x = l.at(y); c.line(poly(x + q * 46, 0, x + q * out, 0), P.cream, 1.6, 0.6); c.at(5, 7, 1, () => c.line(poly(x + q * out, 0, l.at(y + 40) + q * next, 40), '#0c1430', 7, 0.35)); c.line(poly(x + q * out, 0, l.at(y + 40) + q * next, 40), TEAL, 6); c.line(poly(x + q * out, 0, l.at(y + 40) + q * next, 40), '#ffffff', 1.6, 0.7); c.bulb(x + q * out, 0, 2.2, AMBER); }
      });
      for (const y of [300, 900]) { // the towers, with the name in lights between them
        l.hold(l.at(y), y, 120);
        l.add(y, 170, 3, (c) => c.at(l.at(y), 0, 1, () => {
          for (const q of [-1, 1]) c.at(q * 74, 0, 1, () => { c.stand(box(-20, -22, 40, 44, 4), 10, '#8a8094'); c.at(0, -10, 1, () => c.stand(box(-11, -13, 22, 26, 2), 66, TEAL)); c.at(0, -76, 1, () => { c.line(poly(-8, -10, 8, 10), '#ffffff', 1.6, 0.5); c.line(poly(8, -10, -8, 10), '#ffffff', 1.6, 0.5); c.bulb(0, 0, 4.4, P.coral); }); });
          c.at(0, -76, 1, () => { c.stand(box(-64, -7, 128, 14, 2), 7, mix(TEAL, P.night, 0.2)); for (let x = -56; x < 56; x += 16) c.line(poly(x, -13, x + 8, -1, x + 16, -13), P.cream, 1.6, 0.7); });
        }));
      }
      l.toy(110, 590, freighter); l.toy(500, 90, { ...freighter }); l.hold(110, 590, 100); l.hold(500, 90, 100);
      l.scatter(5, 30, (c, i) => { c.stand(poly(0, -24, 10, -6, 9, 18, -9, 18, -10, -6), 7, [P.cream, '#d8a050', '#b8c4d0'][i % 3]); c.at(0, -7, 1, () => { c.stand(box(-6, -4, 12, 12, 2), 7, P.sky); }); });
      l.scatter(5, 34, (c) => { c.stand(blob(c, 34), 7, '#5a7a6c'); c.at(0, -7, 1, () => { for (let i = 0; i < 4; i++) bush(c, c.num(-16, 16), c.num(-12, 12), c.num(8, 13), i % 2 ? P.pine : '#6f9a78'); }); });
      l.scatter(9, 8, (c) => { c.stand(disc(0, 0, 6), 8, P.coral); c.at(0, -8, 1, () => c.bulb(0, 0, 2.6)); });
    } else if (z === 1) {
      for (let y = 30; y < SECTION; y += 60) l.add(y, 31, 0, (c) => { for (let x = 0; x < 11; x++) { const q = x * 60 - 12; c.dab(box(q + 1, -29, 58, 58, 2), (x + y / 60) % 2 >= 1 ? '#626a88' : '#555c78'); for (const [a, b] of [[6, -23], [54, -23], [6, 23], [54, 23]]) c.dab(disc(q + a, b, 1.6), '#a8b0c8', 0.6); } });
      for (const [y, dir] of [[200, 0], [800, 1]] as const) { // the moving line, over the road
        l.hold(300, y, 56); l.hold(100, y, 60); l.hold(500, y, 60);
        l.add(y, 80, 2, (c) => { c.stand(box(-20, -32, W + 40, 64), 14, '#2c3450'); c.at(0, -14, 1, () => { c.put(box(-20, -25, W + 40, 50), '#6c7690', undefined, 0); for (let x = 0; x < W + 20; x += 20) c.dab(box(x, -23, 3, 46), '#3c4660', 0.8); for (const q of [-28, 24]) for (let x = -10; x < W + 20; x += 24) c.dab(poly(x, q, x + 12, q, x + 6, q + 5, x - 6, q + 5), AMBER); for (let x = 16; x < W; x += 60) c.bulb(x, 30, 2.6, TEAL); }); });
        LINE[dir].forEach((t) => l.toy(300, y - 16, t));
        l.toy(92, y - 58, { ...helper }); l.toy(508, y + 62, { ...helper, move: (g, t) => g.rotate(Math.PI + Math.sin(t * 0.8 + 1) * 0.7) });
        l.hold(92, y - 70, 50); l.hold(508, y + 70, 50);
      }
      for (const [q, y] of [[side, 400], [-side, 1010]] as const) {
        const x = l.mark(q, y, 82, (c) => { c.at(0, 16, 1, () => plant(c, 146, 80)); for (const k of [-46, 0, 46]) stack(c, k, -34, 76); });
        for (const k of [-46, 0, 46]) chug(l, x + k, y - 34 - 92, SMOKE('#e8e4ec'));
      }
      l.mark(-side, 470, 66, (c) => { // steel coils
        for (const [x, y] of [[-32, -18], [6, -26], [-14, 22], [32, 14]]) c.at(x, y, 1, () => { c.stand(disc(0, 0, 21), 18, STEEL); c.at(0, -18, 1, () => { for (const r of [17, 13, 9]) c.line(disc(0, 0, r), '#4a5670', 1.4, 0.7); c.dab(disc(0, 0, 6), P.night); }); });
      });
      l.mark(side, 1050, 58, (c) => { // a furnace, glowing
        c.stand(reg(10, 52), 30, '#5a5470'); c.at(0, -30, 1, () => { c.put(reg(10, 40), '#7a4a4c', undefined, 0); c.put(disc(0, 0, 28), '#f0a050', undefined, 0); c.dab(disc(-4, -4, 17), '#ffe0a0'); c.glow(0, 0, 130, AMBER, 0.6); });
      });
      l.scatter(16, 24, (c, i) => { c.stand(box(-19, -14, 38, 28, 2), 14 + (i % 3) * 6, [RUST, '#4f8a8c', '#c08a4c'][i % 3]); c.at(0, -14 - (i % 3) * 6, 1, () => { for (let k = -1; k < 2; k++) c.line(poly(k * 11, -12, k * 11, 12), '#ffffff', 1.4, 0.3); }); });
      l.scatter(6, 40, (c, i) => c.at(0, 8, 1, () => plant(c, 66 + (i % 2) * 10, 44, 22)));
      l.scatter(12, 22, (c) => { for (let k = 0; k < 3; k++) for (let i = 0; i < 3 - k; i++) c.at(0, 0, 1, () => c.stand(box(-18, -9 + i * 9 + k * 4 - k * 8, 36, 6, 1), 4, STEEL)); });
      l.scatter(10, 9, lampPost);
    } else {
      l.patches(8, ['#606c9c', '#4a5480', '#68749f'], 70, 130);
      for (let y = 60; y < SECTION; y += 300) l.add(y, 30, 1.2, (c) => { c.dab(box(-20, -17, W + 40, 34), '#474e6c'); c.line(poly(-20, 0, W + 20, 0), P.cream, 2.4, 0.6, [14, 12]); });
      for (let y = 60; y < SECTION; y += 300) for (const x of [90, 510]) l.hold(x, y, 24);
      l.mark(side, 250, 92, (c) => { // the Renaissance Center: one great glass cylinder and four round it
        c.stand(reg(8, 88), 9, '#8a90a8');
        const glass = (x: number, y: number, r: number, up: number) => c.at(x, y, 1, () => {
          c.stand(disc(0, 0, r, r * 0.86), up, '#4f94a8');
          for (let v = 8; v < up; v += 9) { c.line((() => { const p = new Path2D(); p.ellipse(0, -v, r, r * 0.86, 0, 0.12, Math.PI - 0.12); return p; })(), v % 27 === 8 ? '#ffe0a0' : '#c8f4f0', 2.2, 0.75); }
          c.at(0, -up, 1, () => { c.line(disc(0, 0, r - 4, r * 0.86 - 4), '#ffffff', 1.8, 0.6); c.dab(disc(0, 0, r * 0.5, r * 0.43), '#2c5470'); c.glow(0, up * 0.4, r * 3, TEAL, 0.3); });
        });
        glass(-44, -26, 22, 66); glass(44, -26, 22, 66); glass(0, 8, 30, 124); glass(-46, 40, 22, 66); glass(46, 40, 22, 66);
      });
      l.mark(-side, 460, 76, (c) => { // the Penobscot: steps up to a red ball
        c.at(0, 22, 1, () => { high(c, 112, 62, 44, '#a89a98'); c.at(0, -46, 1, () => { high(c, 78, 46, 46, '#b4a6a0'); c.at(0, -46, 1, () => { high(c, 48, 32, 34, '#c0b2a8'); c.at(0, -34, 1, () => { c.stand(box(-3, -3, 6, 6), 26, P.cream); c.at(0, -32, 1, () => { c.put(disc(0, 0, 9), P.coral); c.glow(0, 0, 60, P.coral, 0.7); }); }); }); }); });
      });
      l.mark(side, 780, 74, (c) => { // the Guardian: orange brick, a crown of coloured tile
        c.at(0, 24, 1, () => { high(c, 104, 58, 52, '#c07850'); c.at(0, -52, 1, () => { high(c, 60, 44, 62, '#c88458', () => { for (let i = 0; i < 5; i++) c.dab(poly(-28 + i * 12, 18, -22 + i * 12, 6, -16 + i * 12, 18), [TEAL, P.cream, AMBER][i % 3]); c.stand(box(-15, -13, 30, 24, 1), 18, '#d89a68'); c.at(0, -18, 1, () => { c.dab(poly(-13, 8, 0, -10, 13, 8), TEAL); c.dab(poly(-7, 8, 0, -2, 7, 8), P.cream); }); }); }); });
      });
      l.mark(-side, 1080, 66, (c) => { // the round fountain in the plaza
        c.put(disc(0, 0, 66), '#7a82a0', undefined, 0.6); for (const r of [54, 42]) c.line(disc(0, 0, r), P.cream, 2, 0.4); c.stand(disc(0, 0, 34), 8, STEEL); c.at(0, -8, 1, () => { c.dab(disc(0, 0, 28), '#5fb8d0'); for (let i = 0; i < 12; i++) c.line(poly(Math.cos(i * 0.524) * 24, Math.sin(i * 0.524) * 24, Math.cos(i * 0.524) * 9, Math.sin(i * 0.524) * 9 - 8), '#e8ffff', 2.4, 0.8); c.glow(0, 0, 80, TEAL, 0.5); });
      });
      l.scatter(26, 40, (c, i) => c.at(0, 14, 1, () => high(c, c.num(48, 64), c.num(36, 46), c.num(34, 72), ['#a890a8', '#c0705c', '#8494b8', '#b0a08c'][i % 4], () => { c.stand(box(-9, -7, 18, 12, 1), 8, SMUT); })));
      l.scatter(12, 17, (c, i) => bush(c, 0, 0, c.num(13, 18), [P.pine, '#6f9a78', '#c89a5c'][i % 3]));
      l.scatter(12, 9, lampPost);
    }
    l.scatter(20, 6, (c, i) => c.dab(z ? box(-6, -2, 12, 4, 1) : disc(0, 0, 3, 2), i % 2 ? '#a8b0c8' : AMBER, 0.45), 1.3);
  },
};

export const LANDS: Record<number, Land> = { 0: town, 1: canyon, 2: works, 6: garden, 8: arcade, 12: detroit };
