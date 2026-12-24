import { poly, reg } from './draw';
import { CARD as P, Cut, box, disc } from './paper';
import { TILE, bob, floor, spin, swing, wrap, type Live, type Stage } from './sets';
import { wordPath } from './font';
import { at } from './paso';

/**
 * Cartridge Kingdom: inside a game from long ago, where everything is made of
 * squares. Meadows first, then the castle cellars, and last the bonus level
 * nobody ever found.
 */
const S = 12;
const GRASS = '#6fc08a', TURF = '#4f9f7c', MUD = '#b07a5c', STONE = '#7a78ac', DARK = '#4c4a84', LAVA = '#f0a060', ICE = '#a8dcf0';
/** A picture in squares, one letter each, standing on its bottom edge. */
export function pix(c: Cut, rows: string[], s: number, cols: Record<string, string>, lift = 0.6) {
  const w = rows[0].length, all = new Path2D(), by: Record<string, Path2D> = {};
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (!cols[ch]) return;
    const q = [(x - w / 2) * s, (y - rows.length) * s, s + 0.5, s + 0.5] as const;
    all.rect(...q);
    (by[ch] ??= new Path2D()).rect(...q);
  }));
  c.put(all, Object.values(cols)[0], undefined, lift, false);
  for (const ch in by) c.dab(by[ch], cols[ch]);
}
/** A skyline that climbs in whole squares. */
function steps(c: Cut, h: number, base: number, waves: [number, number, number][], col: string, top: string, s = 30) {
  const p = new Path2D(), cap = new Path2D();
  p.moveTo(-30, h + 20);
  for (let x = -30; x < TILE + 30; x += s) {
    const y = Math.round((base - waves.reduce((q, [n, size, by]) => q + Math.sin((x / TILE) * n * Math.PI * 2 + by) * size, 0)) / (s / 2)) * (s / 2);
    p.lineTo(x, y); p.lineTo(x + s, y);
    cap.rect(x, y, s + 0.5, s * 0.3);
    if ((x / s) % 3 === 0) cap.rect(x, y, s / 2, s * 0.6);
  }
  p.lineTo(TILE + 30, h + 20); p.closePath();
  c.do(() => { c.put(p, col); c.dab(cap, top); });
}
const TREE = ['...aaa...', '..aabba..', '.aabbbaa.', 'aabbaaaaa', 'aaaaaabba', '.aaaabba.', '...tt....', '...tt....', '...tt....'];
const tree8 = (c: Cut, s: number, i: number) => pix(c, TREE, s, { a: ['#4f9f7c', '#d88aa8', '#e0a860'][i % 3], b: ['#8fd49a', '#f4b8cc', '#f4d088'][i % 3], t: '#8a5a56' });
const FLOWER = ['.a.', 'aba', '.a.', '.g.', 'gg.'];
const KEEP = ['a.a.a.....a.a.a', 'aaaaa.....aaaaa', 'aaaaa.a.a.aaaaa', 'abbaa.aaa.aabba', 'abbaaaaaaaaabba', 'aaaaaaaaaaaaaaa', 'aaaaaabbbaaaaaa', 'aaaaabbbbbaaaaa', 'aaaaabbbbbaaaaa'];
const GEM = ['..aaa..', '.abbba.', 'abbccba', '.abcba.', '..aba..', '...a...'];
const HEART = ['.aa.aa.', 'abbaaaa', 'abaaaaa', '.aaaaa.', '..aaa..', '...a...'];
const TORCH = ['..y..', '.yoy.', '.yoo.', '..o..', '.www.', '..w..', '..w..'];
const brick = (c: Cut, x: number, y: number, w: number, h: number, col: string, line: string) => {
  c.put(box(x, y, w, h), col, undefined, 0.7);
  for (let v = 0, r = 0; v < h; v += S, r++) { c.dab(box(x, y + v, w, 2), line, 0.6); for (let q = (r % 2) * S; q < w; q += S * 2) c.dab(box(x + q, y + v, 2, S), line, 0.6); }
};
const cloud8 = (x: number, y: number, i: number): Live => ({ x, y, reach: 60, in: [0], move: bob(5, 0.6 + i * 0.1), draw: (c) => pix(c, ['...www....', '.wwwwwww..', 'wwwwwwwwww', 'sswwwwwsss'], 10, { w: '#ffffff', s: '#c8e0f4' }, 0.3) });
/** Blocks that hang in the air for no reason at all, as they always have. */
const ledge = (x: number, y: number, n: number, i: number, areas = [0]): Live => ({
  x, y, reach: n * 14 + 6, in: areas, move: bob(7, 0.8 + i * 0.13),
  draw: (c) => { for (let k = 0; k < n; k++) { const q = (k - n / 2) * 24; c.put(box(q, -12, 24, 24), areas[0] ? '#8a68c8' : MUD, undefined, 0.6); c.dab(box(q, -12, 24, 7), areas[0] ? '#c8a8f0' : GRASS); c.dab(box(q + 4, 0, 5, 5), '#ffffff', 0.3); c.dab(box(q + 14, 5, 5, 5), '#1c0c40', 0.2); } },
});
const coinless = (x: number, y: number, i: number, areas: number[], art = GEM, cols: Record<string, string> = { a: '#5fb8e0', b: '#a8e4f8', c: '#ffffff' }): Live => ({ x, y, reach: 26, in: areas, move: bob(6, 1.6, 0), draw: (c) => { c.glow(0, -14, 40, cols.b ?? P.lemon, 0.5); c.at(0, i % 2 ? 0 : 6, 1, () => pix(c, art, 5, cols, 0.4)); } });
const sun: Live = { x: 300, y: -520, reach: 84, in: [0, 1, 2], far: 0, move: spin(0), draw: (c) => pix(c, ['..yyyyy..', '.yyyyyyy.', 'yywwyyyyy', 'yywyyyyyy', 'yyyyyyyyy', 'yyyyyyyoy', 'yyyyyyooy', '.yyyooyy.', '..yyyyy..'], 13, { y: '#ffe08a', w: '#fff8dc', o: '#f4b868' }, 0.4) };
const flame = (x: number, y: number, i: number): Live => ({ x, y, reach: 22, in: [1], move: (g, t) => g.scale(1, 1 + 0.12 * Math.sign(Math.sin(t * 7 + i * 2))), draw: (c) => { c.glow(0, -22, 90, '#ffb860', 0.6); pix(c, TORCH, 6, { w: '#8a5a56', y: '#ffe08a', o: '#f5a45c' }, 0.2); } });

export const cartridge: Stage = {
  soil: '#5a4a86', cloud: '', sink: 200, bright: true,
  mood: [
    { tint: '#2a3a8c', wash: 0.08, lamps: 0.1, sky: ['#5a8ae0', '#7fb4f0', '#a8d8f4', '#d8f0e8'] },
    { tint: '#241456', wash: 0.2, lamps: 0.95, sky: ['#2c2460', '#443478', '#6a4488', '#a86888'] },
    { tint: '#180e4c', wash: 0.16, lamps: 1, sky: ['#141048', '#2c1c74', '#5a30a0', '#a058b8'] },
  ],
  heaven(c, H) {
    for (let i = 0; i < 90; i++) { const s = c.pick(3, 3, 4, 6); c.dab(box(c.num(0, 600), c.num(0, H * 0.7), s, s), c.pick('#ffffff', '#ffe08a', '#a8e4f8'), c.num(0.25, 0.8)); }
  },
  layers: [
    { h: 20, speed: 0.08, haze: '#8aa8d8', far: 0.05, top: true, draw() {}, live: [0, 1, 2, 3, 4, 5].map((i): Live => ({ x: 70 + i * 150, y: 0, reach: 90, in: [1], move: swing(0.05, 0.8, i), draw(c) { for (let k = 0; k < 6; k++) c.put(box(-5 + (k % 2) * 3, k * 14, k % 2 ? 4 : 10, 14), '#8c8ab8', undefined, 0.3); c.put(box(-15, 80, 30, 9), '#8c8ab8', undefined, 0.4); } })) },
    {
      h: 560, speed: 0.05, haze: '#8f9ce0', far: 0.3,
      draw(c) {
        const z = c.zones[1];
        if (z === 0) { steps(c, 560, 330, [[2, 60, 0.4], [3, 30, 2]], '#8ab8d8', '#c8e8f0'); wrap(c, 610, 110, () => c.at(0, 334, 1, () => pix(c, KEEP, 11, { a: '#b8a8dc', b: '#6a68b0' })), [0]); steps(c, 560, 420, [[3, 40, 1], [5, 20, 0]], '#7fc8b0', '#b8ecc8'); }
        if (z === 1) c.do(() => { brick(c, -20, 120, TILE + 40, 440, '#54508c', '#2c2460'); for (let x = 60; x < TILE; x += 180) { c.put(box(x, 220, 72, 150), '#2c2460', undefined, 0); c.dab(box(x + 12, 208, 48, 14), '#2c2460'); c.glow(x + 36, 300, 120, LAVA, 0.5); c.dab(box(x + 12, 318, 48, 52), '#8a4c7c', 0.7); for (let q = 0; q < 4; q++) c.put(box(x + 10 + q * 16, 220, 5, 150), '#8c8ab8', undefined, 0.2); } });
        if (z === 2) {
          c.do(() => { // a planet, and a grid running out to the horizon
            for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) if (Math.hypot(x - 6, y - 6) < 6.4) c.dab(box(250 + x * 22, 90 + y * 22, 22.5, 22.5), (y + (x >> 2)) % 5 < 2 ? '#f08ac0' : x + y > 14 ? '#a04c9c' : '#c868b0');
            for (let i = 0; i < 26; i++) c.put(box(i * 36, 330 + ((i * 53) % 90), 34, 260), i % 2 ? '#3c2c88' : '#4a349c', undefined, 0.5);
            for (let i = 0; i < 90; i++) c.dab(box((i * 97) % TILE, 350 + ((i * 41) % 190), 7, 7), ['#5fe0e8', '#f08ac0', '#ffe08a'][i % 3], 0.75);
          });
        }
      },
      live: [sun, cloud8(120, -470, 0), cloud8(420, -410, 1), cloud8(760, -500, 2)],
    },
    {
      h: 390, speed: 0.24, haze: '#6a78c0', far: 0.14,
      draw(c) {
        const z = c.zones[1];
        if (z === 0) {
          steps(c, 390, 250, [[2, 40, 2], [4, 20, 1]], '#6fbf9c', '#b0e8b8');
          for (const [i, x] of [40, 175, 330, 500, 640, 800].entries()) wrap(c, x, 60, () => c.at(0, 262 + (i % 3) * 16, 1, () => tree8(c, 9, i)), [0]);
          wrap(c, 410, 80, () => { c.at(0, 300, 1, () => { for (let k = 0; k < 9; k++) c.put(box(-40 + (k % 2) * 2, -100 + k * 12, 60, 13), k % 2 ? '#a8dcf4' : '#7fc0ec', undefined, 0); for (let k = 0; k < 18; k++) c.dab(box(-36 + ((k * 17) % 52), -98 + k * 6, 5, 9), '#ffffff', 0.7); }); }, [0]); // a waterfall
        }
        if (z === 1) for (const [i, x] of [90, 300, 510, 720].entries()) wrap(c, x, 60, () => { // columns, and what the last player left on the wall
          brick(c, -30, -40, 60, 440, STONE, DARK); c.put(box(-40, 60, 80, 20), '#9a98c8', undefined, 0.6); c.put(box(-40, 300, 80, 24), '#9a98c8', undefined, 0.6);
          c.at(0, 230, 1, () => { c.put(box(-24, -90, 48, 76), ['#c8587c', '#5a8ac8', '#5fa88c', '#a878c8'][i], undefined, 0.5); c.dab(poly(-24, -14, -8, -14, -8, -2, -24, -2), ['#c8587c', '#5a8ac8', '#5fa88c', '#a878c8'][i]); c.dab(poly(8, -14, 24, -14, 24, -2, 8, -2), ['#c8587c', '#5a8ac8', '#5fa88c', '#a878c8'][i]); c.at(0, -34, 1, () => pix(c, HEART, 5, { a: P.lemon, b: '#ffffff' }, 0)); });
        }, [1]);
        if (z === 2) for (const [i, [x, n]] of ([[60, 5], [210, 8], [350, 4], [480, 10], [620, 6], [770, 7]] as const).entries()) wrap(c, x, 60, () => { for (let k = 0; k < n; k++) { const col = [['#5a4cc0', '#8878e8'], ['#2f7ca8', '#5fc0e0'], ['#a84c9c', '#f08ac0']][(i + k) % 3]; c.put(box(-36, 380 - (k + 1) * 32, 72, 31), col[0], undefined, 0.4); c.dab(box(-36, 380 - (k + 1) * 32, 72, 6), col[1]); c.dab(box(-28, 392 - (k + 1) * 32, 9, 9), '#ffffff', 0.4); } }, [2]);
        c.do(() => c.put(box(-20, 366, TILE + 40, 60), [TURF, DARK, '#3a2888'][z]));
      },
      live: [ledge(250, -250, 4, 0), ledge(700, -285, 3, 1), ledge(120, -270, 3, 2, [2]), ledge(560, -330, 4, 3, [2]), coinless(250, -285, 0, [0]), coinless(700, -320, 1, [0]), coinless(560, -365, 0, [2], HEART, { a: '#f08ac0', b: '#ffffff' }), coinless(120, -305, 1, [2], HEART, { a: '#f08ac0', b: '#ffffff' })],
    },
    {
      h: 330, speed: 0.46, haze: '#4a4a9c', far: 0.05,
      draw(c) {
        const z = c.zones[1];
        if (z === 0) {
          for (const [i, x] of [100, 385, 830].entries()) wrap(c, x, 70, () => c.at(0, 312, 1, () => tree8(c, 14, i + 1)), [0]);
          wrap(c, 240, 80, () => { c.put(box(-5, 220, 10, 96), '#c89060'); c.put(box(-70, 176, 140, 54), '#e0b080', undefined, 0.8); c.line(box(-65, 181, 130, 44), '#8a5a56', 3); c.line(at(wordPath('LEVEL ONE', 12), 0, 190), '#5a3448', 2.6); c.line(at(wordPath('GOOD LUCK!', 8), 0, 211), '#5a3448', 2); }, [0]);
          wrap(c, 620, 90, () => { brick(c, -76, 236, 152, 80, '#e0b890', '#b88464'); for (let k = 0; k < 6; k++) c.put(box(-90 + k * 15, 226 - k * 13, 180 - k * 30, 14), k % 2 ? '#e88a78' : '#d87068', undefined, 0.4); c.put(box(-16, 270, 32, 46), '#5a3448', undefined, 0.2); for (const q of [-56, 32]) c.pane(q, 260, 24, 24); }, [0]);
          c.do(() => { c.put(box(-20, 306, TILE + 40, 40), MUD); for (let x = 0; x < TILE; x += 24) c.dab(box(x, 306, 24.5, x % 48 ? 9 : 15), GRASS); });
        }
        if (z === 1) {
          for (const x of [150, 560]) wrap(c, x, 90, () => { brick(c, -72, 190, 144, 130, STONE, DARK); for (let k = 0; k < 5; k++) c.put(box(-78 + k * 33, 170, 22, 22), STONE, undefined, 0.5); c.put(box(-22, 240, 44, 76), '#241a50', undefined, 0.2); c.put(box(-12, 230, 24, 12), '#241a50', undefined, 0); }, [1]);
          for (const [x, h] of [[350, 90], [400, 130], [760, 110], [810, 70]]) wrap(c, x, 40, () => { for (let k = 0; k * 22 < h; k++) c.put(box(-22, 312 - (k + 1) * 22, 44, 21), k % 2 ? '#9a98c8' : '#8886ba', undefined, 0.5); }, [1]);
          c.do(() => { c.put(box(-20, 296, TILE + 40, 50), LAVA); for (let x = 0; x < TILE; x += 18) c.dab(box(x, 290 + ((x / 18) % 3) * 4, 18.5, 8), '#ffd890'); c.glow(450, 300, 500, LAVA, 0.35); });
        }
        if (z === 2) {
          wrap(c, 230, 130, () => { c.put(box(-112, 120, 224, 150), '#241a60', undefined, 1); c.line(box(-105, 127, 210, 136), '#5fe0e8', 3); c.glow(0, 190, 190, '#5fe0e8', 0.4); c.line(at(wordPath('HIGH SCORES', 14), 0, 138), '#ffe08a', 3); for (const [i, s] of ['1 PLY 999990', '2 BEL 880000', '3 CRO 777000'].entries()) c.line(at(wordPath(s, 11), 0, 172 + i * 27), ['#f8a8d0', '#a8f0d0', '#ffffff'][i], 2.3); for (const x of [-90, 82]) c.put(box(x, 270, 10, 50), '#5a4cc0'); }, [2]);
          for (const [i, x] of [450, 560, 800].entries()) wrap(c, x, 50, () => { c.put(box(-34, 226, 68, 90), '#5a4cc0', undefined, 0.8); c.dab(box(-34, 226, 68, 10), '#a898f8'); c.at(0, 226, 1, () => pix(c, GEM, 9, [{ a: '#5fb8e0', b: '#a8e4f8', c: '#ffffff' }, { a: '#e0a040', b: '#ffe08a', c: '#ffffff' }, { a: '#58b088', b: '#a8f0c8', c: '#ffffff' }][i])); c.glow(0, 200, 90, '#ffffff', 0.35); }, [2]);
          c.do(() => { for (let x = 0; x < TILE; x += 30) c.put(box(x, 306, 29, 40), (x / 30) % 2 ? '#5a3cb0' : '#7048c8', undefined, 0.2); for (let x = 15; x < TILE; x += 60) c.bulb(x, 306, 3, x % 120 === 15 ? '#5fe0e8' : '#f08ac0'); });
        }
      },
      live: [flame(255, -150, 0), flame(460, -170, 1), flame(690, -150, 2)],
    },
    {
      h: 150, speed: 0.7, haze: '#2c2060', far: 0,
      draw(c) {
        for (const [i, x] of [50, 150, 330, 430, 610, 730, 850].entries()) wrap(c, x, 40, (z) => c.at(0, 136, 1, () => {
          if (z === 0) { if (i % 3) pix(c, FLOWER, 9, { g: '#3f8f6c', a: ['#ffffff', '#f4a8c8', '#ffe08a'][i % 3], b: '#f0b050' }); else pix(c, ['..aa..', '.abba.', 'aabbaa', 'aaaaaa'], 12, { a: '#4f9f7c', b: '#8fd49a' }); }
          else if (z === 1) for (let k = 0; k < 3 - (i % 2); k++) c.put(box(-24 + k * 6, -20 - k * 20, 42 - k * 6, 20), k % 2 ? '#6a68a4' : STONE, undefined, 0.6);
          else pix(c, ['..a..', '.aba.', 'abbba', 'abcba', 'aabaa'], 9, { a: ['#5a4cc0', '#a84c9c'][i % 2], b: ['#a898f8', '#f4b0dc'][i % 2], c: '#ffffff' });
        }));
      },
    },
    floor(1, '#d8f4a8', (c) => {
      const z = c.zones[1], [a, b, d] = [[MUD, '#c89070', GRASS], [STONE, '#605e98', '#a8a6d4'], ['#4a34a0', '#38268c', '#8f6cf0']][z];
      c.dab(box(-20, 0, TILE + 40, 110), a);
      for (let y = 0; y < 110; y += 22) for (let x = 0; x < TILE; x += 22) { const k = (x * 7 + y * 13) % 5; if (k < 2) c.dab(box(x, y, 22, 22), b, k ? 0.9 : 0.5); if (k === 3) c.dab(box(x + 5, y + 7, 6, 6), '#ffffff', 0.2); }
      for (let x = 0; x < TILE; x += 22) c.dab(box(x, 8, 22.5, (x / 22) % 3 ? 11 : 20), d);
      for (let x = 60; x < TILE; x += 210) c.at(x, 74, 1, () => c.dab([reg(4, 13), disc(0, 0, 0.1)][0], ICE, 0.35));
    }),
  ],
};
