import { TAU, mix, poly, reg } from './draw';
import { wordPath } from './font';
import { SECTION, SMOKE, blob, chug, lampPost, spin, wave, type Land, type Plot, type Toy } from './lands';
import { CARD as P, Cut, box, bush, disc, dome, house, petals } from './paper';
import { at } from './paso';

/** The three newest landscapes seen from above: an artist's studio, a diner's kitchen, and every holiday at once. */
const W = 600;
const PAINT = ['#5f9ae0', '#f39ac6', '#ffd966', '#6fc8a8', '#a78be0', '#f5a45c'];
const wood = (l: Plot, a: string, b: string, gap = 74) => { for (let y = 30; y < SECTION; y += 60) l.add(y, 31, 0, (c) => { for (let x = -20, i = 0; x < W + 20; x += gap, i++) { c.dab(box(x, -30, gap - 2, 61), i % 2 ? a : b); if ((i * 7 + y) % 4 < 2) c.line(new Path2D(`M${x + 12} -30Q${x + 30} 0 ${x + 14} 31`), '#1c0c40', 1.4, 0.12); } }); };
const checks = (l: Plot, s: number, a: string, b: string) => { for (let y = s / 2, r = 0; y < SECTION + s / 2; y += s, r++) { const odd = r % 2; l.add(y, s / 2 + 1, 0, (c) => { for (let x = -s, i = 0; x < W + s; x += s, i++) c.dab(box(x, -s / 2, s + 0.5, s + 0.5), (i + odd) % 2 ? a : b); }); } };

// --- the paintbox gallery -------------------------------------------------------------------
/** A tube of oils with a worm of paint squeezed out of it. */
const tube = (c: Cut, i: number) => c.at(0, 0, 1, () => {
  const col = PAINT[i % 6];
  const p = new Path2D('M0-26C14-40-14-46 2-62C10-70 22-62 16-54'); c.line(p, '#1c0c40', 15, 0.2); c.line(p, col, 12); c.line(p, '#ffffff', 3, 0.45);
  c.stand(poly(-14, -14, 14, -14, 18, 40, -18, 40), 8, '#d8dcec'); c.at(0, -8, 1, () => { c.dab(poly(-15, -2, 15, -2, 17, 26, -17, 26), col); c.dab(box(-9, 6, 18, 10, 2), P.cream, 0.9); c.put(box(-19, 35, 38, 7, 1), '#b8bcd4', undefined, 0.4); }); c.stand(box(-6, -27, 12, 14, 2), 7, P.night);
}, i * 1.1);
const brush = (c: Cut, i: number, len = 120) => c.at(0, 0, 1, () => {
  c.at(7, 8, 1, () => c.dab(box(-5, -len / 2, 10, len, 4), '#1c0c40', 0.28));
  c.put(new Path2D(`M-5 ${-len / 2 + 34}L-3 ${len / 2}Q0 ${len / 2 + 6} 3 ${len / 2}L5 ${-len / 2 + 34}Z`), [P.coral, '#5f8ac0', P.lemon, P.violet][i % 4], 0, 0.5); c.put(box(-7, -len / 2 + 14, 14, 24, 2), '#c8ccdc', 0, 0.3);
  c.put(new Path2D(`M-7 ${-len / 2 + 15}Q-11 ${-len / 2 - 6} 0 ${-len / 2 - 24}Q11 ${-len / 2 - 6} 7 ${-len / 2 + 15}Z`), P.brown, undefined, 0.3); c.dab(new Path2D(`M-8 ${-len / 2 + 2}Q-7 ${-len / 2 - 12} 0 ${-len / 2 - 24}Q7 ${-len / 2 - 12} 8 ${-len / 2 + 2}Z`), PAINT[(i * 5 + 1) % 6]);
}, i * 0.9 + 0.3);
const jar = (c: Cut, i: number) => { c.stand(disc(0, 0, 24), 34, '#a8d4e4'); c.at(0, -34, 1, () => { c.put(disc(0, 0, 24), '#d8f0f4', undefined, 0); c.dab(disc(0, 0, 19), mix(PAINT[i % 6], '#ffffff', 0.35)); for (let k = 0; k < 4; k++) c.at(0, 0, 1, () => { c.line(poly(0, 4, 5, -32), [P.coral, P.lemon, '#5f8ac0', P.brown][k], 4.5); c.put(new Path2D('M1-30Q0-42 7-50Q13-40 9-30Z'), PAINT[(i + k) % 6], undefined, 0.3); }, -0.9 + k * 0.62); }); };
/** What hangs in a museum like this: six little pictures of nothing you could name. */
const canvas = (c: Cut, w: number, h: number, i: number) => {
  c.dab(box(-w / 2, -h / 2, w, h), ['#f8e4c0', '#bfe0ec', '#f4c8d4', '#d8d0f0'][i % 4]);
  c.g.save(); c.g.clip(box(-w / 2, -h / 2, w, h));
  const k = i % 6, a = PAINT[i % 6], b = PAINT[(i + 2) % 6], d = PAINT[(i + 4) % 6];
  if (k === 0) { c.dab(disc(w * 0.18, -h * 0.16, h * 0.2), b); for (let q = 0; q < 3; q++) c.dab(new Path2D(`M${-w / 2} ${h * (0.1 + q * 0.14)}Q${-w * 0.1} ${h * (-0.12 + q * 0.18)} ${w / 2} ${h * (0.14 + q * 0.12)}V${h}H${-w / 2}Z`), [a, d, '#4f8f7c'][q]); }
  else if (k === 1) for (const [x, y, u, v, col] of [[-0.5, -0.5, 0.44, 0.6, a], [-0.02, -0.5, 0.52, 0.3, b], [-0.02, -0.14, 0.24, 0.64, P.cream], [0.26, -0.14, 0.24, 0.64, d], [-0.5, 0.16, 0.44, 0.34, P.night]] as const) c.dab(box(x * w + 1.5, y * h + 1.5, u * w - 3, v * h - 3), col);
  else if (k === 2) for (let q = 5; q > 0; q--) c.dab(disc(-w * 0.05 + q * 2, h * 0.04, q * h * 0.11), PAINT[(i + q) % 6]);
  else if (k === 3) { c.dab(box(-w * 0.14, h * 0.04, w * 0.28, h * 0.4, 5), '#5f8ac0'); for (const [x, y] of [[-0.2, -0.12], [0.04, -0.28], [0.22, -0.06]]) { c.line(poly(0, h * 0.06, x * w, y * h), '#4f9f7c', 3); c.at(x * w, y * h, 1, () => { c.dab(petals(6, h * 0.14), a); c.dab(disc(0, 0, h * 0.05), P.lemon); }); } }
  else if (k === 4) for (let q = 0; q < 16; q++) c.line(new Path2D(`M${((q * 37) % 100 - 50) * w * 0.01} ${((q * 61) % 100 - 50) * h * 0.01}q${(q % 5) * 7 - 14} ${(q % 3) * 9 - 9} ${(q % 7) * 6 - 18} ${(q % 4) * 8 - 10}`), PAINT[q % 6], 3.4);
  else { c.dab(poly(-w * 0.4, h * 0.4, -w * 0.05, -h * 0.36, w * 0.3, h * 0.4), a); c.dab(disc(w * 0.16, 0, h * 0.24), b, 0.85); c.dab(poly(-w * 0.4, -h * 0.3, w * 0.4, -h * 0.1, w * 0.36, h * 0.06), P.night, 0.8); }
  c.g.restore();
};
/** A free-standing wall with its pictures on the side we can see. */
const wall = (c: Cut, w: number, i: number) => {
  c.stand(box(-w / 2, -8, w, 16, 1), 74, '#f0e8ec'); c.dab(box(-w / 2, -66, w, 74), '#e8dce8'); c.dab(box(-w / 2, 0, w, 8), '#a890b0', 0.7);
  const n = Math.max(1, Math.floor(w / 72)); for (let k = 0; k < n; k++) c.at((k - (n - 1) / 2) * (w / n), -32, 1, () => { const a = w / n - 18, b = 40 + ((k + i) % 2) * 6; c.put(box(-a / 2 - 5, -b / 2 - 5, a + 10, b + 10, 2), P.brass, undefined, 0.6); canvas(c, a, b, i + k); c.glow(0, 0, 70, '#fff0d0', 0.5); });
};
const statue = (c: Cut, i: number) => {
  c.stand(box(-18, -16, 36, 32, 2), 22, '#e8dce8');
  c.at(0, -24, 1, () => { const col = ['#f4ecf4', P.brass, '#8fc8c0'][i % 3];
    if (i % 3 === 0) { c.stand(blob(c, 13), 20, col); c.at(0, -20, 1, () => { c.stand(disc(0, 0, 9), 12, col); }); }
    else if (i % 3 === 1) for (let k = 0; k < 4; k++) c.at(0, -k * 12, 1, () => c.stand(box(-11 + k * 1.5, -9 + k, 22 - k * 3, 18 - k * 2, 2), 11, k % 2 ? P.lemon : col), k * 0.5);
    else { c.line(new Path2D('M-12 2C-26-34 24-30 6-50C-6-64-22-44-4-34'), mix(col, P.night, 0.4), 11); c.line(new Path2D('M-12 0C-26-36 24-32 6-52C-6-66-22-46-4-36'), col, 9); } });
};
const mobile: Toy = { reach: 58, move: spin(0.4), draw(c) { for (let i = 0; i < 5; i++) c.at(0, 0, 1, () => { c.line(poly(0, 0, 0, -44), P.night, 2.4); c.at(0, -44, 1, () => c.put([disc(0, 0, 12), poly(-13, 9, 0, -14, 13, 9), box(-10, -10, 20, 20, 2), petals(3, 13), reg(6, 13)][i], PAINT[i], 0)); }, (i / 5) * TAU); c.put(disc(0, 0, 6), P.cream, undefined, 0.4); } };
const stroke = (l: Plot, y: number, i: number) => { // one broad sweep of a very big brush
  const x = l.c.num(-40, W * 0.6), w = l.c.num(190, 340), col = PAINT[i % 6], tilt = l.c.num(-0.5, 0.5);
  l.add(y, 130, 0.2, (c) => c.at(x, 0, 1, () => { for (let k = 0; k < 9; k++) { const q = -28 + k * 7, p = new Path2D(`M${(k * 13) % 26} ${q}Q${w * 0.4} ${q - 34} ${w - ((k * 19) % 40)} ${q + 6}`); c.line(p, mix(col, k % 2 ? '#ffffff' : P.night, k % 3 ? 0.08 : 0.2), 8.5, 0.92); } }, tilt));
};
const gallery: Land = {
  ground: ['#c8946c', '#b8a8c4', '#6f9cc8'], cloud: '#ffffff',
  mood: [{ tint: '#4a2050', wash: 0.16, lamps: 0.2 }, { tint: '#2c1c5c', wash: 0.2, lamps: 0.8 }, { tint: '#20205c', wash: 0.14, lamps: 0.3 }],
  path: wave(300, 58, 1500, 18, 600), wide: 48,
  road: [['#6fa8e0', '#5088c8'], ['#b85c84', P.brass], ['#ffd966', '#f0b050']],
  gate: [[P.brass, P.cream], [P.violet, P.lemon]],
  lay(l, z, s) {
    const side = s % 2 ? 1 : -1;
    if (z === 0) {
      wood(l, '#c08a64', '#cc9a74');
      for (const [i, y] of [140, 390, 640, 900, 1120].entries()) { const x = l.c.num(60, W - 60), turn = l.c.num(-0.4, 0.4); l.add(y, 130, 0.3, (c) => c.at(x, 0, 1, () => { c.put(box(-84, -64, 168, 128, 1), P.cream, undefined, 0.7); if (i % 2) for (let k = 0; k < 9; k++) c.line(new Path2D(`M${-60 + k * 13} ${-30 + ((k * 23) % 50)}q14-18 24 4t22 6`), '#8a7a9c', 1.8, 0.5); else c.at(0, 0, 1, () => canvas(c, 136, 98, i + s)); }, turn)); }
      l.inlay(46, (c, i) => c.line(poly(-12 + (i % 3) * 8, -14, -10 + (i % 3) * 8, 14), '#ffffff', 3, 0.35)); // bristle marks
      l.mark(side, 250, 88, (c) => { // a palette as big as a table
        const p = new Path2D('M-70 10C-84-50-14-70 44-54C92-40 84 20 50 28C24 34 30 56 0 60C-40 64-62 44-70 10Z'); c.stand(p, 10, '#d8a070'); c.at(0, -10, 1, () => { c.dab(disc(-34, 28, 12), '#8a5a4c'); for (const [i, [x, y]] of ([[-44, -10], [-16, -34], [18, -38], [48, -22], [52, 4], [8, 8]] as const).entries()) { c.put(blob(c, 15), PAINT[i], undefined, 0); c.g.save(); c.g.translate(x, y); c.put(blob(c, 14), PAINT[i], undefined, 0.5); c.dab(disc(-4, -4, 3.4), '#ffffff', 0.6); c.g.restore(); } });
      });
      l.mark(-side, 520, 82, (c) => { // a tin of watercolours, lid open
        c.stand(box(-72, -54, 144, 60, 6), 5, '#e8ecf4'); c.stand(box(-72, 6, 144, 56, 6), 12, P.night); c.at(0, -12, 1, () => { for (let i = 0; i < 8; i++) c.put(box(-64 + (i % 4) * 33, 12 + (i >> 2) * 23, 28, 19, 3), [...PAINT, P.coral, P.leaf][i], undefined, 0.3); }); for (let i = 0; i < 3; i++) c.dab(blob(c, 14), PAINT[i + 1], 0.25);
      });
      l.mark(side, 800, 60, (c) => { c.stand(box(-50, -34, 100, 74, 3), 10, '#8fc0a8'); c.at(0, -10, 1, () => { for (let x = -40; x <= 40; x += 10) c.line(poly(x, -28, x, 34), '#ffffff', 1.2, 0.5); for (let y = -24; y < 36; y += 10) c.line(poly(-44, y, 44, y), '#ffffff', 1.2, 0.5); c.put(poly(-30, 26, 26, 26, -30, -22), P.lemon, undefined, 0.6); c.dab(poly(-20, 18, 4, 18, -20, -4), '#8fc0a8'); }); }); // cutting mat, set square
      l.ride(-side, 1010, mobile, (c) => c.put(disc(0, 0, 30), P.cream, undefined, 0.4));
      l.scatter(9, 30, jar); l.scatter(9, 34, tube); l.scatter(9, 40, (c, i) => brush(c, i, 96));
      l.scatter(14, 24, (c, i) => c.at(0, 0, 1, () => { c.at(4, 5, 1, () => c.dab(box(-26, -5, 52, 10, 2), '#1c0c40', 0.28)); c.put(box(-24, -5, 42, 10, 1), PAINT[i % 6], undefined, 0.4); c.dab(box(-24, -1.5, 42, 3), '#ffffff', 0.35); c.put(poly(18, -5, 30, 0, 18, 5), '#f0d0a0', undefined, 0.2); c.dab(poly(26, -1.8, 31, 0, 26, 1.8), PAINT[i % 6]); c.dab(box(-29, -5, 6, 10, 2), P.pink); }, i * 1.7));
      l.scatter(24, 14, (c, i) => { c.put(blob(c, c.num(8, 15)), PAINT[(i * 5) % 6], undefined, 0.3); c.dab(disc(-3, -3, 2.4), '#ffffff', 0.6); }, 1.6);
    } else if (z === 1) {
      checks(l, 60, '#c0b0cc', '#b0a0c0');
      for (const [i, [n, y, w]] of ([[side, 190, 210], [-side, 330, 170], [side, 540, 190], [-side, 700, 210], [side, 900, 170], [-side, 1080, 190]] as const).entries()) { const x = n < 0 ? w / 2 - 14 : W + 14 - w / 2, gap = 24 + 14, X = n < 0 ? Math.min(x, l.at(y) - gap - w / 2) : Math.max(x, l.at(y) + gap + w / 2); l.hold(X, y - 20, w * 0.42); l.add(y, 130, 2, (c) => c.at(X, 0, 1, () => wall(c, w, i * 2 + s))); }
      l.ride(-side, 520, mobile, (c) => c.put(disc(0, 0, 44), '#8a78a8', undefined, 0.4));
      l.scatter(9, 32, statue);
      l.scatter(7, 30, (c) => { c.stand(box(-30, -9, 60, 20, 5), 10, '#8a5c9c'); c.at(0, -10, 1, () => { for (const x of [-15, 0, 15]) c.dab(disc(x, 1, 2), P.brass); }); }); // benches
      l.scatter(16, 11, (c, i) => { c.stand(disc(0, 0, 6), 3, P.brass); c.stand(disc(0, 0, 2.4), 18, P.brass); c.at(0, -19, 1, () => c.bulb(0, 0, 3.4, i % 2 ? P.lemon : P.cream)); });
      l.scatter(8, 20, (c) => { c.stand(disc(0, 0, 14), 14, '#e8dce8'); c.at(0, -14, 1, () => bush(c, 0, 0, 17, P.leaf)); });
    } else {
      for (let y = 40, i = 0; y < SECTION; y += 62, i++) stroke(l, y, i + s);
      for (let i = 0; i < 26; i++) { const x = l.c.num(0, W), y = l.c.r() * SECTION, col = PAINT[(i * 5) % 6]; l.add(y, 60, 0.3, (c) => c.at(x, 0, 1, () => { for (let k = 0; k < 7; k++) c.dab(disc(c.num(-44, 44), c.num(-44, 44), c.num(2, 9)), col, 0.9); })); }
      l.mark(side, 220, 86, (c) => { // a sun, laid on with a knife
        for (let i = 0; i < 16; i++) c.at(0, 0, 1, () => c.put(new Path2D('M-8-44Q-2-66 4-84Q12-62 9-44Z'), i % 2 ? P.lemon : P.orange, undefined, 0.5), (i / 16) * TAU); c.stand(disc(0, 0, 46), 6, '#ffd890'); c.at(0, -6, 1, () => { for (let r = 38; r > 6; r -= 9) c.line(disc(0, 0, r), r % 2 ? '#ffffff' : P.orange, 4.5, 0.6, [r * 1.3, 7]); });
      });
      l.mark(-side, 470, 84, (c) => { for (let k = 0; k < 6; k++) c.at(Math.cos(k * 1.2) * k * 7, Math.sin(k * 1.2) * k * 7, 1, () => c.stand(blob(c, 62 - k * 9), 7, PAINT[(k + s) % 6])); }); // colours climbing on colours
      l.mark(side, 720, 78, (c) => { c.stand(box(-62, -56, 124, 112, 2), 8, P.brass); c.at(0, -8, 1, () => canvas(c, 104, 92, s + 5)); });
      l.ride(-side, 920, mobile);
      l.mark(side, 1080, 70, (c) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; c.at(Math.cos(a) * 40, Math.sin(a) * 34, 1, () => c.stand(disc(0, 0, 17), 8 + (i % 3) * 7, PAINT[i % 6])); } });
      l.scatter(16, 30, (c, i) => { const col = PAINT[i % 6]; c.put(blob(c, 28), mix(col, P.night, 0.14), undefined, 0.8); c.at(-2, -4, 1, () => c.put(blob(c, 20), col, undefined, 0.3)); c.dab(disc(-8, -10, 4), '#ffffff', 0.6); });
      l.scatter(12, 26, (c, i) => { const p = new Path2D(); for (let a = 0; a < 15; a += 0.4) p.lineTo(Math.cos(a) * a * 1.6, Math.sin(a) * a * 1.6); c.line(p, '#1c0c40', 8, 0.2); c.line(p, PAINT[(i + 3) % 6], 6); });
      l.scatter(5, 40, (c, i) => brush(c, i, 100));
    }
    l.scatter(30, 5, (c, i) => c.dab(disc(0, 0, c.num(2, 5)), PAINT[i % 6], 0.7), 1.3);
  },
};

// --- the blue plate diner ----------------------------------------------------------------------
const CHROME = '#c0ccdc', TEAL = '#5fb8b8', KETCH = '#d8606c';
/** Dinner, as served. */
const plate = (c: Cut, i: number, r = 20) => {
  c.stand(disc(0, 0, r), 3, '#f4f4fc'); c.at(0, -3, 1, () => {
    c.line(disc(0, 0, r * 0.76), '#7fb8ea', 2, 0.8);
    const k = i % 5;
    if (k === 0) { c.put(box(-r * 0.6, -r * 0.4, r * 0.7, r * 0.7, 3), '#a86848', undefined, 0.3); for (let q = 0; q < 7; q++) c.dab(disc(r * 0.34 + (q % 3) * 4 - 3, -r * 0.3 + q * 2.4, 2.4), P.leaf); c.dab(disc(0, r * 0.42, r * 0.2), P.lemon); }
    else if (k === 1) { const p = new Path2D(); for (let a = 0; a < 26; a += 0.4) p.lineTo(Math.cos(a * 1.7) * r * 0.5, Math.sin(a * 2.3) * r * 0.46); c.line(p, '#f0d090', 2.6); c.dab(disc(0, 0, r * 0.3), KETCH); for (const [x, y] of [[-3, -2], [4, 2]]) c.put(disc(x, y, 4), '#9a5c44', undefined, 0.2); }
    else if (k === 2) { c.put(disc(0, 0, r * 0.62), '#e8b068', undefined, 0.3); c.dab(disc(0, 0, r * 0.48), '#d8944c'); c.dab(box(-4, -4, 8, 8, 1), P.lemon); }
    else if (k === 3) { c.put(poly(-r * 0.5, r * 0.4, r * 0.5, r * 0.4, 0, -r * 0.6), '#f4d8a0', undefined, 0.3); c.dab(poly(-r * 0.36, r * 0.28, r * 0.36, r * 0.28, 0, -r * 0.42), P.lemon); for (const [x, y] of [[-4, 3], [4, 2], [0, -4]]) c.dab(disc(x, y, 2.4), KETCH); }
    else { c.put(blob(c, r * 0.66), P.leaf, undefined, 0.3); for (let q = 0; q < 4; q++) c.dab(disc(Math.cos(q * 1.6) * r * 0.34, Math.sin(q * 1.6) * r * 0.34, 3.6), q % 2 ? P.coral : P.lemon); }
  });
};
const table = (c: Cut, i: number) => { // a booth: two padded seats and supper between them
  for (const y of [-46, 40]) { c.stand(box(-40, y, 80, 20, 7), 15, KETCH); c.at(0, y - 15, 1, () => { for (const x of [-20, 0, 20]) c.line(poly(x, 3, x, 17), '#ffffff', 1.6, 0.35); }); }
  c.stand(box(-36, -19, 72, 48, 5), 17, TEAL); c.at(0, -17, 1, () => { c.line(box(-33, -16, 66, 42, 4), CHROME, 2.6); c.at(-16, 5, 1, () => plate(c, i, 14)); c.at(17, 5, 1, () => plate(c, i + 2, 14)); c.stand(disc(0, -9, 3.4), 9, i % 2 ? KETCH : P.lemon); });
};
const stool: (c: Cut) => void = (c) => { c.stand(disc(0, 0, 5), 14, CHROME); c.at(0, -14, 1, () => { c.stand(disc(0, 0, 14), 5, CHROME); c.at(0, -5, 1, () => { c.dab(disc(0, 0, 12), KETCH); c.dab(disc(-3, -3, 4), '#ffffff', 0.3); }); }); };
const pan = (c: Cut, i: number) => { c.put(box(-4, 18, 8, 34, 3), P.night, undefined, 0.6); c.stand(disc(0, 0, 25), 8, '#4c4c74'); c.at(0, -8, 1, () => { c.dab(disc(0, 0, 20), '#34345c'); if (i % 3 === 0) { c.put(blob(c, 15), '#ffffff', undefined, 0.2); c.dab(disc(0, 0, 6), P.lemon); } else if (i % 3 === 1) for (const q of [-8, 0, 8]) c.put(new Path2D(`M-14 ${q}q7-5 14 0t14 0`), P.coral, undefined, 0), c.line(new Path2D(`M-14 ${q}q7-5 14 0t14 0`), '#c8685c', 5), c.line(new Path2D(`M-14 ${q}q7-5 14 0t14 0`), '#f4c8a8', 1.6); else for (let k = 0; k < 9; k++) c.dab(disc(Math.cos(k * 2.4) * (4 + k), Math.sin(k * 2.4) * (4 + k), 3.6), [P.leaf, P.lemon, P.coral][k % 3]); }); };
const bench = (l: Plot, n: number, y: number, top: (c: Cut) => void) => l.mark(n, y, 84, (c) => { c.stand(box(-82, -40, 164, 82, 3), 26, CHROME); c.at(0, -26, 1, () => { c.dab(box(-78, -36, 156, 74, 2), '#d8e2ee'); c.line(poly(-70, -28, 20, -28), '#ffffff', 3, 0.7); top(c); }); });
const spinBoard: Toy = { reach: 62, move: spin(0.5), draw(c) { c.put(disc(0, 0, 54), '#c89468'); c.line(disc(0, 0, 49), '#8a5a4c', 2, 0.5); for (let i = 0; i < 6; i++) c.at(Math.cos((i / 6) * TAU) * 34, Math.sin((i / 6) * TAU) * 34, 1, () => plate(c, i, 13)); c.put(disc(0, 0, 9), P.brass, undefined, 0.4); } };
const AWN = [P.coral, TEAL, P.lemon, P.violet, P.leaf];
const stall = (c: Cut, i: number) => { // street food: a counter, a grill, an awning
  c.stand(box(-44, -24, 88, 52, 3), 22, '#b8806c'); c.at(0, 10, 1, () => { c.dab(box(-40, -18, 80, 18, 2), '#f4d8a8'); for (let k = 0; k < 5; k++) c.dab(disc(-30 + k * 15, -9, 5), [P.coral, P.leaf, P.lemon, '#a86848', P.cream][(k + i) % 5]); c.glow(0, -8, 90, '#ffc070', 0.6); });
  c.at(0, -26, 1, () => { for (let k = 0; k < 7; k++) { const x = -52 + k * 15; c.put(box(x, -26, 15, 40), k % 2 ? P.cream : AWN[i % 5], undefined, 0.4); c.put(dome(x + 7.5, 14, 7.5, true), k % 2 ? P.cream : AWN[i % 5], undefined, 0.4); } });
};
const lantern = (c: Cut, i: number) => { c.dab(disc(8, 22, 10), '#1c0c40', 0.25); c.put(disc(0, -10, 13, 11), [P.coral, P.orange, P.lemon][i % 3], 2, 0.5); for (const x of [-5, 0, 5]) c.line(new Path2D(`M${x} -20Q${x * 1.9} -10 ${x} 0`), '#ffffff', 1.4, 0.5); c.dab(box(-5, -22, 10, 3), P.night); c.dab(box(-5, 0, 10, 3), P.night); c.glow(0, -10, 70, '#ffb860', 0.75); };
const trolley = (i: number) => (c: Cut) => { c.dab(box(-13, -17, 32, 44, 5), '#1c0c40', 0.28); c.put(box(-16, -22, 32, 44, 5), CHROME, undefined, 0.5); c.put(box(-13, -19, 26, 38, 3), '#e8eef6', undefined, 0); for (const y of [-9, 9]) c.at(0, y, 1, () => plate(c, i + y, 9)); };
const diner: Land = {
  ground: ['#88b8c0', '#8c9cb4', '#54568c'], cloud: '#f4f4fc',
  mood: [{ tint: '#24285c', wash: 0.18, lamps: 0.3 }, { tint: '#20245c', wash: 0.18, lamps: 0.6 }, { tint: '#180e44', wash: 0.3, lamps: 1 }],
  path: wave(300, 40, 1700, 12, 640), wide: 58,
  road: [['#5a7ca8', CHROME, P.cream], ['#6c7c98', '#a8b4c8'], ['#4a4a74', '#7c78a4', P.lemon]],
  gate: [[CHROME, KETCH], [P.coral, P.lemon]],
  riders: [{ reach: 32, gap: 520, speed: -28, lane: 12, in: [0, 1], draw: trolley(0) }, { reach: 32, gap: 580, speed: 32, lane: -12, in: [0, 1], draw: trolley(2) }, { reach: 32, gap: 560, speed: -24, lane: 12, in: [2], draw: trolley(1) }],
  lay(l, z, s) {
    const side = s % 2 ? 1 : -1;
    if (z === 0) {
      checks(l, 50, '#9cc8cc', '#7cacb8');
      l.mark(side, 230, 92, (c) => { // the counter, and pie under glass
        c.stand(box(-88, -34, 176, 48, 10), 26, KETCH); c.at(0, -26, 1, () => { c.put(box(-88, -34, 176, 48, 10), P.cream, undefined, 0); c.line(box(-84, -30, 168, 40, 8), CHROME, 3); c.at(-48, -10, 1, () => { c.stand(disc(0, 0, 21), 5, CHROME); c.at(0, -5, 1, () => { c.put(disc(0, 0, 16), '#e0a868', undefined, 0.3); for (let i = 0; i < 6; i++) c.line(poly(0, 0, Math.cos(i * 1.05) * 15, Math.sin(i * 1.05) * 15), '#a8684c', 1.6); c.dab(disc(0, -4, 18), '#ffffff', 0.25); }); }); c.at(6, -10, 1, () => plate(c, 2, 16)); c.at(50, -12, 1, () => { c.stand(box(-15, -10, 30, 22, 3), 18, CHROME); c.at(0, -18, 1, () => c.dab(disc(0, 0, 6), P.night)); }); }); for (const x of [-60, -20, 20, 60]) c.at(x, 40, 1, () => stool(c));
      });
      l.mark(-side, 470, 70, (c) => { // the jukebox
        c.stand(box(-40, -28, 80, 56, 8), 62, P.violet); c.at(0, 28, 1, () => { c.line(new Path2D('M-34 0V-34A34 26 0 0 1 34-34V0'), P.lemon, 6); c.line(new Path2D('M-25 0V-32A25 18 0 0 1 25-32V0'), P.pink, 5); c.dab(box(-18, -34, 36, 20, 3), '#fff0c0'); c.glow(0, -28, 110, P.pink, 0.6); for (let k = 0; k < 5; k++) c.bulb(-16 + k * 8, -7, 2.4, [P.lemon, P.mint, P.pink][k % 3]); });
      });
      l.ride(side, 700, spinBoard, (c) => c.put(disc(0, 0, 60), '#5a7ca8', undefined, 0.6));
      l.mark(-side, 890, 84, (c) => { c.stand(box(-76, -30, 152, 60, 6), 10, P.night); c.at(0, -10, 1, () => { c.line(box(-70, -25, 140, 50, 5), KETCH, 3.4); c.line(at(wordPath('EAT', 26), 0, -13), P.lemon, 5.5); c.glow(0, 0, 130, P.lemon, 0.6); }); }); // the sign, down for repairs
      l.scatter(17, 48, table);
      l.scatter(9, 17, stool);
      l.scatter(14, 17, (c, i) => c.at(0, 0, 1, () => { c.put(box(-14, -18, 28, 36, 2), P.cream, undefined, 0.5); c.dab(box(-11, -14, 22, 6), [KETCH, TEAL][i % 2]); for (let k = 0; k < 4; k++) c.line(poly(-10, -3 + k * 5, 8 - (k % 2) * 5, -3 + k * 5), '#7a6a8c', 1.6, 0.6); }, i * 1.3), 1.6);
    } else if (z === 1) {
      checks(l, 40, '#96a6bc', '#8a9ab2');
      bench(l, side, 180, (c) => { for (const [i, [x, y]] of ([[-48, -12], [2, -14], [50, -10]] as const).entries()) c.at(x, y, 0.92, () => pan(c, i)); }); // the stove
      const sx = side < 0 ? 100 : 500; chug(l, sx, 110, SMOKE('#f4f4fc'));
      bench(l, -side, 380, (c) => { // chopping
        c.stand(box(-62, -26, 84, 52, 4), 6, '#d8a070'); c.at(-20, -6, 1, () => { for (let i = 0; i < 6; i++) c.put(disc(-28 + i * 9, 6, 8), i % 2 ? P.coral : '#e8806c', undefined, 0.3); for (let i = 0; i < 8; i++) c.dab(box(-30 + i * 7, -16, 4, 10, 1), P.leaf); }); c.at(48, 0, 1, () => { c.put(poly(-10, -30, 8, -30, 12, 10, -10, 10), '#e8eef6', 0); c.put(box(-8, 10, 14, 24, 3), P.night, undefined, 0.3); }, 0.2);
      });
      l.ride(side, 580, spinBoard, (c) => c.stand(box(-58, -58, 116, 116, 8), 12, '#a8b4c8'));
      l.mark(-side, 720, 80, (c) => { // stock pots
        for (const [x, y, r, col] of [[-34, -16, 36, '#e8c868'], [36, 14, 32, KETCH]] as const) c.at(x, y, 1, () => { c.stand(disc(0, 0, r), 34, CHROME); for (const q of [-1, 1]) c.put(box(q * r - 6, -20, 12, 9, 3), P.night, undefined, 0.4); c.at(0, -34, 1, () => { c.dab(disc(0, 0, r - 5), col); for (let k = 0; k < 6; k++) c.dab(disc(Math.cos(k * 2) * r * 0.5, Math.sin(k * 2) * r * 0.5, 4), k % 2 ? P.leaf : P.cream, 0.85); }); });
      });
      bench(l, side, 900, (c) => { for (let i = 0; i < 6; i++) c.at(-54 + i * 21, ((i % 2) - 0.5) * 26, 1, () => plate(c, i, 15)); }); // the pass
      bench(l, -side, 1080, (c) => { c.put(box(-60, -26, 54, 48, 4), P.night, undefined, 0.3); for (let i = 0; i < 5; i++) c.line(poly(-54, -18 + i * 8, -12, -18 + i * 8), '#8c9cb8', 3); c.glow(-34, -2, 90, P.orange, 0.7); for (let i = 0; i < 3; i++) c.put(box(-54 + i * 14, -20, 9, 34, 4), '#b86c50', undefined, 0.3); c.at(38, 0, 1, () => { c.stand(disc(0, 0, 22), 12, P.mint); c.at(0, -12, 1, () => c.dab(disc(0, 0, 17), P.cream)); }); }); // the grill
      l.scatter(12, 32, (c, i) => { c.stand(box(-26, -20, 52, 40, 3), 20 + (i % 3) * 8, ['#d8a070', '#8fb8a8', '#c0ccdc'][i % 3]); c.at(0, -20 - (i % 3) * 8, 1, () => { for (let k = 0; k < 8; k++) c.put(disc(-17 + (k % 4) * 11, k < 4 ? -8 : 7, 6), [P.coral, P.leaf, P.lemon, '#a86848'][(i + (k >> 2)) % 4], undefined, 0.3); }); }); // crates
      l.scatter(8, 24, pan);
      l.scatter(16, 13, (c, i) => (i % 2 ? c.stand(disc(0, 0, 8), 16, [KETCH, P.lemon, P.leaf][i % 3]) : c.stand(box(-10, -7, 20, 14, 2), 10, P.cream)));
    } else {
      l.patches(8, ['#60629c', '#484a7c'], 60, 120);
      for (let y = 150; y < SECTION; y += 210) l.add(y, 60, 3, (c) => { const p = new Path2D(); p.moveTo(-20, -34); p.quadraticCurveTo(150, 20, 300, -30); p.quadraticCurveTo(450, 20, W + 20, -34); c.at(8, 26, 1, () => c.line(p, '#0c0830', 3, 0.3)); c.line(p, P.night, 2.4); for (let i = 0; i < 8; i++) { const x = 38 + i * 75, u = ((x % 300) / 300) * 2 - 1; if (Math.abs(x - 300) > 60) c.at(x, -5 - u * u * 24 + 18, 0.85, () => lantern(c, i)); } });
      l.mark(side, 260, 84, (c) => { // steamers stacked for the queue
        c.stand(box(-70, -36, 140, 74, 4), 20, '#b8806c'); c.at(0, -20, 1, () => { for (const [x, n] of [[-42, 3], [4, 4], [46, 2]]) for (let k = 0; k < n; k++) c.at(x, -k * 13, 1, () => { c.stand(disc(0, 0, 22), 12, '#e0b478'); if (k === n - 1) c.at(0, -12, 1, () => { c.dab(disc(0, 0, 18), '#c89058'); for (let q = 0; q < 5; q++) c.at(Math.cos(q * 1.257) * 10, Math.sin(q * 1.257) * 10, 1, () => { c.put(disc(0, 0, 6), P.cream, undefined, 0.2); c.line(petals(4, 2.4), '#c8a888', 0.8); }); }); }); });
      });
      chug(l, side < 0 ? 100 : 500, 180, SMOKE('#e8e4f4'));
      l.ride(-side, 560, spinBoard, (c) => c.stand(disc(0, 0, 60), 10, P.coral));
      l.mark(side, 800, 80, (c) => { // a food truck
        c.stand(box(-66, -34, 132, 70, 9), 44, TEAL); c.at(0, 36, 1, () => { c.dab(box(-46, -40, 64, 24, 2), '#ffe8b0'); c.glow(-14, -28, 110, '#ffc070', 0.8); for (let k = 0; k < 6; k++) c.put(box(-50 + k * 12, -48, 12, 14, 1), k % 2 ? P.cream : P.coral, undefined, 0.3); c.dab(box(30, -38, 24, 18, 3), P.night); for (const x of [-42, 42]) c.put(disc(x, 0, 11), P.night, undefined, 0.3), c.dab(disc(x, 0, 5), CHROME); }); c.at(0, -46, 1, () => { c.line(at(wordPath('TACOS', 17), 0, -10), P.cream, 4); });
      });
      l.scatter(19, 50, stall);
      l.scatter(12, 22, (c, i) => { c.stand(disc(0, 0, 17), 14, '#d8a070'); c.at(0, -14, 1, () => plate(c, i, 12)); for (const x of [-24, 24]) c.at(x, 4, 1, () => c.stand(disc(0, 0, 7), 8, P.violet)); });
      l.scatter(9, 9, lampPost);
    }
    l.scatter(26, 5, (c, i) => c.at(0, 0, 1, () => c.dab([poly(-5, 4, 5, 4, 0, -5), box(-6, -1.6, 12, 3.2, 1), disc(0, 0, 3)][i % 3], [P.lemon, P.cream, P.leaf][i % 3], 0.6), i), 1.3);
  },
};

// --- the holiday mash-up ------------------------------------------------------------------------
const GOURD = '#f0a050', SNOW = '#f4f6fc', BRIGHT = ['#f39ac6', '#ffd966', '#7fd6b4', '#7fb8ea', '#a78be0', '#f58a78'];
const pumpkin = (c: Cut, r: number, face: boolean) => {
  c.stand(disc(0, 0, r, r * 0.84), r * 0.5, GOURD); c.at(0, -r * 0.5, 1, () => { for (const q of [-0.55, 0, 0.55]) c.line(new Path2D(`M${q * r * 0.5} ${-r * 0.8}Q${q * r * 1.7} 0 ${q * r * 0.5} ${r * 0.8}`), '#c8703c', 2, 0.6); c.stand(box(-2.5, -3, 5, 6), 9, '#6f9a5c'); });
  if (face) c.at(0, r * 0.5, 1, () => { c.dab(poly(-r * 0.5, -r * 0.44, -r * 0.2, -r * 0.44, -r * 0.35, -r * 0.76), '#ffe89c'); c.dab(poly(r * 0.5, -r * 0.44, r * 0.2, -r * 0.44, r * 0.35, -r * 0.76), '#ffe89c'); c.dab(new Path2D(`M${-r * 0.55} ${-r * 0.24}Q0 ${r * 0.2} ${r * 0.55} ${-r * 0.24}Q0 ${r * 0.0} ${-r * 0.55} ${-r * 0.24}Z`), '#ffe89c'); c.glow(0, -r * 0.3, r * 3, '#ffc060', 0.7); });
};
const present = (c: Cut, i: number, s = 18) => { const col = BRIGHT[i % 6], rib = i % 2 ? P.cream : P.lemon; c.stand(box(-s, -s * 0.8, s * 2, s * 1.6, 2), 12 + (i % 3) * 7, col); c.dab(box(-3, s * 0.8 - 12 - (i % 3) * 7, 6, 12 + (i % 3) * 7), rib); c.at(0, -12 - (i % 3) * 7, 1, () => { c.dab(box(-3, -s * 0.8, 6, s * 1.6), rib); c.dab(box(-s, -3, s * 2, 6), rib); for (const q of [-1, 1]) c.put(new Path2D(`M0 0C${q * 4}-14 ${q * 17}-14 ${q * 15}-3C${q * 13} 4 ${q * 5} 3 0 0Z`), rib, undefined, 0.4); }); };
const fir = (c: Cut, s: number, i: number, snow: boolean) => { for (let k = 0; k < 4; k++) c.at(0, -k * s * 0.45, 1, () => { c.stand(reg(9, s * (1 - k * 0.23), k * 0.5, 0.8), s * 0.42, i % 3 ? P.pine : '#4f9f84'); if (snow) c.at(0, -s * 0.42, 1, () => c.dab(reg(9, s * (0.66 - k * 0.17), k * 0.5, 0.7), SNOW, 0.8)); for (let q = 0; q < 6; q++) c.bulb(Math.cos(q * 1.047 + k) * s * (0.8 - k * 0.2), Math.sin(q * 1.047 + k) * s * (0.7 - k * 0.17) - s * 0.36, 2.4, BRIGHT[(q + k + i) % 6]); }); c.at(0, -s * 1.9, 1, () => { c.put(reg(5, s * 0.34, 0, 0.5), P.lemon, undefined, 0.4); c.glow(0, 0, s * 2, P.lemon, 0.7); }); };
const egg = (c: Cut, i: number, s: number) => c.at(0, 0, s, () => { const p = new Path2D('M0-24C15-24 21-4 19 8C17 20 8 24 0 24C-8 24-17 20-19 8C-21-4-15-24 0-24Z'), col = BRIGHT[i % 6]; c.dab(disc(8, 14, 20, 16), '#1c0c40', 0.28); c.put(p, col, 2); c.g.save(); c.g.clip(p); c.dab(box(-24, -4, 48, 9), P.cream, 0.9); for (let q = -2; q < 3; q++) i % 2 ? c.dab(poly(q * 10 - 5, 5, q * 10, -4, q * 10 + 5, 5), BRIGHT[(i + 2) % 6]) : c.dab(disc(q * 10, 0.5, 3.2), BRIGHT[(i + 2) % 6]); for (const y of [-13, 14]) for (let q = -2; q < 3; q++) c.dab(disc(q * 9, y, 2.4), P.cream, 0.85); c.g.restore(); c.dab(disc(-7, -11, 3.4, 5), '#ffffff', 0.5); }, (i % 5) * 0.3 - 0.6);
const windmill: Toy = { reach: 62, move: spin(0.7), draw(c) { for (let i = 0; i < 8; i++) c.at(0, 0, 1, () => { c.put(poly(0, 0, 0, -52, 26, -34), BRIGHT[i % 6]); c.dab(poly(0, 0, 0, -52, 8, -40), '#ffffff', 0.35); }, (i / 8) * TAU); c.put(disc(0, 0, 9), P.lemon, undefined, 0.4); } };
/** Fireworks that open, hang, and go: a flower of light on the ground's dark side. */
const spark = (i: number): Toy => ({ reach: 92, move: (g, t) => { const k = (t * 0.42 + i * 0.37) % 1, q = 0.2 + 0.95 * Math.sqrt(k); g.scale(q, q); g.globalAlpha = Math.min(1, (1 - k) * 1.5) * 0.85; }, draw(c) { for (let r = 0; r < 3; r++) for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU + r * 0.26, d = 30 + r * 27; c.line(poly(Math.cos(a) * (d - 15), Math.sin(a) * (d - 15), Math.cos(a) * d, Math.sin(a) * d), BRIGHT[(i + r) % 6], 3.4, 0.9); c.dab(disc(Math.cos(a) * d, Math.sin(a) * d, 3.4), '#ffffff'); } } });
const SPARKS = [0, 1, 2, 3].map(spark);
const wagon = (col: string, i: number) => (c: Cut) => { c.dab(box(-10, -18, 26, 44, 6), '#1c0c40', 0.28); c.put(box(-13, -22, 26, 44, 7), col, undefined, 0.5); c.put(box(-10, -18, 20, 36, 4), P.brown, undefined, 0); for (let k = 0; k < 4; k++) c.at((k % 2) * 9 - 4.5, -10 + (k >> 1) * 17, 0.42, () => (i === 0 ? pumpkin(c, 17, false) : i === 1 ? present(c, k + 1, 14) : egg(c, k, 0.8))); };
const holiday: Land = {
  ground: ['#5c4c80', '#c8d4ec', '#6fae8c'], cloud: '#f0e8fc',
  mood: [{ tint: '#1c0c48', wash: 0.3, lamps: 1 }, { tint: '#1c2060', wash: 0.28, lamps: 1 }, { tint: '#24145c', wash: 0.32, lamps: 0.9 }],
  path: wave(300, 54, 1550, 16, 560), wide: 50,
  road: [['#7c6484', '#a88c94', GOURD], ['#8c9cc4', SNOW], ['#d8b48c', P.cream, P.pink]],
  gate: [[SNOW, '#6fb08c'], [P.pink, P.lemon]],
  riders: [{ reach: 32, gap: 560, speed: -28, lane: 12, in: [0], draw: wagon('#8a5ca8', 0) }, { reach: 32, gap: 560, speed: -28, lane: 12, in: [1], draw: wagon('#4f9f7c', 1) }, { reach: 32, gap: 560, speed: 30, lane: -12, in: [1, 2], draw: wagon(P.sky, 1) }, { reach: 32, gap: 560, speed: -26, lane: 12, in: [2], draw: wagon(P.violet, 2) }],
  lay(l, z, s) {
    const side = s % 2 ? 1 : -1;
    if (z === 0) { // the last night of October
      l.patches(9, ['#6a5890', '#4e4072', '#645488'], 70, 130);
      l.mark(side, 230, 86, (c) => { // the house at the end of the lane
        house(c, -8, 10, 96, 60, 52, '#8a78b0', '#4c3c70'); c.at(44, -4, 1, () => { c.stand(box(-17, -17, 34, 34, 2), 92, '#9484bc'); c.at(0, 17, 1, () => { c.pane(-6, -78, 12, 18, 6); c.pane(-6, -44, 12, 18, 6); }); c.at(0, -92, 1, () => c.stand(poly(-22, 12, 22, 12, 0, -34), 4, '#4c3c70', 0)); });
      });
      for (const [n, y] of [[-side, 440], [side, 640]] as const) l.mark(n, y, 78, (c) => { // rows of pumpkins
        for (const v of [-46, -10, 26]) c.dab(box(-74, v, 148, 24, 10), '#46385f', 0.8); for (let i = 0; i < 11; i++) c.at(-56 + (i % 4) * 37 + ((i >> 2) % 2) * 14, -34 + (i >> 2) * 36, 1, () => { c.line(new Path2D('M0 0q14-12 26-2'), '#6fae6c', 3); pumpkin(c, 12 + (i * 5) % 6, i % 4 === 0); });
      });
      l.mark(-side, 840, 72, (c) => { // a cauldron, simmering
        c.put(blob(c, 62), '#46385f', undefined, 0.4); for (let i = 0; i < 5; i++) c.at(0, 26, 1, () => c.put(box(-22, -4, 44, 8, 4), '#a8705c', undefined, 0.4), i * 0.63); c.glow(0, 20, 110, P.orange, 0.7); c.stand(disc(0, 0, 40), 30, '#3c3460'); c.at(0, -30, 1, () => { c.dab(disc(0, 0, 34), '#8fd878'); for (const [x, y, r] of [[-12, -6, 8], [10, 8, 6], [14, -10, 5]]) { c.dab(disc(x, y, r), '#c8f4a0'); c.dab(disc(x - 2, y - 2, r * 0.3), '#ffffff'); } c.glow(0, 0, 100, '#a8f080', 0.5); });
      });
      const cx = side < 0 ? 370 + 130 : 100; chug(l, cx, 790, SMOKE('#b8e8a8'));
      l.mark(side, 1040, 74, (c) => { c.stand(blob(c, 68), 5, '#6a5890'); for (const [x, y, w] of [[-34, -10, 24], [4, -26, 28], [38, 2, 22], [-8, 24, 26]]) c.at(x, y, 1, () => { c.stand(new Path2D(`M${-w / 2} 5V-4A${w / 2} 7 0 0 1 ${w / 2} -4V5Z`), 30, '#a8a4c8'); c.line(poly(-6, -12, 6, -12), '#5a5480', 2.4); c.line(poly(-4, -6, 4, -6), '#5a5480', 2.4); }); }); // a friendly little graveyard
      l.scatter(16, 28, (c, i) => { // bare trees with lanterns in them
        c.stand(disc(0, 0, 7), 30, '#7a5c78'); c.at(0, -30, 1, () => { for (let k = 0; k < 6; k++) c.at(0, 0, 1, () => { c.line(poly(0, 0, 3, -14, -2, -27), '#7a5c78', 4); c.line(poly(3, -14, 11, -23), '#7a5c78', 3); }, k * 1.047 + i); for (let k = 0; k < 3; k++) c.bulb(Math.cos(k * 2.1 + i) * 21, Math.sin(k * 2.1 + i) * 21, 3.6, k % 2 ? P.orange : '#b8f090'); });
      });
      l.scatter(22, 18, (c, i) => pumpkin(c, c.num(11, 17), i % 2 === 0));
      l.scatter(9, 30, (c, i) => { c.stand(box(-20, -14, 40, 28, 6), 18, '#e0b860'); c.at(0, -18, 1, () => { for (let k = -2; k < 3; k++) c.line(poly(k * 8, -12, k * 8 + 3, 12), '#a8803c', 1.6, 0.6); if (i % 2) pumpkin(c, 10, true); }); }); // bales
      l.scatter(9, 8, lampPost);
      l.scatter(36, 6, (c, i) => c.at(0, 0, 1, () => c.put(new Path2D('M0-8Q8-3 0 8Q-8-3 0-8Z'), [GOURD, P.lemon, '#c87858'][i % 3], undefined, 0.2), i), 1.5);
    } else if (z === 1) { // December, all of it
      l.patches(10, ['#d8e2f4', '#b8c6e4', '#e4ecf8'], 70, 140);
      l.mark(side, 220, 80, (c) => fir(c, 66, 0, true)); // the big tree in the square
      l.mark(-side, 330, 76, (c) => { house(c, 0, 4, 100, 62, 38, '#e0b8a8', SNOW); c.at(0, 40, 1, () => { for (let k = -4; k <= 4; k++) { const u = k === 0 ? 20 : 13; c.stand(box(k * 11 - 2, -2, 4, 4, 1), u, P.brass); c.at(k * 11, -u - 5, 1, () => c.bulb(0, 0, 3.2, '#ffd880')); } c.put(box(-50, -1, 100, 5, 2), P.brass, undefined, 0.3); }); }); // nine candles outside
      l.mark(side, 520, 74, (c) => { // a market under one long roof
        c.stand(box(-66, -24, 132, 50, 3), 24, '#b87c68'); c.at(0, 12, 1, () => { c.dab(box(-60, -18, 120, 18, 2), '#ffe8b8'); for (let k = 0; k < 7; k++) c.dab(disc(-48 + k * 16, -8, 5), BRIGHT[k % 6]); c.glow(0, -8, 130, '#ffd080', 0.7); }); c.at(0, -26, 1, () => { for (let k = 0; k < 9; k++) c.put(box(-72 + k * 16, -28, 16, 44), k % 2 ? SNOW : '#5fae8c', undefined, 0.4); });
      });
      l.mark(-side, 700, 70, (c) => { for (const [x, y, k] of [[-34, 8, 1], [4, -14, 1.2], [40, 14, 0.9]] as const) c.at(x, y, k, () => { c.stand(disc(0, 0, 21), 12, SNOW); c.at(0, -13, 1, () => { c.stand(disc(0, 0, 15), 10, SNOW); c.at(0, -11, 1, () => { c.stand(disc(0, 0, 10), 7, SNOW); c.dab(poly(-1, 4, 3, 4, 1, 12), P.orange); for (const q of [-4, 4]) c.dab(disc(q, 3, 1.5), P.night); c.at(0, -7, 1, () => { c.stand(disc(0, 0, 9), 2, P.night); c.stand(disc(0, 0, 6), 9, x > 0 ? P.violet : P.night); }); }); }); }); }); // a family of snowmen
      l.mark(side, 860, 72, (c) => { c.put(blob(c, 70), SNOW, undefined, 0.4); for (let i = 0; i < 9; i++) c.at(-36 + (i % 3) * 36, -30 + ((i / 3) | 0) * 32, 1, () => present(c, i, 15)); });
      l.ride(-side, 1040, windmill, (c) => c.stand(blob(c, 62), 6, SNOW));
      l.scatter(15, 30, (c, i) => fir(c, c.num(20, 27), i, true));
      l.scatter(18, 20, present);
      l.scatter(8, 38, (c, i) => house(c, 0, 0, 56, 42, 26, ['#e0b8a8', '#b8d0dc', P.cream][i % 3], SNOW));
      l.scatter(10, 12, (c, i) => c.at(0, 0, 1, () => { c.at(4, 6, 1, () => c.line(new Path2D('M-6 18V-8A7 7 0 0 1 8-8'), '#1c0c40', 7, 0.2)); c.line(new Path2D('M-6 18V-8A7 7 0 0 1 8-8'), SNOW, 7); c.line(new Path2D('M-6 18V-8A7 7 0 0 1 8-8'), P.coral, 7, 1, [5, 5]); }, i)); // canes
      l.scatter(9, 8, lampPost);
    } else { // spring eggs, new-year lanterns, and fireworks over the lot
      l.patches(9, ['#7fbc98', '#5f9c80', '#8cc8a0'], 70, 130);
      const x = l.mark(side, 200, 88, (c) => c.put(blob(c, 84), '#3c4480', undefined, 0.5)); l.toy(x, 200, SPARKS[0]);
      l.mark(-side, 370, 78, (c) => { // a dragon made of paper, wound round the green
        const p = new Path2D('M-56 40C-60-10-10-6-8-34C-4-60 40-56 46-26C52 4 10 6 22 38'); c.at(6, 9, 1, () => c.line(p, '#1c0c40', 26, 0.25)); c.line(p, P.coral, 24); c.line(p, P.lemon, 15, 1, [5, 9]); c.line(p, P.cream, 2, 0.6); c.at(24, 44, 1, () => { c.stand(disc(0, 0, 21), 10, P.lemon); c.at(0, -10, 1, () => { for (const q of [-9, 9]) { c.put(disc(q, 3, 6), P.cream, undefined, 0.2); c.dab(disc(q, 4, 2.6), P.night); } for (const q of [-1, 1]) c.put(poly(q * 8, -12, q * 20, -30, q * 16, -9), P.mint, undefined, 0.4); }); });
      });
      const X = l.mark(-side, 610, 88, (c) => c.put(blob(c, 84), '#3c4480', undefined, 0.5)); l.toy(X, 610, SPARKS[1]);
      l.mark(side, 560, 78, (c) => { c.stand(disc(0, 0, 62, 48), 9, '#d8a868'); c.at(0, -9, 1, () => { c.dab(disc(0, 0, 54, 41), '#8fd08a'); for (const [i, [a, b]] of ([[-28, -8], [4, -18], [30, -2], [-10, 14], [18, 18]] as const).entries()) c.at(a, b, 1, () => egg(c, i, 0.86)); }); c.line(new Path2D('M-60-6A60 60 0 0 1 60-6'), '#b8804c', 7); }); // the basket
      l.ride(side, 780, windmill, (c) => c.put(disc(0, 0, 64), P.cream, undefined, 0.5));
      l.mark(-side, 850, 72, (c) => { for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; c.at(Math.cos(a) * 42, Math.sin(a) * 36, 1, () => { c.stand(disc(0, 0, 3), 26, P.brown); c.at(0, -30, 1, () => lantern(c, i)); }); } c.at(0, 0, 1, () => { const h = new Path2D('M0 20C-40-8-22-34 0-14C22-34 40-8 0 20Z'); c.stand(h, 12, P.pink); }); }); // hearts and lanterns
      const q = l.mark(side, 1040, 88, (c) => c.put(blob(c, 84), '#3c4480', undefined, 0.5)); l.toy(q, 1040, SPARKS[2]);
      l.scatter(24, 22, (c, i) => egg(c, i, 0.8 + (i % 3) * 0.14));
      l.scatter(10, 28, (c, i) => { c.stand(box(-3, -3, 6, 6, 1), 46, P.cream); c.at(0, -46, 1, () => { for (let k = 0; k < 3; k++) c.put(poly(4 + k * 13, -10 + k, 17 + k * 13, -9 + k * 2, 17 + k * 13, 7 + k, 4 + k * 13, 9), BRIGHT[(i + k * 2) % 6], undefined, 0.4); }); });
      l.scatter(16, 18, (c, i) => bush(c, 0, 0, c.num(14, 19), [P.leaf, '#8fc47a', '#e8a0c0'][i % 3]));
      l.scatter(9, 8, lampPost);
      l.scatter(44, 7, (c, i) => { c.put(petals(5, 7), BRIGHT[i % 6], undefined, 0.3); c.dab(disc(0, 0, 2.4), P.lemon); }, 1.5);
    }
    l.scatter(26, 5, (c, i) => c.at(0, 0, 1, () => c.dab(box(-5, -2, 10, 4, 1), BRIGHT[i % 6], 0.7), i), 1.3);
  },
};
export const NEWLANDS: Record<number, Land> = { 15: gallery, 16: diner, 19: holiday };
