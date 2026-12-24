import { turning } from './course';
import { C, clamp, mix, poly, reg, type G } from './draw';
import { text, textWidth } from './font';
import { CARD as P, Cut, box, cog, disc, petals, puffs, seeded } from './paper';
import { placard } from './placard';

/**
 * How a boss makes its entrance. The first time you meet one, the stage's own
 * paper scenery closes across the sky, its name comes up, and everything slides
 * back to show it. After that it is a quick flick of the wings. Either way the
 * name card then flies down into the health bar, so you see where that lives.
 */
export interface Show { t: number; full: boolean; mini: boolean; look: number; loop: number; name: string; still: boolean }
const W = 600, WIDE = 336, EDGE = 304;
/** Moments of a show, in seconds: scenery shut, opening, open; the card leaving, and arriving at the bar. */
export const beats = (s: Show) =>
  s.full && !s.mini ? { shut: 0.55, open: 1.55, wide: 2.5, go: 2.75, land: 3.4, reach: 1, wait: 1.5 }
  : s.full ? { shut: 0.4, open: 1.5, wide: 2.1, go: 1.8, land: 2.4, reach: 0.34, wait: 0.9 }
  : { shut: 0.25, open: 0.9, wide: 1.4, go: 1.05, land: 1.6, reach: 0.24, wait: 0.15 };
export const over = (s: Show) => s.t > beats(s).land + 1.2;
const glide = (k: number) => { const q = clamp(k, 0, 1); return q * q * (3 - 2 * q); };

// --- the scenery that closes --------------------------------------------------------
/** One half, painted for the left; its inner edge is near `EDGE`, but may be any shape. */
type Panel = (c: Cut, H: number) => void;
/** Hanging cloth, fold beside fold, with a trimmed hem along the middle. */
const cloth = (cols: string[], trim: string, mark: (c: Cut, i: number) => void): Panel => (c, H) => {
  const n = 8, w = EDGE / n;
  for (let i = 0; i < n; i++) {
    const x = i * w;
    c.put(box(x - 4, -20, w + 8, H + 40, 12), cols[i % cols.length], x + w * 0.62, 0.8);
    c.dab(box(x + 5, -20, 5, H + 40), '#ffffff', 0.16);
    for (let y = 70 + (i % 2) * 65; y < H; y += 130) c.at(x + w / 2, y, 1, () => mark(c, i));
  }
  c.put(box(EDGE - 8, -20, 15, H + 40, 5), trim, EDGE, 0.8);
  for (let y = 8; y < H; y += 19) c.put(disc(EDGE + 9, y, 7), trim, EDGE + 10, 0.4);
};
/** Solid doors or walls with a stepped edge: `edge(i)` is how far row `i` sticks out. */
const rows = (step: number, edge: (i: number) => number, draw: (c: Cut, w: number, i: number, h: number) => void): Panel => (c, H) => {
  for (let i = 0; i * step < H + step; i++) c.at(0, i * step, 1, () => draw(c, EDGE + edge(i), i, step));
};
const PANELS: Record<number, Panel> = {
  0: rows(62, (i) => [0, 22, -8, 14][i % 4], (c, w, i, h) => {
    for (let x = w, n = 0; x > 0; x -= 62, n++) { const col = [P.coral, P.sky, P.lemon, P.violet, P.mint][(i * 2 + n) % 5]; c.put(box(x - 61, 0, 61, h - 1, 5), col, x - 22, 0.8); c.dab(box(x - 50, 11, 39, h - 23, 3), '#ffffff', 0.3); c.at(x - 30, h / 2, 1, () => c.dab([reg(5, 14, 0, 0.5), disc(0, 0, 11), reg(3, 15), petals(5, 13)][(i + n) % 4], mix(col, P.night, 0.35))); }
  }),
  10: (c, H) => { // canyon walls, nearest last
    for (const [by, col, seed] of [[0, '#a85a54', 3], [-62, '#c47858', 5], [-128, '#dc9a6c', 8]] as const) {
      const r = seeded(seed), p = new Path2D('M-20-20');
      p.moveTo(-20, -20);
      for (let y = -20; y < H + 60; y += 46) { const x = EDGE + by + (r() - 0.5) * 44; p.lineTo(x, y); p.lineTo(x + 6, y + 30); }
      p.lineTo(-20, H + 60); c.put(p, col, undefined, 1.3);
      for (let y = 20; y < H; y += 92) c.line(poly(-10, y + 14, EDGE + by - 70, y + 6, EDGE + by - 22, y + 16), '#ffffff', 2.4, 0.2);
    }
    for (let y = 90; y < H; y += 210) c.at(90, y, 1.5, () => { c.put(box(-7, -40, 14, 62, 7), P.leaf, 1); c.put(box(-24, -18, 9, 24, 4), P.leaf); c.put(box(-24, -2, 20, 8, 4), P.leaf); c.put(box(15, -28, 9, 24, 4), P.leaf); c.put(box(4, -12, 20, 8, 4), P.leaf); c.put(petals(5, 7), P.pink); });
  },
  11: (c, H) => { // two blocks of Midtown, on rails, with theatre lights down the join
    for (const [x0, w, col, down] of [[0, 120, '#5a7ab0', 40], [96, 116, '#6f9cb8', 110], [196, 108, '#5c5c94', 0]] as const) {
      c.put(box(x0, down, w, H + 40, 2), col, x0 + w * 0.7, 1.2); c.put(box(x0 - 5, down, w + 10, 14, 2), mix(col, P.cream, 0.5), undefined, 0.8);
      for (let y = down + 34; y < H; y += 36) for (let x = x0 + 14; x < x0 + w - 14; x += 24) c.pane(x, y, 13, 21, 1, (x * 3 + y * 7) % 5 > 1);
    }
    for (const [y, col] of [[H * 0.3, P.pink], [H * 0.62, P.mint]] as const) { c.put(box(26, y, 150, 104, 4), P.night, undefined, 1); c.dab(box(32, y + 6, 138, 92, 2), col); for (let i = 0; i < 7; i++) c.dab(box(42 + i * 18, y + 88 - ((i * 37) % 60) - 14, 12, ((i * 37) % 60) + 14), P.cream, 0.85); }
    c.put(box(EDGE - 22, -20, 32, H + 40), P.coral, undefined, 1); for (let y = 6; y < H; y += 24) c.put(disc(EDGE - 6, y, 7), P.lemon, undefined, 0.4);
  },
  12: (c, H) => { // factory doors
    c.put(box(-20, -20, EDGE + 20, H + 40), '#56688a', undefined, 1.4);
    for (let y = -10; y < H; y += 74) { c.put(box(-10, y, EDGE + 2, 68, 3), (y / 74) % 2 < 1 ? '#64789c' : '#5c6e90', 200, 0.6); for (let x = 14; x < EDGE - 20; x += 40) c.dab(disc(x, y + 9, 3), P.cream, 0.7); c.line(poly(16, y + 48, EDGE - 40, y + 48), '#ffffff', 2, 0.16); }
    c.put(box(EDGE - 34, -20, 42, H + 40), P.lemon, undefined, 0.9);
    c.g.save(); c.g.clip(box(EDGE - 34, -20, 42, H + 40)); for (let y = -60; y < H + 40; y += 44) c.dab(poly(EDGE - 36, y + 40, EDGE + 10, y, EDGE + 10, y + 22, EDGE - 36, y + 62), P.night, 0.9); c.g.restore();
    for (let y = 150; y < H; y += 330) c.at(140, y, 1, () => { c.put(cog(54, 12), P.brass, 6); c.put(disc(0, 0, 36), '#3c4a68', undefined, 0.5); c.put(reg(5, 25, 0, 0.5), P.cream, 2, 0.4); });
  },
  13: cloth(['#c0486c', '#d05c7c'], P.brass, (c, i) => i % 2 && c.put(reg(5, 14, 0, 0.45), P.lemon, 2, 0.5)),
  3: cloth([P.cream, '#5f9cd0'], '#d8a070', (c, i) => i % 4 === 1 && (c.line(poly(0, -16, 0, 16), P.cream, 5), c.line(new Path2D('M-14 4Q-12 18 0 18Q12 18 14 4M-8-8H8'), P.cream, 4))),
  1: (c, H) => { // one long sheet, folded over and over
    const s = 76, cols = ['#f0b0a8', '#c8a0dc', '#a8c4ec', '#f4d8a0'];
    c.put(box(-20, -20, EDGE - 20, H + 40), '#a880c8', undefined, 1.2);
    for (let y = -s, i = 0; y < H + s; y += s, i++) for (let x = EDGE - s, n = 0; x > -s; x -= s, n++) { const col = cols[(i + n) % 4]; c.put(poly(x, y, x + s, y + s / 2, x, y + s), col, undefined, 0.7); c.put(poly(x, y, x + s, y + s / 2, x + s, y - s / 2), mix(col, P.night, 0.16), undefined, 0.3); }
  },
  4: cloth([P.violet, P.cream], P.lemon, (c, i) => c.bulb(0, 0, i % 2 ? 4 : 5, i % 2 ? P.coral : P.lemon)),
  2: (c, H) => { // rock candy with icing running down it
    c.put(box(-20, -20, EDGE + 20, H + 40, 12), P.cream, undefined, 1.3);
    c.g.save(); c.g.clip(box(-20, -20, EDGE + 20, H + 40, 12)); for (let y = -EDGE; y < H + 40; y += 104) c.put(poly(-20, y + EDGE, EDGE, y, EDGE, y + 50, -20, y + EDGE + 50), (y + EDGE) % 208 < 104 ? P.pink : P.violet, undefined, 0.5); c.g.restore();
    for (let y = 10, i = 0; y < H; y += 44, i++) c.put(disc(EDGE - 2, y, 20), [P.mint, P.lemon, P.coral][i % 3], EDGE + 2, 0.8), c.dab(disc(EDGE - 9, y - 7, 4), '#ffffff', 0.7);
  },
  5: cloth(['#8fd0d8', '#a8dfe4'], P.cream, (c, i) => i % 2 ? c.put(petals(6, 11), P.pink, 1, 0.4) : c.put(disc(0, 0, 9), P.lemon, 1, 0.4)),
  6: (c, H) => { // the garden gates: clipped hedge
    c.put(box(-20, -20, EDGE - 6, H + 40), '#3f7a58', undefined, 1.3);
    for (let i = 0; i < 420; i++) c.dab(disc(c.num(-10, EDGE - 12), c.num(-10, H), c.num(8, 17)), c.pick('#5a9c6c', '#4a8860', '#7fc08a'), 0.75);
    for (let y = 0; y < H + 20; y += 38) c.put(petals(7, 26), '#5a9c6c', undefined, 0.8), c.at(EDGE - 14, y, 1, () => c.put(petals(7, 25), y % 76 ? '#5a9c6c' : '#6fb07c', undefined, 0.8));
    for (let i = 0; i < 46; i++) c.at(c.num(20, EDGE - 10), c.num(20, H), 1, () => { c.put(petals(5, 13), c.pick(P.pink, P.lemon, P.cream, P.coral), undefined, 0.5); c.dab(disc(0, 0, 4), P.brass); });
  },
  7: rows(96, (i) => (i % 2 ? 10 : -4), (c, w, i, h) => { // gingerbread, iced at every seam
    c.put(box(-20, 0, w + 20, h - 2, 7), i % 2 ? '#c08a68' : '#cc9a74', w - 90, 1);
    const p = new Path2D(); p.moveTo(-20, -4); p.lineTo(w + 6, -4); for (let x = w + 6, n = 0; x > -20; x -= 34, n++) p.ellipse(x - 17, 12, 17, 10 + (n % 3) * 7, 0, 0, Math.PI); p.closePath(); c.put(p, '#f8f6fc', undefined, 0.6);
    for (let x = w - 40; x > 0; x -= 74) c.put((x + i) % 2 < 1 ? petals(6, 13) : disc(x, 62, 12), P.coral, undefined, 0), c.put(disc(x, 62, 11), [P.mint, P.coral, P.lemon][(i + Math.round(x)) % 3], x + 2, 0.6);
  }),
  8: rows(48, (i) => [0, 24, -24, 0, 24][i % 5], (c, w, i, h) => {
    for (let x = w, n = 0; x > -10; x -= 48, n++) { const col = ['#4a3c98', '#5c4cb0', '#3f6a9c', '#7050b0'][(i * 3 + n * 2) % 4]; c.put(box(x - 47, 0, 47, h - 1, 2), col, x - 14, 0.5); if ((i * 5 + n * 3) % 7 === 0) c.dab([box(x - 34, 12, 20, 8), box(x - 38, 20, 28, 8), box(x - 34, 28, 6, 6), box(x - 20, 28, 6, 6)][0], P.mint), c.dab(box(x - 38, 20, 28, 8), P.mint), c.dab(box(x - 34, 28, 6, 6), P.mint), c.dab(box(x - 20, 28, 6, 6), P.mint); else if ((i + n) % 6 === 0) c.dab(disc(x - 24, 23, 8), P.lemon); }
  }),
  9: cloth(['#a83c64', '#8c2f5c'], P.brass, (c, i) => { if (i % 2) return; c.put(disc(-5, 9, 7, 5), P.lemon, undefined, 0.4); c.line(poly(1, 8, 1, -15, 11, -10), P.lemon, 3.4); }),
  14: rows(44, (i) => [0, -22, 22, -22][i % 4], (c, w, i, h) => { // castle blocks
    for (let x = w, n = 0; x > 0; x -= 44, n++) { c.put(box(x - 43, 0, 43, h - 1, 1), ['#6a78b8', '#5c6aa8', '#7886c4'][(i + n * 2) % 3], x - 9, 0.7); c.dab(box(x - 38, 5, 10, 10), '#ffffff', 0.3); c.dab(box(x - 12, h - 13, 7, 7), P.night, 0.25); }
    if (i % 5 === 2) for (const x of [70, 180]) c.at(x, h / 2, 1, () => { for (const [a, b] of [[-3, -3], [-2, -3], [1, -3], [2, -3], [-3, -2], [-2, -2], [-1, -2], [0, -2], [1, -2], [2, -2], [-3, -1], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1]]) c.dab(box(a * 5, b * 5 + 4, 5.2, 5.2), P.pink); });
  }),
  15: (c, H) => { // two bare canvases, somebody already at work on them
    c.put(box(-20, -20, EDGE + 14, H + 40), '#a87850', undefined, 1.4); c.put(box(-20, -20, EDGE - 6, H + 40), P.cream, undefined, 0.8);
    const cols = [P.coral, P.sky, P.lemon, P.mint, P.violet];
    for (let y = 40, i = 0; y < H + 60; y += 118, i++) { const col = cols[i % 5]; c.line(new Path2D(`M-20 ${y + 30}Q80 ${y - 44} 150 ${y + 8}T270 ${y - 14}`), col, 40, 0.9); c.line(new Path2D(`M-20 ${y + 22}Q80 ${y - 52} 150 ${y}T262 ${y - 20}`), '#ffffff', 4, 0.4); for (const [x, q, r] of [[210, 40, 13], [236, 60, 7], [60, 46, 9]]) c.dab(disc(x, y + q, r), cols[(i + 2) % 5], 0.9); }
  },
  16: rows(56, () => 0, (c, w, i, h) => { // the diner's chequered doors
    for (let x = w, n = 0; x > 0; x -= 56, n++) c.put(box(x - 56, 0, 56, h, 0), (i + n) % 2 ? P.cream : '#4a9a9c', undefined, 0.2);
    c.put(box(w - 12, 0, 18, h, 0), P.coral, w, 0.6); c.dab(box(w - 8, 0, 4, h), '#ffffff', 0.4);
    if (i % 5 === 2) c.at(150, h / 2, 1, () => { c.put(disc(0, 0, 58), '#c8d4e4', undefined, 1); c.put(disc(0, 0, 49), '#a8dce8', undefined, 0.3); c.put(disc(0, 0, 32), P.cream, undefined, 0.3); c.put(disc(4, 0, 21, 18), '#ffffff', undefined, 0.5); c.put(disc(6, -2, 9), P.lemon, undefined, 0.3); });
  }),
  17: (c, H) => { // a great book shutting
    c.put(box(-20, -20, EDGE + 22, H + 40, 8), '#7a4468', EDGE, 1.6); c.put(box(-20, 14, EDGE + 4, H - 28), P.brass, undefined, 0.5); c.put(box(-20, 22, EDGE - 4, H - 44), '#8a5078', undefined, 0.4);
    for (let y = 130; y < H; y += 250) c.at(150, y, 1, () => { c.line(reg(4, 92), P.brass, 5); c.line(reg(4, 74), P.brass, 2.4); c.put(petals(8, 40), P.brass, undefined, 0.6); c.put(disc(0, 0, 15), P.cream, undefined, 0.4); });
    for (const y of [40, H - 40]) c.put(poly(EDGE - 62, y - 20, EDGE + 2, y - 20, EDGE + 2, y + 44, EDGE - 18, y + 24), P.lemon, undefined, 0.7);
  },
  18: rows(104, (i) => [0, -10][i % 2], (c, w, i, h) => { // a wall of speakers
    for (let x = w, n = 0; x > 0; x -= 104, n++) c.at(x - 52, h / 2, 1, () => { c.put(box(-51, -51, 102, 102, 6), ['#3c3468', '#463c78'][(i + n) % 2], undefined, 1); c.put(disc(0, 0, 40), '#241a48', undefined, 0.3); c.line(disc(0, 0, 38), [P.pink, P.sky, P.lemon][(i + n) % 3], 3.4); c.put(disc(0, 0, 24), '#5a4e94', undefined, 0.5); c.put(disc(0, 0, 11), P.grey, 2, 0.4); for (const a of [-44, 44]) for (const b of [-44, 44]) c.dab(disc(a, b, 3), P.cream, 0.8); });
  }),
  19: (c, H) => { // wrapping paper from every party of the year, tied with ribbon
    c.put(box(-20, -20, EDGE + 22, H + 40), '#3f8a78', EDGE, 1.4);
    for (let y = 30, i = 0; y < H + 40; y += 74, i++) for (let x = 24 + (i % 2) * 37, n = 0; x < EDGE - 50; x += 74, n++) c.at(x, y, 1, () => { const k = (i + n * 2) % 5; if (k === 0) c.put(reg(5, 15, 0, 0.5), P.lemon, undefined, 0.3); else if (k === 1) c.put(new Path2D('M0 14C-24-4-14-20 0-8C14-20 24-4 0 14Z'), P.pink, undefined, 0.3); else if (k === 2) { c.put(disc(0, 2, 15, 12), P.orange, undefined, 0.3); c.dab(box(-2, -15, 4, 6), P.cream); } else if (k === 3) c.put(disc(0, 0, 11, 15), P.sky, undefined, 0.3); else c.put(petals(6, 13), P.cream, undefined, 0.3); });
    c.put(box(EDGE - 26, -20, 34, H + 40), P.coral, EDGE, 0.9); c.dab(box(EDGE - 19, -20, 6, H + 40), '#ffffff', 0.35);
    for (const y of [H * 0.24, H * 0.76]) c.put(new Path2D(`M${EDGE} ${y}C${EDGE - 34} ${y - 62} ${EDGE - 104} ${y - 44} ${EDGE - 88} ${y}C${EDGE - 104} ${y + 44} ${EDGE - 34} ${y + 62} ${EDGE} ${y}Z`), P.coral, undefined, 1);
  },
};
let kept = { key: '', img: null as HTMLCanvasElement | null };
function panel(look: number, loop: number, H: number, k: number) {
  const key = `${look}.${loop}.${H}.${k}`;
  if (kept.key === key) return kept.img!;
  // It is only up for a moment, so full sharpness would be wasted time.
  const q = Math.min(k, 1.5), img = Object.assign(document.createElement('canvas'), { width: Math.ceil(WIDE * q), height: Math.ceil(H * q) }), g = img.getContext('2d')!;
  g.scale(q, q);
  g.lineJoin = g.lineCap = 'round';
  PANELS[look](new Cut(g, q, seeded(look + 40), turning(look, loop)), H);
  kept = { key, img };
  return img;
}
/** Paints the scenery ahead of time, while the alarm is still sounding. */
export const rehearse = (look: number, loop: number, H: number, k: number) => void panel(look, loop, H, k);

// --- what flies about while it opens -------------------------------------------------------
type Mote = (c: Cut, i: number, t: number) => void;
const puffAt = (col: string): Mote => (c, i, t) => { c.g.globalAlpha *= 0.92; c.put(puffs(0.8 + (i % 4) * 0.28 + t * 0.3), col, undefined, 0.8, false); };
const PUFF = new Map<string, Mote>();
const smoke = (col: string) => PUFF.get(col) ?? (PUFF.set(col, puffAt(col)), PUFF.get(col)!);
/** `rise` is upward speed, `n` how many; smoke hugs the ground and billows. */
const MOTES: Record<number, { n: number; rise: number; draw: Mote }> = {
  0: { n: 26, rise: -190, draw: (c, i) => c.put([reg(3, 11), box(-8, -8, 16, 16, 2), disc(0, 0, 8), reg(5, 12, 0, 0.5)][i % 4], [P.coral, P.sky, P.lemon, P.mint][(i * 3) % 4], undefined, 0.5) },
  10: { n: 13, rise: 60, draw: smoke('#e8c090') },
  11: { n: 14, rise: 120, draw: smoke('#d8d8ec') },
  12: { n: 20, rise: 90, draw: smoke('#e8e6f0') },
  13: { n: 24, rise: -110, draw: (c, i) => c.put(reg(5, 9 + (i % 3) * 4, 0, 0.45), i % 2 ? P.lemon : P.cream, 2, 0.5) },
  3: { n: 22, rise: 150, draw: (c, i) => { c.put(disc(0, 0, 9 + (i % 3) * 5), '#bfe4f4', undefined, 0.4); c.dab(disc(-3, -4, 3), '#ffffff', 0.9); } },
  1: { n: 20, rise: -120, draw: (c, i) => { const col = [P.coral, P.lemon, P.sky, P.pink][i % 4]; c.put(poly(-15, 0, 0, -11, 15, 0, 0, 5), col, undefined, 0.5); c.dab(poly(-15, 0, 0, -11, 0, 5), '#ffffff', 0.35); } },
  4: { n: 28, rise: -170, draw: (c, i) => c.put(box(-6, -4, 12, 8, 1), [P.lemon, P.coral, P.sky, P.pink][i % 4], undefined, 0.4) },
  2: { n: 22, rise: -150, draw: (c, i) => { const col = [P.pink, P.mint, P.lemon][i % 3]; c.put(poly(-19, -8, -8, 0, -19, 8), col); c.put(poly(19, -8, 8, 0, 19, 8), col); c.put(disc(0, 0, 10), col, 2, 0.5); } },
  5: { n: 28, rise: 210, draw: (c, i) => { const r = 7 + (i % 4) * 4; c.dab(disc(0, 0, r), '#d8f4f8', 0.5); c.line(disc(0, 0, r), '#ffffff', 2.4, 0.9); c.dab(disc(-r * 0.35, -r * 0.35, r * 0.24), '#ffffff'); } },
  6: { n: 26, rise: -100, draw: (c, i) => c.put(new Path2D('M0-11Q11-4 0 11Q-11-4 0-11Z'), [P.pink, P.cream, P.coral][i % 3], 1, 0.4) },
  7: { n: 32, rise: -130, draw: (c, i) => { const r = 6 + (i % 3) * 4; for (let k = 0; k < 3; k++) c.at(0, 0, 1, () => c.line(poly(-r, 0, r, 0), '#ffffff', 3), k * 1.047); } },
  8: { n: 26, rise: 160, draw: (c, i) => c.put(box(-7, -7, 14, 14), [P.mint, P.pink, P.lemon, P.sky][i % 4], undefined, 0.4) },
  9: { n: 22, rise: 100, draw: (c, i) => { const col = i % 2 ? P.lemon : P.cream; c.put(disc(-5, 8, 7, 5), col, undefined, 0.4); c.line(poly(1, 7, 1, -14, 11, -9), col, 3.4); } },
  14: { n: 26, rise: 170, draw: (c, i) => { c.put(box(-9, -9, 18, 18), [P.lemon, P.pink, P.mint][i % 3], undefined, 0.4); c.dab(box(-5, -5, 6, 6), '#ffffff', 0.6); } },
  15: { n: 24, rise: -140, draw: (c, i) => { const col = [P.coral, P.sky, P.lemon, P.mint, P.violet][i % 5]; c.put(new Path2D('M0-18C5-8 13-3 12 6C11 14 5 17 0 17C-5 17-11 14-12 6C-13-3-5-8 0-18Z'), col, undefined, 0.4); c.dab(disc(-4, 7, 3), '#ffffff', 0.7); } },
  16: { n: 13, rise: 110, draw: smoke('#eef2f4') },
  17: { n: 22, rise: 130, draw: (c, i) => { c.put(poly(-13, -16, 13, -13, 11, 16, -14, 13), P.cream, undefined, 0.5); for (let y = -8; y < 10; y += 6) c.dab(box(-8, y, 13 + (i % 3) * 2, 2), P.plum, 0.5); } },
  18: { n: 30, rise: -160, draw: (c, i) => (i % 3 ? c.put(box(-7, -4, 14, 8, 1), [P.lemon, P.sky, P.pink, P.mint][i % 4], undefined, 0.3) : c.put(reg(5, 13, 0, 0.5), P.lemon, 0, 0.5)) },
  19: { n: 28, rise: -135, draw: (c, i) => { if (i % 4 === 0) c.put(new Path2D('M0 12C-20-3-12-17 0-7C12-17 20-3 0 12Z'), P.pink, undefined, 0.4); else if (i % 4 === 1) for (let k = 0; k < 3; k++) c.at(0, 0, 1, () => c.line(poly(-10, 0, 10, 0), '#ffffff', 3), k * 1.047); else if (i % 4 === 2) c.put(disc(0, 0, 8, 11), P.sky, undefined, 0.4); else c.put(new Path2D('M0-9C9-14 13 10 0 10C-13 10-9-14 0-9Z'), P.orange, undefined, 0.4); } },
};
/** The scenery and everything it stirs up. Drawn over the fight and under the score. */
export function drawShow(g: G, s: Show, H: number, floor: number, side: boolean, k: number) {
  const b = beats(s), shut = glide(s.t / b.shut), open = glide((s.t - b.open) / (b.wide - b.open)), cover = b.reach * shut * (1 - open);
  if (s.still || s.t > b.wide + 1.4) return;
  if (cover > 0.002) {
    const img = panel(s.look, s.loop, H, k);
    // A little shake as the halves meet.
    const thud = s.full && !s.mini ? Math.max(0, 1 - Math.abs(s.t - b.shut) * 6) * 5 : 0;
    for (const m of [1, -1]) {
      g.save();
      if (m < 0) { g.translate(W, 0); g.scale(-1, 1); }
      g.drawImage(img, -WIDE + cover * WIDE + thud, 0, WIDE, H);
      g.restore();
    }
  }
  if (!s.full) return;
  const { n, rise, draw } = MOTES[s.look], from = s.mini ? 0.3 : b.open - 0.35, base = side ? floor : H, billow = Math.abs(rise) < 125 && [10, 11, 12, 16].includes(s.look);
  const c = new Cut(g, 0.001, Math.random, turning(s.look, s.loop));
  for (let i = 0; i < (s.mini ? n * 0.6 : n); i++) {
    const t = s.t - from - ((i * 7) % 11) * 0.05, life = 1.9 + (i % 5) * 0.14;
    if (t < 0 || t > life) continue;
    const u = (Math.sin(i * 91.7 + 3) * 997.3) % 1 * 0.5 + 0.5, out = i % 2 ? 1 : -1, x = billow ? W / 2 + out * (u * 210 + t * 95) : u * W + Math.sin(t * 3 + i) * 18;
    const y = billow ? base - 20 - t * rise * (0.4 + u * 0.9) : rise > 0 ? H * (0.6 + ((i * 7) % 10) * 0.045) - t * rise * (1 + u) : -30 + ((i * 7) % 10) * H * 0.05 - t * rise * (1 + u);
    g.save();
    g.translate(x, y);
    g.rotate(billow ? out * t * 0.12 : Math.sin(i + t * 2.4) * 1.1);
    g.globalAlpha = clamp(Math.min(t * 5, (life - t) * 1.7), 0, 1);
    draw(c, i, t);
    g.restore();
  }
  if (s.look === 13 || s.look === 12 || s.look === 18) beams(g, s, b.open, H);
}
/** Searchlights for Hollywood and the festival, headlamps for Detroit. */
function beams(g: G, s: Show, from: number, H: number) {
  const t = s.t - from + 0.2, a = clamp(Math.min(t * 3, (2.1 - t) * 1.6), 0, 1);
  if (a <= 0) return;
  g.save();
  g.globalAlpha = a * 0.3;
  g.fillStyle = '#fff2c0';
  for (const m of [-1, 1]) {
    g.save();
    if (s.look !== 12) { g.translate(W / 2 + m * 230, H); g.rotate(m * (-0.32 + Math.sin(t * 2.6) * 0.3)); g.fill(poly(-12, 0, 12, 0, 88, -H * 1.1, -88, -H * 1.1)); }
    else { g.translate(W / 2 + m * 34, 150); g.rotate(m * -0.09); g.fill(poly(-11, 0, 11, 0, 78, H, -78, H)); }
    g.restore();
  }
  g.restore();
}

// --- the name card ------------------------------------------------------------------------
export interface Bar { x: number; y: number; w: number; h: number; size: number }
/** Centre stage first, then down into the corner where the health bar lives. */
export function drawBill(g: G, s: Show, H: number, side: boolean, bar: Bar, icon: (g: G) => void) {
  const b = beats(s);
  if (s.t >= b.land) return;
  const enter = s.still ? 1 : clamp((s.t - b.shut * 0.7) / 0.28, 0, 1), k = s.still ? 0 : glide((s.t - b.go) / (b.land - b.go));
  if (enter <= 0) return;
  const big = s.full ? 1 : 0.82, name = s.name, wide = Math.min(W - 44, Math.max(330, textWidth(name, 36) + 90) * big), tall = 148 * big;
  const from = { x: W / 2, y: H * (side ? 0.3 : 0.52), w: wide, h: tall }, to = { x: bar.x + bar.w / 2, y: bar.y + bar.h / 2, w: bar.w, h: bar.h };
  const at = (p: 'x' | 'y' | 'w' | 'h') => from[p] + (to[p] - from[p]) * k, w = at('w'), h = at('h');
  // It swings a little on the way, like something thrown and caught.
  const pop = enter < 1 ? 0.5 + 0.62 * Math.sin(enter * 1.9) : 1;
  g.save();
  g.globalAlpha = Math.min(1, enter * 2);
  g.translate(at('x') + Math.sin(k * Math.PI) * -26, at('y'));
  g.rotate(-0.025 * (1 - k) - Math.sin(k * Math.PI) * 0.07);
  g.scale(pop, pop);
  if (s.full && k < 1) {
    // Rosettes either side, like a prize-fight poster.
    g.save();
    g.globalAlpha *= 1 - k;
    for (const m of [-1, 1]) { g.save(); g.translate(m * (w / 2 - 4), -h / 2 + 8); g.rotate(m * 0.2 + s.t * m * 0.4); for (const [r, col] of [[30, '#1a0e3c'], [27, C.tangerine], [18, '#fff0d8']] as const) { g.fillStyle = col; g.fill(reg(12, r, 0, 0.78)); } g.restore(); }
    g.restore();
  }
  placard(g, w, h, '#2b1c5e', k < 0.5 ? C.lemon : '#fff0d8');
  g.save();
  g.globalAlpha *= clamp(1 - k * 3, 0, 1);
  text(g, s.mini ? 'MID-BOSS' : 'BOSS', 0, -h / 2 + 22 * big, 15, C.lemon, { align: 'center', edge: 'none', weight: 1.3 });
  g.translate(0, h / 2 - 24 * big);
  icon(g);
  g.restore();
  const most = Math.min(36 * big, (36 * (wide - 60)) / textWidth(name, 36)), size = most + (bar.size - most) * k, tw = textWidth(name, size);
  // From the middle of the big card to the top left of the small one.
  text(g, name, -tw / 2 + (-w / 2 + 14 + tw / 2) * k, -size / 2 + 2 + (-h / 2 + 10 + size / 2 - 2) * k, size, C.white, { edge: 'none', weight: 1.3 });
  g.restore();
}
/** A string of paper bunting for the bottom of the big card. */
export function pennants(g: G, w: number, t: number) {
  const n = 9, cols = [C.tangerine, C.mint, C.lemon, '#8fb8ff', '#f39ac6'];
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (w / n);
    g.fillStyle = cols[i % cols.length];
    g.save();
    g.translate(x, -4 + Math.abs(i - 4) * -1);
    g.rotate(Math.sin(t * 4 + i) * 0.12);
    g.fill(poly(-8, 0, 8, 0, 0, 13));
    g.restore();
  }
}
export const ringAround = (g: G, x: number, y: number, w: number, h: number, k: number) => {
  // The bar's "here I am": an outline that grows away from it and fades.
  const by = 4 + (1 - k) * 22;
  g.save();
  for (const [col, lw] of [['#1c0626', 9], [C.lemon, 5]] as const) {
    g.globalAlpha = k;
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.beginPath();
    g.roundRect(x - by, y - by, w + by * 2, h + by * 2, 10 + by);
    g.stroke();
  }
  g.restore();
};

