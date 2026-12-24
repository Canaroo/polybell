import { TAU, mix, poly, type G } from './draw';
import { CARD as P, Cut, box, disc, dome, lamp, peg, petals } from './paper';
import { at } from './paso';
import { TILE, floor, spots, wrap, type Live, type Stage } from './sets';
import { wordPath } from './font';

/**
 * New York today, and never still. It opens on the harbour, with a ferry, the
 * bridge and plenty of sky; then the glass avenues of Midtown; and as night
 * falls, Times Square, where every wall is a screen. The signs are all made up.
 */
const TERRA = '#c98a68', STONE = '#b8b0aa', SLATE = '#7a86a8', AMBER = '#ffc84a', RIVER = '#5a88ac';
const GLASS = ['#7ea8c8', '#8fbac4', '#7c94c4', '#a4bccc'];

/** Rows of lit offices up the front of a slab. */
function offices(c: Cut, x: number, y: number, w: number, h: number, gapX = 10, gapY = 14, on = 3) {
  const n = Math.floor((w - 6) / gapX), pad = (w - n * gapX + gapX * 0.45) / 2;
  for (let r = 0; r * gapY < h - 8; r++) for (let k = 0; k < n; k++) c.pane(x + pad + k * gapX, y + 6 + r * gapY, gapX * 0.55, gapY * 0.55, 0.5, (k * 5 + r * 3) % 7 > on);
}
/** Stacked blocks, each narrower than the last: how every tall building here is made. */
function steps(c: Cut, slabs: [w: number, h: number][], col: string) {
  let y = 0;
  for (const [w, h] of slabs) {
    c.put(box(-w / 2, y - h, w, h + 4, 1), col, w * 0.16);
    offices(c, -w / 2, y - h, w, h);
    c.put(box(-w / 2 - 2, y - h - 3, w + 4, 5, 1), mix(col, '#ffffff', 0.3), undefined, 0.4);
    y -= h;
  }
  return y;
}
function empire(c: Cut) {
  const y = steps(c, [[118, 96], [92, 62], [70, 196], [52, 26], [36, 20]], STONE);
  for (const x of [-18, 0, 18]) c.dab(box(x - 1.5, -350, 3, 190), P.cream, 0.5);
  c.put(dome(0, y, 14, false, 20), mix(STONE, '#ffffff', 0.25), 2);
  c.put(poly(-5, y - 16, 5, y - 16, 1.4, y - 88, -1.4, y - 88), P.cream, 0);
  c.bulb(0, y - 90, 3.6, P.coral);
  c.glow(0, y - 20, 70, AMBER, 0.5);
}
function chrysler(c: Cut) {
  const y = steps(c, [[96, 90], [74, 120], [56, 110]], SLATE);
  // The crown: sunbursts stacked up like opened fans, each with its triangular windows.
  for (let k = 0; k < 5; k++) {
    const r = 29 - k * 4.6, v = y - k * 15;
    c.put(dome(0, v + 2, r, false, r * 1.25), k % 2 ? '#e8ecf4' : '#c4ccdc', 3);
    const n = 5 - (k >> 1);
    for (let i = 0; i < n; i++) { const a = Math.PI + ((i + 0.5) / n) * Math.PI; c.at(Math.cos(a) * r * 0.7, v + Math.sin(a) * r * 0.86, 1, () => { c.dab(poly(-3, 3, 3, 3, 0, -4), AMBER); c.glow(0, 0, 9, AMBER, 0.6); }, a + Math.PI / 2); }
  }
  c.put(poly(-5, y - 72, 5, y - 72, 0, y - 150), '#e8ecf4', 0);
}
/** The Brooklyn Bridge: two stone towers with pointed arches, and a harp of cables. Two of them to a tile. */
function bridge(c: Cut) {
  const top = 74, deck = 268, half = TILE / 2, sag = (x: number) => { const u = ((((x - half / 2) % half) + half) % half) / half; return deck - 14 - (deck - 24 - top) * (u * 2 - 1) ** 2; };
  const cable = new Path2D(), low = new Path2D();
  for (let x = -20; x <= TILE + 20; x += 6) { cable.lineTo(x, sag(x)); low.lineTo(x, Math.min(deck - 6, sag(x) + 22)); }
  c.do(() => {
    for (let x = -14; x < TILE + 20; x += 18.75) c.line(poly(x, sag(x), x, deck), P.cream, 1.4, 0.7);
    // Stays fan out from the tower tops across the hangers: the bridge's own signature.
    for (const t of [half / 2, half * 1.5]) for (const s of [-1, 1]) for (let i = 1; i < 9; i++) c.line(poly(t, top + 6, t + s * i * 21, deck), P.cream, 1.1, 0.55);
    c.line(low, '#5a5470', 3); c.line(cable, '#5a5470', 6); c.line(cable, P.cream, 2.6);
  });
  for (const t of [half / 2, half * 1.5]) wrap(c, t, 60, () => {
    c.put(box(-46, deck, 92, 150), mix(TERRA, STONE, 0.6), 8);
    const p = new Path2D(`M-40 ${deck + 6}V${top}H40V${deck + 6}H26V${top + 70}Q26 ${top + 42} 15 ${top + 32}Q4 ${top + 42} 4 ${top + 70}V${deck + 6}H-4V${top + 70}Q-4 ${top + 42} -15 ${top + 32}Q-26 ${top + 42} -26 ${top + 70}V${deck + 6}Z`);
    c.put(p, mix(TERRA, STONE, 0.45), 6);
    for (let y = top + 14; y < deck; y += 13) for (const x of [-33, 33, 0]) c.dab(box(x - (x ? 6 : 3), y, x ? 12 : 6, 1.6), '#4a3050', 0.25);
    for (const [y, w] of [[top - 6, 92], [top + 6, 86]]) c.put(box(-w / 2, y, w, 9, 1), mix(STONE, '#ffffff', 0.25), undefined, 0.6);
  });
  c.do(() => {
    c.put(box(-20, deck, TILE + 40, 15, 1), '#6a6478'); c.dab(box(-20, deck + 3, TILE + 40, 3), AMBER, 0.8);
    for (let x = 0; x < TILE; x += 25) { c.line(poly(x, deck + 14, x + 12.5, deck + 5, x + 25, deck + 14), P.cream, 1.4, 0.4); c.bulb(x + 12, deck - 5, 1.8, AMBER); }
  });
}
/** A round-topped tree in two layers of card. */
const elm = (c: Cut, s: number, col: string) => {
  c.put(poly(-6 * s, 4, 6 * s, 4, 3 * s, -60 * s, -3 * s, -60 * s), P.brown, 0);
  for (const [x, y, r] of [[-26, -70, 32], [26, -72, 30], [0, -98, 38], [0, -62, 34]]) c.at(x * s, y * s, s, () => c.put(petals(8, r), mix(col, '#ffffff', y < -80 ? 0.14 : 0), 8, 0.7));
};
const TREES = ['#5f9a6a', '#7fae5c', '#6fa88a', '#4f8a7a'];
/** A sheet of glass and sky: floors ruled across it, one long gleam, and a few people working late. `top`: 0 garden, 1 slanted, 2 mast, 3 tapering. */
function glass(c: Cut, w: number, h: number, col: string, top: number, on = 5) {
  const a = w / 2, lean = top === 3 ? a * 0.42 : 0, cut = top === 1 ? w * 0.6 : 0;
  const body = poly(-a, 8, a, 8, a - lean, -h, -a + lean, -h - cut);
  c.put(body, col, w * 0.14);
  c.g.save();
  c.g.clip(body);
  c.dab(poly(-a, -h * 0.5, -a, -h * 0.82, a, -h * 0.3, a, 0), '#ffffff', 0.13);
  for (let y = -h - cut + 14; y < 0; y += 15) c.dab(box(-a, y, w, 1.6), '#ffffff', 0.22);
  for (let k = 1, n = Math.round(w / 15); k < n; k++) c.dab(box(-a + (k * w) / n, -h - cut, 1.2, h + cut + 8), P.night, 0.16);
  for (let y = -h + 17, r = 0; y < -14; y += 15, r++) for (let k = 0, n = Math.round(w / 15); k < n; k++) if ((k * 5 + r * 3 + (r >> 2)) % 9 > on) c.pane(-a + (k * w) / n + 2.4, y + 2, w / n - 4, 9, 0.5);
  c.g.restore();
  if (top === 0) for (const x of [-0.3, 0, 0.28]) c.at(x * w, -h - 4, 1, () => c.put(petals(6, 10), '#7fae5c', undefined, 0.4));
  if (top === 2) { c.put(box(-a * 0.5, -h - 14, a, 16, 2), mix(col, '#ffffff', 0.25), undefined, 0.4); c.line(poly(0, -h - 14, 0, -h - 66), P.cream, 3); c.bulb(0, -h - 68, 2.6, P.coral); }
  if (top === 3) { c.line(poly(-a, 8, a - lean, -h), '#ffffff', 1.6, 0.4); c.line(poly(0, -h, 0, -h - 84), P.cream, 3.4); c.bulb(0, -h - 86, 3, P.coral); }
}
/** The lady in the harbour, no bigger than a thumb. */
function liberty(c: Cut) {
  c.put(poly(-44, 2, 44, 2, 34, -9, -34, -9), '#6f9a72');
  c.put(poly(-17, -8, 17, -8, 12, -44, -12, -44), STONE, 3);
  c.put(new Path2D('M-10-43L-7-82Q0-90 7-82L11-43Z'), '#79b8a4', 2);
  c.line(poly(6, -79, 13, -106), '#79b8a4', 5.5);
  c.put(disc(0, -91, 5.6), '#79b8a4', 1);
  for (const q of [-2, -1, 0, 1, 2]) c.line(poly(q * 2, -95, q * 4.2, -103 + Math.abs(q) * 1.5), '#79b8a4', 1.6);
  c.put(new Path2D('M13-107C19-113 13-117 14-123C8-117 8-111 13-107Z'), AMBER, undefined, 0.3);
  c.glow(13, -113, 26, AMBER, 0.8);
}
/** A lit screen in its frame. Its light spills on to whatever stands near. */
function screen(c: Cut, x: number, y: number, w: number, h: number, col: string) {
  c.put(box(x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8, 3), '#2c2650', undefined, 0.8);
  c.glow(x, y, Math.max(w, h) * 0.95, col, 0.5);
  c.own((c) => c.dab(box(x - w / 2, y - h / 2, w, h, 1), col));
}
const say = (c: Cut, word: string, size: number, y: number, col: string, w = size * 0.17) => c.line(at(wordPath(word, size), 0, y - size / 2), col, w);
/** What is on. Nothing here is a real show, shop or drink. */
const SHOWS: Record<string, [string, (c: Cut) => void]> = {
  cat: ['#e88a5a', (c) => {
    c.put(new Path2D('M-26 24V-14L-22-34L-9-23H9L22-34L26-14V24Z'), '#4a3a5c', 6, 0);
    for (const q of [-11, 11]) { c.dab(disc(q, -6, 6), AMBER); c.dab(disc(q, -6, 2, 5), P.night); }
    c.dab(poly(-3, 4, 3, 4, 0, 8), P.pink); say(c, 'MEOW', 11, 38, P.cream);
  }],
  shoe: ['#5a9cc4', (c) => {
    c.put(new Path2D('M-34 10V-14L-20-18Q-8-2 14 0Q34 2 36 12Z'), P.cream, 8, 0); c.put(box(-36, 10, 74, 9, 4), P.coral, undefined, 0);
    for (const q of [-12, -4, 4]) c.line(poly(q, -9 + (q + 12) * 0.5, q + 7, -14 + (q + 12) * 0.5), P.night, 2.4);
    say(c, 'ZOOM', 13, 38, P.cream);
  }],
  soda: ['#c4588c', (c) => {
    c.put(poly(-17, -22, 17, -22, 12, 26, -12, 26), P.cream, 4, 0); c.dab(poly(-16, -10, 16, -10, 14, 10, -14, 10), P.sky); c.put(box(-20, -28, 40, 7, 3), P.mint, undefined, 0);
    c.line(poly(4, -28, 10, -46, 20, -50), P.lemon, 4); say(c, 'FIZZ', 11, 0, P.night); say(c, 'SO COLD', 9, 40, P.cream);
  }],
  hello: ['#6a5cc0', (c) => { say(c, 'HELLO', 17, -20, P.cream); say(c, 'NEW', 21, 4, AMBER); say(c, 'YORK', 21, 31, AMBER); }],
  gig: ['#3f8a8c', (c) => { // a saxophone, playing tonight
    c.line(new Path2D('M-12-34Q-2-36-1-26V14Q0 28 12 26Q24 24 22 2'), AMBER, 9); c.put(poly(12, 6, 32, 2, 34, -10, 14, -4), AMBER, undefined, 0);
    for (const y of [-18, -8, 2, 12]) c.dab(disc(-1, y, 2.6), P.cream); say(c, 'ALL NIGHT', 9, 42, P.cream);
  }],
};

// --- everything that moves -----------------------------------------------------------
type Toy = Pick<Live, 'reach' | 'draw'>;
/**
 * Straight through and out the other side. It covers exactly one tile per trip,
 * so as one leaves, the next is already where it needs to be. Everything is
 * drawn heading left; `dir` 1 turns it round. `jam` is how much it stops and starts.
 */
const through = (toy: Toy, x: number, y: number, secs: number, dir: 1 | -1, o: { jam?: number; hop?: number; beat?: number; in?: number[]; s?: number } = {}): Live => ({
  ...toy, x, y, roam: TILE, as: toy, in: o.in,
  move(g, t) {
    const u = t / secs + x * 0.0017, p = (((u + (o.jam ?? 0) * Math.sin(u * TAU * 2)) % 1) + 1) % 1;
    g.translate(dir > 0 ? p * TILE : (1 - p) * TILE, o.hop ? -Math.abs(Math.sin(t * (o.beat ?? 7) + x)) * o.hop : 0);
    const s = o.s ?? 1;
    g.scale(-dir * s, s);
  },
});
const tyres = (c: Cut, y: number, r: number, ...xs: number[]) => { for (const x of xs) { c.put(disc(x, y, r), '#2c2440', undefined, 0.4); c.dab(disc(x, y, r * 0.42), P.cream); } };
const cab: Toy = {
  reach: 46,
  draw(c) { // the new sort: tall, round and electric
    c.put(new Path2D('M-39 12V0Q-39-7-30-9L-21-23Q-18-27-11-27H16Q23-27 27-21L34-8Q39-6 39 1V12Z'), AMBER, 16);
    c.put(new Path2D('M-25-9L-17-21Q-15-23-11-23H-2V-9ZM2-23H15Q20-23 23-18L28-9H2Z'), '#4a6a8c', undefined, 0);
    c.dab(poly(-20, -9, -12, -23, -7, -23, -15, -9), '#ffffff', 0.35);
    c.dab(box(-38, 2, 76, 2.4), P.night, 0.7);
    c.put(box(-9, -34, 20, 7, 2), P.cream, undefined, 0.3); c.glow(1, -31, 20, P.cream, 0.7);
    tyres(c, 12, 8.5, -23, 23); c.bulb(-38, -1, 2.8, P.cream); c.dab(box(36, -3, 3, 6), P.coral); c.glow(-52, 2, 26, P.cream, 0.4);
  },
};
const car = (col: string): Toy => ({
  reach: 46,
  draw(c) {
    c.put(new Path2D('M-40 12V3Q-39-4-28-6Q-14-22 4-22Q24-22 34-6Q40-3 40 4V12Z'), col, 14);
    c.put(new Path2D('M-22-6Q-12-18 1-18V-6ZM5-18Q18-18 26-6H5Z'), '#33446c', undefined, 0);
    tyres(c, 12, 8.5, -23, 23); c.bulb(-39, 1, 2.4, P.cream); c.dab(box(37, 0, 3, 5), P.coral);
  },
});
const BLUE = car('#5a8ad0'), WHITE = car('#e4e8f0');
const bus: Toy = {
  reach: 88,
  draw(c) { // two in one: long windows, a bright stripe, and the number over the front
    c.put(box(-82, -42, 164, 58, 9), '#e4ecf4', 40);
    c.dab(box(-82, 0, 164, 9), '#4a7cc0'); c.dab(box(-82, 9, 164, 2.4), AMBER);
    for (let i = 0; i < 6; i++) c.pane(-72 + i * 24, -33, 20, 22, 3, i !== 4);
    c.put(box(-82, -42, 26, 9, 2), P.night, undefined, 0);
    c.at(-68, -37, 1, () => say(c, '42', 6, 0, AMBER, 1.4));
    tyres(c, 16, 10, -52, 50); c.bulb(-81, 4, 2.8, P.cream);
  },
};
const rider = (coat: string, bag: string): Toy => ({
  reach: 34,
  draw(c) { // somebody's dinner, going as fast as it can
    for (const x of [-15, 16]) { c.line(disc(x, 10, 10), P.night, 3); c.line(disc(x, 10, 9), P.cream, 1, 0.6); }
    c.line(poly(-15, 10, -9, -9, 9, -7, 1, 9, -9, -9), P.mint, 3); c.line(poly(9, -7, 16, 10, 1, 9), P.mint, 3); c.line(poly(-9, -9, -14, -14), P.night, 3);
    c.line(poly(8, -9, 2, 2, 1, 10), '#3a4470', 5); c.line(poly(8, -9, 2, -24), coat, 9); c.line(poly(2, -21, -11, -13), coat, 4);
    c.put(disc(-1, -31, 5.4), '#c98a68', undefined, 0.3); c.dab(dome(-1, -32, 6.6), AMBER);
    c.put(box(6, -31, 17, 18, 2), bag, undefined, 0.5);
  },
});
/** Three or four people with somewhere to be. */
const party = (seed: number): Toy => ({
  reach: 48,
  draw(c) {
    for (let i = 0; i < 4; i++) {
      const x = -30 + i * 19 + ((seed * (i + 2)) % 5), h = 24 + ((seed * (i + 3)) % 9), col = [P.coral, P.sky, P.mint, P.violet, P.lemon, P.pink][(seed + i * 2) % 6];
      c.line(poly(x - 4, 14, x, 2, x + 5, 14), '#33305c', 4);
      c.put(poly(x - 6, 6, x + 7, 6, x + 5, -h + 14, x - 5, -h + 14), col, x + 1, 0.4);
      c.put(disc(x, -h + 8, 6), ['#f0c09a', '#b87a5a', '#8a5a44', P.cream][(seed + i) % 4], undefined, 0.3);
      c.dab(dome(x, -h + 7, 6.5), ['#3a2a4a', AMBER, '#8a5a3c', P.coral][(seed + i * 3) % 4]);
      if ((seed + i) % 3 === 0) c.put(box(x - 12, -3, 8, 11, 1), P.cream, undefined, 0.3);
      if ((seed + i) % 4 === 1) { c.dab(box(x - 9, -h + 16, 4, 6, 1), '#bfe8ff'); c.glow(x - 7, -h + 19, 14, '#bfe8ff', 0.7); }
    }
  },
});
const PARTIES = [party(1), party(4), party(7)], RED = rider('#e0705c', AMBER), GREEN = rider('#5aa88a', P.coral);
const walk = (i: number, x: number, y: number, dir: 1 | -1, s = 1, where?: number[]) => through(PARTIES[i % 3], x, y, 30 + i * 4, dir, { hop: 2.6, beat: 6 + i * 0.4, s, in: where });
/** Hands up, phones out: they came for the lights. */
const cheer: Toy = {
  reach: 60,
  draw(c) {
    for (let i = 0; i < 7; i++) {
      const x = -50 + i * 16.5, col = [P.sky, P.coral, P.mint, P.lemon, P.violet, P.pink, P.orange][i], up = i % 3;
      if (up === 0) c.line(poly(x - 5, -13, x - 9, -34), col, 4);
      if (up === 1) { c.line(poly(x + 5, -13, x + 6, -33), col, 4); c.dab(box(x + 2, -42, 7, 10, 1), '#d8f4ff'); c.glow(x + 5, -37, 18, '#bfe8ff', 0.8); }
      c.put(new Path2D(`M${x - 8} 12V-9Q${x}-18 ${x + 8}-9V12Z`), col, x + 1, 0.3);
      c.put(disc(x, -20, 6.4), ['#f0c09a', '#8a5a44', '#c98a68'][i % 3], undefined, 0.3); c.dab(dome(x, -21, 7), ['#3a2a4a', '#8a5a3c', AMBER][(i * 2) % 3]);
    }
  },
};
const crowd = (x: number, y: number, i: number, s = 1): Live => ({ ...cheer, x, y, in: [2], roam: 10, as: cheer, move: (g, t) => { g.translate(0, -Math.abs(Math.sin(t * 5.2 + i * 1.7)) * 5); g.scale(i % 2 ? -s : s, s); } });

const puff: Toy = { reach: 34, draw(c) { for (const [x, y, r] of [[-10, 6, 15], [10, 4, 14], [0, -10, 17]]) c.put(disc(x, y, r), '#f2ecec', undefined, 0.5, false); } };
const steam = (x: number, i: number): Live => ({
  ...puff, x, y: -26, roam: 110, as: puff, in: [1, 2],
  move: (g, t) => { const k = (t * 0.2 + i / 3 + x * 0.01) % 1; g.translate(Math.sin(k * 5 + x) * 9, -k * 105); g.scale(0.4 + k * 0.95, 0.4 + k * 0.95); g.globalAlpha = Math.min(k * 6, 1) * (1 - k) * 0.6; },
});
const ferry: Toy = {
  reach: 74,
  draw(c) {
    c.put(new Path2D('M-70-2H70L60 20H-60Z'), '#e8904a', 10); c.put(box(-56, -20, 112, 19, 3), P.cream, 8); for (let i = 0; i < 8; i++) c.pane(-50 + i * 13, -16, 9, 9, 2, i % 3 > 0);
    c.put(box(-34, -34, 64, 15, 3), '#e8904a', 6); for (let i = 0; i < 4; i++) c.pane(-28 + i * 14, -31, 9, 7, 1.5); c.put(box(12, -48, 12, 15, 2), '#4a5a8c'); c.line(poly(-44, -20, -44, -44), P.cream, 2.4); c.put(poly(-44, -44, -26, -39, -44, -33), P.sky, undefined, 0.2);
  },
};
const sail: Toy = { reach: 40, draw(c) { c.put(new Path2D('M-22 8H24L16 20H-15Z'), P.coral, 4); c.line(poly(0, 9, 0, -36), P.brown, 2.4); c.put(new Path2D('M-3-34Q-26-14-22 4H-3Z'), P.cream); c.put(new Path2D('M3-30Q22-10 20 4H3Z'), '#d8e4ee'); } };
const chopper: Toy = {
  reach: 44,
  draw(c) {
    c.put(new Path2D('M-34 2Q-32-15-12-16H8L40-10V-3L10 6Q-2 14-20 12Q-32 11-34 2Z'), '#5c78b4', 12); c.put(new Path2D('M-31 0Q-28-11-13-12V2Z'), '#cfe6f4', undefined, 0);
    c.put(poly(34, -10, 42, -21, 44, -3), '#5c78b4', undefined, 0.3); c.line(poly(-3, -16, -3, -23), P.cream, 3); c.line(poly(-24, 18, 8, 18), P.cream, 2.6); for (const x of [-16, 0]) c.line(poly(x, 11, x, 18), P.cream, 2); c.bulb(-26, 9, 2, P.coral);
  },
};
const rotor: Toy = { reach: 44, draw(c) { c.dab(disc(0, 0, 42, 3.4), P.cream, 0.55); c.dab(box(-40, -1.3, 80, 2.6, 1), P.night, 0.5); } };
const patrol = (g: G, t: number) => { g.translate(Math.sin(t * 0.23) * 190, Math.sin(t * 0.9) * 13); g.rotate(-Math.cos(t * 0.23) * 0.06); };

/** One screen, several adverts: each has it for a while, then the next slides up. */
const reel = (x: number, y: number, w: number, h: number, names: string[], by: number, s = 1): Live[] => names.map((name, i) => ({
  x, y, reach: Math.max(w, h) / 2 + 6, in: [2], lit: true,
  draw(c) { c.g.beginPath(); c.g.rect(-w / 2, -h / 2, w, h); c.g.clip(); c.dab(box(-w / 2, -h / 2, w, h, 1), SHOWS[name][0]); c.glow(0, 0, Math.max(w, h) * 0.8, SHOWS[name][0], 0.35); c.at(0, -2, s, () => SHOWS[name][1](c)); },
  move(g, t) {
    const n = names.length;
    if (n < 2) return;
    const u = (((t / 3.4 + by - i) % n) + n) % n;
    if (u > 1.12) { g.globalAlpha = 0; return; }
    g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.clip();
    g.translate(0, u < 0.12 ? (1 - u / 0.12) * h : u > 1 ? -((u - 1) / 0.12) * h : 0);
  },
}));
/** Headlines running round the building. */
const ticker = (x: number, y: number, w: number, words: string, col: string, speed: number): Live[] => {
  const half = words.length * 5.6;
  return [0, 1].map((i) => ({
    x, y, reach: half, roam: w, in: [2], lit: true, draw: (c: Cut) => { say(c, words, 11, 0, col, 2.2); },
    move(g: G, t: number) { g.beginPath(); g.rect(-w / 2, -10, w, 20); g.clip(); const span = half * 2; g.translate(w / 2 + half - ((t * speed + i * span) % (span * 2)), 0); },
  }));
};
/** Bars that jump with the music. */
const beat: Toy = { reach: 34, draw(c) { for (let i = 0; i < 6; i++) c.dab(box(-5, 28 - i * 9, 10, 6.5, 1), [P.mint, P.mint, AMBER, AMBER, P.pink, P.pink][i]); } };
const bars = (x: number, y: number): Live[] => Array.from({ length: 6 }, (_, i) => ({
  ...beat, x: x + (i - 2.5) * 14, y, as: beat, in: [2], lit: true,
  move: (g: G, t: number) => { const k = 0.25 + 0.75 * Math.abs(Math.sin(t * (3.1 + (i % 3) * 0.7) + i * 1.3)); g.beginPath(); g.rect(-6, 35 - k * 60, 12, 60); g.clip(); },
}));
/** Searchlights, raking the sky over the square. */
const ray: Toy = { reach: 330, draw(c) { const l = c.g.createLinearGradient(0, 0, 0, -330); l.addColorStop(0, '#d8e4ff'); l.addColorStop(1, '#d8e4ff00'); c.g.globalAlpha = 0.2; c.g.fillStyle = l; c.g.fill(poly(-4, 0, 4, 0, 40, -330, -40, -330)); c.g.globalAlpha = 1; } };
const beam = (x: number, i: number): Live => ({ ...ray, x, y: -120, as: ray, in: [2], lit: true, move: (g, t) => g.rotate(Math.sin(t * (0.4 + i * 0.09) + i * 2.1) * 0.55) });
/** The one everybody counts down to. */
const ball: Toy = { reach: 30, draw(c) { c.put(disc(0, 0, 17), '#e4ecfc', 3, 0.4); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 3.9 * Math.sqrt(i); c.dab(disc(Math.cos(a) * r, Math.sin(a) * r, 2.2), [P.sky, P.pink, AMBER, P.mint][i % 4]); } c.glow(0, 0, 30, '#ffffff', 0.7); } };
const subway: Toy = {
  reach: 170,
  draw(c) {
    for (const x of [-112, 0, 112]) c.at(x, 0, 1, () => {
      c.put(box(-54, -22, 108, 38, 5), '#c4ced8', 24, 0.6); c.dab(box(-54, 4, 108, 5), '#4a7cc0');
      for (let k = 0; k < 6; k++) c.pane(-49 + k * 16.8, -15, 12.5, 13, 2);
    });
    c.put(disc(-155, -8, 6.5), P.coral, undefined, 0.2); c.bulb(-165, 9, 2.6, P.cream);
  },
};

export const newyork: Stage = {
  soil: '#5c5868', cloud: '#e8eef4', sink: 380, bright: true, areas: [0.22, 0.47],
  heaven(c, H) {
    spots(c, 50, H * 0.45);
    c.at(150, H - 700, 1, () => { c.dab(disc(0, 0, 150), '#fff0c8', 0.13); c.put(disc(0, 0, 74), '#ffd88a'); c.put(disc(0, 0, 55), '#ffe8b4', undefined, 0.5); });
  },
  layers: [
    {
      h: 700, speed: 0.03, haze: '#93a8cc', far: 0.3,
      draw(c) {
        // Two old friends among the new towers, and room to breathe between them.
        for (const [x, w, h, i, top] of [[80, 74, 390, 0, 3], [346, 30, 470, 3, 4], [478, 62, 300, 2, 1], [742, 34, 430, 1, 2], [838, 70, 260, 0, 1]] as const) wrap(c, x, 60, () => c.at(0, 690, 1, () => glass(c, w, h, GLASS[i], top, 6)));
        wrap(c, 216, 80, () => c.at(0, 690, 0.86, () => empire(c)));
        wrap(c, 610, 70, () => c.at(0, 690, 0.9, () => chrysler(c)));
        for (const [i, [x, w, h]] of ([[20, 90, 110], [150, 70, 150], [290, 84, 120], [410, 80, 170], [540, 90, 116], [680, 76, 146], [800, 84, 104]] as const).entries()) wrap(c, x, 60, () => c.at(0, 694, 1, () => glass(c, w, h, GLASS[(i + 1) % 4], i % 3 ? 4 : 1, 7)));
      },
      live: [
        { ...chopper, x: 300, y: -560, roam: 220, in: [0, 1], move: patrol },
        { ...rotor, x: 300, y: -583, roam: 220, in: [0, 1], move: (g, t) => { patrol(g, t); g.scale(Math.cos(t * 31), 1); } },
      ],
    },
    {
      h: 420, speed: 0.26, haze: '#6f7cac', far: 0.14,
      draw(c) {
        // The harbour, and the bridge across it.
        c.do(() => { if (c.zones[1]) return; c.put(box(-20, 318, TILE + 40, 120), RIVER); for (let i = 0; i < 46; i++) c.line(poly(i * 20, 330 + (i % 5) * 16, i * 20 + 15, 330 + (i % 5) * 16), P.cream, 2, 0.4); });
        wrap(c, 452, 50, () => c.at(0, 322, 1.05, () => liberty(c)), [0]);
        if (!c.zones[1]) bridge(c);
        // Midtown: a handful of towers, sky between them, and one stone survivor.
        for (const [i, [x, w, h, top]] of ([[92, 104, 270, 1], [478, 92, 330, 2], [662, 112, 210, 0]] as const).entries()) wrap(c, x, 74, () => c.at(0, 376, 1, () => glass(c, w, h, GLASS[i], top)), [1]);
        wrap(c, 286, 60, () => c.at(0, 374, 1, () => { const y = steps(c, [[104, 110], [78, 60], [50, 38]], STONE); c.put(poly(-4, y, 4, y, 0, y - 36), P.cream, 0); c.bulb(0, y - 38, 2.4, P.coral); }), [1]);
        // Times Square: the thin one with the ball on top, and walls of light.
        wrap(c, 236, 60, () => c.at(0, 376, 1, () => {
          c.put(box(-41, -300, 82, 310, 2), '#4a4f86', 12); c.put(box(-30, -330, 60, 32, 2), '#5a5f96', 9);
          c.line(poly(0, -330, 0, -374), P.cream, 3);
          for (const y of [-256, -156]) screen(c, 0, y, 66, 82, '#3a3470');
          for (const y of [-106, -96]) c.dab(box(-41, y, 82, 2), AMBER, 0.8);
        }), [2]);
        wrap(c, 470, 70, () => c.at(0, 376, 1, () => { c.put(box(-60, -214, 120, 224, 2), '#5c5488', 24); screen(c, 0, -146, 104, 106, '#3a3470'); screen(c, 0, -66, 104, 24, '#231d48'); }), [2]);
        wrap(c, 700, 70, () => c.at(0, 376, 1, () => { glass(c, 118, 250, '#6a78b4', 0, 5); screen(c, 0, -188, 94, 74, '#2a2450'); for (const q of [-26, 28]) screen(c, q, -92, 44, 84, '#2a2450'); }), [2]);
        c.do(() => { if (c.zones[1]) c.put(box(-20, 372, TILE + 40, 70), '#6c6880'); });
      },
      live: [
        through(ferry, 260, -74, 46, -1, { in: [0], s: 0.9 }), through(sail, 700, -64, 64, 1, { in: [0], s: 0.8 }), through(sail, 40, -46, 52, 1, { in: [0] }),
        ...reel(236, -300, 66, 82, ['cat', 'hello', 'shoe'], 0, 0.78), ...reel(236, -200, 66, 82, ['gig', 'soda', 'cat'], 1.4, 0.78),
        ...reel(470, -190, 104, 106, ['hello', 'shoe', 'gig', 'cat'], 0.7, 1.15),
        ...ticker(470, -110, 104, 'GOOD EVENING NEW YORK   ', AMBER, 44),
        ...bars(700, -230), ...reel(674, -136, 44, 84, ['soda'], 0, 0.62), ...reel(728, -136, 44, 84, ['gig'], 0, 0.62),
        beam(330, 0), beam(610, 1), beam(840, 2),
        { ...ball, x: 236, y: -398, roam: 50, in: [2], lit: true, move: (g, t) => { const u = (t * 0.07) % 1; g.translate(0, u < 0.8 ? (u / 0.8) * 34 : 34 - ((u - 0.8) / 0.2) * 34); g.rotate(t * 0.6); } },
      ],
    },
    {
      h: 300, speed: 0.44, haze: '#4a4478', far: 0.05,
      draw(c) {
        // Along the water: young trees, planters and a rail to lean on.
        for (const [x, s, k] of [[90, 0.8, 0], [390, 0.72, 1], [640, 0.84, 2]] as const) wrap(c, x, 60, () => c.at(0, 282, s, () => elm(c, 1, TREES[k])), [0]);
        c.do(() => { if (c.zones[1]) return; for (let x = 6; x < TILE; x += 25) c.put(box(x, 250, 3.4, 30), '#5a6a88', undefined, 0.3); for (const y of [248, 260]) c.put(box(-20, y, TILE + 40, 3.6, 1), '#5a6a88', undefined, 0.3); });
        // Shops you can see right into, with a gap between each.
        for (const [i, [x, w, word]] of ([[96, 150, 'JAZZ'], [330, 130, 'BOOKS'], [548, 156, 'BLOOMS'], [780, 126, 'DELI']] as [number, number, string][]).entries()) wrap(c, x, 90, () => c.at(0, 280, 1, () => {
          const h = 96 + (i % 2) * 16, col = ['#4a5e94', '#5a8a88', '#8a6a9c', '#c4785c'][i];
          c.put(box(-w / 2, -h, w, h + 4, 3), col, w * 0.2); c.dab(box(-w / 2, -h + 4, w, 2), '#ffffff', 0.3);
          c.pane(-w / 2 + 9, -58, w * 0.58, 50, 2); c.put(box(w / 2 - 38, -60, 28, 62, 2), '#33446c', undefined, 0.3); c.pane(w / 2 - 34, -56, 20, 40, 2);
          for (let k = 0; k < 4; k++) c.dab([box(-w / 2 + 17 + k * 19, -26, 12, 16, 1), disc(-w / 2 + 23 + k * 19, -18, 8)][i % 2], [P.coral, P.sky, P.mint, P.violet][(k + i) % 4], 0.85);
          c.put(box(-w / 2 + 6, -h + 11, w - 12, 23, 3), P.night, undefined, 0.5); c.at(0, -h + 22.5, 1, () => say(c, word, 13, 0, [P.pink, P.mint, AMBER, P.sky][i]));
          if (i % 2) for (const q of [-0.3, 0.1]) c.at(q * w, -h - 2, 1, () => c.put(petals(6, 11), '#7fae5c', undefined, 0.4));
        }), [1]);
        for (const [x, k] of [[214, 1], [664, 2]] as const) wrap(c, x, 50, () => c.at(0, 282, 0.72, () => elm(c, 1, TREES[k])), [1]);
        // The square: glowing steps to sit on, and screens down at street level too.
        wrap(c, 180, 130, () => c.at(0, 282, 1, () => {
          for (let i = 0; i < 6; i++) { c.put(box(-112 + i * 12, -(i + 1) * 13, 224 - i * 24, 15, 1), mix('#e0605c', '#ffffff', i * 0.03), undefined, 0.4); c.glow(0, -(i + 1) * 13 + 6, 90 - i * 8, '#ff7a6a', 0.22); }
          for (const [q, r, h] of [[-70, 1, 20], [-38, 2, 22], [6, 4, 20], [44, 2, 24], [78, 1, 20], [-12, 0, 24]] as const) peg(c, q, -r * 13 + 1, h);
        }), [2]);
        wrap(c, 452, 80, () => c.at(0, 282, 1, () => { for (const q of [-44, 44]) c.put(box(q - 3, -60, 6, 62), '#4a4470'); screen(c, 0, -104, 124, 88, '#2a2450'); }), [2]);
        wrap(c, 720, 90, () => c.at(0, 282, 1, () => { c.put(box(-80, -118, 160, 122, 3), '#4c4680', 30); for (const q of [-44, 0, 44]) c.pane(q - 17, -46, 34, 42, 2); screen(c, 0, -64, 160, 22, '#1e1840'); c.put(box(-58, -112, 116, 32, 4), '#7a3f80', undefined, 0.6); c.line(box(-54, -108, 108, 24, 3), AMBER, 1.8); c.at(0, -96, 1, () => say(c, 'TONIGHT', 14, 0, P.cream)); for (let q = -52; q < 56; q += 13) for (const y of [-112, -80]) c.bulb(q, y, 1.7); }), [2]);
        for (const x of [300, 590, 860]) wrap(c, x, 50, () => lamp(c, 0, 280, 112), [0, 2]);
        c.do(() => c.put(box(-20, 276, TILE + 40, 40), '#8c8694'));
      },
      live: [
        walk(0, 100, -36, -1, 0.92), walk(1, 480, -34, 1, 0.92), through(GREEN, 760, -32, 13, 1, { hop: 1, beat: 9 }),
        crowd(350, -34, 0), crowd(590, -34, 1), crowd(850, -34, 2),
        ...reel(452, -122, 124, 88, ['shoe', 'cat', 'soda', 'gig'], 0.3, 0.92),
        ...ticker(720, -82, 160, 'ALL LATE ALL LOUD ALL NIGHT   ', P.mint, 58),
      ],
    },
    {
      h: 150, speed: 0.7, haze: '#3a2c68', far: 0,
      draw(c) {
        c.do(() => c.put(box(-20, 122, TILE + 40, 40), '#6c6878'));
        for (const x of [120, 570]) wrap(c, x, 70, () => { for (let i = 0; i < 6; i++) c.dab(poly(-54 + i * 19, 126, -43 + i * 19, 126, -47 + i * 19, 150, -60 + i * 19, 150), P.cream, 0.75); }, [1, 2]); // crossings
        for (const x of [75, 610]) wrap(c, x, 30, () => { c.put(disc(0, 130, 20, 6), '#4a4658', undefined, 0.4); for (const q of [-10, -3, 4, 11]) c.dab(box(q - 1, 126, 2, 8), P.cream, 0.6); }, [1, 2]); // steam vents
        wrap(c, 470, 34, () => { c.put(box(-2.5, 44, 5, 88), '#3f6a5c'); c.put(box(-24, 40, 50, 14, 2), '#3f8a68', undefined, 0.6); c.line(at(wordPath('BROADWAY', 6), 1, 44), P.cream, 1.4); c.put(box(-15, 58, 30, 12, 2), P.night, undefined, 0.6); c.line(at(wordPath('ONE WAY', 5), 0, 61.5), P.cream, 1.2); }, [1, 2]);
        wrap(c, 270, 22, () => { c.put(box(-2.5, 56, 5, 76), P.night); c.put(box(-9, 28, 18, 42, 4), AMBER, 2); for (const [y, col] of [[37, '#a86a5a'], [49, '#c8a04a'], [61, P.mint]] as const) c.bulb(0, y, 4, col); });
      },
      live: [
        through(cab, 60, -34, 5.5, -1, { jam: 0.05, hop: 1.2 }), through(cab, 420, -34, 5.5, -1, { jam: 0.05, hop: 1.2 }), through(BLUE, 700, -34, 5.5, -1, { jam: 0.05, hop: 1 }),
        walk(2, 200, -24, 1), through(bus, 330, -30, 11, -1, { hop: 1, beat: 5 }), through(WHITE, 820, -24, 7.5, 1, { jam: 0.06, hop: 1 }), through(cab, 560, -20, 7.5, 1, { jam: 0.06, hop: 1.2 }),
        through(RED, 100, -18, 6.8, 1, { hop: 1.4, beat: 10 }),
        ...[75, 610].flatMap((x) => [0, 1, 2].map((i) => steam(x, i))),
      ],
    },
    {
      ...floor(1, '#e8e4dc', (c) => {
        // Street above, and the subway underneath: bright tiles, and trains that never stop coming.
        c.dab(box(-20, 0, TILE + 40, 110), '#7a7c90');
        c.dab(box(-20, 16, TILE + 40, 90), '#4a4a68');
        for (let x = -4; x < TILE; x += 30) c.dab(box(x + 1, 18, 28, 13, 1), '#d8dee4', 0.8);
        for (const [x, word] of [[150, '42 ST'], [450, 'TIMES SQ'], [750, '34 ST']] as const) { c.put(box(x - 52, 14, 104, 22, 3), P.night, undefined, 0.4); c.line(at(wordPath(word, 11), x, 19.5), P.cream, 2.2); }
        c.dab(box(-20, 86, TILE + 40, 30), '#2f2c48');
        for (let x = 0; x < TILE; x += 20) c.dab(box(x + 3, 92, 12, 5), '#6a5a70');
        c.dab(box(-20, 88, TILE + 40, 3), '#c8ccd4');
      }),
      live: [through(subway, 300, 68, 7, -1, { hop: 0.6, beat: 24 })],
    },
  ],
};
