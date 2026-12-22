import { audio } from './audio';
import type { Boss } from './bosses';
import { TUNING } from './config';
import { drawShip, drawTrail, drawWingman, shipShade, wingSlot } from './cosmetics';
import {
  C, CONFETTI, SPR, TAU, THREAT, backdrop, clamp, face, inner, lerp, mix, neon, palette, pick, poly, rand, reg, setFlash, setTint, shade, stamp,
  type G, type Palette,
} from './draw';
import { text, textWidth } from './font';
import { Grid } from './grid';
import { buzz } from './haptics';
import type { Input } from './input';
import { Scenery } from './scenery';

export const W = 600;
/** Speed of the ground plane; ground targets and scenery ride on it. */
export const GROUND = 55;
export const START_LIVES = 4;
const BOMB_REACH = 190;

/** Fixed-size store: things are recycled by swapping, never garbage collected. */
export class Pool<T> {
  readonly items: T[];
  n = 0;
  constructor(max: number, make: () => T) {
    this.items = Array.from({ length: max }, make);
  }
  add(): T | null {
    return this.n < this.items.length ? this.items[this.n++] : null;
  }
  remove(i: number) {
    const last = --this.n, a = this.items;
    [a[i], a[last]] = [a[last], a[i]];
  }
  clear() {
    this.n = 0;
  }
}

// --- bells -------------------------------------------------------------------
export const BELLS = [
  { name: 'YELLOW', color: C.lemon, effect: 'BONUS' },
  { name: 'BLUE', color: C.blue, effect: 'SPEED' },
  { name: 'WHITE', color: C.white, effect: 'SPREAD' },
  { name: 'GREEN', color: C.mint, effect: 'WINGMAN' },
  { name: 'RED', color: C.red, effect: 'SHIELD' },
] as const;
const BONUS = [500, 1000, 2500, 5000, 10000];

/** Each bell also carries a symbol, so colour is never the only cue. */
export function bellIcon(g: G, kind: number, s: number, color: string, lw = 2) {
  g.strokeStyle = g.fillStyle = color;
  g.lineWidth = lw;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  if (kind === 0) g.stroke(reg(5, s, 0, 0.5));
  else if (kind === 1) {
    for (const y of [-s * 0.55, s * 0.35]) {
      g.moveTo(-s * 0.75, y + s * 0.45);
      g.lineTo(0, y - s * 0.3);
      g.lineTo(s * 0.75, y + s * 0.45);
    }
  } else if (kind === 2) {
    for (const x of [-1, 0, 1]) {
      g.moveTo(x * s * 0.25, s * 0.8);
      g.lineTo(x * s * 0.85, -s * 0.8);
    }
  } else if (kind === 3) {
    g.arc(0, 0, s * 0.28, 0, TAU);
    g.moveTo(s, 0);
    g.arc(0, 0, s, 0, TAU);
  } else g.stroke(reg(6, s));
  g.stroke();
}
const BELL_BODY = (() => {
  const p = new Path2D();
  p.moveTo(-20, 13);
  p.quadraticCurveTo(-13, 6, -12, -5);
  p.quadraticCurveTo(-11, -18, 0, -18);
  p.quadraticCurveTo(11, -18, 12, -5);
  p.quadraticCurveTo(13, 6, 20, 13);
  p.closePath();
  return p;
})();
export function drawBell(g: G, kind: number, spin: number) {
  const { color } = BELLS[kind];
  const sx = lerp(0.55, 1, Math.abs(Math.cos(spin)));
  g.save();
  g.scale(sx, 1);
  // A dark edge all the way round keeps the silhouette clean on any backdrop.
  g.lineJoin = 'round';
  g.strokeStyle = g.fillStyle = '#140c30';
  g.lineWidth = 9;
  g.stroke(BELL_BODY);
  g.beginPath();
  g.arc(Math.sin(spin * 2) * 5, 16, 7.5, 0, TAU);
  g.arc(0, -21, 7, 0, TAU);
  g.fill();
  g.fillStyle = color;
  g.beginPath();
  g.arc(Math.sin(spin * 2) * 5, 16, 5, 0, TAU);
  g.fill();
  g.fillStyle = mix(color, C.ink, 0.12);
  g.fill(BELL_BODY);
  g.strokeStyle = color;
  g.lineWidth = 3;
  g.stroke(BELL_BODY);
  g.strokeStyle = color;
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, -21, 3.5, 0, TAU);
  g.stroke();
  g.globalAlpha *= 0.7;
  g.strokeStyle = '#ffffff';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-8, -3);
  g.quadraticCurveTo(-8, -13, -1, -14);
  g.stroke();
  g.restore();
  g.save();
  g.translate(0, 3);
  g.scale(sx, 1);
  bellIcon(g, kind, 6, C.ink, 2.4);
  g.restore();
}

// --- records -----------------------------------------------------------------
interface Shot { x: number; y: number; vx: number; vy: number; dmg: number; kind: 0 | 1 | 2 }
interface Orb { x: number; y: number; vx: number; vy: number; t: number; style: 0 | 1; sway: number; rise: number; grazed: boolean }
interface Bomb { x0: number; y0: number; x: number; y: number; t: number; target: Enemy | null }
interface Bell { x: number; y: number; vx: number; vy: number; kind: number; hits: number; safe: number; floor: number; sq: number; t: number; gift: number }
/** Score medals: `big` ones come from close-range kills. */
interface Medal { x: number; y: number; vx: number; vy: number; t: number; big: boolean }
interface Scar { x: number; y: number; t: number; rot: number }
interface Cloud { x: number; y: number; vx: number; vy: number; t: number; s: number }
interface Bit { x: number; y: number; vx: number; vy: number; rot: number; vr: number; life: number; max: number; size: number; color: string; shape: 0 | 1 | 2 | 3 | 4 }
interface Popup { x: number; y: number; t: number; s: string; color: string; size: number }
interface Wave { x: number; y: number; r: number; max: number; color: string }
export interface Laser { x: number; y: number; ang: number; w: number; warn: number; dur: number; t: number; color: string }

export type Kind =
  | 'dart' | 'puff' | 'cube' | 'plane' | 'star' | 'mini' | 'heart' | 'cater' | 'guard'
  | 'tank' | 'tile' | 'turret' | 'factory';

export interface Enemy {
  kind: Kind; x: number; y: number; vx: number; vy: number; hp: number; t: number;
  /** Meaning depends on the kind: side, index, heading, chosen height... */
  a: number; b: number; cd: number; flash: number; sq: number; seen: boolean;
}
interface Def {
  r: number; hp: number; score: number; color: string; ground?: boolean;
  update(e: Enemy, dt: number, w: World): void;
  draw(g: G, e: Enemy, w: World): void;
  onDeath?(e: Enemy, w: World): void;
  /** Outline and angle for the shadow of anything that flies. */
  shade?: Path2D;
  spin?(e: Enemy): number;
  /** Seconds until the next aimed shot, for the warning ring. */
  tell?(e: Enemy): number;
}

const SLATE = '#5668a0', HEAT = '#ffd9a0';
/** 0 = healthy, 1 = below half, 2 = nearly gone. */
export const woundOf = (left: number) => (left <= 0.2 ? 2 : left <= 0.5 ? 1 : 0);
/** Damaged things run pale and hot; the last fifth flickers. */
export const woundTint = (wound: number, t: number) => (wound === 2 ? 0.34 + (Math.sin(t * 22) > 0 ? 0.2 : 0) : 0.2);
export const heat = (amount: number) => setTint(HEAT, amount);
/** Splits running in from the edge, instead of a floating health bar. */
export function drawCracks(g: G, r: number, wound: number) {
  g.save();
  g.lineJoin = 'miter';
  g.lineCap = 'butt';
  const p = new Path2D();
  for (let i = 0; i < (wound === 2 ? 5 : 2); i++) {
    const a = 0.7 + i * 2.3;
    [1, 0.72, 0.55, 0.28].forEach((k, j) => {
      const b = a + (j % 2 ? 0.28 : -0.1);
      if (j) p.lineTo(Math.cos(b) * r * k, Math.sin(b) * r * k);
      else p.moveTo(Math.cos(b) * r * k, Math.sin(b) * r * k);
    });
  }
  g.strokeStyle = '#140c30';
  g.lineWidth = 1.5 + r * 0.07;
  g.stroke(p);
  g.strokeStyle = C.white;
  g.lineWidth = 0.6 + r * 0.02;
  g.stroke(p);
  g.restore();
}

/** `k` runs from 1 (charging) to 0 (fires now). */
export function chargeRing(g: G, x: number, y: number, r: number, k: number) {
  g.save();
  g.translate(x, y);
  g.lineCap = 'round';
  const R = r + 4 + k * 26;
  for (const [col, lw, a] of [['#1c0626', 6, 0.55], [THREAT.rim, 3, 1]] as const) {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.globalAlpha = a * (1 - k * 0.7);
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const t = (i / 6) * TAU + k * 1.2;
      g.moveTo(Math.cos(t) * R, Math.sin(t) * R);
      g.arc(0, 0, R, t, t + 0.62);
    }
    g.stroke();
  }
  g.restore();
}

const PATHS = {
  dart: poly(0, 20, -18, -13, 18, -13), dartIn: poly(0, 10, -10, -8, 10, -8),
  cube: poly(-15, -15, 15, -15, 15, 15, -15, 15),
  plane: poly(0, 24, -23, -17, 0, -7, 23, -17),
  tank: poly(-22, -14, 22, -14, 22, 16, -22, 16),
  tread: poly(-27, -17, -19, -17, -19, 19, -27, 19), tread2: poly(27, -17, 19, -17, 19, 19, 27, 19),
  fact: poly(-40, 30, -40, -16, -24, -30, -24, -14, -6, -30, -6, -14, 40, -14, 40, 30),
  chim: poly(18, -14, 21, -38, 33, -38, 36, -14),
  heart: (() => {
    const p = new Path2D();
    p.moveTo(0, 17);
    p.bezierCurveTo(-28, -3, -14, -24, 0, -10);
    p.bezierCurveTo(14, -24, 28, -3, 0, 17);
    p.closePath();
    return p;
  })(),
};
function puffPath(r: number): Path2D {
  const p = new Path2D();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + Math.PI / 6;
    p.arc(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.5, r * 0.5, a - 1.15, a + 1.15);
  }
  p.closePath();
  return p;
}
const BOMB = reg(5, 11), BOSS_SHADE = poly(-46, -44, 46, -44, 76, 0, 50, 46, -50, 46, -76, 0);
const GEM = poly(0, -11, 7, -4, 7, 4, 0, 11, -7, 4, -7, -4), GEM_FACE = poly(0, -11, 7, -4, 0, 0, -7, -4);
const PUFF = puffPath(25), CLOUD = puffPath(34);

const tri = (t: number) => 4 * Math.abs((((t % 1) + 1) % 1) - 0.5) - 1;

const DEFS: Record<Kind, Def> = {
  // -- air --
  dart: {
    r: 17, hp: 1, score: 100, color: C.tangerine,
    shade: PATHS.dart,
    spin: (e) => -e.vx * 0.0016,
    tell: (e) => e.a ? e.cd - e.t : 9,
    update(e, dt, w) {
      e.x += e.vx * dt;
      e.y += (e.vy + Math.sin(e.t * 6) * 70) * dt;
      if ((e.x < 20 && e.vx < 0) || (e.x > W - 20 && e.vx > 0)) {
        e.vx *= -1;
        e.sq = 1;
      }
      if (e.a && e.t > e.cd) {
        e.cd = 99;
        w.aim(e, 1);
      }
    },
    draw(g, e) {
      g.rotate(-e.vx * 0.0016);
      neon(g, PATHS.dart, C.tangerine);
      inner(g, PATHS.dartIn, C.lemon);
      g.translate(0, -5);
      face(g, 11, 'smile', e.t, Math.sign(e.vx));
    },
  },
  puff: {
    r: 25, hp: 5, score: 300, color: C.peach,
    shade: PUFF,
    tell: (e) => e.t > 9 ? 9 : e.cd - e.t,
    update(e, dt, w) {
      const leaving = e.t > 9;
      e.y += (leaving ? -90 : (e.a - e.y) * 1.4) * dt;
      e.x = e.b + Math.sin(e.t * 0.9) * 50;
      if (!leaving && e.t > e.cd) {
        e.cd = e.t + 2.3;
        e.sq = 1;
        w.aim(e, 3, 0.34);
      }
    },
    draw(g, e) {
      neon(g, PUFF, C.peach, 3, mix(C.peach, '#8a3a6a', 0.35));
      inner(g, reg(6, 13), C.white, 0.3);
      face(g, 16, 'cross', e.t);
    },
  },
  cube: {
    r: 16, hp: 2, score: 150, color: C.white,
    shade: PATHS.cube,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.y += e.vy * dt;
      e.x = clamp(e.x + (e.vx + Math.cos(e.t * 2.4 + e.a) * 90) * dt, 18, W - 18);
      if (e.t > e.cd) {
        e.cd = 99;
        w.aim(e, 1);
      }
    },
    draw(g, e) {
      g.rotate(Math.sin(e.t * 3 + e.a) * 0.4);
      neon(g, PATHS.cube, C.white, 3, mix(C.white, '#7a68b8', 0.4));
      inner(g, reg(4, 10, Math.PI / 4), C.cyan, 0.6);
      face(g, 12, 'grin', e.t);
    },
  },
  plane: {
    r: 18, hp: 1, score: 150, color: C.coral,
    shade: PATHS.plane,
    spin: (e) => e.vx - Math.PI / 2,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      // a: which way it banks; vx holds the current heading.
      if (e.t > 0.7 && Math.abs(e.vx - Math.PI / 2) < 2.5) e.vx += e.a * 1.15 * dt;
      e.x += Math.cos(e.vx) * e.vy * dt;
      e.y += Math.sin(e.vx) * e.vy * dt;
      if (e.t > e.cd) {
        e.cd = 99;
        w.aim(e, 1);
      }
    },
    draw(g, e) {
      g.rotate(e.vx - Math.PI / 2);
      neon(g, PATHS.plane, C.coral, 3, mix(C.coral, C.ink, 0.35));
      g.strokeStyle = C.lemon;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, 22);
      g.lineTo(0, -7);
      g.moveTo(-16, -12);
      g.lineTo(0, 18);
      g.lineTo(16, -12);
      g.globalAlpha *= 0.7;
      g.stroke();
    },
  },
  star: {
    r: 23, hp: 4, score: 300, color: C.lemon,
    shade: reg(5, 27, 0, 0.55),
    spin: (e) => e.t * 1.2,
    update(e, dt) {
      e.y += e.vy * dt;
      e.x = clamp(e.x + Math.sin(e.t * 1.3 + e.a) * 45 * dt, 24, W - 24);
    },
    draw(g, e) {
      g.save();
      g.rotate(e.t * 1.2);
      neon(g, reg(5, 27, 0, 0.55), C.lemon, 3, mix(C.lemon, '#a0405a', 0.35));
      g.restore();
      face(g, 13, 'wow', e.t);
    },
    onDeath(e, w) {
      for (let i = 0; i < 5; i++) {
        const m = w.spawn('mini', e.x, e.y);
        const a = (i / 5) * TAU + 0.3;
        m.vx = Math.cos(a) * 125 * w.speedMul;
        m.vy = Math.sin(a) * 125 * w.speedMul;
      }
    },
  },
  mini: {
    r: 11, hp: 1, score: 50, color: C.lemon,
    shade: reg(5, 12, 0, 0.5),
    spin: (e) => e.t * 6,
    update(e, dt) {
      e.x += e.vx * dt;
      e.y += (e.vy + 30) * dt;
    },
    draw(g, e) {
      g.rotate(e.t * 6);
      neon(g, reg(5, 12, 0, 0.5), C.lemon, 2.4);
    },
  },
  heart: {
    r: 16, hp: 2, score: 200, color: C.red,
    shade: PATHS.heart,
    spin: (e) => e.a - Math.PI / 2,
    update(e, dt, w) {
      if (e.t < 4.5 && w.player.dead <= 0) {
        const want = Math.atan2(w.player.y - e.y, w.player.x - e.x);
        const diff = Math.atan2(Math.sin(want - e.a), Math.cos(want - e.a));
        e.a += clamp(diff, -1.25 * dt, 1.25 * dt);
      }
      const v = (120 + Math.min(e.t, 2) * 25) * w.speedMul;
      e.x += Math.cos(e.a) * v * dt;
      e.y += Math.sin(e.a) * v * dt;
      if (Math.random() < dt * 22) w.bit(e.x - Math.cos(e.a) * 16, e.y - Math.sin(e.a) * 16, rand(20, -20), rand(20, -20), C.magenta, 0.4, 4, 1);
    },
    draw(g, e) {
      g.rotate(e.a - Math.PI / 2);
      const s = 1 + Math.sin(e.t * 11) * 0.08;
      g.scale(s, s);
      neon(g, PATHS.heart, C.red, 3, mix(C.red, C.ink, 0.25));
      g.translate(0, -3);
      face(g, 11, 'grin', e.t);
    },
  },
  cater: {
    r: 16, hp: 2, score: 120, color: C.lime,
    shade: reg(8, 18, Math.PI / 8),
    tell: (e) => e.a ? 9 : e.cd - e.t,
    update(e, dt, w) {
      // Every segment runs the same path, a beat behind the one in front.
      const t = e.t - e.a * 0.19;
      e.y = -30 + (t * 82 + Math.sin(t * 5) * 13) * lerp(1, w.speedMul, 0.5);
      e.x = clamp(e.b + tri(t * 0.32 + 0.25) * e.vx, 20, W - 20);
      e.sq = Math.max(e.sq, 0.4 + 0.4 * Math.sin(t * 5));
      if (e.a === 0 && e.t > e.cd) {
        e.cd = e.t + 2.2;
        w.aim(e, 1);
      }
      void dt;
    },
    draw(g, e) {
      const head = e.a === 0, col = e.a % 2 ? C.lemon : C.lime;
      neon(g, reg(8, head ? 18 : 15, Math.PI / 8), col);
      if (head) {
        g.strokeStyle = C.lemon;
        g.lineWidth = 2.5;
        g.beginPath();
        for (const k of [-1, 1]) {
          g.moveTo(k * 6, -17);
          g.lineTo(k * 11, -27 + Math.sin(e.t * 9) * 2);
        }
        g.stroke();
        face(g, 13, 'smile', e.t);
      } else inner(g, reg(8, 8, Math.PI / 8), C.white, 0.5);
    },
  },
  guard: {
    r: 24, hp: 8, score: 500, color: C.violet,
    shade: reg(4, 30, Math.PI / 4),
    tell: (e) => e.t > 12 ? 9 : Math.max(e.cd - e.t, 2.45 - (e.t % 3.6)),
    update(e, dt, w) {
      const leaving = e.t > 12;
      e.y += (leaving ? -80 : (e.b - e.y) * 1.2) * dt;
      e.x += clamp(w.player.x - e.x, -55, 55) * dt;
      // a: the shield. It must lower to shoot, and that is the opening.
      const phase = e.t % 3.6;
      e.a = phase < 2.1 ? Math.min(1, e.a + dt * 5) : Math.max(0, e.a - dt * 5);
      if (!leaving && phase > 2.45 && e.t > e.cd) {
        e.cd = e.t + 2;
        w.aim(e, 3, 0.28);
      }
    },
    draw(g, e) {
      neon(g, reg(4, 30, Math.PI / 4), C.violet);
      inner(g, reg(4, 18), C.magenta, 0.6);
      face(g, 16, e.a > 0.5 ? 'cross' : 'wow', e.t);
      g.translate(0, 26 + e.a * 8);
      g.globalAlpha *= 0.15 + e.a * 0.85;
      neon(g, poly(-34, -8, 0, 4, 34, -8, 30, 5, 0, 16, -30, 5), C.lime, 3);
    },
  },
  // -- ground --
  tank: {
    r: 24, hp: 2, score: 250, color: C.mint, ground: true,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.x += e.vx * dt;
      if ((e.x < 40 && e.vx < 0) || (e.x > W - 40 && e.vx > 0)) e.vx *= -1;
      if (e.t > e.cd) {
        e.cd = e.t + 2.6;
        e.sq = 1;
        w.aim(e, 1);
      }
    },
    draw(g, e, w) {
      neon(g, PATHS.tread, C.violet, 2);
      neon(g, PATHS.tread2, C.violet, 2);
      neon(g, PATHS.tank, C.mint);
      g.fillStyle = C.mint;
      g.globalAlpha *= 0.5;
      const o = Math.floor(e.t * 4) % 2;
      for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) if ((x + y + o) % 2) g.fillRect(-20 + x * 10, -12 + y * 9, 10, 9);
      g.globalAlpha /= 0.5;
      g.save();
      g.rotate(Math.atan2(w.player.y - e.y, w.player.x - e.x) - Math.PI / 2);
      neon(g, poly(-4, 6, 4, 6, 4, 26, -4, 26), C.mint, 2.4);
      neon(g, reg(8, 13), C.lemon, 2.6);
      g.restore();
      g.translate(0, -2);
      face(g, 11, 'smile', e.t);
    },
  },
  tile: {
    r: 22, hp: 2, score: 200, color: C.magenta, ground: true,
    update(e, dt, w) {
      // b counts down to the next hop; a is the hop's progress.
      e.b -= dt;
      if (e.b <= 0) {
        e.b = 1.25;
        e.a = 1;
        e.vx = (e.x < 100 ? 1 : e.x > W - 100 ? -1 : Math.random() < 0.5 ? -1 : 1) * 130;
      }
      if (e.a > 0) {
        e.a -= dt * 2;
        e.x += e.vx * dt;
        if (e.a <= 0) {
          e.a = 0;
          e.sq = 1;
          w.grid.blast(e.x, e.y, 5, 70);
          if (w.canFire(e)) w.ring(e.x, e.y, w.stage ? 6 : 4, e.t, 105);
        }
      }
    },
    draw(g, e) {
      const h = Math.sin(e.a * Math.PI);
      g.globalAlpha *= 0.35;
      g.fillStyle = C.ink;
      g.fill(reg(4, 27, Math.PI / 4));
      g.globalAlpha /= 0.35;
      g.translate(0, -h * 24);
      g.scale(1 + h * 0.15, 1 + h * 0.15);
      neon(g, reg(4, 28, Math.PI / 4), C.magenta);
      inner(g, reg(4, 18, Math.PI / 4), C.white, 0.4);
      face(g, 14, h > 0.1 ? 'wow' : 'smile', e.t);
    },
  },
  turret: {
    r: 24, hp: 4, score: 350, color: C.lemon, ground: true,
    update(e, dt, w) {
      e.a += dt * 1.1 * (e.b || 1);
      if (e.t > e.cd) {
        e.cd = e.t + 0.62;
        if (w.canFire(e)) for (const k of [0, Math.PI]) w.fire(e.x + Math.cos(e.a + k) * 20, e.y + Math.sin(e.a + k) * 20, e.a + k, 118);
      }
    },
    draw(g, e) {
      neon(g, reg(8, 25, Math.PI / 8), C.violet, 2);
      g.save();
      g.rotate(e.a);
      neon(g, poly(-30, 0, 0, -13, 30, 0, 0, 13), C.lemon);
      g.restore();
      neon(g, reg(4, 14), C.coral, 2.4);
    },
  },
  factory: {
    r: 38, hp: 8, score: 1200, color: C.tangerine, ground: true,
    update(e, _dt, w) {
      if (e.t > e.cd && e.y > 20 && e.y < w.H * 0.6) {
        e.cd = e.t + 2.4;
        e.sq = 1;
        const kind: Kind = w.stage === 2 ? 'heart' : 'cube';
        const m = w.spawn(kind, e.x + 27, e.y - 44);
        m.vy = 95;
        m.a = kind === 'heart' ? -Math.PI / 2 : 0;
        w.burst(e.x + 27, e.y - 44, C.white, 5, 80);
      }
    },
    draw(g, e) {
      neon(g, PATHS.chim, C.magenta, 2.6);
      neon(g, PATHS.fact, C.tangerine);
      g.fillStyle = C.lemon;
      for (let i = 0; i < 3; i++) {
        g.globalAlpha = Math.sin(e.t * 5 + i * 2) > 0 ? 1 : 0.4;
        g.fillRect(12 + i * 9, -8, 6, 6);
      }
      g.globalAlpha = 1;
      g.translate(-6, 8);
      face(g, 17, 'grin', e.t);
    },
    onDeath: (e, w) => w.addBell(e.x, e.y),
  },
};

// --- player ------------------------------------------------------------------
export class Player {
  x = W / 2; y = 0; tx = W / 2; ty = 0; tilt = 0; sq = 0;
  speed = 0; spread = 0; options = 0; shield = 0;
  inv = 0;
  /** Seconds until respawn; >0 means the ship is currently out of play. */
  dead = 0;
  private cd = 0;
  private bombCd = 0;
  private alt = 0;
  /** Seconds since the bomb sight last changed target (drives its lock-on snap). */
  lockT = 9;
  /** Where the next bomb lands, and what it has locked on to. */
  aimX = 0; aimY = 0; lock: Enemy | null = null;
  readonly core = 5;
  /** Recent positions, newest first, for the cosmetic trail. */
  readonly wake: { x: number; y: number }[] = [];

  reset(H: number) {
    Object.assign(this, { x: W / 2, y: H + 50, tx: W / 2, ty: H - 130, tilt: 0, sq: 0, inv: 2.6, dead: 0, cd: 0.4, bombCd: 0.4 });
  }

  update(dt: number, w: World, input: Input) {
    this.inv = Math.max(0, this.inv - dt);
    this.sq = Math.max(0, this.sq - dt * 5);
    const [ax, ay] = input.axis(), [mx, my] = input.drag();
    if (this.dead > 0) {
      this.dead -= dt;
      if (this.dead <= 0) {
        this.reset(w.H);
        w.addCloud(rand(W - 150, 150), 60 + w.safeTop); // help is always on the way
      }
      return;
    }
    const top = 60 + w.safeTop, bottom = w.H - 34 - w.safeBottom;
    const v = 310 + this.speed * 70;
    const px = this.x;
    if (ax || ay) {
      this.tx = this.x + ax * v * dt;
      this.ty = this.y + ay * v * dt;
    }
    this.tx += mx;
    this.ty += my;
    const f = input.finger;
    // Ease the ship up out from under a thumb.
    if (f?.touch && Math.abs(this.x - f.x) < 62 && this.ty > f.y - 78 && this.ty < f.y + 60) this.ty -= 340 * dt;
    this.tx = clamp(this.tx, 26, W - 26);
    this.ty = clamp(this.ty, top, bottom);
    const gx = this.tx - this.x, gy = this.ty - this.y, d = Math.hypot(gx, gy);
    // Drags track the finger 1:1; the cap only softens wild flicks and re-entry.
    const cap = (ax || ay ? v * 1.01 : f ? 1100 + this.speed * 300 : 420) * dt;
    const k = d > cap ? cap / d : 1;
    this.x += gx * k;
    this.y += gy * k;
    this.tilt += (clamp((this.x - px) / dt / 330, -1, 1) - this.tilt) * Math.min(1, dt * 12);

    // Bomb sight: a generous magnet pulls it to nearby ground targets.
    const rx = this.x, ry = Math.max(40, this.y - BOMB_REACH);
    let best = 95;
    const held = this.lock;
    this.lock = null;
    for (const e of w.enemies) {
      if (!DEFS[e.kind].ground || e.hp <= 0 || e.y < 10) continue;
      const q = Math.hypot(e.x - rx, (e.y - ry) * 0.75);
      if (q < best) {
        best = q;
        this.lock = e;
      }
    }
    this.lockT = this.lock && this.lock !== held ? 0 : this.lockT + dt;
    const s = Math.min(1, dt * 16);
    this.aimX += ((this.lock?.x ?? rx) - this.aimX) * s;
    this.aimY += ((this.lock?.y ?? ry) - this.aimY) * s;

    this.cd -= dt;
    this.bombCd -= dt;
    if (w.quiet) return;
    if (input.takeBurst()) w.starBurst();
    if (input.fire && this.cd <= 0) {
      input.shotFired();
      this.shoot(w);
    }
    if (input.bomb && this.bombCd <= 0) {
      this.bombCd = 0.34;
      input.bombFired();
      w.bombs.push({ x0: this.x, y0: this.y - 12, x: this.aimX, y: this.aimY, t: 0, target: this.lock });
      this.sq = 0.7;
      audio.lob();
    }
  }

  private shoot(w: World) {
    this.cd = 0.12;
    this.sq = Math.max(this.sq, 0.35);
    const { x, y } = this, V = 860;
    const add = (ox: number, ang: number, dmg: number, kind: 0 | 1) => w.shoot(x + ox, y - 26, ang, V, dmg, kind);
    if (this.spread === 0) add(0, 0, 1, 0);
    else if (this.spread === 1) { add(-9, 0, 0.75, 0); add(9, 0, 0.75, 0); }
    else {
      add(0, 0, 1, 0);
      for (const k of [-1, 1]) add(k * 10, k * 0.17, 0.5, 1);
      if (this.spread > 2) for (const k of [-1, 1]) add(k * 15, k * 0.34, 0.45, 1);
    }
    this.alt ^= 1;
    for (let i = 0; i < this.options; i++) {
      const [ox, oy, angle] = wingSlot(i, w.time);
      w.shoot(x + ox, y + oy - 10, angle, V, 0.45, 2);
    }
    if (this.alt) w.grid.push(x, y - 60, 0, -3.2, 60);
    audio.shot();
  }

  /** Bomb sight, lying on the ground plane ahead of the ship. */
  drawReticle(g: G, w: World) {
    if (this.dead > 0) return;
    const lock = this.lock !== null, snap = lock ? Math.max(0, 1 - this.lockT * 5) : 0;
    const r = (lock ? 31 : 19) * (1 + Math.sin(w.time * (lock ? 12 : 5)) * 0.07 + snap * 0.7);
    const p = new Path2D();
    if (lock) {
      // Locked: four corner brackets, square like the targets they frame.
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        p.moveTo(x * r, y * r * 0.5);
        p.lineTo(x * r, y * r);
        p.lineTo(x * r * 0.5, y * r);
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + w.time * 0.6;
        p.moveTo(Math.cos(a - 0.5) * r, Math.sin(a - 0.5) * r);
        p.arc(0, 0, r, a - 0.5, a + 0.5);
      }
      p.moveTo(2, 0);
      p.arc(0, 0, 2, 0, TAU);
    }
    g.save();
    g.translate(this.aimX, this.aimY);
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = '#140c30';
    g.globalAlpha = lock ? 0.8 : 0.5;
    g.lineWidth = 6.5;
    g.stroke(p);
    g.strokeStyle = lock ? C.lemon : C.mint;
    g.globalAlpha = lock ? 1 : 0.8;
    g.lineWidth = lock ? 3.4 : 2.4;
    g.stroke(p);
    g.restore();
  }
  /**
   * The true hitbox, drawn above everything else in the game. A cyan diamond:
   * enemy fire is round and hot, so the two can't be confused.
   */
  drawCore(g: G, w: World) {
    if (this.dead > 0) return;
    const s = 7 + Math.sin(w.time * 9) * 0.6;
    g.save();
    g.translate(this.x, this.y + 9);
    g.fillStyle = '#0d0726';
    g.fill(reg(4, 11));
    g.scale(s / 7, s / 7);
    g.fillStyle = '#35e6ff';
    g.fill(reg(4, 7.5));
    g.fillStyle = '#ffffff';
    g.fill(reg(4, 4));
    g.restore();
  }

  draw(g: G, w: World) {
    if (this.dead > 0) return;
    for (let i = 0; i < this.options; i++) {
      const [x, y] = wingSlot(i, w.time);
      g.save();
      g.translate(this.x + x, this.y + y);
      drawWingman(g);
      g.restore();
    }
    g.save();
    g.translate(this.x, this.y);
    if (this.inv > 0 && Math.sin(w.time * 34) > 0.1) g.globalAlpha = 0.35;
    drawShip(g, w.time, this.tilt, this.sq, this.speed);
    g.globalAlpha = 1;
    if (this.shield > 0) {
      g.rotate(w.time * 0.8);
      for (let i = 0; i < this.shield; i++) {
        g.globalAlpha = 0.75 - i * 0.12;
        const p = 1 + Math.sin(w.time * 6 + i) * 0.03;
        g.scale(p, p);
        neon(g, reg(6, 42 + i * 6), C.red, 2.2, i ? null : 'rgba(255,100,120,0.12)');
      }
    }
    g.restore();
  }
}

// --- world -------------------------------------------------------------------
export interface WorldHooks {
  gameOver(): void;
  bossDown(): void;
}

export class World {
  H = 800;
  safeTop = 0;
  safeBottom = 0;
  time = 0;
  stage = 0;
  loop = 0;
  pal: Palette = palette(0, 0);
  readonly grid = new Grid();
  readonly player = new Player();
  readonly shots = new Pool<Shot>(160, () => ({ x: 0, y: 0, vx: 0, vy: 0, dmg: 1, kind: 0 }));
  readonly orbs = new Pool<Orb>(420, () => ({ x: 0, y: 0, vx: 0, vy: 0, t: 0, style: 0, sway: 0, rise: 0, grazed: false }));
  readonly bits = new Pool<Bit>(520, () => ({ x: 0, y: 0, vx: 0, vy: 0, rot: 0, vr: 0, life: 0, max: 1, size: 4, color: '', shape: 0 }));
  enemies: Enemy[] = [];
  clouds: Cloud[] = [];
  bells: Bell[] = [];
  bombs: Bomb[] = [];
  popups: Popup[] = [];
  waves: Wave[] = [];
  lasers: Laser[] = [];
  boss: Boss | null = null;
  score = 0;
  lives = START_LIVES;
  kills = 0;
  multTimer = 0;
  /** Bells juggled or caught since one was last dropped. */
  chain = 0;
  medals: Medal[] = [];
  scars: Scar[] = [];
  /** Step on the medal ladder, and medals caught this run. */
  medalStep = 0;
  medalCount = 0;
  /** Star Burst charge, 0-1, and whether it was used this stage. */
  charge = 0;
  burstUsed = false;
  /** When the meter last filled (world time), to announce it. */
  chargedAt = -9;
  grazes = 0;
  private wakeT = 0;
  private grazeRun = 0;
  private grazeT = 0;
  /** Seconds of extra clouds left after losing a ship. */
  private pity = 0;
  private pityCloud = 0;
  /** Set while a ground enemy acts, so its shots start on the ground. */
  private fromGround = false;
  private readonly scenery = new Scenery();
  /** Label for the last bell caught. */
  tag: { s: string; kind: number; t: number } | null = null;
  yellows = 0;
  nextLife = 0;
  private lifeStep = 0;
  shake = 0;
  freeze = 0;
  slow = 0;
  /** No player fire during stage intros and celebrations. */
  quiet = true;
  scrollMul = 1;
  private bg: HTMLCanvasElement | null = null;
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(private hooks: WorldHooks) {
    this.setHeight(800);
  }

  setHeight(H: number) {
    const dy = H - this.H;
    this.H = H;
    this.grid.resize(W, H);
    this.bg = null;
    if (this.player.y <= H + 60) {
      this.player.y += dy;
      this.player.ty += dy;
    }
  }
  /** Starting past stage 1 comes with a few power-ups, so late starts are fair. */
  newGame(stage: number) {
    this.score = 0;
    this.lives = START_LIVES;
    this.lifeStep = 0;
    this.nextLife = TUNING.extends.at[0];
    this.medalStep = this.medalCount = this.charge = 0;
    Object.assign(this.player, { speed: stage ? 1 : 0, spread: stage, options: 0, shield: 0 });
  }
  beginStage(stage: number, loop: number) {
    this.stage = stage;
    this.loop = loop;
    this.pal = palette(stage, loop);
    this.bg = null;
    this.scenery.bake(this.pal, stage);
    this.clear();
    this.kills = this.grazes = 0;
    this.burstUsed = false;
    this.player.reset(this.H);
  }
  clear() {
    this.shots.clear();
    this.orbs.clear();
    this.enemies = [];
    this.clouds = [];
    this.bells = [];
    this.bombs = [];
    this.lasers = [];
    this.popups = [];
    this.waves = [];
    this.tag = null;
    this.medals = [];
    this.scars = [];
    this.player.wake.length = 0;
    this.pity = this.grazeRun = 0;
    this.boss = null;
    this.chain = this.yellows = 0;
    this.shake = this.freeze = this.slow = 0;
  }

  get mult() {
    return Math.min(TUNING.chain.max, 1 + Math.floor(this.kills / TUNING.chain.step));
  }
  /** Bullet and minion speed: rises by stage, then by loop. */
  get speedMul() {
    return Math.min(2, (0.88 + this.stage * 0.13) * (1 + this.loop * 0.17));
  }

  // --- spawning ---
  spawn(kind: Kind, x: number, y = -40): Enemy {
    const d = DEFS[kind];
    const e: Enemy = { kind, x, y, vx: 0, vy: d.ground ? GROUND : 90, hp: d.hp, t: 0, a: 0, b: 0, cd: rand(2.2, 1.1), flash: 0, sq: 0, seen: false };
    if (kind === 'plane') Object.assign(e, { vx: Math.PI / 2, vy: 235 * lerp(1, this.speedMul, 0.5), a: x < W / 2 ? -1 : 1, cd: rand(1.4, 0.7) });
    if (kind === 'puff') Object.assign(e, { a: rand(240, 130), b: clamp(x, 80, W - 80) });
    if (kind === 'guard') Object.assign(e, { b: rand(230, 130) });
    if (kind === 'heart') e.a = Math.PI / 2;
    if (kind === 'cater') Object.assign(e, { b: x, vx: 130 });
    if (kind === 'star') Object.assign(e, { a: rand(TAU), vy: 78 });
    if (kind === 'tile') e.b = rand(1.2, 0.3);
    if (kind === 'factory') e.cd = 0.6;
    this.enemies.push(e);
    return e;
  }
  addCloud(x: number, y = -40) {
    this.clouds.push({ x, y, vx: rand(22, -22), vy: rand(74, 58), t: rand(9), s: 0 });
  }
  addBell(x: number, y: number) {
    this.bells.push({ x, y, vx: rand(30, -30), vy: -190, kind: 0, hits: 0, safe: 0.3, floor: y, sq: 1, t: 0, gift: 0 });
  }
  shoot(x: number, y: number, ang: number, v: number, dmg: number, kind: 0 | 1 | 2) {
    const s = this.shots.add();
    if (s) Object.assign(s, { x, y, vx: Math.sin(ang) * v, vy: -Math.cos(ang) * v, dmg, kind });
  }
  canFire(e: { x: number; y: number }) {
    const p = this.player;
    return p.dead <= 0 && !this.quiet && e.y > 0 && e.y < this.H * 0.68 && Math.hypot(e.x - p.x, e.y - p.y) > 130;
  }
  fire(x: number, y: number, ang: number, speed: number, style: 0 | 1 = 0, sway = 0) {
    const o = this.orbs.add();
    if (!o) return;
    const v = speed * this.speedMul;
    Object.assign(o, { x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, t: 0, style, sway, rise: this.fromGround ? TUNING.groundShot.rise : 0, grazed: false });
  }
  /** Fires a fan at the player, if the shot would be fair. */
  aim(e: { x: number; y: number }, n: number, gap = 0.3, speed = 155) {
    if (!this.canFire(e)) return;
    const a = Math.atan2(this.player.y - e.y, this.player.x - e.x);
    for (let i = 0; i < n; i++) this.fire(e.x, e.y, a + (i - (n - 1) / 2) * gap, speed);
  }
  ring(x: number, y: number, n: number, rot: number, speed: number, gapAt = -1, gap = 0) {
    for (let i = 0; i < n; i++) if (gapAt < 0 || (i - gapAt + n) % n >= gap) this.fire(x, y, rot + (i / n) * TAU, speed);
  }

  // --- juice ---
  bit(x: number, y: number, vx: number, vy: number, color: string, life: number, size: number, shape: Bit['shape']) {
    const b = this.bits.add();
    if (!this.quiet && shape !== 3) life = Math.min(life, 0.7) * 0.7;
    if (b) Object.assign(b, { x, y, vx, vy, color, life, max: life, size, shape, rot: rand(TAU), vr: rand(12, -12) });
  }
  /** Fewer bits while bullets are about; the full party once it's safe. */
  private thin(n: number) {
    return this.quiet ? n : Math.ceil(n * (0.65 - 0.35 * this.busy));
  }
  burst(x: number, y: number, color: string, n: number, v: number) {
    n = this.thin(n);
    for (let i = 0; i < n; i++) {
      const a = rand(TAU), s = rand(v, v * 0.25);
      this.bit(x, y, Math.cos(a) * s, Math.sin(a) * s, Math.random() < 0.7 ? color : C.white, rand(0.75, 0.3), rand(9, 3), pick([0, 1, 2, 2] as const));
    }
  }
  confetti(x: number, y: number, n: number, v: number) {
    n = this.thin(n);
    for (let i = 0; i < n; i++) {
      const a = rand(TAU), s = rand(v, v * 0.15);
      this.bit(x, y, Math.cos(a) * s, Math.sin(a) * s, pick(CONFETTI), rand(1.6, 0.6), rand(11, 5), pick([0, 1, 4] as const));
    }
  }
  pop(x: number, y: number, s: string, color: string, size = 12) {
    if (this.popups.length > 14) this.popups.shift();
    this.popups.push({ x: clamp(x, 60, W - 60), y, t: 0, s, color, size });
  }
  /** An expanding ring that wipes enemy fire as it passes. */
  shock(x: number, y: number, max: number, color: string) {
    this.waves.push({ x, y, r: 10, max, color });
    this.grid.blast(x, y, 26, Math.min(max, 340));
  }
  jolt(n: number) {
    // Gentle in a fight, where it would smear bullets; bigger for a boss's farewell.
    if (!this.calm.matches) this.shake = Math.max(this.shake, this.quiet ? n * 0.7 : Math.min(5, n * 0.45));
  }

  addScore(n: number) {
    this.score += n;
    while (this.score >= this.nextLife) {
      this.nextLife = TUNING.extends.at[++this.lifeStep] ?? this.nextLife + TUNING.extends.every;
      this.lives = Math.min(9, this.lives + 1);
      this.pop(this.player.x, this.player.y - 60, 'EXTRA SHIP!', C.mint, 18);
      audio.life();
    }
  }
  private addKills(n: number) {
    const { step, max } = TUNING.chain;
    this.kills = Math.min(step * max - 1, this.kills + n);
  }
  private addCharge(n: number) {
    if (this.charge >= 1) return;
    this.charge = Math.min(1, this.charge + n);
    if (this.charge < 1) return;
    this.chargedAt = this.time;
    audio.shield();
  }
  dropMedal(x: number, y: number, big: boolean, kick = 1) {
    if (this.medals.length < 40) this.medals.push({ x, y, vx: rand(70, -70) * kick, vy: rand(-70, -150) * kick, t: 0, big });
  }
  /** The panic button: wipes enemy fire and hits everything on screen. */
  starBurst() {
    const p = this.player, { damage, bossDamage, safeTime } = TUNING.starBurst;
    if (this.charge < 1 || p.dead > 0 || this.quiet) return;
    this.charge = 0;
    this.burstUsed = true;
    p.inv = Math.max(p.inv, safeTime);
    this.shock(p.x, p.y, 1500, C.white);
    this.shock(p.x, p.y, 900, C.cyan);
    this.confetti(p.x, p.y, 60, 700);
    this.jolt(12);
    this.lasers = [];
    for (const e of this.enemies) this.damage(e, damage, true);
    this.boss?.damage(bossDamage, this);
    audio.starBurst();
    buzz(TUNING.haptics.hurt);
  }
  private kill(e: Enemy, remote: boolean) {
    const d = DEFS[e.kind];
    e.hp = 0;
    this.addKills(1);
    this.multTimer = TUNING.chain.timer;
    const p = this.player;
    const close = !remote && p.dead <= 0 && Math.hypot(e.x - p.x, e.y - p.y) < TUNING.closeKill.radius;
    const pts = d.score * this.mult * (close ? TUNING.closeKill.multiplier : 1);
    this.addScore(pts);
    this.pop(e.x, e.y, close ? `CLOSE! ${pts}` : String(pts), close ? C.white : d.color, d.score >= 500 || close ? 15 : 12);
    if (d.score >= 150 || close) this.dropMedal(e.x, e.y, close);
    this.burst(e.x, e.y, d.color, d.score >= 300 ? 20 : 12, 260);
    this.confetti(e.x, e.y, d.score >= 500 ? 16 : 5, 200);
    this.bit(e.x, e.y, 0, 0, d.color, 0.35, d.r * 2, 3);
    this.grid.blast(e.x, e.y, 7 + d.r * 0.35, 90 + d.r * 2);
    if (d.r > 30) this.jolt(6);
    audio.shatter(d.r / 12);
    d.onDeath?.(e, this);
  }
  /** `remote` damage (Star Burst, boss finales) never counts as a close kill. */
  damage(e: Enemy, dmg: number, remote = false) {
    if (e.hp <= 0) return;
    e.hp -= dmg;
    e.flash = 0.07;
    e.sq = Math.max(e.sq, 0.6);
    if (e.hp <= 0) this.kill(e, remote);
    else audio.tink();
  }

  hurt() {
    const p = this.player;
    if (p.inv > 0 || p.dead > 0 || this.quiet) return;
    if (p.shield > 0) {
      p.shield--;
      p.inv = 1;
      this.shock(p.x, p.y, 170, C.red);
      this.burst(p.x, p.y, C.red, 16, 280);
      this.jolt(5);
      audio.shield();
      if (!p.shield) this.pop(p.x, p.y - 50, 'SHIELD DOWN', C.red);
      return;
    }
    this.lives--;
    // Forgiving: a hit costs one power level, and it floats out to be won back.
    for (let i = 0; i < TUNING.recovery.dropTiers; i++) {
      if (p.spread) this.dropGift(2, i);
      else if (p.options) this.dropGift(3, i);
      if (p.spread) p.spread--;
      else if (p.options) p.options--;
    }
    if (this.lives === 1) this.dropGift(4, 1); // last ship: throw in a shield
    this.pity = TUNING.recovery.pityTime;
    this.pityCloud = 1.2;
    this.medalStep = Math.max(0, this.medalStep - TUNING.medal.missDrop);
    buzz(TUNING.haptics.hurt);
    this.kills = Math.floor(this.kills / 2);
    this.confetti(p.x, p.y, 40, 420);
    this.burst(p.x, p.y, C.cyan, 24, 380);
    this.shock(p.x, p.y, 460, C.cyan);
    this.jolt(14);
    this.freeze = 0.09;
    audio.hurt();
    p.dead = 1;
    if (this.lives <= 0) {
      p.dead = 1e9;
      this.quiet = true;
      this.hooks.gameOver();
    }
  }
  private dropGift(kind: number, i: number) {
    const { x, y } = this.player;
    this.bells.push({ x, y, vx: (x < W / 2 ? 1 : -1) * (i % 2 ? -75 : 75), vy: -170, kind, hits: 0, safe: 0, floor: y, sq: 1, t: 0, gift: TUNING.recovery.bellTime });
  }
  private catchBell(b: Bell) {
    const p = this.player, B = BELLS[b.kind];
    this.chain++;
    audio.pickup(b.kind);
    buzz(TUNING.haptics.bell);
    p.sq = 1;
    this.bit(b.x, b.y, 0, 0, B.color, 0.4, 40, 3);
    this.burst(b.x, b.y, B.color, 14, 240);
    this.grid.blast(b.x, b.y, 10, 130);
    const tag = (s: string) => (this.tag = { s, kind: b.kind, t: this.time });
    const bonus = (label: string, n: number) => {
      this.addScore(n);
      tag(label + n);
    };
    if (b.kind === 0) bonus('+', BONUS[Math.min(this.yellows++, 4)]);
    else if (b.kind === 1 && p.speed < 3) tag(++p.speed < 3 ? 'SPEED' : 'SPEED MAX');
    else if (b.kind === 2 && p.spread < 3) tag(++p.spread === 1 ? 'TWIN' : 'SPREAD');
    else if (b.kind === 3 && p.options < 2) {
      p.options++;
      tag('WINGMAN');
    } else if (b.kind === 4 && p.shield < 3) {
      p.shield = 3;
      tag('SHIELD');
    } else bonus('MAX +', 3000);
  }

  // --- simulation ---
  update(dt: number, input: Input) {
    if (this.freeze > 0) {
      this.freeze -= dt;
      return;
    }
    if (this.slow > 0) {
      this.slow -= dt;
      dt *= 0.35;
    }
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 26);
    const scroll = GROUND * this.scrollMul;
    this.grid.update(dt, scroll);
    this.scenery.update(dt, scroll);
    if (this.multTimer > 0 && !this.quiet) {
      this.multTimer -= dt;
      if (this.multTimer <= 0 && this.mult > 1) {
        this.kills = (this.mult - 1) * TUNING.chain.step - 1; // slip one step, not all the way
        this.multTimer = 2;
      }
    }
    this.player.update(dt, this, input);
    this.updateEnemies(dt);
    this.boss?.update(dt, this);
    if (this.boss?.gone) {
      const { mini } = this.boss;
      this.boss = null;
      if (!mini) this.hooks.bossDown();
    }
    this.updateShots(dt);
    this.updateBombs(dt);
    this.updateBells(dt);
    this.updateMedals(dt);
    this.updatePity(dt);
    this.updateOrbs(dt);
    this.updateLasers(dt);
    this.updateFx(dt);
  }

  private updateEnemies(dt: number) {
    const p = this.player;
    for (const e of [...this.enemies]) {
      const d = DEFS[e.kind];
      e.t += dt;
      e.flash -= dt;
      e.sq = Math.max(0, e.sq - dt * 4);
      if (d.ground) e.y += GROUND * dt;
      this.fromGround = d.ground === true;
      d.update(e, dt, this);
      this.fromGround = false;
      const inside = e.x > -30 && e.x < W + 30 && e.y > -30 && e.y < this.H + 30;
      if (inside) e.seen = true;
      if (e.y > this.H + 60 || (e.seen && !inside && (e.y < -30 || e.x < -60 || e.x > W + 60))) e.hp = 0;
      if (!d.ground && e.hp > 0 && p.dead <= 0 && p.inv <= 0 && Math.hypot(e.x - p.x, e.y - p.y - 9) < d.r * 0.72 + p.core) {
        this.damage(e, 3);
        this.hurt();
      }
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0);
  }

  private updateShots(dt: number) {
    const { shots } = this;
    next: for (let i = shots.n - 1; i >= 0; i--) {
      const s = shots.items[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.y < -20 || s.x < -20 || s.x > W + 20) {
        shots.remove(i);
        continue;
      }
      // Only the main cannon juggles, so wing shots never spoil a colour.
      for (const b of s.kind === 0 ? this.bells : []) {
        if (this.ready(b) && Math.abs(s.x - b.x) < 25 && Math.abs(s.y - b.y) < 26) {
          this.juggle(b, s.x);
          shots.remove(i);
          continue next;
        }
      }
      for (const c of this.clouds) {
        if (c.s >= 0 && c.y > 0 && Math.abs(s.x - c.x) < 36 && Math.abs(s.y - c.y) < 28) {
          this.popCloud(c);
          shots.remove(i);
          continue next;
        }
      }
      for (const e of this.enemies) {
        const d = DEFS[e.kind];
        if (d.ground || e.hp <= 0 || e.y < -16) continue;
        const dx = s.x - e.x, dy = s.y - e.y, r = d.r + 7;
        if (dx * dx + dy * dy < r * r) {
          if (e.kind === 'guard' && e.a > 0.5) {
            this.spark(s.x, s.y, C.lime);
            audio.block();
          } else {
            this.spark(s.x, s.y, C.white);
            this.damage(e, s.dmg);
          }
          shots.remove(i);
          continue next;
        }
      }
      const hit = this.boss?.hitTest(s.x, s.y) ?? 0;
      if (hit) {
        this.spark(s.x, s.y, hit === 1 ? C.white : C.lime);
        if (hit === 1) this.boss!.damage(s.dmg, this);
        else audio.block();
        shots.remove(i);
      }
    }
  }
  private spark(x: number, y: number, color: string) {
    for (let i = 0; i < 2; i++) this.bit(x, y, rand(110, -110), rand(150, 10), color, 0.22, 5, 2);
  }
  private popCloud(c: Cloud) {
    c.s = -1;
    this.addScore(100);
    this.burst(c.x, c.y, C.white, 14, 190);
    this.grid.blast(c.x, c.y, 9, 120);
    this.addBell(c.x, c.y);
    audio.cloud();
  }
  /**
   * A bell can be hit again only once it has dropped a little below the spot
   * where it was last hit. Each juggle therefore sinks toward the player, and
   * steady auto-fire can never pin a bell to the top of the screen.
   */
  private ready(b: Bell) {
    return !b.gift && b.safe <= 0 && b.vy > 0 && b.y > b.floor;
  }
  private juggle(b: Bell, hitX: number) {
    b.hits++;
    this.chain++;
    b.kind = b.hits % BELLS.length;
    b.vy = -250;
    b.floor = b.y + 26;
    b.vx = clamp(b.vx * 0.5 + (b.x - hitX) * 4, -80, 80);
    b.safe = 0.3;
    b.sq = 1;
    this.addScore(50 * Math.min(this.chain, 20));
    this.burst(b.x, b.y, BELLS[b.kind].color, 7, 170);
    this.grid.blast(b.x, b.y, 6, 90);
    audio.juggle(b.hits - 1);
  }

  private updateBombs(dt: number) {
    for (const b of this.bombs) {
      b.t += dt / 0.46;
      if (b.target && b.target.hp > 0) {
        b.x = b.target.x;
        b.y = b.target.y;
      } else b.y += GROUND * dt;
      if (b.t < 1) continue;
      this.scars.push({ x: b.x, y: b.y, t: 0, rot: b.x });
      if (this.scars.length > 14) this.scars.shift();
      this.burst(b.x, b.y, C.mint, 8, 170);
      this.grid.blast(b.x, b.y, 17, 160);
      audio.bomb();
      for (const e of this.enemies) {
        if (!DEFS[e.kind].ground || Math.hypot(e.x - b.x, e.y - b.y) >= 40 + DEFS[e.kind].r) continue;
        this.damage(e, 2);
        buzz(TUNING.haptics.bomb);
      }
    }
    this.bombs = this.bombs.filter((b) => b.t < 1);
  }

  private updateBells(dt: number) {
    const p = this.player;
    for (const c of this.clouds) {
      c.t += dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if ((c.x < 45 && c.vx < 0) || (c.x > W - 45 && c.vx > 0)) c.vx *= -1;
    }
    this.clouds = this.clouds.filter((c) => c.s >= 0 && c.y < this.H + 50);
    this.bells = this.bells.filter((b) => {
      b.t += dt;
      b.safe -= dt;
      b.sq = Math.max(0, b.sq - dt * 3.5);
      if (b.gift) return this.updateGift(b, dt);
      b.vy = Math.min(150, b.vy + 430 * dt);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < 90 + this.safeTop) {
        b.y = 90 + this.safeTop;
        b.vy = Math.max(b.vy, 0);
      }
      if ((b.x < 28 && b.vx < 0) || (b.x > W - 28 && b.vx > 0)) b.vx *= -1;
      if (p.dead <= 0 && Math.hypot(b.x - p.x, b.y - p.y) < 44) {
        this.catchBell(b);
        return false;
      }
      if (b.y > this.H + 30) {
        if (this.chain > 2) this.pop(b.x, this.H - 50, 'CHAIN LOST', C.violet);
        this.chain = this.yellows = 0;
        audio.drop();
        return false;
      }
      return true;
    });
  }

  /** A lost power-up: hangs in the air, blinks, and fades if nobody comes for it. */
  private updateGift(b: Bell, dt: number) {
    const p = this.player;
    b.gift -= dt;
    b.vy = Math.min(26, b.vy + 190 * dt);
    b.vx *= 1 - 0.7 * dt;
    b.x = clamp(b.x + b.vx * dt, 34, W - 34);
    b.y = clamp(b.y + b.vy * dt, 110 + this.safeTop, this.H - 120 - this.safeBottom);
    if (p.dead <= 0 && Math.hypot(b.x - p.x, b.y - p.y) < 48) {
      this.catchBell(b);
      return false;
    }
    return b.gift > 0;
  }
  private updateMedals(dt: number) {
    const p = this.player, { values, magnet, missDrop, charge } = TUNING.medal;
    this.medals = this.medals.filter((m) => {
      m.t += dt;
      const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy);
      // Once the boss is beaten, everything left flies home by itself.
      if (p.dead <= 0 && m.t > 0.25 && (d < magnet || this.quiet)) {
        const pull = Math.min(1, dt * 9);
        m.vx += ((dx / (d + 1)) * 560 - m.vx) * pull;
        m.vy += ((dy / (d + 1)) * 560 - m.vy) * pull;
      } else {
        m.vx *= 1 - 1.5 * dt;
        m.vy = Math.min(105, m.vy + 230 * dt);
      }
      m.x = clamp(m.x + m.vx * dt, 14, W - 14);
      m.y += m.vy * dt;
      if (p.dead <= 0 && d < 30) {
        const worth = values[this.medalStep] * (m.big ? 2 : 1);
        this.addScore(worth);
        this.pop(m.x, m.y - 14, String(worth), m.big ? C.lemon : C.cyan, 11);
        this.medalStep = Math.min(values.length - 1, this.medalStep + 1);
        this.medalCount++;
        this.addCharge(charge * (m.big ? 2 : 1));
        audio.medal(this.medalStep);
        return false;
      }
      if (m.y < this.H + 20) return true;
      this.medalStep = Math.max(0, this.medalStep - missDrop);
      return false;
    });
  }
  private updatePity(dt: number) {
    this.grazeT -= dt;
    if (this.grazeT <= 0) this.grazeRun = 0;
    if (this.pity <= 0 || this.player.dead > 0 || this.quiet) return;
    this.pity -= dt;
    this.pityCloud -= dt;
    if (this.pityCloud > 0) return;
    this.pityCloud = TUNING.recovery.cloudEvery;
    this.addCloud(rand(W - 90, 90), 50 + this.safeTop);
  }
  private graze(o: Orb) {
    const { score, chainTime, kills, charge } = TUNING.graze;
    const p = this.player;
    o.grazed = true;
    this.grazes++;
    this.grazeRun++;
    this.grazeT = 0.9;
    this.addKills(kills);
    if (this.mult > 1) this.multTimer = Math.min(TUNING.chain.timer, this.multTimer + chainTime);
    this.addScore(score * this.mult);
    this.addCharge(charge);
    const a = Math.atan2(o.y - p.y - 9, o.x - p.x);
    for (const k of [-0.5, 0, 0.5]) this.bit(p.x + Math.cos(a) * 14, p.y + 9 + Math.sin(a) * 14, Math.cos(a + k) * 170, Math.sin(a + k) * 170, C.cyan, 0.32, 5, 2);
    audio.graze(this.grazeRun);
  }

  private updateOrbs(dt: number) {
    const { orbs, player: p } = this;
    const R = 6.5 + p.core;
    for (let i = orbs.n - 1; i >= 0; i--) {
      const o = orbs.items[i];
      o.t += dt;
      o.rise -= dt;
      o.x += (o.vx + (o.sway ? Math.cos(o.t * 2.6 + o.sway) * 55 : 0)) * dt;
      o.y += o.vy * dt;
      if (o.x < -20 || o.x > W + 20 || o.y < -30 || o.y > this.H + 20) {
        orbs.remove(i);
        continue;
      }
      let wiped = false;
      for (const s of this.waves) if ((o.x - s.x) ** 2 + (o.y - s.y) ** 2 < s.r * s.r) wiped = true;
      if (wiped) {
        this.bit(o.x, o.y, rand(40, -40), rand(40, -40), C.lemon, 0.4, 6, 4);
        orbs.remove(i);
        continue;
      }
      const dx = o.x - p.x, dy = o.y - p.y - 9;
      if (p.dead > 0 || p.inv > 0 || o.rise > 0 || this.quiet) continue;
      const near = dx * dx + dy * dy;
      if (near < R * R) {
        orbs.remove(i);
        this.hurt();
      } else if (!o.grazed && near < TUNING.graze.radius ** 2) this.graze(o);
    }
  }
  private updateLasers(dt: number) {
    const p = this.player;
    this.lasers = this.lasers.filter((l) => {
      const before = l.t;
      l.t += dt;
      if (before < l.warn && l.t >= l.warn) {
        audio.laser();
        this.jolt(5);
        for (let k = 60; k < this.H; k += 110) this.grid.blast(l.x + Math.cos(l.ang) * k, l.y + Math.sin(l.ang) * k, 9, 90);
      }
      if (l.t > l.warn + 0.06 && l.t < l.warn + l.dur - 0.1) {
        const dx = p.x - l.x, dy = p.y + 9 - l.y;
        const along = dx * Math.cos(l.ang) + dy * Math.sin(l.ang), off = Math.abs(-dx * Math.sin(l.ang) + dy * Math.cos(l.ang));
        if (along > 0 && off < l.w * 0.4 + p.core) this.hurt();
      }
      return l.t < l.warn + l.dur;
    });
  }
  private updateFx(dt: number) {
    const { bits } = this;
    for (let i = bits.n - 1; i >= 0; i--) {
      const b = bits.items[i];
      b.life -= dt;
      if (b.life <= 0) {
        bits.remove(i);
        continue;
      }
      const drag = 1 - 2.2 * dt;
      b.vx *= drag;
      b.vy = b.vy * drag + 70 * dt * (b.shape === 3 ? 0 : 1);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.vr * dt;
    }
    for (const s of this.scars) {
      s.t += dt;
      s.y += GROUND * this.scrollMul * dt;
    }
    this.scars = this.scars.filter((s) => s.t < TUNING.bomb.scorch);
    const { wake } = this.player;
    for (const q of wake) q.y += 260 * dt;
    this.wakeT -= dt;
    if (this.wakeT <= 0 && this.player.dead <= 0) {
      this.wakeT = 1 / 60;
      wake.unshift({ x: this.player.x, y: this.player.y + 24 });
      if (wake.length > 22) wake.pop();
    }
    for (const s of this.waves) s.r += (s.max - s.r) * dt * 5 + 90 * dt;
    this.waves = this.waves.filter((s) => s.r < s.max);
    for (const q of this.popups) q.t += dt;
    this.popups = this.popups.filter((q) => q.t < 0.95);
  }

  // --- drawing ---
  draw(g: G) {
    this.bg ??= backdrop(this.pal, W, this.H);
    g.save();
    if (this.shake > 0) g.translate(rand(this.shake, -this.shake) * 0.6, rand(this.shake, -this.shake) * 0.6);
    g.drawImage(this.bg, -12, -12, W + 24, this.H + 24);
    // Strict layers, back to front. Danger is always nearer than decoration.
    // 1. Backdrop
    this.scenery.drawGround(g, this.H);
    this.grid.draw(g, this.pal, this.busy);
    // 2. The ground plane and the bomb sight, then the shadows and wisps that
    //    separate it from the sky
    this.drawScars(g);
    for (const e of this.enemies) if (DEFS[e.kind].ground) this.drawPad(g, e);
    for (const e of this.enemies) if (DEFS[e.kind].ground) this.drawEnemy(g, e);
    if (!this.quiet) this.player.drawReticle(g, this);
    this.drawShadows(g);
    this.scenery.drawSky(g, this.H, this.busy);
    // 3. Effects and the player's own fire: see-through, never in the way
    this.drawWaves(g);
    this.drawBits(g);
    this.drawPopups(g);
    this.drawShots(g);
    this.drawBombs(g);
    this.drawOrbs(g, true);
    //    ...then the flying enemies those effects must not cover
    this.boss?.draw(g, this);
    for (const e of this.enemies) if (!DEFS[e.kind].ground) this.drawEnemy(g, e);
    // 4. Medals, clouds and bells
    for (const m of this.medals) this.drawMedal(g, m);
    for (const c of this.clouds) this.drawCloud(g, c);
    for (const b of this.bells) this.drawBellEntity(g, b);
    // 5. The player
    if (this.player.dead <= 0) drawTrail(g, this.player.wake, this.time);
    this.player.draw(g, this);
    this.drawTag(g);
    // 6. Everything lethal, then the one point it can hit
    this.drawTells(g);
    this.drawLasers(g);
    this.drawOrbs(g, false);
    this.player.drawCore(g, this);
    g.restore();
  }

  /** 0-1: how thick the enemy fire is. Decoration steps back as this rises. */
  private get busy() {
    return clamp(this.orbs.n / 40, 0, 1);
  }
  private drawWaves(g: G) {
    for (const s of this.waves) {
      g.strokeStyle = s.color;
      g.lineWidth = 3;
      g.globalAlpha = clamp((1 - s.r / s.max) * 1.2, 0, 0.8);
      g.beginPath();
      g.arc(s.x, s.y, s.r, 0, TAU);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  private drawShots(g: G) {
    g.globalAlpha = 0.88 - 0.28 * this.busy;
    for (let i = 0; i < this.shots.n; i++) {
      const s = this.shots.items[i];
      const spr = s.kind === 0 ? SPR.shot : s.kind === 1 ? SPR.wing : SPR.mini;
      if (s.vx) {
        g.save();
        g.translate(s.x, s.y);
        g.rotate(Math.atan2(s.vx, -s.vy));
        stamp(g, spr, 0, 0);
        g.restore();
      } else stamp(g, spr, s.x, s.y);
    }
    g.globalAlpha = 1;
  }
  /** Shots from the ground are drawn twice over: small and dim while they climb, then live. */
  private drawOrbs(g: G, climbing: boolean) {
    const { rise, scaleFrom } = TUNING.groundShot;
    for (let i = 0; i < this.orbs.n; i++) {
      const o = this.orbs.items[i];
      if (o.rise > 0 !== climbing) continue;
      if (climbing) {
        g.globalAlpha = 0.6;
        stamp(g, SPR.orb[o.style], o.x, o.y, lerp(1, scaleFrom, o.rise / rise));
        g.globalAlpha = 1;
        continue;
      }
      // A quick swell marks the moment a climbing shot becomes dangerous.
      const arrive = this.wasLow(o) ? 0.35 * Math.max(0, 1 + o.rise * 7) : 0;
      const k = (1 + Math.sin(o.t * 13) * 0.09 + arrive) * Math.min(1, 0.5 + o.t * 5);
      if (o.style) {
        // Lethal confetti keeps its spinning square, but in threat colours.
        g.save();
        g.translate(o.x, o.y);
        g.rotate(o.t * 3 + o.sway);
        g.strokeStyle = THREAT.alt;
        g.lineWidth = 2.4;
        g.stroke(reg(4, 18));
        g.restore();
      }
      stamp(g, SPR.orb[o.style], o.x, o.y, k);
    }
  }
  private drawPopups(g: G) {
    for (const q of this.popups) {
      const s = q.size * (q.t < 0.12 ? 0.5 + q.t * 5 : 1);
      text(g, q.s, q.x, q.y - q.t * 34 - s / 2, s, q.color, { align: 'center', alpha: clamp((0.75 - q.t) * 4, 0, 0.8) });
    }
  }
  /** The name of the bell just caught, riding along with the ship. */
  private drawTag(g: G) {
    const { tag, player: p } = this;
    if (!tag || p.dead > 0) return;
    const age = this.time - tag.t;
    if (age > 1) return;
    const { color } = BELLS[tag.kind], size = 14, w = textWidth(tag.s, size) + 52;
    const x = clamp(p.x, w / 2 + 8, W - w / 2 - 8), y = p.y - 62 < 90 + this.safeTop ? p.y + 58 : p.y - 62;
    g.save();
    g.translate(x, y);
    const k = age < 0.1 ? 0.6 + age * 4 : 1;
    g.scale(k, k);
    g.globalAlpha = clamp((1 - age) * 5, 0, 1);
    g.fillStyle = 'rgba(16,9,40,0.82)';
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(-w / 2, -15, w, 30, 15);
    g.fill();
    g.stroke();
    g.translate(-w / 2 + 19, 0);
    bellIcon(g, tag.kind, 7, color, 2.2);
    text(g, tag.s, 17, -size / 2, size, C.white, { edge: 'none', weight: 1.15 });
    g.restore();
  }
  /** Rings that close in on a muzzle just before it fires. */
  private drawTells(g: G) {
    for (const e of this.enemies) {
      const left = this.canFire(e) ? DEFS[e.kind].tell?.(e) ?? 9 : 9;
      if (left > 0 && left < 0.45) chargeRing(g, e.x, e.y, DEFS[e.kind].r, left / 0.45);
    }
    const b = this.boss;
    if (b?.fighting) b.drawTells(g, this);
  }

  /** `t` and `rise` change in step, so their sum is still the climb time it started with. */
  private wasLow(o: Orb) {
    return o.t + o.rise > TUNING.groundShot.rise * 0.5;
  }
  /** Bomb craters: a hard ring racing out along the floor, then a scorch that scrolls away. */
  private drawScars(g: G) {
    for (const s of this.scars) {
      const fade = 1 - s.t / TUNING.bomb.scorch;
      g.save();
      g.translate(s.x, s.y);
      g.fillStyle = '#0a0420';
      g.globalAlpha = 0.5 * fade;
      g.fill(reg(9, 27, s.rot, 0.72));
      g.strokeStyle = C.mint;
      g.lineWidth = 1.4;
      g.globalAlpha = 0.4 * fade;
      g.stroke(reg(9, 19, s.rot, 0.72));
      if (s.t < 0.4) {
        const k = s.t / 0.4;
        g.scale(1, 0.72);
        g.globalAlpha = 1 - k;
        g.lineWidth = 5 - 4 * k;
        g.beginPath();
        g.arc(0, 0, 16 + 62 * (1 - (1 - k) ** 2), 0, TAU);
        g.stroke();
      }
      g.restore();
    }
  }
  /**
   * The main height cue. Everything that flies throws a soft shadow down and to
   * the right; the further the shadow, the higher the thing. Ground targets get
   * none, so they stay put.
   */
  private drawShadows(g: G) {
    const { shadowX, shadowY, shadowAlpha, bellLift } = TUNING.depth;
    const cast = (p: Path2D, r: number, x: number, y: number, lift = 1, size = 1, alpha = 1, rot = 0) => {
      g.save();
      g.translate(x + shadowX * lift, y + shadowY * lift);
      g.rotate(rot);
      g.globalAlpha = shadowAlpha * alpha;
      stamp(g, shade(p, r), 0, 0, size);
      g.restore();
    };
    for (const e of this.enemies) {
      const d = DEFS[e.kind];
      if (d.shade) cast(d.shade, 34, e.x, e.y, 1, 1, 1, d.spin?.(e) ?? 0);
    }
    for (const c of this.clouds) cast(CLOUD, 44, c.x, c.y, 1.15);
    for (const b of this.bells) {
      // Height follows the bounce: 0 as the bell comes back into reach, 1 at the top.
      const up = clamp((b.floor - b.y) / 95, 0, 1);
      cast(BELL_BODY, 24, b.x, b.y, 1 + up * bellLift.distance, 1.1 + up * bellLift.grow, 1 - up * bellLift.fade);
    }
    if (this.boss && this.boss.dying < 1.8) cast(BOSS_SHADE, 86, this.boss.x, this.boss.y, 2, this.boss.mini ? 0.75 : 1.15);
    if (this.player.dead <= 0) cast(shipShade(), 38, this.player.x, this.player.y, 1.1);
    for (const b of this.bombs) {
      const [x, y, size] = this.bombAt(b);
      g.save();
      g.globalAlpha = shadowAlpha * (0.7 + b.t * 0.6);
      stamp(g, shade(BOMB, 13), x + TUNING.bomb.shadowX * (1 - b.t), y + TUNING.bomb.shadowY * (1 - b.t), size);
      g.restore();
    }
    g.globalAlpha = 1;
  }
  /** Faceted crystals: upright and cool, so never mistaken for round, hot bullets. */
  private drawMedal(g: G, m: Medal) {
    if (m.y > this.H - 90 && !this.quiet && Math.sin(m.t * 26) < -0.4) return;
    const s = m.big ? 1.35 : 1, col = m.big ? C.lemon : C.cyan, turn = Math.cos(m.t * 5);
    g.save();
    g.translate(m.x, m.y);
    g.scale(s * (0.45 + 0.55 * Math.abs(turn)), s);
    g.lineJoin = 'round';
    g.strokeStyle = '#140c30';
    g.lineWidth = 5;
    g.stroke(GEM);
    g.fillStyle = mix(col, '#3a2f8a', 0.35);
    g.fill(GEM);
    g.fillStyle = '#ffffff';
    g.globalAlpha = 0.55;
    g.fill(GEM_FACE);
    g.globalAlpha = 1;
    g.strokeStyle = col;
    g.lineWidth = 1.8;
    g.stroke(GEM);
    g.restore();
  }
  /** A dark, bolted-down pad under each ground target: square corners mean "bomb me". */
  private drawPad(g: G, e: Enemy) {
    const r = DEFS[e.kind].r + 13, c = r * 0.32, k = TUNING.depth.groundScale;
    const p = poly(-r + c, -r, r - c, -r, r, -r + c, r, r - c, r - c, r, -r + c, r, -r, r - c, -r, -r + c);
    g.save();
    g.translate(e.x + 1.5, e.y + 2);
    g.scale(k, k);
    g.fillStyle = 'rgba(8,4,24,0.4)'; // tight contact shadow: it touches the floor
    g.fill(p);
    g.translate(-1.5 / k, -2 / k);
    g.fillStyle = 'rgba(16,9,40,0.62)';
    g.fill(p);
    g.strokeStyle = mix(DEFS[e.kind].color, SLATE, 0.35);
    g.globalAlpha = 0.5;
    g.lineWidth = 1.4;
    g.stroke(p);
    g.restore();
  }
  private drawEnemy(g: G, e: Enemy) {
    const d = DEFS[e.kind], { groundScale, groundMute } = TUNING.depth;
    g.save();
    g.translate(e.x, e.y);
    if (d.ground) g.scale(groundScale, groundScale);
    const s = Math.sin(e.sq * Math.PI) * 0.2, idle = Math.sin(e.t * 7) * 0.035;
    g.scale(1 + s + idle, 1 - s - idle);
    setFlash(e.flash > 0 ? 0.5 : 0);
    const wound = d.hp >= 4 ? woundOf(e.hp / d.hp) : 0;
    if (wound) setTint(HEAT, woundTint(wound, e.t), d.ground ? 0.8 : 1);
    else if (d.ground) setTint(SLATE, groundMute, 0.8);
    g.save();
    d.draw(g, e, this);
    g.restore();
    setTint('', 0);
    setFlash(0);
    if (wound) drawCracks(g, d.r, wound);
    g.restore();
  }
  private drawCloud(g: G, c: Cloud) {
    g.save();
    g.translate(c.x, c.y);
    const b = Math.sin(c.t * 3) * 0.05;
    g.scale(1 + b, 1 - b);
    neon(g, CLOUD, C.white, 3, '#8f86cf');
    inner(g, reg(6, 20), C.cyan, 0.45);
    // The tell-tale bell inside.
    g.translate(0, -2);
    face(g, 17, 'sleepy', c.t);
    g.restore();
  }
  private drawBellEntity(g: G, b: Bell) {
    g.save();
    g.translate(b.x, b.y);
    g.globalAlpha = this.ready(b) ? 0.3 : 0.12; // a bright halo means "hit me"
    g.fillStyle = BELLS[b.kind].color;
    g.beginPath();
    g.arc(0, 0, 33, 0, TAU);
    g.fill();
    g.globalAlpha = 1;
    const s = Math.sin(b.sq * Math.PI) * 0.28;
    g.scale(1.12 * (1 - s), 1.12 * (1 + s));
    drawBell(g, b.kind, b.t * 4);
    if (b.gift) {
      // Lost power: a turning dashed ring says "take me back".
      g.rotate(b.t * 1.5);
      g.strokeStyle = '#ffffff';
      g.lineWidth = 2.4;
      g.setLineDash([9, 8]);
      g.globalAlpha = b.gift < 2.5 ? 0.4 + 0.5 * Math.sin(b.t * 20) : 0.9;
      g.beginPath();
      g.arc(0, 0, 34, 0, TAU);
      g.stroke();
      g.restore();
      return;
    }
    // Small pip: the colour one more hit will bring.
    g.fillStyle = BELLS[(b.kind + 1) % BELLS.length].color;
    g.beginPath();
    g.arc(0, 30, 3.4, 0, TAU);
    g.fill();
    g.restore();
  }
  /** Where a falling bomb appears, and how big: it shrinks as it drops away from the ship. */
  private bombAt(b: Bomb): [x: number, y: number, size: number] {
    const { scaleFrom, scaleTo } = TUNING.bomb;
    return [lerp(b.x0, b.x, b.t), lerp(b.y0, b.y, b.t) - Math.sin(b.t * Math.PI) * 18, lerp(scaleFrom, scaleTo, b.t)];
  }
  private drawBombs(g: G) {
    for (const b of this.bombs) {
      const [x, y, size] = this.bombAt(b);
      g.save();
      g.translate(x, y);
      g.rotate(b.t * 9);
      g.scale(size * 1.15, size * 1.15);
      neon(g, BOMB, C.mint, 3);
      inner(g, reg(5, 5), C.white, 0.9);
      g.restore();
    }
  }
  private drawBits(g: G) {
    const cap = this.quiet ? 1 : 0.75 - 0.25 * this.busy;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (let i = 0; i < this.bits.n; i++) {
      const b = this.bits.items[i], k = b.life / b.max;
      g.strokeStyle = g.fillStyle = b.color;
      if (b.shape === 3) {
        g.globalAlpha = k * 0.6 * cap;
        g.lineWidth = 1.5 + 3 * k;
        g.beginPath();
        g.arc(b.x, b.y, b.size * (1.35 - k), 0, TAU);
        g.stroke();
      } else if (b.shape === 2) {
        g.globalAlpha = Math.min(1, k * 2) * cap;
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(b.x, b.y);
        g.lineTo(b.x - b.vx * 0.05, b.y - b.vy * 0.05);
        g.stroke();
      } else {
        g.globalAlpha = Math.min(1, k * 2.4) * cap;
        const s = b.size * (0.5 + k * 0.5), n = b.shape === 0 ? 3 : 4;
        g.beginPath();
        for (let j = 0; j < n; j++) {
          const a = b.rot + (j / n) * TAU;
          // Confetti flutters by flattening on one axis.
          g.lineTo(b.x + Math.cos(a) * s, b.y + Math.sin(a) * s * (b.shape === 4 ? Math.cos(b.rot * 2) : 1));
        }
        g.closePath();
        if (b.shape === 4) g.fill();
        g.lineWidth = 2;
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  }
  private drawLasers(g: G) {
    for (const l of this.lasers) {
      g.save();
      g.translate(l.x, l.y);
      g.rotate(l.ang);
      const len = this.H * 1.4;
      if (l.t < l.warn) {
        const k = l.t / l.warn;
        g.fillStyle = l.color;
        g.globalAlpha = 0.08 + 0.14 * k;
        g.fillRect(0, -l.w / 2, len, l.w);
        // A bar that widens to the beam's true width: when it is full, the beam fires.
        g.fillRect(0, (-l.w / 2) * k, len, l.w * k);
        g.globalAlpha = 0.5 + 0.5 * Math.sin(l.t * 30);
        g.strokeStyle = l.color;
        g.lineWidth = 2;
        g.setLineDash([14, 12]);
        g.lineDashOffset = -l.t * 160;
        g.beginPath();
        for (const y of [-l.w / 2, l.w / 2]) {
          g.moveTo(0, y);
          g.lineTo(len, y);
        }
        g.stroke();
      } else {
        const q = l.t - l.warn, k = Math.min(1, q * 14, (l.dur - q) * 9);
        for (const [f, a, c] of [[1.18, 0.35, '#1c0626'], [1, 0.9, l.color], [0.34, 1, '#ffffff']] as const) {
          g.globalAlpha = a;
          g.fillStyle = c;
          const h = l.w * f * k * (1 + Math.sin(q * 60) * 0.05);
          g.beginPath();
          g.arc(0, 0, h / 2, Math.PI / 2, -Math.PI / 2);
          g.lineTo(len, -h / 2);
          g.lineTo(len, h / 2);
          g.fill();
        }
      }
      g.restore();
    }
  }
}
