import { audio } from './audio';
import { C, TAU, clamp, face, lerp, neon, poly, reg, type G } from './draw';
import { text, wordPath } from './font';
import { iris } from './journey';
import { CARD as P, Cut, box, disc, dome, seeded } from './paper';
import { agave, at, ocotillo, pear, yucca } from './paso';
import { drawShip } from './ship';
import { circle } from './trims';

/**
 * The opening scene. Dusk on the highway outside Marfa, Texas: a very smart
 * little shoe shop standing by itself in the desert, and strange lights over
 * the mountains. They come down, they make a mess, they take a shoe. After them!
 */
export const INTRO = 17.8;
const W = 600;
/** Where things stand along the road, and when things happen. */
const SIGN = 190, CACTUS = 432, SHOP = 640, SHIP = 822, PAN = 378, ZOOM = 1.18;
const DOWN = 6, ZAP = 8.2, BEAM = 9.2, TAKEN = 11.3, FLEE = 12.2, RUN = 12.7, HOP = 14.5, LIFT = 15.1, GO = 15.6, WIPE = 17;

const ease = (u: number) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const cam = (t: number) => PAN * ease((t - 1.4) / 4.2);

// --- the set ----------------------------------------------------------------------
function saguaro(c: Cut, s: number) {
  c.at(0, 0, s, () => {
    const arm = (x: number, y: number, up: number, side: number) => { c.put(new Path2D(`M0 ${y}H${side * x}Q${side * (x + 13)} ${y} ${side * (x + 13)} ${y - 13}V${y - up}a11 11 0 0 ${side > 0 ? 0 : 1} ${side * -22} 0V${y - 22}H0Z`), '#4f8f6c', side * (x + 2)); };
    arm(24, -66, 62, 1); arm(22, -92, 46, -1);
    c.put(box(-15, -186, 30, 192, 15), '#5f9f78', 3);
    for (const x of [-8, 0, 8]) c.line(poly(x, -174, x, 0), P.cream, 1.5, 0.45, [3, 7]);
    for (const [x, y] of [[-6, -187], [4, -189], [27, -131], [-24, -141]]) c.put(disc(x, y, 5), P.pink, undefined, 0.3);
  });
}
/** A pump: the most expensive thing for a hundred miles. */
const shoe = () => new Path2D('M-13-9C-11-3-4 1 4 3C10 4 14 5 14 8H-3L-9 0L-10 9H-13Z');
/** White box, two lit windows, two awnings, and nothing else in sight. */
function shop(c: Cut) {
  c.dab(poly(-150, 4, 150, 4, 190, 22, -120, 22), P.night, 0.3);
  c.put(box(-140, -138, 280, 142, 2), '#f2e6d8', 92, 1.3);
  c.put(box(-146, -146, 292, 13, 2), '#fff6ea', 96, 0.8);
  c.put(box(-140, -8, 280, 12, 1), '#cbb8b4', 92, 0.4);
  for (const x of [-78, 78]) {
    c.put(box(x - 50, -92, 100, 80, 2), '#5a4668', undefined, 0.4);
    c.dab(box(x - 46, -88, 92, 72, 1), '#ffe3a4');
    c.glow(x, -50, 120, '#ffc870', 0.7);
    for (const y of [-52, -20]) c.put(box(x - 46, y, 92, 4), '#fff6ea', undefined, 0.3);
    // The autumn collection.
    for (let i = 0; i < 3; i++) for (const y of [-61, -29]) if (!(x > 0 && i === 1 && y > -40)) {
      if ((i + (y > -40 ? 1 : 0)) % 3 === 2) { c.put(box(x - 40 + i * 30, y - 7, 18, 15, 3), P.violet, undefined, 0.3); c.line(new Path2D(`M${x - 36 + i * 30} ${y - 7}q5 -10 10 0`), P.violet, 2.4); } else c.at(x - 31 + i * 30, y, 1, () => c.put(shoe(), [P.coral, P.mint, P.sky, P.pink][(i + (y > -40 ? 1 : 0) + (x > 0 ? 2 : 0)) % 4], undefined, 0.3));
    }
    // A short, very tasteful awning with the name on it.
    c.put(poly(x - 54, -108, x + 54, -108, x + 60, -84, x - 60, -84), '#38305c', x + 20, 0.9);
    c.dab(box(x - 60, -86, 120, 3), P.cream, 0.7);
    c.line(at(wordPath('PAWDA', 11), x, -102), P.cream, 2);
  }
  c.put(box(-20, -84, 40, 88, 1), '#5a4668', 0, 0.4); c.dab(box(-16, -80, 32, 80), '#ffe9b8'); c.line(poly(0, -80, 0, 0), '#5a4668', 2.4); for (const x of [-4, 4]) c.line(poly(x, -44, x, -32), '#5a4668', 2);
  c.line(at(wordPath('PAWDA MARFA', 17), 0, -128), '#38305c', 3.2);
}
function roadSign(c: Cut) {
  for (const x of [-52, 52]) c.put(box(x - 4, -118, 8, 126, 1), '#a89ab4', x);
  c.put(box(-92, -178, 184, 78, 8), '#2f8a68', 40, 1.2); c.line(box(-86, -172, 172, 66, 6), P.cream, 2.6);
  c.line(at(wordPath('MARFA, TX', 17), 0, -160), P.cream, 3.6); c.line(at(wordPath('ELEV 4685', 11), 0, -127), P.cream, 2.2);
}

// --- baked pictures ------------------------------------------------------------------
interface Pictures { k: number; H: number; ridge: Pic; brush: Pic; set: Pic; front: Pic; cactus: Pic }
interface Pic { img: HTMLCanvasElement; lamps: HTMLCanvasElement; w: number; h: number }
let art: Pictures | null = null;
function bake(k: number, w: number, h: number, seed: number, haze: string, far: number, draw: (c: Cut) => void): Pic {
  const make = () => { const img = Object.assign(document.createElement('canvas'), { width: Math.ceil(w * k), height: Math.ceil(h * k) }), g = img.getContext('2d')!; g.scale(k, k); g.lineCap = g.lineJoin = 'round'; return [img, g] as const; };
  const [img, g] = make(), [lamps, l] = make();
  draw(new Cut(g, k, seeded(seed), 0, haze, far, l));
  return { img, lamps, w, h };
}
function pictures(k: number, H: number): Pictures {
  if (art && art.k === k && art.H === H) return art;
  const deep = H * 0.36 + 40;
  const range = (c: Cut, base: number, tops: [number, number][], col: string) => {
    const p = new Path2D(); p.moveTo(-20, 330); p.lineTo(-20, base); for (const [x, y] of tops) p.lineTo(x, y); p.lineTo(800, base); p.lineTo(800, 330); p.closePath(); c.put(p, col, undefined, 1.1);
    c.g.save(); c.g.clip(p); for (const [x, y] of tops) { c.dab(poly(x, y, x + 70, 330, x + 14, 330), '#2a1450', 0.16); c.dab(poly(x, y, x - 60, 330, x - 14, 330), '#ffffff', 0.08); c.line(poly(x, y + 4, x + 40, 330), '#ffffff', 1.4, 0.12); } c.g.restore();
  };
  art = {
    k, H,
    ridge: bake(k, 720, 320, 3, '#9a6ab0', 0.18, (c) => {
      range(c, 190, [[40, 130], [92, 158], [150, 84], [204, 122], [262, 58], [322, 116], [372, 96], [438, 146], [510, 88], [566, 130], [640, 76], [700, 140]], '#7a5a9c');
      range(c, 230, [[30, 208], [110, 168], [180, 212], [270, 178], [350, 220], [430, 186], [520, 218], [600, 172], [690, 214]], '#94688c');
    }),
    brush: bake(k, 860, 300, 5, '#6a3a7c', 0.12, (c) => {
      const p = new Path2D(); p.moveTo(-10, 300); for (let x = -10; x <= 870; x += 20) p.lineTo(x, 236 + Math.sin(x * 0.013) * 9 + Math.sin(x * 0.03) * 4); p.lineTo(870, 300); c.put(p, '#b0746c');
      for (const [x, kind, s] of [[50, 0, 0.6], [150, 1, 0.9], [262, 2, 0.8], [350, 0, 0.44], [470, 1, 0.8], [580, 2, 0.7], [676, 0, 0.55], [770, 1, 0.9]] as const) c.at(x, 248, 1, () => { if (kind === 0) saguaro(c, s); else if (kind === 1) yucca(c, s); else ocotillo(c, s); });
      for (let i = 0; i < 40; i++) c.put(dome(c.num(0, 860), c.num(246, 270), c.num(5, 13), false, c.num(4, 8)), ['#6f8a70', '#8a7a68', '#5f7f74'][i % 3], undefined, 0.4);
      for (let x = 10; x < 860; x += 64) { c.line(poly(x, 262, x, 232), '#5a3a50', 3.6); } for (const y of [238, 248]) c.line(poly(0, y, 860, y), '#e8c8b8', 1.2, 0.7); // ranch fence
    }),
    set: bake(k, 1100, 230 + deep, 7, '#000000', 0, (c) => {
      c.at(0, 230, 1, () => {
        const p = new Path2D(); p.moveTo(-10, deep + 10); for (let x = -10; x <= 1110; x += 22) p.lineTo(x, Math.sin(x * 0.02) * 3); p.lineTo(1110, deep + 10); c.put(p, '#c98a68', undefined, 0.9);
        for (let i = 0; i < 90; i++) c.dab(disc(c.num(0, 1100), c.num(8, deep), c.num(1, 4), c.num(0.8, 2)), i % 2 ? '#a0604f' : '#f0c090', 0.5);
        // The highway, dead straight and quite empty.
        c.put(box(-20, 56, 1140, 92), '#5a4a72', undefined, 0.7); c.dab(box(-20, 62, 1140, 3), P.cream, 0.85); c.dab(box(-20, 139, 1140, 3), P.cream, 0.85);
        for (let x = 10; x < 1100; x += 74) c.dab(box(x, 99, 42, 5, 1), P.lemon);
        for (let x = 0; x < 1100; x += 40) c.dab(box(x, 68 + ((x * 7) % 60), 16, 1.6), '#ffffff', 0.08);
        c.at(60, 14, 1, () => pear(c, 0.9)); c.at(330, 8, 1, () => yucca(c, 0.95)); c.at(488, 16, 1, () => agave(c, 0.8)); c.at(866, 10, 1, () => ocotillo(c, 0.62)); c.at(1010, 12, 1, () => yucca(c, 1.1));
        c.at(SIGN, 24, 1, () => roadSign(c));
        c.at(SHOP, 18, 1, () => shop(c));
      });
    }),
    cactus: bake(k, 100, 230, 9, '#000000', 0, (c) => c.at(50, 216, 1, () => saguaro(c, 0.92))),
    front: bake(k, 1240, 260, 11, '#000000', 0, (c) => {
      for (const [x, kind, s] of [[30, 0, 1.3], [250, 1, 1.2], [470, 2, 1.1], [690, 0, 1.2], [860, 1, 1.3], [1120, 2, 1.2]] as const) c.at(x, 236, 1, () => { if (kind === 0) agave(c, s * 1.3); else if (kind === 1) pear(c, s); else yucca(c, s, false); });
      c.put(box(-20, 230, 1280, 60), '#8a4f58', undefined, 1.2); for (let i = 0; i < 40; i++) c.put(dome(c.num(0, 1240), 233, c.num(5, 15), false, c.num(4, 9)), ['#a0645c', '#744258'][i % 2], 0, 0.4);
    }),
  };
  return art;
}
const paste = (g: G, p: Pic, x: number, y: number, lamps = 0) => { g.drawImage(p.img, x, y, p.w, p.h); if (lamps) { g.globalAlpha = lamps; g.drawImage(p.lamps, x, y, p.w, p.h); g.globalAlpha = 1; } };

// --- the cast ------------------------------------------------------------------------
const BELL = new Path2D('M-20 10C-22-14 22-14 20 10Z'), SAUCER = new Path2D('M-36 10C-24 0 24 0 36 10C24 21-24 21-36 10Z'), HORNS = poly(-20, 14, -24, -22, -9, -10, 9, -10, 24, -22, 20, 14, 0, 23);
type Alien = { col: string; at: (t: number) => [x: number, y: number]; draw: (g: G, t: number) => void };
const eye = (g: G, t: number, s = 14) => face(g, s, 'grin', t);
/** Each has a spot, a trick, and somewhere to be in a hurry afterwards. */
const CREW: Alien[] = [
  { // the thief, with a tractor beam
    col: C.mint, at: (t) => [SHOP + 78 + Math.sin(t * 2.3) * (t > BEAM - 0.3 && t < TAKEN ? 2 : 14), -262 + Math.sin(t * 3.1) * 7],
    draw(g, t) { neon(g, BELL, C.cyan, 2.6); eye(g, t, 13); neon(g, SAUCER, C.mint, 3.2); for (const x of [-22, -7, 8, 23]) { g.fillStyle = Math.sin(t * 9 + x) > 0 ? C.white : C.lemon; g.fill(circle(x, 11, 2.6)); } },
  },
  { // the one with the zapper
    col: C.magenta, at: (t) => [CACTUS + 96 - ease((t - ZAP) * 2) * 30 + Math.sin(t * 2) * 8, -196 + Math.sin(t * 4) * 9],
    draw(g, t) { if (t > ZAP && t < ZAP + 1.6) g.rotate(Math.sin((t - ZAP) * 14) * 0.35); neon(g, HORNS, C.magenta, 3.4); eye(g, t); neon(g, poly(-24, 8, -44, 2, -44, 9, -24, 15), C.lemon, 2.2); },
  },
  { // the bouncer
    col: C.tangerine, at: (t) => [370 + ((t - DOWN) * 78) % 560, 84 - Math.abs(Math.sin((t - DOWN) * 4.2)) * 118],
    draw(g, t) { const s = Math.abs(Math.sin((t - DOWN) * 4.2)), q = s < 0.3 ? 1 - (0.3 - s) * 0.9 : 1; g.translate(0, (1 - q) * 20); g.scale(1 / q, q); neon(g, reg(10, 23, t), C.tangerine, 3.2); eye(g, t); for (const x of [-9, 9]) { neon(g, poly(x - 1.5, -21, x + 1.5, -21, x * 1.5 + 1, -34, x * 1.5 - 1, -34), C.tangerine, 1.6); neon(g, circle(x * 1.5, -36, 4), C.lemon, 1.8); } },
  },
  { // the one dancing on the roof
    col: C.cyan, at: (t) => [SHOP - 66 + Math.sin(t * 1.7) * 46, -150 - Math.abs(Math.sin(t * 6)) * 24],
    draw(g, t) { g.rotate(Math.sin(t * 6) * 0.3); neon(g, reg(4, 26, Math.PI / 4), C.cyan, 3.2); eye(g, t); for (const s of [-1, 1]) neon(g, poly(s * 18, -4, s * 32, -16 - Math.sin(t * 12 + s) * 8, s * 34, -10 - Math.sin(t * 12 + s) * 8, s * 18, 4), C.cyan, 1.8); },
  },
];
function pilot(g: G, t: number, run: boolean) {
  const leg = run ? Math.sin(t * 26) * 9 : 0;
  for (const s of [-1, 1]) neon(g, poly(s * 5 - 3.4, 12, s * 5 + 3.4, 12, s * 5 + 4 + leg * s, 27, s * 5 - 4 + leg * s, 27), C.magenta, 2.2);
  neon(g, poly(-13, -4, 13, -4, 11, 16, -11, 16), C.magenta, 2.8);
  // A scarf, because it's that kind of film.
  neon(g, new Path2D(`M-8-6L-24 ${-12 + Math.sin(t * 20) * 4}L-42 ${-6 + Math.sin(t * 20 - 1) * 6}L-40 ${1 + Math.sin(t * 20 - 1) * 6}L-22 -4L-6 0Z`), C.lemon, 2.2);
  neon(g, circle(0, -20, 18), C.cyan, 3); neon(g, circle(3, -19, 12.5), C.white, 2, '#33306f');
  g.translate(4, -20);
  face(g, 11, 'wow', t, 1);
}

// --- loose bits --------------------------------------------------------------------------
interface Bit { x: number; y: number; vx: number; vy: number; r: number; w: number; t: number; col: string; n: number }
let bits: Bit[] = [], done = new Set<number>();
const spray = (x: number, y: number, n: number, cols: string[], fast = 1) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (70 + Math.random() * 330) * fast; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 150 * fast, r: 4 + Math.random() * 6, w: Math.random() * 6, t: 1.1 + Math.random() * 1.4, col: cols[i % cols.length], n: 3 + (i % 3) }); } };
/** Everything that happens once, and what it sounds like. */
const CUES: [number, () => void][] = [
  [DOWN, () => audio.charge()], [DOWN + 0.5, () => audio.ghost()], [DOWN + 1.1, () => audio.card()],
  ...Array.from({ length: 7 }, (_, i): [number, () => void] => [DOWN + ((i + 1) * Math.PI) / 4.2, () => audio.lob()]),
  [ZAP, () => { audio.laser(); }], [ZAP + 0.12, () => { audio.shatter(4); spray(CACTUS, -90, 90, [C.mint, C.lemon, C.magenta, C.cyan, C.lime]); }],
  [BEAM, () => audio.charge()], [TAKEN, () => { audio.star(3); spray(SHOP + 78, -230, 14, [C.lemon, C.white], 0.5); }],
  [FLEE, () => audio.whoosh()], [RUN, () => audio.paper()], [RUN + 0.35, () => audio.checkpoint()],
  [HOP, () => audio.lob()], [LIFT, () => audio.charge()], [GO, () => { audio.launch(); audio.voyage(); spray(SHIP - 40, 70, 34, [C.white, C.tangerine, C.lemon]); }], [WIPE, () => audio.paper()],
];
export function startIntro() { bits = []; done = new Set(); }
/** Lets go of the pictures: they are only needed once in a while. */
export function endIntro() { art = null; bits = []; }
export function stepIntro(dt: number, t: number) {
  CUES.forEach(([when, act], i) => { if (t < when || done.has(i)) return; done.add(i); act(); });
  for (const b of bits) { b.t -= dt; b.vy += 460 * dt; b.vx *= 1 - dt * 1.2; b.x += b.vx * dt; b.y += b.vy * dt; b.w += dt * 5; if (b.y > 140 && b.vy > 0) { b.vy *= -0.4; b.vx *= 0.6; } }
  bits = bits.filter((b) => b.t > 0);
}
/** The ship's way out: a hover, then a long curve up and to the right. */
function flight(t: number): [x: number, y: number, turn: number] {
  const up = ease((t - LIFT) / 0.5), u = Math.max(0, t - GO);
  return [SHIP + u ** 2.1 * 270 + (t > LIFT && t < GO ? Math.sin(t * 90) * 1.6 : 0), 62 - up * 34 - u ** 2.4 * 330, -Math.min(1.0, u * 1.0)];
}

export function drawIntro(g: G, k: number, H: number, t: number, notch: number, calm = false) {
  const a = pictures(k * ZOOM, H), G0 = Math.round(H * 0.66), x = cam(t), night = clamp(0.45 + t * 0.05, 0, 1);
  const sky = g.createLinearGradient(0, 0, 0, G0);
  ['#1f2260', '#4f3c8c', '#b0608c', '#f59a78', '#ffcf90'].forEach((c, i) => sky.addColorStop([0, 0.34, 0.66, 0.86, 1][i], c));
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  const r = seeded(4);
  g.fillStyle = P.cream;
  for (let i = 0; i < 90; i++) { const X = r() * W, Y = r() ** 1.5 * G0 * 0.62, s = 0.7 + r() * 1.5; g.globalAlpha = (0.3 + 0.6 * r()) * (0.75 + 0.25 * Math.sin(t * 2 + i)); g.fill(circle(X, Y, s)); }
  g.globalAlpha = 1;
  // Everything on the ground is drawn a little larger, from the horizon out.
  const near = () => { g.save(); g.translate(0, G0); g.scale(ZOOM, ZOOM); };
  near();
  paste(g, a.ridge, -20 - x * 0.12, -286);
  g.restore();
  // The Marfa Lights: they drift, they split, nobody knows.
  const gone = 1 - ease((t - DOWN + 0.6) / 0.8) * 0.6;
  for (let i = 0; i < 7; i++) {
    const X = 70 + i * 82 + Math.sin(t * 0.5 + i * 2.1) * 34 - x * 0.12, Y = G0 - 350 - ((i * 53) % 90) * (H / 1100) + Math.sin(t * 0.8 + i) * 16, col = [C.mint, C.magenta, C.lemon, C.cyan, C.tangerine][i % 5], s = (16 + (i % 3) * 6) * (0.85 + 0.15 * Math.sin(t * 3 + i * 1.7));
    const l = g.createRadialGradient(X, Y, 0, X, Y, s * 3.6);
    l.addColorStop(0, `${col}cc`); l.addColorStop(0.3, `${col}55`); l.addColorStop(1, `${col}00`);
    g.globalAlpha = gone * clamp(t * 0.7 - i * 0.12, 0, 1);
    g.fillStyle = l;
    g.fillRect(X - s * 4, Y - s * 4, s * 8, s * 8);
    g.fillStyle = '#ffffff';
    g.globalAlpha *= 0.9;
    g.fill(circle(X, Y, s * 0.42));
  }
  g.globalAlpha = 1;
  near();
  paste(g, a.brush, -10 - x * 0.45, -252);
  paste(g, a.set, -x, -230, night);
  g.translate(-x, 0);
  // The cactus, until it isn't.
  if (t < ZAP + 0.12) paste(g, a.cactus, CACTUS - 50, -204);
  if (t > ZAP - 0.35 && t < ZAP + 0.16) {
    const [ax, ay] = CREW[1].at(t), hot = t > ZAP;
    g.save();
    g.lineJoin = g.lineCap = 'round';
    if (!hot) { g.strokeStyle = C.lemon; g.lineWidth = 3; g.stroke(circle(ax - 46, ay + 6, 24 * (1 - (t - ZAP + 0.35) / 0.35) + 4)); } else {
      const open = new Path2D(`M${ax - 46} ${ay + 6}L${ax - 74} ${ay + 30}L${ax - 58} ${ay + 48}L${CACTUS + 8} -108L${CACTUS + 18} -96L${CACTUS} -78`);
      for (const [c, w] of [[C.magenta, 15], [C.white, 5]] as const) { g.strokeStyle = c; g.lineWidth = w; g.stroke(open); }
    }
    g.restore();
  }
  // The shoe in the window, the beam, and the shoe not in the window.
  const [tx, ty] = CREW[0].at(t), lift = ease((t - BEAM - 0.4) / (TAKEN - BEAM - 0.4)), sx = SHOP + 77, sy = -11;
  if (t > BEAM && t < TAKEN + 0.2) {
    const on = Math.min(1, (t - BEAM) * 5, (TAKEN + 0.2 - t) * 5), l = g.createLinearGradient(0, ty, 0, 6);
    l.addColorStop(0, `${C.mint}dd`); l.addColorStop(1, `${C.mint}33`);
    g.globalAlpha = on * 0.7;
    g.fillStyle = l;
    g.fill(poly(tx - 14, ty + 20, tx + 14, ty + 20, sx + 40, 8, sx - 40, 8));
    g.strokeStyle = C.white;
    g.lineWidth = 2;
    for (let i = 0; i < 4; i++) { const q = 1 - ((t * 0.9 + i / 4) % 1); g.globalAlpha = on * 0.7 * (1 - q) + 0.1; const yy = lerp(ty + 20, 8, q), ww = lerp(14, 40, q); g.beginPath(); g.ellipse(lerp(tx, sx, q), yy, ww, ww * 0.22, 0, 0, TAU); g.stroke(); }
    g.globalAlpha = 1;
  }
  const flee = ease((t - FLEE) / 1.7) ** 1.5;
  g.save();
  const held = t > TAKEN, off = CREW[0].at(t);
  g.translate(held ? off[0] + flee * 460 : lerp(sx, tx, lift), held ? off[1] + 40 - flee * 640 : lerp(sy, ty + 40, lift));
  g.rotate(lift * TAU * 1.5 + (held ? Math.sin(t * 8) * 0.3 : 0));
  g.scale(1 + lift * 1.1, 1 + lift * 1.1);
  g.fillStyle = 'rgba(14,5,40,0.4)'; g.save(); g.translate(1.5, 3); g.fill(shoe()); g.restore();
  g.fillStyle = P.coral; g.fill(shoe()); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1; g.stroke(shoe());
  g.restore();
  // Down they come, one after another; and off they go.
  CREW.forEach((c, i) => {
    const u = clamp((t - DOWN - i * 0.28) / 1, 0, 1), away = ease((t - FLEE - i * 0.09) / 1.7) ** 1.5;
    if (u <= 0 || away >= 1) return;
    const [X, Y] = c.at(t), fall = 1 - (1 - (1 - u) ** 2);
    g.save();
    g.translate(X + fall * (i - 1.5) * 90 + away * (460 - (X - SHOP) * 0.6), Y - fall * (G0 + 120) - away * 660);
    g.rotate(Math.sin(t * 5 + i) * 0.1 + away * 0.6 + fall * 2);
    c.draw(g, t + i);
    g.restore();
  });
  // Our hero, slightly late.
  const [px, py, turn] = flight(t);
  if (t > GO) { // a contrail with corners
    g.save();
    g.lineJoin = 'miter';
    const trail = new Path2D();
    for (let q = GO; q <= t; q += 0.03) { const [X, Y] = flight(q); trail.lineTo(X - 34, Y + 4 + (Math.round((q - GO) / 0.03) % 4 < 2 ? 5 : -5)); }
    for (const [c, w, al] of [[C.cyan, 18, 0.25], [C.cyan, 7, 0.8], [C.white, 2.6, 1]] as const) { g.strokeStyle = c; g.lineWidth = w; g.globalAlpha = al; g.stroke(trail); }
    g.globalAlpha = 1;
    for (let q = GO + 0.1, i = 0; q < t - 0.05; q += 0.12, i++) { const [X, Y] = flight(q), s = 13 * clamp(1 - (t - q) * 0.4, 0.2, 1); g.save(); g.translate(X - 40, Y + (i % 2 ? 22 : -22)); neon(g, reg(3 + (i % 2), s, t * 3 + i), [C.magenta, C.lemon, C.mint][i % 3], 2.2); g.restore(); }
    g.restore();
  }
  if (t < LIFT + 0.2) for (const s of [-16, 16]) neon(g, poly(SHIP + s - 2, 74, SHIP + s + 2, 74, SHIP + s * 1.4 + 3, 96, SHIP + s * 1.4 - 3, 96), C.lemon, 1.8);
  g.save();
  g.translate(px, py);
  g.rotate(turn);
  g.scale(1.5, 1.5);
  // Engines off and nobody in, until somebody is.
  if (t < LIFT) { const p = new Path2D(); p.rect(-22, -60, 120, 120); g.clip(p); }
  drawShip(g, t, 0, t > HOP + 0.45 && t < HOP + 0.6 ? 1 : 0, t > GO ? 2 : 0, 0, true);
  if (t < HOP + 0.48) neon(g, circle(5, 0, 9.5), C.white, 2, '#33306f');
  g.restore();
  if (t > RUN && t < HOP + 0.5) {
    const u = clamp((t - RUN) / (HOP - RUN), 0, 1), h = clamp((t - HOP) / 0.5, 0, 1), from = PAN - 40, hx = lerp(lerp(from, SHIP - 70, u), SHIP, h);
    g.save();
    g.translate(hx, 72 - (h ? 0 : Math.abs(Math.sin(t * 13)) * 9) - Math.sin(h * Math.PI) * 78 - h * 14);
    g.scale(1.25 - h * 0.55, 1.25 - h * 0.55);
    g.rotate(h * TAU);
    pilot(g, t, h === 0);
    g.restore();
    if (t < RUN + 1.5) text(g, 'HEY! MY SHOE!', hx + 26, -8, 19, C.lemon, { alpha: clamp(Math.min((t - RUN) * 6, (RUN + 1.5 - t) * 5), 0, 1), weight: 1.25 });
  }
  for (const b of bits) { g.save(); g.translate(b.x, b.y); g.rotate(b.w); g.globalAlpha = Math.min(1, b.t * 2); g.fillStyle = b.col; g.fill(b.n === 5 ? reg(5, b.r, 0, 0.5) : reg(b.n, b.r)); g.restore(); }
  g.restore();
  g.save();
  g.translate(0, H);
  g.scale(ZOOM, ZOOM);
  paste(g, a.front, -30 - x * 1.3, -252);
  g.restore();
  // Curtain up, and curtain down.
  if (t < 0.7) { g.fillStyle = '#1c0f45'; g.globalAlpha = 1 - t / 0.7; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  if (t > WIPE) {
    const u = clamp((t - WIPE) / (INTRO - WIPE - 0.05), 0, 1);
    if (calm) { g.fillStyle = '#1c0f45'; g.globalAlpha = u; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } else iris(g, 470, Math.max(notch + 120, H * 0.26), 0.62 * (1 - u), H);
  }
}
let still: HTMLCanvasElement | null = null;
/** A frame of the scene, for the wall of the Screening Room. */
export function stillOf() {
  if (still) return still;
  const k = 0.75, H = 860, big = Object.assign(document.createElement('canvas'), { width: W * k, height: H * k }), g = big.getContext('2d')!, keep = art;
  art = null;
  g.scale(k, k);
  drawIntro(g, k, H, 10.3, 0);
  art = keep;
  still = Object.assign(document.createElement('canvas'), { width: 400, height: 280 });
  still.getContext('2d')!.drawImage(big, 25, 225, 400, 280, 0, 0, 400, 280);
  return still;
}
