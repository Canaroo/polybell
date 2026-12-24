import { mix, poly, reg } from './draw';
import { CARD as P, Cut, box, disc, dome, lamp, petals } from './paper';
import { TILE, bob, floor, hill, spin, spots, swing, wrap, type Live, type Stage } from './sets';
import { wordPath } from './font';
import { at } from './paso';

/**
 * The Storybook Library after closing time. Shelves to the ceiling, then the
 * pop-up pages of a fairy tale, and at the back the sea story, all ink.
 */
const OAK = '#a8684c', DEEP = '#6c3c48', PAGE = '#fbeed2', INKY = '#2c3270';
const SPINES = [P.coral, '#5f8ac0', P.lemon, '#5fa88c', P.violet, '#d87a9c', P.cream, '#c8784c'];
/** A run of books on a shelf, `w` wide, standing on y 0. */
function run(c: Cut, x: number, w: number, tall: number, seed: number) {
  for (let q = 0, i = seed; q < w - 6; i++) {
    const t = 7 + ((i * 5) % 7), h = tall * (0.66 + ((i * 37) % 10) * 0.034), col = SPINES[(i * 3) % 8];
    if (i % 9 === 8 && q + tall * 0.5 < w) { c.at(x + q + 4, 0, 1, () => c.put(box(0, -h, t, h, 1), col, t * 0.6, 0.3), 0.26); q += tall * 0.42; continue; }
    c.dab(box(x + q, -h, t, h, 1), col); c.dab(box(x + q + t * 0.62, -h, t * 0.38, h), '#1c0c40', 0.18); c.dab(box(x + q, -h * 0.8, t, 3), PAGE, 0.75); if (i % 2) c.dab(box(x + q + 1, -h * 0.4, t - 2, 5), PAGE, 0.5);
    q += t + 1;
  }
}
function bookcase(c: Cut, w: number, h: number, seed: number, row = 58) {
  c.put(box(-w / 2, -h, w, h + 10, 3), OAK, undefined, 1);
  c.put(box(-w / 2 - 8, -h - 12, w + 16, 16, 3), mix(OAK, PAGE, 0.25), undefined, 0.8);
  for (let y = 0, i = 0; y < h - row; y += row, i++) { c.dab(box(-w / 2 + 8, -y - row + 5, w - 16, row - 10), DEEP); c.at(0, -y - 5, 1, () => run(c, -w / 2 + 10, w - 22, row - 14, seed + i * 11)); c.dab(box(-w / 2, -y - 5, w, 5), mix(OAK, PAGE, 0.2)); }
}
/** Writing, seen from too far off to read. */
const script = (c: Cut, x: number, y: number, w: number, n: number, gap = 9) => { for (let i = 0; i < n; i++) c.line(poly(x, y + i * gap, x + w * (i === n - 1 ? 0.5 : 0.86 + ((i * 7) % 3) * 0.07), y + i * gap), '#6a4a5c', 1.8, 0.45); };
/** A paper tree cut in two halves and slotted together. */
const popTree = (c: Cut, s: number, col: string) => c.at(0, 0, s, () => {
  c.put(box(-5, -30, 10, 34), '#a8705c', 0);
  for (const [y, w] of [[-22, 44], [-56, 36], [-86, 26]]) { c.put(new Path2D(`M${-w} ${y}Q${-w * 0.4} ${y - 14} 0 ${y - 52}Q${w * 0.4} ${y - 14} ${w} ${y}Q${w * 0.5} ${y + 8} 0 ${y}Q${-w * 0.5} ${y + 8} ${-w} ${y}Z`), col, 0, 0.7); }
  c.line(poly(0, -136, 0, -22), '#ffffff', 1.6, 0.5);
});
function castle(c: Cut) {
  const tower = (x: number, w: number, h: number, col: string) => { c.put(box(x - w / 2, -h, w, h), PAGE, x); c.put(poly(x - w / 2 - 8, -h, x + w / 2 + 8, -h, x, -h - w * 1.35), col, x); c.line(poly(x, -h - w * 1.35, x, -h - w * 1.35 - 16), P.brown, 2); c.put(poly(x, -h - w * 1.35 - 16, x + 16, -h - w * 1.35 - 11, x, -h - w * 1.35 - 5), P.lemon, undefined, 0.3); for (let y = -h + 16; y < -34; y += 38) c.pane(x - 5, y, 10, 17, 5); };
  tower(-66, 40, 118, '#5f8ac0'); tower(66, 40, 104, '#5f8ac0'); tower(-28, 34, 172, P.coral); tower(34, 38, 146, P.violet);
  c.put(box(-90, -66, 180, 70), PAGE, 0); for (let x = -90; x < 88; x += 20) c.put(box(x, -78, 11, 14), PAGE, undefined, 0.3);
  c.put(new Path2D('M-20 4V-32A20 20 0 0 1 20-32V4Z'), DEEP, undefined, 0); for (const x of [-60, 54]) c.pane(x, -48, 12, 20, 6);
  script(c, -84, -56, 50, 2, 8);
}
const candle = (x: number, y: number, i: number, areas: number[]): Live => ({ x, y, reach: 60, in: areas, move: swing(0.05, 0.9, i), draw(c) { // brass chandelier
  c.line(poly(0, -40, 0, 34), P.brass, 3); c.line(new Path2D('M-44 30Q-40 62 0 60Q40 62 44 30M-22 34Q-20 58 0 60Q20 58 22 34'), P.brass, 4); c.put(disc(0, 60, 7), P.brass, undefined, 0.4);
  for (const q of [-44, -22, 22, 44]) { c.put(box(q - 3, 12, 6, 18, 1), PAGE, undefined, 0.2); c.bulb(q, 7, 4, '#ffd880'); }
} });
/** Letters that came loose and never went back. */
const letter = (ch: string, x: number, y: number, i: number): Live => ({ x, y, reach: 26, roam: 20, move: (g, t) => { g.translate(Math.sin(t * 0.5 + i) * 12, Math.sin(t * 0.8 + i * 2) * 10); g.rotate(Math.sin(t * 0.6 + i) * 0.3); }, draw: (c) => c.at(0, -13, 1, () => { c.line(at(wordPath(ch, 26), 0, 2), '#3c1c48', 9, 0.35); c.line(at(wordPath(ch, 26), 0, 0), [P.lemon, PAGE, P.mint, P.pink][i % 4], 5.5); }) });
const moon: Live = { x: 320, y: -500, reach: 78, in: [2], far: 0, move: bob(8, 0.4), draw(c) { c.dab(disc(0, 0, 74), PAGE, 0.14); c.put(new Path2D('M16-50A52 52 0 1 0 46 34A44 44 0 0 1 16-50Z'), PAGE); c.dab(disc(-26, 4, 4), INKY, 0.6); c.line(new Path2D('M-18 22Q-10 28-2 24'), INKY, 2.6, 0.6); } };
const ship: Live = { x: 620, y: -128, reach: 84, in: [2], move: bob(7, 0.9, 0.06), draw(c) {
  c.put(poly(-56, 0, 60, 0, 40, 34, -40, 34), DEEP, 6); c.dab(poly(-54, 5, 57, 5, 54, 12, -50, 12), P.lemon, 0.8); for (const x of [-22, 22]) c.line(poly(x, 0, x, -76), P.brown, 4);
  for (const [x, y, w] of [[-22, -70, 24], [-22, -38, 30], [22, -70, 24], [22, -38, 30]]) { c.put(new Path2D(`M${x - w} ${y}Q${x} ${y - 6} ${x + w} ${y}Q${x + w - 4} ${y + 14} ${x + w} ${y + 28}Q${x} ${y + 20} ${x - w} ${y + 28}Q${x - w + 6} ${y + 14} ${x - w} ${y}Z`), PAGE, x, 0.6); script(c, x - w + 9, y + 9, w * 1.3, 2, 7); }
} };
const globe: Live = { x: 470, y: -106, reach: 46, in: [0], move: spin(0.12), draw(c) { c.put(disc(0, 0, 36), '#6fa8c8'); for (let i = 0; i < 5; i++) c.at(Math.cos(i * 1.3) * 18, Math.sin(i * 1.3) * 18, 1, () => c.dab(petals(5, 12), i % 2 ? '#e0b070' : '#8fc48a')); c.line(disc(0, 0, 34), '#ffffff', 1.6, 0.5); } };

export const storybook: Stage = {
  soil: '#5c3448', cloud: '', sink: 0, bright: true,
  mood: [
    { tint: '#3c1c4c', wash: 0.14, lamps: 1, sky: ['#4c2c58', '#744058', '#a4604c', '#d8985c'] },
    { tint: '#2c3460', wash: 0.1, lamps: 0.5, sky: ['#5f9cb8', '#8fc4bc', '#c8dcb0', '#f8e4b0'] },
    { tint: '#141448', wash: 0.2, lamps: 1, sky: ['#181c54', '#28387c', '#3c5c9c', '#7494b8'] },
  ],
  heaven(c, H) { spots(c, 70, H * 0.7, PAGE); },
  layers: [
    { h: 70, speed: 0.1, haze: '#7a4c5c', far: 0.04, top: true, draw() {}, live: [candle(130, 60, 0, [0]), candle(430, 40, 1, [0]), candle(740, 66, 2, [0]), ...[..."ONCE UPON"].flatMap((ch, i) => (ch === ' ' ? [] : [letter(ch, 40 + i * 98, 110 + ((i * 53) % 130), i)]))] },
    {
      h: 600, speed: 0.06, haze: '#c08a70', far: 0.52,
      draw(c) {
        const z = c.zones[1];
        if (z === 0) { // galleries of shelves, and one tall window
          c.do(() => c.put(box(-20, 60, TILE + 40, 560), '#8a5450', undefined, 0.6));
          for (let y = 90; y < 560; y += 68) c.do(() => { for (let x = 0; x < TILE; x += 150) c.at(x + 75, y + 60, 1, () => { c.dab(box(-68, -54, 136, 54), DEEP); run(c, -64, 128, 50, x + y); }); c.put(box(-20, y + 60, TILE + 40, 8), OAK, undefined, 0.5); });
          c.do(() => {
          for (let x = 0; x <= TILE; x += 150) c.put(box(x - 7, 60, 14, 560), OAK, x, 0.7);
          c.put(new Path2D('M375 400V170A75 75 0 0 1 525 170V400Z'), P.brass, undefined, 1); c.dab(new Path2D('M385 392V172A65 65 0 0 1 515 172V392Z'), '#f8d8a0'); c.glow(450, 260, 260, '#ffd890', 0.7);
          for (let k = 1; k < 4; k++) c.line(poly(385 + k * 32.5, 110, 385 + k * 32.5, 392), P.brass, 4); for (const y of [180, 250, 320]) c.line(poly(385, y, 515, y), P.brass, 4);
          });
        }
        if (z === 1) { hill(c, 600, 300, [[2, 40, 0.5], [3, 22, 2]], '#a8d0c0'); wrap(c, 640, 120, () => c.at(0, 350, 1.15, () => castle(c)), [1]); hill(c, 600, 390, [[1, 30, 1], [4, 18, 0]], '#8fc4a0'); for (const [i, x] of [70, 170, 330, 440, 830].entries()) wrap(c, x, 50, () => c.at(0, 420 + (i % 2) * 14, 1, () => popTree(c, 0.8, ['#6fae94', '#8abf8c'][i % 2])), [1]); }
        if (z === 2) { hill(c, 600, 380, [[3, 26, 0], [5, 12, 2]], '#4c6cac'); wrap(c, 200, 80, () => c.at(0, 400, 1, () => { // a lighthouse built out of books
          for (let k = 0; k < 8; k++) c.put(box(-34 + k * 2.4 + (k % 2) * 4, -26 * (k + 1), 64 - k * 5, 25, 3), SPINES[(k * 3 + 1) % 8], 6, 0.5); c.put(box(-16, -236, 32, 28), P.night); c.bulb(0, -222, 10); c.glow(0, -222, 190, P.lemon, 0.5); c.put(poly(-22, -234, 22, -234, 0, -260), P.coral, 0); }), [2]); hill(c, 600, 440, [[4, 16, 1], [7, 7, 0]], '#3c5494'); }
      },
      live: [moon],
    },
    {
      h: 400, speed: 0.24, haze: '#8a5468', far: 0.12,
      draw(c) {
        const z = c.zones[1];
        for (const [i, [x, w, h]] of ([[80, 150, 300], [290, 120, 240], [610, 140, 330], [800, 130, 250]] as const).entries()) wrap(c, x, 90, () => c.at(0, 376, 1, () => bookcase(c, w, h, i * 7)), [0]);
        wrap(c, 440, 60, () => { for (const q of [-13, 13]) c.line(poly(q - 26, 376, q + 22, 90), P.brass, 5); for (let k = 0; k < 10; k++) c.line(poly(-36 + k * 4.8, 360 - k * 28, -10 + k * 4.8, 360 - k * 28), P.brass, 4); }, [0]); // the ladder
        if (z === 1) { hill(c, 400, 290, [[2, 22, 2], [5, 9, 0]], '#cfe0a8'); for (const [i, x] of [60, 210, 360, 560, 700, 850].entries()) wrap(c, x, 60, () => c.at(0, 320, 1, () => popTree(c, 1.05 + (i % 3) * 0.14, ['#5f9c84', '#88b878', '#d89a8c'][i % 3])), [1]); wrap(c, 460, 70, () => { // a beanstalk
          const p = new Path2D(); for (let y = 330; y > -20; y -= 8) p.lineTo(Math.sin(y * 0.035) * 20, y); c.line(p, '#3f7a5c', 13); c.line(p, '#7fc08a', 8); for (let y = 300, i = 0; y > 0; y -= 34, i++) c.at(Math.sin(y * 0.035) * 20, y, 1, () => c.put(new Path2D('M0 0C10-22 38-20 46-4C32 10 12 10 0 0Z'), i % 2 ? '#7fc08a' : '#5fa878', undefined, 0.5), i % 2 ? 0.1 : Math.PI + 0.1); }, [1]); }
        if (z === 2) { hill(c, 400, 270, [[3, 16, 0], [5, 8, 1]], '#34488c'); c.do(() => { for (let i = 0; i < 40; i++) { const x = (i * 131) % TILE, y = 290 + (i % 6) * 17; c.line(new Path2D(`M${x} ${y}q9-9 18 0t18 0`), PAGE, 2, 0.4); } }); }
        c.do(() => c.put(box(-20, 372, TILE + 40, 50), [DEEP, '#a8c88c', '#28387c'][z]));
      },
      live: [globe, ship],
    },
    {
      h: 330, speed: 0.46, haze: '#5c3458', far: 0.04,
      draw(c) {
        const z = c.zones[1];
        for (const [x, i] of [[170, 0], [560, 1]] as const) wrap(c, x, 110, () => { // reading tables with green lamps
          c.put(box(-92, 238, 184, 12, 3), '#c88a5c'); for (const q of [-78, 66]) c.put(box(q, 248, 12, 68), OAK, q + 6); for (const q of [-46, 46]) { c.put(box(q - 3, 204, 6, 34), P.brass, undefined, 0.3); c.put(dome(q, 206, 22, false, 17), '#4f9f7c', q); c.glow(q, 214, 90, '#ffe0a0', 0.7); c.dab(box(q - 14, 206, 28, 4, 2), '#fff4c8'); }
          for (let k = 0; k < 4; k++) c.put(box(-14 + (k % 2) * 4, 226 - k * 11, 32, 11, 2), SPINES[(k + i) * 2 % 8], undefined, 0.3);
        }, [0]);
        for (const [i, x] of [350, 760].entries()) wrap(c, x, 60, () => { for (let k = 0; k < 9; k++) c.put(box(-32 + ((k * 13) % 11), 296 - k * 18, 56 + ((k * 7) % 9), 18, 3), SPINES[(k * 3 + i) % 8], 10, 0.5), c.dab(box(-28 + ((k * 13) % 11), 300 - k * 18, 10, 10), PAGE, 0.6); }, [0]);
        if (z === 1) {
          for (const x of [120, 620]) wrap(c, x, 130, () => { // whole spreads standing open
            c.put(poly(-112, 180, 0, 204, 0, 316, -112, 296), PAGE, undefined, 0.9); c.put(poly(112, 180, 0, 204, 0, 316, 112, 296), '#efdcbc', undefined, 0.9); script(c, -98, 208, 76, 8, 10);
            c.at(56, 292, 0.6, () => popTree(c, 1, '#7fb48c')); c.at(80, 296, 0.42, () => popTree(c, 1, P.coral));
          }, [1]);
          wrap(c, 390, 80, () => c.at(0, 316, 1, () => { c.put(box(-44, -58, 88, 62), PAGE, 0); c.put(poly(-58, -54, 58, -54, 0, -122), '#d87a6c', 0); c.put(box(20, -114, 16, 34), PAGE); c.put(new Path2D('M-12 4V-22A12 12 0 0 1 12-22V4Z'), DEEP); for (const q of [-34, 20]) c.pane(q, -42, 14, 16, 2); for (let i = 0; i < 6; i++) c.line(poly(-46 + i * 9, -62 - i * 9, 46 - i * 9, -62 - i * 9), PAGE, 1.6, 0.5); }), [1]); // someone's cottage
          for (const [i, x] of [270, 500, 800].entries()) wrap(c, x, 60, () => c.at(0, 316, 1, () => { c.line(poly(0, 0, 0, -58), PAGE, 13); c.put(new Path2D('M-38-52Q-36-98 0-98Q36-98 38-52Q0-40-38-52Z'), [P.coral, P.violet, P.sky][i], 0); for (const [a, b, r] of [[-18, -66, 6], [4, -82, 7], [20, -62, 5]]) c.dab(disc(a, b, r), PAGE); }), [1]); // toadstools
          c.do(() => { c.put(box(-20, 308, TILE + 40, 40), '#e0d0a0'); for (let x = 0; x < TILE; x += 60) script(c, x, 318, 46, 2, 8); });
        }
        if (z === 2) for (let k = 0; k < 3; k++) { hill(c, 330, 262 + k * 20, [[5 + k, 11, k], [9, 5, 2]], ['#3a58a0', '#2f468c', '#263a78'][k]); }
        if (z === 2) for (const [i, x] of [140, 430, 740].entries()) wrap(c, x, 90, () => c.at(0, 280, 1, () => { // waves curling over like turned pages
          c.put(new Path2D('M-84 36C-70-34-10-84 52-62C76-52 74-26 54-26C60-44 30-44 22-20C12 8 40 26 84 36Z'), ['#4c78b8', '#5f8cc4', '#4068ac'][i]); for (const q of [0, 12, 24]) c.line(new Path2D(`M${-66 + q} 30C${-52 + q} ${-18 + q * 0.6} ${-6 + q * 0.4} ${-60 + q} ${40} ${-54 + q * 0.6}`), PAGE, 2.4, 0.55); }), [2]);
        if (z === 0) c.do(() => c.put(box(-20, 308, TILE + 40, 40), '#8a4c50'));
        for (const x of [40, 470, 880]) wrap(c, x, 50, () => lamp(c, 0, 312, 120), [0]);
      },
    },
    {
      h: 150, speed: 0.7, haze: '#2c1a40', far: 0,
      draw(c) {
        for (const [i, x] of [60, 190, 400, 560, 700, 830].entries()) wrap(c, x, 60, (z) => c.at(0, 136, 1, () => {
          if (z === 0) { for (let k = 0; k < 2 + (i % 3); k++) c.put(box(-36 + ((k * 17 + i * 5) % 13), -17 - k * 17, 66, 17, 3), SPINES[(k * 3 + i) % 8], 14, 0.6), c.dab(box(-26 + ((k * 17 + i * 5) % 13), -13 - k * 17, 40, 2), PAGE, 0.6); }
          else if (z === 1) { if (i % 2) for (let k = 0; k < 5; k++) c.at(-28 + k * 14, 0, 1, () => { c.line(poly(0, 0, 0, -28 - (k % 3) * 9), '#5fa878', 3); c.at(0, -32 - (k % 3) * 9, 1, () => { c.put(petals(5, 10), [P.pink, PAGE, P.lemon][k % 3], undefined, 0.4); c.dab(disc(0, 0, 3), P.brass); }); }); else popTree(c, 0.6, '#5f9c84'); }
          else { c.put(new Path2D('M-60 8C-48-30-4-52 30-36C10-34 4-14 20 2Q36 8 60 8Z'), i % 2 ? '#3a58a0' : '#4c78b8', undefined, 0.7); c.line(new Path2D('M-46 2C-34-24-6-40 18-34'), PAGE, 2.4, 0.6); }
        }));
      },
    },
    floor(1, '#ffe8b8', (c) => {
      const z = c.zones[1];
      if (z === 0) { // parquet and a long runner
        c.dab(box(-20, 0, TILE + 40, 110), '#a8684c'); for (let i = 0; i < 30; i++) c.dab(poly(i * 30, 0, i * 30 + 15, 0, i * 30, 110, i * 30 - 15, 110), '#8f5444', 0.7);
        c.dab(box(-20, 22, TILE + 40, 58), '#4f5f9c'); for (const y of [26, 74]) c.dab(box(-20, y, TILE + 40, 3), P.brass); for (let x = 30; x < TILE; x += 60) c.at(x, 51, 1, () => { c.dab(reg(4, 17), '#7488c4'); c.dab(petals(4, 9), P.brass); });
      } else if (z === 1) { c.dab(box(-20, 0, TILE + 40, 110), PAGE); for (let x = 10; x < TILE; x += 150) { script(c, x, 26, 120, 8, 10); c.line(poly(x + 134, 8, x + 134, 110), '#c8a888', 3, 0.4); } }
      else { c.dab(box(-20, 0, TILE + 40, 110), INKY); for (let i = 0; i < 60; i++) { const x = (i * 137) % TILE, y = 20 + ((i * 29) % 80); c.line(new Path2D(`M${x} ${y}q8-8 16 0t16 0`), '#7494d0', 2, 0.5); } }
    }),
  ],
};
