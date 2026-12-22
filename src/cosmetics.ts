import { C, TAU, face, mix, neon, poly, reg, type G } from './draw';
import { save } from './storage';

/** Things Star Shards can buy. Nothing here changes damage, speed, lives or score. */
export interface Item { id: string; name: string; cost: number }
export type Shelf = 'ship' | 'trail' | 'wing';
export const CATALOG: Record<Shelf, Item[]> = {
  ship: [
    { id: 'rocket', name: 'ROCKET', cost: 0 },
    { id: 'beetle', name: 'BEETLE', cost: 80 },
    { id: 'crane', name: 'CRANE', cost: 160 },
    { id: 'comet', name: 'COMET', cost: 280 },
  ],
  trail: [
    { id: 'flame', name: 'FLAME', cost: 0 },
    { id: 'bubble', name: 'BUBBLE', cost: 40 },
    { id: 'petal', name: 'PETAL', cost: 80 },
    { id: 'ribbon', name: 'RIBBON', cost: 130 },
    { id: 'stars', name: 'STARS', cost: 200 },
  ],
  wing: [
    { id: 'orbit', name: 'ORBIT', cost: 0 },
    { id: 'wide', name: 'WIDE', cost: 90 },
    { id: 'focus', name: 'FOCUS', cost: 140 },
  ],
};
export const RUSH: Item = { id: 'rush', name: 'BOSS RUSH', cost: 60 };
export const owns = (i: Item) => i.cost === 0 || save.owned.includes(i.id);

interface Chassis { hull: Path2D; left: Path2D; right: Path2D; main: string; wing: string; dome: number }
const both = (...p: number[]): [Path2D, Path2D] => [poly(...p), poly(...p.map((v, i) => (i % 2 ? v : -v)))];
const chassis = (hull: Path2D, [left, right]: [Path2D, Path2D], main: string, wing: string, dome = -5): Chassis => ({ hull, left, right, main, wing, dome });
const SHIPS: Record<string, Chassis> = {
  rocket: chassis(poly(0, -27, 12, -12, 15, 12, 8, 22, -8, 22, -15, 12, -12, -12), both(-13, -4, -31, 9, -30, 21, -13, 15), C.cyan, C.magenta),
  beetle: chassis(poly(-9, -24, 9, -24, 18, -8, 18, 10, 9, 22, -9, 22, -18, 10, -18, -8), both(-17, -10, -30, -14, -33, 8, -17, 14), C.mint, C.tangerine),
  crane: chassis(poly(0, -31, 8, -10, 9, 14, 0, 22, -9, 14, -8, -10), both(-7, -2, -35, -12, -26, 12, -8, 17), C.white, C.blue),
  comet: chassis(poly(0, -28, 9, -9, 17, 3, 11, 22, -11, 22, -17, 3, -9, -9), both(-13, 2, -25, -9, -33, 14, -21, 24, -11, 18), C.lemon, C.violet, -3),
};
const DOME = new Path2D();
DOME.ellipse(0, 0, 9.5, 11, 0, 0, TAU);
const MINI = poly(0, -9, 9, 7, 0, 3, -9, 7);

/** One outline per ship, for its shadow. */
export const shipShade = (id = save.ship) => shades[id] ?? shades.rocket;
const shades = Object.fromEntries(
  Object.entries(SHIPS).map(([id, s]) => {
    const p = new Path2D(s.hull);
    p.addPath(s.left);
    p.addPath(s.right);
    return [id, p];
  }),
);

export function drawShip(g: G, t: number, tilt: number, sq: number, speed: number, id = save.ship, side = false) {
  const s = SHIPS[id] ?? SHIPS.rocket;
  g.save();
  if (side) g.rotate(Math.PI / 2);
  g.transform(1, tilt * 0.12, 0, 1, 0, 0);
  g.scale((1 - Math.abs(tilt) * 0.22) * (1 + sq * 0.18), 1 - sq * 0.15);
  for (const k of [-1, 1]) {
    const len = 13 + speed * 6 + Math.sin(t * 50 + k) * 4;
    g.globalAlpha *= 0.85;
    neon(g, poly(k * 8 - 4.5, 21, k * 8 + 4.5, 21, k * 8, 21 + len), speed ? C.blue : C.tangerine, 2, C.white);
    g.globalAlpha /= 0.85;
  }
  neon(g, s.left, s.wing, 2.8);
  neon(g, s.right, s.wing, 2.8);
  neon(g, s.hull, s.main, 3, mix(s.main, '#4a4ab0', 0.45));
  g.translate(0, s.dome);
  neon(g, DOME, C.white, 2, '#33306f');
  if (side) g.rotate(-Math.PI / 2); // the pilot stays upright
  g.translate(side ? 2 : tilt * 2, side ? 0 : -2);
  face(g, 8, 'smile', t, side ? 1 : tilt);
  g.restore();
}
export const drawWingman = (g: G) => neon(g, MINI, C.mint, 2.4);

/** Where wingman i flies, relative to the ship, and the angle it fires at. */
export function wingSlot(i: number, t: number, id = save.wing): [x: number, y: number, angle: number] {
  const side = i ? 1 : -1;
  if (id === 'wide') return [side * 66, 12 + Math.sin(t * 3 + i) * 3, side * 0.13];
  if (id === 'focus') return [side * 25, -22 + Math.sin(t * 4 + i * 2) * 2, 0];
  const a = t * 2.6 + i * Math.PI;
  return [Math.cos(a) * 48, 4 + Math.sin(a) * 20, 0];
}

const RAINBOW = [C.lemon, C.mint, C.cyan, C.blue, C.violet];
/** Draws the wake behind the ship. Points run newest first; it stays faint and cool. */
export function drawTrail(g: G, pts: { x: number; y: number }[], t: number, id = save.trail) {
  if (id === 'flame' || pts.length < 2) return;
  g.save();
  g.lineCap = g.lineJoin = 'round';
  if (id === 'ribbon') {
    RAINBOW.forEach((col, c) => {
      g.strokeStyle = col;
      g.lineWidth = 2.6;
      g.globalAlpha = 0.42;
      g.beginPath();
      pts.forEach((p, i) => g.lineTo(p.x + (c - 2) * 3.4 * (1 - i / pts.length) + Math.sin(t * 9 - i * 0.7) * i * 0.35, p.y));
      g.stroke();
    });
  } else {
    pts.forEach((p, i) => {
      if (i % 3) return;
      const k = 1 - i / pts.length, n = i / 3, side = n % 2 ? 1 : -1;
      g.save();
      g.globalAlpha = 0.55 * k;
      g.translate(p.x + side * (4 + i * 0.35), p.y);
      if (id === 'bubble') {
        g.strokeStyle = C.cyan;
        g.lineWidth = 1.8;
        g.beginPath();
        g.arc(0, 0, 3 + k * 4, 0, TAU);
        g.stroke();
      } else if (id === 'petal') {
        g.fillStyle = n % 2 ? '#ffc4e6' : C.white;
        g.rotate(t * 3 + n);
        g.beginPath();
        g.ellipse(0, 0, 2 + k * 5, 1 + k * 2.6, 0, 0, TAU);
        g.fill();
      } else {
        g.fillStyle = n % 2 ? C.lemon : C.violet;
        g.rotate(t * 2 + n);
        g.fill(reg(5, 7, 0, 0.45));
      }
      g.restore();
    });
  }
  g.restore();
}
