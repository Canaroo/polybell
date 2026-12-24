import { drawPaw, pawBadge } from './badges';
import { COURSE, LAST } from './course';
import { TAU, C, clamp, lerp, mix, poly, reg, setCast, type G } from './draw';
import { text, textWidth } from './font';
import { CARD as P, Cut, box, bush, cog, disc, dome, house, petals, seeded, tent, tree } from './paper';
import { drawShip } from './ship';

/** The flight across the map from one stage to the next, in seconds: a hop, a run along the trail with a loop in it, and a landing. */
export const TRIP = 4.7;
const OFF = 0.85, DOWN = 3.55;
const W = 600;
/** The colour of each country, by the stage's `look`. */
const LAND: Record<number, string> = {
  0: '#5d9a78', 10: '#cf9560', 3: '#5f9cc8', 1: '#4a86b0', 4: '#6a4aa8', 2: '#8a4a94', 5: '#4aa4b8', 6: '#5f9464', 7: '#a8b8dc', 8: '#46408c', 9: '#8a3564',
  11: '#7f8db4', 12: '#3f6f8c', 13: '#e8a088',
  14: '#4a68c0', 15: '#b88a9c', 16: '#3f8f94', 17: '#94603f', 18: '#7a3f8c', 19: '#3f8a74',
};
const land = (i: number) => LAND[COURSE[i].look];

/** How many stops to a row, and how many rows: the trail winds up the map like a road up a hill. */
const ROW = 5, ROWS = Math.ceil(COURSE.length / ROW);
/** Where stage `i` sits. */
export const spot = (i: number, H: number): [number, number] => {
  const row = Math.floor(i / ROW), k = i % ROW, rise = [0, 0.3, 0.06, 0.34, 0.2][k];
  return [300 + (row % 2 ? 1 : -1) * (224 - k * 112), H * (0.845 - ((row + rise) * 0.6) / (ROWS - 0.66))];
};
/** Along the dotted trail: whole numbers are stages. Before the first one, it comes in from the corner. */
function trail(u: number, H: number): [number, number] {
  if (u < 0) {
    const [x, y] = spot(0, H), k = 1 + u;
    return [lerp(-70, x, k), lerp(H * 0.99, y, k) - Math.sin(k * Math.PI) * 34];
  }
  const i = clamp(Math.floor(u), 0, LAST - 1), k = u - i, q = [i - 1, i, i + 1, i + 2].map((n) => spot(clamp(n, 0, LAST), H));
  const at = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k);
  return [at(q[0][0], q[1][0], q[2][0], q[3][0]), at(q[0][1], q[1][1], q[2][1], q[3][1])];
}
/** Where the ship is `t` seconds into a trip: on the map, and in the air above it. */
function flight(t: number, to: number, H: number) {
  const u = clamp((t - OFF) / (DOWN - OFF), 0, 1), ease = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2, [x, y] = trail(to - 1 + ease, H), up = Math.sin(u * Math.PI) ** 0.7 * 30;
  // Half way along, it can't resist a loop.
  const k = clamp((u - 0.36) / 0.3, 0, 1), a = k * TAU, R = 34 * Math.max(0, Math.sin(k * Math.PI)) ** 0.5, way = trail(to, H)[0] > trail(to - 1, H)[0] ? 1 : -1;
  return { u, ease, up, ground: [x, y] as const, x: x + way * Math.sin(a) * R, y: y - up - (1 - Math.cos(a)) * R };
}
/** A tiny model of each stage, standing on its own round of card. */
const MODELS: Record<number, (c: Cut) => void> = {
  0: (c) => { house(c, -8, 6, 34, 24, 14, P.cream, P.coral); bush(c, 18, 10, 9, P.leaf); },
  10: (c) => { // a mountain with a star on it, and a cactus
    c.put(poly(-27, 20, -10, -22, 2, -10, 12, -24, 28, 20), '#b8705a', 2); c.put(reg(5, 9, 0, 0.45), P.cream, undefined, 0.5);
    c.put(box(14, 0, 6, 24, 3), P.leaf); c.put(box(8, 6, 4, 9, 2), P.leaf, undefined, 0.4); c.put(box(9, 12, 7, 4, 2), P.leaf, undefined, 0.3); c.put(box(21, 3, 4, 8, 2), P.leaf, undefined, 0.4);
  },
  11: (c) => { for (const [x, w, h, col] of [[-17, 14, 26, '#c07860'], [15, 14, 30, '#8a94bc']] as const) { c.put(box(x - w / 2, 22 - h, w, h, 1), col, x); for (let i = 0; i < 6; i++) c.dab(box(x - 4 + (i % 2) * 5, 26 - h + (i >> 1) * 7, 3, 4), P.lemon); } c.put(box(-8, -12, 16, 34, 1), P.cream, 0); c.put(box(-5, -20, 10, 10, 1), P.cream, 0); c.put(poly(-2, -19, 2, -19, 0, -32), P.lemon); for (let i = 0; i < 8; i++) c.dab(box(-5 + (i % 2) * 6, -8 + (i >> 1) * 7, 3, 4), '#5a78b8'); },
  12: (c) => { c.put(cog(20, 9), '#8fa4bc'); c.put(disc(0, 0, 14), '#c0604a', undefined, 0.4); c.at(0, 0, 1, () => { c.put(box(-15, -5, 30, 11, 4), P.sky, undefined, 0.6); c.put(poly(-9, -4, -5, -12, 6, -12, 10, -4), P.cream, undefined, 0.4); for (const x of [-8, 8]) c.put(disc(x, 7, 4), P.night, undefined, 0.3); c.dab(disc(-14, 0, 1.8), P.lemon); }); },
  13: (c) => { c.put(disc(0, -3, 19), '#ffb878'); c.dab(disc(0, -3, 13), '#ffd89a'); c.put(poly(-26, 22, -20, 12, 0, 8, 22, 13, 27, 22), P.coral); for (const [x, h] of [[-9, 32], [11, 26]] as const) { const p = new Path2D(); p.moveTo(x, 20); p.quadraticCurveTo(x + 4, 20 - h / 2, x, 20 - h); c.line(p, P.brown, 3.4); for (let i = 0; i < 6; i++) c.at(x, 20 - h, 1, () => c.put(poly(0, -2, 13, 1, 11, 6, 0, 2), P.leaf, undefined, 0.3), -0.5 + i * 0.83 - 1.6); } },
  3: (c) => { c.put(poly(-2, 14, 2, 14, 2, -24, -2, -24), P.brown); c.put(poly(-4, 6, -4, -22, -22, 6), P.pink); c.put(poly(4, 6, 4, -16, 18, 6), P.cream); c.put(poly(-22, 10, 22, 10, 14, 22, -14, 22), P.coral); },
  1: (c) => { for (let i = 0; i < 3; i++) c.at(0, 10 - i * 9, 1, () => c.stand(poly(-26 + i * 7, 0, -12 + i * 3, -11 + i * 2, 14 - i * 3, -10 + i * 2, 26 - i * 7, 2, 10 - i * 2, 12 - i * 3, -14 + i * 3, 11 - i * 3), 8, ['#a85a5a', '#e08a68', '#f8c898'][i])); },
  4: (c) => tent(c, 0, 20, 0.36, P.coral, P.cream),
  2: (c) => { c.put(box(-2.5, 2, 5, 22, 2), P.cream); c.put(disc(0, -6, 18), P.pink); const p = new Path2D(); for (let a = 0; a < 13; a += 0.3) p.lineTo(Math.cos(a) * a * 1.15, -6 + Math.sin(a) * a * 1.15); c.line(p, P.cream, 3.4, 0.9); },
  5: (c) => { c.put(dome(0, 14, 25, false, 28), P.orange); for (let k = -2; k <= 2; k++) c.line(poly(0, 14, k * 10, -8 + Math.abs(k) * 5), P.cream, 2, 0.7); c.put(disc(0, 12, 6), P.cream); },
  6: (c) => { c.put(cog(21, 10), P.brass); c.put(disc(0, 0, 14), P.leaf, undefined, 0.4); c.put(petals(5, 10), P.pink, undefined, 0.4); c.dab(disc(0, 0, 3), P.lemon); },
  7: (c) => { c.put(poly(-26, 20, 0, -26, 26, 20), '#b890d0', 0); c.put(poly(-12, -5, 0, -28, 12, -5, 5, -1, 0, -7, -6, 0), P.cream); tree(c, 17, 22, 0.3, P.pine); },
  8: (c) => { c.put(box(-14, -24, 28, 46, 4), P.sky, 4); c.dab(box(-10, -15, 20, 14, 2), P.night); c.dab(reg(5, 6, 0, 0.5), P.lemon); c.dab(box(-10, 4, 20, 5, 2), P.coral); },
  9: (c) => { c.put(box(-24, 2, 48, 20, 4), P.brass); c.put(poly(-24, 2, 24, 2, 28, -22, -20, -22), '#a82f4c'); c.put(dome(0, 2, 12, false, 6), P.pink, undefined, 0.4); c.put(poly(-3, 0, 3, 0, 0, -16), P.cream, undefined, 0.4); c.put(disc(0, -17, 3.4), P.cream, undefined, 0.3); },
  14: (c) => { // a castle in twenty squares
    c.put(box(-22, -4, 44, 26, 0), '#8c9cd0', 0); for (const x of [-26, 14]) { c.put(box(x, -14, 12, 36, 0), '#a8b6e0', x + 6, 0.6); for (const q of [0, 8]) c.put(box(x + q, -20, 4, 7, 0), '#a8b6e0', undefined, 0.2); } for (const q of [-10, -2, 6]) c.put(box(q, -10, 5, 7, 0), '#8c9cd0', undefined, 0.2);
    c.dab(box(-6, 8, 12, 14), P.night); c.put(box(-1, -28, 2.500, 18), P.brown, undefined, 0.2); c.put(box(1, -28, 14, 9, 0), P.coral, undefined, 0.3); for (const x of [-22, 18]) c.dab(box(x, -6, 4, 7), P.lemon);
  },
  15: (c) => { // a picture on an easel
    for (const s of [-1, 1]) c.put(poly(s * 3, -24, s * 6, -24, s * 20, 25, s * 15, 25), P.brown, undefined, 0.3); c.put(box(-22, -20, 44, 34, 1), P.brass, undefined, 0.7); c.dab(box(-18, -16, 36, 26), '#8cc4e0'); c.dab(poly(-18, 10, -18, 0, -6, -8, 6, 3, 18, -4, 18, 10), P.leaf); c.dab(disc(9, -9, 4), P.lemon); c.put(box(-24, 13, 48, 4, 1), P.brown, undefined, 0.3);
  },
  16: (c) => { // a dome of a diner with its sign out
    c.put(box(-27, 0, 54, 21, 5), P.cream, 6); c.put(box(-27, 0, 54, 6, 3), P.coral, undefined, 0.3); for (const x of [-21, -8, 5]) c.pane(x, 8, 10, 8, 1); c.dab(box(18, 8, 6, 13), P.night); c.put(box(-2, -14, 4, 15), P.brown, undefined, 0.3); c.put(disc(0, -17, 13, 10), P.sky, undefined, 0.6); c.put(disc(0, -17, 6.500, 5), P.cream, undefined, 0.2); c.dab(disc(0, -17, 3), P.lemon);
  },
  17: (c) => { // an open book, with a house growing out of it
    for (const s of [-1, 1]) { c.put(poly(0, 22, s * 28, 16, s * 28, 0, 0, 6), P.coral, undefined, 0.4); c.put(new Path2D(`M0 18Q${s * 14} 6 ${s * 26} 12V-3Q${s * 14} -8 0 3Z`), P.cream, undefined, 0.4); } c.put(box(-8, -15, 16, 18, 1), P.mint, 0); c.put(poly(-12, -14, 0, -27, 12, -14), P.violet, 0, 0.5); c.dab(box(-3, -6, 6, 9), P.night);
  },
  18: (c) => { // the main stage
    c.put(box(-25, -16, 50, 32, 1), P.night, undefined, 0.5); c.put(new Path2D('M-29-12Q0-34 29-12V-7Q0-26-29-7Z'), P.pink, undefined, 0.6); for (const x of [-27, 17]) { c.put(box(x, -4, 10, 22, 1), '#5a4e94', undefined, 0.5); for (const y of [1, 11]) c.dab(disc(x + 5, y, 3.4), P.cream); } c.put(box(-28, 16, 56, 6, 1), P.brown, undefined, 0.4); c.dab(poly(3, -10, -8, 4, -1, 4, -4, 14, 9, -1, 2, -1, 5, -10), P.lemon);
  },
  19: (c) => { // a fir tree with rabbit ears
    for (const s of [-1, 1]) c.at(s * 6, -20, 1, () => c.put(disc(0, -5, 4, 9), P.cream, undefined, 0.3), s * 0.25); for (const [y, w] of [[20, 22], [8, 17], [-4, 12]]) c.put(poly(-w, y, w, y, 0, y - 20), P.leaf, 0, 0.5); for (const [x, y, col] of [[-10, 15, P.coral], [8, 16, P.lemon], [-3, 4, P.sky], [6, 2, P.pink]] as const) c.dab(disc(x, y, 3), col); c.put(disc(18, 17, 7, 6), P.orange, undefined, 0.4);
  },
};

let map: HTMLCanvasElement | null = null, made = '';
/** The whole world as one collage, torn sheet over torn sheet. */
function chart(k: number, H: number, loop: number) {
  const key = `${k},${H},${loop}`;
  if (map && made === key) return map;
  made = key;
  map = document.createElement('canvas');
  map.width = Math.ceil(W * k);
  map.height = Math.ceil(H * k);
  const g = map.getContext('2d')!, r = seeded(77), c = new Cut(g, k, r, loop);
  g.scale(k, k);
  g.lineJoin = g.lineCap = 'round';
  g.fillStyle = c.ink('#2a1f66');
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) c.dab(disc(c.num(0, W), c.num(0, H * 0.2), c.num(0.8, 2)), P.cream, 0.7);
  // Open sea, with a few waves on it.
  c.dab(box(0, H * 0.16, W, H), '#2f4a94');
  for (let i = 0; i < 90; i++) { const x = c.num(0, W), y = c.num(H * 0.17, H); c.line(new Path2D(`M${x - 11} ${y}q5.500-6 11 0q5.500-6 11 0`), '#9cc0f0', 2, 0.4); }
  // From the farthest country to the nearest, each lapping over the last.
  const high = Math.max(62, (H * 0.6) / (ROWS - 0.66) * 0.56);
  for (let i = LAST; i >= 0; i--) {
    const [sx, sy] = spot(i, H), { look } = COURSE[i], p = new Path2D();
    for (let a = 0; a < 40; a++) { const q = (a / 40) * TAU, wild = 1 + Math.sin(q * 3 + i * 1.7) * 0.07 + Math.sin(q * 5 + i) * 0.04 + c.num(-0.02, 0.02); p.lineTo(sx + Math.cos(q) * 80 * wild, sy + 4 + Math.sin(q) * high * wild); }
    p.closePath();
    c.put(p, land(i), undefined, 1.3);
    for (let n = 0; n < 15; n++) {
      const q = (n / 15) * TAU + 0.2, x = sx + Math.cos(q) * 58, v = sy + Math.sin(q) * (high - 16) + (Math.sin(q) > 0 ? 4 : 2);
      // Room for the stop itself, and for the tag under it.
      if (Math.hypot(x - sx, v - sy) < 52 || (Math.abs(x - sx) < 44 && v > sy && v < sy + 58)) continue;
      if (look === 10) c.at(x, v, 1, () => { if (n % 3) { c.put(box(-3, -14, 6, 20, 3), P.leaf, 0, 0.5); c.put(box(-9, -8, 4, 8, 2), P.leaf, undefined, 0.3); c.put(box(5, -11, 4, 8, 2), P.leaf, undefined, 0.3); c.dab(box(-9, -3, 17, 3, 1), P.leaf); } else c.put(poly(-14, 7, -8, -5, 6, -7, 13, 7), '#b8705a', 0, 0.5); });
      else if (look === 11 && n % 2) c.at(x, v + 9, 1, () => { const h = 16 + ((n * 7) % 17); c.put(box(-8, -h, 16, h, 1), ['#c07860', '#8a94bc', '#d8c0a0'][n % 3], 0, 0.6); for (let q = 0; q < 4; q++) c.dab(box(-5 + (q % 2) * 6, -h + 4 + (q >> 1) * 7, 3.4, 4), P.lemon); });
      else if (look === 12 && n % 3 === 1) c.at(x, v + 8, 1, () => { c.put(poly(-13, 0, -13, -10, -6, -15, -6, -10, 1, -15, 1, -10, 8, -15, 8, 0), '#b8604c', 0, 0.6); c.put(box(9, -24, 5, 24), P.cream, undefined, 0.4); c.put(disc(13, -28, 5), P.cream, undefined, 0.4); });
      else if (look === 13 && n % 2) c.at(x, v + 8, 1, () => { c.line(poly(0, 0, 2, -20), P.brown, 3); for (let q = 0; q < 6; q++) c.at(2, -20, 1, () => c.put(poly(0, -1.5, 11, 1, 9, 5, 0, 2), P.leaf, undefined, 0.2), -2.1 + q * 0.83); });
      else if (look === 0 && n % 4 === 1) house(c, x, v, 30, 22, 13, P.cream, [P.coral, P.violet, P.sky, P.orange][(n >> 2) % 4]);
      else if (look === 4 && n % 4 === 1) tent(c, x, v + 10, 0.22, [P.pink, P.sky][n % 8 === 1 ? 0 : 1], P.cream);
      else if (look === 6 && n % 5 === 1) c.at(x, v, 1, () => { c.put(cog(11, 9), P.brass); c.dab(disc(0, 0, 4), P.brown); });
      else if (look === 1 && n % 5 === 1) c.at(x, v + 8, 1, () => { c.put(poly(-24, 0, -8, -22, 6, -14, 24, 0), '#c8705f', 0); });
      else if ((look === 3 || look === 1) && n % 7 === 2) { c.put(poly(x - 9, v, x + 9, v, x + 5, v + 6, x - 5, v + 6), P.cream, undefined, 0.4); c.put(poly(x, v - 1, x, v - 14, x + 9, v - 1), P.coral, undefined, 0.4); }
      else if (look === 0 || look === 6) bush(c, x, v, c.num(8, 13), n % 2 ? P.leaf : P.pine);
      else if (look === 3 || look === 1 || look === 5) c.line(poly(x - 10, v, x, v - 6, x + 10, v), P.cream, 2, 0.6);
      else if (look === 7) tree(c, x, v, 0.32, P.pine);
      else if (look === 8) c.bulb(x, v, 2.6, [P.sky, P.pink, P.lemon][n % 3]);
      else if (look === 2) c.put(disc(x, v, 6), [P.pink, P.mint, P.lemon][n % 3], undefined, 0.4);
      else if (look === 14 && n % 2) c.at(x, v + 6, 1, () => { c.put(box(-9, -18, 18, 18, 0), '#8c9cd0', undefined, 0.4); for (const q of [-9, -2, 5]) c.put(box(q, -23, 4, 6, 0), '#8c9cd0', undefined, 0.2); c.dab(box(-3, -9, 6, 9), P.night); });
      else if (look === 15 && n % 2) c.at(x, v, 1, () => { c.put(new Path2D('M-11 0C-13-9-3-12 3-9C13-9 13 3 8 7C2 12-9 11-11 0Z'), [P.coral, P.sky, P.lemon, P.mint][n % 4], undefined, 0.3); });
      else if (look === 16 && n % 2) c.at(x, v, 1, () => { if (n % 4 === 1) { c.put(disc(0, 0, 11, 9), P.cream, undefined, 0.4); c.dab(disc(0, 0, 5, 4), P.lemon); } else { c.put(poly(-6, -9, 6, -9, 4, 8, -4, 8), P.coral, undefined, 0.4); c.line(poly(0, -9, 4, -18), P.cream, 2.4); } });
      else if (look === 17 && n % 2) c.at(x, v + 5, 1, () => { for (let q = 0; q < 3; q++) c.put(box(-11 + ((q * 5) % 6), -7 - q * 7, 20, 6.4, 1), [P.coral, P.mint, P.lemon][(q + n) % 3], undefined, 0.3); });
      else if (look === 18 && n % 2) c.at(x, v + 6, 1, () => c.put(poly(-12, 0, 0, -17, 12, 0), [P.lemon, P.sky, P.pink][n % 3], 0, 0.5));
      else if (look === 19 && n % 2) c.at(x, v, 1, () => { if (n % 4 === 1) tree(c, 0, 8, 0.26, P.leaf); else { c.put(disc(0, 0, 9, 7.5), P.orange, undefined, 0.4); c.dab(box(-1.500, -11, 3, 5), P.cream); } });
      else c.at(x, v, 1, () => c.dab(reg(5, 6, 0, 0.5), P.lemon, 0.7));
    }
  }
  const way = new Path2D();
  for (let u = 0; u <= LAST; u += 0.05) way.lineTo(...trail(u, H));
  c.line(way, '#1c0c40', 13, 0.3);
  c.line(way, P.cream, 6, 0.95, [2, 13]);
  for (let i = 0; i <= LAST; i++) c.at(...spot(i, H), 1, () => {
    c.put(disc(0, 0, 38), P.cream, undefined, 1.3);
    c.put(disc(0, 0, 33), mix(land(i), '#ffffff', 0.25), undefined, 0.3);
    c.line(disc(0, 0, 35.5), land(i), 1.6, 0.7, [4, 4]);
    MODELS[COURSE[i].look](c);
  });
  return map;
}
/** A strip of card with folded ends, for titles. */
export function ribbon(g: G, x: number, y: number, w: number, h: number, col: string, alpha = 1) {
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y);
  g.fillStyle = 'rgba(10,3,30,0.4)';
  g.fillRect(-w / 2 + 3, -h / 2 + 7, w, h);
  for (const s of [-1, 1]) {
    g.fillStyle = mix(col, '#0d0524', 0.35);
    g.fill(poly(s * (w / 2 - 14), -h / 2 + 8, s * (w / 2 + 22), -h / 2 + 8, s * (w / 2 + 11), 8, s * (w / 2 + 22), h / 2 + 8, s * (w / 2 - 14), h / 2 + 8));
  }
  g.fillStyle = col;
  g.fillRect(-w / 2, -h / 2, w, h);
  g.strokeStyle = 'rgba(255,255,255,0.4)';
  g.lineWidth = 1.5;
  g.strokeRect(-w / 2, -h / 2, w, h);
  g.setLineDash([7, 6]);
  g.strokeStyle = 'rgba(255,240,216,0.45)';
  g.beginPath();
  g.moveTo(-w / 2 + 6, -h / 2 + 6);
  g.lineTo(w / 2 - 6, -h / 2 + 6);
  g.moveTo(-w / 2 + 6, h / 2 - 6);
  g.lineTo(w / 2 - 6, h / 2 - 6);
  g.stroke();
  g.restore();
}
/** A round window closing on, or opening from, one point. `k` runs from 0 (shut) to 1 (open). */
export function iris(g: G, x: number, y: number, k: number, H: number) {
  if (k >= 1) return;
  const p = new Path2D();
  p.rect(-20, -20, W + 40, H + 40);
  p.arc(x, y, Math.max(0, k * k * Math.hypot(W, H)), 0, TAU, true);
  g.fillStyle = '#1c0f45';
  g.fill(p);
}
/** Turns the trail gold from `from` to `to`, dot for dot over the pale one, leaving the stops themselves clear. */
function gild(g: G, from: number, to: number, H: number) {
  const p = new Path2D(), open = new Path2D();
  for (let q = from; q < to; q += 0.05) p.lineTo(...trail(q, H));
  p.lineTo(...trail(to, H));
  open.rect(-100, -20, W + 200, H + 60);
  for (let i = 0; i <= LAST; i++) {
    const [x, y] = spot(i, H);
    open.moveTo(x + 40, y);
    open.arc(x, y, 40, 0, TAU);
  }
  g.save();
  g.clip(open, 'evenodd');
  g.lineCap = g.lineJoin = 'round';
  g.setLineDash([2, 13]);
  g.lineWidth = 7.5;
  g.strokeStyle = C.lemon;
  g.stroke(p);
  g.restore();
}
function shadowedShip(g: G, x: number, y: number, up: number, turn: number, size: number, t: number, squash: number, glow: number) {
  g.save();
  g.fillStyle = 'rgba(10,3,30,0.38)';
  g.beginPath();
  g.ellipse(x + 8 + up * 0.3, y + 18, Math.max(12, 24 - up * 0.16), Math.max(5, 10 - up * 0.06), 0, 0, TAU);
  g.fill();
  g.translate(x, y - 12 - up);
  g.rotate(turn);
  g.scale(size, size);
  for (const edge of [6, 0]) {
    setCast(edge);
    drawShip(g, t, 0, squash, glow);
  }
  g.restore();
}
const STAR5 = reg(5, 9, 0, 0.5);
function stars(g: G, x: number, y: number, bits: number, s: number, gap: number) {
  for (let i = 0; i < 3; i++) {
    g.save();
    g.translate(x + (i - 1) * gap, y);
    g.scale(s, s);
    g.lineJoin = 'round';
    g.fillStyle = bits & (1 << i) ? C.lemon : 'rgba(13,5,36,0.6)';
    g.strokeStyle = bits & (1 << i) ? '#fff3b0' : '#a998e8';
    g.lineWidth = 1.7;
    g.fill(STAR5);
    g.stroke(STAR5);
    g.restore();
  }
}
export interface Atlas { at: number; pick: number; t: number; since: number; open: number; stars: number[]; cat: number; shut: number }
/**
 * The same map, for choosing a stage: what has been won at each stop, the road
 * so far in gold, and the ship waiting wherever you point it. Stops not reached
 * yet are in the dark, under lock and key.
 */
export function drawMap(g: G, k: number, H: number, m: Atlas, safeTop: number) {
  g.drawImage(chart(k, H, 0), 0, 0, W, H);
  const far = m.open - 1;
  gild(g, 0, far, H);
  if (far < LAST) {
    // Night still covers whatever lies ahead.
    const edge = spot(far - (far % ROW), H)[1] - H * 0.085, dark = g.createLinearGradient(0, edge + H * 0.02, 0, edge - H * 0.1);
    dark.addColorStop(0, 'rgba(20,9,54,0)');
    dark.addColorStop(1, 'rgba(20,9,54,0.72)');
    g.fillStyle = dark;
    g.fillRect(0, 0, W, edge + H * 0.02);
  }
  // Farthest first, so a nearer stop's tags lie over the one behind.
  for (let i = LAST; i >= 0; i--) {
    const [x, y] = spot(i, H);
    if (i > far) {
      g.fillStyle = 'rgba(20,9,54,0.66)';
      g.beginPath();
      g.arc(x, y, 39, 0, TAU);
      g.fill();
      g.strokeStyle = '#cfc2ff';
      g.lineWidth = 3.4;
      g.beginPath();
      g.arc(x, y - 4, 6.5, Math.PI, 0);
      g.stroke();
      g.fillStyle = '#cfc2ff';
      g.beginPath();
      g.roundRect(x - 10, y - 4, 20, 15, 3);
      g.fill();
      continue;
    }
    if (i === m.pick) {
      const beat = 1 + Math.sin(m.t * 6) * 0.04 + Math.max(0, 0.25 - m.since) * 0.7;
      g.strokeStyle = '#1c0c40';
      g.lineWidth = 10;
      g.beginPath();
      g.arc(x, y, 43 * beat, 0, TAU);
      g.stroke();
      g.strokeStyle = C.lemon;
      g.lineWidth = 5.5;
      g.stroke();
    }
    // Stars on a tag across the foot of the stop.
    g.fillStyle = 'rgba(10,3,30,0.4)';
    g.beginPath();
    g.roundRect(x - 33, y + 25, 66, 22, 6);
    g.fill();
    g.fillStyle = '#3b2684';
    g.strokeStyle = 'rgba(255,240,216,0.6)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.roundRect(x - 33, y + 21, 66, 22, 6);
    g.fill();
    g.stroke();
    stars(g, x, y + 32.5, m.stars[i], 0.92, 19);
    // Her paw print on a round of its own.
    pawBadge(g, x + 30, y - 27, !!(m.cat & (1 << i)));
  }
  const [x, y] = trail(m.at, H), moving = Math.abs(m.at - m.pick) > 0.01, lift = moving ? 16 + Math.abs(Math.sin(m.at * Math.PI)) * 20 : Math.abs(Math.sin(m.t * 3)) * 5 + 10;
  let turn = 0;
  if (moving) {
    const [nx, ny] = trail(m.at + Math.sign(m.pick - m.at) * 0.02, H);
    turn = Math.atan2(nx - x, y - ny);
  }
  shadowedShip(g, x, y, lift, turn, 0.84, m.t, 0, moving ? 2.4 : 0.4);
  // What is known about the stage it has stopped at.
  const { name } = COURSE[m.pick], top = safeTop + (H < 1000 ? 62 : 110), size = Math.min(25, (25 * 360) / textWidth(name, 25)), found = !!(m.cat & (1 << m.pick));
  ribbon(g, W / 2, top, 404, 108, '#4a3494');
  text(g, `STAGE ${m.pick + 1}`, W / 2, top - 40, 14, C.lemon, { align: 'center', edge: 'none' });
  text(g, name, W / 2, top - 15, size, C.white, { align: 'center', weight: 1.2, edge: 'none' });
  const note = found ? 'CROUTON FOUND' : 'CROUTON IS HIDING', wide = textWidth(note, 12), x0 = W / 2 - (wide + 104) / 2;
  stars(g, x0 + 28, top + 32, m.stars[m.pick], 1.05, 22);
  drawPaw(g, x0 + 84, top + 31, 0.92, found, 0.15);
  text(g, note, x0 + 104, top + 26, 12, found ? '#ffc4dc' : '#d9cfff', { edge: 'none' });
  const [sx, sy] = spot(m.pick, H);
  iris(g, m.shut ? sx : W / 2, m.shut ? sy : H / 2, m.shut ? clamp(1 - m.shut * 2.2, 0, 1) : clamp(m.t * 2.6, 0, 1), H);
}
/** One frame of the flight to stage `to`, `t` seconds in. */
export function drawJourney(g: G, k: number, H: number, to: number, loop: number, t: number, safeTop: number) {
  g.drawImage(chart(k, H, loop), 0, 0, W, H);
  const f = flight(t, to, H), { u, ground: [x, y] } = f, at = to - 1 + f.ease;
  // The part already flown turns gold.
  gild(g, Math.min(0, to - 1), at, H);
  // The stage ahead waits with a ring round it, then takes a bow as the ship touches down.
  const [tx, ty] = spot(to, H), home = t - DOWN, beat = 1 + Math.sin(t * 7) * 0.05;
  g.lineWidth = 6;
  g.beginPath();
  g.arc(tx, ty, 45 * beat + (home > 0 ? Math.sin(Math.min(1, home * 3) * Math.PI) * 12 : 0), 0, TAU);
  g.stroke();
  if (home > 0) for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + 0.2, d = 44 + (1 - (1 - Math.min(1, home * 1.5)) ** 3) * (46 + (i % 3) * 16);
    g.save();
    g.globalAlpha = clamp(1.25 - home * 1.4, 0, 1);
    g.translate(tx + Math.cos(a) * d, ty + Math.sin(a) * d + home * home * 40);
    g.rotate(home * 6 + i);
    g.fillStyle = [P.coral, P.lemon, P.mint, P.sky, P.pink][i % 5];
    g.fill(i % 2 ? reg(5, 8, 0, 0.5) : box(-5, -3, 10, 6, 1));
    g.restore();
  }
  // Puffs of paper smoke mark the way it came.
  for (let q = Math.floor(t / 0.075) * 0.075, i = 0; i < 15; i++, q -= 0.075) {
    if (q < OFF || q > DOWN - 0.1) continue;
    const p = flight(q, to, H), age = (t - q) / 1.15, n = Math.round(q / 0.075);
    g.globalAlpha = clamp(1 - age, 0, 1) * 0.9;
    g.fillStyle = 'rgba(20,8,50,0.35)';
    g.beginPath();
    g.arc(p.x + 2, p.y + 4, 7 + age * 8, 0, TAU);
    g.fill();
    g.fillStyle = n % 3 ? P.cream : P.pink;
    g.beginPath();
    g.arc(p.x + Math.sin(n * 2.3) * 4, p.y, 6 + age * 8, 0, TAU);
    g.fill();
  }
  g.globalAlpha = 1;
  // Eager little hops before it sets off, and one last bounce when it lands.
  const hop = to && t < OFF ? Math.abs(Math.sin((t / OFF) * TAU)) * (t < OFF / 2 ? 7 : 13) : home > 0 ? Math.abs(Math.sin(Math.min(1, home / 0.55) * TAU)) * 14 * Math.max(0, 1 - home / 0.55) : 0;
  let turn = 0;
  if (u > 0 && u < 1) {
    const p = flight(t + 0.02, to, H);
    turn = Math.atan2(p.x - f.x, f.y - p.y);
  } else if (home > 0) {
    const p = flight(DOWN - 0.03, to, H), q = flight(DOWN - 0.01, to, H);
    turn = Math.atan2(q.x - p.x, p.y - q.y) * (1 - clamp(home / 0.2, 0, 1));
  }
  const squash = hop < 3 && (t < OFF || home > 0) ? 0.5 : 0;
  shadowedShip(g, f.x, y, y - f.y + hop, turn, 1.35, t, squash, u > 0 && u < 1 ? 2.4 : 0.4);
  if (t > 1 && t < TRIP - 0.7) text(g, 'TAP TO SKIP', W / 2, H - 34, 13, C.white, { align: 'center', alpha: clamp((t - 1) * 2, 0, 0.8) });
  const name = COURSE[to].name, size = Math.min(27, (27 * 440) / textWidth(name, 27)), fade = clamp(t * 4, 0, 1);
  ribbon(g, W / 2, 104 + safeTop, Math.max(300, textWidth(name, size) + 56), 84, '#4a3494', fade);
  text(g, `NEXT: STAGE ${to + 1}`, W / 2, 76 + safeTop, 14, C.lemon, { align: 'center', alpha: fade, edge: 'none' });
  text(g, name, W / 2, 104 + safeTop, size, C.white, { align: 'center', alpha: fade, weight: 1.2, edge: 'none' });
  const zoom = to || t > OFF ? [x, y] : [tx, ty];
  iris(g, zoom[0], zoom[1], Math.min(clamp(t * 2.4, 0, 1), clamp((TRIP - t) * 2, 0, 1)), H);
}
