import { C, TAU, THREAT, clamp, face, inner, lerp, mix, neon, poly, rand, reg, type G } from './draw';
import type { Def, Enemy, World } from './entities';
import { CITIZENS, type Citizen } from './citizens';
import { LOCALS, type Local } from './locals';

/**
 * The headline enemies: one makes its debut in each stage, then turns up in
 * tougher company later on. Every one asks for a different answer, and shows
 * what it is about to do before it does it.
 */
export type Foe =
  | 'yoyo' | 'urchin' | 'pinwheel' | 'hat' | 'jaw' | 'sub' | 'dragonfly' | 'snowman' | 'ghost' | 'maestro'
  // things the ones above throw or break into
  | 'jawlet' | 'torpedo' | 'snowball'
  // everyone in El Paso and the three cities after it: see locals.ts and citizens.ts
  | Local | Citizen;

/** What the name card says when one first appears. */
export const CARDS: Partial<Record<Foe, [name: string, tip: string]>> = {
  yoyo: ['YO-YO', 'IT DROPS WHERE THE STRING HANGS'],
  chile: ['HOT CHILE', 'IT SHIVERS, THEN BREATHES FIRE'],
  roadrunner: ['ROADRUNNER', 'EACH SPRINT KICKS UP DUST. FLY HIGH'],
  armadillo: ['ARMADILLO', 'ROLLED UP, IT BOUNCES BOMBS OFF'],
  hydrant: ['FIRE HYDRANT', 'IT SPRAYS STRAIGHT UP. FLY AROUND'],
  apple: ['THE BIG APPLE', 'WHEN THE WORM POPS OUT, IT SHOOTS'],
  rat: ['PIZZA RAT', 'IT STOPS TO THROW PEPPERONI'],
  piston: ['PISTON', 'EVERY STOMP SENDS OUT A RING'],
  welder: ['WELDER', 'SPARKS FLY LEFT AND RIGHT. STAY CENTERED'],
  tire: ['RUNAWAY TIRE', 'IT BOUNCES OFF THE WALLS'],
  avocado: ['AVOCADO', 'IT THROWS ITS PIT HIGH IN THE AIR'],
  snapper: ['PAPARAZZO', 'IT SHOOTS RIGHT AFTER THE FLASH'],
  skater: ['SKATER', 'EVERY JUMP KICKS UP SHOTS. FLY HIGH'],
  urchin: ['SEA URCHIN', 'POP IT BEFORE IT SWELLS UP'],
  pinwheel: ['PINWHEEL', 'DROPS A ROW OF SHOTS. FIND THE GAP'],
  hat: ['MAGIC HAT', 'THE SPARKLES SHOW WHERE IT GOES'],
  jaw: ['JAWBREAKER', 'BIG ONES BREAK INTO TWO'],
  sub: ['SUBMARINE', 'LEAVE THE RED LANE. TORPEDO!'],
  dragonfly: ['DRAGONFLY', 'EVERY DASH LEAVES SHOTS BEHIND'],
  snowman: ['SNOWMAN', 'SHOOT THE SNOWBALL BEFORE IT BURSTS'],
  ghost: ['GHOST', 'YOU CAN ONLY HIT IT WHEN IT IS SOLID'],
  maestro: ['MAESTRO', 'IT SHIELDS THE BAND. TAKE IT OUT FIRST'],
};

const YOYO = { wait: 1.25, drop: 0.42, hang: 0.55, back: 0.7 }, YOYO_LOOP = YOYO.wait + YOYO.drop + YOYO.hang + YOYO.back;
const HAT = { stay: 1.9, away: 0.8 }, HAT_LOOP = HAT.stay + HAT.away;
const GHOST = { solid: 1.9, faded: 1.3 }, GHOST_LOOP = GHOST.solid + GHOST.faded;
const SUB = { lock: 0.75, every: 2.5 }, DASH = { rest: 0.95, go: 0.34 };
const FUSE = 1;

export const hatAway = (e: Enemy) => e.t % HAT_LOOP > HAT.stay;
export const ghostFaded = (e: Enemy) => e.t % GHOST_LOOP > GHOST.solid;
/** Dashed threat-coloured line marking where something is about to go. */
function lane(g: G, x0: number, y0: number, x1: number, y1: number, t: number, alpha: number) {
  g.save();
  g.globalAlpha = alpha;
  g.lineCap = 'butt';
  g.setLineDash([12, 10]);
  g.lineDashOffset = -t * 120;
  g.strokeStyle = THREAT.rim;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.stroke();
  g.restore();
}

export const FOES: Record<Foe, Def> = {
  ...LOCALS,
  ...CITIZENS,
  // Hangs from a string, lines up with you, then drops down it and climbs back.
  yoyo: {
    r: 21, hp: 5, score: 350, color: C.coral,
    shade: reg(12, 22),
    update(e, dt, w) {
      const k = e.t % YOYO_LOOP, top = 92 + w.safeTop;
      if (e.t > YOYO_LOOP * 3) {
        e.y -= 260 * dt;
        return;
      }
      if (k < YOYO.wait) {
        e.y += (top - e.y) * Math.min(1, dt * 6);
        // It stops hunting half a second before the drop, so the line can be trusted.
        if (k < YOYO.wait - 0.55) e.x = clamp(e.x + clamp(w.player.x - e.x, -1, 1) * 130 * dt, 40, 560);
        e.a = 0;
        return;
      }
      const d = k - YOYO.wait, low = w.H * 0.8;
      if (d < YOYO.drop) e.y = lerp(top, low, (d / YOYO.drop) ** 1.6);
      else if (d < YOYO.drop + YOYO.hang) {
        e.y = low;
        if (!e.a) {
          e.a = 1;
          e.sq = 1;
          w.grid.blast(e.x, e.y, 12, 130);
        }
      } else e.y = lerp(low, top, Math.min(1, (d - YOYO.drop - YOYO.hang) / YOYO.back));
    },
    draw(g, e, w) {
      g.strokeStyle = C.white;
      g.lineWidth = 2;
      g.globalAlpha = 0.75;
      g.beginPath();
      g.moveTo(0, -e.y);
      g.lineTo(0, 0);
      g.stroke();
      g.globalAlpha = 1;
      const k = e.t % YOYO_LOOP;
      if (k > YOYO.wait - 0.55 && k < YOYO.wait + YOYO.drop && e.t < YOYO_LOOP * 3) lane(g, 0, 20, 0, w.H * 0.8 - e.y, e.t, 0.9);
      g.save();
      g.rotate(e.t * (k < YOYO.wait ? 2 : 14));
      neon(g, reg(12, 22), C.coral, 3.2);
      inner(g, reg(5, 17, 0, 0.55), C.lemon, 0.8);
      g.restore();
      face(g, 13, k < YOYO.wait ? 'smile' : 'cross', e.t);
    },
  },
  // Harmless until you come close or hit it. Then it swells, and bursts into spikes.
  urchin: {
    r: 20, hp: 5, score: 320, color: C.violet,
    update(e, dt, w) {
      e.x -= (e.a ? 24 : 66) * dt;
      e.y = e.b + Math.sin(e.t * 1.4) * 34;
      if (!e.a && e.x < 580 && (e.hp < e.max || Math.hypot(w.player.x - e.x, w.player.y - e.y) < 175)) e.a = 0.001;
      if (!e.a) return;
      e.a += dt;
      if (e.a < FUSE) return;
      w.burst(e.x, e.y, C.violet, 14, 240);
      if (w.player.dead <= 0) w.ring(e.x, e.y, 9, e.t, 135);
      e.hp = 0;
    },
    tell: (e) => (e.a ? FUSE - e.a : 9),
    draw(g, e) {
      const k = Math.min(1, e.a / FUSE), s = 1 + k * 0.5 + (e.a ? Math.sin(e.t * 40) * 0.05 : 0);
      g.scale(s, s);
      g.save();
      g.rotate(e.t * 0.5);
      neon(g, reg(11, 27, 0, 0.6), e.a && Math.sin(e.t * 30) > 0 ? THREAT.rim : C.violet, 2.8);
      g.restore();
      neon(g, reg(10, 15), mix(C.violet, C.magenta, 0.5), 2.2);
      face(g, 13, e.a ? 'wow' : 'sleepy', e.t, -1);
    },
  },
  // Crosses the screen dropping an even curtain. The gaps are always there.
  pinwheel: {
    r: 22, hp: 5, score: 350, color: C.cyan,
    shade: reg(4, 27, 0, 0.5),
    spin: (e) => e.t * 4 * e.a,
    update(e, dt, w) {
      e.x += e.a * 150 * dt;
      e.y = e.b + Math.sin(e.t * 2) * 12;
      if (e.t > e.cd) {
        e.cd = e.t + 0.62;
        if (w.canFire(e) && e.x > 20 && e.x < 580) w.fire(e.x, e.y + 20, Math.PI / 2, 150);
      }
    },
    draw(g, e) {
      g.save();
      g.rotate(e.t * 4 * e.a);
      for (let i = 0; i < 4; i++) {
        g.save();
        g.rotate((i / 4) * TAU);
        neon(g, poly(0, 0, 0, -28, 20, -18), i % 2 ? C.cyan : C.magenta, 2.6);
        g.restore();
      }
      g.restore();
      neon(g, reg(8, 10), C.white, 2.2);
      face(g, 9, 'grin', e.t);
    },
  },
  // Fires, vanishes, and turns up where the sparkles were.
  hat: {
    r: 24, hp: 6, score: 450, color: C.violet,
    solid: (e) => !hatAway(e),
    update(e, dt, w) {
      const k = e.t % HAT_LOOP;
      if (e.t > HAT_LOOP * 4 - HAT.away) {
        w.burst(e.x, e.y, C.lemon, 10, 160);
        e.hp = 0;
        return;
      }
      if (k < HAT.stay) {
        if (e.vx) {
          e.x = e.a;
          e.y = e.b;
          e.vx = 0;
          e.sq = 1;
          w.burst(e.x, e.y, C.lemon, 9, 170);
        }
        e.y = e.b + Math.sin(e.t * 3) * 8;
        if (e.t > e.cd) {
          e.cd = 1e6;
          e.sq = 1;
          w.aim(e, 3, 0.26, 170);
        }
        return;
      }
      if (!e.vx) {
        // Pick the next spot now, so it can be shown for the whole trip.
        e.vx = 1;
        w.burst(e.x, e.y, C.violet, 9, 170);
        const p = w.player;
        for (let i = 0; i < 12; i++) {
          e.a = rand(545, 290);
          e.b = rand(w.floor - 110, 130 + w.safeTop);
          if (Math.hypot(e.a - p.x, e.b - p.y) > 210) break;
        }
        e.cd = e.t + HAT.away + 1;
      }
      if (Math.random() < dt * 40) w.bit(e.a + rand(26, -26), e.b + rand(26, -26), 0, rand(-30, -80), C.lemon, 0.6, 6, 2);
    },
    tell: (e) => (hatAway(e) ? 9 : e.cd - e.t),
    draw(g, e) {
      if (hatAway(e)) {
        const k = ((e.t % HAT_LOOP) - HAT.stay) / HAT.away;
        g.translate(e.a - e.x, e.b - e.y);
        g.strokeStyle = C.lemon;
        g.lineWidth = 2.6;
        g.globalAlpha = 0.4 + k * 0.6;
        g.setLineDash([7, 7]);
        g.lineDashOffset = -e.t * 40;
        g.stroke(reg(8, 34 - k * 8));
        return;
      }
      neon(g, poly(-20, 12, -16, -26, 16, -26, 20, 12), C.violet, 3);
      neon(g, poly(-17, 2, -18, 11, 18, 11, 17, 2), C.magenta, 2);
      neon(g, poly(-34, 12, 34, 12, 30, 21, -30, 21), C.violet, 2.8);
      const up = 5 * Math.abs(Math.sin(e.t * 4));
      for (const k of [-1, 1]) neon(g, poly(k * 4, -26, k * 13, -26, k * 12, -44 - up, k * 5, -46 - up), C.white, 2.2);
      g.translate(0, -11);
      face(g, 13, 'grin', e.t, -1);
    },
  },
  // Bounces between the walls and breaks in two. Clear the pieces, or be boxed in.
  jaw: {
    r: 31, hp: 9, score: 400, color: C.magenta,
    shade: reg(9, 33),
    spin: (e) => e.t,
    update(e, dt, w) {
      bounce(e, dt, w);
    },
    draw: (g, e) => candy(g, e, 32),
    onDeath(e, w) {
      for (const k of [-1, 1]) {
        const m = w.spawn('jawlet', clamp(e.x + k * 14, 24, 576), e.y);
        m.vx = k * 165;
        m.vy = 78;
      }
    },
  },
  jawlet: {
    r: 19, hp: 3, score: 220, color: C.magenta,
    shade: reg(9, 20),
    spin: (e) => e.t,
    update(e, dt, w) {
      bounce(e, dt, w);
    },
    draw: (g, e) => candy(g, e, 20),
  },
  // Slides to your height, lights up the lane, then sends a torpedo down it.
  sub: {
    r: 29, hp: 8, score: 550, color: C.lemon,
    update(e, dt, w) {
      if (e.t > 13) {
        e.x += 130 * dt;
        return;
      }
      e.x += (e.a - e.x) * Math.min(1, dt * 1.6);
      const k = e.t % SUB.every, lock = SUB.every - SUB.lock;
      if (k < lock) {
        e.y = clamp(e.y + clamp(w.player.y - e.y, -1, 1) * 85 * dt, 110 + w.safeTop, w.floor - 60);
        e.b = 0;
      } else if (k > SUB.every - 0.05 && !e.b && w.player.dead <= 0) {
        e.b = 1;
        e.sq = 1;
        const m = w.spawn('torpedo', e.x - 34, e.y + 5);
        m.vx = -430 * lerp(1, w.speedMul, 0.5);
        w.launch();
      }
    },
    draw(g, e) {
      const k = e.t % SUB.every, wait = SUB.every - SUB.lock;
      if (k > wait && e.t < 13) lane(g, -34, 5, -e.x, 5, e.t, 0.95);
      neon(g, poly(-3, -20, -3, -36, -15, -36, -15, -30, -9, -30, -9, -20), C.white, 2.2);
      neon(g, poly(-14, -16, -10, -25, 12, -25, 15, -16), C.tangerine, 2.4);
      neon(g, poly(28, 0, 40, -13, 40, 13), C.tangerine, 2.4);
      neon(g, poly(-34, 0, -24, -15, 18, -17, 32, 0, 18, 17, -24, 15), C.lemon, 3.2);
      g.translate(-13, 0);
      face(g, 13, k > wait ? 'cross' : 'smile', e.t, -1);
    },
  },
  torpedo: {
    r: 14, hp: 2, score: 80, color: C.tangerine,
    update(e, dt, w) {
      e.x += e.vx * dt;
      if (Math.random() < dt * 40) w.bit(e.x + 20, e.y, rand(120, 40), rand(20, -20), C.white, 0.35, 5, 2);
    },
    draw(g) {
      neon(g, poly(14, 0, 24, -10, 24, 10), C.lemon, 2);
      neon(g, poly(-22, 0, -10, -9, 16, -8, 16, 8, -10, 9), THREAT.rim, 2.8);
      g.fillStyle = C.white;
      g.fillRect(-9, -2.5, 16, 5);
    },
  },
  // Rests, points, dashes. The trail it leaves hangs in the air.
  dragonfly: {
    r: 20, hp: 5, score: 420, color: C.mint,
    shade: poly(-34, -10, 34, -10, 30, 2, 5, 4, 0, 30, -5, 4, -30, 2),
    update(e, dt, w) {
      const loop = DASH.rest + DASH.go, n = Math.floor(e.t / loop), k = e.t % loop;
      if (n >= 6) {
        e.y -= 300 * dt;
        return;
      }
      if (k < DASH.rest) {
        // vx, vy hold where the next dash ends; a counts the dashes.
        if (e.a !== n + 1) {
          e.a = n + 1;
          e.vx = clamp(e.x < 300 ? rand(530, 340) : rand(260, 70), 50, 550);
          e.vy = rand(w.H * 0.46, 120 + w.safeTop);
          e.b = 0;
        }
        return;
      }
      const left = loop - k + dt, step = Math.min(1, dt / left);
      e.x += (e.vx - e.x) * step;
      e.y += (e.vy - e.y) * step;
      if ((k - DASH.rest) / DASH.go > (e.b + 0.5) / 4 && e.b < 4) {
        e.b++;
        if (w.canFire(e)) w.fire(e.x, e.y, Math.PI / 2, 74);
      }
    },
    tell: (e) => DASH.rest - (e.t % (DASH.rest + DASH.go)),
    draw(g, e) {
      const k = e.t % (DASH.rest + DASH.go);
      if (e.a && k > DASH.rest - 0.5 && k < DASH.rest) lane(g, 0, 0, e.vx - e.x, e.vy - e.y, e.t, 0.8);
      const f = Math.sin(e.t * 50) * 0.16;
      for (const s of [-1, 1]) for (const [y, r] of [[-7, -0.2], [2, 0.18]]) {
        g.save();
        g.translate(0, y);
        g.scale(s, 1);
        g.rotate(r + f);
        neon(g, poly(4, -4, 35, -8, 38, 0, 6, 4), C.cyan, 2);
        g.restore();
      }
      neon(g, poly(-5, 4, 5, 4, 3, 33, -3, 33), C.lime, 2.4);
      neon(g, reg(9, 14), C.mint, 3);
      face(g, 12, k > DASH.rest - 0.5 ? 'cross' : 'smile', e.t);
    },
  },
  // Side view, on the ground. Lobs a snowball that bursts at the top of its arc.
  snowman: {
    r: 25, hp: 4, score: 400, color: C.white, ground: true, stand: 26,
    tell: (e) => e.cd - e.t,
    update(e, _dt, w) {
      if (e.t < e.cd) return;
      e.cd = e.t + 3;
      e.sq = 1;
      if (!w.canFire(e)) return;
      const m = w.spawn('snowball', e.x - 14, e.y - 24);
      m.vx = -rand(150, 80);
      m.vy = -Math.sqrt(2 * 300 * (w.floor - w.safeTop) * rand(0.6, 0.42));
      m.b = -m.vy / 300;
      w.launch();
    },
    draw(g, e) {
      neon(g, reg(10, 22), C.white, 3, '#8f9ad8');
      g.translate(0, 6);
      for (const y of [-6, 3]) {
        g.fillStyle = C.ink;
        g.fillRect(-2, y, 4, 4);
      }
      g.translate(0, -31);
      neon(g, reg(10, 15), C.white, 2.8, '#8f9ad8');
      neon(g, poly(-13, -12, 13, -12, 9, -17, 8, -29, -8, -29, -9, -17), C.magenta, 2.4);
      neon(g, poly(-6, 1, -24, 4, -6, 6), C.tangerine, 2);
      face(g, 11, 'cross', e.t, -1);
    },
  },
  snowball: {
    r: 17, hp: 2, score: 150, color: C.white,
    tell: (e) => e.b - e.t,
    update(e, dt, w) {
      e.vy += 300 * dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.t < e.b) return;
      w.burst(e.x, e.y, C.white, 12, 220);
      if (w.player.dead <= 0) w.ring(e.x, e.y, 7, e.x, 125);
      e.hp = 0;
    },
    draw(g, e) {
      g.rotate(e.t * 5);
      neon(g, reg(9, 17), C.white, 3, '#8f9ad8');
      inner(g, reg(6, 10), C.cyan, 0.8);
    },
  },
  // Fades in and out. Solid, it shoots and can be shot; faded, neither.
  ghost: {
    r: 23, hp: 6, score: 500, color: C.white,
    solid: (e) => !ghostFaded(e),
    shade: poly(-20, 20, -20, -8, 0, -26, 20, -8, 20, 20),
    update(e, dt, w) {
      if (e.t > GHOST_LOOP * 4) {
        e.y -= 150 * dt;
        return;
      }
      const faded = ghostFaded(e);
      e.x = clamp(e.x + clamp(w.player.x - e.x, -1, 1) * (faded ? 150 : 45) * dt, 34, 566);
      e.y += (e.b + Math.sin(e.t * 1.7) * 40 - e.y) * Math.min(1, dt * 1.6);
      const turn = Math.floor(e.t / GHOST_LOOP) + 1;
      if (!faded && e.a !== turn && e.t % GHOST_LOOP > 0.75) {
        e.a = turn;
        e.sq = 1;
        w.aim(e, 5, 0.3, 150);
      }
    },
    tell: (e) => (e.a !== Math.floor(e.t / GHOST_LOOP) + 1 ? 0.75 - (e.t % GHOST_LOOP) : 9),
    draw(g, e) {
      const faded = ghostFaded(e), hem = Math.sin(e.t * 7) * 3;
      const p = poly(-21, 22 + hem, -21, -8, -12, -23, 0, -27, 12, -23, 21, -8, 21, 22 - hem, 10, 15, 0, 23, -10, 15);
      if (faded) {
        g.globalAlpha = 0.38;
        g.setLineDash([6, 7]);
        g.strokeStyle = C.white;
        g.lineWidth = 2.4;
        g.stroke(p);
        g.setLineDash([]);
        face(g, 16, 'sleepy', e.t);
        return;
      }
      neon(g, p, C.white, 3, '#7f78c4');
      g.translate(0, -5);
      face(g, 17, 'grin', e.t);
    },
  },
  // Hangs back and keeps everyone near it safe. See `World.guard`.
  maestro: {
    r: 25, hp: 9, score: 700, color: C.lime,
    tell: (e) => e.cd - e.t,
    update(e, dt, w) {
      if (e.t > 15) {
        e.x += 120 * dt;
        return;
      }
      e.x += (e.a - e.x) * Math.min(1, dt * 1.5);
      e.y = e.b + Math.sin(e.t * 1.1) * 46;
      if (e.t > e.cd) {
        e.cd = e.t + 2.6;
        w.aim(e, 2, 0.4, 165);
      }
    },
    draw(g, e) {
      const beat = Math.sin(e.t * 5.5);
      neon(g, poly(-22, 26, -16, -6, 0, 2, 16, -6, 22, 26, 8, 18, 0, 28, -8, 18), C.violet, 2.8);
      neon(g, poly(-5, 0, 5, 0, 7, 8, 0, 4, -7, 8), C.lemon, 2);
      g.save();
      g.translate(-18, 2);
      g.rotate(-0.9 + beat * 0.6);
      neon(g, poly(-2, 0, -1, -32, 1, -32, 2, 0), C.white, 2);
      g.restore();
      g.translate(0, -15);
      neon(g, reg(10, 15), C.lime, 3);
      neon(g, poly(-13, -9, -18, -20, -6, -17, 0, -25, 6, -17, 18, -20, 13, -9), C.white, 2.2);
      face(g, 12, 'cross', e.t, -1);
    },
  },
};

function bounce(e: Enemy, dt: number, w: World) {
  const v = lerp(1, w.speedMul, 0.5);
  e.x += e.vx * v * dt;
  e.y += e.vy * v * dt;
  if ((e.x < 34 && e.vx < 0) || (e.x > 566 && e.vx > 0)) {
    e.vx *= -1;
    e.sq = 1;
  }
}
function candy(g: G, e: Enemy, r: number) {
  g.save();
  g.rotate(e.t);
  neon(g, reg(9, r), C.magenta, 3.4);
  for (let i = 0; i < 3; i++) {
    g.save();
    g.rotate((i / 3) * TAU);
    inner(g, poly(0, -r * 0.35, r * 0.3, -r * 0.8, -r * 0.3, -r * 0.8), i ? C.cyan : C.lemon, 0.9);
    g.restore();
  }
  g.restore();
  face(g, r * 0.6, 'cross', e.t);
}
