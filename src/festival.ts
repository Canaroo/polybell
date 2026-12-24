import { mix, poly, reg } from './draw';
import { CARD as P, Cut, box, bunting, disc, dome, petals } from './paper';
import { TILE, floor, hill, spots, wrap, type Live, type Stage } from './sets';
import { wordPath } from './font';
import { at } from './paso';

/**
 * Thunder Rock Festival. In past the tents while the sun goes down, across the
 * field with everybody else, and up to the main stage once it is dark.
 */
const DUSK = '#5c3c84', RIG = '#5a5c80', NEON = ['#5fe0e8', '#f08ac0', '#ffe08a', '#a898f8'];
const SHIRTS = ['#7a5cb0', '#4f7cb0', '#a8587c', '#4f9488', '#8c6cc8', '#c07a5c'];
/** One fan from behind: hair, shirt, and usually an arm or two in the air. */
function fan(c: Cut, x: number, y: number, s: number, i: number) {
  c.at(x, y, s, () => {
    const col = SHIRTS[i % 6], skin = ['#e8b48c', '#b87c5c', '#f4cca4', '#8a5a48'][(i * 3) % 4];
    if (i % 3) for (const k of i % 3 === 1 ? [1] : [-1, 1]) { c.line(poly(k * 9, 4, k * 15, -20, k * (9 + (i % 4) * 2), -38), skin, 6); if (i % 4 === 1) { c.dab(box(k * 13 - 4, -47, 2.6, 9), skin); c.dab(box(k * 13 + 1, -47, 2.6, 9), skin); } }
    c.put(new Path2D('M-15 34V8Q-14-3 0-3Q14-3 15 8V34Z'), col, 3, 0.5);
    c.put(disc(0, -11, 9.5), i % 5 === 2 ? P.lemon : ['#3c2448', '#6a3c3c', '#c87848', '#4a3868'][i % 4], undefined, 0.4);
    if (i % 5 === 3) for (let q = -2; q < 3; q++) c.dab(poly(q * 3 - 2, -17, q * 3 + 2, -17, q * 3.4, -29), '#f08ac0');
    if (i % 5 === 4) c.dab(box(-10, -17, 20, 4), P.coral);
  });
}
const row = (n: number, y: number, s: number, seed: number, areas: number[], t: number): Live[] => Array.from({ length: n }, (_, i): Live => ({
  x: (i + 0.5) * (TILE / n), y, reach: 74 * s, in: areas, move: (g, now) => g.translate(0, -Math.abs(Math.sin(now * t + i * 1.7)) * 7),
  draw(c) { for (let k = -2; k < 3; k++) fan(c, k * 27 * s, (k % 2) * 5, s, i * 5 + k + 2 + seed); },
}));
const camp = (c: Cut, s: number, col: string) => c.at(0, 0, s, () => { c.put(poly(-46, 0, -8, -52, 34, -52, 54, 0), mix(col, '#1c0c40', 0.14), undefined, 0.7); c.put(poly(-46, 0, -8, -52, 22, 0), col, undefined, 0.5); c.dab(poly(-22, 0, -8, -36, 6, 0), P.night, 0.7); c.line(poly(-8, -52, -8, -62), P.cream, 2); c.glow(-8, -12, 60, '#ffc070', 0.5); });
/** Lattice for towers and roofs. */
function truss(c: Cut, x: number, y: number, w: number, h: number, col = RIG) {
  const tall = h > w, n = Math.max(1, Math.round((tall ? h : w) / 24)), q = (tall ? h : w) / n;
  for (let i = 0; i < n; i++) c.line(tall ? poly(x, y + i * q, x + w, y + (i + 1) * q, x, y + (i + 1) * q) : poly(x + i * q, y, x + (i + 1) * q, y + h, x + (i + 1) * q, y), col, 2.6, 0.9);
  for (const k of [0, 1]) c.put(tall ? box(x + k * w - 2.5, y, 5, h) : box(x, y + k * h - 2.5, w, 5), mix(col, '#ffffff', 0.2), undefined, 0.3);
}
/** Speakers, hung in a curve. */
const array = (c: Cut, n: number, lean: number) => { for (let i = 0; i < n; i++) c.at(lean * i * i * 1.3, i * 25, 1, () => { c.put(box(-24, 0, 48, 23, 3), '#3c3868', 6, 0.5); for (const q of [-12, 12]) { c.dab(disc(q, 11.5, 8), '#1c1444'); c.dab(disc(q, 11.5, 3), '#7a78a8'); } }, lean * i * 0.07); };
/** Coloured light from the rig, sweeping. Kept faint: it crosses the fight. */
const ray = (x: number, i: number, areas: number[]): Live => ({ x, y: 0, reach: 330, in: areas, far: 0, move: (g, t) => { g.rotate(Math.sin(t * 0.7 + i * 1.9) * 0.5); g.globalAlpha = 0.5 + 0.2 * Math.sin(t * 2 + i); }, draw(c) { const l = c.g.createLinearGradient(0, 0, 0, 320); l.addColorStop(0, `${NEON[i % 4]}88`); l.addColorStop(1, `${NEON[i % 4]}00`); c.g.fillStyle = l; c.g.fill(poly(-5, 0, 5, 0, 62, 320, -62, 320)); c.bulb(0, 0, 7, NEON[i % 4]); } });
const balloon = (x: number, y: number, i: number): Live => ({ x, y, reach: 44, roam: 40, in: [0, 1], move: (g, t) => { g.translate(Math.sin(t * 0.2 + i) * 30, Math.sin(t * 0.5 + i) * 8); }, draw(c) { // a hot-air balloon or two
  c.put(new Path2D('M0-40C32-40 38-6 12 16H-12C-38-6-32-40 0-40Z'), [P.coral, P.violet, P.sky][i], 0); for (const q of [-1, 1]) c.dab(new Path2D(`M${q * 4}-39C${q * 18}-30 ${q * 16}-4 ${q * 6} 16H${q * 1}C${q * 5}-10 ${q * 7}-28 ${q * 4}-39Z`), P.lemon, 0.8); c.line(poly(-10, 16, -6, 27), P.cream, 1.4); c.line(poly(10, 16, 6, 27), P.cream, 1.4); c.put(box(-7, 26, 14, 10, 2), P.brown, undefined, 0.3); } });
const eq = (x: number, i: number): Live => ({ x, y: -250, reach: 60, in: [2], move: (g, t) => g.scale(1, 0.45 + 0.55 * Math.abs(Math.sin(t * (3 + (i % 3)) + i))), draw: (c) => { c.dab(box(-9, -52, 18, 104, 3), NEON[i % 4], 0.85); c.glow(0, 0, 50, NEON[i % 4], 0.4); } });

export const festival: Stage = {
  soil: '#4a3a64', cloud: '#f8c8b8', sink: 260, bright: true,
  mood: [
    { tint: '#4a2468', wash: 0.12, lamps: 0.4, sky: ['#5c6cc0', '#a084c8', '#f0a0a8', '#ffd09c'] },
    { tint: '#38185c', wash: 0.18, lamps: 0.9, sky: ['#3c3888', '#6c4a9c', '#b0609c', '#f09490'] },
    { tint: '#180c44', wash: 0.2, lamps: 1, sky: ['#120e40', '#241868', '#44248c', '#7c3ca0'] },
  ],
  heaven(c, H) { spots(c, 80, H * 0.6); c.at(210, H - 600, 1, () => { c.dab(disc(0, 0, 110), '#fff0c8', 0.16); c.put(disc(0, 0, 66), '#ffd890'); }); },
  layers: [
    {
      h: 96, speed: 0.12, haze: '#5c4c8c', far: 0.03, top: true,
      draw(c) {
        if (c.zones[1] === 2) c.do(() => { truss(c, -20, 10, TILE + 40, 34); for (let x = 30; x < TILE; x += 90) { c.put(box(x - 9, 44, 18, 20, 4), '#2c2454', undefined, 0.4); } });
        if (c.zones[1] === 0) for (const [x, a] of [[0, 34], [300, 20], [600, 30]]) wrap(c, x, 160, () => bunting(c, 0, 300, a - 24, 34, [P.coral, P.lemon, P.sky, P.pink]), [0]);
      },
      live: [30, 210, 390, 570, 750].map((x, i) => ray(x, i, [2])),
    },
    {
      h: 560, speed: 0.05, haze: '#a878b0', far: 0.26,
      draw(c) {
        hill(c, 560, 330, [[2, 34, 1], [3, 20, 0]], '#8a6cb0');
        hill(c, 560, 400, [[1, 26, 2], [4, 14, 1]], '#7a5c9c');
        for (let i = 0; i < 40; i++) { const x = (i * 211) % TILE, y = 420 + ((i * 37) % 70); wrap(c, x, 30, () => c.at(0, y, 0.42, () => camp(c, 1, [P.coral, P.sky, P.lemon, P.mint, P.violet][i % 5])), [0]); }
        wrap(c, 560, 200, () => c.at(0, 460, 1, () => { // the stage, still a long way off
          truss(c, -120, -150, 14, 160, '#5c4c84'); truss(c, 106, -150, 14, 160, '#5c4c84'); c.put(new Path2D('M-140-146Q0-228 140-146L128-134Q0-200-128-134Z'), '#6c5ca8'); c.dab(box(-104, -134, 208, 124), '#2c2060', 0.9); c.glow(0, -80, 170, '#f08ac0', 0.6); for (let k = 0; k < 5; k++) c.dab(poly(-80 + k * 40, -134, -96 + k * 48, -20, -70 + k * 48, -20), NEON[k % 4], 0.45);
        }), [0, 1]);
        if (c.zones[1] === 2) c.do(() => { // screens either side, and a wall of light behind the band
          c.put(box(-20, 150, TILE + 40, 400), '#2c1f66', undefined, 0.6);
          for (let y = 170; y < 480; y += 26) for (let x = 10; x < TILE; x += 26) c.dab(disc(x, y, 3), NEON[(x + y) % 4], 0.35);
          for (const x of [60, 660]) { c.put(box(x, 200, 190, 130, 6), '#1c1444', undefined, 1); c.dab(box(x + 8, 208, 174, 114, 3), '#5a3ca8'); c.at(x + 95, 265, 1, () => { c.dab(reg(10, 50, 0, 0.62), '#f08ac0', 0.9); c.dab(poly(6, -36, -20, 6, -3, 6, -8, 36, 22, -10, 4, -10), '#fff4c0'); }); c.glow(x + 95, 265, 180, '#a898f8', 0.5); }
        });
      },
      live: [balloon(180, -470, 0), balloon(470, -520, 1), balloon(780, -440, 2), ...[290, 330, 370, 410, 450, 490, 530, 570, 610].map((x, i) => eq(x, i))],
    },
    {
      h: 390, speed: 0.24, haze: '#74509c', far: 0.12,
      draw(c) {
        const z = c.zones[1];
        hill(c, 390, 300, [[2, 14, 0], [3, 8, 2]], ['#8a7cb0', '#6c5494', '#3c2c74'][z]);
        for (const [i, x] of [50, 180, 300, 640, 780].entries()) wrap(c, x, 70, () => c.at(0, 346 + (i % 2) * 12, 1.1, () => camp(c, 1, [P.coral, P.lemon, '#5f9cc8', P.mint, P.pink][i])), [0]);
        wrap(c, 460, 120, () => { // the way in
          for (const q of [-96, 82]) truss(c, q, 130, 16, 240); c.put(new Path2D('M-124 150Q0 62 124 150L116 194Q0 118-116 194Z'), '#6c48b0'); c.line(new Path2D('M-112 158Q0 80 112 158'), P.lemon, 3); for (const [i, ch] of [...'THUNDER'].entries()) { const u = (i - 3) / 3.7; c.at(u * 84, 122 + u * u * 34, 1, () => c.line(wordPath(ch, 20), P.lemon, 4.4), u * 0.55); }
          c.at(0, 78, 1, () => { c.put(poly(8, -42, -22, 6, -3, 6, -10, 42, 24, -12, 5, -12), P.lemon, 0); c.glow(0, 0, 80, P.lemon, 0.6); });
        }, [0]);
        for (const [i, x] of [110, 560, 820].entries()) wrap(c, x, 60, () => { truss(c, -13, 50, 26, 330); c.at(0, 74, 1, () => array(c, 6, i % 2 ? 0.5 : -0.5)); c.bulb(0, 46, 5, P.coral); }, [1]);
        wrap(c, 340, 130, () => { // the second stage: a striped shell
          c.put(dome(0, 330, 118, false, 150), '#5a4aa0'); for (let i = -3; i < 4; i++) c.line(new Path2D(`M${i * 34} 330Q${i * 30} 220 0 184`), i % 2 ? P.coral : P.lemon, 7, 0.9); c.put(dome(0, 336, 88, false, 104), '#241850', undefined, 0.3); c.glow(0, 290, 170, '#ffc070', 0.7); c.put(box(-110, 326, 220, 24, 2), '#8a6cc8'); for (let i = -4; i < 5; i++) c.bulb(i * 22, 330, 3.4, NEON[(i + 4) % 4]); c.put(box(-60, 288, 34, 40, 3), '#3c3868'); c.put(box(28, 288, 34, 40, 3), '#3c3868');
        }, [1]);
        for (const [i, x] of [100, 450, 800].entries()) wrap(c, x, 80, () => { // towers of gear on the main stage
          for (let k = 0; k < 6; k++) for (const q of [-1, 1]) { c.put(box(q * 27 - 25, 366 - (k + 1) * 42, 50, 41, 4), '#40386c', undefined, 0.5); c.dab(disc(q * 27, 387 - (k + 1) * 42, 15), '#1c1444'); c.line(disc(q * 27, 387 - (k + 1) * 42, 11), '#8c86c0', 2, 0.8); c.dab(box(q * 27 - 18, 369 - (k + 1) * 42, 36, 3), P.brass, 0.8); } c.put(box(-60, 98, 120, 14, 3), i % 2 ? '#c8587c' : '#5f7cc8'); }, [2]);
        c.do(() => c.put(box(-20, 366, TILE + 40, 50), ['#7c98a0', DUSK, '#2c2060'][z]));
      },
      live: [...row(9, -24, 0.8, 0, [1], 2.2)],
    },
    {
      h: 330, speed: 0.46, haze: '#3c2468', far: 0.04,
      draw(c) {
        const z = c.zones[1];
        for (const [x, a, col] of [[150, 'T-SHIRTS', P.coral], [620, 'LEMONADE', P.lemon]] as const) wrap(c, x, 90, () => { c.put(box(-66, 226, 132, 90, 3), '#d8b48c', 30); for (let i = 0; i < 9; i++) { c.put(box(-76 + i * 17, 196, 17, 28), i % 2 ? P.cream : col, undefined, 0.3); c.put(dome(-67.5 + i * 17, 224, 8.5, true), i % 2 ? P.cream : col, undefined, 0.3); } c.put(box(-56, 160, 112, 30, 4), '#6c48b0'); c.line(at(wordPath(a, 13), 0, 168), P.cream, 2.8); c.glow(0, 240, 110, '#ffd080', 0.6); for (let i = 0; i < 5; i++) c.put(i % 2 ? box(-50 + i * 22, 238, 15, 17, 3) : petals(4, 8), [P.sky, P.pink, P.mint][i % 3], undefined, 0.3); }, [0]);
        for (const [i, x] of [340, 440, 820].entries()) wrap(c, x, 60, () => { const h = 150 + i * 16; c.line(poly(0, 314, 0, 314 - h), P.cream, 4); c.put(new Path2D(`M0 ${314 - h}Q26 ${304 - h} 58 ${318 - h}Q30 ${330 - h} 0 ${352 - h}Z`), [P.violet, P.coral, P.sky][i]); c.at(20, 328 - h, 1, () => c.dab(reg(5, 9, 0, 0.5), P.lemon)); }, [0]);
        for (const [i, x] of [120, 470, 780].entries()) wrap(c, x, 60, () => { truss(c, -10, 120, 20, 200); for (const [q, col] of [[-22, NEON[i]], [0, NEON[i + 1]], [22, '#ffe08a']] as const) { c.put(box(q - 9, 98, 18, 22, 4), '#2c2454', undefined, 0.4); c.bulb(q, 108, 6, col); } }, [1]);
        for (const [i, x] of [220, 660].entries()) wrap(c, x, 90, () => { // monitors, cases and a riser
          c.put(box(-80, 262, 160, 54, 4), '#4c4284'); c.line(box(-74, 268, 148, 42, 3), '#a898f8', 2, 0.7); for (let k = -3; k < 4; k++) c.bulb(k * 21, 262, 3.4, NEON[(k + 4 + i) % 4]); c.put(poly(-34, 262, -20, 226, 34, 226, 40, 262), '#2c2454'); c.dab(disc(8, 244, 13), '#1c1444'); c.line(disc(8, 244, 10), '#8c86c0', 2); }, [2]);
        c.do(() => c.put(box(-20, 308, TILE + 40, 40), ['#8fa88c', '#584080', '#3c2f78'][z]));
      },
      live: [...row(7, -34, 1.15, 3, [1], 2.6)],
    },
    {
      h: 150, speed: 0.7, haze: '#1c1040', far: 0,
      draw(c) {
        for (const [i, x] of [90, 260, 520, 760].entries()) wrap(c, x, 60, (z) => c.at(0, 136, 1, () => {
          if (z === 0) { if (i % 2) camp(c, 0.95, [P.sky, P.coral][i >> 1]); else for (let k = 0; k < 6; k++) c.at(-26 + k * 10, 0, 1, () => { c.line(poly(0, 0, 0, -22 - (k % 3) * 7), '#5fa878', 2.6); c.put(petals(5, 7), [P.cream, P.lemon, P.pink][k % 3], undefined, 0.3); }); }
          else if (z === 2) { c.put(box(-34, -44, 68, 46, 4), '#2c2454', undefined, 0.8); c.line(box(-29, -39, 58, 36, 3), '#8c86c0', 2); for (const q of [-29, 26]) c.dab(disc(q, -4, 4), P.brass); c.line(at(wordPath('FRAGILE', 9), 0, -26), P.cream, 2); }
        }));
      },
      live: [...row(6, -2, 1.5, 7, [1], 2.9)],
    },
    floor(1, '#f8d8ff', (c) => {
      const z = c.zones[1];
      if (z === 2) { c.dab(box(-20, 0, TILE + 40, 110), '#4a3c8c'); for (let x = 0; x < TILE; x += 45) c.dab(box(x, 0, 43, 110), (x / 45) % 2 ? '#54449c' : '#463888'); for (let i = 0; i < 6; i++) { const p = new Path2D(); for (let q = -80; q <= 80; q += 8) p.lineTo(80 + i * 150 + q, 52 + Math.sin(q * 0.05 + i) * 18); c.line(p, '#1c1444', 5, 0.7); } for (let x = 20; x < TILE; x += 75) c.at(x, 88, 1, () => c.dab(box(-9, -2, 18, 4), P.lemon, 0.7)); }
      else { c.dab(box(-20, 0, TILE + 40, 110), z ? '#5c4a7c' : '#7c9478'); for (let i = 0; i < 90; i++) { const x = (i * 97) % TILE, y = 18 + ((i * 31) % 84); if (i % 7) c.line(poly(x - 4, y, x - 6, y - 8, x, y, x + 3, y - 9, x + 5, y), z ? '#8468a8' : '#a8c094', 2, 0.7); else c.at(x, y, 1, () => c.dab(i % 2 ? box(-7, -4, 14, 8, 1) : disc(0, 0, 4), [P.cream, P.lemon, P.pink][i % 3], 0.6), i); } }
    }),
  ],
};
