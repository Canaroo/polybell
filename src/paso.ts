import { mix, poly, reg, type G } from './draw';
import { wordPath } from './font';
import { CARD as P, Cut, box, disc, dome, lamp, peg, petals } from './paper';
import { TILE, floor, hill, spin, spots, swing, wrap, type Live, type Stage } from './sets';

/**
 * El Paso, Texas. The Franklin Mountains stand behind everything, with the
 * welcome sign on their slopes and the big star that lights up after dark.
 * Desert and an old mission first, then town at sunset, then the city lights.
 */
const ROCK = '#b8786a', CLAY = '#dca27a', ADOBE = '#e8bd92', SAGE = '#7fae84', SPINE = '#4f8f6c';

// --- what grows here ----------------------------------------------------------------
/** A tall spray of canes, each tipped with a flower. */
export function ocotillo(c: Cut, s: number) {
  for (let i = -4; i <= 4; i++) {
    const p = new Path2D(), x = i * 19 * s, y = -(150 - Math.abs(i) * 11) * s;
    p.moveTo(i * 2, 4);
    p.quadraticCurveTo(x * 0.35, y * 0.55, x, y);
    c.line(p, '#4c6a4c', 5.4 * s);
    c.line(p, SAGE, 2.8 * s);
    c.at(x, y, s, () => c.put(poly(-4, 3, 4, 3, 2 + i, -15), P.coral, undefined, 0.4), i * 0.13);
  }
}
/** A skirt of blades and one tall white bloom. */
export function yucca(c: Cut, s: number, bloom = true) {
  if (bloom) {
    c.put(box(-2.5 * s, -118 * s, 5 * s, 90 * s), SAGE);
    for (let k = 0; k < 6; k++) for (const q of [-1, 1]) c.put(disc(q * (9 - k) * s, (-72 - k * 9) * s, 6.4 * s, 4.6 * s), P.cream, undefined, 0.3);
    c.put(disc(0, -124 * s, 4.6 * s), P.cream, undefined, 0.3);
  }
  for (let i = -5; i <= 5; i++) c.at(0, 2, s, () => c.put(poly(-4, 0, 4, 0, 0, -48 + Math.abs(i) * 2), i % 2 ? SPINE : SAGE, 0, 0.4), i * 0.27);
}
/** A round ribbed cactus with a crown of flowers. */
export function barrel(c: Cut, r: number, bloom: string) {
  c.put(disc(0, -r * 0.9, r, r * 1.08), SPINE, r * 0.2);
  for (let i = -2; i <= 2; i++) c.line(poly(i * r * 0.36, -r * 0.1, i * r * 0.44, -r * 0.95, i * r * 0.26, -r * 1.8), P.cream, 1.6, 0.5, [2, 5]);
  for (let i = -1; i <= 1; i++) c.at(i * r * 0.42, -r * 1.92 + Math.abs(i) * 3, 1, () => { c.put(petals(5, r * 0.26), bloom, undefined, 0.4); c.dab(disc(0, 0, r * 0.08), P.lemon); });
}
/** Pads on pads, with fruit along the top. */
export function pear(c: Cut, s: number) {
  const pad = (x: number, y: number, r: number, turn: number) => c.at(x, y, s, () => {
    c.put(disc(0, -r, r * 0.74, r), SAGE, r * 0.2);
    for (let i = 0; i < 7; i++) c.dab(disc(((i * 37) % 11 - 5) * r * 0.1, -r * (0.4 + ((i * 5) % 7) * 0.19), 1.3), P.cream, 0.8);
    for (const q of [-0.45, 0.1, 0.55]) c.put(disc(q * r * 0.8, -r * 1.94 + Math.abs(q) * r * 0.3, 3.6, 5), '#c0568c', undefined, 0.3);
  }, turn);
  pad(-14 * s, -26 * s, 22, -0.5); pad(16 * s, -24 * s, 20, 0.55); pad(0, 4, 24, 0); pad(4 * s, -40 * s, 17, 0.1);
}
/** Grey-green swords in a rosette. */
export const agave = (c: Cut, s: number) => { for (const i of [-4, 4, -3, 3, -2, 2, -1, 1, 0]) c.at(0, 4, s, () => c.put(poly(-7, 0, 7, 0, 0, -44 + Math.abs(i) * 3), i % 2 ? '#7ba6a8' : '#94bcb4', 0, 0.4), i * 0.33); };

// --- what people built -----------------------------------------------------------------
/** A flat-roofed adobe house: beams through the wall, a blue door, a string of chiles by it. */
function adobe(c: Cut, w: number, h: number, wall: string, door: string) {
  c.put(box(-w / 2, -h, w, h + 8, 7), wall, w * 0.22);
  c.put(box(-w / 2 - 3, -h - 5, w + 6, 11, 5), mix(wall, '#ffffff', 0.2), undefined, 0.5);
  for (let x = -w / 2 + 12; x < w / 2 - 6; x += 17) c.put(disc(x, -h + 15, 3.4), P.brown, undefined, 0.4);
  c.put(box(-9, -34, 18, 36, 2), door, 2, 0.4);
  c.pane(-w / 2 + 10, -h * 0.62, 15, 15, 2); c.pane(w / 2 - 25, -h * 0.62, 15, 15, 2);
  for (const x of [-w / 2 + 10, w / 2 - 25]) c.line(poly(x + 7.5, -h * 0.62, x + 7.5, -h * 0.62 + 15), door, 2);
  for (let i = 0; i < 5; i++) c.dab(disc(16 + (i % 2) * 3, -31 + i * 4.6, 2.5), P.coral);
}
/** A white mission: curved gable, two towers, dark arches. */
function mission(c: Cut) {
  c.put(box(-96, -92, 192, 100, 3), P.cream, 30);
  for (const x of [-92, 92]) {
    c.put(box(x - 22, -146, 44, 152, 3), P.cream, x + 6);
    c.put(dome(x, -118, 11), P.night, undefined, 0); c.dab(box(x - 11, -119, 22, 20), P.night);
    c.put(box(x - 26, -150, 52, 9, 3), CLAY, undefined, 0.5); c.put(dome(x, -149, 19), P.coral, x + 3); c.put(box(x - 1.6, -183, 3.2, 17), P.brown, undefined, 0.3); c.put(box(x - 6, -178, 12, 3), P.brown, undefined, 0.3);
    c.pane(x - 6, -78, 12, 22, 6);
  }
  const p = new Path2D('M-70-88C-66-104-52-100-48-116C-42-136-24-128-20-146C-14-164 14-164 20-146C24-128 42-136 48-116C52-100 66-104 70-88Z');
  c.put(p, P.cream, 8); c.line(p, CLAY, 3, 0.9);
  c.at(0, -112, 1, () => { c.put(petals(8, 15), P.sky, undefined, 0.4); c.dab(disc(0, 0, 5), P.lemon); c.glow(0, 0, 40, P.lemon, 0.5); });
  c.put(dome(0, -44, 20), P.brown, undefined, 0.4); c.put(box(-20, -45, 40, 52), P.brown, 0, 0.4); c.line(poly(0, -62, 0, 6), P.night, 2, 0.6);
  for (const x of [-52, 52]) c.pane(x - 8, -62, 16, 28, 8);
}
/** A brick block downtown with a painted cornice, awnings and a shopfront. */
function block(c: Cut, w: number, h: number, brick: string, awning: string, i: number) {
  c.put(box(-w / 2, -h, w, h + 8, 2), brick, w * 0.25);
  c.put(box(-w / 2 - 5, -h - 7, w + 10, 13, 2), P.cream, undefined, 0.6);
  for (let x = -w / 2 + 4; x < w / 2 - 5; x += 13) c.dab(box(x, -h + 7, 6, 6), P.cream, 0.7);
  const n = Math.floor(w / 26);
  for (let y = -h + 24; y < -58; y += 31) for (let k = 0; k < n; k++) c.pane(-w / 2 + 10 + k * ((w - 20) / n), y, 12, 19, y < -h + 40 ? 5 : 1, (k + i + Math.round(y / 31)) % 3 !== 0);
  c.pane(-w / 2 + 8, -32, w - 16, 26, 2);
  for (let k = 0; k * 11 < w - 11; k++) c.put(poly(-w / 2 + 5 + k * 11, -46, -w / 2 + 16 + k * 11, -46, -w / 2 + 17 + k * 11, -30, -w / 2 + 4 + k * 11, -30), k % 2 ? P.cream : awning, undefined, 0.3);
}
/** Vertical theatre sign: bulbs up both sides. */
function blade(c: Cut, word: string, col: string) {
  const h = word.length * 25 + 18;
  c.put(box(-17, -h, 34, h, 7), col, 4);
  [...word].forEach((ch, i) => c.line(at(wordPath(ch, 14), 0, -h + 12 + i * 25), P.cream, 3.6));
  for (let y = -h + 7; y < -3; y += 13) for (const s of [-14, 14]) c.bulb(s, y, 1.7);
}
export function at(p: Path2D, x: number, y: number) {
  const q = new Path2D();
  q.addPath(p, new DOMMatrix([1, 0, 0, 1, x, y]));
  return q;
}
/** A glass tower with lit offices. */
export function tower(c: Cut, w: number, h: number, col: string, top: number) {
  c.put(box(-w / 2, -h, w, h + 10, 3), col, w * 0.2);
  if (top === 1) { c.put(poly(-w / 2, -h + 2, w / 2, -h + 2, w * 0.28, -h - 22, -w * 0.28, -h - 22), mix(col, '#ffffff', 0.2)); c.bulb(0, -h - 28, 2.6, P.coral); }
  if (top === 2) { c.put(box(-2, -h - 44, 4, 46), P.cream, undefined, 0.4); c.bulb(0, -h - 46, 2.6, P.coral); c.put(box(-w * 0.3, -h - 12, w * 0.6, 14, 2), mix(col, '#ffffff', 0.2)); }
  if (top === 3) c.put(dome(0, -h + 2, w * 0.4), mix(col, '#ffffff', 0.25), 4);
  for (let y = -h + 12, r = 0; y < -14; y += 17, r++) for (let k = 0, n = Math.floor((w - 8) / 13); k < n; k++) c.pane(-w / 2 + 7 + k * ((w - 10) / n), y, 7, 9, 1, (k * 5 + r * 3 + top) % 7 > 2);
}
/** Cut-paper flags on a string. */
function picado(c: Cut, x0: number, x1: number, y: number, sag: number, first: number) {
  const n = Math.round((x1 - x0) / 47), yy = (x: number) => y + sag * (1 - (((x - x0) / (x1 - x0)) * 2 - 1) ** 2), s = new Path2D();
  for (let x = x0; x <= x1; x += 6) s.lineTo(x, yy(x));
  c.line(s, P.cream, 2, 0.8);
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) * (x1 - x0)) / n, col = [P.pink, P.lemon, P.mint, P.orange, P.sky, P.violet][(i + first) % 6];
    c.at(x, yy(x), 1, () => {
      const p = new Path2D('M-19 0H19V30');
      for (let k = 0; k < 4; k++) p.arc(14.25 - k * 9.5, 30, 4.75, 0, Math.PI);
      p.closePath();
      // Each flag has its pattern punched right through.
      if (i % 2) p.addPath(petals(5, 6.5), new DOMMatrix([1, 0, 0, 1, 0, 16])); else p.addPath(reg(4, 9), new DOMMatrix([1, 0, 0, 1, 0, 16]));
      for (const q of [-13, 13]) for (const v of [7, 24]) p.addPath(disc(q, v, 2.2), new DOMMatrix());
      c.g.save(); c.g.shadowColor = 'rgba(14,5,40,0.4)'; c.g.shadowBlur = 5 * c.k; c.g.shadowOffsetY = 3 * c.k; c.g.fillStyle = c.ink(col); c.g.fill(p, 'evenodd'); c.g.restore();
    });
  }
}
/** WELCOME TO EL PASO, in letters as big as houses, propped up on the mountainside. */
function welcome(c: Cut) {
  for (const [word, y, size, w] of [['WELCOME TO', -112, 31, 8], ['EL PASO', -62, 60, 14]] as const) {
    const p = at(wordPath(word, size), 0, y), n = word.length;
    c.do(() => {
      // Props behind, then the shadow they throw, the thickness of the letter, and its painted face.
      for (let i = 0; i < n; i++) if (word[i] !== ' ') for (const s of [-1, 1]) { const x = (i - (n - 1) / 2) * 5.9 * (size / 6) + s * size * 0.2; c.line(poly(x, y + size, x + 5, y + size + 17), '#5a3a44', 3, 0.8); }
      c.line(at(p, 7, 9), '#2a1440', w + 3, 0.4);
      c.line(at(p, 3, 4), '#8a4a54', w + 3);
      c.line(p, '#7a3f50', w + 4);
      c.line(p, '#fff6e2', w);
      for (let i = 0; i < n; i++) if (word[i] !== ' ') c.glow((i - (n - 1) / 2) * 5.9 * (size / 6), y + size / 2, size * 1.1, '#fff0c0', 0.5);
    });
  }
}
/** The Star on the Mountain: hundreds of bulbs, lit every night. */
function star(c: Cut, r: number) {
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, q = i % 2 ? r * 0.42 : r; pts.push([Math.cos(a) * q, Math.sin(a) * q]); }
  const p = poly(...pts.flat());
  c.line(p, '#5a3a44', 5, 0.5);
  c.glow(0, 0, r * 2.6, '#fff0c0', 0.6);
  pts.forEach(([x, y], i) => {
    const [X, Y] = pts[(i + 1) % 10], n = Math.round(Math.hypot(X - x, Y - y) / 8.5);
    for (let k = 0; k < n; k++) c.bulb(x + ((X - x) * k) / n, y + ((Y - y) * k) / n, 3.1, '#fff6d8');
  });
  c.line(p, '#ffffff', 2, 0.55);
}
/** One ridge of bare rock: peaks joined up, with folds running down from each. */
function ridge(c: Cut, h: number, tops: [x: number, y: number][], col: string, folds: number) {
  const all = [-1, 0, 1].flatMap((k) => tops.map(([x, y]) => [x + k * TILE, y] as [number, number])), p = new Path2D(), r = c.r;
  p.moveTo(-60, h + 30);
  const rim: [number, number][] = [];
  all.forEach(([x, y], i) => {
    if (i) {
      // The same small steps wherever a stretch repeats, so the ends meet.
      const [X, Y] = all[i - 1], n = 5;
      for (let q = 1; q < n; q++) rim.push([X + ((x - X) * q) / n, Y + ((y - Y) * q) / n + Math.sin((i % tops.length) * 7 + q * 2.6) * 6]);
    }
    rim.push([x, y]);
  });
  for (const [x, y] of rim) if (x > -80 && x < TILE + 80) p.lineTo(x, y);
  p.lineTo(TILE + 60, h + 30);
  p.closePath();
  c.do(() => c.put(p, col));
  c.do(() => {
    c.g.save();
    c.g.clip(p);
    // Bands of rock, tilted the way the Franklins are, then a sunny and a shaded side to every peak.
    for (let k = -3; k < 16; k++) for (let t = 0; t < 2; t++) c.dab(poly(-60, k * 44 + t * 9, TILE + 60, k * 44 - 0 + t * 9, TILE + 60, k * 44 + 7 + t * 13, -60, k * 44 + 7 + t * 13), t ? '#ffffff' : '#5a2c50', t ? 0.07 : 0.1);
    for (const [x, y] of all) {
      c.dab(poly(x, y - 4, x + folds, h, x + folds * 0.24, h, x - 8, y + 90, x + 10, y + 52), '#4a1c50', 0.17);
      c.dab(poly(x, y - 4, x - folds * 0.72, h, x - folds * 0.3, h, x - 22, y + 84, x - 6, y + 46), '#ffffff', 0.09);
      c.line(poly(x + 34, y + 60, x + folds * 0.55, h), '#4a1c50', 3, 0.14);
    }
    c.g.restore();
  });
  c.r = r;
}

const trolley: Live = {
  x: 430, y: -52, reach: 74, roam: 250, in: [1],
  draw(c) {
    c.put(box(-60, -20, 120, 46, 13), P.mint, 24); c.dab(box(-60, 3, 120, 9), P.cream); c.dab(box(-60, 14, 120, 4), P.coral);
    for (let i = 0; i < 6; i++) c.pane(-51 + i * 17.6, -14, 13, 14, 3);
    c.put(box(-46, -27, 92, 9, 4), P.cream, undefined, 0.5); c.line(poly(8, -27, 26, -48), P.brown, 3);
    for (const x of [-36, 36]) for (const q of [-9, 9]) c.put(disc(x + q, 28, 7), P.night, undefined, 0.4);
    c.bulb(-60, 8, 3); c.bulb(60, 8, 3);
  },
  move: (g, t) => g.translate(Math.sin(t * 0.22) * 240, 0),
};
const blades: Live = {
  x: 742, y: -198, reach: 52, in: [0], move: spin(0.9),
  draw(c) {
    for (let i = 0; i < 12; i++) c.at(0, 0, 1, () => c.put(poly(-3, -12, 3, -12, 9, -44, -5, -44), i % 2 ? P.cream : P.grey, undefined, 0.3), (i / 12) * Math.PI * 2);
    c.line(disc(0, 0, 30), P.brown, 2); c.put(disc(0, 0, 8), P.coral, undefined, 0.4);
  },
};
const lantern = (x: number, y: number, col: string): Live => ({
  x, y, reach: 60, in: [1, 2], move: (g: G, t: number) => { g.translate(0, -26); swing(0.09, 1.5, x)(g, t); g.translate(0, 26); },
  draw(c) { c.line(poly(0, -26, 0, -12), P.cream, 1.6, 0.8); c.put(disc(0, 2, 13, 15), col, 3); for (const q of [-6, 0, 6]) c.line(poly(q, -11, q * 1.2, 2, q, 15), P.cream, 1.3, 0.6); c.glow(0, 2, 50, col, 0.7); },
});

export const paso: Stage = {
  soil: '#9a6248', cloud: '#f4d4c8', sink: 420, bright: true,
  mood: [
    { tint: '#3a2a78', wash: 0.12, lamps: 0.06, sky: ['#3f8fd0', '#74b8dc', '#b4d8dc', '#ffe0ae'] },
    { tint: '#4a1c5c', wash: 0.22, lamps: 0.5, sky: ['#4a56b0', '#8a72c0', '#d98ca4', '#ffb878'] },
    { tint: '#1c1450', wash: 0.42, lamps: 1, sky: ['#1c1f5c', '#3a3482', '#74509a', '#d07a80'] },
  ],
  heaven(c, H) {
    spots(c, 70, H * 0.5);
    c.at(438, H - 760, 1, () => {
      for (const [r, a] of [[210, 0.1], [150, 0.14]] as const) c.dab(disc(0, 0, r), '#fff0c8', a);
      c.put(disc(0, 0, 92), '#ffc27a'); c.put(disc(0, 0, 72), '#ffd48c', undefined, 0.5); c.put(disc(0, 0, 50), '#ffe8b0', undefined, 0.5);
    });
  },
  layers: [
    {
      h: 210, speed: 0.1, haze: '#c0a0c8', far: 0.08, top: true,
      draw(c) {
        wrap(c, 225, 240, () => picado(c, -225, 225, 6, 62, 0));
        wrap(c, 675, 240, () => picado(c, -225, 225, 6, 46, 3));
      },
    },
    {
      h: 640, speed: 0.03, haze: '#a88ac0', far: 0.2,
      draw(c) {
        ridge(c, 640, [[60, 250], [190, 176], [330, 232], [500, 160], [650, 236], [790, 176]], '#9a78a4', 130);
        ridge(c, 640, [[20, 330], [150, 262], [285, 246], [430, 290], [545, 300], [664, 206], [775, 262], [880, 318]], ROCK, 150);
        wrap(c, 268, 230, () => c.at(0, 398, 1, () => welcome(c)), [0]);
        wrap(c, 664, 90, () => c.at(0, 316, 1, () => star(c, 70)), [0]);
        hill(c, 640, 560, [[2, 16, 1], [5, 7, 0]], '#a86a68');
        for (let i = 0; i < 60; i++) { const x = c.num(0, TILE), y = c.num(560, 610); wrap(c, x, 8, () => c.dab(dome(0, y, 5), SPINE, 0.8)); }
      },
    },
    {
      h: 400, speed: 0.2, haze: '#8a6ab0', far: 0.14,
      draw(c) {
        hill(c, 400, 320, [[2, 14, 0], [3, 9, 2]], '#c08468');
        // First the old mission and its village, then downtown, and last the city at night.
        wrap(c, 200, 130, () => c.at(0, 338, 0.88, () => mission(c)), [0]);
        for (const [x, w, h, wall, door] of [[402, 94, 62, ADOBE, P.sky], [508, 80, 84, CLAY, P.mint], [610, 100, 58, '#f0cda4', P.violet], [834, 90, 70, ADOBE, P.coral]] as const) wrap(c, x, 70, () => c.at(0, 342, 1, () => adobe(c, w, h, wall, door)), [0]);
        for (const [i, [x, w, h]] of ([[64, 104, 150], [174, 92, 196], [286, 108, 134], [402, 96, 220], [514, 104, 158], [632, 110, 186], [748, 98, 142], [850, 92, 204]] as const).entries()) wrap(c, x, 70, () => c.at(0, 352, 1, () => block(c, w, h, ['#c07860', '#d8a878', '#a8688a', '#c88a60', '#b86a6a'][i % 5], [P.coral, P.mint, P.lemon, P.sky][i % 4], i)), [1]);
        wrap(c, 230, 30, () => c.at(0, 270, 1, () => blade(c, 'PLAZA', '#8a3a68')), [1]);
        wrap(c, 690, 30, () => c.at(0, 276, 1, () => blade(c, 'TACOS', '#2f7a78')), [1]);
        for (const [i, [x, w, h]] of ([[50, 74, 150], [134, 62, 226], [214, 82, 178], [306, 66, 262], [388, 78, 200], [474, 70, 290], [560, 84, 168], [650, 64, 240], [734, 80, 196], [826, 72, 256]] as const).entries()) wrap(c, x, 60, () => c.at(0, 356, 1, () => tower(c, w, h * 0.8, ['#6a6ab4', '#8a6aac', '#5a7ab8', '#a0709c'][i % 4], i % 4)), [2]);
        c.do(() => c.put(box(-20, 352, TILE + 40, 70), '#a8705c'));
      },
      live: [trolley],
    },
    {
      h: 270, speed: 0.44, haze: '#6a4a98', far: 0.05,
      draw(c) {
        wrap(c, 742, 60, () => { // a windpump and its tank
          for (const s of [-1, 1]) c.line(poly(s * 27, 246, s * 6, 74), P.brown, 5);
          for (let k = 0; k < 4; k++) c.line(poly(-25 + k * 4, 224 - k * 40, 21 - k * 4, 186 - k * 40), P.brown, 2.6);
          c.put(poly(6, 68, 44, 57, 44, 81, 6, 75), P.coral, undefined, 0.5);
          c.put(box(34, 196, 62, 52, 5), P.sky, 70); for (const y of [208, 230]) c.line(poly(34, y, 96, y), P.brown, 2.4);
        }, [0]);
        wrap(c, 470, 60, () => { // the green sign at the city limit
          for (const x of [-34, 34]) c.put(box(x - 3, 150, 6, 100), P.grey);
          c.put(box(-54, 104, 108, 62, 6), '#2f8a68'); c.line(box(-50, 108, 100, 54, 5), P.cream, 2);
          c.line(at(wordPath('EL PASO', 13), 0, 117), P.cream, 2.6); c.line(at(wordPath('CITY LIMIT', 8), 0, 142), P.cream, 1.7);
        }, [0]);
        for (const [x, s] of [[70, 1], [330, 0.8], [600, 1.1]] as const) wrap(c, x, 110, () => c.at(0, 250, s, () => ocotillo(c, 1)), [0, 2]);
        for (const [x, s] of [[190, 1], [860, 0.86]] as const) wrap(c, x, 60, () => c.at(0, 250, s, () => yucca(c, 1)), [0, 2]);
        for (const [x, col] of [[120, P.coral], [560, P.mint]] as const) wrap(c, x, 90, () => { // market stalls
          c.put(box(-58, 188, 116, 62, 4), P.brown, 20); for (const q of [-56, 50]) c.put(box(q, 120, 6, 80), P.cream);
          for (let i = 0; i < 8; i++) { c.put(box(-68 + i * 17, 104, 17, 26), i % 2 ? P.cream : col, undefined, 0.4); c.put(dome(-59.5 + i * 17, 130, 8.5, true), i % 2 ? P.cream : col, undefined, 0.4); }
          for (let i = 0; i < 6; i++) c.put(disc(-42 + i * 17, 182, 9), [P.orange, P.lemon, P.leaf, P.pink][i % 4], undefined, 0.4);
          for (let i = 0; i < 6; i++) c.bulb(-52 + i * 21, 142, 2.6);
        }, [1]);
        for (const x of [250, 400, 700, 830]) wrap(c, x, 50, () => lamp(c, 0, 248, 128), [1, 2]);
        for (let i = 0; i < 18; i++) { const x = c.num(0, TILE), h = c.num(20, 29); wrap(c, x, 12, () => { peg(c, 0, 250, h); c.put(disc(0, 250 - h - 9, 11, 3), P.lemon, undefined, 0.3); c.put(dome(0, 250 - h - 9, 5.5), P.lemon, undefined, 0.3); }, [1]); }
        c.do(() => c.put(box(-20, 246, TILE + 40, 40), '#b87a58'));
      },
      live: [blades, lantern(320, -170, P.coral), lantern(480, -178, P.lemon), lantern(640, -170, P.mint), lantern(770, -176, P.pink)],
    },
    {
      h: 150, speed: 0.7, haze: '#4a2a78', far: 0,
      draw(c) {
        for (const [x, kind, s] of [[40, 0, 1], [150, 1, 26], [255, 2, 1], [350, 0, 0.8], [455, 2, 1.2], [540, 1, 20], [650, 0, 1.1], [745, 2, 0.9], [840, 1, 24]] as const) {
          wrap(c, x, 60, () => c.at(0, 134, 1, () => { if (kind === 0) pear(c, s); else if (kind === 1) barrel(c, s, P.lemon); else agave(c, s); }));
        }
        for (let i = 0; i < 22; i++) { const x = c.num(0, TILE), r = c.num(6, 14); wrap(c, x, 18, () => c.put(dome(0, 137, r, false, r * 0.7), [CLAY, ROCK, P.brown][i % 3], 2, 0.5)); }
        c.do(() => c.put(box(-20, 133, TILE + 40, 30), '#a4684c'));
      },
    },
    floor(1, '#ffd9a0', (c) => {
      // Sand over layers of rock, with a few old secrets in it.
      c.dab(box(-20, 0, TILE + 40, 110), '#cf9566');
      for (const [y, col] of [[30, '#b87a5a'], [56, '#d8a878'], [78, '#9a5e56']] as const) { const p = new Path2D(); p.moveTo(-20, 120); for (let x = -20; x <= TILE + 20; x += 10) p.lineTo(x, y + Math.sin((x / TILE) * Math.PI * 6 + y) * 5); p.lineTo(TILE + 20, 120); p.closePath(); c.dab(p, col); }
      for (let i = 0; i < 60; i++) c.dab(disc(8 + ((i * 163) % (TILE - 16)), 16 + ((i * 47) % 84), 1.6 + (i % 3)), i % 2 ? P.cream : '#7a4a4a', 0.45);
      for (const x of [170, 610]) c.at(x, 44, 1, () => { const p = new Path2D(); for (let a = 0; a < 13; a += 0.25) p.lineTo(Math.cos(a) * a * 1.1, Math.sin(a) * a * 1.1); c.line(p, P.cream, 3, 0.7); });
      c.at(400, 40, 1, () => { c.line(poly(-30, 0, 30, 0), P.cream, 3.4, 0.75); for (let i = 0; i < 6; i++) c.line(poly(-22 + i * 9, -11, -20 + i * 9, 0, -22 + i * 9, 11), P.cream, 2.4, 0.75); c.dab(disc(-38, 0, 9, 7), P.cream, 0.8); });
    }),
  ],
};
