import { audio } from './audio';
import { TUNING } from './config';
import { C, TAU, THREAT, clamp, face, inner, mix, neon, poly, rand, reg } from './draw';
import type { Def, Enemy } from './entities';
import { circle, fill, shine, studs, within } from './trims';

/**
 * Who you meet in the six newest stages. Each has a small flier that comes in
 * flocks, somebody on the ground, and one with a trick, seen alone first.
 */
export type Guest =
  | 'blip' | 'mimic' | 'glitch'
  | 'splat' | 'easel' | 'squeeze'
  | 'flapjack' | 'toaster' | 'burger'
  | 'folio' | 'inkwell' | 'quill'
  | 'plectrum' | 'amp' | 'cymbal'
  | 'bauble' | 'gift' | 'cracker';

/** Outlines in squares, for things from Cartridge Kingdom. */
const BIRD = poly(-20, -4, -12, -4, -12, -12, 4, -12, 4, -4, 12, -4, 12, -12, 20, -12, 20, 4, 12, 4, 12, 12, -12, 12, -12, 4, -20, 4);
const WING = [poly(-4, -4, 12, -4, 12, -20, 4, -20, 4, -12, -4, -12), poly(-4, 4, 12, 4, 12, 20, 4, 20, 4, 12, -4, 12)];
const GLITCH = { stay: 1.7, gone: 0.75 }, GLITCH_LOOP = GLITCH.stay + GLITCH.gone;
export const glitchGone = (e: Enemy) => e.t % GLITCH_LOOP > GLITCH.stay;
const SPACE = poly(-22, -12, -12, -12, -12, -22, 12, -22, 12, -12, 22, -12, 22, 12, 12, 12, 12, 22, -12, 22, -12, 12, -22, 12);
const DROP = new Path2D('M0-24C6-12 18-4 17 7C16 17 8 21 0 21C-8 21-16 17-17 7C-18-4-6-12 0-24Z');
const TUBE = poly(-15, -26, 15, -26, 12, 16, -12, 16);
const CAKE = new Path2D('M-19 0A19 15 0 1 1 19 0A19 15 0 1 1-19 0Z');
const BUN = new Path2D('M-26 0C-26-22 26-22 26 0Z'), BASE = new Path2D('M-25 0H25C25 12 18 13 0 13C-18 13-25 12-25 0Z');
const PICK = new Path2D('M0 20C-10 12-20-4-17-12C-13-18 13-18 17-12C20-4 10 12 0 20Z');
const BOTTLE = new Path2D('M-20 20V-2C-20-10-10-10-9-16H9C10-10 20-10 20-2V20C20 24-20 24-20 20Z');
const FEATHER = new Path2D('M-30 14C-22-8 0-24 30-24C26-6 10 10-16 12Z');
const BAUBLE = circle(0, 2, 17), ROCKET = poly(0, 26, -9, 12, -9, -14, 9, -14, 9, 12);
const dropper = (speed: number, sway: number, rate: number): Def['update'] => (e, dt, w) => {
  e.y += speed * dt;
  e.x = e.b + Math.sin(e.t * rate + e.a) * sway;
  if (e.t > e.cd) { e.cd = 99; w.aim(e, 1); }
};
const PAINTS = [C.cyan, C.lemon, C.magenta, C.mint];

export const GUESTS: Record<Guest, Def> = {
  // --- Cartridge Kingdom ---
  // Moves a square at a time, because that is all the screen it came from could do.
  blip: {
    r: 17, hp: 1, score: 120, color: C.lemon,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      const beat = 0.13;
      if (Math.floor(e.t / beat) !== Math.floor((e.t - dt) / beat)) {
        const n = Math.floor(e.t / beat);
        e.x -= 20;
        e.y = e.b + (Math.abs((n % 12) - 6) - 3) * 16;
      }
      if (e.t > e.cd) { e.cd = 99; w.aim(e, 1); }
    },
    draw(g, e) {
      neon(g, WING[Math.floor(e.t * 7) % 2], C.tangerine, 2.2);
      neon(g, BIRD, C.lemon, 2.8, '#c8902a');
      fill(g, poly(-20, -4, -28, -4, -28, 4, -20, 4), C.tangerine);
      fill(g, poly(-10, -9, -2, -9, -2, -1, -10, -1), C.white); fill(g, poly(-10, -7, -6, -7, -6, -2, -10, -2), '#241040');
      fill(g, poly(12, -8, 16, -8, 16, 0, 12, 0), C.white, 0.7);
    },
  },
  // On the ground: just a treasure chest. Honest.
  mimic: {
    r: 26, hp: 5, score: 420, color: C.tangerine, ground: true, stand: 20,
    tell: (e) => e.cd - e.t,
    update(e, _dt, w) {
      if (e.t < e.cd) return;
      e.cd = e.t + 5;
      e.a = e.t;
      e.sq = 1;
      if (!w.canFire(e)) return;
      for (let i = 0; i < 4; i++) w.fire(e.x - 4, e.y - 16, -1.72 - i * 0.24, 228, 0, 0, 170);
      w.launch();
    },
    draw(g, e) {
      const wait = e.cd - e.t, open = Math.max(clamp(1 - wait / 0.8, 0, 1), e.a ? clamp(1 - (e.t - e.a) * 1.6, 0, 1) : 0), gold = '#b8702c';
      if (open > 0.1) { neon(g, poly(-24, 0, 24, 0, 22, -10 - open * 8, -22, -10 - open * 8), C.magenta, 2, '#4a1440'); for (let i = 0; i < 5; i++) fill(g, poly(-22 + i * 9, 2, -13 + i * 9, 2, -17.5 + i * 9, -7), C.white); }
      neon(g, poly(-28, 0, 28, 0, 28, 20, -28, 20), C.tangerine, 3.2, gold);
      for (const x of [-20, 20]) fill(g, poly(x - 3, 2, x + 3, 2, x + 3, 19, x - 3, 19), C.lemon, 0.9);
      g.save();
      g.translate(26, -2); g.rotate(open * 0.55); g.translate(-26, 0);
      neon(g, poly(-28, 0, -28, -12, -20, -20, 20, -20, 28, -12, 28, 0), C.tangerine, 3.2, gold);
      if (open > 0.1) for (let i = 0; i < 5; i++) fill(g, poly(-22 + i * 9, 0, -13 + i * 9, 0, -17.5 + i * 9, 8), C.white);
      neon(g, poly(-6, -5, 6, -5, 6, 5, -6, 5), C.lemon, 2);
      g.translate(-8, -9);
      if (open > 0.05) face(g, 12, open > 0.6 ? 'grin' : 'cross', e.t, -1);
      g.restore();
    },
  },
  // Not all there: blinks out, shows where it will be back, then arrives with a bang.
  glitch: {
    r: 23, hp: 5, score: 380, color: C.magenta,
    solid: (e) => !glitchGone(e),
    tell: (e) => (glitchGone(e) ? GLITCH_LOOP - (e.t % GLITCH_LOOP) : 9),
    update(e, dt, w) {
      const k = e.t % GLITCH_LOOP;
      if (!glitchGone(e)) {
        e.x -= 52 * dt;
        if (k < dt && e.t > 1) {
          e.sq = 1;
          if (w.canFire(e)) w.ring(e.x, e.y, 8, e.t, 128);
          w.burst(e.x, e.y, C.magenta, 8, 220);
        }
        return;
      }
      if (k - dt > GLITCH.stay) return;
      // The jump happens unseen; the rest of the wait is spent marking the spot.
      const lo = w.safeTop + 110, hi = w.floor - 90;
      e.y = clamp(w.player.y + rand(150, -150), lo, hi);
      e.x -= rand(105, 60);
      if (e.x < 120) e.x = -200;
    },
    draw(g, e) {
      const gone = glitchGone(e), jolt = Math.floor(e.t * 14);
      if (gone) {
        g.globalAlpha *= 0.4 + 0.4 * (jolt % 2);
        inner(g, SPACE, THREAT.rim, 1, 3);
        return;
      }
      const slip = jolt % 9 === 0 ? 9 : 0;
      for (const [x, col] of [[-5 - slip, C.cyan], [5 + slip, C.lemon]] as const) { g.save(); g.translate(x, 0); g.globalAlpha *= 0.6; inner(g, SPACE, col, 1, 3); g.restore(); }
      neon(g, SPACE, C.magenta, 3.4, '#6a1f6c');
      within(g, SPACE, () => { for (let i = 0; i < 6; i++) fill(g, poly(-22 + ((i * 17 + jolt * 11) % 40), -20 + i * 7, -6 + ((i * 17 + jolt * 11) % 40), -20 + i * 7, -6 + ((i * 17 + jolt * 11) % 40), -16 + i * 7, -22 + ((i * 17 + jolt * 11) % 40), -16 + i * 7), [C.cyan, C.white, C.lemon][i % 3], 0.45); });
      face(g, 14, e.t % GLITCH_LOOP > GLITCH.stay - 0.4 ? 'wow' : 'cross', e.t, -1);
    },
  },

  // --- The Paintbox Gallery, from above ---
  // Drips: hangs, lets go, hangs again.
  splat: {
    r: 17, hp: 1, score: 110, color: C.cyan, shade: circle(0, 0, 16),
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      const k = (e.t * 0.9) % 1;
      e.y += (k < 0.45 ? 60 : 265) * dt;
      e.x = e.b + Math.sin(e.t * 1.3) * 30;
      if (e.t > e.cd) { e.cd = 99; w.aim(e, 1); }
    },
    draw(g, e) {
      const k = (e.t * 0.9) % 1, long = k < 0.45 ? 1 : 1.2, col = PAINTS[Math.abs(Math.round(e.b)) % 4];
      g.scale(2 - long, long);
      neon(g, DROP, col, 3);
      fill(g, circle(-6, 9, 3.4), C.white, 0.7);
      face(g, 12, 'smile', e.t);
    },
  },
  // On the ground: a portrait of you. Then it throws the paint.
  easel: {
    r: 27, hp: 5, score: 400, color: C.lemon, ground: true,
    tell: (e) => e.cd - e.t,
    update(e, _dt, w) {
      if (e.t < e.cd) return;
      e.cd = e.t + 4.6;
      e.sq = 1;
      w.aim(e, 5, 0.24, 138);
      w.burst(e.x, e.y, C.lemon, 6, 160);
    },
    draw(g, e, w) {
      const done = clamp(1 - (e.cd - e.t) / 1.7, 0, 1);
      for (const k of [-1, 1]) neon(g, poly(k * 6, -30, k * 10, -30, k * 26, 30, k * 21, 30), C.peach, 2.2);
      neon(g, poly(-26, -22, 26, -22, 26, 18, -26, 18), C.lemon, 3.2, '#e8dcc8');
      // Your ship takes shape on it as the shot gets nearer.
      g.save();
      g.beginPath(); g.rect(-26, 18 - done * 40, 52, done * 40); g.clip();
      fill(g, poly(-24, -20, 24, -20, 24, 16, -24, 16), C.cyan, 0.5);
      fill(g, poly(0, -14, 13, 10, 0, 5, -13, 10), done > 0.8 ? THREAT.rim : C.magenta);
      g.restore();
      neon(g, poly(-29, 17, 29, 17, 29, 24, -29, 24), C.peach, 2.2);
      studs(g, [-18, 20, -6, 20, 6, 20], 3, C.magenta);
      g.translate(0, 27);
      neon(g, reg(12, 12), C.lemon, 2.4);
      face(g, 9, done > 0.8 ? 'cross' : 'smile', e.t, Math.sign(w.player.x - e.x));
    },
  },
  // A tube of oils that squeezes itself: a wavering stripe, straight down the page.
  squeeze: {
    r: 23, hp: 5, score: 380, color: C.violet, shade: TUBE,
    tell: (e) => (e.a > 0 ? 9 : e.cd - e.t),
    update(e, dt, w) {
      const rest = 170 + w.safeTop;
      if (e.t > 11) e.y -= 130 * dt;
      else if (e.y < rest) e.y += 130 * dt;
      if (e.a <= 0) e.x = clamp(e.x + clamp(w.player.x - e.x, -1, 1) * 62 * dt, 60, 540);
      if (e.t < e.cd) return;
      if (e.a <= 0) e.a = 9;
      if (w.canFire(e)) w.fire(e.x, e.y + 24, Math.PI / 2 + Math.sin(e.a * 0.9) * 0.34, 172);
      e.sq = 0.6;
      e.a--;
      e.cd = e.t + (e.a > 0 ? 0.12 / TUNING.difficulty.reload : 3.6);
    },
    draw(g, e) {
      const tight = e.a > 0 ? 0.24 : clamp(1 - (e.cd - e.t) / 0.7, 0, 1) * 0.16;
      g.scale(1 - tight, 1 + tight * 0.4);
      neon(g, poly(-18, -33, 18, -33, 18, -25, -18, -25), C.white, 2.4, '#a8a4d0');
      neon(g, TUBE, C.violet, 3.4, '#e4e0f4');
      within(g, TUBE, () => { fill(g, poly(-20, -12, 20, -12, 20, 10, -20, 10), C.violet, 0.95); fill(g, poly(-20, -12, 20, -12, 20, -9, -20, -9), C.lemon); });
      neon(g, poly(-7, 16, 7, 16, 6, 26, -6, 26), C.lemon, 2.4);
      if (e.a > 0 || e.cd - e.t < 0.7) fill(g, circle(0, 29, 5), THREAT.alt);
      face(g, 12, tight > 0.1 ? 'cross' : 'smile', e.t);
    },
  },

  // --- The Blue Plate Diner, from above ---
  // Tossed from pan to pan, turning over at the top of every hop.
  flapjack: {
    r: 18, hp: 1, score: 110, color: C.peach, shade: CAKE,
    tell: (e) => e.cd - e.t,
    update: dropper(140, 104, 1.5),
    draw(g, e) {
      const turn = Math.cos(e.t * 5);
      g.save();
      g.scale(1, 0.45 + 0.55 * Math.abs(turn));
      neon(g, CAKE, C.peach, 3, '#c87c3c');
      fill(g, new Path2D('M-13 0A13 10 0 1 1 13 0A13 10 0 1 1-13 0Z'), '#f0b468');
      if (turn > 0) { neon(g, poly(-6, -6, 6, -6, 6, 6, -6, 6), C.lemon, 1.6); }
      g.restore();
      face(g, 11, 'grin', e.t);
    },
  },
  // On the ground: ticks, and up they come, one slice to each side.
  toaster: {
    r: 27, hp: 5, score: 400, color: C.cyan, ground: true,
    tell: (e) => e.cd - e.t,
    update(e, _dt, w) {
      if (e.t < e.cd) return;
      e.cd = e.t + 4.4;
      e.a = e.t;
      e.sq = 1;
      if (!w.canFire(e)) return;
      for (const k of [-1, 1]) for (let i = 0; i < 3; i++) w.fire(e.x + k * 9, e.y - 10, Math.PI / 2 + k * (0.12 + i * 0.3), 142 + i * 14);
      w.launch();
    },
    draw(g, e) {
      const up = Math.max(e.a ? clamp(1 - (e.t - e.a) * 1.4, 0, 1) : 0, 0.18), hot = clamp(1 - (e.cd - e.t) / 1.2, 0, 1);
      for (const k of [-1, 1]) neon(g, poly(k * 13 - 9, -10, k * 13 - 9, -18 - up * 22, k * 13 - 5, -24 - up * 22, k * 13 + 5, -24 - up * 22, k * 13 + 9, -18 - up * 22, k * 13 + 9, -10), C.peach, 2.4, '#c87c3c');
      neon(g, new Path2D('M-29 22V-4C-29-14 29-14 29-4V22Z'), C.cyan, 3.4, '#5f8cb0');
      for (const k of [-1, 1]) fill(g, poly(k * 13 - 10, -8, k * 13 + 10, -8, k * 13 + 10, -4, k * 13 - 10, -4), hot > 0 ? mix(C.tangerine, THREAT.alt, hot) : '#241040');
      shine(g, -8, 10, 20, -2.7, -2.2);
      neon(g, poly(29, 2, 35, 2, 35, 10 - hot * 8, 29, 10 - hot * 8), C.lemon, 2);
      g.translate(-1, 9);
      face(g, 13, hot > 0.6 ? 'cross' : 'smile', e.t);
    },
  },
  // Comes apart in layers, lets everything out, and closes up again.
  burger: {
    r: 26, hp: 7, score: 480, color: C.tangerine, shade: circle(0, 0, 26),
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      if (e.t > 13) e.y -= 120 * dt;
      else if (e.y < 185 + w.safeTop) e.y += 105 * dt;
      e.x = clamp(e.b + Math.sin(e.t * 0.8) * 90, 45, 555);
      if (e.t < e.cd) return;
      e.cd = e.t + 3.4;
      e.a = e.t;
      e.sq = 1;
      if (w.canFire(e)) w.ring(e.x, e.y, 14, e.t, 118, Math.floor(rand(14)), 3);
    },
    draw(g, e) {
      const gap = Math.max(clamp(1 - (e.cd - e.t) / 0.8, 0, 1), e.a ? clamp(1 - (e.t - e.a) * 1.5, 0, 1) : 0) * 11;
      g.save(); g.translate(0, 10 + gap); neon(g, BASE, C.tangerine, 3, '#c87c3c'); g.restore();
      if (gap > 2) fill(g, poly(-22, -8, 22, -8, 22, 12, -22, 12), THREAT.alt, gap / 26);
      neon(g, poly(-26, 4 + gap * 0.4, 26, 4 + gap * 0.4, 24, 12 + gap * 0.4, -24, 12 + gap * 0.4), C.coral, 2.4, '#8a4038');
      neon(g, poly(-28, -1, 28, -1, 20, 8, 12, 0, 2, 9, -8, 0, -18, 7), C.lemon, 2.2);
      neon(g, new Path2D(`M-29 ${-gap * 0.4}Q-22 ${7 - gap * 0.4} -15 ${-gap * 0.4}T0 ${-gap * 0.4}T15 ${-gap * 0.4}T29 ${-gap * 0.4}L26 ${-6 - gap * 0.4}H-26Z`), C.lime, 2.2);
      g.translate(0, -4 - gap);
      neon(g, BUN, C.tangerine, 3.4, '#d08a48');
      for (const [x, y] of [[-15, -8], [-6, -13], [5, -13], [15, -8]]) fill(g, circle(x, y, 1.8), C.white);
      g.translate(0, -5);
      face(g, 13, gap > 5 ? 'wow' : 'grin', e.t);
    },
  },

  // --- The Storybook Library ---
  // Two beats up, one long glide down, forever losing its place.
  folio: {
    r: 18, hp: 1, score: 120, color: C.white,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      const k = (e.t * 0.62 + e.a) % 1;
      e.x -= (k < 0.35 ? 118 : 178) * dt;
      e.y = e.b + (k < 0.35 ? 46 - (k / 0.35) * 92 : -46 + ((k - 0.35) / 0.65) * 92);
      if (e.t > e.cd) { e.cd = 99; w.aim(e, 1); }
    },
    draw(g, e) {
      const k = (e.t * 0.62 + e.a) % 1, f = k < 0.35 ? Math.sin(k * 36) * 15 : -5, col = PAINTS[(Math.round(e.b) >> 3) & 3];
      for (const s of [-1, 1]) {
        neon(g, poly(0, 10, s * 30, 4 - f, s * 30, -20 - f, 0, -13), col, 2.8);
        fill(g, new Path2D(`M0 6Q${s * 14} ${-2 - f * 0.4} ${s * 26} ${0 - f}V${-19 - f}Q${s * 14} ${-20 - f * 0.4} 0 -13Z`), '#fff4e0');
        for (const y of [-10, -5, 0]) inner(g, poly(s * 7, y - f * 0.2, s * 22, y - 3 - f * 0.75), '#6a5a86', 0.75, 1.7);
      }
      g.translate(0, 1);
      neon(g, reg(9, 11), C.lemon, 2.2);
      face(g, 10, 'wow', e.t, -1);
    },
  },
  // On the ground: a bottle of ink with a grudge. Three blots, in high arcs.
  inkwell: {
    r: 25, hp: 4, score: 380, color: C.blue, ground: true, stand: 21,
    tell: (e) => e.cd - e.t,
    update(e, _dt, w) {
      if (e.t < e.cd) return;
      e.cd = e.t + 4.2;
      e.sq = 1;
      if (!w.canFire(e)) return;
      for (let i = 0; i < 3; i++) w.fire(e.x - 2, e.y - 24, -1.76 - i * 0.24, 268 - i * 14, 1, 0, 200);
      audio.lob();
    },
    draw(g, e) {
      const full = clamp(1 - (e.cd - e.t) / 1, 0, 1);
      neon(g, BOTTLE, C.blue, 3.4, '#cfe0f8');
      within(g, BOTTLE, () => { const p = new Path2D(), y = 8 - full * 16; p.moveTo(-24, 30); for (let x = -24; x <= 24; x += 6) p.lineTo(x, y + Math.sin(x * 0.2 + e.t * 7) * (1.5 + full * 3)); p.lineTo(24, 30); fill(g, p, '#2c3cb0'); });
      neon(g, poly(-11, -24 - full * 5, 11, -24 - full * 5, 11, -16 - full * 5, -11, -16 - full * 5), C.lemon, 2.4);
      shine(g, -2, 6, 14, -2.8, -2.2);
      g.translate(0, 7);
      face(g, 13, full > 0.6 ? 'cross' : 'sleepy', e.t, -1);
    },
  },
  // Writes in loops across the sky, and lets a blot fall at the foot of each one.
  quill: {
    r: 21, hp: 5, score: 380, color: C.mint,
    tell: (e) => { const k = (e.t * 2.4) % TAU; return k < Math.PI / 2 ? (Math.PI / 2 - k) / 2.4 : 9; },
    update(e, dt, w) {
      const a = e.t * 2.4, was = a - dt * 2.4;
      e.a = e.a || e.x;
      e.a -= 62 * dt;
      e.x = e.a + Math.cos(a) * 58;
      e.y = e.b + Math.sin(a) * 58;
      if (Math.floor((a - Math.PI / 2) / TAU) === Math.floor((was - Math.PI / 2) / TAU)) return;
      e.sq = 1;
      if (w.canFire(e)) for (let i = -1; i < 2; i++) w.fire(e.x - 18, e.y + 14, Math.PI + i * 0.3, 158);
    },
    draw(g, e) {
      g.rotate(Math.sin(e.t * 2.4) * 0.4);
      neon(g, poly(-30, 14, -40, 24, -34, 11), C.lemon, 2.2);
      neon(g, FEATHER, C.mint, 3.2, '#e0f8ec');
      inner(g, new Path2D('M-32 15Q-4-2 26-21'), '#2f8f70', 0.9, 2.2);
      for (const [x, y] of [[-10, 1], [2, -7], [13, -14]]) inner(g, poly(x, y, x + 12, y + 5), '#2f8f70', 0.7, 1.8);
      g.translate(-6, -3);
      face(g, 12, 'smile', e.t, -1);
    },
  },

  // --- Thunder Rock Festival ---
  // Flicked off the stage by the handful, spinning.
  plectrum: {
    r: 17, hp: 1, score: 120, color: C.magenta,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.x -= 160 * dt;
      e.y = e.b + Math.sin(e.t * 3.4) * 40 * Math.sin(e.t * 0.9 + 0.6);
      if (e.t > e.cd) { e.cd = 99; w.aim(e, 1); }
    },
    draw(g, e) {
      const s = Math.cos(e.t * 4), col = PAINTS[(Math.round(e.b) >> 3) & 3];
      g.save();
      g.scale(0.4 + 0.6 * Math.abs(s), 1);
      neon(g, PICK, col, 3);
      if (Math.abs(s) > 0.3) fill(g, poly(3, -13, -7, 2, 0, 2, -3, 12, 8, -3, 1, -3), C.white, s > 0 ? 0 : 0.95);
      g.restore();
      if (s > 0) { g.translate(0, -3); face(g, 11, 'grin', e.t, -1); }
    },
  },
  // On the ground: a stack turned all the way up. You can see each note coming.
  amp: {
    r: 29, hp: 6, score: 440, color: C.violet, ground: true, stand: 29,
    tell: (e) => (e.a > 0 ? 9 : e.cd - e.t),
    update(e, _dt, w) {
      if (e.t < e.cd) return;
      if (e.a <= 0) e.a = 3;
      w.aim({ x: e.x - 20, y: e.y }, 2, 0.34, 150);
      e.sq = 1;
      e.a--;
      e.cd = e.t + (e.a > 0 ? 0.3 / TUNING.difficulty.reload : 4.8);
    },
    draw(g, e) {
      const wait = e.cd - e.t, loud = e.a > 0 ? 1 : clamp(1 - wait / 0.9, 0, 1), beat = 1 + Math.sin(e.t * 18) * 0.05 * (0.3 + loud);
      neon(g, poly(-26, -30, 26, -30, 26, 28, -26, 28), C.violet, 3.4, '#3a2c6c');
      fill(g, poly(-22, -26, 22, -26, 22, -18, -22, -18), C.lemon, 0.9);
      for (let i = 0; i < 5; i++) fill(g, circle(-16 + i * 8, -22, 2.4), i / 5 < loud ? THREAT.rim : '#241040');
      neon(g, circle(0, 5, 19 * beat), C.white, 2.6, '#241a50');
      neon(g, circle(0, 5, 11 * beat), mix(C.violet, THREAT.alt, loud * 0.7), 2);
      studs(g, [-21, -13, 21, -13, -21, 23, 21, 23], 2.6, C.cyan);
      g.translate(0, 5);
      face(g, 11, loud > 0.5 ? 'wow' : 'smile', e.t, -1);
    },
  },
  // A pair, a hand's breadth apart. When they meet, everyone hears about it.
  cymbal: {
    r: 24, hp: 6, score: 420, color: C.lemon,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.a = e.a || rand(500, 410);
      e.x += e.t > 12 ? -150 * dt : (e.a - e.x) * Math.min(1, dt * 1.8);
      e.y = clamp(e.b + Math.sin(e.t * 1.1) * 74, w.safeTop + 100, w.floor - 70);
      if (e.t < e.cd) return;
      e.cd = e.t + 2.9;
      e.sq = 1;
      e.vx = e.t;
      if (!w.canFire(e)) return;
      w.ring(e.x, e.y, 12, e.t, 124, Math.floor(rand(12)), 2);
      w.burst(e.x, e.y, C.lemon, 10, 260);
      audio.tink();
    },
    draw(g, e) {
      const k = clamp(1 - (e.cd - e.t) / 0.7, 0, 1), rung = e.vx > 0 ? clamp(1 - (e.t - e.vx) * 2.5, 0, 1) : 0, gap = 7 + k * 14 - rung * 5;
      g.rotate(Math.sin(e.t * 40) * rung * 0.1);
      for (const s of [1, -1]) {
        g.save();
        g.translate(0, s * gap); g.scale(1, s);
        neon(g, new Path2D('M-32 4Q-14 3-9-1Q0-11 9-1Q14 3 32 4Q0 12-32 4Z'), C.lemon, 3, '#c8902a');
        inner(g, new Path2D('M-23 5Q0 10 23 5'), C.white, 0.7, 1.8);
        studs(g, [0, -8], 3, C.magenta);
        g.restore();
      }
      if (k > 0) fill(g, circle(0, 0, 4 + k * 5), THREAT.alt, k);
      face(g, 11, k > 0.4 ? 'cross' : 'smile', e.t, -1);
    },
  },

  // --- The Holiday Mash-Up, from above ---
  // Off the tree and swinging wide, each on its own bit of thread.
  bauble: {
    r: 18, hp: 1, score: 110, color: C.magenta, shade: circle(0, 0, 17),
    tell: (e) => e.cd - e.t,
    update: dropper(136, 88, 2.3),
    draw(g, e) {
      const col = PAINTS[Math.abs(Math.round(e.b)) % 4];
      g.rotate(-Math.cos(e.t * 2.3 + e.a) * 0.5);
      neon(g, poly(-5, -14, 5, -14, 5, -21, -5, -21), C.lemon, 2);
      neon(g, BAUBLE, col, 3);
      within(g, BAUBLE, () => { fill(g, poly(-20, 9, -10, 14, 0, 9, 10, 14, 20, 9, 20, 13, 10, 18, 0, 13, -10, 18, -20, 13), C.white, 0.85); fill(g, circle(-7, -5, 4), C.white, 0.5); });
      face(g, 12, 'smile', e.t);
    },
  },
  // On the ground: it rattles, the lid lifts, and it is not socks.
  gift: {
    r: 26, hp: 4, score: 380, color: C.mint, ground: true,
    tell: (e) => e.cd - e.t,
    update(e, _dt, w) {
      if (e.t < e.cd) return;
      e.cd = e.t + 4.8;
      e.a = e.t;
      e.sq = 1;
      if (!w.canFire(e)) return;
      w.ring(e.x, e.y, 9, e.t, 116);
      w.burst(e.x, e.y - 10, C.lemon, 12, 260);
      audio.block();
    },
    draw(g, e) {
      const wait = e.cd - e.t, up = Math.max(clamp(1 - wait / 0.5, 0, 1) * 0.5, e.a ? clamp(1 - (e.t - e.a) * 1.8, 0, 1) : 0);
      if (wait < 1.1) g.rotate(Math.sin(e.t * 46) * 0.06);
      neon(g, poly(-24, -8, 24, -8, 24, 24, -24, 24), C.mint, 3.2, '#2f8f70');
      fill(g, poly(-5, -8, 5, -8, 5, 23, -5, 23), C.magenta);
      if (up > 0.1) fill(g, poly(-20, -16, 20, -16, 20, -6, -20, -6), THREAT.alt, up);
      g.save();
      g.translate(0, -14 - up * 20); g.rotate(up * 0.24);
      neon(g, poly(-28, -7, 28, -7, 28, 6, -28, 6), C.mint, 3.2);
      fill(g, poly(-5, -7, 5, -7, 5, 5, -5, 5), C.magenta);
      for (const k of [-1, 1]) neon(g, new Path2D(`M0-8C${k * 5}-24 ${k * 23}-22 ${k * 19}-11C${k * 17}-5 ${k * 6}-6 0-8Z`), C.magenta, 2.2);
      g.restore();
      g.translate(0, 7);
      face(g, 12, up > 0.1 || wait < 1.1 ? 'grin' : 'sleepy', e.t);
    },
  },
  // A firework on its way down. Reach it before the fuse does, or give it room.
  cracker: {
    r: 21, hp: 4, score: 400, color: C.coral, shade: ROCKET,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      e.y += (e.y < e.a ? 150 : 16) * dt;
      e.x = clamp(e.b + Math.sin(e.t * 2) * 34, 40, 560);
      if (e.t < e.cd) return;
      if (w.player.dead <= 0) for (const [n, v] of [[10, 96], [10, 146]]) w.ring(e.x, e.y, n, v * 0.02, v);
      w.burst(e.x, e.y, C.lemon, 26, 420);
      w.shock(e.x, e.y, 200, C.lemon);
      audio.shatter(3);
      e.y = w.H + 400;
    },
    draw(g, e) {
      const left = clamp((e.cd - e.t) / 2.8, 0, 1);
      if (left < 0.3) g.scale(1 + Math.sin(e.t * 40) * 0.06, 1 + Math.sin(e.t * 40) * 0.06);
      g.strokeStyle = C.white; g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(0, -14); g.quadraticCurveTo(10, -22, 4, -20 - left * 22); g.stroke();
      g.save(); g.translate(4, -20 - left * 22); fill(g, reg(6, 9, e.t * 8, 0.4), THREAT.alt); g.restore();
      for (const k of [-1, 1]) neon(g, poly(k * 9, -14, k * 20, -20, k * 9, 2), C.lemon, 2.2);
      neon(g, ROCKET, C.coral, 3.4);
      within(g, ROCKET, () => { for (let i = 0; i < 4; i++) fill(g, poly(-12, -14 + i * 12, 12, -20 + i * 12, 12, -14 + i * 12, -12, -8 + i * 12), i % 2 ? C.lemon : C.white, 0.85); });
      face(g, 11, left < 0.3 ? 'wow' : 'smile', e.t);
    },
  },
};
