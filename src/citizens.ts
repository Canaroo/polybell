import { audio } from './audio';
import { TUNING } from './config';
import { C, TAU, THREAT, clamp, face, inner, mix, neon, poly, reg } from './draw';
import type { Def, Enemy } from './entities';
import { circle, fill, within } from './trims';

/**
 * Who you meet in New York, Detroit and Los Angeles. Each city has its own
 * small fry, one that drifts through, and three that show their trick first.
 */
export type Citizen =
  | 'gazette' | 'bagel' | 'apple' | 'rat' | 'hydrant'
  | 'hubcap' | 'tire' | 'welder' | 'piston'
  | 'board' | 'reel' | 'snapper' | 'skater' | 'avocado';

const RAT = { run: 0.55, stop: 1.15 }, OLLIE = { roll: 1.05, air: 0.62 };
const SPRAY = 5, STEEL = '#a9c4dc', DOUGH = '#e0a860', PIT = '#a8663c', GUAC = '#b8e86a';
const WEAVE = { n: 1.6, wide: 78 };
/** Seconds into its current step, for things that alternate between two. */
const loopOf = (e: Enemy, a: number, b: number) => e.t % (a + b);
/** Ground runners hold their place on screen while they stop. */
const airborne = (e: Enemy) => loopOf(e, OLLIE.roll, OLLIE.air) > OLLIE.roll;
const TREAD = reg(14, 25), RIM = reg(5, 13, 0, 0.62), HOLE = circle(0, 0, 7.5), BAGEL = circle(0, 0, 21);
const BOARD = new Path2D('M-34 0C-28-9 14-11 32-3C35-1 35 1 32 3C14 9-28 9-34 0Z');
const APPLE = new Path2D('M0-14C8-24 26-20 25 0C24 18 12 26 0 21C-12 26-24 18-25 0C-26-20-8-24 0-14Z');
const AVO = new Path2D('M0-32C10-32 12-16 19-2C28 16 16 28 0 28C-16 28-28 16-19-2C-12-16-10-32 0-32Z'), AVO_IN = new Path2D('M0-25C6-25 8-13 13-1C20 13 12 21 0 21C-12 21-20 13-13-1C-8-13-6-25 0-25Z');

export const CITIZENS: Record<Citizen, Def> = {
  // --- New York ---
  // Yesterday's paper, flapping along in flocks.
  gazette: {
    r: 17, hp: 1, score: 120, color: C.white,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.x -= 148 * dt;
      e.y = e.b + Math.sin(e.t * 3 + e.a) * 44;
      if (e.t > e.cd) {
        e.cd = 99;
        w.aim(e, 1);
      }
    },
    draw(g, e) {
      const f = Math.sin(e.t * 12) * 9;
      for (const k of [-1, 1]) {
        const page = poly(0, -14, k * 28, -20 - f, k * 28, 8 - f, 0, 15);
        neon(g, page, C.white, 2.6, '#c8d0ec');
        for (const y of [-6, 0, 6]) inner(g, poly(k * 7, y - f * 0.25, k * 22, y - 3 - f * 0.8), '#5a5a86', 0.8, 2);
        fill(g, poly(k * 6, -12 - f * 0.2, k * 23, -16 - f * 0.8, k * 23, -11 - f * 0.8, k * 6, -8 - f * 0.2), C.cyan, 0.9);
      }
      neon(g, reg(9, 11), C.lemon, 2.2);
      face(g, 10, 'smile', e.t, -1);
    },
  },
  // Harmless until it bowls into you: rolls through the air in big, even dips.
  bagel: {
    r: 21, hp: 2, score: 170, color: DOUGH,
    update(e, dt) {
      e.x -= 158 * dt;
      e.y = e.b + Math.sin(e.t * 2.1) * 62;
    },
    draw(g, e) {
      g.save();
      g.rotate(-e.t * 4);
      neon(g, BAGEL, DOUGH, 3, '#a8662e');
      for (let i = 0; i < 9; i++) fill(g, circle(Math.cos(i * 0.7) * 14.5, Math.sin(i * 0.7) * 14.5, 1.9), '#fff4d8');
      neon(g, HOLE, DOUGH, 2.2, '#2a1644');
      g.restore();
      face(g, 13, 'wow', e.t, -1);
    },
  },
  // Hangs about looking delicious. The worm does the shooting.
  apple: {
    r: 23, hp: 4, score: 320, color: C.lime,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.x -= (e.x < e.vx ? 20 : 170) * dt;
      e.y = e.b + Math.sin(e.t * 1.5) * 32;
      if (e.t < e.cd) return;
      e.cd = e.t + 5;
      e.sq = 1;
      w.aim(e, 2, 0.3, 150);
    },
    draw(g, e) {
      const out = clamp((e.cd - e.t - 0.8) / -0.55, 0, 1);
      if (out > 0) {
        g.save();
        g.translate(-12, -18 - out * 13);
        neon(g, poly(-6, 26, -6, 0, 6, 0, 6, 26), C.peach, 2.4);
        neon(g, reg(9, 9.5), C.peach, 2.4);
        face(g, 9, 'cross', e.t, -1);
        g.restore();
      }
      neon(g, APPLE, C.lime, 3.4, '#5a9a2a');
      within(g, APPLE, () => fill(g, circle(-13, -6, 7), C.white, 0.35));
      neon(g, poly(-2, -15, 3, -29, 7, -28, 3, -14), C.peach, 2);
      neon(g, poly(6, -24, 22, -32, 18, -20), C.mint, 2);
      g.translate(-3, 3);
      face(g, 13, out > 0.5 ? 'grin' : 'smile', e.t, -1);
    },
  },
  // On the ground: scurries, stops, and flings a bit of its supper.
  rat: {
    r: 25, hp: 4, score: 420, color: STEEL, ground: true, stand: 18,
    tell: (e) => RAT.run + RAT.stop * 0.75 - loopOf(e, RAT.run, RAT.stop),
    update(e, dt, w) {
      const k = loopOf(e, RAT.run, RAT.stop), at = RAT.run + RAT.stop * 0.75;
      if (k < RAT.run) e.x -= 205 * dt;
      else e.x += w.scrollSpeed * 0.7 * dt;
      if (k < at || k - dt >= at || !w.canFire(e)) return;
      e.sq = 1;
      for (let i = 0; i < 3; i++) w.fire(e.x - 6, e.y - 20, -1.78 - i * 0.3, 232, 0, 0, 170);
      w.launch();
    },
    draw(g, e) {
      const run = loopOf(e, RAT.run, RAT.stop) < RAT.run, step = run ? Math.sin(e.t * 34) * 6 : 0;
      // The slice trails behind, as big as the rat is.
      g.save();
      g.translate(31, -1);
      g.rotate(run ? 0.18 : -0.1);
      neon(g, poly(-22, 2, 20, -15, 22, 12), C.lemon, 2.8, '#d89a38');
      neon(g, poly(18, -17, 25, -14, 27, 12, 20, 14), DOUGH, 2.2);
      for (const [x, y] of [[8, -4], [13, 5], [-3, 1]]) fill(g, circle(x, y, 3.6), C.magenta);
      g.restore();
      for (const x of [-10, 3]) neon(g, poly(x - 3, 8, x + 3, 8, x + 2 + step, 18, x - 4 + step, 18), C.peach, 2);
      neon(g, new Path2D('M18 10C20-14-4-18-14-8L-34 4C-28 13-10 13 18 10Z'), STEEL, 3.2);
      neon(g, circle(-7, -14, 7.5), C.peach, 2.4);
      fill(g, circle(-34, 4, 3.4), C.magenta);
      g.translate(-16, -1);
      face(g, 10, run ? 'grin' : 'cross', e.t, -1);
    },
  },
  // On the ground: gurgles, then blows its top in a straight column.
  hydrant: {
    r: 24, hp: 3, score: 280, color: C.tangerine, ground: true, stand: 25,
    tell: (e) => (e.a ? 9 : e.cd - e.t),
    update(e, _dt, w) {
      if (e.t < e.cd) return;
      if (!e.a) e.a = SPRAY;
      if (w.canFire(e)) w.fire(e.x, e.y - 34, -Math.PI / 2 + (e.a % 2 ? 0.05 : -0.05), 190);
      e.sq = 1;
      e.a--;
      e.cd = e.t + (e.a ? 0.13 / TUNING.difficulty.reload : 5);
    },
    draw(g, e) {
      const wait = e.a ? 0 : e.cd - e.t, hot = e.a > 0 || wait < 0.6;
      if (hot) g.translate(Math.sin(e.t * 60) * 1.6, 0);
      const body = hot ? mix(C.tangerine, THREAT.alt, 0.3) : C.tangerine;
      for (const k of [-1, 1]) {
        neon(g, poly(k * 13, -5, k * 25, -5, k * 25, 7, k * 13, 7), C.lemon, 2.4);
        fill(g, circle(k * 25, 1, 3), C.white);
      }
      neon(g, poly(-14, -14, 14, -14, 15, 20, -15, 20), body, 3.4);
      neon(g, poly(-20, 18, 20, 18, 20, 27, -20, 27), body, 2.6);
      const lift = e.a ? 9 : wait < 0.6 ? Math.abs(Math.sin(e.t * 26)) * 4 : 0;
      if (lift) neon(g, poly(-8, -14, -11, -26 - lift, 0, -20 - lift, 11, -26 - lift, 8, -14), C.cyan, 2.2);
      neon(g, new Path2D(`M-18 ${-13 - lift}C-16 ${-31 - lift} 16 ${-31 - lift} 18 ${-13 - lift}Z`), body, 3);
      fill(g, poly(-13, 9, 13, 9, 13, 13, -13, 13), C.white, 0.75);
      g.translate(0, -3);
      face(g, 13, hot ? 'wow' : 'smile', e.t, -1);
    },
  },

  // --- Detroit, from above ---
  // Off the wheel and spinning: weaves down the line in strings.
  hubcap: {
    r: 17, hp: 1, score: 100, color: STEEL, shade: reg(12, 18), spin: (e) => e.t * 5,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.y += 142 * dt;
      e.x = e.b + Math.sin(e.t * WEAVE.n) * WEAVE.wide * (e.a || 1);
      if (e.t > e.cd) {
        e.cd = 99;
        w.aim(e, 1);
      }
    },
    draw(g, e) {
      g.save();
      g.rotate(e.t * 5);
      neon(g, reg(12, 18), STEEL, 3);
      for (let i = 0; i < 6; i++) {
        g.rotate(TAU / 6);
        fill(g, poly(-2.6, -7, 2.6, -7, 4, -14, -4, -14), i % 2 ? C.cyan : C.white, 0.95);
      }
      g.restore();
      neon(g, reg(9, 8.5), C.cyan, 1.8);
      face(g, 10, 'smile', e.t);
    },
  },
  // Got away from the line: bowls down the floor, bouncing off both walls.
  tire: {
    r: 25, hp: 4, score: 300, color: C.violet, shade: TREAD, spin: (e) => e.t * 4 * Math.sign(e.vx),
    update(e, dt, w) {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if ((e.x > 28 || e.vx > 0) && (e.x < 572 || e.vx < 0)) return;
      e.vx *= -1;
      e.sq = 1;
      w.burst(e.x, e.y, C.violet, 5, 130);
      if (e.y > 20) audio.tink();
    },
    draw(g, e) {
      g.save();
      g.rotate(e.t * 4 * Math.sign(e.vx));
      neon(g, TREAD, C.violet, 4, '#38285e');
      for (let i = 0; i < 14; i++) {
        g.rotate(TAU / 14);
        inner(g, poly(0, -23, 0, -17), C.white, 0.7, 2.6);
      }
      neon(g, reg(12, 15), C.white, 2, '#6a5aa0');
      neon(g, RIM, C.lemon, 2);
      g.restore();
      face(g, 13, 'wow', e.t, Math.sign(e.vx));
    },
  },
  // Lowers itself in, lights the torch, and throws sparks out to both sides.
  welder: {
    r: 24, hp: 5, score: 380, color: C.tangerine, shade: reg(6, 25),
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      if (e.t > 12) e.y -= 120 * dt;
      else if (e.y < e.a) e.y += 125 * dt;
      e.x = e.b + Math.sin(e.t * 0.9) * 46;
      if (e.t < e.cd) return;
      e.cd = e.t + 4.4;
      e.sq = 1;
      if (!w.canFire(e)) return;
      for (const k of [-1, 1]) for (let i = 0; i < 3; i++) w.fire(e.x + k * 24, e.y + 16, Math.PI / 2 - k * (0.42 + i * 0.27), 128);
      w.burst(e.x, e.y + 22, C.lemon, 8, 180);
    },
    draw(g, e) {
      const lit = clamp(1 - (e.cd - e.t) / 0.7, 0, 1);
      for (const k of [-1, 1]) {
        g.save();
        g.scale(k, 1);
        neon(g, poly(18, -10, 35, -2, 33, 14, 26, 12, 27, 2, 16, -2), STEEL, 2.6);
        neon(g, poly(25, 11, 35, 13, 30, 25, 26, 25), C.lemon, 2.2);
        if (lit > 0) fill(g, reg(6, 4 + lit * 9 + Math.sin(e.t * 50) * 2, e.t * 9, 0.4), THREAT.alt);
        g.restore();
      }
      // A welder's mask: heavy, with one bright window.
      neon(g, poly(-20, -20, 20, -20, 25, 0, 15, 24, -15, 24, -25, 0), C.tangerine, 3.6);
      neon(g, poly(-15, -10, 15, -10, 13, 6, -13, 6), C.cyan, 2.2, '#16405c');
      for (const [x, y] of [[-15, -15], [15, -15], [0, 17]]) fill(g, circle(x, y, 2.2), C.white);
      g.translate(0, -2);
      face(g, 10, lit > 0.4 ? 'cross' : 'smile', e.t);
    },
  },
  // On the floor: up, up, up... stomp.
  piston: {
    r: 26, hp: 4, score: 360, color: C.mint, ground: true,
    tell: (e) => e.cd - e.t,
    update(e, _dt, w) {
      if (e.t < e.cd) return;
      e.cd = e.t + 5.2;
      e.sq = 1;
      e.a = e.t;
      if (!w.canFire(e)) return;
      w.ring(e.x, e.y, 7, e.t, 112);
      w.burst(e.x, e.y, C.mint, 8, 200);
      audio.block();
    },
    draw(g, e) {
      const up = clamp(1 - (e.cd - e.t) / 1.4, 0, 1), jolt = Math.max(0, 1 - (e.t - e.a) * 5) * (e.a ? 1 : 0);
      neon(g, poly(-29, -25, 29, -25, 29, 25, -29, 25), STEEL, 2.8, '#33527a');
      for (const [x, y] of [[-22, -18], [22, -18], [-22, 18], [22, 18]]) fill(g, circle(x, y, 3), C.lemon);
      neon(g, reg(10, 21), STEEL, 2, '#1c3050');
      // The head rises toward you before it drops.
      g.translate(0, -up * 13);
      g.scale(1 + up * 0.16 - jolt * 0.2, 1 + up * 0.16 - jolt * 0.2);
      neon(g, reg(10, 17), C.mint, 3.2);
      fill(g, reg(10, 12), C.white, 0.18);
      face(g, 13, up > 0.7 ? 'cross' : 'smile', e.t);
    },
  },

  // --- Los Angeles ---
  // Surfboards, riding a wave that isn't there.
  board: {
    r: 17, hp: 1, score: 120, color: C.cyan,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.x -= 156 * dt;
      e.y = e.b + Math.sin(e.t * 2.5 + e.a) * 58;
      if (e.t > e.cd) {
        e.cd = 99;
        w.aim(e, 1);
      }
    },
    draw(g, e) {
      g.save();
      g.rotate(-Math.cos(e.t * 2.5 + e.a) * 0.42);
      neon(g, poly(20, 4, 31, 17, 30, 3), C.magenta, 2);
      neon(g, BOARD, C.cyan, 2.8);
      within(g, BOARD, () => {
        fill(g, poly(-40, -2.5, 40, -2.5, 40, 2.5, -40, 2.5), C.white, 0.9);
        fill(g, poly(14, -12, 21, -12, 21, 12, 14, 12), C.magenta);
      });
      g.restore();
      neon(g, reg(9, 11), C.lemon, 2.2);
      face(g, 10, 'grin', e.t, -1);
    },
  },
  // Unspools as it goes, leaving a frame behind now and then.
  reel: {
    r: 24, hp: 3, score: 260, color: C.violet,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.x -= 118 * dt;
      e.y = e.b + Math.sin(e.t * 1.7) * 48;
      if (e.t < e.cd) return;
      e.cd = e.t + 3;
      e.sq = 1;
      if (w.canFire(e)) w.fire(e.x, e.y, Math.PI, 62);
    },
    draw(g, e) {
      // The loose end of the film.
      g.save();
      g.lineCap = 'butt';
      for (const [col, lw, dash] of [['#140c30', 15, []], ['#6a5a9c', 11, []], [C.lemon, 5, [5, 5]]] as const) {
        g.strokeStyle = col;
        g.lineWidth = lw;
        g.setLineDash([...dash]);
        g.beginPath();
        g.moveTo(4, 20);
        for (let i = 1; i <= 8; i++) g.lineTo(4 + i * 7, 20 + Math.sin(i * 0.8 - e.t * 7) * i * 1.1);
        g.stroke();
      }
      g.restore();
      g.save();
      g.rotate(-e.t * 3.4);
      neon(g, reg(16, 24), C.violet, 3.4);
      for (let i = 0; i < 5; i++) {
        g.rotate(TAU / 5);
        fill(g, circle(0, -15.5, 5.4), '#1c1040');
      }
      g.restore();
      neon(g, reg(10, 10.5), C.lemon, 2);
      face(g, 11, 'smile', e.t, -1);
    },
  },
  // Lines up the shot, pops the flash, and then come the real ones.
  snapper: {
    r: 23, hp: 4, score: 340, color: C.magenta,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.x -= (e.x < e.vx ? 16 : 180) * dt;
      // It holds still for the picture.
      if (e.cd - e.t > 0.45) e.y += (clamp(w.player.cy, 130 + w.safeTop, w.floor - 70) - e.y) * Math.min(1, dt * 0.8);
      if (e.t < e.cd) return;
      e.cd = e.t + 4.8;
      e.a = e.t;
      e.sq = 1;
      w.aim({ x: e.x - 20, y: e.y }, 3, 0.24, 165);
      audio.tick();
    },
    draw(g, e, w) {
      const wait = e.cd - e.t, pop = e.a ? clamp(1 - (e.t - e.a) * 4, 0, 1) : 0, near = wait < 0.45;
      for (const k of [-1, 1]) {
        const s = Math.sin(e.t * 40 + k) * 0.5 + 0.7;
        neon(g, poly(k * 6 + 3, -23, k * 6 + 3 - 17 * s, -29, k * 6 + 3 + 17 * s, -29), C.white, 1.8, '#8a9ad0');
      }
      neon(g, poly(-17, -17, 25, -17, 27, 17, -17, 17), C.magenta, 3.2);
      fill(g, poly(-15, 5, 25, 5, 25, 11, -15, 11), C.white, 0.7);
      neon(g, poly(5, -26, 20, -26, 20, -17, 5, -17), near || pop ? C.white : C.lemon, 2.4, near || pop ? C.white : undefined);
      // The lens follows you around.
      const a = Math.atan2(w.player.y - e.y, w.player.x - e.x), x = -15 + Math.cos(a) * 3, y = Math.sin(a) * 3;
      neon(g, circle(-15, 0, 15), C.cyan, 3, '#173a5a');
      fill(g, circle(x, y, 8), near ? THREAT.rim : '#0c1c38');
      fill(g, circle(x - 3, y - 3, 3), C.white);
      if (pop) fill(g, reg(8, 20 + pop * 46, 0, 0.35), C.white, pop * 0.7);
      g.translate(13, -3);
      face(g, 9, near ? 'grin' : 'smile', e.t, -1);
    },
  },
  // On the ground: rolls along, then jumps, and grit flies off the wheels.
  skater: {
    r: 26, hp: 4, score: 420, color: C.lemon, ground: true, stand: 26,
    tell: (e) => OLLIE.roll - loopOf(e, OLLIE.roll, OLLIE.air),
    update(e, dt, w) {
      const k = loopOf(e, OLLIE.roll, OLLIE.air);
      e.x -= (airborne(e) ? 150 : 48) * dt;
      if (k < OLLIE.roll || k - dt >= OLLIE.roll) return;
      w.burst(e.x + 16, w.floor - 6, C.white, 6, 150);
      if (!w.canFire(e)) return;
      for (let i = 0; i < 3; i++) w.fire(e.x + 6, w.floor - 22, -1.3 - i * 0.36, 208 + (i % 2) * 34, 0, 0, 150);
      audio.whoosh();
    },
    draw(g, e) {
      const k = loopOf(e, OLLIE.roll, OLLIE.air), u = (k - OLLIE.roll) / OLLIE.air, up = u > 0 ? Math.sin(u * Math.PI) * 34 : 0, crouch = u < 0 && k > OLLIE.roll - 0.35 ? 5 : 0;
      g.translate(0, -up);
      g.save();
      g.translate(0, 18);
      g.rotate(u > 0 ? Math.sin(u * Math.PI) * -0.35 : 0);
      neon(g, new Path2D('M-31-7C-25 0 25 0 31-7L30-1C24 6-24 6-30-1Z'), C.magenta, 2.6);
      for (const x of [-17, 17]) neon(g, circle(x, 7, 5), C.cyan, 2);
      g.restore();
      for (const x of [-9, 8]) neon(g, poly(x - 4, 2 + crouch, x + 4, 2 + crouch, x + 5, 15, x - 5, 15), C.white, 2.2);
      // The sun itself, in a backwards cap and shades.
      g.translate(0, -9 + crouch);
      g.save();
      g.rotate(e.t * 0.8);
      neon(g, reg(10, 23, 0, 0.76), C.tangerine, 2.4);
      g.restore();
      neon(g, reg(14, 17), C.lemon, 2.8);
      face(g, 13, 'grin', e.t, -1);
      neon(g, poly(-17, -7, -2, -7, -4, 1, -13, 1), C.cyan, 1.6, '#1a1338');
      neon(g, poly(0, -7, 13, -7, 10, 1, 3, 1), C.cyan, 1.6, '#1a1338');
      neon(g, new Path2D('M-14-9C-12-24 12-24 14-9L27-7L26-3L14-5Z'), C.cyan, 2.2);
    },
  },
  // On the ground: hugs its pit, then lobs it.
  avocado: {
    r: 26, hp: 3, score: 280, color: GUAC, ground: true, stand: 27,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.x -= 12 * dt;
      if (e.t < e.cd) return;
      e.cd = e.t + 5;
      e.a = e.t;
      e.sq = 1;
      if (!w.canFire(e)) return;
      w.fire(e.x - 4, e.y - 30, -2, 262, 1, 0, 200);
      w.fire(e.x - 4, e.y - 30, -2.32, 244, 1, 0, 200);
      w.launch();
    },
    draw(g, e) {
      const gone = e.a && e.t - e.a < 1.1, near = e.cd - e.t < 0.5;
      g.rotate(near ? 0.16 : Math.sin(e.t * 2.4) * 0.07);
      for (const x of [-9, 9]) neon(g, poly(x - 4, 22, x + 4, 22, x + 5, 28, x - 6, 28), PIT, 2);
      neon(g, AVO, GUAC, 3.4, '#4a7a34');
      fill(g, AVO_IN, '#f0f8b0');
      if (!gone) neon(g, circle(0, 11, 9.5), PIT, 2.6);
      else fill(g, circle(0, 11, 8), '#b8cc70');
      for (const k of [-1, 1]) neon(g, poly(k * 17, 2, k * (near ? 24 : 28), near ? -14 : 8, k * (near ? 19 : 24), near ? -16 : 12), GUAC, 2.2);
      g.translate(0, -8);
      face(g, 11, near ? 'cross' : 'smile', e.t, -1);
    },
  },
};
