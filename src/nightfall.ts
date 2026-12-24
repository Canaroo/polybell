import { disc, type Cut } from './paper';
import { TAU, poly, type G } from './draw';
import type { Mood } from './scenery';
import { spots } from './sets';

/**
 * Every stage has two halves, and beating the mid-boss turns one into the
 * other. For most that is day into night. The two that open in the dark end at
 * dawn, and indoors it is closing time, a power cut, or lights out.
 *
 * Each half drifts from its first light to its second as the flight goes on, so
 * the turn is seen coming; the turn itself happens all at once.
 */
export interface Turn {
  /** Before the mid-boss, and after. */
  first: [Mood, Mood]; then: [Mood, Mood];
  /** What hangs in the sky of a side view afterwards, in place of the sun. */
  heaven?: (c: Cut, H: number) => void;
  /** Small lights adrift in the second half: colour, and how fast they rise. */
  motes?: [string, number];
}
const m = (tint: string, wash: number, lamps: number, ...sky: string[]): Mood => (sky.length ? { tint, wash, lamps, sky } : { tint, wash, lamps });

/** A crescent or a full moon, `up` above the bottom of the screen. */
const moon = (c: Cut, x: number, y: number, r: number, full = false) => c.at(x, y, 1, () => {
  for (const [q, a] of [[2.5, 0.05], [1.9, 0.07], [1.4, 0.1]]) c.dab(disc(0, 0, r * q), '#dfe4ff', a);
  if (full) {
    c.put(disc(0, 0, r), '#f4ecd8');
    for (const [a, b, s] of [[-0.35, -0.3, 0.22], [0.3, 0.25, 0.16], [-0.1, 0.45, 0.1], [0.45, -0.35, 0.1]]) c.dab(disc(a * r, b * r, s * r), '#d8ccc0', 0.8);
  } else {
    const p = new Path2D();
    p.arc(0, 0, r, 0.6, TAU - 1.2);
    p.arc(r * 0.42, -r * 0.12, r * 0.8, TAU - 1.02, 0.86, true);
    p.closePath();
    c.put(p, '#fff0c4');
  }
});
const night = (n: number, x: number, up: number, r: number, full = false) => (c: Cut, H: number) => { spots(c, n, H * 0.62); moon(c, x, H - up, r, full); };
/** A low sun with its rays, for the stages that end at daybreak. */
const dawn = (c: Cut, H: number) => c.at(400, H - 400, 1, () => {
  for (let i = 0; i < 18; i += 2) c.dab(poly(0, 0, Math.cos((i / 18) * TAU) * 1800, Math.sin((i / 18) * TAU) * 1800, Math.cos(((i + 1) / 18) * TAU) * 1800, Math.sin(((i + 1) / 18) * TAU) * 1800), '#fff4dc', 0.09);
  c.put(disc(0, 0, 92), '#ffbe8a'); c.put(disc(0, 0, 72), '#ffd59c', undefined, 0.5); c.put(disc(0, 0, 50), '#ffeab8', undefined, 0.5);
});
/** Curtains of light over the snow. */
const aurora = (c: Cut, H: number) => {
  spots(c, 90, H * 0.6, '#ffffff');
  for (const [y, col, a, f] of [[0.16, '#6fe8c0', 0.34, 0], [0.25, '#7fc8f8', 0.28, 2], [0.33, '#c89cf0', 0.26, 4]] as const) for (let k = 0; k < 4; k++) {
    const p = new Path2D(), wave = (x: number) => Math.sin(x * 0.011 + f) * 46 + Math.sin(x * 0.023 + f * 2) * 18, tall = 130 - k * 28;
    p.moveTo(-20, H * y + wave(-20));
    for (let x = -20; x <= 640; x += 20) p.lineTo(x, H * y + wave(x));
    for (let x = 640; x >= -20; x -= 20) p.lineTo(x, H * y + wave(x) - tall);
    c.dab(p, col, a * 0.42);
  }
};
/** Pixels even up there. */
const pixels = (c: Cut, H: number) => {
  for (let i = 0; i < 90; i++) { const s = c.pick(3, 3, 4, 6); c.dab(new Path2D(`M${c.num(0, 600)} ${c.num(0, H * 0.7)}h${s}v${s}h${-s}Z`), c.pick('#ffffff', '#ffe08a', '#a8e4f8'), c.num(0.3, 0.9)); }
  c.at(420, H - 640, 1, () => c.put(new Path2D('M-20-60h50v10h-20v10h-10v20h-10v40h10v20h10v10h20v10h-50v-10h-20v-10h-10v-20h-10v-40h10v-20h10v-10h20Z'), '#f4ecd8'));
};
/** Searchlights at a premiere, or over a stage. */
const beams = (cols: string[]) => (c: Cut, H: number) => cols.forEach((col, i) => { const x = 60 + (i * 480) / (cols.length - 1), lean = [170, -120, 90, -200][i % 4]; for (const w of [70, 38]) c.dab(poly(x - 7, H - 200, x + lean - w, -40, x + lean + w, -40, x + 7, H - 200), col, 0.09); });
const both = (...fs: ((c: Cut, H: number) => void)[]) => (c: Cut, H: number) => fs.forEach((f) => f(c, H));
/** Things that glow in deep water. */
const deep = (c: Cut, H: number) => {
  for (let i = 0; i < 46; i++) { const x = c.num(0, 600), y = c.num(H * 0.08, H * 0.75), r = c.num(1.5, 4), col = c.pick('#7ff0e0', '#8fc8ff', '#d8a0ff'); c.dab(disc(x, y, r * 4), col, 0.08); c.dab(disc(x, y, r), col, 0.7); }
};
/** Gold paper stars on strings, inside the lid of the box. */
const lid = (c: Cut, H: number) => {
  spots(c, 60, H * 0.7, '#ffe6a8');
  for (let i = 0; i < 9; i++) { const x = 40 + i * 66, y = H * (0.12 + ((i * 5) % 7) * 0.045); c.line(poly(x, -20, x, y), '#c8a070', 1.2, 0.5); c.put(star(x, y, 12 + (i % 3) * 3), '#ffd98a', undefined, 0.4); }
  moon(c, 170, H - 690, 58);
};
const star = (x: number, y: number, r: number) => { const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - TAU / 4, q = i % 2 ? r * 0.48 : r; p.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } p.closePath(); return p; };

const NIGHT = ['#101744', '#222c68', '#43468a', '#80689c'], DUSK = '#4a1e54';
/** By look, the number that also picks the palette and the scenery. */
export const TURNS: Record<number, Turn> = {
  // Pastel Playground: bedtime, with the street lamps on.
  0: { first: [m('#4a4a9c', 0.12, 0), m('#6a2c5c', 0.24, 0.25)], then: [m('#141a56', 0.5, 1), m('#160f48', 0.52, 1)], motes: ['#ffe98a', 5] },
  // Origami Skyway: paper lanterns after dark.
  1: { first: [m('#2a3a80', 0.14, 0), m('#6a2c5c', 0.24, 0.25)], then: [m('#121650', 0.5, 1), m('#180e48', 0.52, 1)], motes: ['#ffc48a', 16] },
  // Neon Candy Factory: the day shift, then the night shift.
  2: { first: [m('#4a2060', 0.14, 0.15), m('#4a1450', 0.24, 0.4)], then: [m('#160a4c', 0.5, 1), m('#0e1c50', 0.48, 1)], motes: ['#ff9cdc', 9] },
  // Toy Box Bay: the lighthouse takes over from the sun.
  3: { first: [m('#1c2a70', 0.14, 0.05, '#3f86d4', '#6fb0e4', '#a8d0ea', '#ffe4b8'), m('#4a1c5c', 0.24, 0.35, '#4a5cb4', '#8a7cc8', '#e89ab0', '#ffbe88')], then: [m('#141650', 0.46, 1, ...NIGHT), m('#120f48', 0.48, 1, '#0e123c', '#1e2460', '#3c3a80', '#6c5490')], heaven: night(80, 440, 680, 56, true) },
  // Moonlit Carnival: opens under the moon and packs up at dawn.
  4: { first: [m('#160848', 0.36, 1, '#171548', '#2f2a76', '#5c3f94', '#9c5c9c'), m('#1c0c50', 0.32, 1, '#221f5e', '#45348a', '#7c4ca0', '#c070a0')], then: [m('#5a2f80', 0.16, 0.35, '#6a78c8', '#b090cc', '#f4a8a8', '#ffd8a0'), m('#4a3a88', 0.15, 0.2, '#6fa0dc', '#a8b8e0', '#f0c4c0', '#ffe4b4')], heaven: dawn, motes: ['#fff0d0', 7] },
  // Bathtub Reef: sunlight, then water that makes its own.
  5: { first: [m('#0c3a70', 0.14, 0, '#6cc4ea', '#56c0d8', '#54c0c4', '#80d4b8'), m('#0c2c64', 0.26, 0.25, '#3a86c8', '#2f94bc', '#34a0aa', '#58b8a0')], then: [m('#081c4c', 0.5, 1, '#0c2250', '#103868', '#145070', '#1c6a70'), m('#0c1244', 0.52, 1, '#0a1840', '#102a5c', '#164468', '#205c6c')], heaven: deep, motes: ['#7ff0e0', 12] },
  // Clockwork Garden: noon, then fireflies.
  6: { first: [m('#2a4a50', 0.12, 0), m('#5a3040', 0.24, 0.25)], then: [m('#10204c', 0.5, 1), m('#1a1850', 0.5, 1)], motes: ['#e8ff8a', 5] },
  // Frosting Peaks: the northern lights.
  7: { first: [m('#1c3a80', 0.14, 0.05, '#5a96e0', '#8cbcf0', '#c0d8f4', '#f8e8ec'), m('#4a2064', 0.24, 0.4, '#5a68c4', '#9484dc', '#e0a0d0', '#ffc4b4')], then: [m('#101850', 0.46, 1, '#0e1440', '#1c2a66', '#2c4a84', '#4c7c9c'), m('#140c4c', 0.48, 1, '#0c1038', '#1c2460', '#343c84', '#4c7098')], heaven: aurora },
  // Midnight Arcade: someone finds the light switch.
  8: { first: [m('#4a3c90', 0.1, 0.55), m('#3a2478', 0.2, 0.75)], then: [m('#080626', 0.6, 1), m('#0c0630', 0.58, 1)], motes: ['#7fe8ff', 8] },
  // The Grand Music Box: warm wood, then the stars inside its lid.
  9: { first: [m('#5a2440', 0.14, 0.4, '#8a4a78', '#b8688a', '#e09080', '#f8c890'), m('#4a1440', 0.24, 0.7, '#5a2a6c', '#984470', '#d0706c', '#f4a874')], then: [m('#120c48', 0.46, 1, '#10123e', '#22225c', '#443474', '#7c4c80'), m('#160844', 0.46, 1, '#12103c', '#2a1e60', '#543478', '#94527c')], heaven: lid, motes: ['#ffe08a', 7] },
  // El Paso: the star on the mountain comes on.
  10: { first: [m('#3a2a78', 0.1, 0, '#3f94d8', '#74bce2', '#b4dce0', '#ffe6b8'), m(DUSK, 0.26, 0.4, '#4a56b0', '#9a72b8', '#e88c98', '#ffb070')], then: [m('#141650', 0.48, 1, ...NIGHT), m('#120f48', 0.5, 1, '#0c103a', '#1c205c', '#3a347a', '#74507c')], heaven: night(110, 150, 740, 50) },
  // New York: the skyline lights up.
  11: { first: [m('#2a2c5c', 0.1, 0, '#5f94cc', '#8cb4d8', '#bcd0dc', '#f4e0c0'), m('#4c2450', 0.26, 0.4, '#4a5a9c', '#8a7aac', '#d89090', '#ffbe78')], then: [m('#10164a', 0.5, 1, ...NIGHT), m('#0e1040', 0.52, 1, '#0a0f34', '#181f54', '#343a74', '#64507c')], heaven: night(60, 430, 700, 60, true) },
  // Detroit: the night shift.
  12: { first: [m('#2c3468', 0.12, 0.05), m('#5a2c4c', 0.24, 0.35)], then: [m('#0e1444', 0.5, 1), m('#120e40', 0.52, 1)] },
  // Los Angeles: a premiere.
  13: { first: [m('#5a2c70', 0.08, 0, '#5a9cdc', '#94c0e4', '#dcd4d4', '#ffe4b0'), m('#5a2464', 0.24, 0.4, '#6a64b0', '#b87cb4', '#f8968c', '#ffb878')], then: [m('#181450', 0.48, 1, '#12164a', '#2c2c70', '#604488', '#a85c88'), m('#160e48', 0.5, 1, '#0e103e', '#24225e', '#4c3878', '#8c4c80')], heaven: both(beams(['#fff0c8', '#a8e4ff', '#ffc0e4', '#fff0c8']), night(50, 470, 760, 40)) },
  // Cartridge Kingdom: the same world in its other palette.
  14: { first: [m('#2a3a8c', 0.06, 0.1, '#5a8ae0', '#7fb4f0', '#a8d8f4', '#d8f0e8'), m('#4a2070', 0.18, 0.45, '#4a60b8', '#8074c8', '#d08cb8', '#ffb894')], then: [m('#120e4c', 0.44, 1, '#0c0c38', '#1c1c60', '#38308c', '#6c4ca4'), m('#180a48', 0.42, 1, '#100c3c', '#281a68', '#522c94', '#984cb0')], heaven: pixels },
  // The Paintbox Gallery: after hours.
  15: { first: [m('#4a2c60', 0.1, 0.1), m('#5a2450', 0.22, 0.45)], then: [m('#12144c', 0.5, 1), m('#160f50', 0.44, 1)], motes: ['#ffd0f0', 6] },
  // Blue Plate Diner: lunch, then closing time.
  16: { first: [m('#24385c', 0.1, 0.05), m('#5a2c44', 0.24, 0.45)], then: [m('#0e1244', 0.5, 1), m('#140c40', 0.44, 1)] },
  // Storybook Library: lights out, and the letters get up.
  17: { first: [m('#5c3440', 0.08, 0.5, '#7a5468', '#a87468', '#d09870', '#f4cc8c'), m('#5a2448', 0.22, 0.9, '#5c3464', '#8c4c64', '#c47058', '#f0a868')], then: [m('#0e1048', 0.5, 1, '#0c103c', '#182058', '#2c3a78', '#50609c'), m('#101248', 0.44, 1, '#0e1244', '#1c2866', '#304a88', '#5c7cac')], heaven: night(90, 440, 700, 54), motes: ['#ffe08a', 14] },
  // Thunder Rock Festival: doors open in the afternoon, headliner after dark.
  18: { first: [m('#4a2468', 0.08, 0.1, '#5a94dc', '#9cb4e4', '#f0c0b8', '#ffe0ac'), m('#4a1858', 0.24, 0.6, '#4a48a0', '#8c54a4', '#e07898', '#ffac80')], then: [m('#140c48', 0.46, 1, '#0e0e3c', '#1e1a5c', '#3c2880', '#743c98'), m('#160844', 0.46, 1, '#0c0a34', '#201458', '#44207c', '#883c98')], heaven: both(beams(['#ff9cdc', '#8fd8ff', '#ffe08a', '#c8a0ff']), (c, H) => spots(c, 70, H * 0.5)) },
  // Holiday Mash-Up: Halloween at midnight, and a spring morning at the end.
  19: { first: [m('#160a44', 0.4, 1), m('#1c1450', 0.34, 1)], then: [m('#6a4080', 0.18, 0.4), m('#3a4a88', 0.14, 0.15)], motes: ['#fff4d8', 8] },
};

let spark: HTMLCanvasElement | null = null, sparkOf = '';
/** The drifting lights: few, faint, and mostly at the edges, so none is ever taken for a shot. */
export function drawMotes(g: G, [col, rise]: [string, number], H: number, time: number, shown: number) {
  if (sparkOf !== col) {
    spark = Object.assign(document.createElement('canvas'), { width: 32, height: 32 });
    sparkOf = col;
    const q = spark.getContext('2d')!, l = q.createRadialGradient(16, 16, 0, 16, 16, 16);
    l.addColorStop(0, col); l.addColorStop(0.14, col); l.addColorStop(0.2, `${col}40`); l.addColorStop(1, `${col}00`);
    q.fillStyle = l;
    q.fillRect(0, 0, 32, 32);
  }
  g.save();
  for (let i = 0; i < 22; i++) {
    const home = (i * 0.618) % 1, edge = home < 0.5 ? home * home * 2 : 1 - (1 - home) * (1 - home) * 2, x = (edge < 0.5 ? edge * 0.62 : 1 - (1 - edge) * 0.62) * 600 + Math.sin(time * 0.5 + i * 2.1) * 22;
    const span = H + 40, y = H + 20 - ((((i * 0.377) % 1) * span + time * rise * (0.7 + (i % 4) * 0.2)) % span) + Math.cos(time * 0.7 + i) * 9, s = 11 + (i % 3) * 4;
    g.globalAlpha = shown * 0.5 * Math.max(0, Math.sin(time * 0.9 + i * 1.7) * 0.6 + 0.4);
    if (g.globalAlpha > 0.02) g.drawImage(spark!, x - s / 2, y - s / 2, s, s);
  }
  g.restore();
}
