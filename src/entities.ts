import { audio } from './audio';
import { save, persist } from './storage';
import { bakeWalls } from './walls';
import type { Boss } from './bosses';
import { TUNING } from './config';
import { COURSE, tier, turning } from './course';
import {
  C, CONFETTI, RIM, SPR, TAU, THREAT, clamp, face, inner, lerp, mix, neon, palette, pick, poly, rand, reg, setCast, setFlash, setTint, shade, stamp,
  type G, type Palette,
} from './draw';
import { text, textWidth } from './font';
import { notice, placard } from './placard';
import { Grid } from './grid';
import { FOES, type Foe } from './foes';
import { addGate, blocked, drawGates, follow, updateGates, type Gate, type March } from './moves';
import { buzz } from './haptics';
import type { Input } from './input';
import { ladder, type Run } from './run';
import { Scenery } from './scenery';
import { FLOW, HEART, PINK, ROCKET, drawAura, drawGhostShip, drawHands, drawHeart, drawPiggy, drawRocket, drawSpirit } from './spirit';
import { wear } from './wear';
import { SHIP_SHADE, drawShip, drawWingman, wingSlot } from './ship';

export const W = 600;
/** Speed of the ground plane; ground targets and scenery ride on it. */
export const GROUND = 55;
/** Room kept clear along the bottom for a boss's health while it is on screen. */
export const BOSS_BAR = 76;
export const START_LIVES = 3;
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
  // Fixed upgrades: they bounce like bells but never change.
  { name: 'RAPID', color: C.tangerine, effect: 'RAPID FIRE' },
  { name: 'BLAST', color: C.lime, effect: 'BIG BOMBS' },
  { name: 'MAGNET', color: C.magenta, effect: 'HEART MAGNET' },
  { name: 'BACKFIRE', color: C.violet, effect: 'BACKFIRE' },
] as const;
/** Every power has this many levels; catching one more means overdrive. */
export const TOP = 3;
/** What each power does in overdrive. */
const OVERDRIVE = ['', 'TINY TARGET', 'SEVEN SHOTS', 'WINGMAN FANS', 'UNTOUCHABLE', 'NONSTOP FIRE', 'HUGE BOMBS', 'DOUBLE HEARTS', 'SHOTS ALL AROUND'];
/** Bells cycle through this many colours; kinds from here up are fixed upgrades. */
export const COLORS = 5;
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
  } else if (kind === 4) g.stroke(reg(6, s));
  else if (kind === 5) {
    for (const y of [-0.62, 0, 0.62]) {
      g.moveTo(-s * (y ? 0.45 : 0.9), y * s);
      g.lineTo(s * (y ? 0.55 : 0.95), y * s);
    }
  } else if (kind === 6) {
    g.stroke(reg(5, s * 0.5));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - Math.PI / 2;
      g.moveTo(Math.cos(a) * s * 0.85, Math.sin(a) * s * 0.85);
      g.lineTo(Math.cos(a) * s * 1.15, Math.sin(a) * s * 1.15);
    }
  } else if (kind === 8) {
    // One arrow ahead, and a bigger one behind.
    g.moveTo(-s * 0.4, -s * 0.72);
    g.lineTo(0, -s * 1.1);
    g.lineTo(s * 0.4, -s * 0.72);
    g.moveTo(0, -s * 0.55);
    g.lineTo(0, s * 1.05);
    g.moveTo(-s * 0.8, s * 0.3);
    g.lineTo(0, s * 1.1);
    g.lineTo(s * 0.8, s * 0.3);
  } else {
    g.moveTo(-s * 0.7, -s * 0.85);
    g.lineTo(-s * 0.7, s * 0.1);
    g.arc(0, s * 0.1, s * 0.7, Math.PI, 0, true);
    g.lineTo(s * 0.7, -s * 0.85);
    g.moveTo(-s * 1.05, -s * 0.4);
    g.lineTo(-s * 0.4, -s * 0.4);
    g.moveTo(s * 0.4, -s * 0.4);
    g.lineTo(s * 1.05, -s * 0.4);
  }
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
/** Upgrades are round-cornered badges with a white rim: clearly toys, clearly not bells. */
const BADGE = reg(8, 21, Math.PI / 8);
function drawBadge(g: G, kind: number, spin: number) {
  const { color } = BELLS[kind];
  g.save();
  g.rotate(Math.sin(spin) * 0.14);
  g.lineJoin = 'round';
  g.strokeStyle = '#140c30';
  g.lineWidth = 10;
  g.stroke(BADGE);
  g.fillStyle = mix(color, C.ink, 0.72);
  g.fill(BADGE);
  g.strokeStyle = C.white;
  g.lineWidth = 4;
  g.stroke(BADGE);
  g.strokeStyle = color;
  g.lineWidth = 2;
  g.stroke(reg(8, 16, Math.PI / 8));
  bellIcon(g, kind, 8, color, 2.8);
  g.restore();
}
export function drawBell(g: G, kind: number, spin: number) {
  if (kind >= COLORS) return drawBadge(g, kind, spin);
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
interface Shot { x: number; y: number; vx: number; vy: number; dmg: number; kind: 0 | 1 | 2 | 3 | 4 }
interface Orb { x: number; y: number; vx: number; vy: number; t: number; style: 0 | 1; sway: number; rise: number;
  /** Downward pull, for lobbed shots in side views. */
  fall: number;
  /** Already whooshed past the ship. */
  passed: boolean }
interface Bomb { x0: number; y0: number; x: number; y: number; t: number; dur: number; target: Enemy | null }
interface Bell { x: number; y: number; vx: number; vy: number; kind: number; hits: number; safe: number; floor: number; sq: number; t: number; gift: number;
  /** The ship is close: shots pass through and the colour stays put. */
  locked: boolean }
/** `fly` counts up once caught, as the heart sails to the Flow State meter. */
interface Heart { x: number; y: number; vx: number; vy: number; t: number; fly: number }
interface Scar { x: number; y: number; t: number; rot: number }
interface Cloud { x: number; y: number; vx: number; vy: number; t: number; s: number }
interface Bit { x: number; y: number; vx: number; vy: number; rot: number; vr: number; life: number; max: number; size: number; color: string; shape: 0 | 1 | 2 | 3 | 4 }
interface Popup { x: number; y: number; t: number; s: string; color: string; size: number }
interface Wave { x: number; y: number; r: number; max: number; color: string }
export interface Laser { x: number; y: number; ang: number; w: number; warn: number; dur: number; t: number; color: string }

export type Kind =
  | 'dart' | 'puff' | 'cube' | 'plane' | 'star' | 'mini' | 'rocket' | 'cater' | 'guard'
  | 'tank' | 'tile' | 'turret' | 'factory'
  // side-view stages
  | 'gull' | 'fish' | 'piggy' | 'brolly' | 'kite' | 'crab' | 'popper'
  // the later stages
  | 'jelly' | 'bee' | 'flake' | 'invader' | 'note'
  // one new face per stage: see foes.ts
  | Foe;

export interface Enemy {
  kind: Kind; x: number; y: number; vx: number; vy: number; hp: number; t: number;
  /** Meaning depends on the kind: side, index, heading, chosen height... */
  a: number; b: number; cd: number; flash: number; sq: number; seen: boolean;
  /** Health it arrived with. */
  max: number;
  /** Flying in formation: its route replaces its usual habits. */
  march?: March;
  /** Under a maestro's protection right now. */
  guarded: boolean;
  /** Part of the stage's own waves, so it counts in the end-of-stage tally. */
  wave: boolean;
}
export interface Def {
  r: number; hp: number; score: number; color: string; ground?: boolean;
  update(e: Enemy, dt: number, w: World): void;
  draw(g: G, e: Enemy, w: World): void;
  onDeath?(e: Enemy, w: World): void;
  /** False while it can neither be hit nor hurt you. */
  solid?(e: Enemy): boolean;
  /** Side view: height of its middle above the ground line. */
  stand?: number;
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
/** 12,500 rather than 12500: points are easier to read that way. */
export const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
const PUFF = puffPath(25), CLOUD = puffPath(34);

const tri = (t: number) => 4 * Math.abs((((t % 1) + 1) % 1) - 0.5) - 1;

export const DEFS: Record<Kind, Def> = {
  ...FOES,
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
  rocket: {
    r: 16, hp: 2, score: 200, color: C.red,
    shade: ROCKET,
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
      drawRocket(g, e.t);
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
          if (w.canFire(e)) w.ring(e.x, e.y, w.tier ? 6 : 4, e.t, 105);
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
    r: 38, hp: 8, score: 1200, color: C.tangerine, ground: true, stand: 25,
    update(e, _dt, w) {
      if (e.t > e.cd && (w.side ? e.x < W - 30 && e.x > 230 : e.y > 20 && e.y < w.H * 0.6)) {
        e.cd = e.t + 2.4;
        e.sq = 1;
        const kind: Kind = w.tier > 2 ? 'rocket' : 'cube';
        const m = w.spawn(kind, e.x + 27, e.y - 44);
        m.vy = 95;
        m.a = kind === 'rocket' ? -Math.PI / 2 : 0;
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
  },
  // -- side view: air --
  gull: {
    r: 17, hp: 1, score: 120, color: C.white,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.x -= 145 * dt;
      e.y = e.b + Math.sin(e.t * 2.8 + e.a) * 46;
      if (e.t > e.cd) {
        e.cd = 99;
        w.aim(e, 1);
      }
    },
    draw(g, e) {
      const f = Math.sin(e.t * 11) * 13;
      neon(g, poly(16, -2, 34, -9, 30, 4), C.blue, 2.2);
      neon(g, poly(-20, 2, -4, -10, 18, -3, 6, 10), C.white, 2.8);
      neon(g, poly(-4, -4, 12, -4, 16, -10 - f), C.cyan, 2.6);
      neon(g, poly(-19, 0, -31, 4, -18, 7), C.tangerine, 2);
      g.translate(-9, 0);
      face(g, 8, 'smile', e.t, -1);
    },
  },
  fish: {
    r: 19, hp: 1, score: 200, color: C.coral,
    update(e, dt, w) {
      if (e.t < 0.75) {
        // Ripples on the ground line mark the spot before it jumps.
        e.x -= w.scrollSpeed * dt;
        e.y = w.floor + 34;
        if (Math.random() < dt * 16) w.bit(e.x + rand(18, -18), w.floor, rand(30, -30), rand(-60, -130), C.cyan, 0.5, 5, 2);
        return;
      }
      if (!e.a) {
        e.a = 1;
        e.vx = -75;
        e.vy = -Math.sqrt(2 * 400 * e.b);
        w.burst(e.x, w.floor, C.cyan, 9, 190);
      }
      e.vy += 400 * dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.vy > 0 && e.y > w.floor + 20) {
        w.burst(e.x, w.floor, C.cyan, 6, 150);
        e.hp = 0;
      }
    },
    draw(g, e, w) {
      if (!e.a) {
        g.translate(0, w.floor - e.y);
        g.strokeStyle = THREAT.rim;
        g.lineWidth = 3;
        g.globalAlpha = 0.5 + 0.5 * Math.sin(e.t * 26);
        g.beginPath();
        g.ellipse(0, 0, 14 + e.t * 26, 5 + e.t * 6, 0, 0, TAU);
        g.stroke();
        return;
      }
      g.scale(-1, 1);
      g.rotate(Math.atan2(e.vy, 190));
      const f = Math.sin(e.t * 18) * 6;
      neon(g, poly(-15, 0, -33, -13 + f, -28, 0, -33, 13 + f), C.lemon, 2.6);
      neon(g, poly(-18, 0, -4, -14, 14, -12, 23, 0, 14, 12, -4, 14), C.coral, 3);
      neon(g, poly(-6, -13, 2, -23, 9, -12), C.lemon, 2.2);
      g.scale(-1, 1);
      g.translate(-9, 0);
      face(g, 10, 'wow', e.t, -1);
    },
  },
  piggy: {
    r: 27, hp: 5, score: 350, color: PINK,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.x -= (e.x > e.a ? 85 : 32) * dt;
      e.y = e.b + Math.sin(e.t * 1.3) * 30;
      if (e.t > e.cd) {
        e.cd = e.t + 2.2;
        e.sq = 1;
        w.aim(e, w.tier > 2 ? 3 : 1, 0.28);
      }
    },
    draw(g, e) {
      g.rotate(Math.sin(e.t * 1.3 + 1) * 0.07);
      drawPiggy(g, e.t);
    },
    onDeath(e, w) {
      for (let i = 0; i < 12; i++) w.bit(e.x, e.y, rand(170, -170), rand(60, -260), C.lemon, 0.6, 7, 2);
    },
  },
  brolly: {
    r: 20, hp: 2, score: 220, color: C.magenta,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.x += (-34 + Math.cos(e.t * 1.8 + e.a) * 95) * dt;
      e.y += 74 * dt;
      if (e.t > e.cd) {
        e.cd = 99;
        w.aim(e, 2, 0.34);
      }
      if (e.y > w.floor - 26) {
        w.burst(e.x, e.y, C.magenta, 6, 120);
        e.hp = 0;
      }
    },
    draw(g, e) {
      g.rotate(-Math.sin(e.t * 1.8 + e.a) * 0.3);
      g.strokeStyle = C.lemon;
      g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(0, -8);
      g.lineTo(0, 22);
      g.arc(-4, 22, 4, 0, Math.PI);
      g.stroke();
      neon(g, poly(-28, 0, -20, -17, 0, -26, 20, -17, 28, 0, 14, -5, 0, 1, -14, -5), C.magenta, 3);
      g.translate(0, 9);
      neon(g, reg(6, 11), C.white, 2.2);
      face(g, 9, 'smile', e.t);
    },
  },
  kite: {
    r: 20, hp: 2, score: 200, color: C.lime,
    update(e, dt, w) {
      const y = e.y;
      e.x -= 125 * dt;
      e.y = clamp(e.b + Math.sin(e.t * 1.9 + e.a) * 150, 100 + w.safeTop, w.floor - 60);
      e.vy = (e.y - y) / dt;
    },
    draw(g, e) {
      g.strokeStyle = C.lemon;
      g.lineWidth = 2.2;
      g.beginPath();
      for (let i = 0; i < 9; i++) g.lineTo(18 + i * 7, Math.sin(e.t * 9 - i * 0.8) * (2 + i));
      g.stroke();
      g.rotate(clamp(-e.vy * 0.0016, -0.6, 0.6));
      neon(g, poly(-26, 0, -2, -19, 22, 0, -2, 19), C.lime, 3);
      inner(g, poly(-26, 0, 22, 0, -2, 0, -2, -19, -2, 19), C.white, 0.5);
      g.translate(-4, 0);
      face(g, 11, 'grin', e.t, -1);
    },
  },
  // -- side view: ground --
  crab: {
    r: 24, hp: 2, score: 250, color: C.mint, ground: true, stand: 19,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.x += e.vx * dt;
      if (e.t > e.cd) {
        e.cd = e.t + 2.7;
        e.sq = 1;
        w.aim({ x: e.x, y: e.y - 16 }, 1);
      }
    },
    draw(g, e) {
      const step = Math.sin(e.t * 12) * 4;
      for (const k of [-1, 1]) {
        neon(g, poly(k * 12, 6, k * 26, 12 + k * step, k * 24, 19, k * 10, 13), C.violet, 2.2);
        neon(g, poly(k * 18, -6, k * 33, -20 + step, k * 25, -27, k * 23, -17, k * 14, -11), C.lemon, 2.4);
      }
      neon(g, poly(-24, 6, -16, -13, 16, -13, 24, 6, 15, 16, -15, 16), C.mint, 3);
      face(g, 14, 'cross', e.t, -1);
    },
  },
  popper: {
    r: 24, hp: 4, score: 350, color: C.lemon, ground: true, stand: 20,
    tell: (e) => e.cd - e.t,
    update(e, _dt, w) {
      if (e.t > e.cd) {
        e.cd = e.t + 2.3;
        e.sq = 1;
        const n = w.tier > 2 ? 4 : 3;
        if (w.canFire(e)) for (let i = 0; i < n; i++) w.fire(e.x - 9, e.y - 24, -1.65 - i * 0.36, 125);
      }
    },
    draw(g, e) {
      g.save();
      g.rotate(-0.42);
      neon(g, poly(-11, -4, 11, -4, 15, -33, -15, -33), C.lemon, 3);
      inner(g, poly(-13, -20, 13, -20), C.white, 0.6);
      g.restore();
      neon(g, poly(-24, 20, -18, -2, 18, -2, 24, 20), C.magenta, 3);
      g.translate(0, 9);
      face(g, 12, 'wow', e.t, -1);
    },
  },
  // -- stages 6 to 10 --
  jelly: {
    r: 21, hp: 3, score: 250, color: C.magenta,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      // Swims in pulses: a kick upward, then a slow sink.
      const k = (e.t * 0.8 + e.a) % 1;
      e.x -= 58 * dt;
      e.y = clamp(e.y + (k < 0.3 ? -190 : 72) * dt, 95 + w.safeTop, w.floor - 40);
      if (e.t > e.cd) {
        e.cd = e.t + 2.5;
        e.sq = 1;
        if (w.canFire(e)) w.ring(e.x, e.y, 6, e.t, 112);
      }
    },
    draw(g, e) {
      const k = (e.t * 0.8 + e.a) % 1, p = k < 0.3 ? 1 - k * 2 : 0.4 + (k - 0.3) * 0.86;
      g.strokeStyle = C.violet;
      g.lineWidth = 3;
      g.lineCap = 'round';
      for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.moveTo(i * 7, 4);
        g.quadraticCurveTo(i * 7 + Math.sin(e.t * 6 + i) * 6, 16, i * 8, 24 + p * 10);
        g.stroke();
      }
      neon(g, poly(-24, 6, -20, -12, -8, -23, 8, -23, 20, -12, 24, 6, 12, 2, 0, 8, -12, 2), C.magenta, 3);
      g.translate(-3, -7);
      face(g, 13, 'sleepy', e.t, -1);
    },
  },
  bee: {
    r: 18, hp: 2, score: 220, color: C.lemon,
    shade: reg(8, 20),
    update(e, dt, w) {
      if (e.a === 0) {
        // Hover and line up...
        e.y += (e.b - e.y) * Math.min(1, dt * 2.4);
        e.x = clamp(e.x + (clamp(w.player.x - e.x, -90, 90) + Math.sin(e.t * 9) * 60) * dt, 24, W - 24);
        if (e.t > e.cd - 0.5) e.a = 1;
      } else if (e.a === 1) {
        // ...stop and wind up (the warning)...
        e.y -= 34 * dt;
        if (e.t > e.cd) {
          const a = Math.atan2(Math.max(120, w.player.y - e.y), w.player.x - e.x);
          e.a = 2;
          e.vx = Math.cos(a) * 400 * lerp(1, w.speedMul, 0.5);
          e.vy = Math.sin(a) * 400 * lerp(1, w.speedMul, 0.5);
        }
      } else {
        // ...then dive in a straight line.
        e.x += e.vx * dt;
        e.y += e.vy * dt;
      }
    },
    tell: (e) => (e.a === 1 ? e.cd - e.t : 9),
    draw(g, e) {
      const f = Math.sin(e.t * 60) * 0.3;
      if (e.a === 2) g.rotate(Math.atan2(e.vy, e.vx) - Math.PI / 2);
      for (const k of [-1, 1]) {
        g.save();
        g.scale(k, 1);
        g.rotate(f - 0.2);
        neon(g, poly(8, -6, 32, -18, 34, -4), C.cyan, 2.2);
        g.restore();
      }
      neon(g, poly(-4, 16, 0, 27, 4, 16), C.white, 2);
      neon(g, reg(8, 19), C.lemon, 3);
      g.fillStyle = '#3a1f52';
      g.fillRect(-15, 5, 30, 5);
      g.translate(0, -5);
      face(g, 12, e.a ? 'cross' : 'smile', e.t);
    },
  },
  flake: {
    r: 24, hp: 4, score: 320, color: C.cyan,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.x -= (e.x > e.a ? 95 : 26) * dt;
      e.y = e.b + Math.sin(e.t * 0.9) * 44;
      if (e.t > e.cd) {
        e.cd = e.t + 2.1;
        e.sq = 1;
        // Six arms, so six shots, always along the arms.
        if (w.canFire(e)) w.ring(e.x, e.y, 6, e.t * 0.7, 128);
      }
    },
    draw(g, e) {
      g.save();
      g.rotate(e.t * 0.7);
      for (let i = 0; i < 6; i++) {
        g.save();
        g.rotate((i / 6) * TAU);
        neon(g, poly(10, -4, 28, -3, 28, 3, 10, 4), C.white, 2.2);
        neon(g, poly(20, -9, 24, 0, 20, 9, 17, 0), C.cyan, 1.8);
        g.restore();
      }
      neon(g, reg(6, 16), C.cyan, 3);
      g.restore();
      face(g, 13, 'cross', e.t, -1);
    },
  },
  invader: {
    r: 18, hp: 2, score: 160, color: C.mint,
    shade: poly(-18, -14, 18, -14, 18, 14, -18, 14),
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      // The whole block shares one clock, so it marches in step: across, down, back.
      const step = Math.floor(e.t * 3.2) / 3.2;
      e.x = clamp(e.b + Math.sin(step * 0.85) * 95, 20, W - 20);
      e.y += (e.y < 60 ? 90 : 40) * dt;
      if (e.t > e.cd) {
        e.cd = e.t + rand(4.6, 3);
        if (w.canFire(e)) w.fire(e.x, e.y + 14, Math.PI / 2, 178);
      }
    },
    draw(g, e) {
      const up = Math.floor(e.t * 3.2) % 2;
      for (const k of [-1, 1]) {
        neon(g, poly(k * 6, 10, k * 14, 10, k * (up ? 18 : 10), 20, k * (up ? 12 : 4), 20), C.mint, 2);
        neon(g, poly(k * 6, -12, k * 12, -22, k * 15, -20, k * 10, -11), C.mint, 2);
      }
      neon(g, poly(-20, -4, -12, -13, 12, -13, 20, -4, 20, 6, 12, 12, -12, 12, -20, 6), C.mint, 3);
      face(g, 13, 'grin', e.t);
    },
  },
  note: {
    r: 19, hp: 3, score: 280, color: C.tangerine,
    tell: (e) => (e.vy < 3 ? e.cd - e.t : 9),
    update(e, dt, w) {
      // Slides in, plays three quick notes at you, then rides the melody out.
      const playing = e.vy < 3 || e.vy === 90;
      if (e.vy === 90) e.vy = 0;
      e.x -= (playing ? (e.x > e.a ? 210 : 8) : 230) * dt;
      e.y = e.b + Math.sin(e.t * (playing ? 2 : 5)) * (playing ? 14 : 42);
      if (playing && e.t > e.cd) {
        e.cd = e.t + (++e.vy < 3 ? 0.24 : 99);
        e.sq = 1;
        w.aim(e, 1, 0, 185);
      }
    },
    draw(g, e) {
      g.rotate(Math.sin(e.t * 6) * 0.12);
      neon(g, poly(10, 6, 15, 6, 15, -34, 10, -34), C.lemon, 2.4);
      neon(g, poly(15, -34, 32, -24, 29, -10, 15, -20), C.lemon, 2.4);
      const head = new Path2D();
      head.ellipse(0, 6, 19, 15, -0.3, 0, TAU);
      neon(g, head, C.tangerine, 3);
      g.translate(-3, 6);
      face(g, 12, 'grin', e.t, -1);
    },
  },
};

// --- player ------------------------------------------------------------------
/** What a new game on each stage hands you; harder stages start better armed. */
const loadout = (stage: number) => {
  const n = tier(stage);
  return { speed: n ? 1 : 0, spread: Math.min(2, Math.ceil(n / 2)), options: n > 4 ? 1 : 0, shield: 0, charms: [n > 4 ? 1 : 0, 0, 0, 0] };
};
/** Damage that lands on something straight ahead, per beat of the basic cannon. */
const gunPower = (p: { spread: number; options: number; charms: number[]; ghost?: boolean }) =>
  (p.ghost ? 2 : 1) * ([1, 1.5, 1.65, 1.85][p.spread] + p.options * 0.45) * (TUNING.charms.rapid[0] / TUNING.charms.rapid[p.charms[0]]);
/** What guns in overdrive add on top: spread, wingmen and rapid fire. */
const surge = (over: number[]) => 1 + [2, 3, 5].filter((k) => over[k] > 0).length * TUNING.match.overdrive;

export class Player {
  x = W / 2; y = 0; tx = W / 2; ty = 0; tilt = 0; sq = 0;
  speed = 0; spread = 0; options = 0; shield = 0;
  /** Levels of the four fixed upgrades: rapid fire, big bombs, heart magnet, backfire. */
  charms = [0, 0, 0, 0];
  /** Seconds of Flow State left: nothing can hurt you, and whatever you touch pops. */
  flow = 0;
  /** A ghost flies hand in hand with you until you lose a ship. */
  ghost = false;
  /** 0-1 as it fades in, the side it is on, and how far round it has swung (-1 to 1). */
  ghostIn = 0; ghostSide = 1; swing = 1;
  /** Flying sideways: nose to the right. */
  side = false;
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
  /** Seconds of overdrive left for each kind of power. */
  over = Array<number>(BELLS.length).fill(0);
  /** Radius of the hitbox. */
  get core() {
    return this.over[1] > 0 ? 2.5 : 5;
  }
  /** Current level of a power, by bell kind (1-8). Shields count hits left. */
  level(kind: number) {
    return kind === 1 ? this.speed : kind === 2 ? this.spread : kind === 3 ? this.options : kind === 4 ? this.shield : this.charms[kind - COLORS];
  }
  raise(kind: number) {
    if (kind === 1) this.speed++;
    else if (kind === 2) this.spread++;
    else if (kind === 3) this.options++;
    else if (kind === 4) this.shield = TOP;
    else this.charms[kind - COLORS]++;
    return this.level(kind);
  }

  /** Centre of the hitbox, a little behind the nose. */
  get cx() {
    return this.x - (this.side ? 9 : 0);
  }
  get cy() {
    return this.y + (this.side ? 0 : 9);
  }
  /** Turns an offset drawn for a ship pointing up into one for the current heading. */
  private turn(ox: number, oy: number): [number, number] {
    return this.side ? [this.x - oy, this.y + ox] : [this.x + ox, this.y + oy];
  }
  /** Where the ghost flies, as an offset from a ship pointing up. */
  private get beside(): [number, number] {
    return [this.swing * TUNING.ghost.reach, (1 - Math.abs(this.swing)) * 48];
  }
  /** It swings round behind you when there is no room on its side. */
  private lead(dt: number, at: number, lo: number, hi: number) {
    const reach = TUNING.ghost.reach - 12;
    if (this.ghostSide > 0 && at + reach > hi) this.ghostSide = -1;
    else if (this.ghostSide < 0 && at - reach < lo) this.ghostSide = 1;
    this.swing += (this.ghostSide - this.swing) * Math.min(1, dt * 7);
    this.ghostIn = Math.min(1, this.ghostIn + dt * 1.6);
  }
  reset(w: World) {
    const { H } = w, side = w.side, mid = (w.floor + w.safeTop) / 2;
    Object.assign(this, side ? { x: -50, y: mid, tx: 130, ty: mid } : { x: W / 2, y: H + 50, tx: W / 2, ty: H - 130 });
    Object.assign(this, { side, tilt: 0, sq: 0,  inv: 2.6, dead: 0, cd: 0.4, bombCd: 0.4 });
  }

  update(dt: number, w: World, input: Input) {
    this.inv = Math.max(0, this.inv - dt);
    this.sq = Math.max(0, this.sq - dt * 5);
    if (this.flow > 0 && (this.flow -= dt) <= 0) {
      this.flow = 0;
      this.inv = Math.max(this.inv, 0.9); // a moment to get clear
      audio.flowEnd();
    }
    for (let i = 1; i < this.over.length; i++) {
      if (this.over[i] <= 0) continue;
      this.over[i] -= dt;
      if (this.over[i] <= 0) audio.overEnd();
    }
    const [ax, ay] = input.axis(), [mx, my] = input.drag();
    if (this.dead > 0) {
      this.dead -= dt;
      if (this.dead <= 0) {
        this.reset(w);
        w.back();
      }
      return;
    }
    const top = 60 + w.safeTop, bottom = w.side ? w.floor - 40 : w.H - 34 - w.safeBottom - BOSS_BAR * w.sill;
    const v = 310 + this.speed * 70 + (this.over[1] > 0 ? 90 : 0);
    const px = this.x, py = this.y;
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
    this.tilt += (clamp((w.side ? this.y - py : this.x - px) / dt / 330, -1, 1) - this.tilt) * Math.min(1, dt * 12);

    if (this.ghost) this.lead(dt, w.side ? this.y : this.x, w.side ? top : 26, w.side ? bottom : W - 26);

    // Bomb sight: a generous magnet pulls it to nearby ground targets.
    const rx = w.side ? Math.min(W - 30, this.x + 120) : this.x, ry = w.side ? w.floor : Math.max(40, this.y - BOMB_REACH);
    let best = w.side ? 150 : 95;
    const held = this.lock;
    this.lock = null;
    for (const e of w.enemies) {
      if (!DEFS[e.kind].ground || e.hp <= 0 || (w.side ? e.x > W - 10 : e.y < 10)) continue;
      const q = w.side ? Math.abs(e.x - rx) : Math.hypot(e.x - rx, (e.y - ry) * 0.75);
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
    if (input.takeFlow()) w.enterFlow();
    if (input.fire && this.cd <= 0) {
      input.shotFired();
      this.shoot(w);
    }
    // Auto-bomb waits for a target, so a falling bomb always means something.
    if ((input.bomb || (input.autoBomb && this.lock)) && this.bombCd <= 0) {
      this.bombCd = 0.34;
      input.bombFired();
      w.bombs.push({ x0: this.x, y0: this.y - 12, x: this.aimX, y: this.aimY, t: 0, dur: w.side ? 0.32 + (w.floor - this.y) / 1500 : 0.46, target: this.lock });
      if (this.ghost) {
        const [ox, oy] = this.turn(...this.beside), shift = w.side ? 70 : ox - this.x;
        w.bombs.push({ x0: ox, y0: oy - 12, x: this.aimX + shift, y: this.aimY, t: 0, dur: 0.52, target: null });
      }
      this.sq = 0.7;
      audio.lob();
    }
  }

  private shoot(w: World) {
    const { over } = this;
    this.cd = over[5] > 0 ? TUNING.overdrive.rapid : TUNING.charms.rapid[this.charms[0]];
    this.sq = Math.max(this.sq, 0.35);
    const { x, y } = this, V = 860, heading = this.side ? Math.PI / 2 : 0;
    // The ghost fires everything you do, mirrored. Its shots never change a bell.
    const [bx, by] = this.beside;
    const add = (ox: number, ang: number, dmg: number, kind: 0 | 1 | 2 | 4, oy = -26) => {
      const [sx, sy] = this.turn(ox, oy);
      w.shoot(sx, sy, heading + ang, V, dmg, kind);
      if (this.ghost) w.shoot(...this.turn(bx - ox, by + oy), heading - ang, V, dmg, kind === 2 ? 2 : 3);
    };
    if (this.spread === 0) add(0, 0, 1, 0);
    else if (this.spread === 1) { add(-9, 0, 0.75, 0); add(9, 0, 0.75, 0); }
    else {
      add(0, 0, 1, 0);
      for (const k of [-1, 1]) add(k * 10, k * 0.17, 0.5, 1);
      if (this.spread > 2) for (const k of [-1, 1]) add(k * 15, k * 0.34, 0.45, 1);
      if (over[2] > 0) for (const k of [-1, 1]) {
        add(k * 18, k * 0.52, 0.6, 1);
        add(k * 6, 0, 0.6, 0);
      }
    }
    // Backfire: the same again, out of the tail. It never changes a bell.
    const back = this.charms[3];
    for (let i = 0; i < back; i++) {
      const k = i - (back - 1) / 2;
      add(k * 15, Math.PI - k * 0.2, TUNING.charms.backfire, 4, 24);
    }
    if (over[8] > 0) for (let i = 1; i < 6; i++) for (const k of [-1, 1]) add(k * 12, k * i * 0.52, 0.6, 4, 0);
    this.alt ^= 1;
    for (let i = 0; i < this.options; i++) {
      const [ox, oy] = wingSlot(i, w.time, this.options);
      add(ox, 0, 0.45, 2, oy - 10);
      if (over[3] > 0) for (const k of [-1, 1]) add(ox, k * 0.24, 0.45, 2, oy - 10);
    }
    if (this.alt && this.side) w.grid.push(x + 60, y, 3.2, 0, 60);
    else if (this.alt) w.grid.push(x, y - 60, 0, -3.2, 60);
    audio.shot();
  }

  private drawPartner(g: G, w: World) {
    const [bx, by] = this.beside, [x, y] = this.turn(bx, by), side = Math.sign(this.swing) || 1;
    g.save();
    g.globalAlpha = this.ghostIn;
    for (let i = 0; i < this.options; i++) {
      const [ox, oy] = wingSlot(i, w.time, this.options);
      g.save();
      g.globalAlpha *= 0.5;
      g.translate(...this.turn(bx - ox, by + oy));
      if (this.side) g.rotate(Math.PI / 2);
      drawWingman(g);
      g.restore();
    }
    g.save();
    g.translate(x, y);
    drawGhostShip(g, w.time, this.tilt, this.sq, this.speed, this.spread, this.side, TUNING.outline.ship - 2);
    g.restore();
    // Hand in hand, except while it is swinging past.
    if (Math.abs(this.swing) > 0.55) drawHands(g, ...this.turn(side * 25, 8), ...this.turn(bx - side * 25, by + 8), w.time);
    g.restore();
  }
  /** Bomb sight, lying on the ground plane ahead of the ship. */
  drawReticle(g: G, w: World) {
    if (this.dead > 0) return;
    if (this.lock) {
      // A dotted line from ship to target: bombs are going there, whatever the guns are doing.
      const dx = this.aimX - this.x, dy = this.aimY - this.y, d = Math.hypot(dx, dy), a = 34 / d, b = 1 - 46 / d;
      if (b > a) {
        g.save();
        g.setLineDash([3, 13]);
        g.lineDashOffset = -w.time * 60;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(this.x + dx * a, this.y + dy * a);
        g.lineTo(this.x + dx * b, this.y + dy * b);
        for (const [col, lw, q] of [['#140c30', 8, 0.55], [C.lemon, 4, 0.85]] as const) {
          g.strokeStyle = col;
          g.lineWidth = lw;
          g.globalAlpha = q;
          g.stroke();
        }
        g.restore();
      }
    }
    const lock = this.lock !== null, snap = lock ? Math.max(0, 1 - this.lockT * 5) : 0;
    const r = (lock ? Math.max(33, DEFS[this.lock!.kind].r + 15) : 19) * (1 + Math.sin(w.time * (lock ? 12 : 5)) * 0.06 + snap * 0.9);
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
    if (lock) {
      // Four teeth point in at it, so the shape alone says "this one".
      for (const [x, y] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        const a = r * 1.22, b = r * 0.94;
        p.moveTo(x * a + y * 7, y * a + x * 7);
        p.lineTo(x * b, y * b);
        p.lineTo(x * a - y * 7, y * a - x * 7);
      }
      // A soft pool of light under it, then dark, gold and white, each inside the last.
      g.fillStyle = C.lemon;
      g.globalAlpha = 0.2 + snap * 0.4;
      g.fillRect(-r, -r, r * 2, r * 2);
      for (const [col, lw, a] of [[C.lemon, 19, 0.22], ['#140c30', 13, 0.95], [C.lemon, 7.4, 1], ['#fffbe0', 2.2, 1]] as const) {
        g.strokeStyle = col;
        g.globalAlpha = a;
        g.lineWidth = lw;
        g.stroke(p);
      }
      g.restore();
      return;
    }
    g.strokeStyle = '#140c30';
    g.globalAlpha = 0.5;
    g.lineWidth = 6.5;
    g.stroke(p);
    g.strokeStyle = C.mint;
    g.globalAlpha = 0.8;
    g.lineWidth = 2.4;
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
    g.translate(this.cx, this.cy);
    if (this.over[1] > 0) g.scale(0.6, 0.6);
    g.fillStyle = '#0d0726';
    g.fill(reg(4, 11));
    g.scale(s / 7, s / 7);
    g.fillStyle = '#35e6ff';
    g.fill(reg(4, 7.5));
    g.fillStyle = '#ffffff';
    g.fill(reg(4, 4));
    g.restore();
  }

  /** Nothing can touch you for the moment: a ring that closes in as the time runs out. */
  private drawSafe(g: G, time: number) {
    const left = Math.min(1, this.inv / 1.5), p = new Path2D(), r = 34 + left * 12;
    for (let i = 0; i < 6; i++) {
      const a = time * 2.4 + (i / 6) * TAU;
      p.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      p.arc(0, 0, r, a, a + (TAU / 6) * 0.64);
    }
    g.save();
    g.globalAlpha = 0.16 * left;
    g.fillStyle = C.cyan;
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.fill();
    g.lineCap = 'round';
    for (const [col, lw, a] of [['#0d0524', 7, 0.6], [C.cyan, 3.4, 1]] as const) {
      g.globalAlpha = a * Math.min(1, this.inv * 5);
      g.strokeStyle = col;
      g.lineWidth = lw;
      g.stroke(p);
    }
    g.restore();
  }

  draw(g: G, w: World) {
    if (this.dead > 0) return;
    if (this.flow > 0) {
      g.save();
      g.translate(this.cx, this.cy);
      drawAura(g, w.time, this.flow / TUNING.flow.time, TUNING.flow.reach);
      g.restore();
    }
    if (this.ghost) this.drawPartner(g, w);
    for (let i = 0; i < this.options; i++) {
      const [ox, oy] = wingSlot(i, w.time, this.options);
      g.save();
      g.translate(...this.turn(ox, oy));
      if (this.side) g.rotate(Math.PI / 2);
      for (const edge of [TUNING.outline.ship - 2, 0]) {
        setCast(edge);
        drawWingman(g);
      }
      g.restore();
    }
    g.save();
    g.translate(this.x, this.y);
    // The ship itself never fades: the moment after a hit is when you most need to see it.
    if (this.inv > 0) this.drawSafe(g, w.time);
    for (const [edge, col] of [[TUNING.outline.ship + TUNING.rim, RIM], [TUNING.outline.ship, undefined], [0, undefined]] as const) {
      setCast(edge, col);
      drawShip(g, w.time, this.tilt, this.sq, this.speed, this.spread, this.side);
    }
    g.globalAlpha = 1;
    // Any overdrive wraps the ship in gold, and an unbreakable shield is solid gold.
    const hot = Math.max(...this.over);
    if (hot > 0 && (hot > 2 || Math.sin(w.time * 24) > 0)) {
      g.save();
      g.rotate(-w.time * 1.6);
      const solid = this.over[4] > 0;
      neon(g, reg(8, solid ? 46 : 38), C.lemon, solid ? 5 : 2, solid ? 'rgba(255,225,90,0.22)' : null);
      g.restore();
    }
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
  /** The mid-boss is out of the way, one way or another. */
  midDown(): void;
}

export class World {
  H = 800;
  safeTop = 0;
  safeBottom = 0;
  /** How far the ship's floor has risen to make room for a boss's health bar (0-1). */
  sill = 0;
  time = 0;
  stage = 0;
  loop = 0;
  pal: Palette = palette(0, 0);
  readonly grid = new Grid();
  readonly player = new Player();
  readonly shots = new Pool<Shot>(360, () => ({ x: 0, y: 0, vx: 0, vy: 0, dmg: 1, kind: 0 }));
  readonly orbs = new Pool<Orb>(420, () => ({ x: 0, y: 0, vx: 0, vy: 0, t: 0, style: 0, sway: 0, rise: 0, fall: 0, passed: false }));
  readonly bits = new Pool<Bit>(520, () => ({ x: 0, y: 0, vx: 0, vy: 0, rot: 0, vr: 0, life: 0, max: 1, size: 4, color: '', shape: 0 }));
  enemies: Enemy[] = [];
  clouds: Cloud[] = [];
  bells: Bell[] = [];
  bombs: Bomb[] = [];
  popups: Popup[] = [];
  waves: Wave[] = [];
  lasers: Laser[] = [];
  /** How dark it has gone, waiting for a boss (0-1). */
  dread = 0;
  boss: Boss | null = null;
  score = 0;
  lives = START_LIVES;
  kills = 0;
  multTimer = 0;
  /** Bells juggled or caught since one was last dropped. */
  chain = 0;
  hearts: Heart[] = [];
  scars: Scar[] = [];
  /** Hearts caught this run, and where on screen the Flow State meter sits. */
  heartCount = 0;
  meter = { x: 60, y: 740 };
  /** Fades from 1 as a heart lands in the meter. */
  fed = 0;
  /** A heart has just been caught: 1, fading to 0. */
  private caught = 0;
  /** This stage's wave enemies: how many came, and how many were defeated. */
  waveSize = 0;
  waveDown = 0;
  /** Flow State charge, 0-1. */
  charge = 0;
  /** The meter has just filled. */
  private flowDue = false;
  /** Seconds since the first Flow State ever was announced, or -1 when there is nothing to explain. */
  lesson = -1;
  private flowTick = 0;
  /** When the Flow State last began, for its paper frame to snap in. */
  flowIn = -9;
  /** A ghost partner waiting to be collected. */
  spirit: { x: number; y: number; t: number } | null = null;
  /** Score when this stage began; everything since counts toward its stars. */
  private scoreFrom = 0;
  /** Points this stage from bells and overdrives, and stars already earned. */
  bellPoints = 0;
  stars = 0;
  /** Powers caught at full level this stage: each pays more than the last. */
  private maxed = 0;
  /** Big announcements, shown one at a time. */
  banners: { title: string; sub: string; color: string; t: number }[] = [];
  /** Walls with a gap to fly through. */
  gates: Gate[] = [];
  /** Crouton has said hello on this flight. */
  private petted = false;
  /** The latest burst of points, for the counter in the corner. */
  scored = { n: 0, t: 9 };
  /** Fades from 1 after losing a ship: the red edge around the screen. */
  hit = 0;
  shipsLost = 0;
  /** Counts single aimed shots, to turn some into fans. */
  private singles = 0;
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
  /** This stage is flown sideways. */
  side = false;
  /** Which palette and scenery this stage wears. */
  look = 0;
  /** Units at the bottom kept clear for on-screen buttons. */
  dock = 0;
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(private hooks: WorldHooks) {
    this.setHeight(800);
  }

  /** The ground line in a side view. */
  get floor() {
    return this.H - this.safeBottom - Math.max(TUNING.side.ground, this.dock);
  }
  get scrollSpeed() {
    return (this.side ? TUNING.side.speed : GROUND) * this.scrollMul;
  }
  /** Turns a 0-600 lane into a height, for things that enter from the right. */
  lane(across: number) {
    const top = 110 + this.safeTop;
    return top + (across / W) * (this.floor - 70 - top);
  }
  setHeight(H: number) {
    const dy = H - this.H;
    this.H = H;
    this.grid.resize(W, H);
    if (this.player.y <= H + 60) {
      this.player.y += dy;
      this.player.ty += dy;
    }
  }
  /** Starting past stage 1 comes with a few power-ups, so late starts are fair. */
  newGame(stage: number, checkpoint = false) {
    this.score = 0;
    this.lives = START_LIVES;
    this.lifeStep = 0;
    this.nextLife = TUNING.extends.at[0];
    this.heartCount = this.charge = 0;
    this.lesson = -1;
    this.flowDue = false;
    this.player.ghost = false;
    const kit = loadout(stage);
    if (checkpoint) Object.assign(kit, { speed: 1, spread: Math.max(1, kit.spread) });
    Object.assign(this.player, kit);
  }
  /**
   * How hard the guns hit, as a multiple of what a fresh ship has on this stage.
   */
  get firepower() {
    return gunPower(this.player) / gunPower(loadout(this.stage));
  }
  /** How much of a shot a boss shrugs off, so a loaded ship still gets a proper fight. */
  get toughness() {
    const k = this.firepower * surge(this.player.over);
    return k ** (k > 1 ? TUNING.match.bosses : TUNING.match.mercy);
  }
  /** The game as it stands, to come back to. */
  snapshot(checkpoint: boolean): Run {
    const { speed, spread, options, shield, charms, ghost } = this.player, { stage, loop, lives, score } = this;
    return { stage, loop, checkpoint, lives: Math.max(1, lives), score, points: this.stagePoints, lost: this.shipsLost > 0, speed, spread, options, shield, charms: [...charms], ghost: ghost || !!this.spirit, charge: this.charge };
  }
  /** Picks up a game left earlier; `rejoin` finishes the job once its stage has begun. */
  restore(run: Run) {
    this.newGame(run.stage);
    const { speed, spread, options, shield, charms, ghost } = run, { step, next } = ladder(run.score);
    Object.assign(this.player, { speed, spread, options, shield, charms: [...charms], ghost, ghostIn: 0 });
    Object.assign(this, { score: run.score, lives: run.lives, charge: run.charge, lifeStep: step, nextLife: next });
  }
  rejoin({ points, lost }: Run) {
    this.scoreFrom = this.score - points;
    this.shipsLost = +lost;
    this.stars = TUNING.stars[this.stage].filter((n) => points >= n).length;
  }
  beginStage(stage: number, loop: number) {
    this.stage = stage;
    this.loop = loop;
    const { side, look } = COURSE[stage];
    this.side = this.grid.side = side;
    this.look = look;
    this.pal = palette(look, loop);
    this.scenery.bake(look, loop, side);
    bakeWalls(look, turning(look, loop), side);
    this.clear();
    this.kills = this.waveSize = this.waveDown = 0;
    this.petted = false;
    this.paw = null;
    this.shipsLost = this.bellPoints = this.stars = this.maxed = 0;
    this.scoreFrom = this.score;
    this.player.reset(this);
  }
  /** Tells the scenery how long the flight to the boss is, and how much of it is already behind. */
  route(seconds: number, from: number) {
    this.scenery.route(seconds * this.scrollSpeed, from);
  }
  /** Past the turn in the middle of the stage, when day has become night. */
  get second() {
    return this.scenery.second;
  }
  clear() {
    this.spirit = null;
    this.player.flow = 0;
    this.shots.clear();
    this.orbs.clear();
    this.enemies = [];
    this.clouds = [];
    this.bells = [];
    this.bombs = [];
    this.lasers = [];
    this.popups = [];
    this.waves = [];
    this.gates = [];
    this.tag = null;
    this.hearts = [];
    this.scars = [];
    this.boss = null;
    this.banners = [];
    this.hit = 0;
    this.player.over.fill(0);
    this.chain = this.yellows = 0;
    this.shake = this.freeze = this.slow = 0;
  }

  get mult() {
    return Math.min(TUNING.chain.max, 1 + Math.floor(this.kills / TUNING.chain.step));
  }
  get tier() {
    return tier(this.stage);
  }
  /** Bullet and minion speed: rises by stage, then by loop. */
  get speedMul() {
    return Math.min(2.1, (TUNING.difficulty.bullets + this.tier * TUNING.difficulty.perStage) * (1 + this.loop * 0.17) * (1 + this.load * TUNING.match.bullets));
  }

  // --- spawning ---
  spawn(kind: Kind, x: number, y = -40): Enemy {
    const d = DEFS[kind];
    // Small fry toughen up a touch; anything sturdy keeps pace with your guns.
    const hp = d.hp < 3 ? d.hp * (1 + this.load * TUNING.match.small) : d.hp * (1 + Math.max(0, this.firepower - 1) * TUNING.match.enemies) * (1 + this.load * TUNING.match.load);
    const e: Enemy = { kind, x, y, vx: 0, vy: d.ground ? GROUND : 90, hp, max: hp, t: 0, a: 0, b: 0, cd: rand(2.2, 1.1), flash: 0, sq: 0, seen: false, wave: false, guarded: false };
    if (kind === 'plane') Object.assign(e, { vx: Math.PI / 2, vy: 235 * lerp(1, this.speedMul, 0.5), a: x < W / 2 ? -1 : 1, cd: rand(1.4, 0.7) });
    if (kind === 'puff') Object.assign(e, { a: rand(240, 130), b: clamp(x, 80, W - 80) });
    if (kind === 'guard') Object.assign(e, { b: rand(230, 130) });
    if (kind === 'rocket') e.a = Math.PI / 2;
    if (kind === 'cater') Object.assign(e, { b: x, vx: 130 });
    if (kind === 'star') Object.assign(e, { a: rand(TAU), vy: 78 });
    if (kind === 'tile') e.b = rand(1.2, 0.3);
    if (kind === 'factory') e.cd = 0.6;
    if (kind === 'bee') Object.assign(e, { a: 0, b: rand(330, 190), cd: 1.5 });
    if (kind === 'invader') Object.assign(e, { b: x, cd: rand(4, 1.2) });
    if (kind === 'pinwheel') {
      const a = x < W / 2 ? 1 : -1;
      Object.assign(e, { a, x: a > 0 ? -28 : W + 28, b: rand(215, 115) + this.safeTop, cd: 0.4 });
    }
    if (kind === 'jaw') Object.assign(e, { vx: (x < W / 2 ? 1 : -1) * 105, vy: 62 });
    if (kind === 'hubcap') Object.assign(e, { b: clamp(x, 110, W - 110), a: x < W / 2 ? 1 : -1, cd: 99 });
    if (kind === 'splat' || kind === 'flapjack' || kind === 'bauble') Object.assign(e, { b: clamp(x, 110, W - 110), a: x < W / 2 ? 0 : Math.PI, cd: 99 });
    if (kind === 'burger') Object.assign(e, { b: clamp(x, 135, W - 135), cd: 2.2 });
    if (kind === 'squeeze') e.cd = 1.9;
    if (kind === 'cracker') Object.assign(e, { a: rand(330, 190) + this.safeTop, b: x, cd: 3.6 });
    if (kind === 'tire') Object.assign(e, { vx: (x < W / 2 ? 1 : -1) * 150, vy: 96 });
    if (kind === 'welder') Object.assign(e, { a: rand(290, 170) + this.safeTop, b: x, cd: 1.9 });
    if (kind === 'piston') e.cd = 1.3;
    if (kind === 'dragonfly') Object.assign(e, { y: 130 + this.safeTop, a: 0 });
    if (kind === 'ghost') Object.assign(e, { b: rand(270, 150) + this.safeTop });
    this.enemies.push(e);
    return e;
  }
  /** A headline enemy's first appearance: alone, so its trick can be found out in peace. */
  debut(kind: Foe, across: number) {
    return this.enter(kind, across);
  }
  /** Side view: `across` picks a height, and the thing enters from the right. */
  enter(kind: Kind, across: number): Enemy {
    if (!this.side) return this.spawn(kind, across);
    const d = DEFS[kind], y = d.ground ? this.floor - (d.stand ?? 20) : this.lane(across);
    const e = this.spawn(kind, W + 45, y);
    this.scenery.startle();
    e.b = y;
    if (kind === 'piggy') Object.assign(e, { a: rand(470, 390), cd: rand(2.6, 1.8) });
    if (kind === 'gull' || kind === 'bat' || kind === 'gazette' || kind === 'board' || kind === 'blip' || kind === 'folio' || kind === 'plectrum') e.cd = 99;
    if (kind === 'apple') Object.assign(e, { vx: rand(515, 440), cd: rand(2.2, 1.5) });
    if (kind === 'snapper') Object.assign(e, { vx: rand(520, 440), cd: rand(1.9, 1.4) });
    if (kind === 'hydrant') e.cd = 1.9;
    if (kind === 'mimic' || kind === 'amp') e.cd = rand(2.2, 1.7);
    if (kind === 'inkwell') e.cd = rand(2, 1.4);
    if (kind === 'cymbal') e.cd = 2.2;
    if (kind === 'folio') e.a = 0;
    if (kind === 'avocado') e.cd = rand(2, 1.4);
    if (kind === 'chile') Object.assign(e, { vx: rand(520, 450), cd: rand(1.9, 1.3) });
    if (kind === 'jelly') e.cd = rand(2, 1.2);
    if (kind === 'flake') Object.assign(e, { a: rand(430, 350), cd: 1.8 });
    if (kind === 'note') Object.assign(e, { a: rand(500, 420), cd: 1.5 });
    if (kind === 'crab') Object.assign(e, { b: 0, vx: -20 });
    if (kind === 'hat') Object.assign(e, { x: 470, a: 470, vx: 1, cd: 1 });
    if (kind === 'sub') Object.assign(e, { a: rand(530, 470), b: 0 });
    if (kind === 'maestro') Object.assign(e, { a: rand(525, 480), cd: 2 });
    // These two pick a spot along the ground or the sky instead of a height.
    if (kind === 'fish') Object.assign(e, { x: across, b: (this.floor - this.safeTop) * 0.58 });
    if (kind === 'brolly') Object.assign(e, { x: across, y: -30, a: rand(TAU), cd: rand(2.6, 1.6) });
    return e;
  }
  /** A cloud across the entry edge, or already in view when `y` is given. */
  addCloud(across: number, y = -40) {
    if (this.side) this.cloudAt(y === -40 ? W + 40 : W - 50, this.lane(across * 0.8));
    else this.cloudAt(across, y);
  }
  cloudAt(x: number, y: number) {
    this.clouds.push({ x, y, vx: this.side ? rand(-62, -78) : rand(22, -22), vy: this.side ? 0 : rand(74, 58), t: rand(9), s: 0 });
  }
  /** One of the four fixed upgrades (kinds 5-8) comes bouncing in. */
  addCharm(kind: number, across: number) {
    const x = this.side ? W - 30 : across, y = this.side ? this.lane(across * 0.6) : -30;
    this.bells.push({ x, y, vx: 0, vy: this.side ? -150 : 60, kind, hits: 0, safe: 0.3, floor: y, sq: 0, t: 0, gift: 0, locked: false });
  }
  addBell(x: number, y: number) {
    this.bells.push({ x, y, vx: rand(30, -30), vy: -190, kind: 0, hits: 0, safe: 0.3, floor: y, sq: 1, t: 0, gift: 0, locked: false });
  }
  shoot(x: number, y: number, ang: number, v: number, dmg: number, kind: 0 | 1 | 2 | 3 | 4) {
    const s = this.shots.add();
    if (s) Object.assign(s, { x, y, vx: Math.sin(ang) * v, vy: -Math.cos(ang) * v, dmg, kind });
  }
  canFire(e: { x: number; y: number }) {
    const p = this.player;
    const inView = this.side ? e.x < W - 15 && e.x > 150 : e.y > 0 && e.y < this.H * 0.68;
    return p.dead <= 0 && !this.quiet && inView && Math.hypot(e.x - p.x, e.y - p.y) > 130;
  }
  fire(x: number, y: number, ang: number, speed: number, style: 0 | 1 = 0, sway = 0, fall = 0) {
    const o = this.orbs.add();
    if (!o) return;
    const v = speed * this.speedMul;
    Object.assign(o, { x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, t: 0, style, sway, rise: this.fromGround ? TUNING.groundShot.rise : 0, fall, passed: false });
    audio.enemyShot();
  }
  /** Fires a fan at the player, if the shot would be fair. */
  aim(e: { x: number; y: number }, n: number, gap = 0.3, speed = 155) {
    if (!this.canFire(e)) return;
    const a = Math.atan2(this.player.y - e.y, this.player.x - e.x);
    if (n === 1 && gap && (e as Partial<Enemy>).kind !== 'plane' && ++this.singles % TUNING.difficulty.volley === 0) n = 3;
    for (let i = 0; i < n; i++) this.fire(e.x, e.y, a + (i - (n - 1) / 2) * gap, speed);
  }
  ring(x: number, y: number, n: number, rot: number, speed: number, gapAt = -1, gap = 0) {
    for (let i = 0; i < n; i++) if (gapAt < 0 || (i - gapAt + n) % n >= gap) this.fire(x, y, rot + (i / n) * TAU, speed);
  }

  // --- juice ---
  bit(x: number, y: number, vx: number, vy: number, color: string, life: number, size: number, shape: Bit['shape']) {
    const b = this.bits.add();
    // In a fight, debris is only ever sparks: a loose triangle or square looks
    // like something to collect. The confetti waits for the celebration.
    if (!this.quiet && shape !== 3) {
      shape = 2;
      life = Math.min(life, 0.7) * 0.6;
    }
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

  /**
   * How much stronger than a plain ship you are, 0-1, counting every power you
   * carry. Waves come a little thicker and sturdier as it rises, and ease off
   * again the moment a power is lost.
   */
  get load() {
    const { spread, options, charms, ghost } = this.player, kit = loadout(this.stage);
    const all = spread + options + charms.reduce((a, b) => a + b, 0) + (ghost ? 3 : 0) - kit.spread - kit.options - kit.charms[0];
    return clamp(all / TUNING.match.full, 0, 1);
  }
  /** Points earned since this stage (or its checkpoint) began. */
  get stagePoints() {
    return this.score - this.scoreFrom;
  }
  banner(title: string, sub: string, color: string) {
    if (this.banners.length > 3) this.banners.splice(1, 1);
    this.banners.push({ title, sub, color, t: 0 });
  }
  /** A bonus worth shouting about. */
  award(title: string, n: number, color: string) {
    this.addScore(n);
    this.bellPoints += n;
    this.banner(title, `+${fmt(n)} POINTS`, color);
  }
  gate(u: number, width: number, sway: number) {
    addGate(this, u, width, sway);
  }
  /** Made it through a gate. */
  threaded() {
    this.addScore(500);
    this.pop(this.player.x, this.player.y - 52, '+500', C.lemon, 15);
    audio.thread();
  }
  launch() {
    audio.launch();
  }
  /** The ship is back in play after a loss. */
  back() {
    audio.ready();
    if (this.lives !== 1) return;
    this.banner('LAST SHIP', 'BE CAREFUL', THREAT.rim);
    audio.lastShip();
  }
  addScore(n: number) {
    this.score += n;
    if (n >= 500) this.scored = { n: (this.scored.t < 0.9 ? this.scored.n : 0) + n, t: 0 };
    const goals = TUNING.stars[this.stage];
    while (!this.quiet && this.stars < 3 && this.stagePoints >= goals[this.stars]) {
      this.stars++;
      this.banner(`STAR ${this.stars} OF 3`, `${fmt(goals[this.stars - 1])} POINTS`, C.lemon);
      audio.star(this.stars);
    }
    while (this.score >= this.nextLife) {
      this.nextLife = TUNING.extends.at[++this.lifeStep] ?? this.nextLife + TUNING.extends.every;
      this.lives = Math.min(9, this.lives + 1);
      this.pop(this.player.x, this.player.y - 60, 'EXTRA SHIP!', C.mint, 18);
      audio.life();
    }
  }
  private addKills(n: number) {
    const { step, max } = TUNING.chain, before = this.mult;
    this.kills = Math.min(step * max - 1, this.kills + n);
    if (this.mult > before) audio.chain(this.mult);
  }
  private addCharge(n: number) {
    if (this.charge >= 1) return;
    this.charge = Math.min(1, this.charge + n);
    if (this.charge < 1) return;
    this.flowDue = true;
  }
  dropHeart(x: number, y: number, kick = 1) {
    if (this.charge < 1 && this.hearts.length < 24) this.hearts.push({ x, y, vx: rand(70, -70) * kick, vy: rand(-70, -150) * kick, t: 0, fly: 0 });
  }
  /** Clears the screen, then lets you fly through anything for a few seconds. */
  enterFlow() {
    const p = this.player, { damage, bossDamage, time } = TUNING.flow;
    // Never wasted on a boss that is still making its entrance.
    if (this.charge < 1 || p.dead > 0 || this.quiet || (this.boss && !this.boss.fighting)) return;
    this.charge = 0;
    this.flowDue = false;
    p.flow = time;
    this.boss?.braced();
    // Everything it wipes out pays, so a well-timed one is worth having.
    if (this.orbs.n) this.addScore(this.orbs.n * TUNING.sweep);
    this.shock(p.x, p.y, 1500, C.white);
    this.shock(p.x, p.y, 900, FLOW);
    this.confetti(p.x, p.y, 60, 700);
    this.jolt(12);
    this.lasers = [];
    for (const e of this.enemies) this.damage(e, damage, true);
    this.boss?.damage(Math.min(bossDamage, this.boss.max * TUNING.match.burst), this, true);
    this.banners = [];
    this.flowIn = this.time;
    if (save.flow < 2) {
      this.banner('FLOW STATE!', 'NOTHING CAN HURT YOU', '#8fe0ff');
      save.flow = 2;
      persist();
    }
    audio.enterFlow(time);
    buzz(TUNING.haptics.burst);
  }
  private kill(e: Enemy) {
    const d = DEFS[e.kind];
    e.hp = 0;
    this.addKills(1);
    this.multTimer = TUNING.chain.timer;
    if (e.wave) this.waveDown++;
    const pts = d.score * this.mult;
    this.addScore(pts);
    // Only the big ones announce their score; the rest just add up.
    if (pts >= 800) this.pop(e.x, e.y, fmt(pts), d.color, d.score >= 500 ? 16 : 13);
    if (d.score >= TUNING.heart.from && this.player.flow <= 0) this.dropHeart(e.x, e.y);
    this.burst(e.x, e.y, d.color, d.score >= 300 ? 20 : 12, 260);
    this.confetti(e.x, e.y, d.score >= 500 ? 16 : 5, 200);
    this.bit(e.x, e.y, 0, 0, d.color, 0.35, d.r * 2, 3);
    this.grid.blast(e.x, e.y, 7 + d.r * 0.35, 90 + d.r * 2);
    if (d.r > 30) this.jolt(6);
    audio.shatter(d.r / 12);
    d.onDeath?.(e, this);
  }
  /** `pierce` goes through a maestro's protection and hits even the unsolid. */
  damage(e: Enemy, dmg: number, pierce = false) {
    if (e.hp <= 0) return;
    if (e.guarded && !pierce) return audio.block();
    e.hp -= dmg;
    e.flash = 0.07;
    e.sq = Math.max(e.sq, 0.6);
    if (e.hp <= 0) this.kill(e);
    else audio.tink();
  }

  hurt() {
    const p = this.player;
    if (p.inv > 0 || p.dead > 0 || p.flow > 0 || this.quiet) return;
    if (p.over[4] > 0) {
      p.inv = 0.15;
      return audio.block();
    }
    if (p.shield > 0) {
      p.shield--;
      p.inv = 1;
      this.shock(p.x, p.y, 170, C.red);
      this.burst(p.x, p.y, C.red, 16, 280);
      this.jolt(7);
      this.freeze = 0.07;
      audio.shieldHit(!p.shield);
      buzz(TUNING.haptics.shield);
      this.pop(p.x, p.y - 56, p.shield ? `SHIELD: ${p.shield} LEFT` : 'SHIELD GONE', C.red, 17);
      return;
    }
    this.lives--;
    this.shipsLost++;
    this.hit = 1;
    p.over.fill(0);
    this.dropPartner();
    this.banners = [];
    if (this.lives > 0) this.banner('SHIP LOST', `${this.lives} LEFT`, THREAT.rim);
    // Forgiving: a hit costs one power level, and it floats out to be won back.
    for (let i = 0; i < TUNING.recovery.dropTiers; i++) {
      if (p.spread) this.dropGift(2, i);
      else if (p.options) this.dropGift(3, i);
      if (p.spread) p.spread--;
      else if (p.options) p.options--;
    }
    if (this.lives === 1) this.dropGift(4, 1); // last ship: throw in a shield
    buzz(TUNING.haptics.hurt);
    this.kills = Math.floor(this.kills / 2);
    this.confetti(p.x, p.y, 40, 420);
    this.burst(p.x, p.y, C.cyan, 24, 380);
    this.shock(p.x, p.y, 460, C.cyan);
    this.jolt(14);
    this.freeze = 0.2;
    audio.hurt();
    p.dead = 1;
    if (this.lives <= 0) {
      p.dead = 1e9;
      this.quiet = true;
      this.hooks.gameOver();
    }
  }
  /** The ghost goes when a ship does. */
  private dropPartner() {
    const p = this.player;
    if (!p.ghost) return;
    const x = p.side ? p.x : p.x + p.swing * TUNING.ghost.reach, y = p.side ? p.y + p.swing * TUNING.ghost.reach : p.y;
    p.ghost = false;
    this.burst(x, y, C.white, 26, 240);
    this.bit(x, y, 0, 0, C.white, 0.5, 60, 3);
    this.pop(x, y - 20, 'POOF!', C.white, 20);
    audio.poof();
  }
  /** A beaten mid-boss leaves a ghost behind, unless one is already with you. */
  dropSpirit(x: number, y: number) {
    if (!this.player.ghost) this.spirit = { x, y, t: 0 };
  }
  private updateSpirit(dt: number) {
    const s = this.spirit, p = this.player;
    if (!s) return;
    s.t += dt;
    if (p.dead > 0) return;
    // It waits a moment to be seen, then comes to you.
    const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy) + 1, v = s.t < TUNING.ghost.waits ? 22 : Math.min(320, 60 + (s.t - TUNING.ghost.waits) * 90);
    s.x += (dx / d) * v * dt;
    s.y += (dy / d) * v * dt;
    if (d > TUNING.ghost.grab) return;
    this.spirit = null;
    p.ghost = true;
    p.ghostIn = 0;
    p.ghostSide = p.swing = (p.side ? p.y > (this.floor + this.safeTop) / 2 : p.x > W / 2) ? -1 : 1;
    this.banner('GHOST PARTNER!', 'IT COPIES YOUR EVERY MOVE', C.white);
    this.burst(p.x, p.y, C.white, 20, 240);
    this.grid.blast(p.x, p.y, 12, 160);
    audio.ghost();
    buzz(TUNING.haptics.bell);
  }
  /** Where and when Crouton was last greeted, for the paw print in the HUD. */
  paw: { x: number; y: number; t: number; first: boolean } | null = null;
  /** Flying close to Crouton makes her look up. The first hello of a flight pays a little; the first ever in a stage is remembered. */
  private updateCat() {
    const p = this.player;
    if (this.quiet || p.dead > 0) return;
    const at = this.scenery.greet(p.x, p.y);
    if (!at) return;
    audio.meow();
    buzz(TUNING.haptics.bell);
    const bit = 1 << this.stage, first = !(save.cat & bit), paid = this.petted;
    this.petted = true;
    this.paw = { x: at.x, y: at.y, t: this.time, first };
    if (first) {
      save.cat |= bit;
      persist();
    }
    if (paid) return this.pop(at.x, at.y - 62, 'MEOW!', '#ffd9e4', 15);
    this.addScore(TUNING.cat);
    this.pop(at.x, at.y - 62, `MEOW! +${fmt(TUNING.cat)}`, '#ffd9e4', 15);
    if (first) this.banner('YOU FOUND CROUTON!', `${[...save.cat.toString(2)].filter((b) => b === '1').length} OF ${COURSE.length} STAGES`, '#ffd9e4');
  }
  /** Whatever the glow touches: shots fizzle, enemies pop, and a boss takes steady damage. */
  private updateFlow(dt: number) {
    const p = this.player, { reach, grind } = TUNING.flow;
    if (p.flow <= 0 || p.dead > 0) return;
    for (let i = this.orbs.n - 1; i >= 0; i--) {
      const o = this.orbs.items[i];
      if ((o.x - p.cx) ** 2 + (o.y - p.cy) ** 2 > reach * reach) continue;
      this.bit(o.x, o.y, rand(90, -90), rand(90, -90), FLOW, 0.4, 6, 2);
      this.addScore(TUNING.sweep);
      this.orbs.remove(i);
    }
    for (const e of [...this.enemies]) if (e.hp > 0 && Math.hypot(e.x - p.cx, e.y - p.cy) < reach + DEFS[e.kind].r * 0.6) this.damage(e, 99, true);
    this.flowTick -= dt;
    const b = this.boss;
    if (!b?.fighting || this.flowTick > 0) return;
    this.flowTick = 0.15;
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * TAU, k = i < 8 ? reach * 0.8 : 0, x = p.cx + Math.cos(a) * k, y = p.cy + Math.sin(a) * k;
      if (!b.hitTest(x, y)) continue;
      this.spark(x, y, FLOW);
      return b.damage(grind * 0.15, this);
    }
  }
  private dropGift(kind: number, i: number) {
    const { x, y } = this.player;
    this.bells.push({ x, y, vx: (x < W / 2 ? 1 : -1) * (i % 2 ? -75 : 75), vy: -170, kind, hits: 0, safe: 0, floor: y, sq: 1, t: 0, gift: TUNING.recovery.bellTime, locked: false });
  }
  private catchBell(b: Bell) {
    const p = this.player, B = BELLS[b.kind];
    this.chain++;
    buzz(TUNING.haptics.bell);
    p.sq = 1;
    this.bit(b.x, b.y, 0, 0, B.color, 0.4, 40, 3);
    this.burst(b.x, b.y, B.color, 14, 240);
    this.grid.blast(b.x, b.y, 10, 130);
    const tag = (s: string) => (this.tag = { s, kind: b.kind, t: this.time });
    if (b.kind === 0) {
      audio.coin(this.yellows);
      return this.award('BONUS BELL', BONUS[Math.min(this.yellows++, 4)], B.color);
    }
    if (p.level(b.kind) < TOP) {
      const n = p.raise(b.kind);
      audio.levelUp(n);
      return tag(b.kind === 4 ? 'SHIELD: 3 HITS' : `${B.effect} ${n === TOP ? 'MAX' : `LEVEL ${n}`}`);
    }
    // Already full: overdrive, and points that grow every time.
    const { time, shieldTime, points, grow } = TUNING.overdrive;
    p.over[b.kind] = b.kind === 4 ? shieldTime : time;
    this.maxed = Math.min(grow, this.maxed + 1);
    this.award(`OVERDRIVE: ${OVERDRIVE[b.kind]}`, points * this.maxed, C.lemon);
    audio.overdrive();
  }

  /** Every maestro on screen covers whatever flies or walks near it. */
  private guard() {
    const chiefs = this.enemies.filter((e) => e.kind === 'maestro' && e.x < W);
    for (const e of this.enemies) e.guarded = e.kind !== 'maestro' && chiefs.some((m) => Math.hypot(m.x - e.x, m.y - e.y) < 230);
  }

  // --- simulation ---
  update(dt: number, input: Input) {
    if (this.flowDue && !this.quiet && this.player.dead <= 0) {
      this.flowDue = false;
      audio.charged();
      buzz(TUNING.haptics.phase);
      if (!save.flow) {
        save.flow = 1;
        persist();
        this.lesson = 0;
      }
    }
    this.sill = clamp(this.sill + (this.boss && !this.boss.dying ? dt : -dt) * 1.5, 0, 1);
    // The very first one: time drags a little while a card points at the button.
    if (this.lesson >= 0) {
      this.lesson += dt;
      if (this.lesson < TUNING.flow.lesson) dt *= TUNING.flow.drag;
      if (this.charge < 1 || this.quiet) this.lesson = -1;
    }
    if (this.freeze > 0) {
      this.freeze -= dt;
      return;
    }
    if (this.slow > 0) {
      this.slow -= dt;
      dt *= 0.35;
    }
    this.time += dt;
    this.scored.t += dt;
    this.hit = Math.max(0, this.hit - dt * 1.1);
    this.fed = Math.max(0, this.fed - dt * 2.6);
    this.caught = Math.max(0, this.caught - dt * 3.2);
    if (this.banners.length && (this.banners[0].t += dt) > (this.banners.length > 1 ? 0.95 : 1.7)) this.banners.shift();
    this.shake = Math.max(0, this.shake - dt * 26);
    const scroll = this.scrollSpeed;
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
    this.boss?.update(dt * TUNING.difficulty.bosses * (1 + this.load * TUNING.match.temper), this);
    if (this.boss?.gone) {
      const { mini } = this.boss;
      this.boss = null;
      if (mini) {
        this.scenery.nightfall();
        this.hooks.midDown();
      }
      else this.hooks.bossDown();
    }
    updateGates(this, dt);
    this.updateShots(dt);
    this.updateBombs(dt);
    this.updateBells(dt);
    this.updateHearts(dt);
    this.updateSpirit(dt);
    this.updateFlow(dt);
    this.updateCat();
    this.updateOrbs(dt);
    this.updateLasers(dt);
    this.updateFx(dt);
  }

  private updateEnemies(dt: number) {
    const p = this.player;
    this.guard();
    for (const e of [...this.enemies]) {
      const d = DEFS[e.kind];
      e.t += dt;
      e.flash -= dt;
      e.sq = Math.max(0, e.sq - dt * 4);
      if (d.ground && this.side) {
        e.x -= this.scrollSpeed * dt;
        e.y = this.floor - (d.stand ?? 20);
      } else if (d.ground) e.y += GROUND * dt;
      this.fromGround = d.ground === true && !this.side;
      const { cd } = e;
      if (e.march) follow(e, dt, this);
      else d.update(e, dt, this);
      if (e.cd > cd && e.cd < 50) e.cd = e.t + ((e.cd - e.t) * TUNING.difficulty.reload) / (1 + this.load * TUNING.match.load);
      this.fromGround = false;
      const inside = e.x > -30 && e.x < W + 30 && e.y > -30 && e.y < this.H + 30;
      if (inside) e.seen = true;
      if (e.y > this.H + 60 || (e.seen && !inside && (e.y < -30 || e.x < -60 || e.x > W + 60))) e.hp = 0;
      if (d.ground || e.hp <= 0 || p.dead > 0 || d.solid?.(e) === false) continue;
      const gap = Math.hypot(e.x - p.cx, e.y - p.cy);
      if (p.over[4] > 0 && gap < d.r + 40) this.damage(e, 99, true); // ram them
      else if (p.inv <= 0 && gap < d.r * 0.72 + p.core) {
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
      if (s.y < -20 || s.x < -20 || s.x > W + 20 || s.y > (this.side ? this.floor : this.H + 20)) {
        shots.remove(i);
        continue;
      }
      if (this.gates.length && blocked(this, s.x, s.y)) {
        this.spark(s.x, s.y, C.lemon);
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
        if (c.s >= 0 && c.y > 0 && c.x < W + 10 && Math.abs(s.x - c.x) < 36 && Math.abs(s.y - c.y) < 28) {
          this.popCloud(c);
          shots.remove(i);
          continue next;
        }
      }
      for (const e of this.enemies) {
        const d = DEFS[e.kind];
        if (d.ground || e.hp <= 0 || e.y < -16 || e.x > W + 16 || d.solid?.(e) === false) continue;
        const dx = s.x - e.x, dy = s.y - e.y, r = d.r + 7;
        if (dx * dx + dy * dy < r * r) {
          if (e.guarded || (e.kind === 'guard' && e.a > 0.5)) {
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
   * steady auto-fire can never pin a bell to the top of the screen. A bell close
   * to the ship is locked: shots pass through, so its colour is yours to take.
   */
  private ready(b: Bell) {
    return !b.gift && !b.locked && b.safe <= 0 && b.vy > 0 && b.y > b.floor;
  }
  private juggle(b: Bell, hitX: number) {
    b.hits++;
    this.chain++;
    if (b.kind < COLORS) b.kind = b.hits % COLORS;
    b.vy = -250;
    b.floor = b.y + 26;
    b.vx = clamp(b.vx * 0.5 + (b.x - hitX) * 4, -80, 80);
    if (this.side) b.vx = Math.min(70, Math.abs(b.vx) + 45); // knocked forward, then drifts back
    b.safe = 0.3;
    b.sq = 1;
    this.addScore(50 * Math.min(this.chain, 20));
    this.burst(b.x, b.y, BELLS[b.kind].color, 7, 170);
    this.grid.blast(b.x, b.y, 6, 90);
    audio.juggle(b.hits - 1);
  }

  private updateBombs(dt: number) {
    for (const b of this.bombs) {
      b.t += dt / b.dur;
      if (b.target && b.target.hp > 0) {
        b.x = b.target.x;
        b.y = b.target.y;
      } else if (!this.side) b.y += GROUND * dt;
      if (b.t < 1) continue;
      const level = this.player.charms[1], hot = this.player.over[6] > 0, reach = hot ? TUNING.overdrive.blast : TUNING.charms.blast[level];
      if (level) this.bit(b.x, b.y, 0, 0, C.lime, 0.35, reach, 3);
      this.scars.push({ x: b.x, y: b.y, t: 0, rot: b.x });
      if (this.scars.length > 14) this.scars.shift();
      this.burst(b.x, b.y, C.mint, 8, 170);
      this.grid.blast(b.x, b.y, 17, 160);
      audio.bomb();
      for (const e of this.enemies) {
        if (!DEFS[e.kind].ground || Math.hypot(e.x - b.x, e.y - b.y) >= reach + DEFS[e.kind].r) continue;
        if (DEFS[e.kind].solid?.(e) === false) {
          audio.block();
          this.spark(e.x, e.y - 20, C.white);
          continue;
        }
        this.damage(e, hot ? TUNING.overdrive.blastDamage : TUNING.charms.blastDamage[level]);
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
      if (this.side) c.y += Math.sin(c.t * 2) * 14 * dt;
      else if ((c.x < 45 && c.vx < 0) || (c.x > W - 45 && c.vx > 0)) c.vx *= -1;
    }
    this.clouds = this.clouds.filter((c) => c.s >= 0 && c.y < this.H + 50 && c.x > -50);
    this.bells = this.bells.filter((b) => {
      b.t += dt;
      b.safe -= dt;
      b.sq = Math.max(0, b.sq - dt * 3.5);
      if (b.gift) return this.updateGift(b, dt);
      // Lighter in side views, where you have to climb and dive to reach them.
      const heavy = !this.side && b.kind < COLORS;
      b.vy = Math.min(heavy ? 150 : 100, b.vy + (heavy ? 430 : 340) * dt);
      if (this.side) b.vx += (-42 - b.vx) * dt * 1.6;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.vy < 0 && b.y < 90 + this.safeTop) {
        b.y = 90 + this.safeTop;
        b.vy = 0;
      }
      if ((b.x < 28 && b.vx < 0) || (b.x > W - 28 && b.vx > 0)) b.vx *= -1;
      const away = p.dead > 0 ? Infinity : Math.hypot(b.x - p.x, b.y - p.y);
      if (!b.locked && away < TUNING.bell.lock) {
        b.locked = true;
        if (b.kind) audio.lock();
      } else if (away > TUNING.bell.release) b.locked = false;
      if (away < 44) {
        this.catchBell(b);
        return false;
      }
      if (b.y > (this.side ? this.floor - 12 : this.H + 30)) {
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
    b.y = clamp(b.y + b.vy * dt, 110 + this.safeTop, this.side ? this.floor - 60 : this.H - 120 - this.safeBottom);
    if (p.dead <= 0 && Math.hypot(b.x - p.x, b.y - p.y) < 48) {
      this.catchBell(b);
      return false;
    }
    return b.gift > 0;
  }
  private updateHearts(dt: number) {
    const p = this.player, { fill, flight } = TUNING.heart;
    const twice = p.over[7] > 0, magnet = twice ? 2000 : TUNING.charms.magnet[p.charms[2]];
    this.hearts = this.hearts.filter((m) => {
      m.t += dt;
      if (m.fly) {
        m.fly += dt / flight;
        if (m.fly < 1) return true;
        this.addCharge((twice ? 2 : 1) / fill);
        this.fed = 1;
        audio.fed();
        return false;
      }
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
      m.x = Math.min(m.x + m.vx * dt, W - 14);
      m.y += m.vy * dt;
      if (this.side && m.y > this.floor - 12) {
        // Hearts settle on the ground and ride it off the left edge.
        m.y = this.floor - 12;
        m.vx = -this.scrollSpeed;
      } else if (!this.side) m.x = Math.max(14, m.x);
      if (p.dead <= 0 && d < 34) {
        this.heartCount++;
        m.fly = 0.001;
        this.caught = 1;
        // It counts from this moment: the note says so, before the sparks have even set off.
        audio.heart(Math.min(1, this.charge + (this.hearts.filter((h) => h.fly).length * (twice ? 2 : 1)) / fill));
        return true;
      }
      return m.y < this.H + 20 && m.x > -15;
    });
  }

  private updateOrbs(dt: number) {
    const { orbs, player: p } = this;
    const R = 6.5 + p.core;
    for (let i = orbs.n - 1; i >= 0; i--) {
      const o = orbs.items[i];
      o.t += dt;
      o.rise -= dt;
      o.x += (o.vx + (o.sway ? Math.cos(o.t * 2.6 + o.sway) * 55 : 0)) * dt;
      o.vy += o.fall * dt;
      o.y += o.vy * dt;
      if (o.x < -20 || o.x > W + 20 || o.y < (o.fall ? -400 : -30) || o.y > (this.side ? this.floor : this.H + 20)) {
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
      const dx = o.x - p.cx, dy = o.y - p.cy;
      if (p.dead > 0 || p.inv > 0 || o.rise > 0 || this.quiet) continue;
      const near = dx * dx + dy * dy;
      if (near < R * R) {
        orbs.remove(i);
        this.hurt();
      } else if (!o.passed && near < 30 * 30 && dx * o.vx + dy * o.vy > 0) {
        // A close shave: a whoosh and a flick of light say "that one missed".
        o.passed = true;
        audio.whoosh();
        for (let k = 0; k < 3; k++) this.bit(o.x, o.y, o.vx * 0.5 + rand(40, -40), o.vy * 0.5 + rand(40, -40), C.cyan, 0.3, 4, 2);
      }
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
        const dx = p.cx - l.x, dy = p.cy - l.y;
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
      if (this.side) s.x -= this.scrollSpeed * dt;
      else s.y += this.scrollSpeed * dt;
    }
    this.scars = this.scars.filter((s) => s.t < TUNING.bomb.scorch);
    for (const s of this.waves) s.r += (s.max - s.r) * dt * 5 + 90 * dt;
    this.waves = this.waves.filter((s) => s.r < s.max);
    for (const q of this.popups) q.t += dt;
    this.popups = this.popups.filter((q) => q.t < 1.15);
  }

  // --- drawing ---
  draw(g: G) {
    g.save();
    if (this.shake > 0) g.translate(rand(this.shake, -this.shake) * 0.6, rand(this.shake, -this.shake) * 0.6);
    // Strict layers, back to front. Danger is always nearer than decoration.
    // 1. Backdrop
    if (this.side) {
      this.scenery.drawFar(g, this.floor, this.H, this.safeTop + 62);
      this.scenery.drawSky(g, this.H, this.busy);
    } else this.scenery.drawGround(g, this.H);
    this.grid.draw(g, this.pal, this.busy);
    if (this.side) this.scenery.drawFloor(g, this.floor, this.H);
    if (this.player.flow > 0) {
      // The world cools to deep blue, so the Flow State can't be missed.
      g.globalAlpha = Math.min(1, this.player.flow * 2) * 0.34;
      g.fillStyle = '#0c1c8c';
      g.fillRect(-20, -20, W + 40, this.H + 40);
      g.globalAlpha = 1;
    }
    if (this.dread > 0.01) {
      // The lights go down on everything but the players.
      g.globalAlpha = this.dread * 0.42;
      g.fillStyle = '#16052e';
      g.fillRect(-20, -20, W + 40, this.H + 40);
      g.globalAlpha = 1;
    }
    // 2. The ground plane and the bomb sight, then the shadows and wisps that
    //    separate it from the sky
    this.drawScars(g);
    for (const e of this.enemies) if (DEFS[e.kind].ground) this.drawPad(g, e);
    for (const e of this.enemies) if (DEFS[e.kind].ground) this.drawEnemy(g, e);
    if (!this.quiet) this.player.drawReticle(g, this);
    if (this.side) this.drawSideShadows(g);
    else {
      this.drawShadows(g);
      this.scenery.drawSky(g, this.H, this.busy);
    }
    this.boss?.drawBack(g, this);
    // 3. Effects and the player's own fire: see-through, never in the way
    this.drawWaves(g);
    this.drawBits(g);
    this.drawBanner(g);
    this.drawPopups(g);
    this.drawShots(g);
    this.drawBombs(g);
    this.drawOrbs(g, true);
    //    ...then the flying enemies those effects must not cover
    if (this.boss && this.boss.dying < 0.01) {
      for (const [edge, col] of [[TUNING.outline.boss + TUNING.rim, RIM], [TUNING.outline.boss, undefined]] as const) {
        setCast(edge, col);
        this.boss.draw(g, this);
      }
      setCast(0);
    }
    this.boss?.draw(g, this);
    for (const e of this.enemies) if (!DEFS[e.kind].ground) this.drawEnemy(g, e);
    this.drawGuard(g);
    drawGates(g, this);
    // 4. What is left of caught hearts, then the ones still up for grabs, clouds and bells
    for (const m of this.hearts) if (m.fly) this.drawDelivery(g, m);
    for (const m of this.hearts) if (!m.fly) this.drawHeart(g, m);
    for (const c of this.clouds) this.drawCloud(g, c);
    for (const b of this.bells) this.drawBellEntity(g, b);
    if (this.spirit) {
      g.save();
      g.translate(this.spirit.x, this.spirit.y + Math.sin(this.spirit.t * 3) * 6);
      drawSpirit(g, this.time);
      g.restore();
      notice(g, clamp(this.spirit.x, 110, W - 110), this.spirit.y + 64, [{ s: 'GHOST PARTNER', size: 14, color: C.white }]);
    }
    // 5. The player
    this.player.draw(g, this);
    this.drawCaught(g);
    this.drawTag(g);
    // 6. Everything lethal, then the one point it can hit
    this.drawTells(g);
    this.drawLasers(g);
    this.drawOrbs(g, false);
    this.player.drawCore(g, this);
    this.drawFed(g);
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
      const spr = s.kind === 0 ? SPR.shot : s.kind === 1 ? SPR.wing : s.kind === 2 ? SPR.mini : s.kind === 4 ? SPR.tail : SPR.ghost;
      if (s.vx || s.vy > 0) {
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
  /** Bonuses and news, big and central, but always behind anything dangerous. */
  private drawBanner(g: G) {
    const b = this.banners[0];
    if (!b) return;
    const y = this.H * 0.27, k = b.t < 0.14 ? 0.6 + b.t * 3.2 : b.t < 0.24 ? 1.05 : 1;
    const alpha = clamp(Math.min(b.t * 14, (1.7 - b.t) * 4), 0, 1);
    notice(g, W / 2, y + 22, [{ s: b.title, size: 26, color: b.color, weight: 1.3 }, { s: b.sub, size: 18, color: C.white }], { alpha, scale: k, tilt: -0.012, max: W - 50, min: 240 });
  }
  /** Lime threads from a maestro to everyone it protects. */
  private drawGuard(g: G) {
    const band = this.enemies.filter((e) => e.guarded);
    if (!band.length) return;
    g.save();
    g.strokeStyle = C.lime;
    for (const e of band) {
      const m = this.enemies.find((q) => q.kind === 'maestro' && Math.hypot(q.x - e.x, q.y - e.y) < 230);
      if (!m) continue;
      g.lineWidth = 2;
      g.globalAlpha = 0.45;
      g.setLineDash([5, 7]);
      g.lineDashOffset = -this.time * 50;
      g.beginPath();
      g.moveTo(m.x, m.y);
      g.lineTo(e.x, e.y);
      g.stroke();
      g.setLineDash([]);
      g.save();
      g.translate(e.x, e.y);
      g.globalAlpha = 0.95;
      g.lineWidth = 3;
      g.stroke(reg(6, DEFS[e.kind].r + 13, this.time));
      g.restore();
    }
    g.restore();
  }
  private drawPopups(g: G) {
    for (const q of this.popups) {
      const s = q.size * (q.t < 0.12 ? 0.5 + q.t * 5 : 1);
      // Words get a card; plain points stay light, because there are so many of them.
      if (/[A-Z]/.test(q.s)) {
        const w = Math.min(560, textWidth(q.s, q.size) + 60);
        notice(g, clamp(q.x, w / 2 + 8, W - w / 2 - 8), q.y - q.t * 26, [{ s: q.s, size: q.size, color: q.color }], { alpha: clamp((1.15 - q.t) * 6, 0, 1), scale: s / q.size, tilt: -0.02 });
      } else text(g, q.s, q.x, q.y - q.t * 34 - s / 2, s, q.color, { align: 'center', alpha: clamp((0.75 - q.t) * 4, 0, 0.8) });
    }
  }
  /** The name of the bell just caught, riding along with the ship. */
  private drawTag(g: G) {
    const { tag, player: p } = this;
    if (!tag || p.dead > 0) return;
    const age = this.time - tag.t;
    if (age > 1.4) return;
    const { color } = BELLS[tag.kind], size = 16, w = Math.max(150, textWidth(tag.s, size) + 58);
    const x = clamp(p.x, w / 2 + 8, W - w / 2 - 8), y = p.y - 62 < 90 + this.safeTop ? p.y + 58 : p.y - 62;
    g.save();
    g.translate(x, y);
    const k = age < 0.1 ? 0.6 + age * 4 : 1;
    g.scale(k, k);
    g.globalAlpha = clamp((1.4 - age) * 5, 0, 1);
    g.translate(0, 7);
    placard(g, w, 48, '#241452', color);
    g.translate(0, -7);
    // The same three bars as the badge at the top.
    const n = p.level(tag.kind), each = (w - 32) / TOP;
    for (let i = 0; i < TOP; i++) {
      g.fillStyle = i >= n ? 'rgba(255,248,238,0.2)' : n === TOP ? C.lemon : color;
      g.fillRect(-w / 2 + 12 + i * (each + 4), 14, each, 9);
    }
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
      if (this.side) g.scale(1, 0.3);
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
    if (this.player.dead <= 0) cast(SHIP_SHADE, 38, this.player.x, this.player.y, 1.1);
    for (const b of this.bombs) {
      const [x, y, size] = this.bombAt(b);
      g.save();
      g.globalAlpha = shadowAlpha * (0.7 + b.t * 0.6);
      stamp(g, shade(BOMB, 13), x + TUNING.bomb.shadowX * (1 - b.t), y + TUNING.bomb.shadowY * (1 - b.t), size);
      g.restore();
    }
    g.globalAlpha = 1;
  }
  /** Side view: a pool of shade on the ground under each flyer, fainter the higher it is. */
  private drawSideShadows(g: G) {
    g.save();
    g.fillStyle = '#080318';
    const cast = (x: number, y: number, r: number) => {
      const up = clamp((this.floor - y) / this.floor, 0, 1);
      g.globalAlpha = 0.55 - up * 0.4;
      g.beginPath();
      g.ellipse(x, this.floor + 7, r * (0.75 + up * 0.5), 5, 0, 0, TAU);
      g.fill();
    };
    for (const e of this.enemies) if (e.y < this.floor) cast(e.x, e.y, DEFS[e.kind].r);
    for (const c of this.clouds) cast(c.x, c.y, 36);
    for (const b of this.bells) cast(b.x, b.y, 20);
    if (this.boss && this.boss.dying < 1.8) cast(this.boss.x, this.boss.y, 90);
    if (this.player.dead <= 0) cast(this.player.x, this.player.y, 24);
    g.restore();
  }
  /** Crackling blue hearts: cool and never round, so they can't be mistaken for bullets. */
  private drawHeart(g: G, m: Heart) {
    if (!m.fly && m.y > this.H - 90 && !this.quiet && Math.sin(m.t * 26) < -0.4) return;
    g.save();
    g.translate(m.x, m.y);
    // A pulsing glow says "come and get me".
    g.fillStyle = FLOW;
    g.globalAlpha = 0.24 + Math.sin(m.t * 8) * 0.08;
    g.beginPath();
    g.arc(0, 0, 32, 0, TAU);
    g.fill();
    g.globalAlpha = 1;
    g.rotate(Math.sin(m.t * 3) * 0.12);
    drawHeart(g, m.t);
    g.restore();
  }
  /**
   * A caught heart is spent: it bursts at the ship, and only a few pale sparks
   * run on to the meter. Nothing here is blue, heart-shaped or outlined, because
   * that is what the ones worth chasing look like.
   */
  private drawDelivery(g: G, m: Heart) {
    const { x, y } = this.meter, dx = x - m.x, dy = y - m.y;
    const cx = m.x + dx * 0.5 - dy * 0.12, cy = m.y + dy * 0.5 + dx * 0.12;
    g.save();
    g.fillStyle = '#f4ecff';
    for (let i = 0; i < 6; i++) {
      const k = clamp(m.fly * 1.3 - i * 0.06, 0, 1), q = 1 - k;
      if (k <= 0 || k >= 1) continue;
      g.globalAlpha = 0.62 * (1 - i / 8);
      g.beginPath();
      g.arc(q * q * m.x + 2 * q * k * cx + k * k * x, q * q * m.y + 2 * q * k * cy + k * k * y, 3.6 - i * 0.45, 0, TAU);
      g.fill();
    }
    g.restore();
  }
  /** Got it: an empty heart opens out from the ship and is gone. */
  private drawCaught(g: G) {
    if (this.caught <= 0 || this.player.dead > 0) return;
    const k = 1 - this.caught, s = 1.5 + (1 - (1 - k) ** 3) * 1.5;
    g.save();
    g.translate(this.player.x, this.player.y);
    g.scale(s, s);
    g.globalAlpha = Math.min(1, this.caught * 1.6);
    g.lineJoin = 'round';
    for (const [col, w] of [['#0d0524', 11], [FLOW, 7.5], ['#ffffff', 3.4]] as const) {
      g.strokeStyle = col;
      g.lineWidth = (w * (1 - k * 0.5)) / s;
      g.stroke(HEART);
    }
    g.restore();
  }
  /** The meter's answer when a heart lands: two rings and eight little rays. */
  private drawFed(g: G) {
    if (this.fed <= 0) return;
    const k = 1 - this.fed, out = 1 - (1 - k) ** 3;
    g.save();
    g.translate(this.meter.x, this.meter.y);
    g.lineCap = 'round';
    for (const [col, w] of [['#0d0524', 9], [FLOW, 5.5], ['#ffffff', 2]] as const) {
      g.strokeStyle = col;
      g.lineWidth = w * (1 - k * 0.6);
      g.globalAlpha = Math.min(1, this.fed * 1.8);
      g.beginPath();
      g.arc(0, 0, 50 + out * 26, 0, TAU);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2;
        g.moveTo(Math.cos(a) * (62 + out * 26), Math.sin(a) * (62 + out * 26));
        g.lineTo(Math.cos(a) * (68 + out * 38), Math.sin(a) * (68 + out * 38));
      }
      g.stroke();
    }
    g.restore();
  }
  /** A dark, bolted-down pad under each ground target: square corners mean "bomb me". */
  private drawPad(g: G, e: Enemy) {
    if (this.side) {
      // Side view: the same square promise, as a plinth it stands on.
      const w = DEFS[e.kind].r + 11;
      g.save();
      g.fillStyle = '#0d0828';
      g.strokeStyle = DEFS[e.kind].color;
      g.lineWidth = 1.6;
      g.beginPath();
      g.rect(e.x - w, this.floor - 3, w * 2, 13);
      g.fill();
      g.stroke();
      // The same bright line as everything else that's live.
      g.strokeStyle = RIM;
      g.lineWidth = TUNING.rim;
      g.strokeRect(e.x - w - 2, this.floor - 5, w * 2 + 4, 17);
      g.restore();
      return;
    }
    const r = DEFS[e.kind].r + 13, c = r * 0.32, k = TUNING.depth.groundScale;
    const p = poly(-r + c, -r, r - c, -r, r, -r + c, r, r - c, r - c, r, -r + c, r, -r, r - c, -r, -r + c);
    g.save();
    g.translate(e.x + 1.5, e.y + 2);
    g.scale(k, k);
    g.fillStyle = 'rgba(8,4,24,0.4)'; // tight contact shadow: it touches the floor
    g.fill(p);
    g.translate(-1.5 / k, -2 / k);
    g.strokeStyle = RIM;
    g.lineWidth = 3 + TUNING.rim * 2;
    g.stroke(p);
    g.fillStyle = '#170d38';
    g.fill(p);
    g.strokeStyle = DEFS[e.kind].color;
    g.lineWidth = 3;
    g.stroke(p);
    g.restore();
  }
  private drawEnemy(g: G, e: Enemy) {
    const d = DEFS[e.kind], { groundScale, groundMute } = TUNING.depth;
    g.save();
    g.translate(e.x, e.y);
    if (d.ground && !this.side) g.scale(groundScale, groundScale);
    const s = Math.sin(e.sq * Math.PI) * 0.2, idle = Math.sin(e.t * 7) * 0.035;
    g.scale(1 + s + idle, 1 - s - idle);
    setFlash(e.flash > 0 ? 0.5 : 0);
    const wound = d.hp >= 4 ? woundOf(e.hp / e.max) : 0;
    if (wound) setTint(HEAT, woundTint(wound, e.t), d.ground ? 0.8 : 1);
    else if (d.ground && !this.side) setTint(SLATE, groundMute, 0.8);
    const solid = d.solid?.(e) ?? true;
    const dark = d.ground ? TUNING.outline.ground : TUNING.outline.air;
    for (const [edge, col] of [[dark + TUNING.rim, RIM], [dark, undefined], [0, undefined]] as const) {
      if (edge && !solid) continue; // what can't touch you stays faint
      setCast(edge, col);
      g.save();
      d.draw(g, e, this);
      g.restore();
      if (solid) wear(g, e.kind, e.kind !== 'cater' || !e.a, this.look, e.t);
    }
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
    setCast(TUNING.outline.air - 1);
    neon(g, CLOUD, C.white);
    setCast(0);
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
    if (b.locked) {
      // Locked: a closed, steady ring and no "next colour" pip. Shots pass through.
      g.strokeStyle = '#140c30';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(0, 0, 33, 0, TAU);
      g.stroke();
      g.strokeStyle = b.kind ? C.white : BELLS[0].color;
      g.lineWidth = 3;
      g.stroke();
      g.lineCap = 'butt';
      g.lineWidth = 6;
      g.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + Math.PI / 4;
        g.moveTo(Math.cos(a) * 30, Math.sin(a) * 30);
        g.lineTo(Math.cos(a) * 39, Math.sin(a) * 39);
      }
      g.stroke();
      this.drawExtra(g, b);
      g.restore();
      return;
    }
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
    if (b.kind >= COLORS) {
      this.drawExtra(g, b);
      return g.restore();
    }
    this.drawExtra(g, b);
    // Small pip: the colour one more hit will bring.
    g.fillStyle = BELLS[(b.kind + 1) % COLORS].color;
    g.beginPath();
    g.arc(0, 30, 3.4, 0, TAU);
    g.fill();
    g.restore();
  }
  /** A gold star on any bell whose power is already full: this one means overdrive. */
  private drawExtra(g: G, b: Bell) {
    if (!b.kind || this.player.level(b.kind) < TOP) return;
    g.save();
    g.translate(20, -22);
    neon(g, reg(5, 11, Math.sin(this.time * 5) * 0.3, 0.5), C.lemon, 2.4, C.white);
    g.restore();
  }
  /** Where a falling bomb appears, and how big: it shrinks as it drops away from the ship. */
  private bombAt(b: Bomb): [x: number, y: number, size: number] {
    const { scaleFrom, scaleTo } = TUNING.bomb;
    // Side view: thrown forward, then gravity takes over.
    if (this.side) return [lerp(b.x0, b.x, b.t), lerp(b.y0, b.y, b.t * b.t), 1.05];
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
