import { poly, reg } from './draw';
import { CARD as P, Cut, box, disc, dome, lamp, peg, petals } from './paper';
import { at, agave, tower } from './paso';
import { TILE, bob, floor, hill, spin, spots, swing, wrap, type Live, type Stage } from './sets';
import { wordPath } from './font';

/**
 * Los Angeles. Griffith Observatory looks down from stacked hills while the
 * sun goes. Stucco hillsides and skinny palms first, then the freeways, and
 * last the pier with its wheel lit up.
 */
const PEACH = '#ffc09a', BLUSH = '#f0989c', SAND = '#ecd8b4', STUCCO = '#f4e0c4', PALM = '#4fa070', DUSTY = '#b88a94';

/** Ninety feet of trunk and a shock of leaves. */
export function palm(c: Cut, h: number, lean = 0, s = 1) {
  const p = new Path2D(); p.moveTo(0, 6); p.quadraticCurveTo(lean * 0.1, -h * 0.5, lean, -h);
  c.line(p, '#7a4a4a', 8 * s); c.line(p, '#b88464', 5 * s); c.line(p, '#7a4a4a', 5 * s, 0.4, [2, 7]);
  c.at(lean, -h, s, () => {
    for (let i = 0; i < 5; i++) c.at(0, 4, 1, () => c.put(poly(-3, 0, 3, 0, 0, 24), '#a88a5c', undefined, 0.3), (i - 2) * 0.3); // the dry skirt
    for (let i = 0; i < 9; i++) c.at(0, 0, 1, () => { c.put(new Path2D('M0-3C20-13 40-9 52 9L43 6L41 12L33 6L29 11L22 5L17 8L0 4Z'), i % 2 ? PALM : '#6fc088', undefined, 0.5); }, -3.5 + i * 0.47);
  });
}
/** The observatory: white wings, three copper domes. */
function observatory(c: Cut) {
  c.put(box(-104, -34, 208, 40, 1), STUCCO, 26);
  for (let x = -96; x < 98; x += 12) c.pane(x, -26, 5, 18, 2, x % 24 !== 0);
  c.put(box(-108, -38, 216, 7, 1), '#fff4e0', undefined, 0.4);
  c.put(box(-38, -58, 76, 62, 1), STUCCO, 8); for (const x of [-26, -13, 0, 13, 26]) c.pane(x - 3, -50, 6, 30, 3);
  c.put(box(-42, -63, 84, 7, 1), '#fff4e0', undefined, 0.4);
  for (const [x, y, r] of [[0, -62, 34], [-88, -37, 17], [88, -37, 17]]) {
    c.put(dome(x, y, r, false, r * 1.04), '#5f9a8c', x + r * 0.2);
    for (const k of [-0.5, 0, 0.5]) c.line(new Path2D(`M${x + k * r * 1.5} ${y}Q${x + k * r * 1.3} ${y - r * 0.8} ${x} ${y - r}`), '#2f5a5c', 1.3, 0.5);
    c.put(box(x - 3, y - r * 1.04, 6, r * 0.7, 2), P.night, undefined, 0.2);
  }
  c.glow(0, -30, 120, PEACH, 0.45);
}
/** A flat-roofed hillside house on stilts, all window. */
function villa(c: Cut, w: number, col: string, i: number) {
  for (const x of [-w * 0.4, 0, w * 0.4]) c.line(poly(x, -2, x, 26), P.brown, 3.4);
  c.put(box(-w / 2, -34, w, 34, 2), col, w * 0.2);
  c.put(box(-w / 2 - 8, -41, w + 16, 8, 2), i % 2 ? '#d88a6a' : '#fff4e0', undefined, 0.7);
  for (let x = -w / 2 + 8; x < w / 2 - 14; x += 20) c.pane(x, -26, 15, 18, 1, (x + i) % 3 !== 0);
  c.put(box(-w / 2 - 5, -4, w + 10, 6, 1), '#fff4e0', undefined, 0.6);
}
/** Spanish roofs, arches and bougainvillea. */
function casita(c: Cut, w: number, h: number, col: string, i: number) {
  c.put(box(-w / 2, -h, w, h + 8, 1), col, w * 0.24);
  c.put(poly(-w / 2 - 7, -h + 3, w / 2 + 7, -h + 3, w / 2 - 9, -h - 17, -w / 2 + 9, -h - 17), '#c87858', 4);
  for (let x = -w / 2; x < w / 2 + 4; x += 9) c.put(dome(x, -h + 3, 4.5, true), '#d88a68', undefined, 0.3);
  for (let k = 0; k < Math.floor(w / 30); k++) { const x = -w / 2 + 20 + k * 30; c.put(dome(x, -26, 9), P.night, undefined, 0); c.pane(x - 9, -27, 18, 24, 0, (k + i) % 3 !== 1); if (h > 66) c.pane(x - 6, -h + 14, 12, 16, 5, (k + i) % 2 === 0); }
  for (let k = 0; k < 12; k++) c.at(-w / 2 + (k % 4) * 6, -h + 6 + k * 4, 1, () => c.put(petals(5, 6), k % 3 ? P.pink : PALM, undefined, 0.3));
}
/** Two decks of freeway curling through each other. */
const FREEWAY = (x: number) => 212 + Math.sin((x / TILE) * Math.PI * 2) * 34, UPPER = (x: number) => 150 - Math.sin((x / TILE) * Math.PI * 2) * 30;
function road(c: Cut, y: (x: number) => number, wide: number) {
  for (let x = 90; x < TILE; x += 180) wrap(c, x, 40, () => { c.put(poly(-9, y(x), 9, y(x), 7, 420, -7, 420), SAND, 1); c.put(poly(-26, y(x) + 6, 26, y(x) + 6, 9, y(x) + 34, -9, y(x) + 34), SAND, 2, 0.5); });
  const p = new Path2D(); for (let x = -20; x <= TILE + 20; x += 10) p.lineTo(x, y(x));
  c.do(() => {
    c.at(0, 9, 1, () => c.line(p, '#5a3a5c', wide + 8, 0.5));
    c.line(p, '#fff0d8', wide + 6); c.line(p, '#8c7888', wide); c.line(p, P.cream, 2, 0.8, [14, 12]);
    c.at(0, wide / 2 + 5, 1, () => c.line(p, SAND, 6));
  });
}
const headlight = (up: boolean): Pick<Live, 'reach' | 'draw'> => ({ reach: 16, draw(c) { c.dab(disc(0, 0, 11), up ? '#fff0c0' : '#ffc0a0', 0.25); c.put(box(-8, -4, 16, 8, 3), up ? '#8a9ac0' : '#c89aa8', undefined, 0.3); c.dab(disc(up ? -7 : 7, 0, 3), '#fff8dc'); } });
const CAR = [headlight(true), headlight(false)];
/** Tiny cars that follow the deck, nose to tail as ever. */
const traffic = (i: number, up: boolean): Live => ({
  ...CAR[up ? 0 : 1], as: CAR[up ? 0 : 1], x: 0, y: 0, roam: TILE, in: [1],
  move: (g, t) => { const x = (((i * 82 + (up ? -1 : 1) * t * 21) % TILE) + TILE) % TILE, y = up ? UPPER : FREEWAY; g.translate(x, y(x) - 400 - 2); g.rotate(Math.atan2(y(x + 6) - y(x - 6), 12)); },
});
const wheel: Live = {
  x: 500, y: -196, reach: 128, in: [2], move: spin(0.16),
  draw(c) {
    for (const r of [112, 92]) c.line(disc(0, 0, r), P.cream, r > 100 ? 5 : 3);
    for (let i = 0; i < 12; i++) c.at(0, 0, 1, () => {
      c.line(poly(0, 0, 0, -112), i % 2 ? BLUSH : P.lemon, 3); c.bulb(0, -102, 3.4, [P.lemon, P.pink, P.mint][i % 3]); c.bulb(0, -58, 2.4, P.cream);
      c.put(box(-9, -122, 18, 16, 5), [P.coral, P.lemon, P.sky, P.mint][i % 4], 2, 0.5);
    }, (i / 12) * Math.PI * 2);
    c.put(reg(10, 20), P.coral, undefined, 0.5); c.put(reg(5, 11, 0, 0.5), P.lemon, undefined, 0.3);
  },
};
/** Broad soft beams from where the sun is going down. */
const rays: Live = {
  x: 300, y: -300, reach: 210, roam: 420, in: [0, 1, 2], far: 0,
  draw(c) {
    const l = c.g.createRadialGradient(0, 0, 40, 0, 0, 205);
    l.addColorStop(0, 'rgba(255,240,192,0.5)'); l.addColorStop(1, 'rgba(255,240,192,0)');
    c.g.fillStyle = l;
    for (let i = 0; i < 9; i++) c.at(0, 0, 1, () => c.g.fill(poly(0, 0, -17, -205, 17, -205)), (i / 9) * Math.PI * 2);
  },
  move: (g, t) => { g.scale(1.75, 1.75); g.rotate(t * 0.025); g.globalAlpha = 0.85; },
};
const gondola = (x: number, i: number): Live => ({ x, y: -132, reach: 26, in: [2], move: bob(5, 1.1 + i * 0.2, 0.08), draw(c) { c.line(poly(0, -20, 0, 8), P.brown, 2); c.put(petals(6, 14), [P.coral, P.sky, P.lemon][i], 2); c.put(disc(0, 0, 6), P.cream, undefined, 0.3); } });
const frond = (x: number, i: number): Live => ({
  x, y: 0, reach: 92, move: swing(0.07, 1.1, i),
  draw(c) { for (let k = 0; k < 6; k++) c.at(0, -6, 1, () => c.put(new Path2D('M0-4C26-20 60-16 86 12L74 9L72 18L58 9L54 18L40 8L35 15L22 6L0 5Z'), k % 2 ? PALM : '#6fc088', undefined, 0.7), 0.1 + k * 0.56); },
});

export const losangeles: Stage = {
  soil: '#c89a7c', cloud: '#ffe0d0', sink: 330, bright: true,
  mood: [
    { tint: '#5a2c70', wash: 0.13, lamps: 0.15, sky: ['#7a86c8', '#c89cc4', '#ffb4a4', '#ffdca4'] },
    { tint: '#5a2464', wash: 0.2, lamps: 0.6, sky: ['#6a64b0', '#b87cb4', '#f8968c', '#ffc88a'] },
    { tint: '#2c1658', wash: 0.34, lamps: 1, sky: ['#3c3480', '#74509c', '#c87090', '#ffa87c'] },
  ],
  heaven(c, H) {
    spots(c, 36, H * 0.4);
    c.at(300, H - 640, 1, () => {
      for (const [r, a] of [[230, 0.12], [170, 0.16]] as const) c.dab(disc(0, 0, r), '#fff0c8', a);
      c.put(disc(0, 0, 118), '#ffb07a'); c.put(disc(0, 0, 96), '#ffc88c', undefined, 0.5); c.put(disc(0, 0, 72), '#ffe0a8', undefined, 0.5);
      // Cut into bands by the haze, as on every postcard.
      for (const [y, h] of [[36, 6], [54, 9], [76, 13]]) c.dab(box(-124, y, 248, h), '#e88a90', 0.55);
    });
  },
  layers: [
    { h: 20, speed: 0.1, haze: '#c89ab8', far: 0.06, top: true, draw() {}, live: [frond(40, 0), frond(330, 1), frond(610, 2)] },
    {
      h: 560, speed: 0.03, haze: '#c88aa8', far: 0.26,
      draw(c) {
        hill(c, 560, 190, [[2, 30, 0.6], [3, 18, 2], [7, 6, 0]], '#b880a4');
        hill(c, 560, 262, [[1, 34, 1.2], [4, 13, 0], [9, 4, 2]], '#c08494');
        wrap(c, 236, 120, () => c.at(0, 226, 1.06, () => observatory(c)));
        hill(c, 560, 318, [[2, 26, 3], [5, 9, 1]], '#a8807c');
        for (const [x, y, w, i] of [[470, 304, 62, 0], [600, 318, 74, 1], [735, 296, 58, 2], [850, 312, 70, 3], [60, 326, 64, 5]] as const) wrap(c, x, 60, () => c.at(0, y, 0.8, () => villa(c, w, [STUCCO, PEACH, BLUSH][i % 3], i)));
        for (let i = 0; i < 46; i++) { const x = c.num(0, TILE), y = c.num(350, 470), r = c.num(5, 11); wrap(c, x, 14, () => c.dab(dome(0, y, r), i % 3 ? '#6a9a78' : '#8aa070', 0.85)); }
        hill(c, 560, 420, [[3, 15, 0], [5, 7, 2]], '#948a78');
        for (const [i, x] of [40, 130, 330, 402, 560, 690, 760, 880].entries()) wrap(c, x, 60, () => c.at(0, 440 + (i % 3) * 10, 1, () => palm(c, 120 + ((i * 37) % 60), (i % 2 ? 1 : -1) * 9, 0.62)));
      },
      live: [rays],
    },
    {
      h: 400, speed: 0.2, haze: '#a870a0', far: 0.14,
      draw(c) {
        hill(c, 400, 300, [[2, 20, 0], [3, 10, 2]], '#c89888');
        // Stucco climbing the hill, terrace over terrace.
        for (const [i, [x, y, w]] of ([[70, 262, 92], [212, 238, 84], [350, 270, 98], [500, 246, 86], [640, 266, 94], [790, 240, 90]] as const).entries()) wrap(c, x, 70, () => c.at(0, y, 1, () => villa(c, w, [PEACH, STUCCO, BLUSH, '#e8c8a0'][i % 4], i)), [0]);
        for (const [i, [x, w, h]] of ([[20, 96, 56], [140, 104, 78], [280, 98, 60], [420, 108, 82], [570, 96, 58], [710, 106, 76], [840, 92, 62]] as const).entries()) wrap(c, x, 70, () => c.at(0, 356, 1, () => casita(c, w, h, [STUCCO, PEACH, '#f4c8b8', SAND][i % 4], i)), [0]);
        // Downtown, behind the interchange.
        for (const [i, [x, w, h]] of ([[330, 60, 200], [396, 54, 268], [456, 70, 226], [524, 56, 300], [588, 66, 210], [120, 58, 150], [780, 62, 160]] as const).entries()) wrap(c, x, 60, () => c.at(0, 380, 1, () => tower(c, w, h, [DUSTY, '#9a80a8', '#c08a8c'][i % 3], [3, 1, 2, 3][i % 4])), [1]);
        if (c.zones[1] === 1) { road(c, UPPER, 20); road(c, FREEWAY, 24); }
        // The Pacific, with the light laid across it.
        c.do(() => { if (c.zones[1] !== 2) return; c.put(box(-20, 270, TILE + 40, 150), '#6a7cb0'); for (let i = 0; i < 70; i++) c.line(poly((i * 131) % TILE, 278 + (i % 9) * 13, ((i * 131) % TILE) + 26, 278 + (i % 9) * 13), i % 2 ? '#ffd0a8' : P.cream, 2.4, 0.5); });
        for (const [i, x] of [90, 245, 460, 600, 750].entries()) wrap(c, x, 60, () => c.at(0, 372, 1, () => palm(c, 200 + ((i * 53) % 70), (i % 2 ? 1 : -1) * 14, 0.95)), [0, 1]);
        c.do(() => c.put(box(-20, 370, TILE + 40, 60), '#c8a088'));
      },
      live: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap((i) => [traffic(i, true), traffic(i + 0.4, false)]),
    },
    {
      h: 330, speed: 0.44, haze: '#7a4a88', far: 0.05,
      draw(c) {
        for (const [i, x] of [80, 300, 520, 745].entries()) wrap(c, x, 60, () => c.at(0, 312, 1, () => palm(c, 226 + (i % 2) * 34, i % 2 ? 18 : -14, 1.25)), [0, 1]);
        for (const [x, w, a, b] of [[190, 118, 'DRIVE IN', P.mint], [630, 124, 'SURF CLUB', BLUSH]] as const) wrap(c, x, 80, () => { // swoopy-roofed diners
          c.put(box(-w / 2, 256, w, 60, 2), STUCCO, 26); for (let k = 0; k < 5; k++) c.pane(-w / 2 + 8 + k * 21, 268, 17, 26, 1);
          c.put(poly(-w / 2 - 14, 258, w / 2 + 22, 236, w / 2 + 22, 246, -w / 2 - 14, 268), b, 20);
          c.put(box(-4, 168, 8, 78), P.cream); c.put(poly(-48, 158, 42, 150, 52, 184, -44, 190), b, 10); c.line(at(wordPath(a, 11), 2, 165), P.night, 2.6); c.at(42, 146, 1, () => { c.put(reg(8, 15, 0, 0.35), P.lemon, undefined, 0.4); c.glow(0, 0, 40, P.lemon, 0.6); });
        }, [0, 1]);
        wrap(c, 420, 70, () => { // the big green sign over the on-ramp
          for (const x of [-52, 52]) c.put(box(x - 3, 200, 6, 116), P.grey); c.put(box(-64, 154, 128, 56, 5), '#3f8a6c'); c.line(box(-59, 159, 118, 46, 4), P.cream, 2); c.line(at(wordPath('HOLLYWOOD', 10), 0, 166), P.cream, 2.1); c.line(at(wordPath('EXIT 9', 10), 0, 187), P.cream, 2.1);
        }, [1]);
        // Santa Monica Pier: piles, planks, a gateway, and the legs of the wheel.
        c.do(() => {
          if (c.zones[1] !== 2) return;
          for (let x = 15; x < TILE; x += 60) { c.put(box(x - 5, 262, 10, 70), P.brown, x); c.line(poly(x, 268, x + 60, 316), P.brown, 3, 0.7); }
          c.put(box(-20, 248, TILE + 40, 16, 1), '#b88468'); for (let x = 0; x < TILE; x += 15) c.dab(box(x, 248, 1.6, 16), '#5a3448', 0.5);
          for (let x = 0; x < TILE; x += 20) c.line(poly(x, 248, x, 230), P.cream, 2.4, 0.9); c.line(poly(-20, 231, TILE + 20, 231), P.cream, 3);
          for (let x = 10; x < TILE; x += 40) c.bulb(x, 226, 2.8, x % 80 === 10 ? P.lemon : P.pink);
        });
        wrap(c, 500, 130, () => { for (const s of [-1, 1]) { c.line(poly(0, 134, s * 62, 250), P.cream, 9); c.line(poly(0, 134, s * 62, 250), BLUSH, 4); } }, [2]);
        wrap(c, 170, 110, () => { // the arch at the end of the street
          for (const x of [-82, 82]) c.put(box(x - 6, 150, 12, 100), '#4f8ab0', x); const p = new Path2D('M-96 164Q0 78 96 164L88 186Q0 112-88 186Z'); c.put(p, '#4f8ab0', 8); c.line(p, P.cream, 2.4);
          for (const [i, ch] of [...'THE PIER'].entries()) { const u = (i - 3.5) / 4.3; if (ch !== ' ') c.at(u * 78, 124 + u * u * 34, 1, () => c.line(wordPath(ch, 14), P.lemon, 3.2), u * 0.62); }
          for (let i = -4; i <= 4; i++) c.bulb(i * 20, 116 + i * i * 2.7, 2.6);
        }, [2]);
        for (const [x, col] of [[330, P.mint], [700, P.coral], [830, P.lemon]] as const) wrap(c, x, 60, () => { c.put(box(-34, 206, 68, 42, 2), STUCCO, 10); for (let i = 0; i < 6; i++) { c.put(box(-42 + i * 14, 186, 14, 22), i % 2 ? P.cream : col, undefined, 0.3); c.put(dome(-35 + i * 14, 208, 7, true), i % 2 ? P.cream : col, undefined, 0.3); } c.pane(-24, 216, 48, 20, 2); }, [2]);
        for (const x of [60, 390, 610, 860]) wrap(c, x, 50, () => lamp(c, 0, 312, 120), [0, 1]);
        c.do(() => c.put(box(-20, 308, TILE + 40, 40), '#d8ac8c'));
      },
      live: [wheel, gondola(700, 0), gondola(330, 1), gondola(830, 2)],
    },
    {
      h: 150, speed: 0.7, haze: '#4a2468', far: 0,
      draw(c) {
        for (const [i, x] of [30, 170, 430, 560, 800].entries()) wrap(c, x, 60, () => c.at(0, 134, 0.95, () => { if (i % 2) agave(c, 1); else for (let k = 0; k < 7; k++) c.at(-30 + k * 10, -10 - (k % 3) * 9, 1, () => c.put(petals(6, 14), k % 3 ? PALM : P.pink, undefined, 0.6)); }));
        for (const x of [100, 640]) wrap(c, x, 40, () => { c.put(box(-24, 74, 48, 58, 3), '#5f9ab0', 8); c.put(poly(-34, 74, 34, 74, 26, 60, -26, 60), BLUSH, 4); c.pane(-15, 84, 30, 20, 2); for (const q of [-20, 20]) c.line(poly(q, 130, q * 1.3, 142), P.cream, 4); }); // lifeguard huts
        for (const [i, x] of [250, 330, 500, 720, 870].entries()) wrap(c, x, 40, () => { c.line(poly(0, 134, 8, 84), P.cream, 3); c.at(8, 84, 1, () => { c.put(dome(0, 6, 32, false, 24), [P.coral, P.lemon, P.sky, P.mint, P.pink][i], undefined); for (const q of [-16, 6]) c.dab(poly(q, 6, q + 10, 6, 0, -18), P.cream, 0.8); }, 0.16); });
        for (let i = 0; i < 7; i++) { const x = c.num(0, TILE), h = c.num(20, 28); wrap(c, x, 12, () => peg(c, 0, 136, h)); }
        c.do(() => c.put(box(-20, 131, TILE + 40, 30), '#d8b08c'));
      },
    },
    floor(1, '#ffe8c4', (c) => {
      // The boardwalk, with the stars let into it.
      c.dab(box(-20, 0, TILE + 40, 110), '#a87c80');
      c.dab(box(-20, 14, TILE + 40, 62), '#6a5070');
      for (let i = 0; i < 9; i++) {
        const x = 50 + i * 100;
        c.line(poly(x + 50, 12, x + 50, 76), P.cream, 1.6, 0.4);
        c.at(x, 45, 1, () => { c.put(reg(5, 25, 0, 0.45), '#f0a0a0', undefined, 0.4); c.line(reg(5, 25, 0, 0.45), P.lemon, 2); c.dab([disc(0, 1, 5), box(-5, -4, 10, 8, 1), petals(5, 5)][i % 3], P.lemon); });
      }
      c.dab(box(-20, 76, TILE + 40, 40), '#d8b48c');
      for (let i = 0; i < 60; i++) c.dab(disc(6 + ((i * 163) % (TILE - 12)), 80 + ((i * 47) % 28), 1.6), i % 2 ? P.cream : '#a87860', 0.5);
    }),
  ],
};
