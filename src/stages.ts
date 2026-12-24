import { audio } from './audio';
import { TUNING } from './config';
import { buzz } from './haptics';
import { midBoss, stageBoss } from './roster';
import type { Foe } from './foes';
import { FLANK, type Route } from './moves';
import { W, type Enemy, type Kind, type World } from './entities';

interface Cue { t: number; run(w: World): void; mid?: boolean; heavy?: Arrival;
  /** Clouds, upgrades and introductions keep their place when a set piece takes over. */
  keep?: boolean }
/** Something worth an arrow: where along the edge (in units of the screen's width), and which edge. */
interface Arrival { x: number; ground: boolean; from?: 'left' | 'right' | 'rear' }
/** Enemies dangerous enough to be announced before they arrive. */
const HEAVY = new Set<Kind>(['factory', 'guard', 'cater', 'rocket']);
const NOTICE = 1.2;
type Tweak = (e: Enemy, i: number) => void;

/** A tiny scheduling language: each call adds spawns to the stage's timeline. */
class Timeline {
  readonly cues: Cue[] = [];
  private base = 0;
  /** Everything after this is timed from `t`, so a stage reads as a few acts. */
  from(t: number) {
    this.base = t;
    return this;
  }
  /** The stage's new enemy, by itself, with its name card. */
  debut(t: number, kind: Foe, x = 0.5) {
    this.cues.push({
      t: this.base + t,
      keep: true,
      run: (w) => {
        w.debut(kind, x * W).wave = true;
        w.waveSize++;
      },
    });
    return this;
  }
  /** n enemies, `gap` seconds apart, spread from x0 to x1 (0-1 across the screen). */
  wave(t: number, kind: Kind, n: number, gap: number, x0: number, x1 = x0, tweak?: Tweak) {
    for (let i = 0; i < n; i++) {
      const x = (n > 1 ? x0 + ((x1 - x0) * i) / (n - 1) : x0) * W;
      this.cues.push({
        t: this.base + t + i * gap,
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
    for (const [t, x] of at) this.cues.push({ t: this.base + t, keep: true, run: (w) => w.addCloud(x * W) });
    return this;
  }
  /** A fixed upgrade: 5 rapid fire, 6 big bombs, 7 heart magnet, 8 backfire. */
  charm(t: number, kind: number, x: number) {
    this.cues.push({ t: this.base + t, keep: true, run: (w) => w.addCharm(kind, x * W) });
    return this;
  }
  // Side view: positions run from the top of the sky (0) to the ground (1).
  gulls(t: number, n: number, x: number, shooter = 0, kind: Kind = 'gull') {
    return this.wave(t, kind, n, 0.38, x, x, (e, i) => {
      if (shooter && i % shooter === 0) e.cd = 0.9;
    });
  }
  bats(t: number, n: number, x: number, shooter = 0) {
    return this.gulls(t, n, x, shooter, 'bat');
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
    this.cues.push({
      t: this.base + t,
      mid: true,
      run: (w) => {
        w.boss = midBoss(w.stage, w.loop);
      },
    });
    return this;
  }
  caterpillar(t: number, x: number, swing: number, n = 6) {
    return this.wave(t, 'cater', n, 0, x, x, (e, i) => {
      e.a = i;
      e.vx = swing;
    });
  }
  /**
   * A line of `n` flying one route together, `gap` seconds apart. Every second
   * one shoots. Those from the sides or behind are announced by an arrow.
   */
  troupe(t: number, kind: Kind, route: Route, n: number, at = 0.5, gap = route === 'swirl' ? 0 : 0.3) {
    for (let i = 0; i < n; i++) {
      // Partners on a two-stranded route set off side by side.
      const pair = route === 'weave' || route === 'split' ? i >> 1 : i;
      this.cues.push({
        t: this.base + t + pair * gap,
        heavy: FLANK.has(route) && !i ? { x: at * W, ground: false, from: route as Arrival['from'] } : undefined,
        run: (w) => {
          const e = w.enter(kind, 300);
          // Out of sight until its first step puts it on the route.
          Object.assign(e, { march: { route, i, n, at }, x: -40, y: -29, cd: i % 2 ? 0.9 + (i % 3) * 0.4 : 99, wave: true });
          w.waveSize++;
        },
      });
    }
    return this;
  }
  /** Walls to thread, one after another, each gap centred at the next of `at` (0-1). */
  squeeze(t: number, at: number[], sway = 0) {
    at.forEach((u, i) => {
      this.cues.push({
        t: this.base + t + i * 1.75,
        run: (w) => {
          const { width, narrows, least } = TUNING.gates;
          w.gate(u, Math.max(least, width - w.tier * narrows), i % 2 ? sway : 0);
        },
      });
    });
    return this;
  }
  /** Clears the ordinary waves out of `[from, to]` and plays `piece` there instead. */
  swap(from: number, to: number, piece: (l: this) => void) {
    const kept = this.cues.filter((c) => c.keep || c.mid || c.t < from || c.t > to);
    this.cues.length = 0;
    this.cues.push(...kept);
    this.from(0);
    piece(this);
    return this;
  }
  done() {
    return this.cues.sort((a, b) => a.t - b.t);
  }
}

function playground() {
  return new Timeline()
    .clouds([2.4, 0.5], [36, 0.3], [79, 0.7], [112, 0.4])
    .darts(6.5, 5, 0.2, 1)
    .darts(10, 6, 0.8, -1)
    .tanks(13.5, 2, 0.35, 0.65)
    .darts(16, 4, 0.5, 1, 2)
    .wave(18, 'puff', 1, 0, 0.5)
    .wave(20, 'tile', 2, 0.8, 0.25, 0.75)
    .darts(25, 6, 0.1, 1, 3)
    .darts(27, 6, 0.9, -1, 3)
    .tanks(31, 3, 0.25, 0.75)
    .wave(33, 'puff', 2, 0.6, 0.25, 0.75)
    .darts(35.5, 6, 0.5, -1, 2)
    .wave(39, 'factory', 1, 0, 0.5)
    .from(44)
    .debut(1, 'yoyo', 0.5)
    .darts(6.5, 6, 0.2, 1, 3)
    .wave(9.5, 'yoyo', 2, 1.2, 0.3, 0.7)
    .tanks(13, 3, 0.2, 0.8)
    .wave(15, 'puff', 2, 0.5, 0.3, 0.7)
    .darts(18, 7, 0.85, -1, 2)
    .wave(21, 'yoyo', 2, 0.6, 0.25, 0.75)
    .wave(24, 'tile', 3, 0.6, 0.2, 0.8)
    .darts(26, 7, 0.15, 1, 2)
    .midBoss(30)
    .from(30.5)
    .wave(44, 'puff', 2, 0.5, 0.3, 0.7)
    .darts(48, 8, 0.15, 1, 2, 180)
    .darts(50, 8, 0.85, -1, 2, 180)
    .wave(53, 'factory', 1, 0, 0.25)
    .wave(54, 'tank', 2, 0.6, 0.6, 0.8, (e) => (e.vx = -30))
    .wave(56, 'puff', 2, 0.6, 0.7, 0.3)
    .from(96)
    .darts(1, 8, 0.5, 1, 2, 190)
    .wave(4, 'yoyo', 3, 0.8, 0.2, 0.8)
    .tanks(8, 3, 0.2, 0.8, 40)
    .wave(11, 'puff', 3, 0.5, 0.2, 0.8)
    .darts(15, 8, 0.1, 1, 2, 200)
    .darts(16, 8, 0.9, -1, 2, 200)
    .wave(20, 'factory', 1, 0, 0.6)
    .wave(22, 'yoyo', 2, 0.5, 0.3, 0.7)
    .wave(26, 'tile', 4, 0.5, 0.2, 0.8)
    .wave(29, 'puff', 2, 0.4, 0.3, 0.7)
    .darts(32, 10, 0.5, -1, 2, 220)
    .wave(35, 'yoyo', 3, 0.5, 0.25, 0.75)
    .darts(38, 8, 0.2, 1, 2, 220)
    .from(139)
    .wave(1, 'yoyo', 2, 0.4, 0.3, 0.7)
    .darts(4, 9, 0.1, 1, 2, 220)
    .darts(4.5, 9, 0.9, -1, 2, 220)
    .tanks(8, 4, 0.2, 0.8, 45)
    .wave(11, 'puff', 3, 0.4, 0.25, 0.75)
    .wave(14, 'yoyo', 3, 0.4, 0.2, 0.8)
    .done();
}

function skyway() {
  return new Timeline()
    .clouds([6, 0.5], [36, 0.3], [79, 0.7], [112, 0.4])
    .planes(3, 4, 0.12, 0.45)
    .planes(6, 4, 0.88, 0.45)
    .wave(8, 'turret', 2, 1.2, 0.3, 0.7)
    .wave(11, 'star', 2, 0.9, 0.3, 0.7)
    .planes(15, 6, 0.3)
    .tanks(19, 3, 0.2, 0.8, 40)
    .wave(24.5, 'puff', 1, 0, 0.5)
    .wave(22, 'star', 2, 0.8, 0.25, 0.75)
    .wave(27, 'turret', 3, 0.7, 0.2, 0.8, (e, i) => (e.b = i % 2 ? -1 : 1))
    .planes(29, 7, 0.08)
    .planes(32, 7, 0.92)
    .wave(35, 'puff', 2, 0.4, 0.25, 0.75)
    .wave(37, 'tile', 3, 0.6, 0.25, 0.75)
    .wave(41, 'factory', 1, 0, 0.6)
    .from(44)
    .debut(1, 'pinwheel', 0.1)
    .planes(6.5, 6, 0.85)
    .wave(9, 'pinwheel', 2, 1.6, 0.9, 0.1)
    .wave(12.5, 'turret', 2, 0.8, 0.3, 0.7, (e, i) => (e.b = i ? -1 : 1))
    .wave(15, 'yoyo', 2, 0.7, 0.3, 0.7)
    .planes(18.5, 7, 0.12)
    .wave(20, 'star', 3, 0.6, 0.25, 0.75)
    .wave(23.5, 'pinwheel', 2, 1.2, 0.1, 0.9)
    .tanks(26, 3, 0.2, 0.8, 45)
    .midBoss(30)
    .from(30.5)
    .wave(47, 'puff', 3, 0.5, 0.2, 0.8)
    .planes(49, 8, 0.1, 0.24)
    .planes(52, 8, 0.9, 0.24)
    .wave(52, 'factory', 1, 0, 0.35)
    .tanks(55, 3, 0.3, 0.8, 45)
    .wave(59, 'star', 3, 0.5, 0.25, 0.75)
    .from(96)
    .planes(0.5, 8, 0.15, 0.24)
    .wave(3, 'pinwheel', 2, 1, 0.1, 0.9)
    .wave(6, 'yoyo', 3, 0.7, 0.2, 0.8)
    .wave(10, 'turret', 3, 0.7, 0.2, 0.8, (e, i) => (e.b = i % 2 ? -1 : 1))
    .wave(13, 'star', 3, 0.5, 0.25, 0.75)
    .wave(16.5, 'puff', 3, 0.4, 0.2, 0.8)
    .wave(24, 'factory', 1, 0, 0.4)
    .wave(26, 'pinwheel', 3, 1, 0.9, 0.1)
    .wave(32, 'yoyo', 2, 0.5, 0.3, 0.7)
    .wave(36, 'star', 3, 0.6, 0.2, 0.8)
    .planes(39, 9, 0.5, 0.24)
    .from(139)
    .wave(1, 'pinwheel', 3, 0.7, 0.1, 0.9)
    .wave(6, 'yoyo', 3, 0.5, 0.2, 0.8)
    .planes(10, 9, 0.1, 0.22)
    .wave(14, 'puff', 2, 0.4, 0.3, 0.7)
    .wave(17, 'factory', 1, 0, 0.55)
    .wave(21, 'puff', 3, 0.4, 0.2, 0.8)
    .wave(27, 'pinwheel', 3, 0.9, 0.9, 0.1)
    .done();
}

function factory() {
  return new Timeline()
    .clouds([5, 0.6], [36, 0.35], [79, 0.65], [112, 0.5])
    .caterpillar(3, 0.5, 170)
    .wave(7, 'turret', 2, 0.6, 0.25, 0.75, (e, i) => (e.b = i ? -1 : 1))
    .wave(9, 'rocket', 3, 0.9, 0.2, 0.8)
    .wave(13, 'guard', 1, 0, 0.5)
    .planes(15, 5, 0.12)
    .tanks(16, 3, 0.2, 0.8, 50)
    .caterpillar(18, 0.3, 120, 7)
    .caterpillar(20, 0.7, -120, 7)
    .wave(25, 'rocket', 4, 0.7, 0.85, 0.15)
    .wave(28, 'factory', 1, 0, 0.35)
    .wave(30, 'guard', 2, 0.5, 0.3, 0.7)
    .wave(36, 'tile', 4, 0.5, 0.2, 0.8)
    .planes(38, 7, 0.1, 0.26)
    .planes(39, 7, 0.9, 0.26)
    .from(44)
    .debut(1, 'jaw', 0.4)
    .planes(7, 7, 0.88, 0.28)
    .wave(9.5, 'jaw', 2, 1.4, 0.25, 0.75)
    .tanks(13, 3, 0.2, 0.8, 50)
    .wave(15.5, 'pinwheel', 2, 1, 0.1, 0.9)
    .wave(19, 'rocket', 4, 0.5, 0.2, 0.8)
    .caterpillar(22, 0.5, 150, 8)
    .wave(25, 'jaw', 2, 0.8, 0.7, 0.3)
    .wave(27, 'turret', 2, 0.6, 0.25, 0.75, (e, i) => (e.b = i ? -1 : 1))
    .midBoss(30)
    .from(30.5)
    .wave(44, 'guard', 2, 0.4, 0.25, 0.75)
    .wave(45, 'puff', 2, 0.4, 0.4, 0.6)
    .wave(50, 'factory', 2, 1.2, 0.25, 0.72)
    .darts(53, 9, 0.5, -1, 2, 230)
    .caterpillar(57, 0.3, 130, 7)
    .caterpillar(58, 0.7, -130, 7)
    .wave(63, 'rocket', 4, 0.5, 0.2, 0.8)
    .wave(65, 'guard', 1, 0, 0.5)
    .from(96)
    .wave(1, 'yoyo', 3, 0.5, 0.2, 0.8)
    .wave(5, 'jaw', 2, 0.8, 0.3, 0.7)
    .wave(9, 'tile', 4, 0.4, 0.2, 0.8)
    .planes(11.5, 8, 0.1, 0.24)
    .planes(12.3, 8, 0.9, 0.24)
    .wave(16, 'guard', 2, 0.4, 0.3, 0.7)
    .wave(19, 'pinwheel', 3, 0.9, 0.1, 0.9)
    .wave(22.5, 'factory', 2, 1, 0.28, 0.72)
    .caterpillar(25, 0.35, 140, 8)
    .wave(28.5, 'jaw', 3, 0.7, 0.2, 0.8)
    .wave(33, 'rocket', 5, 0.4, 0.85, 0.15)
    .darts(36, 10, 0.5, 1, 2, 240)
    .wave(39, 'yoyo', 2, 0.4, 0.3, 0.7)
    .from(139)
    .wave(1, 'jaw', 3, 0.5, 0.25, 0.75)
    .wave(5, 'rocket', 5, 0.35, 0.15, 0.85)
    .wave(8, 'pinwheel', 3, 0.7, 0.1, 0.9)
    .wave(11, 'guard', 2, 0.4, 0.3, 0.7)
    .caterpillar(13, 0.5, 150, 9)
    .done();
}

/** Side view: down from the pass at noon, through town at sunset, and out under the star. */
function elPaso() {
  return new Timeline()
    .clouds([3, 0.4], [36, 0.3], [79, 0.6], [112, 0.35])
    .bats(3, 5, 0.35)
    .wave(6, 'tumbleweed', 3, 0.9, 0.55, 0.35)
    .wave(9.5, 'scorpion', 2, 1.4, 0.5)
    .debut(13, 'chile', 0.4)
    .bats(17.5, 6, 0.6, 3)
    .wave(21.5, 'tumbleweed', 4, 0.7, 0.7, 0.3)
    .wave(25, 'scorpion', 2, 1.3, 0.5)
    .wave(27.5, 'chile', 2, 1, 0.25, 0.6)
    .bats(33.5, 6, 0.3, 3)
    .wave(36, 'tumbleweed', 3, 0.6, 0.25, 0.6)
    .wave(39, 'piggy', 1, 0, 0.4)
    .from(44)
    .debut(1, 'roadrunner')
    .bats(6, 7, 0.3, 3)
    .wave(9, 'chile', 2, 0.8, 0.3, 0.65)
    .wave(12, 'roadrunner', 2, 2.2, 0.5)
    .wave(16.5, 'tumbleweed', 5, 0.6, 0.2, 0.7)
    .wave(20, 'scorpion', 3, 1, 0.5)
    .wave(22.5, 'chile', 2, 0.6, 0.2, 0.5)
    .bats(25.5, 7, 0.55, 2)
    .midBoss(30)
    .from(30.5)
    .bats(44.5, 7, 0.2, 3)
    .wave(47, 'tumbleweed', 4, 0.6, 0.3, 0.7)
    .wave(51, 'chile', 2, 0.6, 0.65, 0.25)
    .wave(54.5, 'roadrunner', 2, 1.8, 0.5)
    .bats(58.5, 7, 0.45, 2)
    .from(96)
    .debut(1, 'armadillo')
    .bats(7, 7, 0.6, 2)
    .wave(9.5, 'chile', 3, 0.6, 0.15, 0.7)
    .wave(12.5, 'roadrunner', 1, 0, 0.5)
    .wave(14, 'tumbleweed', 5, 0.55, 0.6, 0.2)
    .wave(17.5, 'armadillo', 2, 1.6, 0.5)
    .wave(20, 'piggy', 2, 0.5, 0.25, 0.6)
    .bats(24.5, 8, 0.3, 2)
    .wave(27, 'scorpion', 3, 0.8, 0.5)
    .wave(30, 'chile', 3, 0.5, 0.7, 0.2)
    .wave(33, 'armadillo', 2, 1.3, 0.5)
    .wave(35.5, 'tumbleweed', 6, 0.5, 0.2, 0.7)
    .wave(39, 'roadrunner', 2, 1.6, 0.5)
    .from(139)
    .wave(1, 'scorpion', 3, 0.7, 0.5)
    .bats(3, 9, 0.35, 2)
    .wave(5, 'chile', 3, 0.4, 0.2, 0.7)
    .wave(8, 'tumbleweed', 5, 0.45, 0.6, 0.25)
    .done();
}

/** Rush hour: newspapers in flocks, bagels bowling through, and trouble at street level. */
function newYork() {
  return new Timeline()
    .clouds([3, 0.4], [36, 0.3], [79, 0.6], [112, 0.35])
    .gulls(3, 5, 0.35, 0, 'gazette')
    .wave(6, 'bagel', 3, 0.9, 0.3, 0.6)
    .debut(9.5, 'hydrant')
    .debut(14, 'apple', 0.4)
    .gulls(17.5, 6, 0.6, 3, 'gazette')
    .wave(21.5, 'bagel', 4, 0.7, 0.7, 0.3)
    .wave(25, 'hydrant', 2, 1.6, 0.5)
    .wave(27.5, 'apple', 2, 1, 0.25, 0.6)
    .gulls(33.5, 6, 0.3, 3, 'gazette')
    .wave(36.5, 'bagel', 3, 0.6, 0.25, 0.6)
    .wave(39.5, 'piggy', 1, 0, 0.4)
    .from(44)
    .debut(1, 'rat')
    .gulls(6, 7, 0.3, 3, 'gazette')
    .wave(9, 'apple', 2, 0.8, 0.3, 0.65)
    .wave(12, 'rat', 2, 2, 0.5)
    .wave(16.5, 'bagel', 5, 0.6, 0.2, 0.7)
    .wave(20, 'hydrant', 2, 1.4, 0.5)
    .wave(22.5, 'apple', 2, 0.6, 0.2, 0.5)
    .gulls(25.5, 7, 0.55, 2, 'gazette')
    .midBoss(30)
    .from(30.5)
    .gulls(44.5, 7, 0.2, 3, 'gazette')
    .wave(47, 'bagel', 4, 0.6, 0.3, 0.7)
    .wave(51, 'apple', 2, 0.6, 0.65, 0.25)
    .wave(54.5, 'rat', 2, 1.8, 0.5)
    .gulls(58.5, 7, 0.45, 2, 'gazette')
    .from(96)
    .wave(1, 'piggy', 2, 0.6, 0.3, 0.6)
    .gulls(7, 7, 0.6, 2, 'gazette')
    .wave(9.5, 'apple', 3, 0.6, 0.15, 0.7)
    .wave(12.5, 'rat', 1, 0, 0.5)
    .wave(14, 'bagel', 5, 0.55, 0.6, 0.2)
    .wave(17.5, 'hydrant', 2, 1.6, 0.5)
    .wave(20, 'piggy', 1, 0, 0.35)
    .gulls(31.5, 8, 0.3, 2, 'gazette')
    .wave(34, 'hydrant', 3, 1.1, 0.5)
    .wave(36.5, 'apple', 2, 0.5, 0.7, 0.2)
    .wave(39, 'rat', 2, 1.6, 0.5)
    .from(139)
    .wave(1, 'hydrant', 2, 0.9, 0.5)
    .gulls(3, 9, 0.35, 2, 'gazette')
    .wave(6.5, 'apple', 3, 0.4, 0.2, 0.7)
    .wave(9.5, 'bagel', 5, 0.45, 0.6, 0.25)
    .wave(12, 'rat', 2, 1.4, 0.5)
    .done();
}

/** The line never stops: hubcaps, runaway tires, welders overhead and pistons on the floor. */
function detroit() {
  const caps = (l: Timeline, t: number, n: number, x: number, shooter = 0) => l.wave(t, 'hubcap', n, 0.4, x, x, (e, i) => { if (shooter && i % shooter === 0) e.cd = 0.9; });
  const l = new Timeline()
    .clouds([3, 0.5], [36, 0.3], [79, 0.7], [112, 0.4])
    .wave(6, 'hubcap', 4, 0.5, 0.75, 0.75)
    .debut(9.5, 'piston', 0.5)
    .debut(14, 'welder', 0.5)
    .wave(21.5, 'rocket', 3, 0.8, 0.2, 0.7)
    .wave(25, 'piston', 2, 1.2, 0.3, 0.7)
    .wave(27.5, 'welder', 2, 0.9, 0.3, 0.7)
    .wave(36.5, 'rocket', 3, 0.8, 0.25, 0.75)
    .wave(39.5, 'turret', 1, 0, 0.5)
    .from(44)
    .debut(1, 'tire', 0.3)
    .wave(9, 'welder', 2, 0.9, 0.7, 0.3)
    .wave(12, 'piston', 3, 0.9, 0.2, 0.8)
    .wave(16.5, 'tire', 3, 0.8, 0.8, 0.2)
    .wave(20, 'factory', 1, 0, 0.35)
    .wave(22.5, 'rocket', 3, 0.6, 0.7, 0.3)
    .midBoss(30)
    .from(30.5)
    .wave(47.5, 'tire', 3, 0.7, 0.25, 0.75)
    .wave(51, 'welder', 2, 0.6, 0.65, 0.3)
    .wave(54.5, 'piston', 2, 1, 0.3, 0.7)
    .from(96)
    .wave(1, 'welder', 2, 0.8, 0.3, 0.7)
    .wave(9.5, 'tire', 4, 0.6, 0.2, 0.8)
    .wave(12.5, 'piston', 3, 0.8, 0.2, 0.8)
    .wave(16, 'welder', 2, 0.6, 0.25, 0.75)
    .wave(19, 'factory', 1, 0, 0.6)
    .wave(33.5, 'welder', 3, 0.5, 0.2, 0.8)
    .wave(36.5, 'rocket', 4, 0.5, 0.2, 0.8)
    .wave(39.5, 'piston', 2, 0.8, 0.3, 0.7)
    .from(139)
    .wave(1, 'piston', 3, 0.6, 0.2, 0.8)
    .wave(6.5, 'welder', 2, 0.4, 0.3, 0.7)
    .wave(9.5, 'tire', 4, 0.5, 0.25, 0.75)
    .from(0);
  caps(l, 3, 5, 0.3); caps(l, 17.5, 6, 0.7, 3); caps(l, 33.5, 6, 0.3, 3); caps(l, 50.5, 7, 0.65, 3); caps(l, 69.5, 7, 0.35, 2);
  caps(l, 75, 7, 0.25, 3); caps(l, 89, 7, 0.6, 2); caps(l, 103, 7, 0.4, 2); caps(l, 127.5, 8, 0.7, 2); caps(l, 142, 9, 0.35, 2); caps(l, 151, 7, 0.6, 2);
  return l.done();
}

/** Golden hour: surfboards on the breeze, film reels, and somebody always taking pictures. */
function losAngeles() {
  return new Timeline()
    .clouds([3, 0.4], [36, 0.3], [79, 0.6], [112, 0.35])
    .gulls(3, 5, 0.4, 0, 'board')
    .wave(6, 'reel', 2, 1.2, 0.3, 0.6)
    .debut(9.5, 'avocado')
    .debut(14, 'snapper', 0.4)
    .gulls(17.5, 6, 0.6, 3, 'board')
    .wave(21.5, 'reel', 3, 0.9, 0.65, 0.3)
    .wave(25, 'avocado', 2, 1.4, 0.5)
    .wave(27.5, 'snapper', 2, 1, 0.25, 0.6)
    .gulls(33.5, 6, 0.3, 3, 'board')
    .wave(36.5, 'reel', 2, 0.9, 0.3, 0.6)
    .wave(39.5, 'piggy', 1, 0, 0.4)
    .from(44)
    .debut(1, 'skater')
    .gulls(6, 7, 0.3, 3, 'board')
    .wave(9, 'snapper', 2, 0.8, 0.3, 0.65)
    .wave(12, 'skater', 2, 2, 0.5)
    .wave(16.5, 'reel', 3, 0.8, 0.2, 0.7)
    .wave(20, 'avocado', 3, 1, 0.5)
    .wave(22.5, 'snapper', 2, 0.6, 0.2, 0.55)
    .gulls(25.5, 7, 0.55, 2, 'board')
    .midBoss(30)
    .from(30.5)
    .gulls(44.5, 7, 0.25, 3, 'board')
    .wave(47, 'reel', 3, 0.8, 0.3, 0.7)
    .wave(51, 'snapper', 2, 0.6, 0.65, 0.25)
    .wave(54.5, 'skater', 2, 1.8, 0.5)
    .gulls(58.5, 7, 0.45, 2, 'board')
    .from(96)
    .wave(1, 'reel', 3, 0.7, 0.25, 0.65)
    .gulls(7, 7, 0.6, 2, 'board')
    .wave(9.5, 'snapper', 3, 0.6, 0.15, 0.7)
    .wave(12.5, 'skater', 1, 0, 0.5)
    .wave(14, 'reel', 3, 0.7, 0.6, 0.2)
    .wave(17.5, 'avocado', 3, 1.2, 0.5)
    .wave(20, 'piggy', 1, 0, 0.35)
    .gulls(31.5, 8, 0.3, 2, 'board')
    .wave(34, 'avocado', 3, 0.8, 0.5)
    .wave(36.5, 'snapper', 3, 0.5, 0.7, 0.2)
    .wave(39, 'skater', 2, 1.6, 0.5)
    .from(139)
    .wave(1, 'avocado', 3, 0.7, 0.5)
    .gulls(3, 9, 0.35, 2, 'board')
    .wave(6.5, 'snapper', 3, 0.4, 0.2, 0.7)
    .wave(9.5, 'reel', 4, 0.6, 0.6, 0.25)
    .wave(12, 'skater', 2, 1.4, 0.5)
    .done();
}

/** Side view. Fish and brollies take a spot along the ground or sky; the rest take a height. */
function bay() {
  return new Timeline()
    .clouds([3, 0.4], [36, 0.3], [79, 0.6], [112, 0.35])
    .gulls(3, 5, 0.3)
    .gulls(6, 5, 0.7)
    .wave(9, 'crab', 2, 1.4, 0.5)
    .wave(11, 'fish', 2, 1, 0.85, 0.6)
    .wave(16, 'piggy', 1, 0, 0.35)
    .gulls(19, 6, 0.6, 3)
    .wave(22, 'fish', 3, 0.8, 0.9, 0.5)
    .wave(25, 'popper', 2, 1.6, 0.5)
    .wave(28, 'piggy', 2, 0.8, 0.2, 0.6)
    .wave(30.5, 'fish', 2, 0.8, 0.7, 0.4)
    .gulls(33, 6, 0.25, 3)
    .wave(35, 'crab', 3, 1, 0.5)
    .wave(39, 'factory', 1, 0, 0.5)
    .from(44)
    .debut(1, 'urchin', 0.45)
    .gulls(6, 7, 0.3, 3)
    .wave(9, 'urchin', 2, 0.8, 0.3, 0.7)
    .wave(12, 'crab', 3, 0.9, 0.5)
    .wave(14, 'fish', 4, 0.6, 0.9, 0.5)
    .wave(18, 'piggy', 2, 0.6, 0.25, 0.6)
    .wave(21, 'urchin', 3, 0.7, 0.2, 0.8)
    .gulls(24.5, 7, 0.55, 2)
    .wave(26, 'popper', 2, 1.2, 0.5)
    .midBoss(30)
    .from(30.5)
    .gulls(44.5, 7, 0.2, 3)
    .gulls(46, 7, 0.75, 3)
    .wave(49, 'fish', 4, 0.7, 0.92, 0.45)
    .wave(52, 'popper', 2, 1.4, 0.5)
    .wave(54, 'piggy', 2, 0.6, 0.65, 0.25)
    .wave(58, 'crab', 2, 1, 0.5)
    .gulls(58, 7, 0.45, 2)
    .from(96)
    .gulls(0.5, 7, 0.25, 2)
    .wave(3, 'urchin', 3, 0.6, 0.8, 0.2)
    .wave(7, 'fish', 4, 0.5, 0.9, 0.4)
    .wave(9.5, 'crab', 3, 0.8, 0.5)
    .wave(12, 'piggy', 3, 0.6, 0.15, 0.7)
    .gulls(16, 8, 0.7, 2)
    .wave(18, 'factory', 1, 0, 0.5)
    .wave(20.5, 'urchin', 3, 0.5, 0.3, 0.7)
    .wave(25, 'popper', 3, 1, 0.5)
    .gulls(27, 8, 0.3, 2)
    .wave(30, 'fish', 5, 0.45, 0.92, 0.4)
    .wave(33, 'piggy', 2, 0.5, 0.25, 0.6)
    .wave(36, 'urchin', 4, 0.5, 0.15, 0.85)
    .gulls(39, 8, 0.5, 2)
    .from(139)
    .wave(1, 'crab', 3, 0.7, 0.5)
    .gulls(3, 9, 0.35, 2)
    .wave(5, 'urchin', 4, 0.4, 0.2, 0.8)
    .wave(8, 'fish', 5, 0.4, 0.92, 0.4)
    .done();
}

function carnival() {
  return new Timeline()
    .clouds([5, 0.4], [36, 0.6], [79, 0.3], [112, 0.5])
    .wave(3, 'kite', 4, 0.5, 0.45)
    .wave(7, 'brolly', 3, 0.7, 0.5, 0.9)
    .wave(10, 'popper', 2, 1.5, 0.5)
    .wave(13, 'rocket', 3, 0.7, 0.2, 0.8)
    .wave(17, 'piggy', 2, 0.7, 0.25, 0.65)
    .wave(20, 'kite', 5, 0.45, 0.55)
    .wave(24, 'crab', 3, 0.9, 0.5)
    .wave(28.5, 'kite', 4, 0.4, 0.35)
    .wave(26, 'brolly', 4, 0.5, 0.92, 0.45)
    .wave(30, 'factory', 1, 0, 0.5)
    .wave(33, 'fish', 3, 0.7, 0.9, 0.55)
    .wave(36, 'kite', 6, 0.4, 0.4)
    .wave(39, 'popper', 2, 1.2, 0.5)
    .from(44)
    .debut(1, 'hat')
    .wave(7, 'kite', 5, 0.42, 0.5)
    .wave(10, 'brolly', 4, 0.5, 0.5, 0.95)
    .wave(13, 'hat', 1, 0, 0.5)
    .wave(15, 'crab', 3, 0.8, 0.5)
    .wave(18, 'urchin', 3, 0.6, 0.2, 0.8)
    .wave(21.5, 'kite', 6, 0.38, 0.4)
    .wave(24, 'piggy', 2, 0.6, 0.2, 0.65)
    .wave(26, 'hat', 1, 0, 0.5)
    .midBoss(30)
    .from(30.5)
    .wave(44.5, 'brolly', 4, 0.5, 0.5, 0.95)
    .wave(48, 'piggy', 3, 0.6, 0.15, 0.7)
    .wave(52, 'rocket', 4, 0.5, 0.8, 0.15)
    .wave(54, 'popper', 3, 1, 0.5)
    .wave(57, 'kite', 7, 0.36, 0.5)
    .wave(60, 'crab', 3, 0.8, 0.5)
    .from(96)
    .wave(1, 'kite', 7, 0.36, 0.45)
    .wave(4, 'hat', 2, 1.2, 0.5)
    .wave(8, 'brolly', 5, 0.4, 0.95, 0.45)
    .wave(11, 'popper', 3, 0.9, 0.5)
    .wave(14, 'urchin', 3, 0.5, 0.25, 0.75)
    .wave(17.5, 'rocket', 4, 0.5, 0.15, 0.85)
    .wave(20, 'factory', 1, 0, 0.5)
    .wave(22, 'piggy', 3, 0.5, 0.15, 0.7)
    .wave(26, 'hat', 2, 0.8, 0.5)
    .wave(29, 'crab', 3, 0.8, 0.5)
    .wave(31, 'kite', 8, 0.32, 0.5)
    .wave(35, 'brolly', 5, 0.35, 0.5, 0.95)
    .wave(38, 'urchin', 4, 0.45, 0.2, 0.8)
    .from(139)
    .wave(1, 'hat', 2, 0.6, 0.5)
    .wave(4, 'kite', 8, 0.32, 0.4)
    .wave(7, 'popper', 3, 0.7, 0.5)
    .wave(9, 'piggy', 4, 0.4, 0.15, 0.7)
    .wave(13, 'rocket', 4, 0.4, 0.2, 0.8)
    .done();
}

function reef() {
  return new Timeline()
    .clouds([5, 0.4], [36, 0.6], [79, 0.3], [112, 0.5])
    .wave(2.5, 'jelly', 3, 0.9, 0.25, 0.75)
    .wave(7, 'fish', 3, 0.6, 0.85, 0.5)
    .gulls(9.5, 6, 0.3, 3)
    .wave(12, 'crab', 3, 1, 0.5)
    .wave(14, 'jelly', 3, 0.7, 0.8, 0.3)
    .wave(18, 'piggy', 2, 0.6, 0.2, 0.65)
    .gulls(21, 7, 0.75, 2)
    .wave(24, 'fish', 4, 0.5, 0.9, 0.4)
    .wave(26.5, 'popper', 3, 1, 0.5)
    .wave(29, 'jelly', 4, 0.6, 0.2, 0.8)
    .wave(33, 'factory', 1, 0, 0.5)
    .gulls(35, 7, 0.4, 2)
    .wave(38, 'fish', 3, 0.5, 0.8, 0.4)
    .wave(39, 'crab', 2, 0.9, 0.5)
    .from(44)
    .debut(1, 'sub', 0.5)
    .wave(7.5, 'jelly', 4, 0.5, 0.2, 0.8)
    .wave(10.5, 'fish', 4, 0.5, 0.9, 0.4)
    .wave(13, 'sub', 1, 0, 0.3)
    .wave(15, 'crab', 3, 0.8, 0.5)
    .wave(18, 'urchin', 4, 0.5, 0.2, 0.8)
    .gulls(21.5, 8, 0.5, 2)
    .wave(24, 'sub', 1, 0, 0.7)
    .wave(26, 'jelly', 3, 0.5, 0.75, 0.3)
    .midBoss(30)
    .from(30.5)
    .wave(44.5, 'jelly', 4, 0.5, 0.75, 0.2)
    .gulls(48, 8, 0.6, 2)
    .wave(50, 'popper', 2, 1.1, 0.5)
    .wave(52.5, 'piggy', 3, 0.5, 0.15, 0.7)
    .wave(56, 'fish', 5, 0.45, 0.92, 0.4)
    .wave(58, 'jelly', 3, 0.5, 0.3, 0.7)
    .wave(60, 'crab', 3, 0.8, 0.5)
    .from(96)
    .gulls(0.5, 8, 0.3, 2)
    .wave(3, 'sub', 2, 1.5, 0.25, 0.75)
    .wave(7, 'jelly', 5, 0.45, 0.8, 0.2)
    .wave(10.5, 'popper', 3, 0.9, 0.5)
    .wave(13, 'fish', 5, 0.45, 0.92, 0.4)
    .wave(16, 'urchin', 4, 0.45, 0.2, 0.8)
    .wave(19, 'factory', 1, 0, 0.5)
    .wave(21, 'hat', 1, 0, 0.5)
    .wave(24, 'piggy', 3, 0.5, 0.15, 0.7)
    .wave(27.5, 'sub', 2, 1, 0.7, 0.3)
    .wave(31, 'crab', 4, 0.7, 0.5)
    .gulls(33, 9, 0.6, 2)
    .wave(36, 'jelly', 5, 0.4, 0.2, 0.8)
    .wave(39, 'urchin', 3, 0.4, 0.3, 0.7)
    .from(139)
    .wave(1, 'sub', 2, 0.9, 0.3, 0.7)
    .wave(4, 'fish', 6, 0.38, 0.92, 0.38)
    .wave(7, 'jelly', 5, 0.35, 0.8, 0.2)
    .wave(10, 'hat', 1, 0, 0.5)
    .gulls(12, 9, 0.5, 2)
    .done();
}

function garden() {
  return new Timeline()
    .clouds([5, 0.5], [36, 0.3], [79, 0.7], [112, 0.45])
    .wave(2.5, 'bee', 3, 0.7, 0.25, 0.75)
    .caterpillar(6, 0.4, 150, 7)
    .tanks(8.5, 3, 0.2, 0.8, 45)
    .wave(11, 'bee', 4, 0.5, 0.8, 0.2)
    .wave(14, 'turret', 2, 0.8, 0.25, 0.75, (e, i) => (e.b = i ? -1 : 1))
    .wave(16, 'star', 3, 0.7, 0.25, 0.75)
    .caterpillar(20, 0.7, -140, 8)
    .wave(23, 'guard', 1, 0, 0.5)
    .wave(25, 'tile', 3, 0.5, 0.2, 0.8)
    .wave(27, 'bee', 5, 0.45, 0.15, 0.85)
    .wave(31, 'puff', 2, 0.4, 0.25, 0.75)
    .wave(32.5, 'factory', 1, 0, 0.65)
    .planes(35, 7, 0.1, 0.28)
    .planes(36, 7, 0.9, 0.28)
    .wave(39, 'turret', 3, 0.7, 0.2, 0.8, (e, i) => (e.b = i % 2 ? -1 : 1))
    .from(44)
    .debut(1, 'dragonfly', 0.5)
    .wave(7, 'bee', 5, 0.45, 0.8, 0.2)
    .wave(10, 'dragonfly', 2, 0.9, 0.3, 0.7)
    .tanks(13.5, 3, 0.2, 0.8, 50)
    .wave(15.5, 'jaw', 2, 0.8, 0.3, 0.7)
    .caterpillar(19, 0.5, 150, 8)
    .wave(22, 'pinwheel', 2, 0.9, 0.1, 0.9)
    .wave(25, 'dragonfly', 2, 0.6, 0.25, 0.75)
    .wave(27, 'tile', 3, 0.4, 0.2, 0.8)
    .midBoss(30)
    .from(30.5)
    .wave(44.5, 'bee', 5, 0.4, 0.85, 0.15)
    .caterpillar(48, 0.3, 130, 8)
    .caterpillar(49, 0.7, -130, 8)
    .wave(52, 'tile', 4, 0.4, 0.2, 0.8)
    .wave(54, 'guard', 2, 0.4, 0.3, 0.7)
    .tanks(57, 3, 0.25, 0.75, 55)
    .wave(59, 'bee', 6, 0.4, 0.2, 0.8)
    .wave(62, 'star', 3, 0.5, 0.75, 0.25)
    .from(96)
    .wave(1, 'yoyo', 3, 0.5, 0.25, 0.75)
    .wave(4.5, 'dragonfly', 2, 0.6, 0.3, 0.7)
    .wave(8, 'bee', 6, 0.38, 0.15, 0.85)
    .caterpillar(11.5, 0.3, 135, 8)
    .caterpillar(12.5, 0.7, -135, 8)
    .wave(16, 'jaw', 2, 0.6, 0.25, 0.75)
    .wave(19.5, 'factory', 1, 0, 0.4)
    .wave(21, 'guard', 2, 0.4, 0.3, 0.7)
    .wave(24.5, 'dragonfly', 3, 0.5, 0.2, 0.8)
    .wave(28.5, 'star', 4, 0.45, 0.2, 0.8)
    .wave(32, 'pinwheel', 3, 0.8, 0.9, 0.1)
    .wave(35, 'bee', 7, 0.34, 0.85, 0.15)
    .wave(38.5, 'turret', 3, 0.6, 0.2, 0.8, (e, i) => (e.b = i % 2 ? -1 : 1))
    .from(139)
    .wave(1, 'dragonfly', 3, 0.4, 0.2, 0.8)
    .wave(5, 'jaw', 2, 0.5, 0.3, 0.7)
    .tanks(7, 4, 0.2, 0.8, 55)
    .wave(9, 'bee', 7, 0.3, 0.15, 0.85)
    .wave(13, 'yoyo', 3, 0.4, 0.2, 0.8)
    .done();
}

function peaks() {
  return new Timeline()
    .clouds([5, 0.5], [36, 0.3], [79, 0.6], [112, 0.4])
    .wave(2.5, 'kite', 5, 0.4, 0.4)
    .wave(5.5, 'flake', 2, 0.9, 0.25, 0.7)
    .wave(9, 'crab', 3, 0.9, 0.5)
    .wave(11, 'brolly', 4, 0.5, 0.5, 0.95)
    .wave(14, 'rocket', 3, 0.5, 0.2, 0.8)
    .wave(17.5, 'flake', 2, 0.6, 0.75, 0.2)
    .wave(20, 'popper', 3, 1, 0.5)
    .wave(22, 'kite', 6, 0.36, 0.6)
    .wave(26, 'fish', 4, 0.5, 0.9, 0.45)
    .wave(28.5, 'piggy', 3, 0.5, 0.15, 0.7)
    .wave(32, 'factory', 1, 0, 0.5)
    .wave(34, 'flake', 3, 0.6, 0.15, 0.8)
    .wave(37.5, 'brolly', 5, 0.4, 0.95, 0.45)
    .wave(39, 'crab', 2, 0.8, 0.5)
    .from(44)
    .debut(1, 'snowman')
    .wave(7, 'kite', 6, 0.36, 0.5)
    .wave(9.5, 'snowman', 2, 1.3, 0.5)
    .wave(13, 'flake', 3, 0.5, 0.2, 0.75)
    .wave(16.5, 'sub', 1, 0, 0.5)
    .wave(18.5, 'brolly', 5, 0.4, 0.5, 0.95)
    .wave(22, 'snowman', 2, 1, 0.5)
    .wave(24, 'hat', 1, 0, 0.5)
    .wave(27, 'rocket', 4, 0.45, 0.2, 0.8)
    .midBoss(30)
    .from(30.5)
    .wave(44.5, 'kite', 7, 0.34, 0.5)
    .wave(47.5, 'rocket', 4, 0.45, 0.8, 0.15)
    .wave(50, 'flake', 3, 0.5, 0.75, 0.2)
    .wave(53, 'popper', 3, 0.9, 0.5)
    .wave(56, 'gull', 8, 0.34, 0.3, 0.3, (e, i) => (e.cd = i % 2 ? 99 : 0.8))
    .wave(58.5, 'brolly', 4, 0.4, 0.5, 0.9)
    .wave(60, 'flake', 2, 0.5, 0.3, 0.65)
    .from(96)
    .wave(1, 'flake', 3, 0.5, 0.75, 0.2)
    .wave(4.5, 'snowman', 3, 1, 0.5)
    .wave(8, 'kite', 8, 0.32, 0.45)
    .wave(11.5, 'sub', 2, 1.2, 0.3, 0.7)
    .wave(15.5, 'fish', 5, 0.42, 0.92, 0.4)
    .wave(18.5, 'urchin', 4, 0.4, 0.2, 0.8)
    .wave(22, 'factory', 1, 0, 0.5)
    .wave(23.5, 'brolly', 6, 0.34, 0.95, 0.42)
    .wave(27, 'hat', 2, 0.7, 0.5)
    .wave(30.5, 'snowman', 3, 0.9, 0.5)
    .wave(33, 'flake', 4, 0.45, 0.15, 0.8)
    .wave(37.5, 'rocket', 5, 0.38, 0.85, 0.15)
    .wave(40, 'kite', 7, 0.32, 0.55)
    .from(139)
    .wave(1, 'snowman', 3, 0.7, 0.5)
    .wave(3, 'sub', 2, 0.9, 0.7, 0.3)
    .wave(7, 'flake', 4, 0.4, 0.2, 0.8)
    .wave(11, 'kite', 9, 0.3, 0.5)
    .wave(13, 'hat', 2, 0.6, 0.5)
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
    .clouds([6, 0.5], [36, 0.7], [79, 0.3], [112, 0.5])
    .wave(8, 'turret', 2, 0.6, 0.25, 0.75, (e, i) => (e.b = i ? -1 : 1))
    .darts(10, 8, 0.15, 1, 2, 210)
    .wave(13, 'guard', 2, 0.4, 0.3, 0.7)
    .planes(17, 7, 0.1, 0.26)
    .planes(18, 7, 0.9, 0.26)
    .wave(20, 'tile', 4, 0.4, 0.2, 0.8)
    .wave(28, 'rocket', 4, 0.45, 0.85, 0.15)
    .wave(30, 'factory', 2, 1, 0.28, 0.72)
    .wave(34, 'bee', 5, 0.4, 0.2, 0.8)
    .darts(37, 9, 0.85, -1, 2, 230)
    .tanks(39, 3, 0.2, 0.8, 55)
    .from(44)
    .debut(1, 'ghost', 0.5)
    .darts(7, 9, 0.15, 1, 2, 220)
    .wave(10, 'ghost', 2, 0.8, 0.3, 0.7)
    .tanks(13.5, 3, 0.2, 0.8, 55)
    .wave(16, 'yoyo', 3, 0.5, 0.2, 0.8)
    .wave(20, 'dragonfly', 2, 0.6, 0.3, 0.7)
    .wave(24, 'ghost', 2, 0.5, 0.7, 0.3)
    .wave(26.5, 'tile', 4, 0.4, 0.2, 0.8)
    .midBoss(30)
    .from(30.5)
    .wave(49, 'guard', 2, 0.4, 0.25, 0.75)
    .wave(51, 'turret', 3, 0.6, 0.2, 0.8, (e, i) => (e.b = i % 2 ? -1 : 1))
    .wave(53, 'star', 3, 0.5, 0.2, 0.8)
    .planes(56, 8, 0.1, 0.24)
    .planes(56.6, 8, 0.9, 0.24)
    .wave(59, 'rocket', 4, 0.4, 0.15, 0.85)
    .from(96)
    .wave(1, 'pinwheel', 3, 0.8, 0.1, 0.9)
    .wave(5, 'ghost', 2, 0.5, 0.25, 0.75)
    .planes(8.5, 9, 0.1, 0.22)
    .planes(9.2, 9, 0.9, 0.22)
    .wave(12.5, 'jaw', 3, 0.6, 0.2, 0.8)
    .wave(20, 'factory', 2, 0.8, 0.28, 0.72)
    .wave(22, 'dragonfly', 3, 0.5, 0.2, 0.8)
    .wave(26, 'bee', 7, 0.34, 0.15, 0.85)
    .wave(29.5, 'ghost', 3, 0.5, 0.2, 0.8)
    .wave(34, 'guard', 2, 0.4, 0.3, 0.7)
    .darts(39, 11, 0.5, -1, 2, 240)
    .from(139)
    .wave(1, 'ghost', 3, 0.4, 0.8, 0.2)
    .wave(5, 'pinwheel', 3, 0.6, 0.1, 0.9)
    .wave(8, 'yoyo', 3, 0.4, 0.25, 0.75)
    .wave(11, 'dragonfly', 3, 0.4, 0.2, 0.8)
    .planes(14, 9, 0.12, 0.22)
    .planes(14.6, 9, 0.88, 0.22)
    .from(0);
  block(l, 2.5, 5, 2, 0.25, 0.75);
  block(l, 23, 6, 2, 0.2, 0.8);
  l.from(30.5);
  block(l, 45, 5, 3, 0.25, 0.75);
  block(l, 62, 6, 2, 0.2, 0.8);
  l.from(96);
  block(l, 16, 6, 3, 0.2, 0.8);
  block(l, 36.5, 6, 2, 0.2, 0.8);
  return l.done();
}

function musicBox() {
  return new Timeline()
    .clouds([5, 0.4], [36, 0.6], [79, 0.3], [112, 0.5])
    .wave(2.5, 'note', 3, 0.7, 0.2, 0.8)
    .wave(6, 'kite', 6, 0.36, 0.5)
    .wave(9, 'popper', 3, 0.9, 0.5)
    .wave(11, 'flake', 2, 0.5, 0.25, 0.7)
    .wave(14, 'note', 4, 0.5, 0.85, 0.15)
    .wave(18, 'brolly', 5, 0.4, 0.5, 0.95)
    .wave(20.5, 'crab', 3, 0.8, 0.5)
    .wave(22.5, 'rocket', 4, 0.45, 0.2, 0.8)
    .wave(26, 'jelly', 4, 0.5, 0.2, 0.8)
    .wave(29, 'note', 4, 0.45, 0.15, 0.85)
    .wave(32, 'factory', 1, 0, 0.5)
    .wave(34, 'piggy', 3, 0.4, 0.7, 0.15)
    .wave(37, 'fish', 5, 0.4, 0.9, 0.4)
    .wave(39.5, 'popper', 2, 0.8, 0.5)
    .from(44)
    .debut(1, 'maestro', 0.45)
    .wave(2.6, 'kite', 3, 0.4, 0.45)
    .wave(8, 'note', 4, 0.45, 0.2, 0.8)
    .wave(11.5, 'maestro', 1, 0, 0.35)
    .wave(12, 'jelly', 4, 0.4, 0.2, 0.7)
    .wave(16, 'snowman', 2, 1, 0.5)
    .wave(18.5, 'sub', 1, 0, 0.6)
    .wave(21, 'brolly', 5, 0.36, 0.5, 0.95)
    .wave(24, 'maestro', 1, 0, 0.6)
    .wave(24.6, 'flake', 3, 0.4, 0.3, 0.8)
    .midBoss(30)
    .from(30.5)
    .wave(44.5, 'note', 5, 0.4, 0.8, 0.15)
    .gulls(48, 9, 0.3, 2)
    .wave(50, 'flake', 3, 0.5, 0.2, 0.75)
    .wave(53.5, 'rocket', 4, 0.4, 0.8, 0.2)
    .wave(56, 'popper', 3, 0.8, 0.5)
    .wave(58, 'kite', 8, 0.32, 0.5)
    .wave(61, 'note', 4, 0.4, 0.2, 0.8)
    .wave(63, 'jelly', 3, 0.5, 0.75, 0.3)
    .from(96)
    .gulls(0.5, 9, 0.35, 2)
    .wave(3, 'maestro', 1, 0, 0.4)
    .wave(3.6, 'note', 5, 0.36, 0.15, 0.8)
    .wave(8, 'hat', 2, 0.7, 0.5)
    .wave(11.5, 'urchin', 5, 0.4, 0.15, 0.85)
    .wave(15, 'snowman', 3, 0.8, 0.5)
    .wave(17.5, 'sub', 2, 1, 0.3, 0.7)
    .wave(21.5, 'factory', 1, 0, 0.5)
    .wave(23, 'rocket', 5, 0.36, 0.2, 0.8)
    .wave(26.5, 'maestro', 2, 0.6, 0.25, 0.75)
    .wave(27.5, 'flake', 4, 0.4, 0.2, 0.8)
    .wave(33, 'kite', 9, 0.3, 0.5)
    .wave(36, 'popper', 3, 0.7, 0.5)
    .wave(38, 'note', 6, 0.32, 0.85, 0.15)
    .from(139)
    .wave(1, 'maestro', 1, 0, 0.5)
    .wave(1.6, 'note', 6, 0.3, 0.15, 0.85)
    .wave(6, 'snowman', 3, 0.7, 0.5)
    .wave(8, 'hat', 2, 0.5, 0.5)
    .wave(11, 'rocket', 5, 0.32, 0.8, 0.2)
    .wave(13, 'jelly', 5, 0.35, 0.2, 0.8)
    .done();
}

export const STAGES = [playground, elPaso, newYork, detroit, losAngeles, diner, bay, skyway, cartridge, gallery, carnival, factory, reef, garden, peaks, arcade, festival, holiday, library, musicBox];

/** The Blue Plate Diner: pancakes in the air, toast from below, and a burger that opens. */
function diner() {
  return new Timeline()
    .clouds([3, 0.5], [36, 0.3], [79, 0.65], [112, 0.4])
    .wave(3.5, 'flapjack', 5, 0.42, 0.3)
    .wave(7, 'flapjack', 5, 0.42, 0.7)
    .debut(10, 'toaster', 0.4)
    .wave(14, 'puff', 2, 0.6, 0.25, 0.75)
    .wave(22, 'toaster', 2, 1.2, 0.3, 0.7)
    .wave(25, 'flapjack', 7, 0.36, 0.5)
    .wave(28, 'cube', 2, 0.6, 0.3, 0.7)
    .wave(34, 'flapjack', 6, 0.36, 0.25, 0.25, (e, i) => i % 3 === 0 && (e.cd = 0.9))
    .wave(37, 'toaster', 2, 0.8, 0.7, 0.3)
    .wave(39.5, 'star', 2, 0.6, 0.3, 0.7)
    .from(44)
    .debut(1, 'burger', 0.5)
    .wave(6.5, 'flapjack', 7, 0.36, 0.3, 0.3, (e, i) => i % 3 === 0 && (e.cd = 0.9))
    .wave(9.5, 'toaster', 2, 0.9, 0.25, 0.75)
    .wave(13, 'burger', 1, 0, 0.35)
    .wave(16, 'flapjack', 7, 0.36, 0.7)
    .wave(18.5, 'tank', 2, 0.8, 0.3, 0.7)
    .wave(21.5, 'burger', 2, 1, 0.3, 0.7)
    .wave(26, 'toaster', 3, 0.7, 0.2, 0.8)
    .midBoss(30)
    .from(30.5)
    .wave(44.5, 'flapjack', 8, 0.32, 0.5, 0.5, (e, i) => i % 3 === 0 && (e.cd = 0.9))
    .wave(48, 'puff', 3, 0.5, 0.2, 0.8)
    .wave(51, 'toaster', 3, 0.7, 0.2, 0.8)
    .wave(54.5, 'burger', 1, 0, 0.5)
    .wave(58, 'flapjack', 7, 0.34, 0.25)
    .from(96)
    .wave(0.5, 'star', 3, 0.5, 0.2, 0.8)
    .wave(8, 'burger', 2, 0.8, 0.7, 0.3)
    .wave(12, 'toaster', 3, 0.6, 0.8, 0.2)
    .wave(15, 'flapjack', 9, 0.3, 0.3, 0.3, (e, i) => i % 3 === 0 && (e.cd = 0.9))
    .wave(18, 'factory', 1, 0, 0.5)
    .wave(32, 'toaster', 3, 0.5, 0.25, 0.75)
    .wave(34.5, 'burger', 2, 0.6, 0.25, 0.75)
    .wave(39, 'flapjack', 9, 0.3, 0.7)
    .from(139)
    .wave(1, 'toaster', 3, 0.5, 0.2, 0.8)
    .wave(3, 'flapjack', 8, 0.3, 0.4)
    .wave(9, 'burger', 2, 0.6, 0.3, 0.7)
    .wave(12.5, 'puff', 3, 0.4, 0.2, 0.8)
    .done();
}
/** Cartridge Kingdom: everything moves a square at a time, except your nerves. */
function cartridge() {
  return new Timeline()
    .clouds([3, 0.4], [36, 0.3], [79, 0.6], [112, 0.35])
    .gulls(3, 6, 0.3, 0, 'blip')
    .gulls(6.5, 6, 0.65, 0, 'blip')
    .debut(10, 'mimic')
    .wave(14, 'kite', 4, 0.4, 0.3, 0.6)
    .wave(22, 'mimic', 2, 1.4, 0.5)
    .gulls(24.5, 7, 0.4, 3, 'blip')
    .wave(27.5, 'fish', 3, 0.6, 0.9, 0.5)
    .wave(34, 'popper', 2, 1.2, 0.5)
    .gulls(36, 7, 0.6, 3, 'blip')
    .wave(39.5, 'mimic', 2, 1, 0.5)
    .from(44)
    .debut(1, 'glitch', 0.45)
    .gulls(6.5, 7, 0.3, 3, 'blip')
    .wave(9.5, 'glitch', 2, 0.9, 0.3, 0.65)
    .wave(13, 'mimic', 2, 1.2, 0.5)
    .wave(16, 'rocket', 3, 0.5, 0.25, 0.7)
    .wave(19.5, 'glitch', 2, 0.6, 0.65, 0.3)
    .gulls(23, 8, 0.5, 2, 'blip')
    .wave(26, 'popper', 2, 1, 0.5)
    .midBoss(30)
    .from(30.5)
    .gulls(44.5, 8, 0.25, 3, 'blip')
    .wave(47.5, 'glitch', 2, 0.6, 0.35, 0.65)
    .wave(51, 'mimic', 3, 0.9, 0.5)
    .wave(54, 'piggy', 2, 0.6, 0.25, 0.6)
    .gulls(58, 8, 0.55, 2, 'blip')
    .from(96)
    .wave(1, 'glitch', 2, 0.6, 0.3, 0.7)
    .gulls(8, 8, 0.65, 2, 'blip')
    .wave(11, 'mimic', 3, 0.8, 0.5)
    .wave(14, 'fish', 4, 0.45, 0.9, 0.4)
    .wave(17, 'glitch', 3, 0.7, 0.2, 0.7)
    .wave(32, 'factory', 1, 0, 0.5)
    .gulls(34, 9, 0.3, 2, 'blip')
    .wave(37.5, 'glitch', 2, 0.5, 0.6, 0.3)
    .wave(40, 'mimic', 3, 0.7, 0.5)
    .from(139)
    .wave(1, 'glitch', 2, 0.6, 0.3, 0.7)
    .gulls(9, 9, 0.4, 2, 'blip')
    .wave(12, 'mimic', 3, 0.6, 0.5)
    .done();
}
/** The Paintbox Gallery: drips, easels, and paint straight from the tube. */
function gallery() {
  const drips = (l: Timeline, t: number, n: number, x0: number, x1: number, shooter = 0) => l.wave(t, 'splat', n, 0.3, x0, x1, (e, i) => { if (shooter && i % shooter === 0) e.cd = 0.9; });
  const l = new Timeline()
    .clouds([3, 0.5], [36, 0.7], [79, 0.3], [112, 0.6])
    .debut(10, 'easel', 0.6)
    .wave(14, 'plane', 6, 0.32, 0.15)
    .wave(22, 'easel', 2, 1, 0.3, 0.7)
    .wave(27.5, 'dragonfly', 1, 0, 0.5)
    .wave(37, 'easel', 2, 0.8, 0.7, 0.3)
    .wave(40, 'pinwheel', 2, 0.8, 0.2, 0.8)
    .from(44)
    .debut(1, 'squeeze', 0.5)
    .wave(9, 'easel', 2, 0.8, 0.25, 0.75)
    .wave(13, 'squeeze', 1, 0, 0.3)
    .wave(16, 'plane', 7, 0.3, 0.85)
    .wave(20, 'squeeze', 2, 1.2, 0.3, 0.7)
    .wave(25, 'easel', 3, 0.7, 0.2, 0.8)
    .midBoss(30)
    .from(30.5)
    .wave(47.5, 'squeeze', 2, 0.9, 0.7, 0.3)
    .wave(52, 'easel', 3, 0.7, 0.2, 0.8)
    .wave(55, 'pinwheel', 3, 0.7, 0.15, 0.85)
    .from(96)
    .wave(1, 'squeeze', 2, 0.8, 0.25, 0.75)
    .wave(10.5, 'easel', 3, 0.6, 0.8, 0.2)
    .wave(13, 'dragonfly', 2, 0.6, 0.3, 0.7)
    .wave(33, 'easel', 3, 0.5, 0.2, 0.8)
    .wave(35, 'squeeze', 2, 0.8, 0.3, 0.7)
    .from(139)
    .wave(1, 'easel', 3, 0.5, 0.2, 0.8)
    .wave(9.5, 'squeeze', 2, 0.6, 0.3, 0.7)
    .from(0);
  for (const [t, n, a, b, s] of [[3, 5, 0.2, 0.8, 0], [6.5, 5, 0.8, 0.2, 0], [24.5, 7, 0.15, 0.85, 3], [34.5, 7, 0.85, 0.15, 3], [50.5, 7, 0.2, 0.8, 3], [67, 7, 0.8, 0.2, 2], [74.8, 8, 0.15, 0.85, 3], [89, 8, 0.85, 0.15, 2], [104, 8, 0.2, 0.8, 2], [112, 9, 0.85, 0.15, 2], [128.5, 9, 0.15, 0.85, 2], [135, 8, 0.8, 0.2, 2], [142, 6, 0.2, 0.8, 2], [151, 9, 0.15, 0.85, 2]]) drips(l, t, n, a, b, s);
  return l.done();
}
/** Thunder Rock Festival: plectrums by the handful, stacks from the ground, and a crash you can see coming. */
function festival() {
  return new Timeline()
    .clouds([4, 0.4], [36, 0.6], [79, 0.3], [112, 0.5])
    .gulls(2.5, 7, 0.3, 3, 'plectrum')
    .gulls(6, 7, 0.65, 3, 'plectrum')
    .debut(9.5, 'amp')
    .wave(14, 'jelly', 4, 0.45, 0.3, 0.7)
    .wave(22, 'amp', 2, 1.2, 0.5)
    .gulls(25, 8, 0.45, 2, 'plectrum')
    .wave(28, 'rocket', 3, 0.5, 0.25, 0.7)
    .wave(34, 'popper', 3, 0.8, 0.5)
    .gulls(36.5, 8, 0.6, 2, 'plectrum')
    .wave(39.5, 'amp', 2, 1, 0.5)
    .from(44)
    .debut(1, 'cymbal', 0.45)
    .gulls(6.5, 8, 0.3, 2, 'plectrum')
    .wave(9.5, 'cymbal', 2, 0.8, 0.3, 0.65)
    .wave(13.5, 'amp', 2, 0.9, 0.5)
    .wave(16.5, 'brolly', 5, 0.38, 0.5, 0.95)
    .wave(20, 'cymbal', 2, 0.6, 0.65, 0.3)
    .wave(24, 'amp', 3, 0.8, 0.5)
    .midBoss(30)
    .from(30.5)
    .gulls(44.5, 9, 0.25, 2, 'plectrum')
    .wave(47.5, 'cymbal', 2, 0.6, 0.3, 0.7)
    .wave(51.5, 'amp', 3, 0.8, 0.5)
    .wave(55, 'note', 5, 0.4, 0.2, 0.8)
    .gulls(58.5, 9, 0.55, 2, 'plectrum')
    .from(96)
    .wave(0.5, 'cymbal', 2, 0.6, 0.3, 0.7)
    .gulls(8, 9, 0.65, 2, 'plectrum')
    .wave(11, 'amp', 3, 0.7, 0.5)
    .wave(14.5, 'hat', 2, 0.6, 0.5)
    .wave(17.5, 'factory', 1, 0, 0.5)
    .wave(32, 'cymbal', 3, 0.6, 0.2, 0.75)
    .gulls(35.5, 10, 0.3, 2, 'plectrum')
    .wave(38.5, 'amp', 3, 0.6, 0.5)
    .from(139)
    .wave(1, 'cymbal', 2, 0.5, 0.7, 0.3)
    .wave(9, 'amp', 3, 0.5, 0.5)
    .gulls(11, 10, 0.45, 2, 'plectrum')
    .done();
}
/** The Holiday Mash-Up: baubles, presents nobody asked for, and fireworks on a short fuse. */
function holiday() {
  const swing: Tweak = (e, i) => i % 2 === 0 && (e.cd = 0.9);
  return new Timeline()
    .clouds([5, 0.5], [36, 0.3], [79, 0.7], [112, 0.4])
    .wave(2.5, 'bauble', 7, 0.36, 0.3, 0.3, swing)
    .wave(6, 'bauble', 7, 0.36, 0.7, 0.7, swing)
    .debut(9.5, 'gift', 0.45)
    .wave(13.5, 'star', 3, 0.5, 0.2, 0.8)
    .wave(22, 'gift', 3, 0.8, 0.2, 0.8)
    .wave(25, 'bee', 5, 0.36, 0.2, 0.8)
    .wave(28, 'bauble', 7, 0.34, 0.5, 0.5, swing)
    .wave(34, 'ghost', 2, 0.7, 0.3, 0.7)
    .wave(37.5, 'gift', 3, 0.6, 0.8, 0.2)
    .wave(40, 'bauble', 8, 0.32, 0.3, 0.3, swing)
    .from(44)
    .debut(1, 'cracker', 0.5)
    .wave(6, 'bauble', 8, 0.32, 0.7, 0.7, swing)
    .wave(9, 'cracker', 2, 0.8, 0.3, 0.7)
    .wave(12.5, 'gift', 3, 0.7, 0.2, 0.8)
    .wave(16, 'jaw', 2, 0.6, 0.3, 0.7)
    .wave(20, 'cracker', 3, 0.7, 0.2, 0.8)
    .wave(24.5, 'ghost', 2, 0.6, 0.7, 0.3)
    .midBoss(30)
    .from(30.5)
    .wave(44.5, 'bauble', 9, 0.3, 0.3, 0.3, swing)
    .wave(47.5, 'cracker', 3, 0.6, 0.8, 0.2)
    .wave(51.5, 'gift', 3, 0.6, 0.2, 0.8)
    .wave(54.5, 'dragonfly', 2, 0.6, 0.3, 0.7)
    .wave(58.5, 'bauble', 9, 0.3, 0.7, 0.7, swing)
    .from(96)
    .wave(0.5, 'gift', 3, 0.5, 0.2, 0.8)
    .wave(8, 'cracker', 3, 0.6, 0.2, 0.8)
    .wave(12, 'bee', 7, 0.32, 0.8, 0.2)
    .wave(15, 'ghost', 3, 0.5, 0.2, 0.8)
    .wave(18.5, 'factory', 1, 0, 0.5)
    .wave(32, 'bauble', 10, 0.28, 0.5, 0.5, swing)
    .wave(35, 'cracker', 4, 0.5, 0.15, 0.85)
    .wave(39, 'gift', 3, 0.5, 0.25, 0.75)
    .from(139)
    .wave(1, 'cracker', 2, 0.6, 0.3, 0.7)
    .wave(9, 'gift', 4, 0.4, 0.2, 0.8)
    .wave(11.5, 'bauble', 10, 0.28, 0.4, 0.4, swing)
    .done();
}
/** The Storybook Library: books on the wing, ink in the air, and a pen with a mind of its own. */
function library() {
  return new Timeline()
    .clouds([4, 0.4], [36, 0.55], [79, 0.3], [112, 0.5])
    .gulls(2.5, 7, 0.35, 2, 'folio')
    .gulls(6, 7, 0.65, 2, 'folio')
    .debut(9.5, 'inkwell')
    .wave(14, 'brolly', 5, 0.38, 0.5, 0.95)
    .wave(22, 'inkwell', 3, 0.9, 0.5)
    .gulls(25, 8, 0.45, 2, 'folio')
    .wave(28, 'hat', 1, 0, 0.4)
    .wave(34, 'inkwell', 2, 0.8, 0.5)
    .gulls(36.5, 8, 0.55, 2, 'folio')
    .wave(39.5, 'fish', 4, 0.45, 0.9, 0.4)
    .from(44)
    .debut(1, 'quill', 0.45)
    .gulls(6, 9, 0.3, 2, 'folio')
    .wave(9, 'quill', 2, 0.9, 0.35, 0.6)
    .wave(13, 'inkwell', 3, 0.8, 0.5)
    .wave(16.5, 'sub', 1, 0, 0.5)
    .wave(20, 'quill', 3, 0.8, 0.3, 0.65)
    .wave(25, 'inkwell', 3, 0.7, 0.5)
    .midBoss(30)
    .from(30.5)
    .gulls(44.5, 9, 0.3, 2, 'folio')
    .wave(47.5, 'quill', 2, 0.7, 0.6, 0.35)
    .wave(51, 'inkwell', 4, 0.6, 0.5)
    .wave(54.5, 'jelly', 4, 0.4, 0.25, 0.75)
    .gulls(58.5, 9, 0.6, 2, 'folio')
    .from(96)
    .wave(0.5, 'quill', 2, 0.7, 0.35, 0.6)
    .gulls(8, 10, 0.4, 2, 'folio')
    .wave(11.5, 'inkwell', 4, 0.6, 0.5)
    .wave(15, 'hat', 2, 0.6, 0.5)
    .wave(18.5, 'factory', 1, 0, 0.5)
    .wave(32, 'quill', 3, 0.6, 0.3, 0.65)
    .gulls(35.5, 10, 0.6, 2, 'folio')
    .wave(38.5, 'inkwell', 4, 0.5, 0.5)
    .from(139)
    .wave(1, 'quill', 2, 0.6, 0.4, 0.6)
    .wave(9, 'inkwell', 4, 0.5, 0.5)
    .gulls(11, 11, 0.45, 2, 'folio')
    .done();
}
/** Walks a timeline, then raises the alarm and brings on the boss. */
/** The set pieces of each stage: who dances, on which routes, and where the gaps are. */
interface Show {
  /** Early, middle and closing formations. */
  open: [Kind, Route, number]; middle: [Kind, Route, number]; close: [Kind, Route, number];
  /** Two flanking arrivals: who, from where, how many, and at what height or column. */
  flanks: [Kind, Route, number, number][];
  /** Two runs of gates, and how far the second run's gaps slide about. */
  gates: [number[], number[]]; sway: number;
}
const SHOWS: Show[] = [
  { open: ['dart', 'zig', 7], middle: ['dart', 'weave', 10], close: ['dart', 'swirl', 8], flanks: [['dart', 'left', 4, 0.3], ['plane', 'right', 5, 0.35]], gates: [[0.5, 0.3, 0.6], [0.35, 0.65, 0.4, 0.7]], sway: 0 },
  { open: ['bat', 'loop', 6], middle: ['bat', 'zig', 8], close: ['chile', 'weave', 6], flanks: [['bat', 'left', 5, 0.35], ['bat', 'rear', 4, 0.3]], gates: [[0.45, 0.65, 0.35], [0.35, 0.6, 0.3, 0.55]], sway: 0 },
  { open: ['gazette', 'zig', 7], middle: ['gazette', 'loop', 7], close: ['bagel', 'weave', 8], flanks: [['gazette', 'left', 5, 0.35], ['gazette', 'rear', 4, 0.3]], gates: [[0.4, 0.62, 0.35], [0.6, 0.35, 0.6, 0.4]], sway: 0 },
  { open: ['hubcap', 'zig', 7], middle: ['hubcap', 'weave', 10], close: ['hubcap', 'swirl', 8], flanks: [['hubcap', 'left', 5, 0.3], ['rocket', 'rear', 3, 0.3]], gates: [[0.4, 0.65, 0.35], [0.6, 0.35, 0.6, 0.4]], sway: 0 },
  { open: ['board', 'weave', 8], middle: ['board', 'loop', 7], close: ['board', 'swirl', 8], flanks: [['board', 'left', 5, 0.35], ['snapper', 'rear', 3, 0.35]], gates: [[0.55, 0.32, 0.55], [0.35, 0.6, 0.4, 0.6]], sway: 0 },
  { open: ['flapjack', 'loop', 7], middle: ['flapjack', 'weave', 10], close: ['flapjack', 'swirl', 8], flanks: [['flapjack', 'right', 5, 0.3], ['plane', 'rear', 3, 0.3]], gates: [[0.35, 0.6, 0.4], [0.6, 0.35, 0.65, 0.4]], sway: 0 },
  { open: ['gull', 'zig', 7], middle: ['gull', 'loop', 7], close: ['kite', 'weave', 8], flanks: [['gull', 'left', 4, 0.35], ['gull', 'rear', 4, 0.3]], gates: [[0.5, 0.3, 0.55], [0.6, 0.3, 0.55, 0.25]], sway: 0 },
  { open: ['plane', 'weave', 8], middle: ['plane', 'loop', 7], close: ['dart', 'zig', 9], flanks: [['plane', 'left', 5, 0.3], ['plane', 'rear', 3, 0.25]], gates: [[0.4, 0.65, 0.35], [0.6, 0.3, 0.6, 0.35]], sway: 0 },
  { open: ['blip', 'zig', 7], middle: ['blip', 'loop', 8], close: ['blip', 'weave', 10], flanks: [['blip', 'left', 5, 0.35], ['blip', 'rear', 4, 0.3]], gates: [[0.55, 0.3, 0.5], [0.35, 0.6, 0.3, 0.55]], sway: 20 },
  { open: ['splat', 'swirl', 8], middle: ['splat', 'zig', 9], close: ['splat', 'split', 10], flanks: [['splat', 'left', 5, 0.3], ['plane', 'rear', 4, 0.7]], gates: [[0.4, 0.65, 0.35], [0.6, 0.3, 0.6, 0.35]], sway: 24 },
  { open: ['kite', 'zig', 7], middle: ['gull', 'swirl', 8], close: ['rocket', 'weave', 8], flanks: [['gull', 'rear', 4, 0.7], ['kite', 'left', 5, 0.4]], gates: [[0.35, 0.6, 0.3], [0.5, 0.25, 0.6, 0.4]], sway: 26 },
  { open: ['rocket', 'split', 8], middle: ['dart', 'zig', 10], close: ['plane', 'swirl', 9], flanks: [['rocket', 'left', 5, 0.3], ['plane', 'rear', 4, 0.75]], gates: [[0.3, 0.6, 0.35, 0.65], [0.5, 0.25, 0.6, 0.35]], sway: 30 },
  { open: ['jelly', 'zig', 6], middle: ['gull', 'weave', 10], close: ['gull', 'loop', 9], flanks: [['gull', 'rear', 5, 0.3], ['jelly', 'left', 5, 0.35]], gates: [[0.6, 0.35, 0.65], [0.3, 0.55, 0.25, 0.6]], sway: 34 },
  { open: ['bee', 'loop', 6], middle: ['bee', 'zig', 8], close: ['dart', 'weave', 12], flanks: [['bee', 'right', 5, 0.3], ['dart', 'rear', 4, 0.3]], gates: [[0.65, 0.35, 0.6, 0.3], [0.45, 0.7, 0.4, 0.7]], sway: 38 },
  { open: ['kite', 'swirl', 7], middle: ['rocket', 'zig', 8], close: ['kite', 'weave', 10], flanks: [['gull', 'left', 6, 0.3], ['gull', 'rear', 5, 0.65]], gates: [[0.3, 0.6, 0.3], [0.6, 0.35, 0.65, 0.35]], sway: 40 },
  { open: ['dart', 'swirl', 9], middle: ['plane', 'weave', 12], close: ['bee', 'zig', 9], flanks: [['plane', 'left', 6, 0.3], ['plane', 'rear', 5, 0.7]], gates: [[0.35, 0.65, 0.3, 0.6], [0.6, 0.3, 0.65, 0.4]], sway: 44 },
  { open: ['plectrum', 'swirl', 8], middle: ['plectrum', 'weave', 12], close: ['plectrum', 'loop', 10], flanks: [['plectrum', 'left', 6, 0.3], ['rocket', 'rear', 4, 0.35]], gates: [[0.6, 0.3, 0.55, 0.3], [0.35, 0.65, 0.35, 0.6]], sway: 44 },
  { open: ['bauble', 'loop', 8], middle: ['bauble', 'swirl', 10], close: ['bauble', 'weave', 12], flanks: [['bauble', 'right', 6, 0.3], ['plane', 'rear', 5, 0.7]], gates: [[0.35, 0.6, 0.3, 0.6], [0.6, 0.3, 0.65, 0.35]], sway: 44 },
  { open: ['folio', 'weave', 8], middle: ['folio', 'zig', 10], close: ['folio', 'swirl', 10], flanks: [['folio', 'rear', 5, 0.35], ['folio', 'left', 6, 0.35]], gates: [[0.35, 0.6, 0.3, 0.55], [0.6, 0.35, 0.6, 0.3]], sway: 46 },
  { open: ['note', 'weave', 8], middle: ['gull', 'zig', 10], close: ['kite', 'swirl', 10], flanks: [['rocket', 'rear', 4, 0.3], ['note', 'left', 6, 0.35]], gates: [[0.6, 0.3, 0.55, 0.25], [0.35, 0.65, 0.35, 0.6]], sway: 46 },
];
const UPGRADES = [14.5, 51, 108], DEAL = [5, 8, 7, 6];
/** Slots the set pieces in, giving each a stretch of the stage to itself. */
function choreograph(cues: Cue[], stage: number) {
  const { open, middle, close, flanks, gates, sway } = SHOWS[stage], l = new Timeline();
  l.cues.push(...cues);
  const [f1, f2] = flanks;
  // Three upgrades a stage, dealt round in turn, so all four kinds turn up equally often.
  UPGRADES.forEach((t, i) => l.charm(t, DEAL[(stage * UPGRADES.length + i) % DEAL.length], 0.3 + (i % 2) * 0.3));
  l.swap(17, 21, (l) => l.troupe(17, open[0], open[1], open[2], 0.4));
  l.swap(29.5, 33, (l) => l.troupe(30, f1[0], f1[1], f1[2], f1[3]));
  l.swap(59.5, 67, (l) => l.squeeze(60, gates[0]));
  l.swap(84, 88.5, (l) => l.troupe(84.5, middle[0], middle[1], middle[2], 0.6));
  l.swap(100, 103, (l) => l.troupe(100.5, f2[0], f2[1], f2[2], f2[3]));
  l.swap(116, 127, (l) => l.squeeze(117.5, gates[1], sway));
  l.swap(143, 146, (l) => l.troupe(143.5, close[0], close[1], close[2], 0.5).troupe(146, f1[0], f1[1], f1[2] + 1, f1[3]));
  return l.done();
}

export class StageRunner {
  t = 0;
  /** Counts up once the waves are over; -1 before that. */
  warning = -1;
  private i = 0;
  private quietFor = 0;
  private readonly mid: number;
  private readonly cues: Cue[];

  /** How long the warning lasts, in seconds. */
  readonly lead: number;
  /** Seconds since the mid-boss's own alarm began; -1 when there is none. */
  near = -1;

  /** Boss Rush skips the waves and shortens the alarm; so does meeting the same boss `again`. */
  constructor(private stage: number, private loop: number, private rush = false, checkpoint = false, again = false) {
    this.lead = rush ? TUNING.lead.rush : again ? TUNING.lead.again : TUNING.lead.boss;
    this.cues = rush ? [] : choreograph(STAGES[stage](), stage);
    this.mid = this.cues.findIndex((c) => c.mid);
    if (checkpoint) {
      this.i = this.mid + 1;
      this.t = this.cues[this.mid].t - 1.5;
    }
    if (rush) this.warning = 0;
  }
  /** Roughly how long it takes to reach the boss, in seconds, and how much of that a restart skips. */
  get flight() {
    const last = this.cues.at(-1), pace = TUNING.difficulty.pace * (1 + Math.min(this.loop, 4) * 0.14);
    return last ? { seconds: last.t / pace + 21.4 + this.lead, from: this.t / last.t } : { seconds: 180, from: 0.86 };
  }
  /** The mid-boss has come and gone, so a retry can start from there. */
  passedMid(w: World) {
    return this.mid >= 0 && this.i > this.mid && !w.boss?.mini;
  }
  /** Heavy arrivals in the next moment: where, and how close (1 = far off, 0 = now). */
  incoming(): (Arrival & { k: number })[] {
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
    const pace = TUNING.difficulty.pace * (1 + Math.min(this.loop, 4) * 0.14) * (1 + w.load * TUNING.match.load);
    this.t += dt * pace;
    this.approach(dt, pace);
    while (this.i < this.cues.length && this.cues[this.i].t <= this.t) this.cues[this.i++].run(w);
    if (this.i < this.cues.length) return false;
    if (this.warning < 0) {
      this.quietFor += dt;
      const airClear = w.enemies.length === 0;
      if ((airClear && this.quietFor > 1.5) || this.quietFor > 11) {
        this.warning = 0;
        audio.music(null);
        audio.windDown();
      }
      return false;
    }
    const before = this.warning;
    this.warning += dt;
    this.alarm(before, w);
    if (this.warning < this.lead) return false;
    w.boss = stageBoss(this.stage, this.loop);
    return true;
  }
  /** What happens in the last seconds before the curtain. `before` is how far it had got last time. */
  private alarm(before: number, w: World) {
    const at = (s: number) => before < s && this.warning >= s;
    if (this.rush) return void (at(0.4) && audio.warn());
    // Four bars or two: either way the last one ends as the curtain falls.
    const bars = this.lead > 6 ? 4 : 2, on = this.lead - (bars * 240) / 140;
    if (at(on)) audio.music('alert', 4 - bars);
    for (let s = on; s < this.lead - 1; s += 2.4) if (at(s)) { audio.siren(); buzz(TUNING.haptics.phase); }
    // One last chance to pick something up.
    if (bars === 4 && at(2)) w.addCloud(W * 0.4);
    // Footsteps, closer and closer together.
    for (const [n, left] of [3.4, 2.5, 1.75, 1.1, 0.6, 0.2].entries()) if (at(this.lead - left)) {
      audio.tread((n + 1) / 6);
      w.jolt(3 + n);
      w.grid.blast(w.side ? W : W / 2, w.side ? w.H * 0.5 : 0, 12 + n * 3, 320);
    }
  }
  /** The mid-boss gets a short alarm of its own, over the end of the wave before it. */
  private approach(dt: number, pace: number) {
    if (this.near >= 0) {
      this.near += dt;
      if (this.i > this.mid) this.near = -1, audio.dim(false);
      return;
    }
    if (this.mid < 0 || this.i > this.mid || (this.cues[this.mid].t - this.t) / pace > TUNING.lead.mid) return;
    this.near = 0;
    audio.dim(true);
    audio.siren();
  }
}
