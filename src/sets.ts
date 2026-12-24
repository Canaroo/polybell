import { TAU, poly, reg, type G } from './draw';
import { CARD as P, Cut, box, bunting, cog, disc, dome, hung, lamp, peg, petals, tent, tree } from './paper';

/** Toy-theatre sets for the sideways stages: a sky, flats at several distances, and a floor. */
export const TILE = 900;
/** `x` runs along the layer; `y` is measured from the floor line (or from the top, for hanging layers). */
export interface Live {
  x: number; y: number; reach: number; haze?: string; far?: number;
  draw(c: Cut): void;
  move(g: G, t: number): void;
}
interface Flat { h: number; speed: number; haze: string; far: number; drop?: number; top?: boolean; draw(c: Cut): void; live?: Live[] }
interface Stage { sky: string[]; soil: string;
  /** Colour of the drifting clouds; none where there is no sky. */
  cloud: string; heaven(c: Cut, H: number): void; layers: Flat[] }

/** Draws a thing twice where needed, so the layer repeats without a seam. */
function wrap(c: Cut, x: number, reach: number, fn: () => void) {
  for (const at of [x, x - TILE, x + TILE]) if (at + reach > 0 && at - reach < TILE) c.at(at, 0, 1, fn);
}
/** A rolling skyline made of whole waves, so both ends meet. */
function hill(c: Cut, h: number, base: number, waves: [n: number, size: number, shift: number][], col: string) {
  const p = new Path2D();
  p.moveTo(-20, h + 20);
  for (let x = -20; x <= TILE + 20; x += 10) p.lineTo(x, base - waves.reduce((s, [n, size, by]) => s + Math.sin((x / TILE) * n * TAU + by) * size, 0));
  p.lineTo(TILE + 20, h + 20);
  p.closePath();
  c.put(p, col);
}
/** A row of overlapping scallops, for waves and frills. */
function scallops(c: Cut, y: number, n: number, col: string, h: number, up = true) {
  const p = new Path2D(), w = TILE / n;
  p.moveTo(-w, y + (up ? h : -h));
  p.lineTo(-w, y);
  for (let i = -1; i <= n; i++) p.ellipse((i + 0.5) * w, y, w / 2, w * 0.3, 0, Math.PI, up ? TAU : 0, !up);
  p.lineTo(TILE + w, y + (up ? h : -h));
  p.closePath();
  c.put(p, col);
}
const spots = (c: Cut, n: number, H: number, col = P.cream) => {
  for (let i = 0; i < n; i++) c.dab(i % 7 ? disc(c.num(0, 600), c.num(0, H), c.num(0.7, 2)) : reg(4, c.num(4, 7), 0, 0.35), col, c.num(0.35, 0.95));
};
const stars = (c: Cut, n: number, H: number) => {
  spots(c, n, H);
  for (let i = 0; i < 10; i++) c.at(c.num(0, 600), c.num(60, H), 1, () => c.dab(reg(4, c.num(5, 9), 0, 0.28), P.cream));
};
/** The strip you bomb: a bright lip, then whatever the stage is standing on. */
function floor(speed: number, lip: string, under: (c: Cut) => void): Flat {
  return {
    h: 110, speed, haze: '#000000', far: 0, drop: 0,
    draw(c) {
      under(c);
      c.put(box(-20, -8, TILE + 40, 18, 4), lip, undefined, 0.8);
      c.dab(box(-20, 6, TILE + 40, 4), '#1c0c40', 0.16);
    },
  };
}
const planks = (a: string, b: string) => (c: Cut) => {
  for (let i = -1; i < 21; i++) c.dab(poly(i * 45, 0, i * 45 + 45, 0, i * 45 + 14, 110, i * 45 - 31, 110), i % 2 ? a : b);
  for (let i = -1; i < 21; i++) c.line(poly(i * 45, 0, i * 45 - 31, 110), '#1c0c40', 1.5, 0.25);
};
const spin = (rate: number) => (g: G, t: number) => g.rotate(t * rate);
const bob = (size: number, rate: number, tilt = 0) => (g: G, t: number) => {
  g.translate(0, Math.sin(t * rate) * size);
  g.rotate(Math.sin(t * rate + 1) * tilt);
};
const swing = (size: number, rate: number, by = 0) => (g: G, t: number) => g.rotate(Math.sin(t * rate + by) * size);

function boat(c: Cut, sail: string, hull: string) {
  c.put(poly(-3, 6, 3, 6, 2, -84, -2, -84), P.brown);
  c.put(poly(-6, -6, -6, -78, -44, -6), sail, undefined, 0.7);
  c.put(poly(6, -6, 6, -66, 34, -6), P.cream, undefined, 0.7);
  c.dab(poly(-6, -24, -6, -40, -26, -24), P.cream, 0.7);
  c.put(poly(0, -84, 0, -98, 18, -91), P.coral, undefined, 0.5);
  c.put(poly(-46, 2, 46, 2, 30, 26, -32, 26), hull);
  c.dab(poly(-45, 5, 45, 5, 42, 11, -41, 11), P.cream, 0.8);
  for (const x of [-20, 0, 20]) c.dab(disc(x, 17, 3), P.cream);
}
const bay: Stage = {
  sky: ['#3f62b8', '#7d7fd0', '#e59ab0', '#ffc58f'], soil: '#4a3f86', cloud: '#e9c8dc',
  heaven(c, H) {
    c.at(420, H - 330, 1, () => {
      for (let i = 0; i < 16; i++) if (i % 2) c.dab(poly(0, 0, Math.cos((i / 16) * TAU) * 2200, Math.sin((i / 16) * TAU) * 2200, Math.cos(((i + 1) / 16) * TAU) * 2200, Math.sin(((i + 1) / 16) * TAU) * 2200), '#fff0d8', 0.07);
      c.put(disc(0, 0, 104), '#ffb27a');
      c.put(disc(0, 0, 82), '#ffc98a', undefined, 0.6);
      c.put(disc(0, 0, 58), '#ffe0a0', undefined, 0.6);
    });
  },
  layers: [
    {
      h: 250, speed: 0.06, haze: '#b58ac8', far: 0, top: true,
      draw(c) {
        for (const [x, l, col] of [[80, 90, P.lemon], [330, 150, P.pink], [560, 70, P.cream], [760, 130, P.mint]] as const) {
          wrap(c, x, 40, () => hung(c, 0, l, () => { c.put(reg(5, 17, 0, 0.5), col); c.dab(reg(5, 8, 0, 0.5), '#ffffff', 0.4); }));
        }
      },
    },
    {
      h: 460, speed: 0.12, haze: '#c08ac8', far: 0.42,
      draw(c) {
        for (const x of [150, 740]) wrap(c, x, 180, () => { // paper rainbows
          for (const [i, col] of [P.coral, P.orange, P.lemon, P.mint, P.sky, P.violet].entries()) c.put(dome(0, 330, 172 - i * 17), col, undefined, 0.6);
          c.put(dome(0, 330, 70), '#d99ac4', undefined, 0);
        });
        c.g.translate(0, 120);
        hill(c, 340, 190, [[2, 34, 0], [5, 12, 1]], '#7a8ad8');
        for (const x of [60, 300, 520, 800]) wrap(c, x, 70, () => c.at(0, 205, 0.6, () => { for (let k = 0; k < 3; k++) c.put(box(-60 + k * 40, -50 - k * 22, 34, 140), [P.coral, P.cream, P.sky][k]); c.put(poly(12, -94, 37, -134, 62, -94), P.lemon); }));
        hill(c, 340, 250, [[3, 18, 2]], '#6f7fd0');
        scallops(c, 296, 14, '#5f86cc', 60);
      },
    },
    {
      h: 300, speed: 0.32, haze: '#7060b8', far: 0.24,
      draw(c) {
        // A block castle and a lighthouse on their own little islands.
        wrap(c, 200, 160, () => {
          c.put(dome(0, 250, 130, false, 42), P.leaf);
          for (const [x, y, w, h, col] of [[-80, 130, 40, 100, P.coral], [-44, 160, 88, 70, P.lemon], [44, 108, 42, 122, P.sky]] as const) c.put(box(x, y, w, h), col, x + w * 0.6);
          for (const [x, y] of [[-80, 130], [-52, 130], [-44, 160], [-14, 160], [20, 160], [44, 108], [72, 108]]) c.put(box(x, y - 12, 13, 14), P.cream, undefined, 0.5);
          c.put(poly(-84, 118, -60, 70, -36, 118), P.violet, -60);
          c.put(poly(40, 96, 65, 44, 90, 96), P.pink, 65);
          c.put(dome(0, 230, 15), P.night);
          c.put(box(-15, 229, 30, 8), P.night, undefined, 0);
          for (const [x, y] of [[-66, 152], [58, 130], [58, 160]]) c.put(box(x, y, 12, 18, 6), P.night, undefined, 0);
          c.put(poly(65, 44, 65, 24, 88, 32), P.coral);
        });
        wrap(c, 640, 120, () => {
          c.put(dome(0, 252, 92, false, 36), P.brown);
          c.put(poly(-26, 226, 26, 226, 17, 84, -17, 84), P.cream, 4);
          for (const [y, w] of [[196, 24], [150, 21], [106, 18]]) c.dab(poly(-w - 1, y, w + 1, y, w - 1, y - 22, -w + 1, y - 22), P.coral);
          c.put(box(-24, 74, 48, 12, 3), P.plum);
          c.put(box(-14, 48, 28, 27), P.lemon);
          c.put(poly(-20, 50, 0, 26, 20, 50), P.coral, 0);
          tree(c, 54, 236, 0.7, P.leaf);
        });
        scallops(c, 248, 12, '#4f8fd4', 70);
        scallops(c, 272, 16, '#477fc8', 70);
      },
      live: [
        { x: 420, y: -56, reach: 110, draw: (c) => boat(c, P.pink, P.violet), move: bob(4, 1.5, 0.07) },
        { x: 860, y: -50, reach: 110, draw: (c) => boat(c, P.lemon, P.coral), move: bob(5, 1.2, 0.08) },
      ],
    },
    {
      h: 170, speed: 0.62, haze: '#3f3486', far: 0.08,
      draw(c) {
        scallops(c, 120, 11, '#3f72bc', 60);
        for (let i = 0; i < 6; i++) {
          wrap(c, 60 + i * 150, 70, () => {
            if (i % 3 === 0) { // crates and a beach ball
              c.put(box(-46, 112, 44, 44, 3), P.orange, -20);
              c.line(poly(-42, 116, -6, 152), P.brown, 4);
              c.put(box(-36, 78, 32, 32, 3), P.lemon, -18);
              c.at(32, 134, 1, () => { c.put(disc(0, 0, 23), P.cream); for (let k = 0; k < 3; k++) c.dab(poly(0, 0, Math.cos(k * 2.09) * 24, Math.sin(k * 2.09) * 24, Math.cos(k * 2.09 + 1) * 24, Math.sin(k * 2.09 + 1) * 24), [P.coral, P.sky, P.mint][k]); });
            } else if (i % 3 === 1) { // bucket and spade
              c.put(poly(-26, 104, 22, 104, 14, 158, -18, 158), P.coral, 2);
              c.dab(box(-25, 112, 46, 8), P.lemon);
              c.put(dome(-2, 105, 22, false, 14), P.lemon);
              c.put(poly(38, 158, 44, 158, 44, 92, 38, 92), P.sky);
              c.put(box(29, 78, 24, 26, 8), P.sky);
            } else { // mooring posts
              for (const x of [-40, 40]) { c.put(box(x - 8, 88, 16, 74, 3), P.brown, x + 1); c.put(box(x - 11, 82, 22, 10, 4), P.cream); }
              const rope = new Path2D(); rope.moveTo(-40, 104); rope.quadraticCurveTo(0, 146, 40, 104); c.line(rope, P.cream, 4);
            }
          });
        }
        scallops(c, 158, 18, '#5a4a9a', 40);
      },
    },
    floor(1, '#ffd79a', planks('#c98a6a', '#b87a62')),
  ],
};

const WHEEL = 150;
const carnival: Stage = {
  sky: ['#2b2470', '#6a4aa8', '#c77ab0', '#f7a894'], soil: '#3a2a74', cloud: '#c79ad0',
  heaven(c, H) {
    stars(c, 90, H * 0.6);
    c.at(440, H - 640, 1, () => {
      for (const [r, a] of [[150, 0.07], [112, 0.1], [84, 0.15]]) c.dab(disc(0, 0, r), P.lemon, a);
      c.put(disc(0, 0, 62), '#ffe2a8');
      for (const [x, y, r] of [[-20, -20, 13], [20, 15, 9], [-5, 27, 6], [27, -23, 6]]) c.dab(disc(x, y, r), '#eebd84');
    });
  },
  layers: [
    {
      h: 260, speed: 0.06, haze: '#7a63b8', far: 0.1, top: true,
      draw(c) {
        for (let i = 0; i < 3; i++) bunting(c, i * 300, i * 300 + 300, 10 + (i % 2) * 14, 62, [P.pink, P.lemon, P.sky, P.mint]);
        for (const [x, l] of [[150, 150], [620, 190]] as const) wrap(c, x, 40, () => hung(c, 0, l, () => { c.put(disc(0, 0, 20, 26), P.coral, 4); c.put(box(-9, -30, 18, 6), P.lemon, undefined, 0.5); c.put(box(-9, 24, 18, 6), P.lemon, undefined, 0.5); c.dab(disc(0, 0, 7, 25), P.lemon, 0.5); }));
      },
    },
    {
      h: 420, speed: 0.12, haze: '#8f6cc0', far: 0.5,
      draw(c) {
        hill(c, 420, 200, [[2, 30, 1], [5, 10, 0]], '#7a5fc0');
        const y = (x: number) => 118 - Math.sin((x / TILE) * TAU * 3) * 58 - Math.sin((x / TILE) * TAU * 7) * 16, rail = new Path2D(), legs = new Path2D();
        for (let x = -10; x <= TILE + 10; x += 6) rail.lineTo(x, y(x));
        for (let x = 0; x < TILE; x += 25) { legs.moveTo(x, y(x)); legs.lineTo(x, 400); legs.moveTo(x, y(x) + 34); legs.lineTo(x + 25, y(x + 25) + 80); }
        c.g.strokeStyle = c.ink(P.orange); c.g.lineWidth = 2.4; c.g.stroke(legs);
        c.line(rail, P.coral, 8);
        for (let x = 10; x < TILE; x += 22) c.bulb(x, y(x) - 8, 1.9);
        for (let i = 0; i < 8; i++) wrap(c, 50 + i * 113, 70, () => tent(c, 0, 330 + (i % 3) * 9, 0.62 + (i % 2) * 0.16, [P.pink, P.sky, P.lemon, P.orange][i % 4], P.cream));
        hill(c, 420, 340, [[3, 14, 2]], '#6a50b0');
        for (let i = 0; i < 9; i++) wrap(c, 20 + i * 100, 40, () => tree(c, 0, 366, 0.9 + (i % 3) * 0.15, i % 2 ? P.leaf : '#6a9ad8'));
      },
    },
    {
      h: 330, speed: 0.34, haze: '#5b479c', far: 0.22,
      draw(c) {
        wrap(c, 240, 150, () => {
          c.put(poly(-6, 60, 4, 60, -76, 330, -92, 330), P.violet);
          c.put(poly(6, 60, -4, 60, 76, 330, 92, 330), P.violet);
        });
        wrap(c, 520, 120, () => tent(c, 0, 296, 1.25, P.sky, P.cream));
        wrap(c, 690, 100, () => tent(c, 0, 300, 0.92, P.orange, P.cream));
        // Helter-skelter
        wrap(c, 850, 70, () => {
          c.put(poly(-34, 300, 34, 300, 20, 110, -20, 110), P.mint, 4);
          for (let k = 0; k < 5; k++) c.put(poly(-38 + k * 3, 280 - k * 38, 38 - k * 3, 262 - k * 38, 38 - k * 3, 274 - k * 38, -38 + k * 3, 292 - k * 38), P.coral, undefined, 0.6);
          c.put(poly(-30, 112, 0, 58, 30, 112), P.lemon, 0);
          c.put(poly(0, 60, 0, 38, 20, 48), P.pink);
        });
        hill(c, 330, 298, [[4, 7, 0]], '#4c3a90');
      },
      live: [
        {
          x: 240, y: -270, reach: WHEEL + 20, move: spin(0.22),
          draw(c) {
            for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; c.line(poly(0, 0, Math.cos(a) * WHEEL, Math.sin(a) * WHEEL), P.violet, 3); }
            for (const [r, w] of [[WHEEL, 9], [WHEEL * 0.82, 5], [WHEEL * 0.42, 4]]) c.line(disc(0, 0, r), P.pink, w);
            for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; c.bulb(Math.cos(a) * WHEEL, Math.sin(a) * WHEEL, 2.4, i % 3 ? P.lemon : P.sky); }
            c.put(reg(10, 30, 0, 0.55), P.lemon);
            c.put(disc(0, 0, 12), P.coral);
          },
        },
        ...Array.from({ length: 8 }, (_, i): Live => ({
          x: 240, y: -270, reach: 30,
          draw(c) {
            const col = [P.sky, P.lemon, P.mint, P.orange][i % 4];
            c.put(dome(0, 8, 17, true), col, 2);
            c.put(poly(-20, -6, 20, -6, 0, -22), col, 2);
            c.line(poly(-15, 8, -15, -6), P.cream, 1.6);
            c.line(poly(15, 8, 15, -6), P.cream, 1.6);
          },
          move: (g, t) => { const a = t * 0.22 + (i / 8) * TAU; g.translate(Math.cos(a) * WHEEL, Math.sin(a) * WHEEL + 14); },
        })),
      ],
    },
    {
      h: 170, speed: 0.62, haze: '#3d2f7c', far: 0.08,
      draw(c) {
        for (const [x, a] of [[90, P.pink], [390, P.lemon], [690, P.mint]] as const) wrap(c, x, 70, () => {
          c.put(box(-54, 104, 108, 52), '#9a6ad0', 14);
          c.put(box(-50, 66, 6, 40), P.cream); c.put(box(44, 66, 6, 40), P.cream);
          for (let i = 0; i < 5; i++) c.put(disc(-34 + i * 17, 94, 8), [P.coral, P.sky, P.lemon, P.pink, P.mint][i], undefined, 0.5);
          for (let i = 0; i < 6; i++) { c.put(box(-60 + i * 20, 42, 20, 24), i % 2 ? P.cream : a, undefined, 0.4); c.put(dome(-50 + i * 20, 66, 10, true), i % 2 ? P.cream : a, undefined, 0.4); }
          for (let i = 0; i < 6; i++) c.bulb(-45 + i * 18, 112, 2.6);
        });
        for (const x of [200, 300, 500, 600, 800]) wrap(c, x, 50, () => lamp(c, 0, 158, x % 200 ? 104 : 126));
        for (let i = 0; i < 26; i++) { const x = c.num(0, TILE), h = c.num(18, 28); wrap(c, x, 12, () => peg(c, 0, 160, h)); }
        c.put(box(-20, 156, TILE + 40, 30), '#3a2a74');
      },
    },
    floor(1, '#ffd98a', (c) => {
      planks('#a45aa8', '#6f4fb0')(c);
      for (let i = 0; i < 30; i++) c.bulb(15 + i * 30, 24, 3.2, i % 2 ? P.lemon : P.sky);
    }),
  ],
};

const coral = (c: Cut, kind: number, tall: number, col: string) => {
  if (kind === 0) { // tube sponge
    for (const [x, k] of [[-22, 0.62], [22, 0.78], [0, 1]]) { c.put(box(x - 12, -tall * k, 24, tall * k + 20, 12), col, x + 3); c.dab(disc(x, -tall * k + 9, 7, 4.5), P.night, 0.75); }
  } else if (kind === 1) { // fan
    for (let k = -3; k <= 3; k++) c.at(0, 10, 1, () => c.put(box(-7, -tall * (1 - Math.abs(k) * 0.08), 14, tall, 7), col, undefined, 0.6), k * 0.23);
  } else if (kind === 2) { // brain
    c.put(dome(0, 12, tall * 0.55, false, tall * 0.48), col, 8);
    for (let k = 1; k < 4; k++) c.line(dome(0, 12, tall * 0.135 * k, false, tall * 0.12 * k), P.cream, 3, 0.45);
  } else { // branching
    const b = (x: number, y: number, a: number, l: number, w: number) => {
      const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l;
      c.line(poly(x, y, X, Y), col, w);
      c.dab(disc(X, Y, w * 0.72), P.cream, 0.7);
      if (l > 18) { b(X, Y, a - 0.5, l * 0.68, w * 0.74); b(X, Y, a + 0.45, l * 0.7, w * 0.74); }
    };
    b(0, 12, -Math.PI / 2, tall * 0.42, 12);
  }
};
const weed = (col: string): Pick<Live, 'reach' | 'draw'> => ({
  reach: 120,
  draw(c) {
    for (const [x, h] of [[-15, 78], [0, 108], [15, 64]]) {
      const p = new Path2D(); p.moveTo(x - 7, 6);
      for (let y = 0; y <= h; y += 6) p.lineTo(x - 6 + Math.sin(y * 0.1 + x) * 6, -y);
      for (let y = h; y >= 0; y -= 6) p.lineTo(x + 6 + Math.sin(y * 0.1 + x) * 6, -y);
      c.put(p, col, undefined, 0.6);
    }
  },
});
const bubbles = (x: number, y: number, r: number, by: number): Live => ({
  x, y, reach: 40,
  draw(c) { c.dab(disc(0, 0, r), '#ffffff', 0.2); c.line(disc(0, 0, r), P.cream, 2, 0.8); c.dab(disc(-r * 0.35, -r * 0.35, r * 0.22), '#ffffff', 0.95); },
  move: (g, t) => { const k = (t * 0.09 + by) % 1; g.translate(Math.sin(t * 1.7 + by * 9) * 12, -k * 620); g.globalAlpha = Math.min(1, k * 8, (1 - k) * 5); },
});
const reef: Stage = {
  sky: ['#3a86c8', '#2f9ac0', '#34a8ae', '#5cc0a4'], soil: '#2a5f86', cloud: '',
  heaven(c, H) {
    for (let i = 0; i < 7; i++) { const x = i * 105 - 20; c.dab(poly(x, -20, x + 56, -20, x - 30, H, x - 150, H), '#ffffff', 0.09); }
    for (let i = 0; i < 40; i++) c.dab(disc(c.num(0, 600), c.num(0, H), c.num(1, 3)), '#ffffff', 0.35);
  },
  layers: [
    {
      h: 400, speed: 0.06, haze: '#4fb0cc', far: 0.12, top: true,
      draw(c) {
        wrap(c, 640, 40, () => { // the plug on its chain
          for (let k = 0; k < 15; k++) c.put(disc(Math.sin(k * 0.5) * 7, 30 + k * 20, 7), P.grey, undefined, 0.4);
          c.put(poly(-26, 326, 26, 326, 19, 356, -19, 356), P.coral, 0);
          c.put(box(-30, 318, 60, 12, 5), P.night);
        });
        // Suds and a waterline overhead, with things floating in it.
        scallops(c, 18, 12, '#cfeef4', 60, false);
        for (let i = 0; i < 26; i++) { const x = c.num(0, TILE), y = c.num(0, 34), r = c.num(8, 22); wrap(c, x, 30, () => c.put(disc(0, y, r), i % 3 ? '#e4f6fa' : '#c6e6f4', undefined, 0.5)); }
        for (const [x, l, col] of [[210, 150, P.pink], [480, 110, P.lemon], [800, 170, P.coral]] as const) wrap(c, x, 50, () => hung(c, 0, l, () => { if (l === 110) { c.put(dome(0, 8, 22), col); for (let k = -2; k <= 2; k++) c.line(poly(0, 8, k * 9, -11 + Math.abs(k) * 4), P.cream, 2, 0.6); } else c.put(reg(5, 20, 0, 0.55), col); }));
      },
    },
    {
      h: 480, speed: 0.12, haze: '#3f9ec0', far: 0.56,
      draw(c) {
        // Bathroom tiles and the taps.
        for (let y = 0; y < 3; y++) for (let x = 0; x < 12; x++) c.dab(box(x * 75 + 3, 40 + y * 75, 69, 69, 8), (x + y) % 2 ? '#6fb8e0' : '#8fd0e8', 0.4);
        wrap(c, 230, 130, () => {
          for (const x of [-74, 74]) { c.put(box(x - 9, 150, 18, 60, 4), P.grey, x + 2); c.at(x, 140, 1, () => { c.put(petals(4, 25), x < 0 ? P.coral : P.sky); c.put(disc(0, 0, 9), P.cream); }); }
          c.put(box(-26, 120, 52, 110, 14), P.grey, 6);
          c.put(box(-26, 118, 110, 40, 18), P.grey);
          c.put(box(56, 128, 30, 60, 8), P.grey, 74);
        });
        hill(c, 480, 350, [[2, 30, 1], [6, 9, 0]], '#3a8fb8');
        for (let i = 0; i < 9; i++) wrap(c, i * 100 + 30, 70, () => c.at(0, 372, 0.8, () => coral(c, i % 4, 80 + (i % 3) * 26, [P.pink, P.orange, P.lemon, P.violet][i % 4])));
        hill(c, 480, 400, [[3, 16, 2]], '#3582aa');
      },
    },
    {
      h: 290, speed: 0.34, haze: '#2f7ea6', far: 0.22,
      draw(c) {
        // A toy galleon at rest and a sandcastle arch.
        wrap(c, 200, 170, () => c.at(0, 236, 1, () => {
          c.put(box(-8, -190, 12, 190), P.brown, 0); c.put(box(54, -140, 9, 120), P.brown, 59);
          c.put(poly(-52, -168, 44, -172, 36, -108, -46, -100), P.cream, 6); c.put(poly(34, -126, 90, -128, 84, -82, 36, -78), P.cream);
          c.dab(disc(-4, -136, 13), P.night, 0.7);
          c.put(poly(-110, -56, 116, -34, 88, 30, -84, 30), P.brown);
          c.put(poly(-118, -86, -62, -80, -62, -50, -112, -56), P.orange);
          for (const x of [-70, -34, 2, 38, 72]) c.put(disc(x, -14 + x * 0.05, 9), P.lemon, undefined, 0.5);
        }, -0.09));
        for (let i = 0; i < 7; i++) wrap(c, 380 + i * 82, 80, () => c.at(0, 244, 1, () => coral(c, (i * 3 + 1) % 4, 88 + ((i * 37) % 50), [P.coral, P.violet, P.lemon, P.pink, P.mint, P.orange][i % 6])));
        hill(c, 290, 250, [[4, 9, 0], [7, 4, 1]], '#3f93a8');
      },
      live: [
        { x: 350, y: -52, ...weed(P.leaf), move: swing(0.12, 1.1) }, { x: 720, y: -52, ...weed(P.mint), move: swing(0.13, 0.9, 2) },
        bubbles(260, -60, 11, 0), bubbles(300, -60, 7, 0.4), bubbles(640, -60, 13, 0.7), bubbles(820, -60, 8, 0.2),
      ],
    },
    {
      h: 170, speed: 0.62, haze: '#1f5a86', far: 0.08,
      draw(c) {
        for (let i = 0; i < 8; i++) wrap(c, 40 + i * 113, 80, () => c.at(0, 148, 1, () => {
          if (i % 4 === 2) { // clam
            c.put(dome(0, 6, 34, false, 30), P.pink); for (let k = -2; k <= 2; k++) c.line(poly(0, 6, k * 14, -20 + Math.abs(k) * 5), P.cream, 2.5, 0.6);
            c.put(disc(0, 2, 8), P.cream); c.put(dome(0, 6, 34, true, 14), P.coral);
          } else if (i % 4 === 3) { // starfish on a rock
            c.put(dome(0, 12, 46, false, 38), '#5a78a8', 8); c.at(-6, -10, 1, () => { c.put(reg(5, 21, 0.3, 0.5), P.orange); c.dab(disc(-5, -2, 2.2), P.night); c.dab(disc(5, -2, 2.2), P.night); });
          } else coral(c, i % 4 ? 3 : 0, 74 + ((i * 29) % 40), [P.coral, P.lemon, P.violet, P.mint][(i >> 1) % 4]);
        }));
        hill(c, 170, 154, [[6, 5, 0]], '#e0b888');
      },
      live: [{ x: 100, y: -14, ...weed(P.leaf), move: swing(0.13, 1.3, 1) }, { x: 520, y: -14, ...weed(P.pine), move: swing(0.12, 1.2, 3) }],
    },
    floor(1, '#ffe0a8', (c) => {
      c.dab(box(-20, 0, TILE + 40, 110), '#d8a87c');
      for (let k = 0; k < 4; k++) { const p = new Path2D(); for (let x = -10; x <= TILE + 10; x += 10) p.lineTo(x, 28 + k * 22 + Math.sin((x / TILE) * TAU * (6 + k) + k) * 6); c.line(p, '#b8845f', 3, 0.6); }
      for (let i = 0; i < 40; i++) c.dab(i % 4 ? disc(c.num(0, TILE), c.num(18, 90), c.num(2, 5)) : disc(c.num(0, TILE), c.num(18, 90), 7, 4), c.pick(P.cream, P.coral, P.violet, '#b8845f'), 0.8);
    }),
  ],
};

/** A slab of cake with icing running down its sides. */
function cake(c: Cut, w: number, h: number, sponge: string, icing: string) {
  c.put(box(-w / 2, -h, w, h + 4, 8), sponge, w * 0.18);
  c.dab(box(-w / 2, -h * 0.42, w, 8), P.cream, 0.75);
  const p = new Path2D(), n = Math.max(3, Math.round(w / 26)), s = w / n;
  p.moveTo(-w / 2 - 5, -h - 9);
  p.lineTo(w / 2 + 5, -h - 9);
  for (let i = n; i > 0; i--) { const x = -w / 2 + i * s, d = 10 + ((i * 7) % 4) * 8; p.lineTo(x, -h + d); p.arc(x - s / 2, -h + d, s / 2, 0, Math.PI); }
  p.closePath();
  c.put(p, icing);
}
const cone = (c: Cut, s: number, col: string) => c.at(0, 0, s, () => {
  for (let k = 0; k < 4; k++) c.put(poly(-36 + k * 8, -k * 24, 36 - k * 8, -k * 24, 0, -46 - k * 24), col, 4, 0.7);
  for (let k = 0; k < 4; k++) for (let j = -1; j < 2; j++) c.dab(disc(j * (22 - k * 6), -5 - k * 24, 3), [P.coral, P.lemon, P.sky][(k + j + 1) % 3]);
  c.put(reg(5, 10, 0, 0.5), P.lemon);
});
const cane = (c: Cut, tall: number) => {
  const p = new Path2D(); p.moveTo(0, 6); p.lineTo(0, -tall); p.arc(18, -tall, 18, Math.PI, 0);
  c.line(p, '#1c0c40', 18, 0.25); c.line(p, P.cream, 15); c.line(p, P.coral, 15, 1, [10, 14]);
};
const peaks: Stage = {
  sky: ['#5a6cc8', '#8f8ee0', '#dba6dc', '#ffc9c0'], soil: '#7a5a9c', cloud: '#ece0f6',
  heaven(c, H) {
    c.at(150, H - 700, 1, () => { for (const [r, a] of [[130, 0.1], [96, 0.14]]) c.dab(disc(0, 0, r), P.cream, a); c.put(disc(0, 0, 62), P.pink); c.put(disc(0, 0, 46), '#ffd0e0', undefined, 0.5); for (let i = 0; i < 14; i++) c.at(Math.cos(i * 0.45 * TAU) * (14 + i * 2.2), Math.sin(i * 0.45 * TAU) * (14 + i * 2.2), 1, () => c.dab(box(-5, -1.6, 10, 3.2, 1.6), [P.lemon, P.sky, P.mint, P.coral][i % 4]), i); c.dab(disc(0, 0, 14), '#8f8ee0'); });
    spots(c, 70, H * 0.8, '#ffffff');
  },
  layers: [
    {
      h: 250, speed: 0.06, haze: '#a898dc', far: 0.05, top: true,
      draw(c) {
        for (const [x, l, k] of [[70, 80, 0], [250, 150, 1], [430, 100, 0], [600, 170, 1], [790, 110, 0]] as const) wrap(c, x, 40, () => hung(c, 0, l, () => {
          if (k) { c.put(poly(-34, -13, -14, 0, -34, 13), P.pink); c.put(poly(34, -13, 14, 0, 34, 13), P.pink); c.put(disc(0, 0, 17), P.pink); c.dab(box(-3, -16, 7, 32, 3), P.cream, 0.8); }
          else { c.put(disc(0, 0, 19), [P.coral, P.mint, P.lemon][(x / 10) % 3 | 0], 4); c.dab(dome(0, 0, 19), P.cream, 0.55); c.put(box(-6, -25, 12, 8, 2), P.lemon, undefined, 0.5); }
        }));
      },
    },
    {
      h: 540, speed: 0.12, haze: '#a89ae0', far: 0.5,
      draw(c) {
        for (let i = 0; i < 5; i++) wrap(c, 80 + i * 180, 170, () => {
          const tall = 330 + ((i * 71) % 130), col = ['#c88a9a', '#b890d0', '#d8a080'][i % 3];
          c.at(0, 560, 1, () => {
            c.put(poly(-165, 0, -30, -tall + 20, 0, -tall, 34, -tall + 26, 165, 0), col, 10);
            for (let k = 1; k < 5; k++) c.dab(poly(-165 + k * 29, -tall * 0.2 * k, 165 - k * 29, -tall * 0.2 * k, 160 - k * 29, -tall * 0.2 * k - 9, -160 + k * 29, -tall * 0.2 * k - 9), P.cream, 0.55);
            c.put(poly(-68, -tall * 0.62, 0, -tall - 6, 70, -tall * 0.62, 50, -tall * 0.55, 32, -tall * 0.66, 12, -tall * 0.5, -10, -tall * 0.64, -32, -tall * 0.53, -50, -tall * 0.63), P.cream, 10);
            c.put(disc(0, -tall - 12, 14), P.coral);
          });
        });
        hill(c, 540, 460, [[3, 20, 1], [5, 8, 0]], '#d8c4f0');
        for (let i = 0; i < 10; i++) wrap(c, 30 + i * 91, 50, () => c.at(0, 480, 1, () => cone(c, 0.55 + (i % 3) * 0.12, i % 2 ? P.mint : P.sky)));
        hill(c, 540, 500, [[4, 10, 2]], '#c8b4ec');
      },
    },
    {
      h: 330, speed: 0.34, haze: '#8f7ccc', far: 0.2,
      draw(c) {
        wrap(c, 190, 150, () => c.at(0, 300, 1, () => {
          cake(c, 220, 76, '#c98a6a', P.pink); c.at(0, -84, 1, () => { cake(c, 156, 62, '#d8a07a', P.cream); c.at(0, -70, 1, () => { cake(c, 96, 50, '#c98a6a', P.mint); for (const x of [-28, 0, 28]) { c.put(box(x - 4, -94, 8, 36), x ? P.sky : P.lemon); c.bulb(x, -102, 5, P.orange); } }); });
          for (let i = 0; i < 7; i++) c.put(disc(-90 + i * 30, -88, 9), P.coral, undefined, 0.5);
        }));
        wrap(c, 560, 120, () => c.at(0, 302, 1, () => { // gingerbread house
          c.put(box(-62, -92, 124, 96), '#c0805a', 22); c.put(poly(-86, -84, 0, -168, 86, -84), '#a86a4c', 0);
          c.put(poly(-94, -80, -80, -76, 0, -152, 80, -76, 94, -80, 0, -178), P.cream);
          for (let i = 0; i < 7; i++) c.put(disc(-72 + i * 24, -102 - (3 - Math.abs(i - 3)) * 21, 7), [P.coral, P.lemon, P.mint, P.sky][i % 4], undefined, 0.5);
          c.put(box(-16, -50, 32, 54, 14), P.coral); c.dab(disc(9, -20, 3), P.lemon);
          for (const x of [-42, 42]) { c.put(box(x - 13, -66, 26, 26, 4), P.lemon); c.line(poly(x, -66, x, -40), P.cream, 3); c.line(poly(x - 13, -53, x + 13, -53), P.cream, 3); }
          c.put(box(34, -178, 20, 46), P.brown, 46); c.put(box(30, -186, 28, 12, 5), P.cream);
        }));
        for (const [x, s] of [[345, 1], [420, 0.75], [700, 1.05], [780, 0.8], [865, 1]] as const) wrap(c, x, 60, () => c.at(0, 304, 1, () => cone(c, s, x % 2 ? P.mint : P.leaf)));
        hill(c, 330, 298, [[5, 8, 0]], '#e4d4f6');
      },
    },
    {
      h: 180, speed: 0.62, haze: '#6a589c', far: 0.06,
      draw(c) {
        for (let i = 0; i < 9; i++) wrap(c, 30 + i * 100, 60, () => c.at(0, 162, 1, () => {
          if (i % 3 === 0) cane(c, 84 + (i % 2) * 24);
          else if (i % 3 === 1) { c.put(box(-3, -70, 6, 76), P.cream); c.at(0, -84, 1, () => { c.put(disc(0, 0, 27), [P.pink, P.lemon, P.sky][(i / 3) | 0]); for (const r of [19, 11]) c.line(disc(0, 0, r), P.cream, 4, 0.8); }); }
          else for (const [x, s] of [[-24, 20], [20, 26]]) { c.put(dome(x, 4, s, false, s * 1.15), x < 0 ? P.coral : P.mint, x + 5); for (let k = 0; k < 6; k++) c.dab(disc(x + Math.cos(k * 1.3) * s * 0.55, -s * 0.5 + Math.sin(k * 2) * s * 0.3, 1.8), P.cream, 0.9); }
        }));
        hill(c, 180, 162, [[7, 5, 1]], '#fff0f4');
      },
    },
    floor(1, '#fff4f4', (c) => {
      c.dab(box(-20, 0, TILE + 40, 110), '#c98a6e');
      c.dab(box(-20, 52, TILE + 40, 12), P.cream, 0.85); c.dab(box(-20, 64, TILE + 40, 6), P.coral, 0.8);
      for (let i = 0; i < 26; i++) c.dab(disc(c.num(0, TILE), i % 2 ? c.num(34, 48) : c.num(76, 104), c.num(2, 4)), '#a86a54', 0.8);
      for (let i = -1; i < 21; i++) c.put(box(i * 45 + 2, -6, 41, 20 + ((i + 21) % 4) * 6, 20), '#fff0f4', undefined, 0.6);
    }),
  ],
};

const gear = (r: number, n: number, col: string): Pick<Live, 'reach' | 'draw'> => ({
  reach: r * 1.3,
  draw(c) {
    c.put(cog(r, n), col);
    c.put(disc(0, 0, r * 0.78), '#c08a48', undefined, 0.5);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; c.put(disc(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.17), '#6a3a56', undefined, 0); }
    c.put(disc(0, 0, r * 0.22), P.lemon, undefined, 0.6);
    c.dab(disc(0, 0, r * 0.08), '#6a3a56');
  },
});
const dancer = (col: string): Pick<Live, 'reach' | 'draw'> => ({
  reach: 80,
  draw(c) {
    c.put(poly(-3, 0, 3, 0, 3, 44, -3, 44), P.cream); c.put(poly(2, 6, 7, 2, 24, 30, 19, 33), P.cream, undefined, 0.5);
    for (let k = 0; k < 3; k++) c.put(dome(0, 6 - k * 5, 36 - k * 8, false, 17), [col, P.cream, col][k], undefined, 0.6);
    c.put(poly(-9, -34, 9, -34, 5, -6, -5, -6), col); c.line(poly(-8, -30, -26, -52, -6, -66), P.cream, 4); c.line(poly(8, -30, 26, -52, 6, -66), P.cream, 4);
    c.put(disc(0, -44, 9), P.cream); c.dab(dome(0, -45, 9.5), P.brown); c.dab(disc(0, -56, 5), P.brown);
  },
});
const theatre: Stage = {
  sky: ['#4a1f56', '#8a3564', '#c8606a', '#f0a070'], soil: '#4a2048', cloud: '#d88a94',
  heaven(c, H) {
    c.at(300, H * 0.42, 1, () => { for (let i = 0; i < 20; i++) if (i % 2) c.dab(poly(0, 0, Math.cos((i / 20) * TAU) * 1100, Math.sin((i / 20) * TAU) * 1100, Math.cos(((i + 1) / 20) * TAU) * 1100, Math.sin(((i + 1) / 20) * TAU) * 1100), P.lemon, 0.08); });
    for (let y = 60; y < H; y += 74) for (let x = (y / 74) % 2 < 1 ? 20 : 57; x < 620; x += 74) c.at(x, y, 1, () => { c.dab(petals(4, 9), P.lemon, 0.2); });
  },
  layers: [
    {
      h: 300, speed: 0.06, haze: '#8a3564', far: 0.05, top: true,
      draw(c) {
        // Swags of curtain across the top, and chandeliers on chains.
        for (const x of [250, 700]) wrap(c, x, 80, () => hung(c, 0, 205, () => {
          c.put(poly(-6, -50, 6, -50, 12, -8, -12, -8), P.brass); for (const w of [54, 34]) c.put(dome(0, w === 54 ? 0 : -20, w, true, 15), P.brass);
          for (let i = 0; i < 5; i++) { c.put(box(-49 + i * 22, -18, 9, 18), P.cream, undefined, 0.4); c.bulb(-44.5 + i * 22, -23, 4.5); }
          for (let i = 0; i < 7; i++) c.put(poly(-42 + i * 14, 10, -37 + i * 14, 20, -42 + i * 14, 32, -47 + i * 14, 20), P.sky, undefined, 0.3);
        }));
        for (let i = 0; i < 4; i++) wrap(c, 112 + i * 225, 140, () => {
          c.put(dome(0, -10, 128, true, 104), '#a82f4c'); for (const r of [100, 72, 44]) c.line(dome(0, -10, r, true, r * 0.8), '#7a1f3c', 5, 0.8);
          c.line(dome(0, -10, 126, true, 102), P.lemon, 5);
          for (let k = 1; k < 10; k++) { const a = (k / 10) * Math.PI; c.dab(box(Math.cos(a) * 128 - 2.5, Math.sin(a) * 104 - 10, 5, 13, 2), P.lemon); }
        });
        for (let i = 0; i < 4; i++) wrap(c, i * 225, 30, () => { c.put(disc(0, 4, 20), '#c8405c'); c.put(poly(-15, 14, 15, 14, 21, 86, -21, 86), '#a82f4c', 3); c.dab(box(-19, 78, 38, 8), P.lemon); });
      },
    },
    {
      h: 620, speed: 0.12, haze: '#a84c6a', far: 0.42,
      draw(c) {
        for (let i = 0; i < 5; i++) wrap(c, 90 + i * 180, 60, () => {
          c.put(box(-24, 60, 48, 580), '#d8848a', 6); for (const x of [-12, 0, 12]) c.line(poly(x, 90, x, 600), '#a84c6a', 3, 0.5);
          c.put(box(-36, 44, 72, 20, 4), P.brass); c.put(box(-30, 62, 60, 12, 4), P.lemon);
        });
        for (let i = 0; i < 5; i++) wrap(c, 180 + i * 180, 90, () => { c.put(box(-60, 420, 120, 170, 60), '#6a2850'); c.put(box(-50, 430, 100, 160, 50), P.orange, undefined, 0); c.dab(disc(0, 480, 26), P.lemon, 0.6); });
        c.put(box(-20, 570, TILE + 40, 80), '#a84c5c');
      },
      live: [
        { x: 180, y: -420, ...gear(74, 14, P.brass), move: spin(0.3) }, { x: 284, y: -500, ...gear(46, 9, P.orange), move: spin(-0.47) },
        { x: 560, y: -470, ...gear(92, 17, P.brass), move: spin(-0.22) }, { x: 690, y: -372, ...gear(56, 10, P.coral), move: spin(0.37) },
        { x: 850, y: -480, ...gear(50, 9, P.orange), move: spin(0.4) },
      ],
    },
    {
      h: 340, speed: 0.34, haze: '#6a2c5c', far: 0.18,
      draw(c) {
        // Organ pipes, and the pinned drum that plays the tune.
        wrap(c, 200, 190, () => {
          for (let i = 0; i < 11; i++) { const h = 130 + (5 - Math.abs(i - 5)) * 27; c.put(box(-154 + i * 28, 300 - h, 24, h, 6), i % 2 ? P.brass : P.lemon, -154 + i * 28 + 14); c.put(dome(-142 + i * 28, 300 - h * 0.28, 7), P.night, undefined, 0); }
          c.put(box(-168, 262, 336, 46, 6), '#a84858'); for (let i = 0; i < 12; i++) c.dab(disc(-154 + i * 28, 284, 5), P.lemon);
        });
        wrap(c, 640, 180, () => {
          c.put(box(-150, 170, 300, 104, 12), P.brass, 90); for (const y of [186, 206, 226, 246]) c.line(poly(-148, y, 148, y), '#a87838', 2, 0.6);
          for (let i = 0; i < 44; i++) c.put(disc(-140 + ((i * 53) % 282), 182 + (i % 5) * 20, 3.6), P.cream, undefined, 0.3);
          for (const x of [-166, 150]) c.put(box(x, 150, 18, 156, 5), '#8a3a58');
          for (let i = 0; i < 15; i++) c.put(poly(-140 + i * 20, 292, -126 + i * 20, 292, -128 + i * 20, 262 - i, -138 + i * 20, 262 - i), i % 2 ? P.sky : P.cream, undefined, 0.4);
        });
        c.put(box(-20, 300, TILE + 40, 60), '#7a2f54');
      },
      live: [
        { x: 430, y: -106, ...dancer(P.pink), move: (g, t) => { g.translate(0, -Math.abs(Math.sin(t * 2)) * 7); g.scale(Math.cos(t * 1.6), 1); } },
        { x: 860, y: -106, ...dancer(P.mint), move: (g, t) => { g.translate(0, -Math.abs(Math.sin(t * 2 + 1)) * 7); g.scale(Math.cos(t * 1.6 + 1.4), 1); } },
      ],
    },
    {
      h: 150, speed: 0.62, haze: '#4a2048', far: 0.05,
      draw(c) {
        for (let i = 0; i < 10; i++) wrap(c, 45 + i * 90, 50, () => {
          if (i % 5 === 2) { c.at(0, 84, 1, () => { c.put(box(-30, 0, 60, 48, 4), P.sky, 6); c.line(poly(-30, 44, -15, 6, 0, 44, 15, 6, 30, 44), P.cream, 2.5); c.put(box(-34, -6, 68, 10, 4), P.lemon); c.put(box(-34, 44, 68, 9, 4), P.lemon); }); }
          else { c.put(dome(0, 142, 26, false, 34), P.brass, 5); c.dab(dome(0, 142, 17, false, 23), P.lemon, 0.8); c.dab(poly(-17, 128, 17, 128, 60, -10, -60, -10), P.lemon, 0.07); }
        });
        scallops(c, 138, 20, '#a82f4c', 40);
      },
    },
    floor(1, '#ffd98a', (c) => {
      c.dab(box(-20, 0, TILE + 40, 110), P.cream);
      for (let i = 0; i <= 25; i++) c.line(poly(i * 36, 0, i * 36, 110), '#8a5a7a', 2, 0.6);
      for (let i = 0; i < 25; i++) if (![2, 6].includes(i % 7)) c.put(box(i * 36 + 25, 0, 22, 62, 3), P.night, undefined, 0.6);
      c.dab(box(-20, 0, TILE + 40, 110), '#4a2048', 0.28);
    }),
  ],
};
export const SETS: Record<number, Stage> = { 3: bay, 4: carnival, 5: reef, 7: peaks, 9: theatre };
