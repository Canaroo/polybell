import { TAU, mix, poly, reg, type G } from './draw';
import { CARD as P, Cut, block, box, bush, cog, disc, dome, flower, house, petals } from './paper';
import type { Live } from './sets';

/** Model landscapes for the stages seen from above, each one repeating every LOOP_LENGTH units. */
export const LOOP_LENGTH = 1800;
const W = 600;
/** Ground prints first (0), then roads and rivers (1), then everything that stands up (2). */
export interface Prop { y: number; reach: number; layer: number; seed: number; draw(c: Cut): void }
interface Land { ground: string; veil: number; lay(c: Cut, out: Prop[]): void; live: Live[] }

/** Collects props, keeping them out of each other's way and off the roads. */
class Plot {
  private taken: { x: number; y: number; r: number }[] = [];
  private paths: { at: (y: number) => number; half: number }[] = [];
  constructor(readonly c: Cut, private out: Prop[], live: Live[]) {
    for (const l of live) this.taken.push({ x: l.x, y: l.y, r: l.reach * 0.85 });
  }
  add(y: number, reach: number, layer: number, draw: (c: Cut) => void) {
    this.out.push({ y, reach, layer, seed: (this.c.r() * 1e9) | 0, draw });
  }
  /** Loose sheets laid flat on the ground, for patches of another colour. */
  patches(n: number, cols: string[], lo: number, hi: number, edge = true) {
    for (let i = 0; i < n; i++) {
      const x = this.c.num(-20, W + 20), y = ((i + this.c.r()) / n) * LOOP_LENGTH, s = this.c.num(lo, hi), col = cols[i % cols.length];
      this.add(y, s * 1.5, 0, (c) => c.at(x, 0, 1, () => {
        const p = blob(c, s);
        if (edge) c.put(p, col, undefined, 0.8);
        else c.dab(p, col);
      }));
    }
  }
  /** A winding strip of card. `at` must repeat over LOOP_LENGTH. */
  path(at: (y: number) => number, wide: number, col: string, trim: string, dash?: string) {
    this.paths.push({ at, half: wide / 2 });
    const step = 100;
    for (let y = 0; y < LOOP_LENGTH; y += step) {
      const run = () => { const p = new Path2D(); for (let d = -70; d <= 70; d += 7) p.lineTo(at(y + d), d); return p; };
      this.add(y, 95, 0.5, (c) => c.line(run(), '#1c0c40', wide + 18, 0.16));
      this.add(y, 90, 0.6, (c) => c.line(run(), trim, wide + 9));
      this.add(y, 90, 1, (c) => c.line(run(), col, wide));
      if (dash) for (const d of [-25, 25]) this.add(y + d, 40, 1.5, (c) => { const p = new Path2D(); for (let q = -11; q <= 11; q += 2) p.lineTo(at(y + d + q), q); c.line(p, dash, 3, 0.85); });
    }
  }
  /** Room for something of this size here? Distances wrap round with the landscape. */
  free(x: number, y: number, r: number) {
    if (this.paths.some((p) => Math.abs(p.at(y) - x) < p.half + r + 4)) return false;
    return !this.taken.some((t) => { const dy = Math.abs(t.y - y); return Math.hypot(t.x - x, Math.min(dy, LOOP_LENGTH - dy)) < t.r + r; });
  }
  /** Scatters up to `n` things of size `r` wherever there is room. */
  scatter(n: number, r: number, draw: (c: Cut, i: number) => void, layer = 2, lo = 0, hi = W) {
    for (let i = 0, tries = 0; i < n && tries < n * 14; tries++) {
      const x = this.c.num(lo, hi), y = this.c.r() * LOOP_LENGTH, id = i;
      if (!this.free(x, y, r)) continue;
      this.taken.push({ x, y, r });
      this.add(y, r * 2 + 34, layer, (c) => c.at(x, 0, 1, () => draw(c, id)));
      i++;
    }
  }
  /** One particular thing in one particular place. */
  put(x: number, y: number, r: number, draw: (c: Cut) => void, layer = 2) {
    this.taken.push({ x, y, r });
    this.add(y, r * 1.6 + 40, layer, (c) => c.at(x, 0, 1, () => draw(c)));
  }
}
function blob(c: Cut, s: number, squash = 0.8) {
  const p = new Path2D(), n = 9, k = Array.from({ length: n }, () => c.num(0.75, 1.15));
  const at = (i: number): [number, number] => { const a = (i / n) * TAU, q = s * k[(i + n) % n]; return [Math.cos(a) * q, Math.sin(a) * q * squash]; };
  for (let i = 0; i <= n; i++) {
    const [x, y] = at(i), [u, v] = at(i + 1);
    if (!i) p.moveTo((x + u) / 2, (y + v) / 2);
    else p.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2);
  }
  return p;
}
const wave = (mid: number, a: number, n: number, by = 0, b = 0, m = 5) => (y: number) => mid + Math.sin((y / LOOP_LENGTH) * n * TAU + by) * a + Math.sin((y / LOOP_LENGTH) * m * TAU) * b;
const spin = (rate: number) => (g: G, t: number) => g.rotate(t * rate);

const town: Land = {
  ground: '#4f8f86', veil: 0.2,
  lay(c, out) {
    const l = new Plot(c, out, this.live), roofs = [P.coral, P.violet, P.sky, P.orange, P.pink], walls = [P.cream, '#f6d0a8', '#cfe4ee'];
    l.patches(16, ['#5a9e8e', '#478479', '#69a88f'], 70, 130);
    l.path(wave(225, 60, 2, 0, 16), 50, '#7a6bb4', P.cream, P.cream);
    // Playground: sandpit, slide, roundabout, pond.
    l.put(465, 300, 82, (c) => {
      c.put(disc(0, 0, 84, 60), '#8a5a56'); c.put(disc(0, 0, 75, 52), '#f2cf94', undefined, 0); for (let i = 0; i < 12; i++) c.dab(disc(c.num(-50, 50), c.num(-30, 30), 2), '#c89a64');
      c.at(-20, 8, 1, () => { c.stand(box(-15, -12, 30, 24), 14, '#e8b878'); c.at(0, -14, 1, () => c.stand(box(-8, -6, 16, 12), 12, '#e8b878')); });
      c.at(34, 14, 1, () => c.stand(disc(0, 0, 12), 14, P.coral)); c.at(34, 0, 1, () => c.dab(disc(0, 0, 8), '#f2cf94'));
    });
    l.put(90, 700, 88, (c) => {
      c.put(disc(0, 0, 88, 62), P.cream); c.put(disc(0, 0, 80, 54), P.sky, undefined, 0); c.put(disc(-6, 4, 58, 36), '#98c8f0', undefined, 0);
      for (const [x, y, col] of [[-30, -10, P.coral], [26, 14, P.lemon]] as const) c.at(x, y, 1, () => { c.stand(poly(-16, 0, -9, -8, 14, -8, 18, 0, 14, 8, -9, 8), 6, col); c.at(-1, -6, 1, () => c.stand(poly(-7, -5, 5, 0, -7, 5), 10, P.cream)); });
      for (const [x, y] of [[50, -20], [-52, 18], [2, 34]]) { c.dab(disc(x, y, 9, 6), P.leaf); c.dab(petals(5, 4), P.pink); }
    });
    l.put(470, 1130, 84, (c) => { // slide and swings
      c.stand(box(-60, -18, 26, 36, 3), 44, P.lemon); c.put(poly(-36, -56, -36, -30, 46, 32, 62, 14), P.coral); c.put(poly(-36, -50, -36, -38, 50, 24, 56, 18), P.pink, undefined, 0);
      for (let i = 0; i < 4; i++) c.dab(box(-57, -20 + i * 10 - 6, 20, 4), P.violet);
    });
    l.put(100, 1480, 74, (c) => { // letter-block tower
      block(c, -26, 24, 42, 30, P.coral, 0); block(c, 24, 28, 42, 30, P.sky, 5); block(c, 2, -8, 42, 34, P.lemon, 6); block(c, 2, -42, 34, 28, P.mint, 1);
    });
    l.scatter(26, 40, (c, i) => house(c, 0, 0, c.num(50, 66), c.num(38, 46), c.num(18, 34), walls[i % 3], roofs[i % 5]));
    l.scatter(12, 24, (c, i) => block(c, 0, 0, 32, c.num(16, 28), [P.coral, P.lemon, P.mint, P.sky, P.pink][i % 5], i));
    l.scatter(44, 17, (c, i) => bush(c, 0, 0, c.num(15, 20), [P.leaf, P.pine, '#8fc47a', '#e89a7a'][i % 4]));
    l.scatter(70, 7, (c, i) => flower(c, 0, 0, c.num(5, 7), [P.cream, P.pink, P.lemon, P.coral][i % 4]), 1.6);
  },
  live: [
    { x: 480, y: 730, reach: 62, move: spin(0.5), draw(c) { c.put(disc(0, 0, 54), P.violet); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; c.dab(poly(0, 0, Math.cos(a) * 50, Math.sin(a) * 50, Math.cos(a + 0.4) * 50, Math.sin(a + 0.4) * 50), i % 2 ? P.cream : P.coral); } for (let i = 0; i < 4; i++) c.put(disc(Math.cos(i * 1.57) * 36, Math.sin(i * 1.57) * 36, 8), P.lemon); c.put(disc(0, 0, 12), P.sky); } },
    { x: 505, y: 1570, reach: 60, move: spin(0.9), draw(c) { for (let i = 0; i < 4; i++) c.at(0, 0, 1, () => { c.put(poly(-4, 0, 4, 0, 13, -52, -13, -52), i % 2 ? P.cream : P.coral); for (const y of [-22, -36]) c.line(poly(-9, y, 9, y), '#1c0c40', 1.4, 0.3); }, (i / 4) * TAU); c.put(disc(0, 0, 10), P.lemon); } },
  ],
};

const canyon: Land = {
  ground: '#3f82a8', veil: 0.2,
  lay(c, out) {
    const l = new Plot(c, out, this.live), rock = ['#a85a5a', '#c8705f', '#e08a68', '#f0a878', '#f8c898'];
    for (let y = 0; y < LOOP_LENGTH; y += 50) l.add(y, 30, 0, (c) => { for (let x = -20 + ((y / 50) % 2) * 34; x < W + 30; x += 68) c.line(poly(x, 0, x + 13, -7, x + 26, 0), '#8fc4dc', 2.4, 0.45); });
    // Paper mesas: the same outline stepped upward, like contour lines cut from card.
    const mesa = (x: number, y: number, s: number, steps: number) => l.put(x, y, s * 0.95, (c) => {
      const k = Array.from({ length: 10 }, () => c.num(0.78, 1.12));
      for (let i = 0; i < steps; i++) {
        const q = s * (1 - i / (steps + 0.6)), pts = k.flatMap((m, j) => { const a = (j / 10) * TAU; return [Math.cos(a) * q * m * 1.15, Math.sin(a) * q * m * 0.82]; });
        c.at(0, -i * 15, 1, () => c.stand(poly(...pts), 13, rock[i % 5]));
      }
      c.at(0, -steps * 15 + 2, 1, () => { for (let i = 0; i < 3; i++) c.at((i - 1) * s * 0.15, (i % 2) * 8, 1, () => pine(c, 13, i % 2 ? P.leaf : P.pine)); });
    });
    const pine = (c: Cut, s: number, col: string) => { // a cone of folded paper from above
      c.stand(reg(8, s), s * 0.5, col);
      c.at(0, -s * 0.5, 1, () => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU - Math.PI / 2; c.dab(poly(0, -s * 0.5, Math.cos(a) * s, Math.sin(a) * s, Math.cos(a + 0.785) * s, Math.sin(a + 0.785) * s), i % 2 ? '#ffffff' : '#1c0c40', 0.16); } });
    };
    for (const [x, y, s, n] of [[70, 150, 116, 5], [540, 330, 126, 4], [40, 560, 104, 4], [520, 760, 118, 5], [90, 960, 122, 4], [560, 1150, 108, 4], [60, 1370, 118, 5], [520, 1560, 128, 5]] as const) mesa(x, y, s, n);
    // A folded-paper bridge.
    for (const y of [470, 1260]) l.put(300, y, 64, (c) => { for (let i = 0; i < 11; i++) c.at(-140 + i * 28, -Math.sin((i / 10) * Math.PI) * 26, 1, () => c.stand(box(-13, -17, 26, 34, 2), 7, i % 2 ? P.cream : P.coral)); });
    l.scatter(9, 34, (c, i) => { // paper boats, with a wake
      c.line(poly(-10, 26, -22, 46), P.cream, 2, 0.5); c.line(poly(10, 26, 22, 46), P.cream, 2, 0.5);
      c.stand(poly(0, -30, 15, -6, 11, 22, -11, 22, -15, -6), 8, P.cream, 0); c.at(0, -10, 1, () => { c.stand(poly(0, -14, 8, 6, -8, 6), 12, [P.coral, P.lemon, P.pink][i % 3], 0); });
    });
    l.scatter(12, 26, (c, i) => { // origami cranes
      const col = [P.pink, P.cream, P.lemon, P.mint, P.violet][i % 5];
      c.at(9, 16, 1, () => c.dab(poly(0, -26, 9, -4, 34, 10, 4, 8, 0, 28, -4, 8, -34, 10, -9, -4), '#1c0c40', 0.32), i);
      c.at(0, 0, 1, () => { c.put(poly(0, 0, 38, 12, 8, -8), col); c.put(poly(0, 0, -38, 12, -8, -8), mix(col, '#1c0c40', 0.16)); c.put(poly(-7, -4, 0, -30, 7, -4, 0, 8), mix(col, '#ffffff', 0.35), 0); c.put(poly(-5, 4, 5, 4, 0, 28), col, 0); }, i);
    });
    l.scatter(16, 22, (c, i) => { c.stand(blob(c, 20), 10, rock[1 + (i % 4)]); c.at(0, -11, 1, () => pine(c, 10, i % 2 ? P.leaf : P.pine)); });
    l.scatter(26, 11, (c, i) => { if (i % 3) { c.put(disc(0, 0, 11, 8), P.leaf, undefined, 0.5); flower(c, 2, -2, 6, i % 2 ? P.pink : P.cream); } else c.stand(blob(c, 9), 7, rock[2]); });
  },
  live: [
    { x: 300, y: 80, reach: 60, move: spin(0.7), draw(c) { for (let i = 0; i < 4; i++) c.at(0, 0, 1, () => { c.put(poly(0, 0, 0, -50, 30, -26), [P.coral, P.lemon, P.mint, P.pink][i]); c.put(poly(0, 0, 0, -50, 12, -30), '#fff0d8', undefined, 0); }, (i / 4) * TAU); c.put(disc(0, 0, 6), P.cream); } },
    { x: 310, y: 860, reach: 60, move: spin(-0.6), draw(c) { for (let i = 0; i < 4; i++) c.at(0, 0, 1, () => { c.put(poly(0, 0, 0, -50, 30, -26), [P.violet, P.sky, P.orange, P.cream][i]); c.put(poly(0, 0, 0, -50, 12, -30), '#fff0d8', undefined, 0); }, (i / 4) * TAU); c.put(disc(0, 0, 6), P.cream); } },
  ],
};

const SWEET = [P.pink, P.mint, P.lemon, P.sky, P.orange, P.violet];
const works: Land = {
  ground: '#8a4a94', veil: 0.22,
  lay(c, out) {
    const l = new Plot(c, out, this.live);
    // Factory floor tiles.
    for (let y = 30; y < LOOP_LENGTH; y += 60) l.add(y, 31, 0, (c) => { for (let x = 0; x < 10; x++) c.dab(box(x * 60 + 2, -28, 56, 56, 6), (x + y / 60) % 2 >= 1 ? '#9a58a2' : '#7e4289'); });
    l.path(wave(330, 46, 2, 1, 18), 62, '#6a3a44', '#f6d0b0');
    for (let i = 0; i < 24; i++) { const y = i * 75 + 20; l.add(y, 20, 1.5, (c) => { const x = wave(330, 46, 2, 1, 18)(y); c.line(poly(x - 16, 0, x - 2, 5, x + 12, 0), '#a86a62', 4, 0.8); }); }
    // Conveyor belts carrying sweets, crossing over the chocolate river.
    for (const [y, dir] of [[230, 1], [830, -1], [1430, 1]] as const) l.put(300, y, 56, (c) => {
      c.at(-300, 0, 1, () => {
        c.stand(box(-20, -27, W + 40, 54), 16, '#5a4a88'); c.at(0, -16, 1, () => {
          c.put(box(-20, -20, W + 40, 40), '#7a6ab0', undefined, 0); for (let x = 0; x < W; x += 24) c.line(poly(x, -18, x + dir * 9, 0, x, 18), '#a89ad4', 3, 0.7);
          for (let i = 0; i < 8; i++) c.at(40 + i * 76, 0, 1, () => sweet(c, i, 15));
        });
      });
    });
    const sweet = (c: Cut, i: number, s: number) => {
      const col = SWEET[i % 6];
      if (i % 4 === 0) { c.stand(disc(0, 0, s), s * 0.7, col); c.at(0, -s * 0.7, 1, () => { c.dab(disc(-s * 0.3, -s * 0.3, s * 0.3), '#ffffff', 0.6); }); }
      else if (i % 4 === 1) { c.put(poly(-s * 1.9, -s * 0.7, -s * 0.8, 0, -s * 1.9, s * 0.7), col); c.put(poly(s * 1.9, -s * 0.7, s * 0.8, 0, s * 1.9, s * 0.7), col); c.stand(disc(0, 0, s), 5, col); c.at(0, -5, 1, () => { for (const x of [-0.45, 0.25]) c.dab(box(s * x, -s * 0.8, s * 0.24, s * 1.6, 2), P.cream, 0.85); }); }
      else if (i % 4 === 2) { c.stand(disc(0, 0, s * 1.15), 7, '#e0a870'); c.at(0, -7, 1, () => { c.put(petals(9, s * 0.95, 0.42), col, undefined, 0); c.dab(disc(0, 0, s * 0.34), '#6a3a56'); for (let k = 0; k < 9; k++) c.dab(box(Math.cos(k * 0.7) * s * 0.7, Math.sin(k * 0.7) * s * 0.7, 4, 2), P.cream); }); }
      else { c.stand(box(-s, -s * 0.8, s * 2, s * 1.6, 3), 9, '#8a5046'); c.at(0, -9, 1, () => { for (const x of [-0.5, 0.5]) c.dab(box(s * x - s * 0.38, -s * 0.55, s * 0.76, s * 1.1, 2), '#b87a64'); }); }
    };
    const vat = (x: number, y: number, col: string) => l.put(x, y, 74, (c) => {
      c.stand(disc(0, 0, 66, 54), 38, '#b8a8dc'); c.at(0, -38, 1, () => { c.put(disc(0, 0, 57, 46), col, undefined, 0); for (let k = 1; k < 4; k++) c.line(disc(k * 3, k * 2, 50 - k * 13, 40 - k * 11), P.cream, 3.5, 0.6); });
      for (let i = 0; i < 6; i++) c.dab(disc(-46 + i * 18, 40 - Math.abs(i - 2.5) * 5, 3), P.lemon);
    });
    vat(110, 480, P.pink); vat(505, 1060, P.mint); vat(100, 1650, P.lemon);
    l.scatter(7, 48, (c, i) => { // lollipops lying down
      c.at(0, 0, 1, () => { c.stand(box(-4, 10, 8, 62, 3), 4, P.cream); c.stand(disc(0, -8, 32), 9, SWEET[i % 6]); c.at(0, -17, 1, () => { const p = new Path2D(); for (let a = 0; a < 15; a += 0.2) p.lineTo(Math.cos(a) * a * 1.9, Math.sin(a) * a * 1.9); c.line(p, P.cream, 5, 0.85); }); }, (i % 3) * 0.3 - 0.3);
    });
    l.scatter(8, 40, (c, i) => { // striped canes
      const p = new Path2D(); p.moveTo(-14, 38); p.lineTo(-14, -14); p.arc(4, -14, 18, Math.PI, 0);
      c.at(5, 8, 1, () => c.line(p, '#1c0c40', 15, 0.3)); c.line(p, P.cream, 14); c.line(p, i % 2 ? P.coral : P.leaf, 14, 1, [9, 13]);
    });
    l.scatter(26, 27, (c, i) => { // gumdrops
      const col = SWEET[i % 6];
      for (let k = 0; k < 5; k++) c.at(0, -k * 6, 1, () => c.stand(disc(0, 0, 25 - k * k * 0.95, 21 - k * k * 0.8), 6, mix(col, '#ffffff', k * 0.07)));
      c.dab(disc(-7, -33, 4, 3), '#ffffff', 0.7);
    });
    l.scatter(30, 23, (c, i) => sweet(c, i, 14));
    l.scatter(60, 7, (c, i) => c.at(0, 0, 1, () => c.put(box(-7, -2.5, 14, 5, 2.5), SWEET[i % 6], undefined, 0.4), i), 1.6);
  },
  live: [
    { x: 490, y: 620, reach: 66, move: spin(0.45), draw(c) { c.put(cog(48, 12), P.brass); c.put(disc(0, 0, 36), P.orange, undefined, 0.4); for (let i = 0; i < 5; i++) c.dab(disc(Math.cos(i * 1.257) * 22, Math.sin(i * 1.257) * 22, 7), '#6a3a56'); c.put(disc(0, 0, 9), P.lemon); } },
    { x: 95, y: 1180, reach: 66, move: spin(-0.5), draw(c) { c.put(disc(0, 0, 54), P.cream); for (let i = 0; i < 8; i++) { const p = new Path2D(); p.moveTo(0, 0); p.quadraticCurveTo(34, 10, Math.cos(0.7) * 54, Math.sin(0.7) * 54); p.arc(0, 0, 54, 0.7, 1.09); p.quadraticCurveTo(16, 24, 0, 0); c.at(0, 0, 1, () => c.dab(p, i % 2 ? P.coral : P.pink), (i / 8) * TAU); } } },
  ],
};

const garden: Land = {
  ground: '#5a8a5a', veil: 0.24,
  lay(c, out) {
    const l = new Plot(c, out, this.live), hedge = '#4f9a6a';
    for (let y = 30; y < LOOP_LENGTH; y += 60) l.add(y, 31, 0, (c) => c.dab(box(-20, -30, W + 40, 60), (y / 60) % 2 >= 1 ? '#639464' : '#548355')); // mown stripes
    l.patches(8, ['#70a068', '#4c7a56'], 60, 110);
    l.path(wave(330, 54, 2, 2, 14), 46, '#d8c090', '#8a7458');
    for (let i = 0; i < 60; i++) { const y = i * 30; l.add(y, 16, 1.5, (c) => c.dab(box(wave(330, 54, 2, 2, 14)(y) - 16 + (i % 3) * 8, -4, 13, 8, 3), '#b89a6c', 0.7)); }
    const row = (x: number, y: number, w: number, d: number, n = hedge) => c0.at(x, y, 1, () => {
      c0.stand(box(-w / 2, -d / 2, w, d, 6), 18, n); c0.at(0, -18, 1, () => { for (let i = 0; i < (w * d) / 260; i++) c0.dab(disc(c0.num(-w / 2 + 6, w / 2 - 6), c0.num(-d / 2 + 6, d / 2 - 6), 4), '#8fd08a', 0.6); });
    });
    let c0 = c;
    // Hedge maze with a sundial at its heart.
    l.put(120, 330, 118, (c) => { c0 = c; row(0, -84, 200, 18); row(-91, 0, 18, 150); row(91, -20, 18, 108); row(-10, -46, 120, 16); row(-50, 10, 16, 96); row(48, 20, 16, 70); row(-14, 84, 172, 18);
      c.at(0, 24, 1, () => { c.stand(reg(8, 21), 9, P.cream); c.at(0, -9, 1, () => { for (let i = 0; i < 8; i++) c.dab(disc(Math.cos(i * 0.785) * 14, Math.sin(i * 0.785) * 14, 1.8), P.plum); c.put(poly(-3, 0, 3, 0, 0, -26), P.brass); }); }); });
    // Fountain, greenhouse, and formal beds.
    l.put(500, 640, 86, (c) => { c.stand(reg(12, 82), 12, P.cream); c.at(0, -12, 1, () => { c.put(reg(12, 70), P.sky, undefined, 0); c.line(disc(0, 0, 50), P.cream, 2.5, 0.6); c.stand(disc(0, 0, 30, 26), 24, P.cream); c.at(0, -24, 1, () => { c.put(disc(0, 0, 23, 19), '#98c8f0', undefined, 0); c.stand(disc(0, 0, 9), 18, P.cream); for (let i = 0; i < 9; i++) c.dab(disc(Math.cos(i * 0.7) * 16, Math.sin(i * 0.7) * 13 - 18, 3), '#ffffff', 0.9); }); }); });
    l.put(110, 1060, 96, (c) => { c.stand(box(-80, -48, 160, 96, 4), 34, '#b8e0dc'); c.at(0, -34, 1, () => { c.put(poly(-84, 0, 84, 0, 84, 52, -84, 52), '#a8d8dc'); c.put(poly(-84, -52, 84, -52, 84, 0, -84, 0), '#d0f0ec', undefined, 0); for (let i = 0; i <= 6; i++) c.line(poly(-84 + i * 28, -52, -84 + i * 28, 52), P.cream, 3); for (let i = 0; i < 10; i++) c.dab(disc(-66 + (i % 5) * 33, i < 5 ? -26 : 26, 8), [P.pink, P.leaf, P.coral][i % 3], 0.55); }); });
    const bed = (x: number, y: number) => l.put(x, y, 62, (c) => { c.stand(reg(8, 58), 7, '#8a6a52'); c.at(0, -7, 1, () => { for (const [r, n, col] of [[44, 13, P.pink], [29, 9, P.lemon], [14, 5, P.coral]] as const) for (let i = 0; i < n; i++) flower(c, Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r, 8, col); bush(c, 0, 0, 9, P.leaf); }); });
    bed(500, 180); bed(500, 1290); bed(110, 1600);
    l.scatter(9, 44, (c, i) => { c0 = c; if (i % 2) row(0, 0, 84, 20); else row(0, 0, 20, 74); });
    l.scatter(16, 27, (c, i) => { // clipped spirals and balls in pots
      c.stand(box(-13, -13, 26, 26, 3), 12, '#c8785a'); for (let k = 0; k < 4; k++) c.at(0, -12 - k * 10, 1, () => c.stand(disc(0, 0, 19 - k * 4), 10, i % 2 ? P.leaf : '#7fb86a')); c.at(0, -54, 1, () => c.dab(disc(0, 0, 4), P.lemon));
    });
    l.scatter(8, 26, (c) => { c.stand(cog(20, 10), 7, P.brass); c.at(0, -7, 1, () => { c.dab(disc(0, 0, 11), '#8a5a3a'); c.dab(disc(0, 0, 6), P.lemon); }); });
    l.scatter(36, 18, (c, i) => bush(c, 0, 0, c.num(15, 21), [P.leaf, '#8fc47a', P.pine, '#d88fb0'][i % 4]));
    l.scatter(90, 8, (c, i) => flower(c, 0, 0, c.num(6, 9), [P.pink, P.lemon, P.cream, P.violet, P.coral][i % 5]), 1.6);
  },
  live: ([[70, 80, 60, 14, 0.35], [545, 900, 74, 16, -0.28], [70, 1310, 66, 14, 0.32], [530, 1500, 56, 12, -0.4]] as const).map(([x, y, r, n, v]): Live => ({
    x, y, reach: r * 1.3, move: spin(v),
    draw(c) { c.put(cog(r, n), P.brass, undefined, 1.4); c.put(disc(0, 0, r * 0.76), '#b8803f', undefined, 0.5); for (let i = 0; i < 5; i++) c.dab(disc(Math.cos(i * 1.257) * r * 0.46, Math.sin(i * 1.257) * r * 0.46, r * 0.18), '#3f6348'); c.put(disc(0, 0, r * 0.22), P.lemon); },
  })),
};

const arcade: Land = {
  ground: '#3f3486', veil: 0.16,
  lay(c, out) {
    const l = new Plot(c, out, this.live), NEON = ['#5fd8f0', '#f078c8', '#ffd966', '#7fe0b0', '#f59a5c'];
    // That carpet.
    for (let i = 0; i < 150; i++) {
      const x = c.num(0, W), y = c.r() * LOOP_LENGTH, col = NEON[i % 5], k = i % 6, a = c.r() * 6;
      l.add(y, 30, 0, (c) => c.at(x, 0, 1, () => {
        if (k === 0) { const p = new Path2D(); for (let q = 0; q <= 40; q += 2) p.lineTo(q - 20, Math.sin(q * 0.35) * 6); c.line(p, col, 3.5, 0.6); }
        else if (k === 1) c.line(reg(3, 11), col, 3, 0.6);
        else if (k === 2) c.dab(reg(5, 11, 0, 0.45), col, 0.55);
        else if (k === 3) c.line(disc(0, 0, 8), col, 3, 0.55);
        else if (k === 4) c.dab(poly(-3, -12, 6, -12, 1, -2, 8, -2, -5, 13, -1, 2, -7, 2), col, 0.55);
        else for (const q of [-9, 0, 9]) c.dab(disc(q, 0, 2.6), col, 0.6);
      }, a));
    }
    l.path(wave(300, 60, 2, 4, 20), 44, '#6a58b8', '#5fd8f0', '#ffd966');
    const cabinet = (c: Cut, i: number) => {
      const col = [P.coral, P.sky, P.lemon, P.mint, P.pink, P.violet][i % 6];
      c.stand(box(-23, -20, 46, 44, 3), 46, col);
      c.at(0, 24, 1, () => { c.dab(box(-19, -44, 38, 27, 3), '#1c0c40'); c.dab(box(-16, -41, 32, 21, 2), NEON[(i + 2) % 5], 0.9); for (let k = 0; k < 6; k++) c.dab(box(-13 + ((k * 11) % 26), -38 + ((k * 7) % 15), 4, 3), '#ffffff', 0.9); c.dab(poly(-20, -14, 20, -14, 23, -6, -23, -6), '#1c0c40', 0.7); c.dab(disc(-10, -10, 3), P.coral); for (const x of [3, 10]) c.dab(disc(x, -10, 2.2), P.lemon); });
      c.at(0, -46, 1, () => { c.dab(box(-19, -16, 38, 14, 2), P.cream, 0.95); c.dab(reg(5, 6, 0, 0.5), P.coral); });
    };
    for (const y of [160, 1010]) for (let i = 0; i < 4; i++) l.put(y === 160 ? 330 + 86 + i * 52 : 30 + i * 52, y, 32, (c) => cabinet(c, i + y)); // rows of machines
    l.put(105, 420, 92, (c) => { // air hockey
      c.stand(box(-54, -80, 108, 160, 16), 22, P.sky); c.at(0, -22, 1, () => { c.put(box(-45, -71, 90, 142, 12), P.cream, undefined, 0); c.line(poly(-44, 0, 44, 0), P.coral, 4); c.line(disc(0, 0, 21), P.coral, 4); c.dab(box(-18, -73, 36, 7), P.night); c.dab(box(-18, 66, 36, 7), P.night); c.at(-12, 40, 1, () => c.stand(disc(0, 0, 11), 8, P.coral)); c.at(14, -42, 1, () => c.stand(disc(0, 0, 11), 8, P.leaf)); c.put(disc(18, 10, 6), P.night); });
    });
    l.put(490, 470, 92, (c) => { // claw machine
      c.stand(box(-50, -40, 100, 86, 5), 78, P.pink); c.at(0, 46, 1, () => { c.dab(box(-43, -74, 86, 48, 3), '#c8ecf4', 0.92); for (let i = 0; i < 9; i++) c.dab(disc(-34 + (i % 5) * 17, -36 - (i > 4 ? 11 : 0), 8), SWEET[i % 6]); c.line(poly(6, -74, 6, -62), P.grey, 3); c.put(poly(-4, -62, 16, -62, 12, -52, 6, -58, 0, -52), P.grey, undefined, 0); c.dab(box(-38, -18, 30, 13, 3), P.night); });
      c.at(0, -78, 1, () => { c.dab(box(-40, -30, 80, 60, 4), P.lemon, 0.9); c.dab(reg(5, 22, 0, 0.5), P.coral); });
    });
    for (const [x, y] of [[90, 1330], [510, 1640]]) l.put(x, y, 88, (c) => { // skee-ball lanes
      for (let i = 0; i < 3; i++) c.at(-50 + i * 50, 0, 1, () => { c.stand(box(-21, -72, 42, 144, 5), 14, [P.orange, P.mint, P.violet][i]); c.at(0, -14, 1, () => { c.dab(box(-15, -10, 30, 76, 4), '#f0c890'); c.put(dome(0, -14, 19, false, 48), P.night, undefined, 0); for (const [q, r] of [[-26, 13], [-38, 8], [-51, 5]]) c.line(disc(0, q, r), P.lemon, 3); }); });
    });
    l.put(105, 760, 84, (c) => { // prize counter
      c.stand(box(-76, -26, 152, 56, 6), 28, P.brown); c.at(0, -28, 1, () => { c.put(box(-70, -20, 140, 44, 4), '#d8a878', undefined, 0); for (let i = 0; i < 6; i++) c.at(-56 + i * 22, 2, 1, () => { c.stand(petals(5, 9), 9, SWEET[i]); c.dab(disc(0, -9, 3), P.cream); }); });
    });
    l.scatter(16, 32, (c, i) => cabinet(c, i));
    l.scatter(16, 17, (c, i) => { c.stand(disc(0, 0, 14), 16, [P.coral, P.sky, P.mint][i % 3]); c.at(0, -16, 1, () => c.dab(disc(0, 0, 10), '#ffffff', 0.3)); }); // stools
    l.scatter(22, 13, (c, i) => { for (let k = 0; k < 3; k++) c.at((k - 1) * 7, (k % 2) * 6, 1, () => c.stand(disc(0, 0, 7), 3 + ((k * i) % 3) * 4, P.brass)); }); // tokens
    l.scatter(12, 24, (c, i) => c.at(0, 0, 1, () => { const p = new Path2D(); for (let q = -24; q <= 24; q += 3) p.lineTo(q, Math.sin(q * 0.16) * 9); c.line(p, '#1c0c40', 13, 0.2); c.line(p, [P.coral, P.lemon][i % 2], 10); c.line(p, P.cream, 7, 0.7, [2, 8]); }, i), 1.6); // ticket ribbons
  },
  live: [
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i): Live => ({ // light-up dance floor
      x: 440 + (i % 3) * 50, y: 800 + ((i / 3) | 0) * 50, reach: 32,
      draw(c) { c.stand(box(-23, -23, 46, 46, 4), 5, SWEET[(i * 5) % 6]); c.at(0, -5, 1, () => c.dab(box(-15, -15, 30, 30, 3), '#ffffff', 0.45)); },
      move: (g, t) => { g.globalAlpha = 0.55 + 0.45 * Math.max(0, Math.sin(t * 2.2 + i * 2.4)); },
    })),
    { x: 500, y: 1330, reach: 66, move: spin(0.6), draw(c) { c.put(disc(0, 0, 58), P.lemon, undefined, 1.4); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.dab(poly(0, 0, Math.cos(a) * 51, Math.sin(a) * 51, Math.cos(a + 0.5236) * 51, Math.sin(a + 0.5236) * 51), SWEET[i % 6]); } for (let i = 0; i < 12; i++) c.bulb(Math.cos((i / 12) * TAU) * 54, Math.sin((i / 12) * TAU) * 54, 2.6, P.cream); c.put(disc(0, 0, 12), P.cream); } },
  ],
};
export const LANDS: Record<number, Land> = { 0: town, 1: canyon, 2: works, 6: garden, 8: arcade };
