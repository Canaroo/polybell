import { audio } from './audio';
import { TUNING } from './config';
import { C, TAU, THREAT, face, inner, mix, neon, poly, reg, clamp } from './draw';
import type { Def, Enemy } from './entities';
import { circle, fill, within } from './trims';

/** The locals of El Paso. Each is easy to tell apart, and each asks for something different. */
export type Local = 'bat' | 'tumbleweed' | 'chile' | 'roadrunner' | 'armadillo' | 'scorpion';

const SAND = '#e8b878', DUSK = '#c79bff', CHILE = '#8fe04a', PLATE = '#d9a07c';
const BREATH = { shake: 0.55, shots: 4, gap: 0.1 };
const SPRINT = { rest: 1.15, go: 0.36, far: 185 };
const CURL = { open: 1.9, shut: 1.3 }, CURL_LOOP = CURL.open + CURL.shut;
const curled = (e: Enemy) => e.t % CURL_LOOP > CURL.open;
const HOOP = (() => {
  const p = new Path2D();
  p.ellipse(3, 0, 18, 8, 0, 0, TAU);
  return p;
})();
const BALL = reg(13, 22);

export const LOCALS: Record<Local, Def> = {
  // Swoops in flocks, out of the caves at sundown.
  bat: {
    r: 16, hp: 1, score: 120, color: DUSK,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.x -= 150 * dt;
      e.y = e.b + Math.sin(e.t * 3.1 + e.a) * 50;
      if (e.t > e.cd) {
        e.cd = 99;
        w.aim(e, 1);
      }
    },
    draw(g, e) {
      const f = Math.sin(e.t * 13) * 11;
      for (const k of [-1, 1]) neon(g, poly(k * 5, -3, k * 17, -13 - f, k * 34, -7 - f * 0.6, k * 27, 2 - f * 0.3, k * 20, 1, k * 14, 8, k * 6, 6), DUSK, 2.4);
      neon(g, poly(-10, -9, -11, -21, -2, -13, 2, -13, 11, -21, 10, -9), C.peach, 2);
      neon(g, reg(9, 13), mix(DUSK, C.white, 0.25), 2.6);
      face(g, 11, 'smile', e.t, -1);
      fill(g, poly(-4, 6, -1, 6, -2.5, 10), C.white);
      fill(g, poly(2, 6, 5, 6, 3.5, 10), C.white);
    },
  },
  // Harmless until it lands on you: bounds along the ground in long, even hops.
  tumbleweed: {
    r: 23, hp: 2, score: 170, color: SAND,
    update(e, dt, w) {
      const low = w.floor - 24, u = (e.t * 0.62 + 0.5) % 1;
      e.x -= 165 * dt;
      e.y = low - 4 * u * (1 - u) * (low - e.b);
      if (u < e.a) w.burst(e.x, w.floor - 6, SAND, 5, 120);
      e.a = u;
    },
    draw(g, e) {
      g.save();
      g.rotate(-e.t * 5);
      // A tangle of thin hoops with twigs sticking out, not a solid ball.
      for (let i = 0; i < 9; i++) neon(g, poly(Math.cos(i * 0.7) * 17, Math.sin(i * 0.7) * 17, Math.cos(i * 0.7 + 0.3) * 28, Math.sin(i * 0.7 + 0.3) * 28), SAND, 2.6);
      neon(g, circle(0, 0, 21), SAND, 2.8, '#7a5236');
      for (let i = 0; i < 4; i++) {
        g.rotate(0.8);
        inner(g, HOOP, i % 2 ? SAND : '#ffe0b0', 0.95, 2.2);
      }
      g.restore();
      neon(g, reg(9, 12), mix(SAND, C.white, 0.3), 2);
      face(g, 11, 'wow', e.t, -1);
    },
  },
  // Hovers, shivers, then breathes a line of fire at wherever you were.
  chile: {
    r: 20, hp: 4, score: 300, color: CHILE,
    tell: (e) => (e.a ? 9 : e.cd - e.t),
    update(e, dt, w) {
      const near = e.x < e.vx;
      e.x -= (near ? 22 : 170) * dt;
      e.y = e.b + Math.sin(e.t * 1.6) * 30;
      if (e.a > 0) {
        // vy keeps the heading it settled on, so the line stays straight.
        if (e.t < e.cd) return;
        if (w.canFire(e)) w.fire(e.x - 20, e.y + 4, e.vy, 175 + e.a * 9, 1);
        e.a--;
        e.cd = e.t + (e.a ? BREATH.gap / TUNING.difficulty.reload : 3.2);
        if (e.a) audio.enemyShot();
      } else if (e.t > e.cd && near) {
        e.vy = Math.atan2(w.player.cy - e.y, w.player.cx - e.x);
        e.a = BREATH.shots;
        e.sq = 1;
      }
    },
    draw(g, e) {
      const wait = e.a ? 0 : e.cd - e.t, hot = e.a > 0 || (wait < BREATH.shake && e.x < e.vx);
      if (hot) g.translate(Math.sin(e.t * 70) * 2, 0);
      g.rotate(Math.sin(e.t * 2.2) * 0.1 - 0.12);
      const p = new Path2D('M-21-15C-24 8-6 24 30 27C18 16 21 4 20-13C19-27-18-29-21-15Z');
      neon(g, p, hot ? mix(CHILE, THREAT.alt, 0.35) : CHILE, 3.2);
      neon(g, poly(-15, -22, -3, -29, 12, -25, 17, -16, 6, -19, 0, -14, -7, -19), C.mint, 2.2, '#2f8a5a');
      neon(g, poly(-2, -28, 2, -40, 9, -39, 5, -27), C.mint, 2.2, '#2f8a5a');
      within(g, p, () => fill(g, poly(8, -14, 14, -14, 14, 10, 22, 22, 10, 14), C.white, 0.35));
      g.translate(-3, -1);
      face(g, 14, hot ? 'wow' : 'cross', e.t, -1);
    },
  },
  // On the ground: stands, looks about, then sprints, and the dust it kicks up is the danger.
  roadrunner: {
    r: 27, hp: 4, score: 420, color: C.peach, ground: true, stand: 29,
    tell: (e) => SPRINT.rest - e.a,
    update(e, dt, w) {
      if (e.x > 505) {
        e.x -= 260 * dt;
        return;
      }
      const last = e.a;
      e.a += dt;
      if (e.a < SPRINT.rest) {
        e.x += w.scrollSpeed * dt * 0.75; // holds its ground while it looks around
        return;
      }
      e.x -= (SPRINT.far / SPRINT.go) * dt;
      const step = (t: number) => Math.floor(((t - SPRINT.rest) / SPRINT.go) * 5);
      if (step(e.a) !== step(Math.max(last, SPRINT.rest - 0.01))) {
        w.burst(e.x + 24, w.floor - 6, SAND, 5, 120);
        if (e.x > 40 && w.player.dead <= 0) w.fire(e.x + 20, w.floor - 18, -Math.PI / 2 - 0.12, 185 + (step(e.a) % 3) * 34, 0, 0, 120);
      }
      if (last < SPRINT.rest) audio.whoosh();
      if (e.a > SPRINT.rest + SPRINT.go) e.a = 0;
    },
    draw(g, e) {
      const run = e.a >= SPRINT.rest || e.x > 505, get = !run && e.a > SPRINT.rest - 0.45, a = e.t * 34;
      // Legs: a spinning blur at full tilt.
      if (run) for (let i = 0; i < 4; i++) neon(g, poly(0, 8, Math.cos(a + i * 1.57) * 19, 17 + Math.sin(a + i * 1.57) * 10), C.lemon, 3);
      else for (const x of [-5, 7]) neon(g, poly(x, 8, x + 3, 19, x - 1, 28, x - 11, 28), C.lemon, 3, null);
      g.rotate(run ? 0.3 : get ? 0.14 : 0);
      neon(g, poly(14, -4, 50, run ? -10 : -32, 57, run ? 0 : -22, 50, run ? 6 : -12, 18, 10), C.cyan, 2.6, '#35607c');
      inner(g, poly(20, 2, 50, run ? -2 : -21), C.white, 0.8, 2);
      neon(g, poly(-20, -4, -6, -14, 18, -8, 24, 4, 10, 15, -10, 13), C.peach, 3.2);
      for (const [x, y] of [[0, -4], [10, -1], [2, 5], [13, 6]]) inner(g, poly(x - 3, y - 2, x, y + 2, x + 3, y - 2), '#7a4a34', 0.9, 2);
      const nod = get ? 5 : Math.sin(e.t * 6) * 2;
      neon(g, poly(-16, 2, -8, -10, -14, -30 + nod, -25, -30 + nod), C.peach, 2.8);
      g.translate(-20, -34 + nod);
      neon(g, poly(-2, -8, 4, -23, 9, -14, 17, -20, 14, -8, 21, -7, 9, 4), C.cyan, 2.4, '#35607c');
      neon(g, poly(-12, -3, -36, 2, -11, 6), C.lemon, 2.4);
      neon(g, reg(10, 13), C.peach, 2.8);
      face(g, 11, run ? 'grin' : get ? 'cross' : 'smile', e.t, -1);
    },
  },
  // On the ground: bombs bounce off while it is rolled up.
  armadillo: {
    r: 25, hp: 5, score: 380, color: PLATE, ground: true, stand: 20,
    solid: (e) => !curled(e),
    tell: (e) => (curled(e) ? 9 : 1.35 - (e.t % CURL_LOOP)),
    update(e, dt, w) {
      const k = e.t % CURL_LOOP;
      e.x += (curled(e) ? -95 : 34) * dt;
      if (k >= 1.35 && k - dt < 1.35) {
        e.sq = 1;
        if (w.canFire(e)) for (let i = 0; i < 3; i++) w.fire(e.x - 12, e.y - 18, -1.75 - i * 0.42, 132);
      }
    },
    draw(g, e) {
      if (curled(e)) {
        g.save();
        g.rotate(-e.t * 8);
        neon(g, BALL, C.white, 3.2, '#8a7a9c');
        for (let i = 0; i < 6; i++) inner(g, poly(0, 0, Math.cos((i / 6) * TAU) * 20, Math.sin((i / 6) * TAU) * 20), PLATE, 0.95, 3);
        inner(g, reg(12, 14), C.white, 0.7, 2.4);
        g.restore();
        return;
      }
      const step = Math.sin(e.t * 11) * 3;
      neon(g, poly(20, 8, 40, 14, 42, 18, 18, 17), C.peach, 2.2);
      for (const [x, s] of [[-13, 1], [-3, -1], [9, 1], [18, -1]]) neon(g, poly(x - 4, 9, x + 4, 9, x + 3, 20 + s * step * 0.4, x - 5, 20 + s * step * 0.4), C.peach, 2);
      const shell = new Path2D('M-20 12C-24-26 26-30 29 12Z');
      neon(g, shell, PLATE, 3.4);
      within(g, shell, () => {
        for (let x = -12; x < 26; x += 8) inner(g, poly(x, -22, x + 2, -6, x + 1, 14), '#6a3f3a', 0.9, 2.4);
        for (let x = -15; x < 26; x += 8) fill(g, circle(x, -6, 1.6), C.white, 0.7);
      });
      g.translate(-25, 1);
      neon(g, poly(-1, -9, 3, -22, 9, -10), C.peach, 2);
      neon(g, poly(-20, 5, -8, -9, 7, -9, 10, 8, -6, 11), C.peach, 2.8);
      g.translate(-1, -1);
      face(g, 10, 'cross', e.t, -1);
    },
  },
  // On the ground: flicks shots over its own head, high and slow.
  scorpion: {
    r: 25, hp: 3, score: 280, color: C.mint, ground: true, stand: 16,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.x -= 14 * dt;
      if (e.t < e.cd) return;
      e.cd = e.t + 4.6;
      e.sq = 1;
      if (!w.canFire(e)) return;
      for (let i = 0; i < 2; i++) w.fire(e.x + 4, e.y - 42, -1.95 - i * 0.24, 250 + i * 14, 0, 0, 200);
      w.launch();
    },
    draw(g, e) {
      const step = Math.sin(e.t * 13) * 3, cock = clamp((e.cd - e.t) / 0.5, 0, 1), body = mix(C.mint, C.violet, 0.45);
      for (const x of [-10, 0, 10]) for (const k of [-1, 1]) neon(g, poly(x, 4, x + k * 9, 0, x + k * 13, 14 + step * k), body, 2.2, null);
      // The tail: beads curling up and over.
      for (let i = 0; i < 6; i++) {
        const a = -0.2 - i * (0.36 + (1 - cock) * 0.05);
        neon(g, circle(17 + Math.sin(-a * 1.35) * 17 - i * 1.6, -2 - i * 8, 8 - i * 0.55), body, 2.3);
      }
      neon(g, poly(6, -44, 20, -52, 16, -40), C.lemon, 2.4);
      neon(g, poly(-22, 2, -14, -10, 14, -10, 24, 4, 14, 12, -14, 12), body, 3.2);
      for (const k of [-1, 1]) {
        neon(g, poly(-18, k * 4, -31, k * 7 - 6), body, 3, null);
        neon(g, poly(-28, k * 9 - 8, -44, k * 9 - 14, -38, k * 9 - 7, -45, k * 9, -30, k * 9 - 1), C.mint, 2.2);
      }
      g.translate(-6, 1);
      face(g, 12, 'cross', e.t, -1);
    },
  },
};

