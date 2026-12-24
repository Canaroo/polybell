import { audio } from './audio';
import { C, CONFETTI, TAU, THREAT, clamp, face, inner, lerp, mix, neon, pick, poly, rand, reg, setFlash, setRich, setTint, type G } from './draw';
import { INK, bulbs, fill, line, ring, rosette, shine, stitch, studs } from './trims';
import { TUNING } from './config';
import { W, chargeRing, fmt, heat, woundTint, type World } from './entities';
import { mar } from './damage';
import { drawMedal } from './regalia';
import { buzz } from './haptics';
import { ENCORES, type Encore } from './moves';

/** In its last round a boss borrows a second special attack, to keep you guessing. */
const SECOND: Record<Encore, Encore> = { rows: 'fans', fans: 'cross', cross: 'spiral', spiral: 'rows', snake: 'fans' };

/** 0 = missed, 1 = hurt it, 2 = bounced off. */
export type Hit = 0 | 1 | 2;

/** Shared boss life cycle: glide in, fight, burst into confetti. */
export abstract class Boss {
  abstract readonly name: string;
  abstract readonly bonus: number;
  x = W / 2;
  y = -150;
  t = 0;
  hp: number;
  max: number;
  gone = false;
  dying = 0;
  hold = 0;
  protected flash = 0;
  protected home = 175;
  /** Mid-bosses arrive and leave quickly, and the stage carries on after them. */
  readonly mini: boolean = false;
  /** Seconds spent gliding in. */
  protected intro = 1.8;
  /** Seconds until its next attacks; a last stand holds both back. */
  protected cd = 1;
  protected cd2 = 0;
  /** Its special attack from the second round on, and how much health it loses first. */
  protected readonly encore: Encore = 'rows';
  protected encoreAt = 0;
  /** Seconds its fight is meant to last. */
  lasts = 30;
  /** Rounds fought so far, seconds left of bracing for the next, and damage it can take right now without shrugging it off. */
  round = 0;
  private guard = 0;
  private room = 0;
  /** Beat of the last stand under way, or -1; and the wait for the next beat or stand. */
  private beat = -1;
  private wait = 0;
  private stands = 0;
  private helped = false;
  private boomIn = 0;
  /** Seconds left on the "new phase" flare. */
  private flare = 0;
  /** How badly damaged it was a moment ago. */
  private worn = 0;
  /** Health the Flow State under way has taken off already. */
  private bitten = 0;

  constructor(hp: number, protected loop: number, growth = 0.35) {
    this.hp = this.max = Math.round(hp * (1 + loop * growth));
    this.room = this.max * TUNING.bout.slack;
  }
  /** A Flow State begins: it gets one fresh helping of damage. */
  braced() {
    this.bitten = 0;
  }
  protected abstract fight(dt: number, w: World): void;
  protected abstract paint(g: G, w: World): void;
  protected abstract shape(x: number, y: number): Hit;
  /** Extra body parts that hurt to touch. */
  protected touches(_x: number, _y: number, _r: number): boolean {
    return false;
  }

  /** Announces its own changes of mood. */
  protected readonly speaks: boolean = false;
  /** Where its health is divided: 1 is full. */
  get gates() {
    return this.mini ? [0.5] : [2 / 3, 1 / 3];
  }
  /** Announces a change of behaviour. Looks only: it changes no timing. */
  protected alarm(w: World, message: string) {
    this.flare = 1.4;
    w.pop(this.x, this.y + 104, message, C.lemon, 20);
    audio.rage();
    buzz(TUNING.haptics.phase);
  }
  /** Muzzles about to fire: position, size and seconds left. */
  protected charging(): { x: number; y: number; r: number; left: number }[] {
    return [];
  }
  drawTells(g: G, _w: World) {
    for (const c of this.charging()) if (c.left > 0 && c.left < 0.5) chargeRing(g, c.x, c.y, c.r, c.left / 0.5);
    if (this.flare > 0) {
      const k = this.flare / 1.4;
      g.save();
      g.translate(this.x, this.y);
      g.rotate(k * 2);
      g.strokeStyle = THREAT.rim;
      g.lineWidth = 4;
      g.setLineDash([16, 12]);
      g.globalAlpha = Math.sin(k * Math.PI) * (0.65 + 0.35 * Math.sin(this.t * 30));
      g.beginPath();
      g.arc(0, 0, 128, 0, TAU);
      g.stroke();
      g.restore();
    }
  }

  get fighting() {
    return this.t > this.intro && !this.dying;
  }
  hitTest(x: number, y: number): Hit {
    const hit = this.dying || this.y < 0 || this.x > W + 20 ? 0 : this.shape(x, y);
    return hit && this.guard > 0 ? 2 : hit;
  }
  /** `raw` damage ignores how well armed you are. */
  damage(n: number, w: World, raw = false) {
    if (!this.fighting || this.guard > 0) return;
    let hit = raw ? n : n / w.toughness;
    if (w.player.flow > 0) {
      // One Flow State takes a good bite out of it, never the whole thing.
      const { boss, mini, after } = TUNING.match.flow, full = Math.min(hit, Math.max(0, this.max * (this.mini ? mini : boss) - this.bitten));
      this.bitten += full;
      hit = full + (hit - full) * after;
    } else if (!raw) {
      // Ahead of the pace of the fight, most of a hit is shrugged off.
      hit *= 1 + 3 * Math.max(0, (this.t - this.intro) / TUNING.difficulty.bosses / this.lasts - TUNING.bout.tires);
      const full = Math.min(hit, this.room);
      this.room -= full;
      hit = full + (hit - full) * TUNING.bout.spill;
    }
    const gate = (this.gates[this.round] ?? 0) * this.max;
    if (gate && this.hp - hit <= gate) {
      this.hp = gate;
      this.flash = 0.05;
      return this.nextRound(w);
    }
    this.hp -= hit;
    this.flash = 0.05;
    audio.bossHit();
    if (this.hp > 0) return;
    this.hp = 0;
    this.dying = 0.001;
    if (this.mini) return this.finish(w);
    w.freeze = 0.16;
    w.slow = 1;
    w.quiet = true;
    w.lasers = [];
    w.jolt(16);
    // Every leftover bullet turns into points.
    for (let i = 0; i < w.orbs.n; i++) {
      const o = w.orbs.items[i];
      w.bit(o.x, o.y, rand(60, -60), rand(20, -90), pick(CONFETTI), 1, 8, 4);
    }
    w.addScore(w.orbs.n * 50);
    w.orbs.clear();
    for (const e of [...w.enemies]) w.damage(e, 999);
    audio.bossDown();
  }

  update(dt: number, w: World) {
    // Waiting in the wings while its entrance is staged.
    if (this.hold > 0) {
      this.hold -= dt;
      if (w.side) this.x = W + 200;
      return;
    }
    this.t += dt;
    this.flash -= dt;
    if (this.dying) return this.die(dt, w);
    const home = this.home + w.safeTop;
    if (this.t < this.intro) {
      const k = 1 - (1 - Math.min(1, this.t / (this.intro - 0.2))) ** 3;
      if (w.side) {
        this.x = lerp(W + 170, this.berth, k);
        this.y = this.midY(w);
      } else this.y = lerp(-150, home, k);
      if (Math.random() < dt * 9) w.grid.blast(this.x, this.y, 12, 240);
      return;
    }
    if (this.mini && this.t > this.intro + TUNING.midBoss.leavesAfter) {
      if (w.side) this.x += 190 * dt;
      else this.y -= 190 * dt;
      if (this.y < -140 || this.x > W + 140) this.gone = true;
      return;
    }
    const { least, slack, rise } = TUNING.bout;
    this.room = Math.min(this.max * slack, this.room + (this.max * dt) / Math.max(1, this.lasts * least * TUNING.difficulty.bosses));
    this.guard -= dt;
    dt *= 1 + this.round * rise;
    this.fight(dt, w);
    if (this.round && this.rage > this.encoreAt) this.lastStand(dt, w);
    const worn = this.hurt;
    if (worn > this.worn) {
      w.burst(this.x, this.y, C.white, 26, 420);
      audio.shatter(4);
    }
    this.worn = worn;
    this.flare -= dt;
    // One cloud per boss: a single chance to power up mid-fight.
    if (!this.mini && !this.helped && this.t > this.intro + TUNING.bossCloud) {
      this.helped = true;
      w.addCloud(Math.random() < 0.5 ? rand(130, 60) : rand(W - 60, W - 130));
    }
    const p = w.player;
    if (p.dead <= 0 && p.inv <= 0 && p.over[4] <= 0 && (this.shape(p.cx, p.cy) !== 0 || this.touches(p.cx, p.cy, p.core))) w.hurt();
  }
  /** A round is over: its shots are swept away, and it braces before coming back angrier. */
  private nextRound(w: World) {
    this.round++;
    this.guard = TUNING.bout.guard;
    this.wait = 2;
    this.beat = -1;
    this.cd = Math.max(this.cd, 1.4);
    this.cd2 = Math.max(this.cd2, 1.4);
    w.shock(this.x, this.y, 900, C.white);
    w.jolt(8);
    if (!this.speaks) this.alarm(w, this.round === this.gates.length ? 'LAST STAND!' : 'LOOK OUT!');
  }
  /** Its usual attacks pause while it does something special. */
  private lastStand(dt: number, w: World) {
    this.wait -= dt;
    if (this.beat < 0) {
      if (this.wait > 0 || this.occupied || w.player.dead > 0) return;
      this.beat = 0;
      this.wait = 1.3; // time for its last ordinary shots to clear
    }
    this.cd = Math.max(this.cd, 1.1);
    this.cd2 = Math.max(this.cd2, 1.1);
    if (this.wait > 0) return;
    this.wait = ENCORES[this.final && this.stands % 2 ? SECOND[this.encore] : this.encore](this, w, this.beat++, this.max + this.t);
    if (this.wait > 0) return;
    this.beat = -1;
    this.stands++;
    this.wait = (TUNING.encore[this.mini ? 'mini' : 'boss'] * (this.final ? 0.7 : 1)) / (1 + w.load * TUNING.match.load);
  }
  private get final() {
    return this.round >= this.gates.length;
  }
  /** Busy with something a special attack must not interrupt. */
  protected get occupied() {
    return false;
  }
  /** A mid-boss goes out in a single bang, with no pause in the action. */
  private finish(w: World) {
    w.freeze = 0.08;
    w.orbs.clear();
    w.shock(this.x, this.y, 520, C.white);
    w.confetti(this.x, this.y, 90, 560);
    w.burst(this.x, this.y, C.white, 40, 480);
    w.jolt(9);
    w.addScore(this.bonus);
    w.pop(this.x, this.y, fmt(this.bonus), C.lemon, 24);
    for (let i = 0; i < TUNING.heart.midBoss; i++) w.dropHeart(this.x, this.y, 1.8);
    w.cloudAt(this.x, this.y);
    w.dropSpirit(this.x, this.y);
    audio.shatter(5);
    audio.bomb();
    buzz(TUNING.haptics.phase);
    this.dying = 1.9; // past the drawn part of the death
    this.gone = true;
  }
  private die(dt: number, w: World) {
    const last = this.dying;
    this.dying += dt;
    this.boomIn -= dt;
    this.x += Math.sin(this.dying * 70) * 1.6;
    if (this.boomIn <= 0 && this.dying < 1.7) {
      this.boomIn = 0.11;
      const x = this.x + rand(85, -85), y = this.y + rand(70, -70);
      w.burst(x, y, pick(CONFETTI), 14, 300);
      w.bit(x, y, 0, 0, pick(CONFETTI), 0.4, rand(80, 40), 3);
      w.grid.blast(x, y, 14, 160);
      audio.shatter(3);
    }
    if (last < 1.8 && this.dying >= 1.8) {
      w.confetti(this.x, this.y, 170, 760);
      w.burst(this.x, this.y, C.white, 60, 620);
      w.shock(this.x, this.y, 900, C.white);
      w.grid.blast(this.x, this.y, 50, 520);
      w.jolt(20);
      w.freeze = 0.1;
      w.addScore(this.bonus);
      w.pop(this.x, this.y, fmt(this.bonus), C.lemon, 26);
      audio.bomb();
      audio.shatter(5);
    }
    if (this.dying > 3.1) this.gone = true;
  }
  /** Its rosette, far behind everything that matters: it opens as the boss arrives, and folds away when it falls. */
  drawBack(g: G, w: World) {
    g.save();
    g.translate(this.x, this.y);
    drawMedal(g, this.name, this.mini, Math.min(2, g.getTransform().a), w.loop, this.t, this.dying ? 1 - this.dying / 1.2 : Math.min(1, Math.max(0, this.t - this.intro * 0.45) / 0.5));
    g.restore();
  }
  draw(g: G, w: World) {
    if (this.dying > 1.8) return;
    g.save();
    g.translate(this.x, this.y);
    setFlash(this.dying ? (Math.sin(this.dying * 40) > 0.4 ? 0.8 : 0) : this.flash > 0 ? 0.3 : 0);
    if (this.dying) g.scale(1 + this.dying * 0.12, 1 + this.dying * 0.12);
    // Nearly beaten, it flushes: the marks on it do the rest of the talking.
    if (this.hurt > 2 && !this.dying) heat(woundTint(1, this.t) * 0.5);
    g.save();
    setRich(true);
    this.paint(g, w);
    setRich(false);
    g.restore();
    setTint('', 0);
    setFlash(0);
    g.restore();
  }
  /** Side view: where it parks, and the middle of the sky it bobs around. */
  protected berth = W - 135;
  protected midY(w: World) {
    return (w.floor + w.safeTop + 64) / 2;
  }
  /** How far gone it looks: 0 whole, 1 marked, 2 battered, 3 coming apart. In step with its rounds. */
  protected get hurt() {
    const k = this.hp / this.max;
    return this.dying || k <= 0.17 ? 3 : k <= (this.mini ? 0.5 : 0.334) ? 2 : k <= (this.mini ? 0.76 : 0.667) ? 1 : 0;
  }
  protected get rage() {
    return 1 - this.hp / this.max;
  }
}

// --- Stage 1: the Disco Teapot --------------------------------------------------
const POT = (() => {
  const p = new Path2D();
  p.moveTo(-52, -44);
  p.lineTo(52, -44);
  p.lineTo(78, 0);
  p.lineTo(56, 50);
  p.lineTo(-56, 50);
  p.lineTo(-78, 0);
  p.closePath();
  return p;
})();
const SPOUT = poly(66, 24, 70, -12, 98, -22, 108, -50, 126, -42, 114, 2);
const HANDLE = new Path2D();
HANDLE.moveTo(-66, -26);
HANDLE.lineTo(-104, -34);
HANDLE.lineTo(-116, 4);
HANDLE.lineTo(-92, 34);
HANDLE.lineTo(-64, 28);

export class DiscoTeapot extends Boss {
  readonly name = 'THE DISCO TEAPOT';
  protected readonly encore = 'rows';
  readonly bonus = 20000;
  private act = 0;
  private actT = 0;
  protected cd = 1;
  private n = 0;
  private lid = 0;

  protected fight(dt: number, w: World) {
    this.x = W / 2 + Math.sin((this.t - 1.8) * 0.6) * 130;
    this.y = this.home + w.safeTop + Math.sin(this.t * 1.7) * 14;
    this.lid = Math.max(0, this.lid - dt * 2.6);
    const angry = this.rage > 0.5;
    this.actT += dt;
    this.cd -= dt;
    const sx = this.x + 116, sy = this.y - 44;
    if (this.actT > [5, 3.6, 3.2][this.act]) {
      this.act = (this.act + 1) % 3;
      this.actT = 0;
      this.cd = 0.7;
      this.n = 0;
    }
    if (this.cd > 0) return;
    if (this.act === 0) {
      // Bubble rings with a doorway that walks around.
      this.cd = angry ? 0.85 : 1.1;
      this.lid = 1;
      const n = angry ? 20 : 16;
      w.ring(this.x, this.y - 10, n, this.n * 0.13, 118, Math.round(n * 0.25 + Math.sin(this.n * 1.1) * 2.4 + n) % n, 3);
      w.grid.blast(this.x, this.y, 13, 200);
      this.n++;
    } else if (this.act === 1) {
      // Pouring: a stream that swings side to side.
      this.cd = angry ? 0.075 : 0.1;
      const a = Math.PI / 2 + 0.25 + Math.sin(this.actT * 2.5) * 1.05;
      w.fire(sx, sy, a, 165);
      if (angry && this.n % 6 === 0) w.fire(this.x - 80, this.y, Math.PI - a, 130);
      this.n++;
    } else {
      // Sugar cubes pop out from under the lid.
      this.cd = 0.55;
      if (this.n++ < (angry ? 5 : 4)) {
        this.lid = 1;
        const c = w.spawn('cube', this.x + rand(60, -60), this.y - 40);
        c.vy = 105;
        c.vx = rand(90, -90);
        c.a = rand(TAU);
        w.burst(this.x, this.y - 60, C.white, 6, 140);
        audio.cloud();
      } else w.aim({ x: this.x, y: this.y + 30 }, angry ? 3 : 1, 0.25);
    }
  }
  protected charging() {
    if (this.act === 0) return [{ x: this.x, y: this.y, r: 84, left: this.cd }];
    if (this.act === 1) return this.n ? [] : [{ x: this.x + 116, y: this.y - 44, r: 14, left: this.cd }];
    return this.n < (this.rage > 0.5 ? 5 : 4) ? [] : [{ x: this.x, y: this.y + 30, r: 26, left: this.cd }];
  }
  protected shape(x: number, y: number): Hit {
    const dx = (x - this.x) / 78, dy = (y - this.y) / 56;
    return dx * dx + dy * dy < 1 ? 1 : 0;
  }
  protected paint(g: G) {
    const { t } = this;
    g.rotate(Math.sin(t * 1.7) * 0.06 + (this.act === 1 && !this.dying ? 0.1 : 0));
    // Party lights.
    g.save();
    g.globalAlpha = 0.1;
    for (let i = 0; i < 6; i++) {
      const a = t * 0.7 + (i / 6) * TAU;
      g.fillStyle = CONFETTI[i];
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a - 0.12) * 230, Math.sin(a - 0.12) * 230);
      g.lineTo(Math.cos(a + 0.12) * 230, Math.sin(a + 0.12) * 230);
      g.fill();
    }
    g.restore();
    neon(g, HANDLE, C.magenta, 7, null);
    neon(g, SPOUT, C.magenta, 3.5);
    neon(g, poly(-34, 50, 34, 50, 42, 62, -42, 62), C.magenta, 3);
    neon(g, POT, C.cyan, 4, '#4a55b8');
    // Mirror tiles.
    g.save();
    g.clip(POT);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 9; c++) {
        const s = Math.sin(t * 4 + r * 2.1 + c * 1.7);
        if (s < 0.05) continue;
        g.globalAlpha = s * 0.42;
        g.fillStyle = CONFETTI[(r * 2 + c) % 6];
        g.fillRect(-81 + c * 18 + 1.5, -45 + r * 19 + 1.5, 15, 16);
      }
    }
    g.restore();
    stitch(g, poly(-49, -36, 49, -36), C.white);
    studs(g, line(9, -50, 42, 50, 42), 3, C.lemon);
    bulbs(g, line(8, -46, -40, 46, -40), 3.2, t);
    studs(g, [62, 0, -62, 0], 4, C.magenta);
    shine(g, 0, 4, 60, -2.75, -2.3);
    mar(g, 'teapot', this.hurt, this.t, POT);
    stitch(g, HANDLE, C.white);
    const l = Math.sin(this.lid * Math.PI) * 24;
    g.save();
    g.translate(0, -46 - l);
    g.rotate(l * 0.008);
    if (this.hurt > 2) g.rotate(-0.07);
    neon(g, poly(-44, 0, -28, -18, 28, -18, 44, 0), C.tangerine, 3.5);
    studs(g, [-24, -8, -8, -8, 8, -8, 24, -8], 3.4, C.lemon);
    mar(g, 'lid', this.hurt, this.t, poly(-44, 0, -28, -18, 28, -18, 44, 0));
    g.translate(0, -27);
    neon(g, reg(8, 9), C.lemon, 3);
    g.restore();
    g.translate(0, 2);
    setRich(false); // a pale face, on dark glass
    face(g, 34, this.dying ? 'wow' : this.rage > 0.5 ? 'cross' : 'grin', t);
  }
}

// --- Stage 2: the Clockwork Pinwheel ----------------------------------------------
const PETAL = poly(0, -34, 20, -8, 12, 30, -12, 30, -20, -8);
const PETAL_FOLD = poly(0, -34, 0, 30, 12, 30);
const GEAR = reg(12, 52, 0, 0.84);

export class ClockworkPinwheel extends Boss {
  readonly name = 'THE CLOCKWORK PINWHEEL';
  protected readonly encore = 'fans';
  readonly bonus = 40000;
  protected home = 205;
  private cyc = 0;
  private spin = 0;
  private goal = 0;
  private open = 0;
  protected cd = 1;
  private n = 0;
  private reach = 300;
  private static readonly CLOSED = 3;
  private static readonly CYCLE = 8;

  /** When (in the cycle) a set of four petals leaves the wheel. */
  private launch(set: number) {
    return ClockworkPinwheel.CLOSED + 0.45 + set * (this.rage > 0.5 ? 0.35 : 0.9);
  }
  /** Position of petal i at `u` (0-1) through its boomerang flight. */
  private flight(i: number, u: number, spin: number, rest: number) {
    const out = Math.sin(u * Math.PI);
    const a = spin + (i / 8) * TAU + out * 1.7 * (i % 2 ? 1 : -1);
    const r = rest + out * this.reach;
    return { x: this.x + Math.cos(a) * r, y: this.y + Math.sin(a) * r, a, out };
  }
  private petal(i: number) {
    return this.flight(i, clamp((this.cyc - this.launch(i % 2)) / 3, 0, 1), this.spin, lerp(44, 82, this.open));
  }
  protected fight(dt: number, w: World) {
    const { CLOSED, CYCLE } = ClockworkPinwheel;
    this.reach = w.H * 0.42;
    this.x = W / 2 + Math.sin((this.t - 1.8) * 0.45) * 90;
    this.y = this.home + w.safeTop + Math.sin(this.t * 1.2) * 12;
    const was = this.cyc;
    this.cyc = (this.cyc + dt) % CYCLE;
    this.cd -= dt;
    if (was < CLOSED && this.cyc >= CLOSED) {
      w.grid.blast(this.x, this.y, 30, 300);
      audio.charge();
      this.cd = 0.6;
    }
    const opening = this.cyc > CLOSED && this.cyc < CYCLE - 0.5;
    this.open = clamp(this.open + (opening ? dt : -dt) * 3, 0, 1);
    const angry = this.rage > 0.5;
    if (!opening) {
      // Tick, tock: the wheel turns in clockwork steps.
      if (this.cd <= 0) {
        this.cd = angry ? 0.5 : 0.62;
        this.goal += TAU / 16;
        this.n++;
        audio.tick();
        if (this.n % 2) w.aim({ x: this.x, y: this.y + 40 }, angry ? 5 : 3, 0.27, 145);
      }
    } else {
      this.goal += dt * 0.5;
      if (this.cd <= 0) {
        this.cd = angry ? 0.85 : 1.15;
        w.ring(this.x, this.y, angry ? 12 : 9, this.n++ * 0.31, 108);
      }
    }
    this.spin += (this.goal - this.spin) * Math.min(1, dt * 14);
  }
  protected shape(x: number, y: number): Hit {
    const d = Math.hypot(x - this.x, y - this.y);
    if (this.open > 0.6) return d < 48 ? 1 : 0;
    return d < 78 ? 2 : 0;
  }
  protected charging() {
    const opening = this.cyc > ClockworkPinwheel.CLOSED && this.cyc < ClockworkPinwheel.CYCLE - 0.5;
    if (opening) return [{ x: this.x, y: this.y, r: 40, left: this.cd }];
    return this.n % 2 ? [] : [{ x: this.x, y: this.y, r: 82, left: this.cd }];
  }
  /** Dashed outbound paths, shown only in the last moment before each set of petals launches. */
  drawTells(g: G, w: World) {
    super.drawTells(g, w);
    const now = this.cyc;
    for (const set of [0, 1]) {
      const launch = this.launch(set);
      if (now < launch - 0.45 || now >= launch) continue;
      g.save();
      g.strokeStyle = THREAT.rim;
      g.lineWidth = 2;
      g.lineCap = 'round';
      g.setLineDash([4, 11]);
      g.lineDashOffset = -this.t * 60;
      g.globalAlpha = 0.55;
      g.beginPath();
      for (let i = set; i < 8; i += 2) {
        for (let u = 0; u <= 0.501; u += 0.05) {
          const p = this.flight(i, u, this.spin + (launch - now + u * 3) * 0.5, 82);
          if (u) g.lineTo(p.x, p.y);
          else g.moveTo(p.x, p.y);
        }
      }
      g.stroke();
      g.restore();
    }
  }
  protected touches(x: number, y: number, r: number) {
    for (let i = 0; i < 8; i++) {
      const p = this.petal(i);
      if (Math.hypot(p.x - x, p.y - y) < 19 + r) return true;
    }
    return false;
  }
  protected paint(g: G) {
    const petals = Array.from({ length: 8 }, (_, i) => this.petal(i));
    const drawPetals = () =>
      petals.forEach((p, i) => {
        const col = i % 2 ? C.coral : C.lemon;
        g.save();
        g.translate(p.x - this.x, p.y - this.y);
        g.rotate(p.a + Math.PI / 2 + p.out * 14);
        neon(g, PETAL, col, 3, mix(col, '#5a2a6a', 0.38));
        g.globalAlpha = 0.35;
        g.fillStyle = C.white;
        g.fill(PETAL_FOLD);
        g.globalAlpha = 1;
        stitch(g, PETAL_FOLD, mix(col, '#5a2a6a', 0.6), 1.6);
        if (i % 3 < this.hurt) mar(g, 'petal', this.hurt, this.t, PETAL);
        g.restore();
      });
    if (this.open > 0.6) drawPetals();
    g.save();
    g.rotate(-this.spin * 1.5);
    neon(g, GEAR, C.mint, 3.5);
    studs(g, ring(8, 41), 3, C.lemon);
    mar(g, 'gear', this.hurt, this.t, GEAR);
    g.restore();
    const hot = this.open > 0.6;
    const beat = 1 + Math.sin(this.t * 10) * 0.05 * this.open;
    g.save();
    g.scale(beat, beat);
    neon(g, reg(8, 34, Math.PI / 8), hot ? C.magenta : C.violet, 3.5);
    inner(g, reg(8, 28, Math.PI / 8), C.white, 0.5);
    face(g, 24, this.dying ? 'wow' : hot ? 'wow' : 'cross', this.t);
    g.restore();
    if (this.open <= 0.6) {
      drawPetals();
      neon(g, reg(8, 15), C.mint, 3);
      rosette(g, 0, 0, 12, C.violet, C.lemon, -this.spin);
    }
  }
}

// --- Stage 3: the Grand Poly-Chandelier --------------------------------------------
export class PolyChandelier extends Boss {
  readonly name = 'THE GRAND POLY-CHANDELIER';
  protected readonly encore = 'snake';
  readonly bonus = 80000;
  protected home = 185;
  private phase = 0;
  private pt = 0;
  protected cd = 1.2;
  protected cd2 = 3;
  private n = 0;
  private turn = 0;
  /** Shot count when the current phase began. */
  private phaseStart = 0;

  protected fight(dt: number, w: World) {
    this.pt += dt;
    this.cd -= dt;
    this.cd2 -= dt;
    this.turn += dt * (0.8 + this.phase * 0.5);
    this.x += (W / 2 + Math.sin(this.pt * 0.5) * [100, 60, 130][this.phase] - this.x) * dt * 1.5;
    this.y = this.home + w.safeTop + Math.sin(this.t * 1.4) * 10;
    const next = Math.min(2, Math.floor(this.rage * 3));
    if (next > this.phase) {
      this.phase = next;
      this.pt = 0;
      this.phaseStart = this.n;
      this.alarm(w, `PHASE ${next + 1}`);
      this.cd = 1.7;
      this.cd2 = 3;
      w.lasers = [];
      w.shock(this.x, this.y, 850, C.lemon);
      w.confetti(this.x, this.y, 60, 520);
      w.jolt(10);
      audio.shatter(5);
      audio.warn();
      return;
    }
    if (this.phase === 0) this.beams(w, 3, 2.7);
    else if (this.phase === 1) this.curtain(w);
    else {
      this.confettiRain(w);
      this.beams(w, 2, 5);
    }
  }
  protected encoreAt = 0.8;
  protected readonly speaks = true;
  protected charging() {
    const at = { x: this.x, y: this.y + 40, r: 40, left: this.cd };
    if (this.phase === 0) return [at];
    return this.n === this.phaseStart ? [at] : [];
  }
  /** Columns of light; at least half the floor always stays safe. */
  private beams(w: World, count: number, every: number) {
    if (this.cd2 <= 0) {
      this.cd2 = every;
      const cols = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5).slice(0, count);
      for (const c of cols) {
        w.lasers.push({ x: (c + 0.5) * (W / 6), y: this.y - 60, ang: Math.PI / 2, w: 58, warn: 1.05, dur: 0.8, t: 0, color: pick([THREAT.rim, THREAT.rim, '#ff4d3d']) });
      }
      audio.charge();
    }
    if (this.phase === 0 && this.cd <= 0) {
      this.cd = 1.25;
      w.aim({ x: this.x, y: this.y + 60 }, 3 + (this.n++ % 2) * 2, 0.24, 140);
    }
  }
  /** Interleaved spirals that part like curtains. */
  private curtain(w: World) {
    if (this.cd > 0) return;
    this.cd = 0.17;
    const a = this.n * 0.145, flip = Math.floor(this.pt / 5) % 2 ? -1 : 1;
    for (let k = 0; k < 4; k++) w.fire(this.x, this.y + 20, a * flip + (k / 4) * TAU, 104);
    if (this.n % 12 === 0) w.aim({ x: this.x, y: this.y + 60 }, 1, 0, 170);
    this.n++;
  }
  private confettiRain(w: World) {
    if (this.cd > 0) return;
    this.cd = 0.17;
    w.fire(rand(W - 15, 15), -15, Math.PI / 2, rand(108, 66), 1, rand(6, 0.1));
    if (this.n++ % 11 === 0) w.ring(this.x, this.y + 20, 12, this.n * 0.2, 98);
  }

  protected shape(x: number, y: number): Hit {
    const dx = (x - this.x) / 96, dy = (y - this.y - 4) / 62;
    return dx * dx + dy * dy < 1 ? 1 : 0;
  }
  protected paint(g: G) {
    const { t } = this;
    g.strokeStyle = C.lemon;
    g.lineWidth = 3;
    g.setLineDash([8, 7]);
    g.beginPath();
    g.moveTo(0, -70);
    g.lineTo((W / 2 - this.x) * 0.3, -this.y - 60);
    g.stroke();
    g.setLineDash([]);
    neon(g, poly(-14, -78, 14, -78, 24, -54, -24, -54), C.lemon, 3);
    // Two tiers of arms on tilted rings, so the whole thing turns in depth.
    const tiers = [
      { r: 118, y: 12, n: 8, dir: 1, col: C.magenta, s: 1 },
      { r: 74, y: -38, n: 6, dir: -1, col: C.cyan, s: 0.8 },
    ];
    studs(g, line(3, -11, -60, 11, -60), 3, C.magenta);
    const arms = tiers.flatMap((k) =>
      Array.from({ length: k.n }, (_, i) => {
        const a = this.turn * k.dir + (i / k.n) * TAU;
        return { ...k, i, x: Math.cos(a) * k.r, z: Math.sin(a), py: k.y + Math.sin(a) * k.r * 0.22 };
      }),
    );
    const arm = (m: (typeof arms)[number]) => {
      g.save();
      g.globalAlpha = 0.72 + m.z * 0.28;
      g.strokeStyle = m.col;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(0, m.y - 6);
      g.quadraticCurveTo(m.x * 0.6, m.py + 34, m.x, m.py);
      g.stroke();
      g.translate(m.x, m.py);
      const s = m.s * (0.85 + m.z * 0.15);
      g.scale(s, s);
      neon(g, poly(-6, 0, 6, 0, 6, -20, -6, -20), C.white, 2, mix(m.col, C.white, 0.4));
      const f = 1 + Math.sin(t * 12 + m.i * 2) * 0.2;
      // One by one its candles blow out.
      if ((m.i * 5 + m.n) % 7 >= this.hurt * 1.5) neon(g, poly(0, -38 * f, 6, -26, 0, -21, -6, -26), C.tangerine, 2, C.lemon);
      else mar(g, 'snuffed', this.hurt, t + m.i * 0.3);
      const crystal = CONFETTI[(m.i + m.n) % 6];
      neon(g, poly(0, 6, 7, 15, 0, 32, -7, 15), crystal, 2.2);
      g.restore();
    };
    arms.sort((a, b) => a.z - b.z);
    arms.filter((m) => m.z < 0).forEach(arm);
    const heat = [C.violet, C.lime, C.red][this.phase];
    neon(g, poly(-34, -46, 34, -46, 62, -4, 0, 66, -62, -4), heat, 4, mix(heat, '#3a1a6a', 0.5));
    inner(g, poly(-34, -46, 0, -4, 34, -46), C.white, 0.35);
    inner(g, poly(-62, -4, 0, -4, 0, 66), C.white, 0.25);
    // Cut-glass facets, a beaded collar and a jewel on the end.
    fill(g, poly(-34, -46, 0, -46, 0, -4), C.white, 0.2);
    fill(g, poly(34, -46, 62, -4, 0, -4), C.white, 0.1);
    fill(g, poly(0, -4, 62, -4, 0, 66), INK, 0.16);
    bulbs(g, line(7, -31, -44, 31, -44), 3, t);
    studs(g, [-46, 4, -31, 22, -16, 40, 46, 4, 31, 22, 16, 40], 2.8, C.lemon);
    mar(g, 'crystal', this.hurt, this.t, poly(-34, -46, 34, -46, 62, -4, 0, 66, -62, -4));
    neon(g, poly(0, 58, 9, 70, 0, 90, -9, 70), C.cyan, 2.4);
    g.save();
    g.translate(0, -6);
    face(g, 32, this.dying ? 'wow' : (['smile', 'grin', 'cross'] as const)[this.phase], t);
    g.restore();
    arms.filter((m) => m.z >= 0).forEach(arm);
  }
}

export const TOP_BOSSES = [DiscoTeapot, ClockworkPinwheel, PolyChandelier] as const;
