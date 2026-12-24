import { TAU, mix, poly, reg, type G } from './draw';
import { CARD as P, Cut, box, bunting, cog, disc, dome, hung, lamp, peg, petals, seeded, tent, tree } from './paper';
import type { Mood } from './scenery';

/** Toy-theatre sets for the sideways stages: a sky, flats at several distances, and a floor. */
export const TILE = 900;
/** `x` runs along the layer; `y` is measured from the floor line (or from the top, for hanging layers). */
export interface Live {
  x: number; y: number; reach: number; haze?: string; far?: number;
  /** Extra distance it may wander, the areas it belongs to (all, if left out), and the one picture several may share. */
  roam?: number; in?: number[]; as?: Pick<Live, 'reach' | 'draw'>;
  draw(c: Cut): void;
  move(g: G, t: number): void;
}
export interface Flat { h: number; speed: number; haze: string; far: number; drop?: number; top?: boolean; draw(c: Cut): void; live?: Live[] }
export interface Stage { soil: string;
  /** Sky and light in each of the three areas. */
  mood: Mood[];
  /** Lamps stay at full strength after dark. */
  bright?: boolean;
  /** How far the sun or moon moves down over the stage; negative means it climbs. */
  sink: number;
  /** Colour of the drifting clouds; none where there is no sky. */
  cloud: string; heaven(c: Cut, H: number): void; layers: Flat[] }

/** Draws a thing twice where needed, so the layer repeats without a seam. */
export function wrap(c: Cut, x: number, reach: number, fn: (area: number) => void, areas = [0, 1, 2]) {
  // Its neighbours may already belong to the next area, so each copy asks for its own.
  for (const [at, area] of [[x, c.zones[1]], [x - TILE, c.zones[0]], [x + TILE, c.zones[2]]]) {
    if (at + reach < 0 || at - reach > TILE || !areas.includes(area)) continue;
    c.do(() => {
      c.r = seeded(x * 7 + reach);
      c.at(at, 0, 1, () => fn(area));
    });
  }
}
/** A rolling skyline made of whole waves, so both ends meet. */
export function hill(c: Cut, h: number, base: number, waves: [n: number, size: number, shift: number][], col: string) {
  const p = new Path2D();
  p.moveTo(-20, h + 20);
  for (let x = -20; x <= TILE + 20; x += 10) p.lineTo(x, base - waves.reduce((s, [n, size, by]) => s + Math.sin((x / TILE) * n * TAU + by) * size, 0));
  p.lineTo(TILE + 20, h + 20);
  p.closePath();
  c.do(() => {
    c.put(p, col);
    // A second, paler fold just under the crest.
    c.g.save();
    c.g.clip(p);
    c.at(0, 13, 1, () => c.line(p, '#ffffff', 2, 0.16, [16, 9]));
    c.g.restore();
  });
}
/** A row of overlapping scallops, for waves and frills. */
function scallops(c: Cut, y: number, n: number, col: string, h: number, up = true) {
  const p = new Path2D(), w = TILE / n;
  p.moveTo(-w, y + (up ? h : -h));
  p.lineTo(-w, y);
  for (let i = -1; i <= n; i++) p.ellipse((i + 0.5) * w, y, w / 2, w * 0.3, 0, Math.PI, up ? TAU : 0, !up);
  p.lineTo(TILE + w, y + (up ? h : -h));
  p.closePath();
  c.do(() => c.put(p, col));
}
export const spots = (c: Cut, n: number, H: number, col = P.cream) => {
  for (let i = 0; i < n; i++) c.dab(i % 7 ? disc(c.num(0, 600), c.num(0, H), c.num(0.7, 2)) : reg(4, c.num(4, 7), 0, 0.35), col, c.num(0.35, 0.95));
};
const stars = (c: Cut, n: number, H: number) => {
  spots(c, n, H);
  for (let i = 0; i < 10; i++) c.at(c.num(0, 600), c.num(60, H), 1, () => c.dab(reg(4, c.num(5, 9), 0, 0.28), P.cream));
};
/** The strip you bomb: a bright lip, then whatever the stage is standing on. */
export function floor(speed: number, lip: string, under: (c: Cut) => void): Flat {
  return {
    h: 110, speed, haze: '#000000', far: 0, drop: 0,
    draw(c) {
      c.do(() => {
        under(c);
        c.put(box(-20, -8, TILE + 40, 18, 4), lip, undefined, 0.8);
        c.dab(box(-20, 6, TILE + 40, 4), '#1c0c40', 0.16);
        for (let x = 8; x < TILE; x += 30) c.dab(box(x, -4, 16, 2, 1), '#ffffff', 0.4);
      });
    },
  };
}
const planks = (a: string, b: string) => (c: Cut) => {
  for (let i = -1; i < 21; i++) c.dab(poly(i * 45, 0, i * 45 + 45, 0, i * 45 + 14, 110, i * 45 - 31, 110), i % 2 ? a : b);
  for (let i = -1; i < 21; i++) c.line(poly(i * 45, 0, i * 45 - 31, 110), '#1c0c40', 1.5, 0.25);
};
export const spin = (rate: number) => (g: G, t: number) => g.rotate(t * rate);
export const bob = (size: number, rate: number, tilt = 0) => (g: G, t: number) => {
  g.translate(0, Math.sin(t * rate) * size);
  g.rotate(Math.sin(t * rate + 1) * tilt);
};
export const swing = (size: number, rate: number, by = 0) => (g: G, t: number) => g.rotate(Math.sin(t * rate + by) * size);

/** The front of a town house: gable, shutters, door and lit windows. */
function gable(c: Cut, x: number, y: number, w: number, h: number, wall: string, roof: string, i: number) {
  c.at(x, y, 1, () => {
    c.put(box(-w / 2, -h, w, h), wall, w * 0.2);
    c.put(poly(-w / 2 - 6, -h + 2, 0, -h - w * 0.55, w / 2 + 6, -h + 2), roof, 0);
    for (let k = 1; k < 4; k++) c.line(poly(-w * 0.5 + k * w * 0.11, -h - k * w * 0.1, w * 0.5 - k * w * 0.11, -h - k * w * 0.1), '#1c0c40', 1.2, 0.2);
    c.put(box(-7, -26, 14, 26, 6), mix(roof, '#1c0c40', 0.2), undefined, 0.3);
    for (let r = 0; r < Math.floor((h - 32) / 26) + 1; r++) for (const s of [-1, 1]) {
      const q = s * w * 0.28, v = -h + 12 + r * 26;
      if (v > -30 && w < 70) continue;
      c.pane(q - 5, v, 10, 13, 1, (r + i + s) % 3 !== 0);
      for (const t of [-8, 5]) c.dab(box(q + t, v, 3, 13), roof);
      if (i % 2) c.dab(box(q - 8, v + 14, 16, 3), P.leaf);
    }
  });
}
function temple(c: Cut, x: number, y: number, s: number, col: string) {
  c.at(x, y, s, () => {
    for (let k = 0; k < 3; k++) {
      const w = 74 - k * 20, v = -k * 42;
      c.put(box(-w / 2, v - 28, w, 30), P.cream, w * 0.2); for (const q of [-0.3, 0, 0.3]) c.pane(q * w - 5, v - 22, 10, 16, 2);
      const p = new Path2D(); p.moveTo(-w / 2 - 22, v - 24); p.quadraticCurveTo(-w / 4, v - 34, -w / 4, v - 46); p.lineTo(w / 4, v - 46); p.quadraticCurveTo(w / 4, v - 34, w / 2 + 22, v - 24); p.closePath(); c.put(p, col, 0);
    }
    c.put(poly(-3, -128, 3, -128, 0, -152), P.lemon);
  });
}
/** A boat folded from one sheet. */
function folded(c: Cut, flag: string) {
  c.put(poly(0, -58, 34, 0, -34, 0), P.cream, 0); c.put(poly(-58, -14, -30, 26, 30, 26, 58, -14, 20, 4, -20, 4), P.cream, 0); c.dab(poly(-46, 3, -30, 26, 30, 26, 46, 3), flag, 0.75); c.put(poly(0, -58, 0, -78, 22, -68), flag, undefined, 0.5);
}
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
  soil: '#4a3f86', cloud: '#e9c8dc', sink: 150,
  mood: [
    { tint: '#1c2a70', wash: 0.2, lamps: 0.1, sky: ['#3f78c8', '#6fa0dc', '#a8c4e4', '#ffd8a8'] },
    { tint: '#2a1a5c', wash: 0.22, lamps: 0.3, sky: ['#3f62b8', '#7d7fd0', '#e59ab0', '#ffc58f'] },
    { tint: '#2a104c', wash: 0.32, lamps: 0.9, sky: ['#34429a', '#6a5cb4', '#c8709c', '#f79a78'] },
  ],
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
        }, [0, 1]);
        for (const [x, s, col] of [[110, 1, P.pink], [330, 1.25, P.violet], [600, 1.1, P.coral], [790, 0.9, P.sky]] as const) wrap(c, x, 170, () => c.at(0, 420, s, () => { // folded peaks
          c.put(poly(-130, 0, 0, -230, 130, 0), col); c.dab(poly(0, -230, 130, 0, 30, 0), '#1c0c40', 0.2); c.dab(poly(0, -230, -46, -148, -16, -160, 6, -140, 44, -152), P.cream, 0.95); c.line(poly(0, -230, 30, 0), '#ffffff', 1.4, 0.4);
        }), [2]);
        hill(c, 460, 310, [[2, 34, 0], [5, 12, 1]], '#7a8ad8');
        for (const x of [60, 300, 520, 800]) wrap(c, x, 70, () => c.at(0, 325, 0.6, () => { for (let k = 0; k < 3; k++) c.put(box(-60 + k * 40, -50 - k * 22, 34, 140), [P.coral, P.cream, P.sky][k]); c.put(poly(12, -94, 37, -134, 62, -94), P.lemon); for (let k = 0; k < 3; k++) c.pane(-52 + k * 40, -34 - k * 22, 10, 14); }), [0, 1]);
        hill(c, 460, 370, [[3, 18, 2]], '#6f7fd0');
        for (let i = 0; i < 12; i++) wrap(c, 30 + i * 75, 30, () => tree(c, 0, 388 + (i % 3) * 5, 0.36 + (i % 4) * 0.06, i % 2 ? P.leaf : P.pine));
        scallops(c, 416, 14, '#5f86cc', 60);
      },
    },
    {
      h: 300, speed: 0.32, haze: '#7060b8', far: 0.24,
      draw(c) {
        // First a harbour town, then a block castle and a lighthouse, and last the paper islands.
        wrap(c, 210, 220, () => {
          c.put(box(-206, 214, 412, 70, 6), P.brown);
          for (let i = 0; i < 13; i++) c.dab(box(-200 + i * 32, 226, 26, 12, 3), '#ffffff', 0.12);
          for (let i = 0; i < 6; i++) gable(c, -168 + i * 66, 216, 58, 74 + ((i * 37) % 48), [P.cream, P.pink, P.lemon, P.sky, P.mint, '#f6c8a0'][i], [P.coral, P.violet, P.plum][i % 3], i);
        }, [0]);
        wrap(c, 640, 150, () => { // a dockside crane and a boathouse
          c.put(box(-140, 218, 290, 60, 6), P.brown);
          c.put(poly(-96, 218, -70, 218, -76, 96, -90, 96), P.orange, -83); c.put(poly(-92, 104, -92, 92, 26, 62, 26, 72), P.orange); c.line(poly(18, 70, 18, 134), P.cream, 2); c.put(box(4, 134, 28, 22, 2), P.sky, 18);
          for (let k = 0; k < 4; k++) c.line(poly(-94, 214 - k * 28, -74, 190 - k * 28), P.cream, 2, 0.5);
          gable(c, 92, 218, 92, 58, P.mint, P.violet, 1);
        }, [0]);
        wrap(c, 180, 170, () => {
          c.put(poly(-150, 262, -112, 190, -64, 200, -30, 134, 34, 146, 70, 196, 116, 204, 150, 262), '#c8705f', 0); c.put(poly(-84, 262, -52, 200, -22, 172, 30, 180, 64, 262), '#f0a878', 0);
          for (const [x, y] of [[-92, 196], [-14, 140], [18, 146], [92, 204]]) tree(c, x, y, 0.42, P.leaf);
          for (let i = 0; i < 4; i++) c.dab(box(-6 + i * 5, 176, 4, 84, 2), i % 2 ? '#ffffff' : '#b8e4f0', 0.8);
        }, [2]);
        wrap(c, 620, 130, () => {
          c.put(dome(0, 256, 112, false, 40), P.leaf); temple(c, 0, 224, 1.05, P.coral); tree(c, -76, 236, 0.62, P.pine); tree(c, 78, 238, 0.7, P.leaf);
        }, [2]);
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
        }, [1]);
        wrap(c, 640, 120, () => {
          c.put(dome(0, 252, 92, false, 36), P.brown);
          c.put(poly(-26, 226, 26, 226, 17, 84, -17, 84), P.cream, 4);
          for (const [y, w] of [[196, 24], [150, 21], [106, 18]]) c.dab(poly(-w - 1, y, w + 1, y, w - 1, y - 22, -w + 1, y - 22), P.coral);
          c.put(box(-24, 74, 48, 12, 3), P.plum);
          c.put(box(-14, 48, 28, 27), P.lemon);
          c.put(poly(-20, 50, 0, 26, 20, 50), P.coral, 0);
          c.glow(0, 62, 70, P.lemon, 0.8);
          tree(c, 54, 236, 0.7, P.leaf);
        }, [1]);
        scallops(c, 248, 12, '#4f8fd4', 70);
        scallops(c, 272, 16, '#477fc8', 70);
      },
      live: [
        { x: 420, y: -56, reach: 110, draw: (c) => boat(c, P.pink, P.violet), move: bob(4, 1.5, 0.07), in: [0, 1] },
        { x: 860, y: -50, reach: 110, draw: (c) => boat(c, P.lemon, P.coral), move: bob(5, 1.2, 0.08), in: [0, 1] },
        { x: 400, y: -44, reach: 80, draw: (c) => folded(c, P.coral), move: bob(5, 1.3, 0.09), in: [2] },
        { x: 830, y: -40, reach: 80, draw: (c) => folded(c, P.sky), move: bob(5, 1.1, 0.09), in: [2] },
      ],
    },
    {
      h: 170, speed: 0.62, haze: '#3f3486', far: 0.08,
      draw(c) {
        scallops(c, 120, 11, '#3f72bc', 60);
        for (let i = 0; i < 6; i++) {
          wrap(c, 60 + i * 150, 70, (area) => {
            if (area === 0 && i % 2 === 0) { // striped beach huts
              const col = [P.coral, P.sky, P.pink][i / 2];
              c.put(box(-28, 88, 56, 74, 2), P.cream, 6); for (let k = 0; k < 4; k++) c.dab(box(-26 + k * 15, 90, 7, 70), col); c.put(box(-10, 118, 20, 44, 2), col); c.put(poly(-36, 92, 0, 58, 36, 92), P.violet, 0);
            } else if (area === 2 && i % 2 === 0) { // lanterns and reeds
              for (const [x, h] of [[-34, 58], [-24, 78], [-12, 50]]) { c.line(poly(x, 158, x + 4, 158 - h), P.leaf, 3.5); c.put(box(x + 1, 146 - h, 7, 18, 3.5), P.brown, undefined, 0.5); }
              c.put(box(18, 74, 6, 88, 2), P.brown); c.put(box(14, 76, 34, 5, 2), P.brown); c.put(disc(40, 100, 12, 15), P.orange, 42); c.bulb(40, 100, 6); c.dab(box(32, 83, 16, 4), P.night); c.glow(40, 100, 70, P.orange, 0.4);
            } else if (i % 3 === 0) { // crates and a beach ball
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
  soil: '#3a2a74', cloud: '#c79ad0', sink: -170,
  mood: [
    { tint: '#241058', wash: 0.2, lamps: 0.6, sky: ['#3a3488', '#7a54b0', '#d8809c', '#ffb088'] },
    { tint: '#1a0c50', wash: 0.24, lamps: 1, sky: ['#2b2470', '#6a4aa8', '#c77ab0', '#f7a894'] },
    { tint: '#160848', wash: 0.28, lamps: 1, sky: ['#1c1a5c', '#43348c', '#7a4aa0', '#c86aa0'] },
  ],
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
        for (let i = 0; i < 3; i++) c.do(() => bunting(c, i * 300, i * 300 + 300, 10 + (i % 2) * 14, 62, [P.pink, P.lemon, P.sky, P.mint]));
        for (const [x, l] of [[150, 150], [620, 190]] as const) wrap(c, x, 40, () => hung(c, 0, l, () => { c.put(disc(0, 0, 20, 26), P.coral, 4); c.put(box(-9, -30, 18, 6), P.lemon, undefined, 0.5); c.put(box(-9, 24, 18, 6), P.lemon, undefined, 0.5); c.dab(disc(0, 0, 7, 25), P.lemon, 0.5); c.glow(0, 0, 74, P.orange, 0.7); }));
      },
    },
    {
      h: 420, speed: 0.12, haze: '#8f6cc0', far: 0.5,
      draw(c) {
        hill(c, 420, 200, [[2, 30, 1], [5, 10, 0]], '#7a5fc0');
        const y = (x: number) => 118 - Math.sin((x / TILE) * TAU * 3) * 58 - Math.sin((x / TILE) * TAU * 7) * 16, rail = new Path2D(), legs = new Path2D();
        for (let x = -10; x <= TILE + 10; x += 6) rail.lineTo(x, y(x));
        for (let x = 0; x < TILE; x += 25) { legs.moveTo(x, y(x)); legs.lineTo(x, 400); legs.moveTo(x, y(x) + 34); legs.lineTo(x + 25, y(x + 25) + 80); }
        c.do(() => {
          c.g.strokeStyle = c.ink(P.orange); c.g.lineWidth = 2.4; c.g.stroke(legs);
          c.line(rail, P.coral, 8);
          for (let x = 10; x < TILE; x += 22) c.bulb(x, y(x) - 8, 1.9);
        });
        for (let i = 0; i < 8; i++) wrap(c, 50 + i * 113, 70, () => tent(c, 0, 330 + (i % 3) * 9, 0.62 + (i % 2) * 0.16, [P.pink, P.sky, P.lemon, P.orange][i % 4], P.cream), [0, 1]);
        for (const [x, w] of [[120, 1], [420, 1.2], [720, 0.95]] as const) wrap(c, x, 150, () => c.at(0, 366, w, () => { // sweet factory on the skyline
          c.put(box(-90, -96, 180, 100, 4), P.pink, 20); for (let k = 0; k < 4; k++) c.put(poly(-90 + k * 45, -94, -90 + k * 45, -124, -45 + k * 45, -94), P.violet, undefined, 0.5);
          for (const [q, h] of [[-62, 210], [58, 176]]) { c.put(poly(q - 13, -96, q + 13, -96, q + 9, -h, q - 9, -h), P.cream, q + 2); for (let k = 0; k < 3; k++) c.dab(box(q - 11, -h + 8 + k * 26, 22, 10), P.coral); }
          for (let y = 0; y < 2; y++) for (let k = 0; k < 6; k++) c.pane(-78 + k * 28, -80 + y * 36, 14, 18, 2, (k + y) % 4 > 0);
        }), [2]);
        hill(c, 420, 340, [[3, 14, 2]], '#6a50b0');
        for (let i = 0; i < 9; i++) wrap(c, 20 + i * 100, 40, () => tree(c, 0, 366, 0.9 + (i % 3) * 0.15, i % 2 ? P.leaf : '#6a9ad8'));
      },
    },
    {
      h: 330, speed: 0.34, haze: '#5b479c', far: 0.22,
      draw(c) {
        wrap(c, 230, 200, () => { // the way in
          for (const x of [-130, 130]) { c.put(box(x - 26, 130, 52, 180, 4), P.violet, x + 6); for (let k = 0; k < 4; k++) c.dab(box(x - 26, 146 + k * 40, 52, 14), P.pink); c.put(poly(x - 34, 134, x, 74, x + 34, 134), P.lemon, x); c.put(poly(x, 78, x, 54, x + 24, 64), P.coral, undefined, 0.5); c.pane(x - 9, 236, 18, 30, 9); }
          const p = new Path2D(); p.ellipse(0, 170, 122, 74, 0, Math.PI, TAU); p.ellipse(0, 176, 104, 46, 0, TAU, Math.PI, true); p.closePath(); c.put(p, P.coral);
          for (let i = 0; i < 15; i++) { const a = Math.PI * (1 + (i + 0.5) / 15); c.bulb(Math.cos(a) * 113, 172 + Math.sin(a) * 60, 3.6, i % 2 ? P.lemon : P.sky); }
          c.put(reg(5, 26, 0, 0.5), P.lemon, undefined, 0);
        }, [0]);
        for (const [x, a, b] of [[560, P.leaf, P.coral], [760, P.orange, P.violet]] as const) wrap(c, x, 90, () => { // showmen's wagons
          for (const q of [-42, 42]) { c.put(disc(q, 286, 21), P.lemon); for (let k = 0; k < 6; k++) c.line(poly(q, 286, q + Math.cos(k * 1.05) * 19, 286 + Math.sin(k * 1.05) * 19), P.brown, 2.4); c.dab(disc(q, 286, 5), P.brown); }
          c.put(poly(-74, 270, 74, 270, 82, 178, -82, 178), a, 12); c.put(dome(0, 182, 92, false, 38), b); for (let k = 0; k < 9; k++) c.put(dome(-76 + k * 19, 181, 9.5, true), k % 2 ? P.cream : P.lemon, undefined, 0.3);
          for (const q of [-46, 28]) { c.pane(q, 200, 24, 30, 5); c.line(poly(q + 12, 200, q + 12, 230), P.brown, 2); } c.put(box(-12, 202, 26, 66, 4), b); c.dab(disc(8, 236, 2.5), P.lemon);
        }, [0]);
        for (const [x, s, col] of [[110, 1.15, P.pink], [350, 0.9, P.mint], [560, 1.25, P.lemon], [800, 1, P.sky]] as const) wrap(c, x, 110, () => c.at(0, 304, s, () => { // giant lollipops and candyfloss
          c.put(box(-5, -150, 10, 154, 3), P.cream); c.at(0, -172, 1, () => { c.put(disc(0, 0, 52), col); const p = new Path2D(); for (let a = 0; a < 17; a += 0.2) p.lineTo(Math.cos(a) * a * 2.7, Math.sin(a) * a * 2.7); c.line(p, P.cream, 7, 0.85); });
          c.put(poly(52, 0, 66, 0, 72, -70, 46, -70), P.lemon, 60); for (const [q, v, r] of [[59, -96, 32], [40, -80, 20], [78, -82, 21], [58, -122, 20]]) c.put(disc(q, v, r), '#f8c0e0', undefined, 0.6);
        }), [2]);
        wrap(c, 240, 150, () => {
          c.put(poly(-6, 60, 4, 60, -76, 330, -92, 330), P.violet);
          c.put(poly(6, 60, -4, 60, 76, 330, 92, 330), P.violet);
        }, [1]);
        wrap(c, 520, 120, () => tent(c, 0, 296, 1.25, P.sky, P.cream), [1]);
        wrap(c, 690, 100, () => tent(c, 0, 300, 0.92, P.orange, P.cream), [1]);
        // Helter-skelter
        wrap(c, 850, 70, () => {
          c.put(poly(-34, 300, 34, 300, 20, 110, -20, 110), P.mint, 4);
          for (let k = 0; k < 5; k++) c.put(poly(-38 + k * 3, 280 - k * 38, 38 - k * 3, 262 - k * 38, 38 - k * 3, 274 - k * 38, -38 + k * 3, 292 - k * 38), P.coral, undefined, 0.6);
          c.put(poly(-30, 112, 0, 58, 30, 112), P.lemon, 0);
          c.put(poly(0, 60, 0, 38, 20, 48), P.pink);
        }, [1]);
        hill(c, 330, 298, [[4, 7, 0]], '#4c3a90');
      },
      live: [
        {
          x: 240, y: -270, reach: WHEEL + 20, move: spin(0.22), in: [1],
          draw(c) {
            for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; c.line(poly(0, 0, Math.cos(a) * WHEEL, Math.sin(a) * WHEEL), P.violet, 3); }
            for (const [r, w] of [[WHEEL, 9], [WHEEL * 0.82, 5], [WHEEL * 0.42, 4]]) c.line(disc(0, 0, r), P.pink, w);
            for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; c.bulb(Math.cos(a) * WHEEL, Math.sin(a) * WHEEL, 2.4, i % 3 ? P.lemon : P.sky); }
            c.put(reg(10, 30, 0, 0.55), P.lemon);
            c.put(disc(0, 0, 12), P.coral);
          },
        },
        ...Array.from({ length: 8 }, (_, i): Live => ({
          x: 240, y: -270, reach: 30, in: [1],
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
        for (const [x, a] of [[90, P.pink], [390, P.lemon], [690, P.mint]] as const) wrap(c, x, 70, (area) => {
          c.put(box(-54, 104, 108, 52), '#9a6ad0', 14);
          c.put(box(-50, 66, 6, 40), P.cream); c.put(box(44, 66, 6, 40), P.cream);
          for (let i = 0; i < 5; i++) { c.put(disc(-34 + i * 17, 94, 8), [P.coral, P.sky, P.lemon, P.pink, P.mint][(i + area) % 5], undefined, 0.5); if (area === 2) c.dab(disc(-34 + i * 17, 94, 3), P.brown); }
          for (let i = 0; i < 6; i++) { c.put(box(-60 + i * 20, 42, 20, 24), i % 2 ? P.cream : a, undefined, 0.4); c.put(dome(-50 + i * 20, 66, 10, true), i % 2 ? P.cream : a, undefined, 0.4); }
          for (let i = 0; i < 6; i++) c.bulb(-45 + i * 18, 112, 2.6);
        });
        for (const x of [200, 300, 500, 600, 800]) wrap(c, x, 50, () => lamp(c, 0, 158, x % 200 ? 104 : 126));
        for (let i = 0; i < 26; i++) { const x = c.num(0, TILE), h = c.num(18, 28); wrap(c, x, 12, () => peg(c, 0, 160, h)); }
        c.do(() => c.put(box(-20, 156, TILE + 40, 30), '#3a2a74'));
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
  soil: '#2a5f86', cloud: '', sink: 0,
  mood: [
    { tint: '#0c3a70', wash: 0.18, lamps: 0, sky: ['#5ab4e0', '#4ab4d4', '#4ab8c4', '#74ccb4'] },
    { tint: '#0c2c64', wash: 0.24, lamps: 0.2, sky: ['#3a86c8', '#2f9ac0', '#34a8ae', '#5cc0a4'] },
    { tint: '#0a2450', wash: 0.3, lamps: 0.7, sky: ['#2c6a9c', '#267a94', '#2a8478', '#4a9a68'] },
  ],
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
        }, [0, 1]);
        // Suds and a waterline overhead, with things floating in it. By the garden, lily pads float there instead.
        scallops(c, 18, 12, '#cfeef4', 60, false);
        for (let i = 0; i < 6; i++) wrap(c, 60 + i * 150, 90, () => { const p = new Path2D(); p.moveTo(0, 20); p.bezierCurveTo(30, 90, -30, 170, 14, 330); c.line(p, P.leaf, 5, 0.8); c.put(disc(0, 24, 62, 13), i % 2 ? P.leaf : P.pine); c.put(petals(6, 15), P.pink, undefined, 0.5); }, [2]);
        for (let i = 0; i < 26; i++) { const x = c.num(0, TILE), y = c.num(0, 34), r = c.num(8, 22); wrap(c, x, 30, () => c.put(disc(0, y, r), i % 3 ? '#e4f6fa' : '#c6e6f4', undefined, 0.5), [0, 1]); }
        for (const [x, l, col] of [[210, 150, P.pink], [480, 110, P.lemon], [800, 170, P.coral]] as const) wrap(c, x, 50, () => hung(c, 0, l, () => { if (l === 110) { c.put(dome(0, 8, 22), col); for (let k = -2; k <= 2; k++) c.line(poly(0, 8, k * 9, -11 + Math.abs(k) * 4), P.cream, 2, 0.6); } else c.put(reg(5, 20, 0, 0.55), col); }));
      },
    },
    {
      h: 480, speed: 0.12, haze: '#3f9ec0', far: 0.56,
      draw(c) {
        // Bathroom tiles and the taps.
        for (let y = 0; y < 3; y++) for (let x = 0; x < 12; x++) wrap(c, 0, 900, () => c.dab(box(x * 75 + 3, 40 + y * 75, 69, 69, 8), (x + y) % 2 ? '#6fb8e0' : '#8fd0e8', 0.4), [0, 1]);
        for (let i = 0; i < 5; i++) wrap(c, 90 + i * 180, 70, () => { // sunken garden columns
          c.put(box(-20, 170 + (i % 3) * 34, 40, 300), P.cream, 4); for (const q of [-9, 0, 9]) c.line(poly(q, 190 + (i % 3) * 34, q, 460), '#1c0c40', 2.4, 0.2); c.put(box(-32, 156 + (i % 3) * 34, 64, 18, 4), P.lemon); for (let k = 0; k < 6; k++) c.dab(disc(-24 + k * 9, 178 + (i % 3) * 34 + (k % 3) * 12, 7), P.leaf);
        }, [2]);
        wrap(c, 230, 130, () => {
          for (const x of [-74, 74]) { c.put(box(x - 9, 150, 18, 60, 4), P.grey, x + 2); c.at(x, 140, 1, () => { c.put(petals(4, 25), x < 0 ? P.coral : P.sky); c.put(disc(0, 0, 9), P.cream); }); }
          c.put(box(-26, 120, 52, 110, 14), P.grey, 6);
          c.put(box(-26, 118, 110, 40, 18), P.grey);
          c.put(box(56, 128, 30, 60, 8), P.grey, 74);
        }, [0, 1]);
        hill(c, 480, 350, [[2, 30, 1], [6, 9, 0]], '#3a8fb8');
        for (let i = 0; i < 9; i++) wrap(c, i * 100 + 30, 70, () => c.at(0, 372, 0.8, () => coral(c, i % 4, 80 + (i % 3) * 26, [P.pink, P.orange, P.lemon, P.violet][i % 4])));
        hill(c, 480, 400, [[3, 16, 2]], '#3582aa');
      },
    },
    {
      h: 290, speed: 0.34, haze: '#2f7ea6', far: 0.22,
      draw(c) {
        // Bath things first, then a toy galleon at rest, and last a drowned garden.
        wrap(c, 170, 170, () => { // bottles, a sponge and a back brush
          for (const [x, h, w, col] of [[-110, 120, 54, P.coral], [-44, 92, 46, P.lemon], [14, 142, 50, P.violet]] as const) { c.put(box(x - w / 2, 250 - h, w, h, 12), col, x + 6); c.put(box(x - 9, 236 - h, 18, 18, 3), P.cream); c.put(box(x - 14, 224 - h, 28, 14, 5), P.night); c.put(box(x - w * 0.36, 250 - h * 0.7, w * 0.72, h * 0.4, 5), P.cream, undefined, 0.3); c.dab(reg(5, 10, 0, 0.5), col); }
          c.put(box(56, 192, 100, 60, 14), P.orange, 120); for (let i = 0; i < 15; i++) c.dab(disc(c.num(64, 148), c.num(200, 244), c.num(2.5, 5)), '#b86a3c', 0.7);
        }, [0]);
        wrap(c, 480, 110, () => { // rubber ring
          c.put(disc(0, 176, 74), P.coral); for (let k = 0; k < 4; k++) c.at(0, 176, 1, () => c.dab(poly(22, -30, 60, -46, 76, -10, 36, -8), P.cream), k * 1.57); c.put(disc(0, 176, 34), '#3a92b4', undefined, 0); c.line(disc(0, 176, 54), '#ffffff', 4, 0.35, [40, 60]);
        }, [0]);
        wrap(c, 720, 130, () => { // plumbing
          for (const [w, col] of [[34, mix(P.brass, '#1c0c40', 0.3)], [24, P.brass]] as const) { const p = new Path2D(); p.moveTo(-90, 270); p.lineTo(-90, 120); p.quadraticCurveTo(-90, 90, -60, 90); p.lineTo(40, 90); p.quadraticCurveTo(70, 90, 70, 120); p.lineTo(70, 270); c.line(p, col, w); }
          for (const [x, y] of [[-90, 180], [70, 180]]) c.put(box(x - 24, y, 48, 14, 4), P.orange); c.at(-10, 66, 1, () => { c.put(cog(26, 8), P.coral); c.put(disc(0, 0, 9), P.lemon); });
        }, [0]);
        wrap(c, 200, 160, () => { // a statue base, urns and a garden gate
          for (const x of [-92, 92]) { c.put(box(x - 20, 100, 40, 154, 3), P.cream, x + 4); c.put(box(x - 28, 88, 56, 16, 4), P.lemon); c.put(disc(x, 72, 17), P.mint, x); }
          const p = new Path2D(); p.ellipse(0, 108, 78, 64, 0, Math.PI, TAU); c.line(p, P.brass, 9); for (let k = 0; k < 7; k++) c.line(poly(-66 + k * 22, 250, -66 + k * 22, 78 + Math.abs(k - 3) * 9), P.brass, 5); c.line(poly(-74, 170, 74, 170), P.brass, 5);
          for (let k = 0; k < 11; k++) c.put(disc(-80 + k * 16, 60 - Math.sin((k / 10) * Math.PI) * 26, 9), k % 3 ? P.leaf : P.pink, undefined, 0.4);
        }, [2]);
        wrap(c, 600, 150, () => { // drowned clockwork
          c.at(-40, 200, 1, () => { c.put(cog(84, 15), P.brass, 10); c.put(disc(0, 0, 62), '#b8803f', undefined, 0.5); for (let k = 0; k < 5; k++) c.dab(disc(Math.cos(k * 1.257) * 38, Math.sin(k * 1.257) * 38, 14), '#2a6a80'); c.put(disc(0, 0, 16), P.lemon); });
          c.put(poly(60, 252, 130, 252, 142, 176, 48, 176), P.coral, 100); c.put(box(40, 164, 110, 16, 5), P.orange); for (let k = 0; k < 5; k++) c.put(petals(5, 13), P.pink, undefined, 0.4); for (let k = 0; k < 5; k++) c.at(58 + k * 18, 150 - (k % 2) * 16, 1, () => { c.line(poly(0, 0, 0, 20), P.leaf, 4); c.put(petals(5, 13), [P.pink, P.lemon, P.cream][k % 3], undefined, 0.4); });
        }, [2]);
        wrap(c, 200, 170, () => c.at(0, 236, 1, () => {
          c.put(box(-8, -190, 12, 190), P.brown, 0); c.put(box(54, -140, 9, 120), P.brown, 59);
          c.put(poly(-52, -168, 44, -172, 36, -108, -46, -100), P.cream, 6); c.put(poly(34, -126, 90, -128, 84, -82, 36, -78), P.cream);
          c.dab(disc(-4, -136, 13), P.night, 0.7);
          c.put(poly(-110, -56, 116, -34, 88, 30, -84, 30), P.brown);
          c.put(poly(-118, -86, -62, -80, -62, -50, -112, -56), P.orange);
          for (const x of [-70, -34, 2, 38, 72]) { c.put(disc(x, -14 + x * 0.05, 9), P.lemon, undefined, 0.5); c.glow(x, -14, 30, P.lemon, 0.8); }
        }, -0.09), [1]);
        for (let i = 0; i < 7; i++) wrap(c, 380 + i * 82, 80, () => c.at(0, 244, 1, () => coral(c, (i * 3 + 1) % 4, 88 + ((i * 37) % 50), [P.coral, P.violet, P.lemon, P.pink, P.mint, P.orange][i % 6])), i % 3 ? [1] : [0, 1, 2]);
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
  soil: '#7a5a9c', cloud: '#ece0f6', sink: 130,
  mood: [
    { tint: '#1c2a70', wash: 0.22, lamps: 0.15, sky: ['#5a86d4', '#86a8e8', '#b8c4f0', '#f4dce8'] },
    { tint: '#281a64', wash: 0.24, lamps: 0.4, sky: ['#5a6cc8', '#8f8ee0', '#dba6dc', '#ffc9c0'] },
    { tint: '#160c4c', wash: 0.36, lamps: 1, sky: ['#23246c', '#4a3f9c', '#7a5cb8', '#5fb8c4'] },
  ],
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
        wrap(c, 200, 190, () => { // a hedge arch and a glasshouse, both under snow
          const p = new Path2D(); p.moveTo(-160, 302); p.lineTo(-160, 170); p.arc(-100, 170, 60, Math.PI, 0); p.lineTo(-40, 302); p.lineTo(-68, 302); p.lineTo(-68, 180); p.arc(-100, 180, 32, 0, Math.PI, true); p.lineTo(-132, 302); p.closePath(); c.put(p, P.pine);
          const s = new Path2D(); s.ellipse(-100, 150, 62, 44, 0, Math.PI, TAU); s.quadraticCurveTo(-68, 142, -100, 128); s.quadraticCurveTo(-140, 140, -162, 150); s.closePath(); c.put(s, '#ffffff', undefined, 0.5);
          c.put(box(0, 190, 160, 114, 4), '#a8dce4', 110); c.put(poly(-10, 194, 80, 128, 170, 194), '#c8ecf0', 80); for (let i = 0; i < 6; i++) c.line(poly(i * 32, 194, i * 32, 302), P.cream, 3); c.line(poly(0, 246, 160, 246), P.cream, 3);
          for (let i = 0; i < 6; i++) c.put(petals(6, 15), P.leaf, undefined, 0); for (let i = 0; i < 6; i++) c.at(18 + i * 25, 284, 1, () => c.put(petals(6, 14), [P.leaf, P.pink, P.lemon][i % 3], undefined, 0.3)); c.glow(80, 250, 110, P.lemon, 0.6);
          c.put(poly(-14, 190, 80, 118, 174, 190, 150, 186, 80, 138, 10, 186), '#ffffff', undefined, 0.5);
        }, [0]);
        for (const [x, s] of [[470, 1], [610, 1.2], [760, 0.95]] as const) wrap(c, x, 70, () => c.at(0, 304, s, () => { // snowy ball trees
          c.put(poly(-22, 0, 22, 0, 16, -30, -16, -30), P.coral, 2); c.put(box(-4, -56, 8, 30), P.brown); for (const [y, r] of [[-74, 30], [-114, 23], [-144, 15]]) { c.put(disc(0, y, r), P.pine, 4); c.put(dome(0, y - r * 0.2, r * 0.92, false, r * 0.78), '#ffffff', undefined, 0.4); }
        }), [0]);
        for (const [x, w, h, col] of [[80, 90, 210, P.sky], [190, 74, 270, P.violet], [300, 96, 180, P.pink], [430, 80, 250, P.mint], [560, 104, 200, P.sky], [680, 76, 286, P.violet], [800, 92, 220, P.pink]] as const) wrap(c, x, 70, () => { // a town of ice, lit for the night
          c.put(poly(-w / 2, 306, -w / 2, 306 - h, 0, 268 - h, w / 2, 306 - h, w / 2, 306), mix(col, '#4a5ab8', 0.5), 6);
          for (let y = 0; y < Math.floor(h / 30); y++) for (let q = 0; q < 3; q++) c.pane(-w * 0.34 + q * w * 0.26, 320 - h + y * 30, w * 0.16, 15, 2, (q * 3 + y * 5 + x / 10) % 4 > 0.5);
          c.put(poly(-w / 2 - 5, 308 - h, 0, 262 - h, w / 2 + 5, 308 - h, w * 0.3, 302 - h, 0, 280 - h, -w * 0.3, 302 - h), '#ffffff', undefined, 0.5);
          if (x % 100 === 80 || x === 430) { c.put(box(w / 2 - 6, 330 - h, 26, 78, 5), P.night); const n = x === 80 ? '#5fd8f0' : '#f078c8'; c.line(box(w / 2 - 2, 334 - h, 18, 70, 4), n, 2.6); for (let k = 0; k < 3; k++) c.at(w / 2 + 7, 346 - h + k * 22, 1, () => c.dab(reg(k + 3, 6), n)); c.glow(w / 2 + 7, 368 - h, 80, n, 0.7); }
        }, [2]);
        wrap(c, 190, 150, () => c.at(0, 300, 1, () => {
          cake(c, 220, 76, '#c98a6a', P.pink); c.at(0, -84, 1, () => { cake(c, 156, 62, '#d8a07a', P.cream); c.at(0, -70, 1, () => { cake(c, 96, 50, '#c98a6a', P.mint); for (const x of [-28, 0, 28]) { c.put(box(x - 4, -94, 8, 36), x ? P.sky : P.lemon); c.bulb(x, -102, 5, P.orange); } }); });
          for (let i = 0; i < 7; i++) c.put(disc(-90 + i * 30, -88, 9), P.coral, undefined, 0.5);
        }), [1]);
        wrap(c, 560, 120, () => c.at(0, 302, 1, () => { // gingerbread house
          c.put(box(-62, -92, 124, 96), '#c0805a', 22); c.put(poly(-86, -84, 0, -168, 86, -84), '#a86a4c', 0);
          c.put(poly(-94, -80, -80, -76, 0, -152, 80, -76, 94, -80, 0, -178), P.cream);
          for (let i = 0; i < 7; i++) c.put(disc(-72 + i * 24, -102 - (3 - Math.abs(i - 3)) * 21, 7), [P.coral, P.lemon, P.mint, P.sky][i % 4], undefined, 0.5);
          c.put(box(-16, -50, 32, 54, 14), P.coral); c.dab(disc(9, -20, 3), P.lemon);
          for (const x of [-42, 42]) { c.put(box(x - 13, -66, 26, 26, 4), P.lemon); c.line(poly(x, -66, x, -40), P.cream, 3); c.line(poly(x - 13, -53, x + 13, -53), P.cream, 3); }
          for (const x of [-42, 42]) c.glow(x, -53, 50, P.lemon, 0.7);
          c.put(box(34, -178, 20, 46), P.brown, 46); c.put(box(30, -186, 28, 12, 5), P.cream);
        }), [1]);
        for (const [x, s] of [[345, 1], [420, 0.75], [700, 1.05], [780, 0.8], [865, 1]] as const) wrap(c, x, 60, () => c.at(0, 304, 1, () => cone(c, s, x % 2 ? P.mint : P.leaf)), [1]);
        hill(c, 330, 298, [[5, 8, 0]], '#e4d4f6');
      },
    },
    {
      h: 180, speed: 0.62, haze: '#6a589c', far: 0.06,
      draw(c) {
        for (let i = 0; i < 9; i++) wrap(c, 30 + i * 100, 60, (area) => c.at(0, 162, 1, () => {
          if (area !== 1 && i % 3 === 1) lamp(c, 0, 0, 104);
          else if (area === 0 && i % 3 === 2) { c.put(box(-46, -34, 92, 38, 6), P.pine); c.put(box(-49, -40, 98, 13, 6), '#ffffff', undefined, 0.5); for (let k = 0; k < 5; k++) c.dab(disc(-34 + k * 17, -14 + (k % 2) * 8, 3), P.coral); }
          else if (i % 3 === 0) cane(c, 84 + (i % 2) * 24);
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
  soil: '#4a2048', cloud: '#d88a94', sink: 0,
  mood: [
    { tint: '#240a40', wash: 0.22, lamps: 0.8, sky: ['#5a2a6c', '#8a4a80', '#b86a80', '#e0a080'] },
    { tint: '#240a40', wash: 0.24, lamps: 0.8, sky: ['#4a1f56', '#8a3564', '#c8606a', '#f0a070'] },
    { tint: '#160844', wash: 0.32, lamps: 1, sky: ['#1c1a54', '#3a2c78', '#74448c', '#c8708c'] },
  ],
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
        for (let i = 0; i < 5; i++) wrap(c, 180 + i * 180, 90, () => { c.put(box(-60, 420, 120, 170, 60), '#6a2850'); c.put(box(-50, 430, 100, 160, 50), P.orange, undefined, 0); c.dab(disc(0, 480, 26), P.lemon, 0.6); c.glow(0, 500, 90, P.orange, 0.6); }, [0, 1]);
        for (let i = 0; i < 10; i++) wrap(c, 45 + i * 90, 60, () => hung(c, 0, 130 + ((i * 97) % 260), () => { c.put(reg(5, 15 + (i % 3) * 6, 0, 0.5), i % 3 ? P.lemon : P.cream); c.glow(0, 0, 50, P.lemon, 0.6); }), [2]);
        c.do(() => c.put(box(-20, 570, TILE + 40, 80), '#a84c5c'));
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
        // The foyer stairs, then organ pipes and the pinned drum, and last the finale's painted moon.
        wrap(c, 230, 210, () => {
          for (let k = 0; k < 7; k++) c.put(box(-186 + k * 22, 280 - k * 22, 372 - k * 44, 24, 2), k % 2 ? '#c8606c' : P.cream);
          c.put(poly(-46, 306, 46, 306, 20, 146, -20, 146), P.coral); for (let k = 0; k < 7; k++) c.dab(box(-44 + k * 3.6, 282 - k * 22, 88 - k * 7.2, 3), '#1c0c40', 0.25);
          for (const s of [-1, 1]) { c.line(poly(s * 186, 252, s * 56, 118), P.brass, 7); for (let k = 0; k < 6; k++) c.line(poly(s * (180 - k * 23), 290 - k * 22, s * (180 - k * 23), 248 - k * 23), P.brass, 4); c.put(box(s * 192 - 9, 214, 18, 90, 3), P.brass); c.bulb(s * 192, 202, 10); }
        }, [0]);
        for (const [x, col] of [[520, P.sky], [650, P.lemon], [780, P.mint]] as const) wrap(c, x, 70, () => { // framed posters
          c.put(box(-48, 120, 96, 136, 5), P.brass); c.put(box(-39, 129, 78, 118, 2), col, undefined, 0.3); c.at(0, 178, 1, () => { if (x === 520) { c.dab(dome(0, 14, 26), P.coral); c.dab(disc(0, -18, 10), P.cream); } else if (x === 650) c.dab(petals(7, 26), P.coral); else { c.dab(disc(0, 0, 25), P.violet); c.dab(disc(9, -6, 21), col); } }); for (let k = 0; k < 3; k++) c.dab(box(-28 + k * 4, 216 + k * 9, 56 - k * 8, 4, 2), P.night, 0.6);
          c.glow(0, 150, 100, P.lemon, 0.4); c.put(box(-52, 270, 104, 12, 3), '#8a3a58');
        }, [0]);
        wrap(c, 210, 190, () => { // moon, clouds and waves on sticks
          c.put(box(-4, 200, 8, 120), P.brown); const p = new Path2D(); p.arc(0, 120, 104, 0.6, 5.2); p.arc(45.9, 108.7, 80.6, 4.747, 1.053, true); p.closePath(); c.put(p, P.lemon, -30); c.glow(-30, 120, 170, P.lemon, 0.45); c.dab(disc(-58, 100, 5), P.brown); c.line(dome(-50, 134, 13, true), P.brown, 3);
          for (const [x, y] of [[-110, 236], [104, 216]]) for (const [q, r] of [[-34, 22], [0, 32], [34, 24]]) c.put(disc(x + q, y, r), P.cream, undefined, 0.5);
        }, [2]);
        wrap(c, 640, 190, () => { // the great comb and cylinder
          c.put(box(-172, 196, 344, 96, 48), P.brass, 60); for (const x of [-120, -60, 0, 60, 120]) c.line(poly(x, 198, x, 290), '#a87838', 2.4, 0.6); for (let i = 0; i < 54; i++) c.put(disc(-156 + ((i * 61) % 312), 206 + (i % 6) * 15, 3.8), P.cream, undefined, 0.3);
          for (let i = 0; i < 19; i++) c.put(box(-168 + i * 18, 88 + i * 3.4, 13, 116 - i * 3.4, 2), i % 2 ? P.grey : P.cream, undefined, 0.5); c.put(box(-176, 74, 352, 20, 4), P.coral);
          for (const s of [-1, 1]) { c.put(box(s * 180 - 13, 150, 26, 156, 5), '#8a3a58'); c.at(s * 180, 150, 1, () => { c.put(cog(26, 9), P.orange); c.dab(disc(0, 0, 8), P.lemon); }); }
        }, [2]);
        wrap(c, 200, 190, () => {
          for (let i = 0; i < 11; i++) { const h = 130 + (5 - Math.abs(i - 5)) * 27; c.put(box(-154 + i * 28, 300 - h, 24, h, 6), i % 2 ? P.brass : P.lemon, -154 + i * 28 + 14); c.put(dome(-142 + i * 28, 300 - h * 0.28, 7), P.night, undefined, 0); }
          c.put(box(-168, 262, 336, 46, 6), '#a84858'); for (let i = 0; i < 12; i++) c.dab(disc(-154 + i * 28, 284, 5), P.lemon);
        }, [1]);
        wrap(c, 640, 180, () => {
          c.put(box(-150, 170, 300, 104, 12), P.brass, 90); for (const y of [186, 206, 226, 246]) c.line(poly(-148, y, 148, y), '#a87838', 2, 0.6);
          for (let i = 0; i < 44; i++) c.put(disc(-140 + ((i * 53) % 282), 182 + (i % 5) * 20, 3.6), P.cream, undefined, 0.3);
          for (const x of [-166, 150]) c.put(box(x, 150, 18, 156, 5), '#8a3a58');
          for (let i = 0; i < 15; i++) c.put(poly(-140 + i * 20, 292, -126 + i * 20, 292, -128 + i * 20, 262 - i, -138 + i * 20, 262 - i), i % 2 ? P.sky : P.cream, undefined, 0.4);
        }, [1]);
        c.do(() => c.put(box(-20, 300, TILE + 40, 60), '#7a2f54'));
      },
      live: [
        { x: 430, y: -106, in: [1, 2], ...dancer(P.pink), move: (g, t) => { g.translate(0, -Math.abs(Math.sin(t * 2)) * 7); g.scale(Math.cos(t * 1.6), 1); } },
        { x: 860, y: -106, in: [1, 2], ...dancer(P.mint), move: (g, t) => { g.translate(0, -Math.abs(Math.sin(t * 2 + 1)) * 7); g.scale(Math.cos(t * 1.6 + 1.4), 1); } },
      ],
    },
    {
      h: 150, speed: 0.62, haze: '#4a2048', far: 0.05,
      draw(c) {
        for (let i = 0; i < 10; i++) wrap(c, 45 + i * 90, 50, () => {
          if (i % 5 === 2) { c.at(0, 84, 1, () => { c.put(box(-30, 0, 60, 48, 4), P.sky, 6); c.line(poly(-30, 44, -15, 6, 0, 44, 15, 6, 30, 44), P.cream, 2.5); c.put(box(-34, -6, 68, 10, 4), P.lemon); c.put(box(-34, 44, 68, 9, 4), P.lemon); }); }
          else { c.put(dome(0, 142, 26, false, 34), P.brass, 5); c.dab(dome(0, 142, 17, false, 23), P.lemon, 0.8); c.dab(poly(-17, 128, 17, 128, 60, -10, -60, -10), P.lemon, 0.07); c.glow(0, 126, 60, P.lemon, 0.6); }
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
