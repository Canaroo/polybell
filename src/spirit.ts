import { C, TAU, face, inner, mix, neon, poly, setCast, setTint, type G } from './draw';
import { drawShip } from './ship';

/** Electric blue, kept for hearts and the Flow State. */
export const FLOW = '#3fa8ff';
const DARK = '#0d0524';

export const HEART = new Path2D('M0 15C-24-1-19-17-9-17-4-17-1-14 0-10 1-14 4-17 9-17 19-17 24-1 0 15Z');
/** A neon heart that crackles: these fill the Flow State meter. `t` drives the sparks. */
export function drawHeart(g: G, t: number, sparks = true) {
  g.save();
  g.lineJoin = g.lineCap = 'round';
  const beat = 1 + Math.max(0, Math.sin(t * 8)) ** 3 * 0.14;
  g.scale(beat, beat);
  g.strokeStyle = DARK;
  g.lineWidth = 10;
  g.stroke(HEART);
  g.fillStyle = '#1450d8';
  g.fill(HEART);
  g.strokeStyle = FLOW;
  g.lineWidth = 4.6;
  g.stroke(HEART);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 1.7;
  g.stroke(HEART);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.ellipse(-8, -9, 3.6, 2.4, -0.7, 0, TAU);
  g.fill();
  g.restore();
  if (!sparks) return;
  // Little bolts that jump off the edge, somewhere new several times a second.
  const n = Math.floor(t * 9);
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'miter';
  for (let i = 0; i < 3; i++) {
    const a = (n * 2.4 + i * 2.1) % TAU, x = Math.cos(a), y = Math.sin(a), p = new Path2D();
    p.moveTo(x * 20, y * 19);
    p.lineTo(x * 25 - y * 4, y * 24 + x * 4);
    p.lineTo(x * 26 + y * 3, y * 25 - x * 3);
    p.lineTo(x * 33, y * 32);
    g.strokeStyle = DARK;
    g.lineWidth = 5;
    g.stroke(p);
    g.strokeStyle = i ? '#a8e4ff' : '#ffffff';
    g.lineWidth = 2.2;
    g.stroke(p);
  }
  g.restore();
}

/** The Flow State around the ship: `left` runs from 1 to 0, `r` is how far it reaches. */
export function drawAura(g: G, t: number, left: number, r: number) {
  // It stutters in the last second, so the end is never a surprise.
  const ending = left < 0.2 && Math.sin(t * 38) < 0;
  g.save();
  const l = g.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.25);
  l.addColorStop(0, 'rgba(120,215,255,0.1)');
  l.addColorStop(0.72, ending ? 'rgba(63,168,255,0.14)' : 'rgba(63,168,255,0.42)');
  l.addColorStop(1, 'rgba(63,168,255,0)');
  g.fillStyle = l;
  g.beginPath();
  g.arc(0, 0, r * 1.25, 0, TAU);
  g.fill();
  g.lineCap = 'round';
  // Crackling rim.
  const rim = new Path2D(), n = 40;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU, k = r + Math.sin(a * 7 + t * 9) * 3 + Math.sin(a * 13 - t * 21) * 2.4;
    rim.lineTo(Math.cos(a) * k, Math.sin(a) * k);
  }
  g.globalAlpha = ending ? 0.4 : 1;
  g.strokeStyle = FLOW;
  g.lineWidth = 7;
  g.stroke(rim);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 2.2;
  g.stroke(rim);
  g.globalAlpha = 1;
  // What is left of it, as a thick ring running down like a clock.
  g.strokeStyle = DARK;
  g.lineWidth = 11;
  g.beginPath();
  g.arc(0, 0, r + 15, -Math.PI / 2, -Math.PI / 2 + TAU * left);
  g.stroke();
  g.strokeStyle = left < 0.2 ? C.lemon : '#8fe0ff';
  g.lineWidth = 6;
  g.stroke();
  for (let i = 0; i < 4; i++) {
    const a = t * 2.4 + (i / 4) * TAU;
    g.save();
    g.translate(Math.cos(a) * r, Math.sin(a) * r);
    g.scale(0.5, 0.5);
    drawHeart(g, t + i, false);
    g.restore();
  }
  g.restore();
}

/** Pale and see-through, a mirror image of whatever the ship is wearing. */
export function drawGhostShip(g: G, t: number, tilt: number, sq: number, speed: number, spread: number, side: boolean, edge: number) {
  g.save();
  g.globalAlpha *= 0.72 + Math.sin(t * 3) * 0.06;
  // A mirror, so its tilt and trim face the other way.
  g.scale(side ? 1 : -1, side ? -1 : 1);
  setTint('#e8f0ff', 0.62);
  for (const w of [edge, 0]) {
    setCast(w);
    drawShip(g, t, -tilt, sq, speed, spread, side);
  }
  setTint('', 0);
  g.restore();
}
/** Two arms and two mittens, from one ship's wing tip to the other's. */
export function drawHands(g: G, x0: number, y0: number, x1: number, y1: number, t: number) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + Math.sin(t * 5) * 3, p = new Path2D();
  p.moveTo(x0, y0);
  p.quadraticCurveTo((x0 + mx) / 2, my + 5, mx, my);
  p.quadraticCurveTo((x1 + mx) / 2, my + 5, x1, y1);
  g.save();
  g.lineCap = 'round';
  for (const [col, w] of [[DARK, 12], [C.white, 5]] as const) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.stroke(p);
  }
  for (const [s, col] of [[-1, '#8ff0ff'], [1, '#ffffff']] as const) {
    g.beginPath();
    g.arc(mx + s * 3.6, my, 5.4, 0, TAU);
    g.strokeStyle = DARK;
    g.lineWidth = 3.4;
    g.stroke();
    g.fillStyle = col;
    g.fill();
  }
  g.restore();
}
/** The ghost waiting to be collected, asleep in a bubble. */
export function drawSpirit(g: G, t: number) {
  g.save();
  const l = g.createRadialGradient(0, 0, 10, 0, 0, 62);
  l.addColorStop(0, 'rgba(255,255,255,0.5)');
  l.addColorStop(1, 'rgba(200,215,255,0)');
  g.fillStyle = l;
  g.beginPath();
  g.arc(0, 0, 62, 0, TAU);
  g.fill();
  for (const [col, w] of [[DARK, 9], ['#e8f0ff', 3.4]] as const) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.beginPath();
    g.arc(0, 0, 41 + Math.sin(t * 4) * 1.5, 0, TAU);
    g.stroke();
  }
  g.rotate(Math.sin(t * 2) * 0.12);
  drawGhostShip(g, t, 0, 0, 1, 0, false, 5);
  g.restore();
}

// --- the two new faces -------------------------------------------------------------
export const PINK = '#ff9cc8';
const oval = (x: number, y: number, rx: number, ry: number, a = 0) => {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, a, 0, TAU);
  return p;
};
const PIG = oval(0, 0, 31, 23), SNOUT = oval(-29, 4, 8, 9.5), EARS = [poly(-20, -17, -15, -33, -5, -21), poly(-4, -22, 5, -34, 11, -19)];
const LEGS = [-17, -6, 9, 19].map((x) => poly(x - 5, 17, x + 5, 17, x + 4, 30, x - 4, 30));
const TAIL = new Path2D('M29-3C38-10 41 0 35 2 30 3 33-7 43-5'), WING = new Path2D('M0 0C4-20 22-31 34-27 31-21 34-19 31-15 33-11 28-10 27-6 24-1 12 4 0 0Z'), SLOT = poly(7, -17, 21, -13);
/** A piggy bank on tiny wings, facing left. */
export function drawPiggy(g: G, t: number) {
  const flap = Math.sin(t * 13) * 0.6, dim = mix(PINK, '#8a2f6a', 0.3);
  const wing = (x: number, y: number, k: number) => {
    g.save();
    g.translate(x, y);
    g.rotate(flap * k);
    neon(g, WING, C.white, 2.2, '#c8d8ff');
    g.restore();
  };
  wing(-2, -12, 1);
  neon(g, TAIL, PINK, 3, null);
  for (const l of LEGS) neon(g, l, PINK, 2.4, dim);
  for (const e of EARS) neon(g, e, PINK, 2.6, dim);
  neon(g, PIG, PINK, 3.2, mix(PINK, '#8a2f6a', 0.18));
  inner(g, SLOT, DARK, 0.9, 4);
  g.save();
  g.translate(-11, -2);
  face(g, 15, 'cross', t, -1);
  g.restore();
  neon(g, SNOUT, '#ffc4e0', 2.4, dim);
  inner(g, poly(-31, 1, -31, 6), DARK, 0.9, 2.6);
  inner(g, poly(-26, 1, -26, 6), DARK, 0.9, 2.6);
  wing(8, -6, 1);
}
export const ROCKET = poly(0, 23, 9, 11, 10, -9, 17, -20, 6, -16, -6, -16, -17, -20, -10, -9, -9, 11);
/** A firework that has picked a target; its nose points down the page. */
export function drawRocket(g: G, t: number) {
  const len = 13 + Math.sin(t * 44) * 5;
  neon(g, poly(-5, -16, 5, -16, 0, -17 - len), C.tangerine, 2, C.lemon);
  neon(g, ROCKET, C.red, 3, mix(C.red, C.ink, 0.25));
  inner(g, poly(-9, 9, 9, 9), C.lemon, 0.95, 3.4);
  inner(g, poly(-10, -9, 10, -9), C.lemon, 0.95, 3.4);
  face(g, 11, 'grin', t);
}
