import { mix, poly } from './draw';
import { CARD as P, Cut, box, disc, dome, lamp, peg, petals } from './paper';
import { at, tower } from './paso';
import { TILE, floor, spots, swing, wrap, type Live, type Stage } from './sets';
import { wordPath } from './font';

/**
 * New York. The Empire State and Chrysler buildings stand over everything.
 * Midtown first, then the Brooklyn Bridge and the elevated train, and last
 * Central Park after dark with the lights on all round it.
 */
const BRICK = '#b8705c', TERRA = '#c98a68', STONE = '#b8b0aa', SLATE = '#7a86a8', AMBER = '#ffc84a', CONCRETE = '#98949e';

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
/** A barrel on legs, the hat every old roof wears. */
export function tank(c: Cut, x: number, y: number, s: number) {
  c.at(x, y, s, () => {
    for (const q of [-13, -4, 4, 13]) c.line(poly(q, 0, q * 0.8, -20), P.brown, 2.6);
    c.line(poly(-13, -3, 12, -17), P.brown, 1.6); c.line(poly(13, -3, -12, -17), P.brown, 1.6);
    c.put(box(-16, -48, 32, 30, 2), '#a8745a', 4);
    for (const q of [-42, -34, -26]) c.line(poly(-16, q, 16, q), '#5a3844', 1.4, 0.8);
    c.put(poly(-20, -47, 20, -47, 0, -64), SLATE, 0);
  });
}
/** Brick walk-up: cornice, tall windows, and a fire escape zigzagging down the front. */
function walkup(c: Cut, w: number, h: number, brick: string, i: number) {
  c.put(box(-w / 2, -h, w, h + 8, 1), brick, w * 0.28);
  for (let y = -h + 16, r = 0; y < -6; y += 9, r++) for (let x = -w / 2 + 4 + (r % 2) * 8; x < w / 2 - 8; x += 18) c.dab(box(x, y, 8, 2.4), '#ffffff', 0.09);
  c.put(box(-w / 2 - 5, -h - 6, w + 10, 13, 2), mix(brick, P.cream, 0.6), undefined, 0.6);
  for (let x = -w / 2 + 3; x < w / 2 - 4; x += 10) c.dab(box(x, -h + 7, 5, 5), mix(brick, P.cream, 0.5));
  const n = Math.floor(w / 24);
  for (let y = -h + 24; y < -50; y += 34) for (let k = 0; k < n; k++) {
    const x = -w / 2 + 9 + k * ((w - 14) / n);
    c.pane(x, y, 12, 20, 1, (k * 3 + i + Math.round(y / 34)) % 4 !== 0);
    c.dab(box(x - 2, y + 20, 16, 3), P.cream, 0.8);
  }
  if (i % 2 === 0) for (let y = -h + 47, r = 0; y < -40; y += 34, r++) { // landings and ladders
    c.put(box(-w * 0.28, y, w * 0.56, 4, 1), P.night, undefined, 0.7);
    for (let x = -w * 0.28; x <= w * 0.28; x += 6) c.line(poly(x, y, x, y - 10), P.night, 1.2, 0.9);
    c.line(poly(-w * 0.28, y - 10, w * 0.28, y - 10), P.night, 1.8);
    if (y < -74) { const s = r % 2 ? 1 : -1; c.line(poly(s * w * 0.22, y + 2, -s * w * 0.12, y + 33), P.night, 2.6); c.line(poly(s * w * 0.22 + 6, y + 2, -s * w * 0.12 + 6, y + 33), P.night, 2.6); }
  }
  c.pane(-w / 2 + 7, -34, w - 14, 28, 2);
  for (let k = 0; k * 11 < w - 8; k++) c.put(poly(-w / 2 + 3 + k * 11, -46, -w / 2 + 14 + k * 11, -46, -w / 2 + 15 + k * 11, -32, -w / 2 + 2 + k * 11, -32), k % 2 ? P.cream : [AMBER, '#5f9a8a', '#c4605a'][i % 3], undefined, 0.3);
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
const TREES = ['#5f9a6a', '#7fae5c', '#c8a04a', '#4f8a7a'];

const cabToy: Pick<Live, 'reach' | 'draw'> = {
  reach: 48,
  draw(c) {
    c.put(new Path2D('M-38 12V0Q-38-6-30-7L-20-22Q-18-25-12-25H12Q17-25 20-21L28-7Q38-5 38 2V12Z'), AMBER, 14);
    c.pane(-17, -20, 15, 12, 2, false); c.pane(1, -20, 15, 12, 2, false);
    for (let i = 0; i < 15; i++) c.dab(box(-37 + i * 5, i % 2 ? -3 : 0, 5, 3), P.night);
    c.put(box(-9, -33, 18, 8, 2), P.cream, undefined, 0.4);
    for (const x of [-22, 22]) { c.put(disc(x, 13, 8.5), P.night, undefined, 0.4); c.dab(disc(x, 13, 3.6), P.cream); }
    c.bulb(-37, 3, 2.6, P.cream);
  },
};
const cab = (i: number): Live => ({
  ...cabToy, x: 120 + i * 300, y: -30, roam: 130, as: cabToy,
  // Card on a stick: it rocks along, and now and then changes its mind.
  move: (g, t) => { g.translate(Math.sin(t * 0.5 + i * 2.4) * 120, -Math.abs(Math.sin(t * 7 + i)) * 2.4); g.rotate(Math.sin(t * 7 + i) * 0.035); },
});
const steamToy: Pick<Live, 'reach' | 'draw'> = { reach: 34, draw(c) { for (const [x, y, r] of [[-10, 6, 15], [10, 4, 14], [0, -10, 17]]) c.put(disc(x, y, r), '#f2ecec', undefined, 0.5, false); } };
const steam = (x: number, i: number): Live => ({
  ...steamToy, x, y: -26, roam: 110, as: steamToy,
  move: (g, t) => { const k = (t * 0.2 + i / 3 + x * 0.01) % 1; g.translate(Math.sin(k * 5 + x) * 9, -k * 105); g.scale(0.4 + k * 0.95, 0.4 + k * 0.95); g.globalAlpha = Math.min(k * 6, 1 - k) * 0.6; },
});
const train: Live = {
  x: 420, y: -181, reach: 158, roam: 900, in: [1],
  draw(c) {
    for (const x of [-104, 0, 104]) c.at(x, 0, 1, () => {
      c.put(box(-49, -23, 98, 40, 5), '#a8b4c4', 18); c.dab(box(-49, 2, 98, 6), AMBER);
      for (let k = 0; k < 5; k++) c.pane(-42 + k * 17.5, -16, 12, 13, 2);
      for (const q of [-32, 32]) c.put(disc(q, 18, 6), P.night, undefined, 0.3);
    });
    c.at(-138, -9, 1, () => { c.put(disc(0, 0, 8), P.coral, undefined, 0.3); c.line(at(wordPath('A', 9), 0, -4.5), P.cream, 2); });
    c.bulb(-153, 10, 3, P.cream);
  },
  // Through it comes, then the track is quiet for a while.
  move: (g, t) => g.translate(700 - ((t * 0.09) % 1) * 1500, Math.sin(t * 22) * 0.7),
};
const washing = (x: number, col: string, i: number): Live => ({
  x, y: 24, reach: 40, in: [0, 1], move: swing(0.13, 1.7, i),
  draw(c) {
    if (i % 2) { c.put(new Path2D('M-11 0H11L22 9L15 18L11 14V33H-11V14L-15 18L-22 9Z'), col, 2); for (const q of [-9, 9]) c.dab(box(q - 1.4, -4, 2.8, 8), P.brown); } else { c.put(box(-14, 0, 28, 34, 1), col, 2); for (const y of [8, 26]) c.dab(box(-14, y, 28, 3), P.cream, 0.8); for (const q of [-11, 11]) c.dab(box(q - 1.4, -4, 2.8, 8), P.brown); }
  },
});

export const newyork: Stage = {
  soil: '#5c5868', cloud: '#e8e4ea', sink: 380, bright: true,
  mood: [
    { tint: '#2a2c5c', wash: 0.14, lamps: 0.12, sky: ['#5f7fae', '#86a0c4', '#b8c0cc', '#f0d8b4'] },
    { tint: '#3c2450', wash: 0.24, lamps: 0.5, sky: ['#4a5a94', '#7f7aa8', '#c89494', '#ffc880'] },
    { tint: '#161a48', wash: 0.4, lamps: 1, sky: ['#141c4a', '#2a3670', '#4f5488', '#b0808a'] },
  ],
  heaven(c, H) {
    spots(c, 50, H * 0.45);
    c.at(150, H - 700, 1, () => { c.dab(disc(0, 0, 150), '#fff0c8', 0.13); c.put(disc(0, 0, 74), '#ffd88a'); c.put(disc(0, 0, 55), '#ffe8b4', undefined, 0.5); });
  },
  layers: [
    {
      h: 120, speed: 0.1, haze: '#a8a4c0', far: 0.08, top: true,
      draw(c) { for (const x of [225, 675]) wrap(c, x, 240, () => { const p = new Path2D('M-225 4Q0 42 225 4'); c.line(p, P.cream, 2, 0.8); }); },
      live: [washing(90, '#c4605a', 0), washing(165, P.cream, 1), washing(260, SLATE, 0), washing(340, AMBER, 1), washing(560, '#5f9a8a', 1), washing(640, '#c4605a', 0), washing(730, P.cream, 1), washing(810, AMBER, 0)],
    },
    {
      h: 700, speed: 0.03, haze: '#8c96b8', far: 0.24,
      draw(c) {
        for (const [i, [x, w, h]] of ([[40, 66, 260], [120, 54, 330], [330, 60, 300], [420, 74, 240], [600, 58, 340], [780, 70, 280], [860, 56, 350]] as const).entries()) wrap(c, x, 60, () => c.at(0, 690, 1, () => tower(c, w, h, [SLATE, '#8a8098', '#6f7ca4'][i % 3], i % 4)));
        wrap(c, 216, 80, () => c.at(0, 690, 1, () => empire(c)));
        wrap(c, 512, 70, () => c.at(0, 690, 1, () => chrysler(c)));
        for (const [i, [x, w, h]] of ([[10, 80, 180], [110, 70, 220], [310, 82, 190], [410, 66, 230], [600, 84, 200], [690, 74, 250], [800, 80, 180]] as const).entries()) wrap(c, x, 60, () => c.at(0, 694, 1, () => tower(c, w, h, ['#6a7298', '#87788c', '#5f6a92'][i % 3], (i + 2) % 4)));
      },
    },
    {
      h: 420, speed: 0.2, haze: '#6f6c98', far: 0.14,
      draw(c) {
        for (const [i, [x, s]] of ([[70, [[104, 120], [78, 60], [48, 40]]], [196, [[92, 170], [64, 40]]], [318, [[108, 100], [84, 96], [52, 44]]], [440, [[94, 150], [66, 70]]], [566, [[110, 116], [80, 50]]], [690, [[90, 180], [62, 60], [36, 26]]], [812, [[104, 130], [76, 56]]]] as [number, [number, number][]][]).entries()) wrap(c, x, 70, () => c.at(0, 372, 1, () => {
          const y = steps(c, s, [STONE, TERRA, CONCRETE, BRICK][i % 4]);
          if (i % 2) tank(c, 0, y - 2, 0.9); else { c.put(poly(-4, y, 4, y, 0, y - 40), P.cream, 0); c.bulb(0, y - 42, 2.4, P.coral); }
        }), [0]);
        c.do(() => { if (c.zones[1] === 1) { c.put(box(-20, 330, TILE + 40, 110), '#5a7a9c'); for (let i = 0; i < 40; i++) c.line(poly(i * 23, 344 + (i % 4) * 18, i * 23 + 15, 344 + (i % 4) * 18), P.cream, 2, 0.4); } });
        if (c.zones[1] === 1) bridge(c);
        for (const [i, [x, w, h]] of ([[46, 74, 190], [132, 62, 270], [218, 84, 210], [310, 64, 300], [398, 76, 230], [486, 68, 320], [574, 82, 200], [664, 64, 280], [748, 80, 220], [840, 70, 300]] as const).entries()) wrap(c, x, 60, () => c.at(0, 376, 1, () => tower(c, w, h * 0.86, ['#5f6aa4', '#7a6a94', '#566c9c', '#8c6c80'][i % 4], i % 4)), [2]);
        c.do(() => c.put(box(-20, 372, TILE + 40, 70), '#6c6880'));
      },
    },
    {
      h: 300, speed: 0.44, haze: '#4a4478', far: 0.05,
      draw(c) {
        for (const [i, [x, w, h]] of ([[62, 116, 150], [190, 122, 182], [322, 118, 136], [450, 120, 172], [580, 120, 146], [708, 118, 186], [836, 120, 140]] as const).entries()) wrap(c, x, 74, () => c.at(0, 280, 1, () => { walkup(c, w, h, [BRICK, '#a8685c', TERRA, '#94606a'][i % 4], i); if (i % 3 === 1) tank(c, w * 0.2, -h - 4, 0.8); }), [0]);
        // The elevated line: riveted legs, crossed braces, and a deck of sleepers.
        for (let x = 75; x < TILE; x += 150) wrap(c, x, 60, () => {
          for (const q of [-30, 30]) { c.put(box(q - 5, 150, 10, 140), '#5f7a78', q + 1); for (let y = 160; y < 280; y += 14) c.dab(disc(q, y, 1.6), P.cream, 0.7); }
          c.line(poly(-30, 170, 30, 220), '#5f7a78', 4); c.line(poly(30, 170, -30, 220), '#5f7a78', 4);
          c.put(new Path2D('M-60 150Q-34 152-34 176H-26Q-26 158 0 158Q26 158 26 176H34Q34 152 60 150Z'), '#5f7a78', undefined, 0.6);
        }, [1]);
        c.do(() => { if (c.zones[1] !== 1) return; c.put(box(-20, 134, TILE + 40, 18, 1), '#4f6664'); for (let x = 0; x < TILE; x += 15) c.dab(box(x + 2, 128, 10, 7), P.brown); c.dab(box(-20, 126, TILE + 40, 3), '#c8ccd4'); for (let x = 7; x < TILE; x += 30) c.dab(disc(x, 143, 2), P.cream, 0.7); });
        for (const [x, s, k] of [[60, 1.1, 0], [180, 0.9, 1], [310, 1.2, 2], [440, 0.95, 3], [560, 1.1, 0], [690, 1, 2], [820, 1.15, 1]] as const) wrap(c, x, 80, () => c.at(0, 282, s, () => elm(c, 1, TREES[k])), [2]);
        wrap(c, 250, 110, () => { // Bow Bridge, near enough
          c.put(new Path2D('M-100 286Q0 200 100 286H84Q0 232-84 286Z'), P.cream, 0); for (let i = -5; i <= 5; i++) c.line(poly(i * 15, 254 + i * i * 1.1, i * 15, 236 + i * i * 1.1), P.cream, 3); c.line(new Path2D('M-96 270Q0 200 96 270'), P.cream, 4);
        }, [2]);
        for (const x of [120, 380, 630, 760]) wrap(c, x, 50, () => lamp(c, 0, 280, 118), [1, 2]);
        c.do(() => c.put(box(-20, 276, TILE + 40, 40), '#8c8694'));
      },
      live: [train],
    },
    {
      h: 150, speed: 0.7, haze: '#3a2c68', far: 0,
      draw(c) {
        c.do(() => c.put(box(-20, 122, TILE + 40, 40), '#6c6878'));
        for (let i = 0; i < 11; i++) { const x = c.num(0, TILE), h = c.num(22, 30); wrap(c, x, 12, () => peg(c, 0, 124, h)); }
        for (const x of [75, 330, 610]) wrap(c, x, 30, () => { c.put(disc(0, 130, 20, 6), '#4a4658', undefined, 0.4); for (const q of [-10, -3, 4, 11]) c.dab(box(q - 1, 126, 2, 8), P.cream, 0.6); }); // steam vents
        for (const x of [200, 760]) wrap(c, x, 30, () => { c.put(box(-15, 88, 30, 40, 3), '#4f7a9a', 4); c.put(dome(0, 90, 15), '#4f7a9a', 4); c.dab(box(-9, 96, 18, 4, 1), P.night); c.line(at(wordPath('MAIL', 6), 0, 106), P.cream, 1.6); });
        for (const x of [470, 860]) wrap(c, x, 34, () => { c.put(box(-2.5, 44, 5, 88), '#3f6a5c'); c.put(box(-24, 40, 50, 14, 2), '#3f8a68', undefined, 0.6); c.line(at(wordPath('BROADWAY', 6), 1, 44), P.cream, 1.4); c.put(box(-15, 58, 30, 12, 2), P.night, undefined, 0.6); c.line(at(wordPath('ONE WAY', 5), 0, 61.5), P.cream, 1.2); });
        for (const x of [270, 690]) wrap(c, x, 22, () => { c.put(box(-2.5, 56, 5, 76), P.night); c.put(box(-9, 28, 18, 42, 4), AMBER, 2); for (const [y, col] of [[37, '#a86a5a'], [49, '#c8a04a'], [61, P.mint]] as const) c.bulb(0, y, 4, col); });
      },
      live: [cab(0), cab(1), cab(2), ...[75, 330, 610].flatMap((x) => [0, 1, 2].map((i) => steam(x, i)))],
    },
    floor(1, '#e8dcc8', (c) => {
      // Street above, and the subway underneath: white tiles, a mosaic band, and the track.
      c.dab(box(-20, 0, TILE + 40, 110), '#7a7484');
      c.dab(box(-20, 16, TILE + 40, 90), '#c8c4cc');
      for (let y = 18, r = 0; y < 84; y += 11, r++) for (let x = -10 + (r % 2) * 10; x < TILE + 20; x += 20) c.dab(box(x + 1, y + 1, 18, 9, 1), r === 2 || r === 3 ? '#5f8a94' : '#e0dce0', 0.8);
      for (const [x, word] of [[150, '42 ST'], [450, 'CANAL ST'], [750, '59 ST']] as const) { c.put(box(x - 52, 30, 104, 30, 3), '#2f4a6a'); c.line(box(x - 48, 34, 96, 22, 2), AMBER, 2); c.line(at(wordPath(word, 12), x, 39), P.cream, 2.6); }
      c.dab(box(-20, 84, TILE + 40, 30), '#3a3448');
      for (let x = 0; x < TILE; x += 20) c.dab(box(x + 3, 92, 12, 6), P.brown);
      c.dab(box(-20, 88, TILE + 40, 3), '#c8ccd4');
      for (const x of [300, 600, 890]) c.put(box(x - 8, 14, 16, 74), '#5f7a78', x);
    }),
  ],
};
