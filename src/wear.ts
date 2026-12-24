import { C, TAU, inner, neon, poly, reg, type G } from './draw';
import type { Kind } from './entities';

/** Who can carry something on their head: upright enemies with room for it. */
const WEARERS = new Set<Kind>(['dart', 'puff', 'cube', 'star', 'cater', 'guard', 'tank', 'turret', 'popper', 'crab', 'gull', 'bat', 'chile', 'jelly', 'bee', 'flake', 'invader', 'ghost', 'urchin', 'sub']);
/** Where each hat sits, when the top of the body isn't simply its radius. */
const TOP: Partial<Record<Kind, number>> = { cube: 14, puff: 25, star: 20, cater: 17, guard: 26, dart: 19, gull: 11, bat: 13, chile: 27, jelly: 19, bee: 15, flake: 21, tank: 21, crab: 17, turret: 23, popper: 27, ghost: 27, urchin: 19, sub: 24, invader: 15 };

const ring = (x: number, y: number, r: number, ry = r) => {
  const p = new Path2D();
  p.ellipse(x, y, r, ry, 0, 0, TAU);
  return p;
};
const half = (r: number, ry = r) => {
  const p = new Path2D();
  p.ellipse(0, 0, r, ry, 0, Math.PI, TAU);
  p.closePath();
  return p;
};
const CAP = half(8, 7), CONE = poly(-8, 1, 8, 1, 1, -17), STRAW = poly(-15, 2, 15, 2, 0, -10), POM = ring(0, -14, 3.4), CHERRY = ring(0, -7, 5.4);
const LEAF = new Path2D('M0 0C-3-9-12-10-14-5-11 0-5 1 0 0C3-10 12-12 14-7 11-1 5 1 0 0Z'), CREAM = new Path2D('M-10 2Q-12-3-6-3-6-8 0-7 6-8 6-3 12-3 10 2Z');
const SNORKEL = new Path2D('M4 3L9-3V-14H13V1Z'), MUFF = new Path2D('M-14 9A14 14 0 0 1 14 9L11 9A11 11 0 0 0-11 9Z'), CROWN = poly(-9, 1, -10, -10, -5, -5, 0, -12, 5, -5, 10, -10, 9, 1);

const BERET = new Path2D('M-12-1C-17-11 8-15 13-6C15-1 6 1 0 1C-6 1-11 1-12-1Z');

/** One small hat per world, by the stage's `look`. Drawn with the top of the head at 0,0. */
const HATS: Record<number, (g: G, t: number) => void> = {
  0(g, t) { // propeller cap
    neon(g, CAP, C.blue, 1.8);
    g.save();
    g.translate(0, -9);
    g.scale(Math.cos(t * 16), 1);
    neon(g, poly(-11, -2, 11, -2, 11, 1.5, -11, 1.5), C.lemon, 1.6);
    g.restore();
  },
  3(g) { // sailor's hat
    neon(g, half(7, 6), C.white, 1.8, '#c8d4f4');
    neon(g, poly(-11, -4, 11, -4, 9, 1, -9, 1), C.white, 1.8, '#5a78d8');
  },
  1(g) { // folded sun hat
    neon(g, STRAW, C.peach, 1.8, '#c88a5a');
    inner(g, poly(0, -10, -5, 2), C.white, 0.6, 1.3);
    inner(g, poly(0, -10, 5, 2), C.white, 0.6, 1.3);
  },
  4(g) { // party hat
    neon(g, CONE, C.magenta, 1.8);
    inner(g, poly(-5, -4, 6, -7), C.lemon, 0.9, 2);
    g.translate(1, -4);
    neon(g, POM, C.lemon, 1.4);
  },
  2(g) { // whipped cream, cherry on top
    neon(g, CREAM, C.white, 1.8, '#f4d8ec');
    neon(g, CHERRY, C.magenta, 1.6);
  },
  5(g, t) { // snorkel, with a bubble now and then
    neon(g, SNORKEL, C.lemon, 1.6);
    const k = (t * 0.7) % 1;
    g.globalAlpha *= 1 - k;
    neon(g, ring(11, -18 - k * 14, 2.5 + k * 2), C.white, 1.3, null);
    g.globalAlpha /= 1 - k;
  },
  6(g, t) { // a sprout
    g.rotate(Math.sin(t * 3) * 0.14);
    neon(g, LEAF, C.lime, 1.8);
  },
  7(g) { // bobble hat
    neon(g, half(10, 10), C.cyan, 1.8, '#4a68c8');
    neon(g, poly(-12, -3, 12, -3, 12, 2, -12, 2), C.white, 1.6, '#c8d4f4');
    g.translate(0, 1);
    neon(g, POM, C.white, 1.4, '#e8ecff');
  },
  8(g, t) { // headphones that blink to the beat
    neon(g, MUFF, C.cyan, 1.6);
    const on = Math.sin(t * 9) > 0 ? C.lemon : C.magenta;
    for (const s of [-1, 1]) neon(g, ring(s * 13, 11, 3.6, 5), on, 1.6);
  },
  10(g) { // a ten-gallon hat
    neon(g, poly(-8, 0, -9, -9, -4, -12, 0, -9, 4, -12, 9, -9, 8, 0), C.peach, 1.8, '#a86a48');
    neon(g, poly(-17, -3, -9, 0, 9, 0, 17, -3, 11, 4, -11, 4), C.peach, 1.8, '#a86a48');
  },
  11(g) { // the foam crown off the ferry
    for (let i = -2; i <= 2; i++) { g.save(); g.rotate(i * 0.42); neon(g, poly(-2.4, -6, 2.4, -6, 0, -18), C.mint, 1.5); g.restore(); }
    neon(g, poly(-12, -5, 12, -5, 10, 1, -10, 1), C.mint, 1.8);
  },
  12(g) { // hard hat
    neon(g, half(11, 11), C.lemon, 1.8, '#c8902a');
    neon(g, poly(-3, -12, 3, -12, 3, -1, -3, -1), C.white, 1.4);
    neon(g, poly(-15, -2, 15, -2, 14, 2, -14, 2), C.lemon, 1.6, '#c8902a');
  },
  13(g) { // sunglasses, pushed up
    neon(g, poly(-13, -8, -1, -8, -3, 1, -10, 1), C.magenta, 1.8, '#2a1246');
    neon(g, poly(1, -8, 13, -8, 10, 1, 3, 1), C.magenta, 1.8, '#2a1246');
  },
  9(g) { // a stage crown
    neon(g, CROWN, C.lemon, 1.8);
    neon(g, reg(4, 2.6), C.magenta, 1);
  },
  14(g) { // a crown, four squares high
    neon(g, poly(-10, 1, -10, -11, -6, -11, -6, -7, -2, -7, -2, -11, 2, -11, 2, -7, 6, -7, 6, -11, 10, -11, 10, 1), C.lemon, 1.8);
    inner(g, poly(-2, -4, 2, -4, 2, -1, -2, -1), C.magenta, 1, 2);
  },
  15(g) { // beret
    neon(g, BERET, C.magenta, 1.8);
    inner(g, poly(-2, -9, 0, -13), C.magenta, 1, 2.6);
  },
  16(g) { // a short-order cook's paper cap
    neon(g, poly(-11, 1, -9, -10, 0, -7, 9, -10, 11, 1), C.white, 1.8, '#d8e4f4');
    inner(g, poly(-10, -2, 10, -2), C.coral, 1, 2.6);
  },
  17(g, t) { // mortarboard, tassel swinging
    neon(g, half(8, 5), C.violet, 1.6);
    neon(g, poly(-15, -7, 0, -13, 15, -7, 0, -1), C.violet, 1.8);
    inner(g, poly(0, -7, 11, -5, 12 + Math.sin(t * 5) * 2, 4), C.lemon, 1, 1.8);
  },
  18(g) { // a mohawk with ambitions
    neon(g, poly(-9, 2, -13, -8, -6, -6, -5, -16, 0, -8, 6, -17, 6, -6, 13, -9, 9, 2), C.cyan, 1.8);
  },
  19(g, t) { // half the holidays at once
    for (const s of [-1, 1]) neon(g, ring(s * 5, -13, 3, 8), C.white, 1.4, '#f4d0e4');
    neon(g, poly(-9, -2, 9, -2, 13, -9 + Math.sin(t * 4)), C.red, 1.8);
    neon(g, poly(-11, -4, 11, -4, 11, 1, -11, 1), C.white, 1.6);
  },
};
/** Dresses an enemy for the world it is in. */
export function wear(g: G, kind: Kind, lead: boolean, look: number, t: number) {
  if (!WEARERS.has(kind) || !lead) return;
  g.save();
  g.translate(0, -(TOP[kind] ?? 18) + 3);
  if (look === 8) g.translate(0, 5);
  g.rotate(look === 4 || look === 0 ? 0.12 : 0);
  HATS[look](g, t);
  g.restore();
}
