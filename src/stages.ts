import { audio } from './audio';
import { midBoss, stageBoss } from './roster';
import { W, type Enemy, type Kind, type World } from './entities';

interface Cue { t: number; run(w: World): void; heavy?: { x: number; ground: boolean } }
/** Enemies dangerous enough to be announced before they arrive. */
const HEAVY = new Set<Kind>(['factory', 'guard', 'cater', 'heart']);
const NOTICE = 1.2;
type Tweak = (e: Enemy, i: number) => void;

/** A tiny scheduling language: each call adds spawns to the stage's timeline. */
class Timeline {
  readonly cues: Cue[] = [];
  /** n enemies, `gap` seconds apart, spread from x0 to x1 (0-1 across the screen). */
  wave(t: number, kind: Kind, n: number, gap: number, x0: number, x1 = x0, tweak?: Tweak) {
    for (let i = 0; i < n; i++) {
      const x = (n > 1 ? x0 + ((x1 - x0) * i) / (n - 1) : x0) * W;
      this.cues.push({
        t: t + i * gap,
        heavy: HEAVY.has(kind) && (i === 0 || gap > 0) ? { x, ground: kind === 'factory' } : undefined,
        run: (w) => {
          const e = w.enter(kind, x);
          tweak?.(e, i);
        },
      });
    }
    return this;
  }
  clouds(...at: [t: number, x: number][]) {
    for (const [t, x] of at) this.cues.push({ t, run: (w) => w.addCloud(x * W) });
    return this;
  }
  /** A fixed upgrade: 5 rapid fire, 6 big bombs, 7 gem magnet. */
  charm(t: number, kind: number, x: number) {
    this.cues.push({ t, run: (w) => w.addCharm(kind, x * W) });
    return this;
  }
  // Side view: positions run from the top of the sky (0) to the ground (1).
  gulls(t: number, n: number, x: number, shooter = 0) {
    return this.wave(t, 'gull', n, 0.38, x, x, (e, i) => {
      if (shooter && i % shooter === 0) e.cd = 0.9;
    });
  }
  /** Darts that bounce between the walls. Every `shooter`-th one fires. */
  darts(t: number, n: number, x: number, dir: number, shooter = 0, speed = 150) {
    return this.wave(t, 'dart', n, 0.42, x, x, (e, i) => {
      e.vx = dir * speed;
      e.vy = 95;
      e.a = shooter && i % shooter === 0 ? 1 : 0;
    });
  }
  tanks(t: number, n: number, x0: number, x1: number, march = 28) {
    return this.wave(t, 'tank', n, 0.5, x0, x1, (e, i) => (e.vx = i % 2 ? -march : march));
  }
  planes(t: number, n: number, x: number, gap = 0.32) {
    return this.wave(t, 'plane', n, gap, x);
  }
  /** The clock stops while a mid-boss is on screen, so nothing piles up behind it. */
  midBoss(t: number) {
    this.cues.push({ t, run: (w) => (w.boss = midBoss(w.stage, w.loop)) });
    return this;
  }
  caterpillar(t: number, x: number, swing: number, n = 6) {
    return this.wave(t, 'cater', n, 0, x, x, (e, i) => {
      e.a = i;
      e.vx = swing;
    });
  }
  done() {
    return this.cues.sort((a, b) => a.t - b.t);
  }
}

function playground() {
  return new Timeline()
    .clouds([0.4, 0.5], [2.2, 0.28], [4, 0.72])
    .darts(6, 5, 0.2, 1)
    .darts(10, 5, 0.8, -1)
    .clouds([10, 0.4], [16, 0.65])
    .tanks(13.5, 2, 0.35, 0.65)
    .wave(18, 'puff', 1, 0, 0.5)
    .wave(20, 'tile', 2, 0.8, 0.25, 0.75)
    .clouds([23, 0.25], [25, 0.75])
    .darts(25, 6, 0.1, 1, 3)
    .darts(27, 6, 0.9, -1, 3)
    .charm(29, 5, 0.5)
    .tanks(31, 3, 0.25, 0.75)
    .wave(33, 'puff', 2, 0.6, 0.25, 0.75)
    .clouds([36, 0.5], [41, 0.3])
    .wave(39, 'factory', 1, 0, 0.5)
    .midBoss(43.5)
    .wave(44, 'puff', 2, 0.5, 0.3, 0.7)
    .clouds([48, 0.5], [51, 0.2])
    .darts(48, 8, 0.15, 1, 2, 180)
    .darts(50, 8, 0.85, -1, 2, 180)
    .wave(53, 'factory', 1, 0, 0.25)
    .wave(54, 'tank', 2, 0.6, 0.6, 0.8, (e) => (e.vx = -30))
    .clouds([57, 0.6])
    .done();
}

function skyway() {
  return new Timeline()
    .clouds([0.4, 0.35], [2, 0.65])
    .planes(3, 5, 0.12)
    .planes(5.5, 5, 0.88)
    .wave(8, 'turret', 2, 1.2, 0.3, 0.7)
    .clouds([10, 0.5], [15, 0.25])
    .wave(11, 'star', 2, 0.9, 0.3, 0.7)
    .planes(15, 6, 0.3)
    .planes(15.6, 6, 0.7)
    .tanks(19, 3, 0.2, 0.8, 40)
    .clouds([21, 0.7], [27, 0.4])
    .wave(22, 'star', 3, 0.8, 0.2, 0.8)
    .wave(27, 'turret', 3, 0.7, 0.2, 0.8, (e, i) => (e.b = i % 2 ? -1 : 1))
    .planes(29, 7, 0.08)
    .planes(32, 7, 0.92)
    .clouds([34, 0.5], [39, 0.75])
    .charm(34, 6, 0.35)
    .wave(35, 'puff', 2, 0.4, 0.25, 0.75)
    .wave(37, 'tile', 3, 0.6, 0.25, 0.75)
    .wave(41, 'factory', 1, 0, 0.6)
    .clouds([44, 0.5], [49, 0.35])
    .midBoss(43.5)
    .wave(47, 'puff', 3, 0.5, 0.2, 0.8)
    .planes(49, 8, 0.1, 0.24)
    .planes(52, 8, 0.9, 0.24)
    .wave(52, 'factory', 1, 0, 0.35)
    .tanks(55, 3, 0.3, 0.8, 45)
    .clouds([57, 0.65], [60, 0.3])
    .wave(59, 'star', 3, 0.5, 0.25, 0.75)
    .done();
}

function factory() {
  return new Timeline()
    .clouds([0.4, 0.3], [2, 0.7])
    .caterpillar(3, 0.5, 170)
    .wave(7, 'turret', 2, 0.6, 0.25, 0.75, (e, i) => (e.b = i ? -1 : 1))
    .wave(9, 'heart', 3, 0.9, 0.2, 0.8)
    .clouds([12, 0.55], [17, 0.3])
    .wave(13, 'guard', 1, 0, 0.5)
    .tanks(16, 3, 0.2, 0.8, 50)
    .caterpillar(18, 0.3, 120, 7)
    .caterpillar(20, 0.7, -120, 7)
    .clouds([24, 0.7], [28, 0.4])
    .charm(22, 5, 0.5)
    .wave(25, 'heart', 4, 0.7, 0.85, 0.15)
    .wave(28, 'factory', 1, 0, 0.35)
    .wave(30, 'guard', 2, 0.5, 0.3, 0.7)
    .clouds([35, 0.5], [40, 0.25])
    .wave(36, 'tile', 4, 0.5, 0.2, 0.8)
    .planes(38, 7, 0.1, 0.26)
    .planes(39, 7, 0.9, 0.26)
    .midBoss(43.5)
    .wave(44, 'guard', 2, 0.4, 0.25, 0.75)
    .wave(45, 'puff', 2, 0.4, 0.4, 0.6)
    .clouds([48, 0.5], [52, 0.75])
    .wave(50, 'factory', 2, 1.2, 0.25, 0.72)
    .darts(53, 9, 0.5, -1, 2, 230)
    .caterpillar(57, 0.3, 130, 7)
    .caterpillar(58, 0.7, -130, 7)
    .clouds([61, 0.3], [64, 0.6])
    .wave(63, 'heart', 4, 0.5, 0.2, 0.8)
    .wave(65, 'guard', 1, 0, 0.5)
    .done();
}

/** Side view. Fish and brollies take a spot along the ground or sky; the rest take a height. */
function bay() {
  return new Timeline()
    .clouds([0.4, 0.4], [2.4, 0.65], [5, 0.25])
    .gulls(3, 5, 0.3)
    .gulls(6, 5, 0.7)
    .wave(9, 'crab', 2, 1.4, 0.5)
    .wave(11, 'fish', 2, 1, 0.85, 0.6)
    .clouds([12, 0.3], [15, 0.6])
    .charm(14, 7, 0.3)
    .wave(16, 'balloon', 1, 0, 0.35)
    .gulls(19, 6, 0.6, 3)
    .wave(22, 'fish', 3, 0.8, 0.9, 0.5)
    .clouds([23, 0.25], [26, 0.5])
    .wave(25, 'popper', 2, 1.6, 0.5)
    .wave(28, 'balloon', 2, 0.8, 0.2, 0.6)
    .gulls(33, 6, 0.25, 3)
    .wave(35, 'crab', 3, 1, 0.5)
    .clouds([36, 0.6], [40, 0.3])
    .wave(39, 'factory', 1, 0, 0.5)
    .midBoss(43.5)
    .gulls(44.5, 7, 0.2, 3)
    .gulls(46, 7, 0.75, 3)
    .clouds([47, 0.4], [50, 0.65])
    .wave(49, 'fish', 4, 0.7, 0.92, 0.45)
    .charm(50, 6, 0.4)
    .wave(52, 'popper', 2, 1.4, 0.5)
    .wave(54, 'balloon', 2, 0.6, 0.65, 0.25)
    .clouds([56, 0.35])
    .wave(58, 'crab', 2, 1, 0.5)
    .done();
}

function carnival() {
  return new Timeline()
    .clouds([0.4, 0.5], [2.2, 0.25])
    .wave(3, 'kite', 4, 0.5, 0.45)
    .wave(7, 'brolly', 3, 0.7, 0.5, 0.9)
    .wave(10, 'popper', 2, 1.5, 0.5)
    .clouds([10, 0.65], [13, 0.3])
    .wave(13, 'heart', 3, 0.7, 0.2, 0.8)
    .charm(16, 5, 0.3)
    .wave(17, 'balloon', 2, 0.7, 0.25, 0.65)
    .wave(20, 'kite', 5, 0.45, 0.55)
    .clouds([22, 0.4], [26, 0.6])
    .wave(24, 'crab', 3, 0.9, 0.5)
    .wave(26, 'brolly', 4, 0.5, 0.92, 0.45)
    .wave(30, 'factory', 1, 0, 0.5)
    .wave(33, 'fish', 3, 0.7, 0.9, 0.55)
    .clouds([35, 0.3], [40, 0.55])
    .wave(36, 'kite', 6, 0.4, 0.4)
    .wave(39, 'popper', 2, 1.2, 0.5)
    .midBoss(43.5)
    .wave(44.5, 'brolly', 4, 0.5, 0.5, 0.95)
    .clouds([47, 0.35], [51, 0.6])
    .wave(48, 'balloon', 3, 0.6, 0.15, 0.7)
    .charm(50, 7, 0.4)
    .wave(52, 'heart', 4, 0.5, 0.8, 0.15)
    .wave(54, 'popper', 3, 1, 0.5)
    .wave(57, 'kite', 7, 0.36, 0.5)
    .clouds([58, 0.4])
    .wave(60, 'crab', 3, 0.8, 0.5)
    .done();
}

export const STAGES = [
  playground, bay, skyway, carnival, factory,
];

/** Walks a timeline, then raises the alarm and brings on the boss. */
export class StageRunner {
  t = 0;
  /** Counts up once the waves are over; -1 before that. */
  warning = -1;
  private i = 0;
  private quietFor = 0;
  private readonly cues: Cue[];

  /** Boss Rush skips the waves and shortens the alarm. */
  constructor(private stage: number, private loop: number, rush = false) {
    this.cues = rush ? [] : STAGES[stage]();
    if (rush) this.warning = 0.8;
  }
  /** Heavy arrivals in the next moment: where, and how close (1 = far off, 0 = now). */
  incoming(): { x: number; ground: boolean; k: number }[] {
    const out = [];
    for (let i = this.i; i < this.cues.length && this.cues[i].t < this.t + NOTICE; i++) {
      const { heavy, t } = this.cues[i];
      if (heavy) out.push({ ...heavy, k: (t - this.t) / NOTICE });
    }
    return out;
  }
  /** Returns true on the step the boss arrives. */
  update(dt: number, w: World): boolean {
    if (w.boss) return false;
    // Loop+ plays the same score faster.
    this.t += dt * (1 + Math.min(this.loop, 4) * 0.14);
    while (this.i < this.cues.length && this.cues[this.i].t <= this.t) this.cues[this.i++].run(w);
    if (this.i < this.cues.length) return false;
    if (this.warning < 0) {
      this.quietFor += dt;
      const airClear = w.enemies.length === 0;
      if ((airClear && this.quietFor > 1.5) || this.quietFor > 11) {
        this.warning = 0;
        audio.warn();
      }
      return false;
    }
    const before = this.warning;
    this.warning += dt;
    if (before < 1.2 && this.warning >= 1.2) audio.warn();
    if (this.warning < 2.6) return false;
    w.boss = stageBoss(this.stage, this.loop);
    return true;
  }
}
