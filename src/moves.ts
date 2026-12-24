import { audio } from './audio';
import { COURSE, turning } from './course';
import { TAU, clamp, type G } from './draw';
import { W, type Enemy, type World } from './entities';
import { BULK, drawWall, reach } from './walls';

/**
 * Choreography: flight paths for formations, walls with a gap to thread, and
 * the last-stand attacks bosses pull out when they are nearly beaten.
 */

// --- formations -------------------------------------------------------------------
export type Route = 'zig' | 'weave' | 'loop' | 'split' | 'swirl' | 'left' | 'right' | 'rear';
/** 4-stroke triangle wave, -1 to 1: the sharp corners are what make a zigzag. */
const tri = (t: number) => 4 * Math.abs((((t + 0.25) % 1) + 1) % 1 - 0.5) - 1;

/**
 * Where a member is `t` seconds after setting off: `u` runs across the screen
 * (0-1), `v` along it from the edge things arrive at (0) to the ship's end (1).
 * `i` is its place in the line and `n` how many there are.
 */
const ROUTES: Record<Route, (t: number, i: number, n: number, at: number) => [u: number, v: number]> = {
  zig: (t, _i, _n, at) => [0.5 + (at < 0.5 ? -1 : 1) * 0.4 * tri(t * 0.42), t * 0.17 - 0.05],
  // Two strands that cross over each other all the way down.
  weave: (t, i) => [0.5 + (i % 2 ? 1 : -1) * 0.36 * Math.cos(t * 1.9), t * 0.17 - 0.05],
  loop: (t, _i, _n, at) => {
    const lap = clamp((t - 1.5) / 2, 0, 1) * TAU, v = Math.min(t, 1.5) * 0.24 + Math.max(0, t - 3.5) * 0.26 - 0.05;
    return [at + (at < 0.5 ? 1 : -1) * (1 - Math.cos(lap)) * 0.2, v + Math.sin(lap) * 0.15];
  },
  // Down the middle together, then peel off to either side and away.
  split: (t, i, _n, at) => {
    const out = Math.max(0, t - 1.6);
    return [at + (i % 2 ? 1 : -1) * out * out * 0.13, 0.27 * Math.min(t, 1.6) + out * 0.13 - 0.05];
  },
  // A ring that turns on the spot, opens up, then falls.
  swirl: (t, i, n, at) => {
    const a = (i / n) * TAU + t * 1.7, r = 0.1 + 0.1 * Math.sin(clamp(t / 4.6, 0, 1) * Math.PI);
    return [at + Math.cos(a) * r * 1.5, Math.min(t * 0.2, 0.29) + Math.max(0, t - 4.6) * 0.24 + Math.sin(a) * r - 0.17];
  },
  left: (t, i, _n, at) => [t * 0.34 - 0.08, at + Math.sin(t * 2.4) * 0.07 + (i % 2) * 0.09],
  right: (t, i, _n, at) => [1.08 - t * 0.34, at + Math.sin(t * 2.4) * 0.07 + (i % 2) * 0.09],
  rear: (t, i, _n, at) => [at + Math.sin(t * 2 + i) * 0.03, 1.045 - t * 0.31],
};
/** Routes that come in from the sides or from behind need a warning first. */
export const FLANK = new Set<Route>(['left', 'right', 'rear']);
export interface March { route: Route; i: number; n: number; at: number }

/** Screen position of a route's (u, v), whichever way the stage flies. */
export function place(w: World, u: number, v: number): [x: number, y: number] {
  if (!w.side) return [u * W, w.safeTop + v * (w.H - w.safeTop)];
  const top = w.safeTop + 70;
  return [W - v * W, top + u * (w.floor - 40 - top)];
}
/** Flies an enemy along its route instead of its usual habits. */
export function follow(e: Enemy, dt: number, w: World) {
  const m = e.march!, { x, y } = e;
  [e.x, e.y] = place(w, ...ROUTES[m.route](e.t * (0.9 + w.speedMul * 0.1), m.i, m.n, m.at));
  const vx = (e.x - x) / dt, vy = (e.y - y) / dt;
  // Each kind keeps its heading somewhere different.
  if (e.kind === 'plane') e.vx = Math.atan2(vy, vx);
  else if (e.kind === 'rocket') e.a = Math.atan2(vy, vx);
  else {
    e.vx = clamp(vx, -400, 400);
    e.vy = vy;
  }
  if (e.t > e.cd) {
    e.cd = e.t + 2.2;
    w.aim(e, 1);
  }
}

// --- gates ----------------------------------------------------------------------
/** A wall across the whole screen, with one way through. */
export interface Gate { at: number; mid: number; half: number; sway: number; t: number; done: boolean; /** Which of the stage's two kinds of wall. */ v: number }
/** Centre of the gap right now, in the same units as the wall's length. */
const gapOf = (q: Gate) => q.mid + Math.sin(q.t * 1.5) * q.sway;
export function addGate(w: World, u: number, width: number, sway: number) {
  const [lo, hi] = span(w), room = width / 2 + sway + 16;
  // On a tall screen, keep one gap within easy reach of the next.
  u = 0.5 + (u - 0.5) * Math.min(1, 700 / (hi - lo));
  w.gates.push({ at: w.side ? W + BULK + 12 : -BULK - 12, mid: clamp(lo + u * (hi - lo), lo + room, hi - room), half: width / 2, sway, t: 0, done: false, v: w.gates.length ? 1 - w.gates[w.gates.length - 1].v : Math.floor(w.time) % 2 });
}
/** Past the end of a ship's nose, whatever the shape of the wall. */
const PASSED = 27;
/** Which cut-out stands on this side of the gap. */
const piece = (w: World, q: Gate, near: boolean) => ({ v: q.v, hung: near && (w.side || COURSE[w.stage].look === 12) });
/** Is a point `into` deep and `off` along from the middle inside the wall, give or take `room`? */
function solid(w: World, q: Gate, near: boolean, into: number, off: number, room: number) {
  const [lo, hi] = reach(COURSE[w.stage].look, piece(w, q, near), into), x = w.side || near ? off : -off;
  return x > lo - room && x < hi + room;
}
const span = (w: World): [number, number] => (w.side ? [w.safeTop + 62, w.floor] : [0, W]);
export function updateGates(w: World, dt: number) {
  const p = w.player, v = 150 * (0.75 + w.speedMul * 0.25);
  for (const q of w.gates) {
    q.t += dt;
    q.at += (w.side ? -v : v) * dt;
    const along = w.side ? p.cx : p.cy, across = w.side ? p.cy : p.cx;
    const into = Math.abs(across - gapOf(q)) - q.half + p.core;
    if (p.dead <= 0 && into > 0 && solid(w, q, across < gapOf(q), into, along - q.at, p.core)) w.hurt();
    if (!q.done && (w.side ? q.at < along - PASSED : q.at > along + PASSED)) {
      q.done = true;
      if (p.dead <= 0) w.threaded();
    }
  }
  w.gates = w.gates.filter((q) => (w.side ? q.at > -BULK - 20 : q.at < w.H + BULK + 20));
}
/** True when a shot has run into the solid part of a wall. */
export const blocked = (w: World, x: number, y: number) =>
  w.gates.some((q) => {
    const across = (w.side ? y : x) - gapOf(q), into = Math.abs(across) - q.half;
    return into > 0 && solid(w, q, across < 0, into, (w.side ? x : y) - q.at, 0);
  });
export function drawGates(g: G, w: World) {
  const { look } = COURSE[w.stage], loop = turning(look, w.loop), [lo, hi] = span(w);
  for (const q of w.gates) {
    const c = gapOf(q);
    // Tip toward the gap, root in the margin: from above and below in side views, from left and right otherwise.
    for (const near of [true, false]) {
      const tip = near ? c - q.half : c + q.half, len = (near ? tip - lo : hi - tip) + 24;
      g.save();
      if (w.side) {
        g.translate(q.at, tip);
        if (near) g.scale(1, -1);
      } else {
        g.translate(tip, q.at);
        g.rotate(near ? Math.PI / 2 : -Math.PI / 2);
      }
      drawWall(g, look, loop, piece(w, q, near), len);
      g.restore();
    }
  }
}

// --- last stands -----------------------------------------------------------------
export type Encore = 'rows' | 'cross' | 'spiral' | 'snake' | 'fans';
interface Stand { x: number; y: number; mini: boolean }
/** A line of shots from the entry edge, with a way through centred on `u`. */
function row(w: World, u: number, room: number) {
  const [lo, hi] = w.side ? [w.safeTop + 74, w.floor - 10] : [14, W - 14], n = Math.round((hi - lo) / 42);
  const mid = clamp(lo + u * (hi - lo), lo + room / 2, hi - room / 2);
  for (let i = 0; i <= n; i++) {
    const p = lo + ((hi - lo) * i) / n;
    if (Math.abs(p - mid) < room / 2) continue;
    if (w.side) w.fire(W + 10, p, Math.PI, 118);
    else w.fire(p, w.safeTop - 10, Math.PI / 2, 118);
  }
  audio.block();
}
/** Each is called with its beat number, and returns the wait until the next (0 = finished). */
export const ENCORES: Record<Encore, (b: Stand, w: World, n: number, seed: number) => number> = {
  // Three or four walls of shots whose gap walks from side to side.
  rows(b, w, n, seed) {
    if (n >= (b.mini ? 3 : 4)) return 0;
    row(w, 0.5 + Math.sin(seed + n * 1.05) * 0.3, 158);
    return 1.15;
  },
  // Rungs from alternate sides: slip up through them like a ladder.
  cross(b, w, n) {
    if (n >= (b.mini ? 4 : 6)) return 0;
    const far = n % 2, long = w.side ? W * 0.62 : w.H - w.safeTop, from = w.side ? 20 : w.safeTop + w.H * 0.3;
    for (let p = from + far * 62; p < from + long; p += 124) {
      if (w.side) w.fire(p, far ? w.floor - 8 : w.safeTop + 66, far ? -Math.PI / 2 : Math.PI / 2, 112);
      else w.fire(far ? W + 8 : -8, p, far ? Math.PI : 0, 112);
    }
    audio.tick();
    return 0.95;
  },
  // Two arms one way and two the other, leaving diamonds to stand in.
  spiral(b, w, n) {
    if (n >= (b.mini ? 14 : 20)) return 0;
    for (const k of [0, 1]) {
      w.fire(b.x, b.y, n * 0.19 + k * Math.PI, 120);
      w.fire(b.x, b.y, -n * 0.19 + 0.8 + k * Math.PI, 120);
    }
    return 0.17;
  },
  // One unbroken stream that whips from side to side.
  snake(b, w, n) {
    if (n >= (b.mini ? 28 : 42)) return 0;
    const axis = w.side ? Math.PI : Math.PI / 2;
    w.fire(b.x, b.y, axis + tri(n * 0.045) * 0.95, 168);
    if (!b.mini && n % 2) w.fire(b.x, b.y, axis - tri(n * 0.045) * 0.95, 128);
    return 0.09;
  },
  // Wide fans, odd then even: every step you take has to be answered by another.
  fans(b, w, n) {
    if (n >= (b.mini ? 4 : 5)) return 0;
    w.aim(b, 7 - (n % 2), 0.21, 172);
    return 0.62;
  },
};
