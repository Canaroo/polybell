import { TAU, clamp, mix, poly, reg, type G } from './draw';
import { CARD as P, Cut, box, cog, disc, petals, seeded } from './paper';

/**
 * What makes a boss a centrepiece: a big folded-paper rosette turning slowly
 * behind it, hung with things from its own stage, and the great splits that open
 * in it as it is worn down.
 */
const { cream, coral, lemon, mint, sky, pink, orange, violet, plum, brown, leaf, pine, night, brass, grey } = P;
type Bit = (c: Cut, i: number) => void;
const star = (r: number, col: string): Bit => (c) => c.put(reg(5, r, -Math.PI / 2, 0.5), col, 0, 0.5);
const ball = (r: number, ...cols: string[]): Bit => (c, i) => { c.put(disc(0, 0, r), cols[i % cols.length], 0, 0.5); c.dab(disc(-r * 0.3, -r * 0.3, r * 0.25), '#ffffff', 0.6); };
const bloom = (r: number, ...cols: string[]): Bit => (c, i) => { c.put(petals(6, r), cols[i % cols.length], undefined, 0.5); c.dab(disc(0, 0, r * 0.32), lemon); };
const wheel = (r: number, col: string): Bit => (c) => { c.put(cog(r, 8), col, 0, 0.5); c.dab(disc(0, 0, r * 0.4), night, 0.55); };
const path = (d: string) => new Path2D(d);
/** Each ornament is drawn pointing outward, up being away from the middle. */
const BITS = {
  block: ((c, i) => { c.put(box(-11, -11, 22, 22, 3), [coral, mint, lemon][i % 3], 2, 0.6); c.dab([disc(0, 0, 5), poly(0, -6, 6, 5, -6, 5), reg(5, 7, 0, 0.5)][i % 3], cream); }) as Bit,
  cup: ((c, i) => { c.put(path('M-12-8H12L8 9H-8Z'), [cream, pink][i % 2], 1, 0.6); c.line(path('M11-5Q21-4 9 5'), [cream, pink][i % 2], 3.4); c.dab(box(-10, -4, 20, 3.5), coral, 0.8); }) as Bit,
  chili: ((c, i) => { c.put(path('M-4 10C-13 4-9-13 4-16C-1-6 8-2 4 6C2 11-2 12-4 10Z'), i % 2 ? coral : orange, 0, 0.5); c.dab(box(-4, 8, 6, 6, 2), leaf); }) as Bit,
  cactus: ((c, i) => { if (i % 2) return star(13, brass)(c, i); c.put(box(-5, -17, 10, 30, 5), leaf, 0, 0.5); c.put(path('M-5 2H-13V-8H-9V-3H-5ZM5-2H13V-12H9V-7H5Z'), leaf, undefined, 0.3); }) as Bit,
  taxi: ((c) => { c.put(path('M-16 6V-2L-9-4L-5-12H7L11-4L16-2V6Z'), lemon, undefined, 0.6); for (let x = -14; x < 14; x += 7) c.dab(box(x, 0, 3.5, 3), night, 0.8); for (const x of [-9, 9]) c.put(disc(x, 7, 4), night, undefined, 0.2); }) as Bit,
  tower: ((c, i) => { const h = 24 + (i % 3) * 9; c.put(path(`M-10 14V${8 - h}H-5V${-h}H5V${8 - h}H10V14Z`), [sky, orange, violet][i % 3], 0, 0.5); for (let y = 12 - h; y < 10; y += 8) for (const x of [-6, 2]) c.dab(box(x, y, 4, 4), lemon, 0.95); }) as Bit,
  gear: ((c, i) => wheel(i % 2 ? 11 : 16, i % 2 ? grey : orange)(c, i)) as Bit,
  disc: ((c) => { c.put(disc(0, 0, 17), night, undefined, 0.7); for (const r of [13.5, 10.5]) c.line(disc(0, 0, r), grey, 1, 0.6); c.dab(disc(0, 0, 6), coral); c.dab(disc(0, 0, 1.6), cream); }) as Bit,
  film: ((c, i) => { if (i % 2) return star(14, lemon)(c, i); c.put(box(-15, -10, 30, 20, 2), night, undefined, 0.6); c.dab(box(-11, -5, 22, 10), cream, 0.9); for (let x = -12; x < 13; x += 6) for (const y of [-8.500, 6]) c.dab(box(x, y, 3, 2.5), cream, 0.8); }) as Bit,
  frond: ((c) => { c.put(path('M0 12C-16 2-13-20 0-32C13-20 16 2 0 12Z'), leaf, 0, 0.6); c.line(poly(0, 10, 0, -26), cream, 1.6, 0.5); for (const y of [-18, -9, 0]) c.line(path(`M-8 ${y - 5}L0 ${y}L8 ${y - 5}`), cream, 1.2, 0.4); }) as Bit,
  fish: ((c, i) => { c.put(path('M-15 0Q-2-13 9 0L17-8V8L9 0Q-2 13-15 0Z'), [coral, lemon, mint][i % 3], undefined, 0.5); c.dab(disc(-7, -1.5, 2), night); }) as Bit,
  wave: ((c, i) => { c.put(path('M-18 10C-18-12 4-18 12-6C4-9-1-3 4 3C8 8 14 9 18 10Z'), i % 2 ? sky : mint, undefined, 0.6); c.line(path('M-13 8C-12-6 0-11 8-7'), '#ffffff', 2, 0.6); }) as Bit,
  crane: ((c, i) => { const col = [coral, sky, lemon][i % 3]; c.put(poly(0, 8, -18, -10, -3, -1), col, undefined, 0.5); c.put(poly(0, 8, 18, -10, 3, -1), mix(col, night, 0.2), undefined, 0.5); c.put(poly(-3, 2, 0, -16, 3, 2, 0, 11), cream, 0, 0.4); }) as Bit,
  moon: ((c, i) => { if (i % 2) return star(12, lemon)(c, i); c.put(path('M5-15A15 15 0 1 0 13 8A13 13 0 0 1 5-15Z'), cream, undefined, 0.6); }) as Bit,
  horse: ((c, i) => { c.line(poly(0, -18, 0, 16), brass, 3); c.at(0, 0, 1, () => c.put(path('M-14 0Q-6-7 4-5L9-13L15-7L10-3Q12 6 7 10L4 4H-6L-9 11L-12 9Z'), [pink, sky][i % 2], undefined, 0.5)); }) as Bit,
  sweet: ((c, i) => { const col = [pink, mint, lemon][i % 3]; c.put(poly(-9, 0, -21, -8, -21, 8), col, undefined, 0.4); c.put(poly(9, 0, 21, -8, 21, 8), col, undefined, 0.4); c.put(disc(0, 0, 11), col, 0, 0.5); c.line(path('M-6-6Q0 0-4 8M4-9Q8 0 4 8'), cream, 2.4, 0.8); }) as Bit,
  candle: ((c, i) => { c.put(box(-4.5, -6, 9, 20, 2), [cream, pink][i % 2], 0, 0.5); c.put(path('M0-22C7-13 5-7 0-7S-7-13 0-22Z'), orange, undefined, 0.3); c.dab(path('M0-16C3-12 2-8 0-8S-3-12 0-16Z'), lemon); }) as Bit,
  shell: ((c, i) => { c.put(path('M0 10C-20 6-18-14 0-16C18-14 20 6 0 10Z'), [pink, orange][i % 2], undefined, 0.6); for (const x of [-10, -4, 4, 10]) c.line(poly(0, 8, x, -12), cream, 1.6, 0.6); }) as Bit,
  anchor: ((c, i) => { if (i % 2) return ball(11, cream, coral)(c, i); c.line(path('M0-13V10M-12 2C-10 14 10 14 12 2M-7-7H7'), brass, 4.5); c.line(disc(0, -16, 4), brass, 3); }) as Bit,
  snow: ((c) => { for (let i = 0; i < 3; i++) c.at(0, 0, 1, () => { c.line(poly(0, -17, 0, 17), cream, 4); for (const s of [-1, 1]) c.line(poly(-6, s * 15, 0, s * 9, 6, s * 15), cream, 3); }, (i * Math.PI) / 3); c.dab(disc(0, 0, 4), sky); }) as Bit,
  tree: ((c, i) => { if (i % 2) return ball(11, coral, lemon)(c, i); for (const [y, w] of [[10, 15], [1, 12], [-8, 9]]) c.put(poly(-w, y, w, y, 0, y - 16), pine, 0, 0.4); }) as Bit,
  key: ((c, i) => { c.put(box(-9, -9, 18, 18, 4), [sky, coral, mint, lemon][i % 4], undefined, 0.6); c.dab([poly(0, -5, 5, 4, -5, 4), disc(0, 0, 4.5), box(-4, -4, 8, 8), poly(-5, 0, 0, -5, 5, 0, 0, 5)][i % 4], cream); }) as Bit,
  note: ((c, i) => { const col = [cream, lemon][i % 2]; c.put(disc(-6, 9, 6.5, 5), col, undefined, 0.5); c.line(path('M0 8V-14Q12-12 10-1'), col, 3.6); }) as Bit,
  honey: ((c, i) => { c.put(reg(6, 15), i % 2 ? lemon : orange, 0, 0.6); c.line(reg(6, 9), cream, 2, 0.7); }) as Bit,
  scallop: ((c, i) => c.put(disc(0, 0, 12), i % 2 ? cream : coral, undefined, 0.5)) as Bit,
};
/** `a` and `b` fold turn about through the fan; `c` is its middle; `edge` is how its rim is cut. */
interface Medal { a: string; b: string; c: string; edge: 'points' | 'round' | 'cog' | 'flame'; bits: Bit; n: number; y?: number }
const MEDALS: Record<string, Medal> = {
  'JACK-IN-THE-BOX': { a: violet, b: lemon, c: coral, edge: 'points', bits: BITS.block, n: 8 },
  'THE DISCO TEAPOT': { a: pink, b: violet, c: sky, edge: 'round', bits: BITS.cup, n: 10 },
  'THE BIG BOOT': { a: coral, b: cream, c: brown, edge: 'points', bits: BITS.cactus, n: 8 },
  'SHERIFF RATTLER': { a: orange, b: brown, c: coral, edge: 'flame', bits: BITS.chili, n: 14, y: -30 },
  'THE HOT DOG CART': { a: coral, b: cream, c: lemon, edge: 'round', bits: BITS.taxi, n: 7 },
  'THE PIGEON KING': { a: plum, b: brass, c: violet, edge: 'cog', bits: BITS.tower, n: 13, y: -20 },
  'THE ROBOT ARM': { a: grey, b: orange, c: pine, edge: 'cog', bits: BITS.gear, n: 8 },
  'THE MUSCLE CAR': { a: coral, b: orange, c: plum, edge: 'flame', bits: BITS.disc, n: 10 },
  'THE MOVIE CAMERA': { a: plum, b: brass, c: coral, edge: 'points', bits: BITS.film, n: 8 },
  'THE HOLLYWOOD DIVA': { a: pink, b: orange, c: violet, edge: 'round', bits: BITS.frond, n: 13, y: -26 },
  'THE PUFFER': { a: sky, b: cream, c: mint, edge: 'round', bits: BITS.fish, n: 8 },
  'THE WIND-UP WHALE': { a: coral, b: cream, c: sky, edge: 'points', bits: BITS.wave, n: 12 },
  'THE PAPER CRANE': { a: sky, b: coral, c: cream, edge: 'points', bits: BITS.crane, n: 8 },
  'THE CLOCKWORK PINWHEEL': { a: sky, b: violet, c: mint, edge: 'cog', bits: BITS.crane, n: 11 },
  'THE ROCKING HORSE': { a: violet, b: pink, c: lemon, edge: 'round', bits: BITS.moon, n: 8 },
  'THE MOON CAROUSEL': { a: plum, b: coral, c: violet, edge: 'points', bits: BITS.horse, n: 12 },
  'THE GUMBALL MACHINE': { a: mint, b: pink, c: cream, edge: 'round', bits: ball(12, coral, lemon, sky, mint), n: 10 },
  'THE GRAND POLY-CHANDELIER': { a: violet, b: pink, c: plum, edge: 'points', bits: BITS.candle, n: 13 },
  'THE OCTO-PLUSH': { a: mint, b: sky, c: pink, edge: 'round', bits: BITS.shell, n: 8 },
  'ADMIRAL DUCK': { a: sky, b: cream, c: coral, edge: 'points', bits: BITS.anchor, n: 12 },
  'THE WIND-UP SNAIL': { a: leaf, b: brass, c: pine, edge: 'cog', bits: bloom(13, pink, cream, coral), n: 8 },
  'THE QUEEN BUMBLE': { a: leaf, b: lemon, c: orange, edge: 'round', bits: BITS.honey, n: 13 },
  'THE PLUSH PENGUIN': { a: sky, b: cream, c: violet, edge: 'points', bits: BITS.snow, n: 7 },
  'THE SNOW GLOBE': { a: coral, b: cream, c: pine, edge: 'round', bits: BITS.tree, n: 12 },
  'THE JOYSTICK': { a: plum, b: mint, c: violet, edge: 'cog', bits: BITS.key, n: 8 },
  'THE CLAW MACHINE': { a: pink, b: sky, c: plum, edge: 'cog', bits: BITS.key, n: 14 },
  'THE NUTCRACKER': { a: coral, b: brass, c: violet, edge: 'points', bits: BITS.scallop, n: 12 },
  'THE GRAND MUSIC BOX': { a: violet, b: coral, c: brass, edge: 'round', bits: BITS.note, n: 13 },
};
const EDGE: Record<Medal['edge'], (r: number, i: number, n: number) => Path2D> = {
  points: (r, i, n) => fold(r, i, n, 0.86), round: (r, i, n) => { const p = fold(r, i, n, 0.94), a = ((i + 0.5) / n) * TAU; p.addPath(disc(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9, (r * Math.PI) / n * 0.93)); return p; },
  cog: (r, i, n) => { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, R = i % 2 ? r * 0.88 : r; return poly(0, 0, Math.cos(a) * R, Math.sin(a) * R, Math.cos(b) * R, Math.sin(b) * R); },
  flame: (r, i, n) => { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, p = new Path2D(); p.moveTo(0, 0); p.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78); p.quadraticCurveTo(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02, Math.cos(b) * r * 1.06, Math.sin(b) * r * 1.06); p.lineTo(Math.cos(b) * r * 0.78, Math.sin(b) * r * 0.78); p.closePath(); return p; },
};
const fold = (r: number, i: number, n: number, low: number) => { const a = (i / n) * TAU, m = ((i + 0.5) / n) * TAU, b = ((i + 1) / n) * TAU; return poly(0, 0, Math.cos(a) * r * low, Math.sin(a) * r * low, Math.cos(m) * r, Math.sin(m) * r, Math.cos(b) * r * low, Math.sin(b) * r * low); };

let baked: { key: string; back: HTMLCanvasElement; front: HTMLCanvasElement } | null = null;
const REACH = 1.3;
function sheet(r: number, k: number, loop: number, draw: (c: Cut) => void) {
  const img = document.createElement('canvas'), g = img.getContext('2d')!, size = r * REACH * 2;
  img.width = img.height = Math.ceil(size * k);
  g.scale(k, k);
  g.translate(size / 2, size / 2);
  g.lineJoin = g.lineCap = 'round';
  // Faded toward the dark, so what is behind the boss never looks like part of it.
  draw(new Cut(g, k, seeded(5), loop, '#241a50', 0.4));
  return img;
}
/** Draw a boss's rosette ahead of time: it takes a few milliseconds, best spent before the fight. */
export function press(name: string, mini: boolean, k: number, loop: number) {
  const key = `${name},${k.toFixed(2)},${loop}`, m = MEDALS[name], r = mini ? 104 : 152, n = mini ? 24 : 36;
  if (!m) return null;
  if (baked?.key === key) return { ...baked, r, y: m.y ?? 0 };
  const back = sheet(r, k, loop, (c) => {
    for (let i = 0; i < n; i++) c.put(EDGE[m.edge](r, i, n), i % 2 ? m.b : m.a, undefined, i % 2 ? 0.3 : 0.7);
    for (let i = 0; i < n; i++) c.line(poly(0, 0, Math.cos((i / n) * TAU) * r * 0.84, Math.sin((i / n) * TAU) * r * 0.84), '#1c0c40', 1.6, 0.35);
    c.line(disc(0, 0, r * 0.8), cream, 2, 0.6, [6, 7]);
  });
  const front = sheet(r, k, loop, (c) => {
    // Ribbon tails, a second fan, and the ornaments round its rim.
    c.put(disc(0, 0, r * 0.7), m.c, undefined, 1.1);
    c.line(disc(0, 0, r * 0.665), cream, 2.2, 0.7, [2, 8]);
    for (let i = 0; i < n; i++) if (i % 2) c.dab(poly(0, 0, Math.cos((i / n) * TAU) * r * 0.6, Math.sin((i / n) * TAU) * r * 0.6, Math.cos(((i + 1) / n) * TAU) * r * 0.6, Math.sin(((i + 1) / n) * TAU) * r * 0.6), night, 0.16);
    for (let i = 0; i < m.n; i++) c.at(0, 0, 1, () => c.at(0, -r * 0.92, mini ? 0.88 : 1.08, () => m.bits(c, i)), (i / m.n) * TAU);
  });
  baked = { key, back, front };
  return { ...baked, r, y: m.y ?? 0 };
}
/** The rosette behind a boss at the origin. `open` unfolds it, 0 to 1. */
export function drawMedal(g: G, name: string, mini: boolean, k: number, loop: number, t: number, open: number) {
  const m = press(name, mini, k, loop);
  if (!m || open <= 0) return;
  const s = m.r * REACH, o = open < 1 ? open * (1 + Math.sin(open * Math.PI) * 0.25) : 1;
  g.save();
  g.translate(0, m.y);
  g.scale(o, o);
  g.globalAlpha *= clamp(open * 2, 0, 1) * 0.92;
  for (const [img, turn] of [[m.back, t * 0.09], [m.front, -t * 0.05 + Math.sin(t * 0.8) * 0.03]] as const) {
    g.save();
    g.rotate(turn);
    g.drawImage(img, -s, -s, s * 2, s * 2);
    g.restore();
  }
  g.restore();
}

// --- damage ------------------------------------------------------------------------------
/** How far gone a boss is: 0 whole, then a split, a spread, and coming apart. */
export const ruin = (left: number) => (left <= 0.22 ? 3 : left <= 0.48 ? 2 : left <= 0.75 ? 1 : 0);
interface Split { main: Path2D; torn: Path2D; at: number }
/**
 * Splits that start at a boss's own edge and run inward. `solid` says what is
 * part of it, so they always sit on its body, whatever its shape; they stop short
 * of the middle, where its face is.
 */
export function splits(solid: (x: number, y: number) => boolean): Split[] {
  const r = seeded(31), out: Split[] = [];
  // Spread round the body: the first two well apart, the rest filling in.
  [-0.7, 2.5, 0.75, -2.3, 1.62, 3.3, -1.45].forEach((a, i) => {
    let edge = 0;
    for (let d = 8; d < 190; d += 3) if (solid(Math.cos(a) * d, Math.sin(a) * d)) edge = d;
    if (edge < 24) return;
    const s = clamp(edge / 78, 0.6, 1.15), long = edge * (i < 2 ? 0.56 : 0.44), steps = 4, nx = -Math.sin(a), ny = Math.cos(a), pts: [number, number][] = [];
    for (let n = 0; n <= steps; n++) {
      const d = edge - 1 - (long * n) / steps, off = n && n < steps ? (n % 2 ? 1 : -1) * (3.5 + r() * 3.5) * s : 0;
      pts.push([nx * off + Math.cos(a) * d, ny * off + Math.sin(a) * d]);
    }
    // A wedge: wide at the edge, a point at the end, and one thin branch.
    const main = new Path2D(), torn = new Path2D(), wide = (n: number) => (1 - n / steps) * 6.5 * s + 0.4;
    const turn = a + Math.PI + (i % 2 ? 0.8 : -0.8), [bx, by] = pts[2], l = long * 0.42, tx = -Math.sin(turn), ty = Math.cos(turn);
    for (const [p, grow] of [[torn, 3 * s], [main, 0]] as const) {
      pts.forEach(([x, y], n) => p.lineTo(x + nx * (wide(n) + grow), y + ny * (wide(n) + grow)));
      const [ex, ey] = pts[steps];
      p.lineTo(ex - Math.cos(a) * grow * 2, ey - Math.sin(a) * grow * 2);
      for (let n = steps; n >= 0; n--) p.lineTo(pts[n][0] - nx * (wide(n) + grow), pts[n][1] - ny * (wide(n) + grow));
      p.closePath();
      const q = 2.2 * s + grow, limb = [[bx + tx * q, by + ty * q], [bx + Math.cos(turn) * (l + grow * 1.6), by + Math.sin(turn) * (l + grow * 1.6)], [bx - tx * q, by - ty * q]];
      // Same winding as the wedge, so the two join instead of cancelling out.
      limb.forEach(([x, y], n) => p[n ? 'lineTo' : 'moveTo'](x, y));
      p.closePath();
    }
    out.push({ main, torn, at: i < 2 ? 1 : i < 4 ? 2 : 3 });
  });
  return out;
}
/** Torn white paper round a dark split with embers in it. */
export function drawSplits(g: G, all: Split[], level: number, t: number) {
  const beat = 0.5 + Math.sin(t * (4 + level * 2)) * 0.5;
  g.save();
  g.lineJoin = 'round';
  const seen = all.filter((s) => s.at <= level);
  g.strokeStyle = '#160a30';
  g.lineWidth = 4;
  for (const s of seen) g.stroke(s.torn);
  g.fillStyle = '#fff6e6';
  for (const s of seen) g.fill(s.torn);
  g.fillStyle = '#1a0a2c';
  for (const s of seen) g.fill(s.main);
  g.strokeStyle = level > 2 ? '#ffb04a' : '#c8703a';
  g.globalAlpha = 0.45 + beat * 0.55;
  g.lineWidth = level > 2 ? 1.8 : 1.1;
  for (const s of seen) g.stroke(s.main);
  g.restore();
}
