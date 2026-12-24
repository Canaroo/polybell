import { C, TAU, face, mix, neon, poly, type G } from './draw';

const HULL = poly(0, -27, 12, -12, 15, 12, 8, 22, -8, 22, -15, 12, -12, -12);
const LEFT = poly(13, -4, 31, 9, 30, 21, 13, 15), RIGHT = poly(-13, -4, -31, 9, -30, 21, -13, 15);
const DOME = new Path2D();
DOME.ellipse(0, 0, 9.5, 11, 0, 0, TAU);
const MINI = poly(0, -9, 9, 7, 0, 3, -9, 7);

/** The whole outline, for the ship's shadow. */
export const SHIP_SHADE = new Path2D(HULL);
SHIP_SHADE.addPath(LEFT);
SHIP_SHADE.addPath(RIGHT);

/** The ship wears its power: longer flames with speed, more barrels with spread. */
export function drawShip(g: G, t: number, tilt: number, sq: number, speed: number, spread = 0, side = false) {
  g.save();
  if (side) g.rotate(Math.PI / 2);
  g.transform(1, tilt * 0.12, 0, 1, 0, 0);
  g.scale((1 - Math.abs(tilt) * 0.22) * (1 + sq * 0.18), 1 - sq * 0.15);
  for (const k of [-1, 1]) {
    const len = 13 + speed * 6 + Math.sin(t * 50 + k) * 4;
    g.globalAlpha *= 0.85;
    neon(g, poly(k * 8 - 4.5, 21, k * 8 + 4.5, 21, k * 8, 21 + len), speed ? C.blue : C.tangerine, 2, C.white);
    g.globalAlpha /= 0.85;
    for (let i = 0; i < spread; i++) {
      const x = k * (17 + i * 5.5), y = 1 + i * 4;
      neon(g, poly(x - 1.8, y + 6, x + 1.8, y + 6, x + 1.8, y - 11, x - 1.8, y - 11), C.white, 1.8);
    }
  }
  neon(g, LEFT, C.magenta, 2.8);
  neon(g, RIGHT, C.magenta, 2.8);
  neon(g, HULL, C.cyan, 3, mix(C.cyan, '#4a4ab0', 0.45));
  g.translate(0, -5);
  neon(g, DOME, C.white, 2, '#33306f');
  if (side) g.rotate(-Math.PI / 2); // the pilot stays upright
  g.translate(side ? 2 : tilt * 2, side ? 0 : -2);
  face(g, 8, 'smile', t, side ? 1 : tilt);
  g.restore();
}
export const drawWingman = (g: G) => neon(g, MINI, C.mint, 2.4);
/** Where wingman i circles, relative to the ship. */
export function wingSlot(i: number, t: number, of = 2): [x: number, y: number] {
  const a = t * 2.6 + (i / Math.max(2, of)) * TAU;
  return [Math.cos(a) * 48, 4 + Math.sin(a) * 20];
}
