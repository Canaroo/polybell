import { audio } from './audio';
import { TUNING } from './config';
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
          e.wave = true;
          w.waveSize++;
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
    .clouds([2.4, 0.5], [16, 0.3], [30, 0.7], [52, 0.4])
    .darts(6.5, 5, 0.2, 1)
    .darts(10, 6, 0.8, -1)
    .tanks(13.5, 2, 0.35, 0.65)
    .darts(16, 4, 0.5, 1, 2)
    .wave(18, 'puff', 1, 0, 0.5)
    .wave(20, 'tile', 2, 0.8, 0.25, 0.75)
    .darts(25, 6, 0.1, 1, 3)
    .darts(27, 6, 0.9, -1, 3)
    .charm(29, 5, 0.5)
    .tanks(31, 3, 0.25, 0.75)
    .wave(33, 'puff', 2, 0.6, 0.25, 0.75)
    .darts(35.5, 6, 0.5, -1, 2)
    .wave(39, 'factory', 1, 0, 0.5)
    .midBoss(43.5)
    .wave(44, 'puff', 2, 0.5, 0.3, 0.7)
    .darts(48, 8, 0.15, 1, 2, 180)
    .darts(50, 8, 0.85, -1, 2, 180)
    .wave(53, 'factory', 1, 0, 0.25)
    .wave(54, 'tank', 2, 0.6, 0.6, 0.8, (e) => (e.vx = -30))
    .wave(56, 'puff', 2, 0.6, 0.7, 0.3)
    .done();
}

function skyway() {
  return new Timeline()
    .clouds([6, 0.5], [20, 0.3], [34, 0.7], [54, 0.4])
    .planes(3, 5, 0.12)
    .planes(5.5, 5, 0.88)
    .wave(8, 'turret', 2, 1.2, 0.3, 0.7)
    .wave(11, 'star', 2, 0.9, 0.3, 0.7)
    .planes(15, 6, 0.3)
    .planes(15.6, 6, 0.7)
    .tanks(19, 3, 0.2, 0.8, 40)
    .wave(24.5, 'puff', 1, 0, 0.5)
    .wave(22, 'star', 3, 0.8, 0.2, 0.8)
    .wave(27, 'turret', 3, 0.7, 0.2, 0.8, (e, i) => (e.b = i % 2 ? -1 : 1))
    .planes(29, 7, 0.08)
    .planes(32, 7, 0.92)
    .charm(34, 6, 0.35)
    .wave(35, 'puff', 2, 0.4, 0.25, 0.75)
    .wave(37, 'tile', 3, 0.6, 0.25, 0.75)
    .wave(41, 'factory', 1, 0, 0.6)
    .midBoss(43.5)
    .wave(47, 'puff', 3, 0.5, 0.2, 0.8)
    .planes(49, 8, 0.1, 0.24)
    .planes(52, 8, 0.9, 0.24)
    .wave(52, 'factory', 1, 0, 0.35)
    .tanks(55, 3, 0.3, 0.8, 45)
    .wave(59, 'star', 3, 0.5, 0.25, 0.75)
    .done();
}

function factory() {
  return new Timeline()
    .clouds([5, 0.6], [20, 0.35], [35, 0.65], [56, 0.5])
    .caterpillar(3, 0.5, 170)
    .wave(7, 'turret', 2, 0.6, 0.25, 0.75, (e, i) => (e.b = i ? -1 : 1))
    .wave(9, 'heart', 3, 0.9, 0.2, 0.8)
    .wave(13, 'guard', 1, 0, 0.5)
    .planes(15, 5, 0.12)
    .tanks(16, 3, 0.2, 0.8, 50)
    .caterpillar(18, 0.3, 120, 7)
    .caterpillar(20, 0.7, -120, 7)
    .charm(22, 5, 0.5)
    .wave(25, 'heart', 4, 0.7, 0.85, 0.15)
    .wave(28, 'factory', 1, 0, 0.35)
    .wave(30, 'guard', 2, 0.5, 0.3, 0.7)
    .wave(36, 'tile', 4, 0.5, 0.2, 0.8)
    .planes(38, 7, 0.1, 0.26)
    .planes(39, 7, 0.9, 0.26)
    .midBoss(43.5)
    .wave(44, 'guard', 2, 0.4, 0.25, 0.75)
    .wave(45, 'puff', 2, 0.4, 0.4, 0.6)
    .wave(50, 'factory', 2, 1.2, 0.25, 0.72)
    .darts(53, 9, 0.5, -1, 2, 230)
    .caterpillar(57, 0.3, 130, 7)
    .caterpillar(58, 0.7, -130, 7)
    .wave(63, 'heart', 4, 0.5, 0.2, 0.8)
    .wave(65, 'guard', 1, 0, 0.5)
    .done();
}

/** Side view. Fish and brollies take a spot along the ground or sky; the rest take a height. */
function bay() {
  return new Timeline()
    .clouds([3, 0.4], [17, 0.3], [32, 0.6], [53, 0.35])
    .gulls(3, 5, 0.3)
    .gulls(6, 5, 0.7)
    .wave(9, 'crab', 2, 1.4, 0.5)
    .wave(11, 'fish', 2, 1, 0.85, 0.6)
    .charm(14, 7, 0.3)
    .wave(16, 'balloon', 1, 0, 0.35)
    .gulls(19, 6, 0.6, 3)
    .wave(22, 'fish', 3, 0.8, 0.9, 0.5)
    .wave(25, 'popper', 2, 1.6, 0.5)
    .wave(28, 'balloon', 2, 0.8, 0.2, 0.6)
    .wave(30.5, 'fish', 2, 0.8, 0.7, 0.4)
    .gulls(33, 6, 0.25, 3)
    .wave(35, 'crab', 3, 1, 0.5)
    .wave(39, 'factory', 1, 0, 0.5)
    .midBoss(43.5)
    .gulls(44.5, 7, 0.2, 3)
    .gulls(46, 7, 0.75, 3)
    .wave(49, 'fish', 4, 0.7, 0.92, 0.45)
    .charm(50, 6, 0.4)
    .wave(52, 'popper', 2, 1.4, 0.5)
    .wave(54, 'balloon', 2, 0.6, 0.65, 0.25)
    .wave(58, 'crab', 2, 1, 0.5)
    .gulls(58, 7, 0.45, 2)
    .done();
}

function carnival() {
  return new Timeline()
    .clouds([5, 0.4], [19, 0.6], [34, 0.3], [55, 0.5])
    .wave(3, 'kite', 4, 0.5, 0.45)
    .wave(7, 'brolly', 3, 0.7, 0.5, 0.9)
    .wave(10, 'popper', 2, 1.5, 0.5)
    .wave(13, 'heart', 3, 0.7, 0.2, 0.8)
    .charm(16, 5, 0.3)
    .wave(17, 'balloon', 2, 0.7, 0.25, 0.65)
    .wave(20, 'kite', 5, 0.45, 0.55)
    .wave(24, 'crab', 3, 0.9, 0.5)
    .wave(28.5, 'kite', 4, 0.4, 0.35)
    .wave(26, 'brolly', 4, 0.5, 0.92, 0.45)
    .wave(30, 'factory', 1, 0, 0.5)
    .wave(33, 'fish', 3, 0.7, 0.9, 0.55)
    .wave(36, 'kite', 6, 0.4, 0.4)
    .wave(39, 'popper', 2, 1.2, 0.5)
    .midBoss(43.5)
    .wave(44.5, 'brolly', 4, 0.5, 0.5, 0.95)
    .wave(48, 'balloon', 3, 0.6, 0.15, 0.7)
    .charm(50, 7, 0.4)
    .wave(52, 'heart', 4, 0.5, 0.8, 0.15)
    .wave(54, 'popper', 3, 1, 0.5)
    .wave(57, 'kite', 7, 0.36, 0.5)
    .wave(60, 'crab', 3, 0.8, 0.5)
    .done();
}

function reef() {
  return new Timeline()
    .clouds([5, 0.4], [21, 0.6], [35, 0.3], [55, 0.5])
    .wave(2.5, 'jelly', 3, 0.9, 0.25, 0.75)
    .wave(7, 'fish', 3, 0.6, 0.85, 0.5)
    .gulls(9.5, 6, 0.3, 3)
    .wave(12, 'crab', 3, 1, 0.5)
    .wave(14, 'jelly', 3, 0.7, 0.8, 0.3)
    .charm(17, 6, 0.3)
    .wave(18, 'balloon', 2, 0.6, 0.2, 0.65)
    .gulls(21, 7, 0.75, 2)
    .wave(24, 'fish', 4, 0.5, 0.9, 0.4)
    .wave(26.5, 'popper', 3, 1, 0.5)
    .wave(29, 'jelly', 4, 0.6, 0.2, 0.8)
    .wave(33, 'factory', 1, 0, 0.5)
    .gulls(35, 7, 0.4, 2)
    .wave(38, 'fish', 3, 0.5, 0.8, 0.4)
    .wave(39, 'crab', 2, 0.9, 0.5)
    .midBoss(43.5)
    .wave(44.5, 'jelly', 4, 0.5, 0.75, 0.2)
    .gulls(48, 8, 0.6, 2)
    .wave(50, 'popper', 2, 1.1, 0.5)
    .charm(51, 5, 0.4)
    .wave(52.5, 'balloon', 3, 0.5, 0.15, 0.7)
    .wave(56, 'fish', 5, 0.45, 0.92, 0.4)
    .wave(58, 'jelly', 3, 0.5, 0.3, 0.7)
    .wave(60, 'crab', 3, 0.8, 0.5)
    .done();
}

function garden() {
  return new Timeline()
    .clouds([5, 0.5], [21, 0.3], [35, 0.7], [56, 0.45])
    .wave(2.5, 'bee', 3, 0.7, 0.25, 0.75)
    .caterpillar(6, 0.4, 150, 7)
    .tanks(8.5, 3, 0.2, 0.8, 45)
    .wave(11, 'bee', 4, 0.5, 0.8, 0.2)
    .wave(14, 'turret', 2, 0.8, 0.25, 0.75, (e, i) => (e.b = i ? -1 : 1))
    .wave(16, 'star', 3, 0.7, 0.25, 0.75)
    .charm(19, 7, 0.5)
    .caterpillar(20, 0.7, -140, 8)
    .wave(23, 'guard', 1, 0, 0.5)
    .wave(25, 'tile', 3, 0.5, 0.2, 0.8)
    .wave(27, 'bee', 5, 0.45, 0.15, 0.85)
    .wave(31, 'puff', 2, 0.4, 0.25, 0.75)
    .wave(32.5, 'factory', 1, 0, 0.65)
    .planes(35, 7, 0.1, 0.28)
    .planes(36, 7, 0.9, 0.28)
    .wave(39, 'turret', 3, 0.7, 0.2, 0.8, (e, i) => (e.b = i % 2 ? -1 : 1))
    .midBoss(43.5)
    .wave(44.5, 'bee', 5, 0.4, 0.85, 0.15)
    .caterpillar(48, 0.3, 130, 8)
    .caterpillar(49, 0.7, -130, 8)
    .wave(52, 'tile', 4, 0.4, 0.2, 0.8)
    .wave(54, 'guard', 2, 0.4, 0.3, 0.7)
    .tanks(57, 3, 0.25, 0.75, 55)
    .wave(59, 'bee', 6, 0.4, 0.2, 0.8)
    .wave(62, 'star', 3, 0.5, 0.75, 0.25)
    .done();
}

function peaks() {
  return new Timeline()
    .clouds([5, 0.5], [20, 0.3], [35, 0.6], [55, 0.4])
    .wave(2.5, 'kite', 5, 0.4, 0.4)
    .wave(5.5, 'flake', 2, 0.9, 0.25, 0.7)
    .wave(9, 'crab', 3, 0.9, 0.5)
    .wave(11, 'brolly', 4, 0.5, 0.5, 0.95)
    .wave(14, 'heart', 3, 0.5, 0.2, 0.8)
    .charm(17, 5, 0.3)
    .wave(17.5, 'flake', 2, 0.6, 0.75, 0.2)
    .wave(20, 'popper', 3, 1, 0.5)
    .wave(22, 'kite', 6, 0.36, 0.6)
    .wave(26, 'fish', 4, 0.5, 0.9, 0.45)
    .wave(28.5, 'balloon', 3, 0.5, 0.15, 0.7)
    .wave(32, 'factory', 1, 0, 0.5)
    .wave(34, 'flake', 3, 0.6, 0.15, 0.8)
    .wave(37.5, 'brolly', 5, 0.4, 0.95, 0.45)
    .wave(39, 'crab', 2, 0.8, 0.5)
    .midBoss(43.5)
    .wave(44.5, 'kite', 7, 0.34, 0.5)
    .wave(47.5, 'heart', 4, 0.45, 0.8, 0.15)
    .wave(50, 'flake', 3, 0.5, 0.75, 0.2)
    .charm(52, 6, 0.4)
    .wave(53, 'popper', 3, 0.9, 0.5)
    .wave(56, 'gull', 8, 0.34, 0.3, 0.3, (e, i) => (e.cd = i % 2 ? 99 : 0.8))
    .wave(58.5, 'brolly', 4, 0.4, 0.5, 0.9)
    .wave(60, 'flake', 2, 0.5, 0.3, 0.65)
    .done();
}

function arcade() {
  /** Ranks of invaders: `rows` lines of `cols`, marching in step. */
  const block = (l: Timeline, t: number, cols: number, rows: number, x0: number, x1: number) => {
    for (let r = 0; r < rows; r++) l.wave(t + r * 1.05, 'invader', cols, 0, x0, x1, (e) => {
      e.t = (r * 1.05) / TUNING.difficulty.pace;
      e.cd += e.t;
    });
    return l;
  };
  const l = new Timeline()
    .clouds([6, 0.5], [21, 0.7], [35, 0.3], [56, 0.5])
    .wave(8, 'turret', 2, 0.6, 0.25, 0.75, (e, i) => (e.b = i ? -1 : 1))
    .darts(10, 8, 0.15, 1, 2, 210)
    .wave(13, 'guard', 2, 0.4, 0.3, 0.7)
    .charm(18, 5, 0.5)
    .planes(17, 7, 0.1, 0.26)
    .planes(18, 7, 0.9, 0.26)
    .wave(20, 'tile', 4, 0.4, 0.2, 0.8)
    .wave(28, 'heart', 4, 0.45, 0.85, 0.15)
    .wave(30, 'factory', 2, 1, 0.28, 0.72)
    .wave(34, 'bee', 5, 0.4, 0.2, 0.8)
    .darts(37, 9, 0.85, -1, 2, 230)
    .tanks(39, 3, 0.2, 0.8, 55)
    .midBoss(43.5)
    .wave(49, 'guard', 2, 0.4, 0.25, 0.75)
    .wave(51, 'turret', 3, 0.6, 0.2, 0.8, (e, i) => (e.b = i % 2 ? -1 : 1))
    .charm(53, 6, 0.4)
    .wave(53, 'star', 3, 0.5, 0.2, 0.8)
    .planes(56, 8, 0.1, 0.24)
    .planes(56.6, 8, 0.9, 0.24)
    .wave(59, 'heart', 4, 0.4, 0.15, 0.85);
  block(l, 2.5, 5, 2, 0.25, 0.75);
  block(l, 23, 6, 2, 0.2, 0.8);
  block(l, 45, 5, 3, 0.25, 0.75);
  block(l, 62, 6, 2, 0.2, 0.8);
  return l.done();
}

function musicBox() {
  return new Timeline()
    .clouds([5, 0.4], [20, 0.6], [35, 0.3], [57, 0.5])
    .wave(2.5, 'note', 3, 0.7, 0.2, 0.8)
    .wave(6, 'kite', 6, 0.36, 0.5)
    .wave(9, 'popper', 3, 0.9, 0.5)
    .wave(11, 'flake', 2, 0.5, 0.25, 0.7)
    .wave(14, 'note', 4, 0.5, 0.85, 0.15)
    .charm(17, 5, 0.3)
    .wave(18, 'brolly', 5, 0.4, 0.5, 0.95)
    .wave(20.5, 'crab', 3, 0.8, 0.5)
    .wave(22.5, 'heart', 4, 0.45, 0.2, 0.8)
    .wave(26, 'jelly', 4, 0.5, 0.2, 0.8)
    .wave(29, 'note', 4, 0.45, 0.15, 0.85)
    .wave(32, 'factory', 1, 0, 0.5)
    .wave(34, 'balloon', 3, 0.4, 0.7, 0.15)
    .wave(37, 'fish', 5, 0.4, 0.9, 0.4)
    .wave(39.5, 'popper', 2, 0.8, 0.5)
    .midBoss(43.5)
    .wave(44.5, 'note', 5, 0.4, 0.8, 0.15)
    .gulls(48, 9, 0.3, 2)
    .wave(50, 'flake', 3, 0.5, 0.2, 0.75)
    .charm(52, 6, 0.4)
    .wave(53.5, 'heart', 4, 0.4, 0.8, 0.2)
    .wave(56, 'popper', 3, 0.8, 0.5)
    .wave(58, 'kite', 8, 0.32, 0.5)
    .wave(61, 'note', 4, 0.4, 0.2, 0.8)
    .wave(63, 'jelly', 3, 0.5, 0.75, 0.3)
    .done();
}

export const STAGES = [playground, bay, skyway, carnival, factory, reef, garden, peaks, arcade, musicBox];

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
    this.t += dt * TUNING.difficulty.pace * (1 + Math.min(this.loop, 4) * 0.14);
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
