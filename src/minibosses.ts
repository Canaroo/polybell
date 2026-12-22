import { audio } from './audio';
import { Boss, type Hit } from './bosses';
import { TUNING } from './config';
import { C, CONFETTI, TAU, face, inner, neon, poly, reg, type G } from './draw';
import { W, type World } from './entities';

/** A quick mid-stage scrap: arrives fast, dies in one bang, leaves if ignored. */
abstract class MidBoss extends Boss {
  readonly mini = true;
  readonly bonus = TUNING.midBoss.bonus;
  protected intro = 1.1;
  protected home = 165;
  protected cd = 0.8;
  protected n = 0;
  protected radius = 54;
  protected fight(dt: number, w: World) {
    this.cd -= dt;
    this.move(dt, w);
    if (this.cd <= 0) this.attack(w);
  }
  protected abstract move(dt: number, w: World): void;
  protected abstract attack(w: World): void;
  protected shape(x: number, y: number): Hit {
    return Math.hypot(x - this.x, y - this.y) < this.radius ? 1 : 0;
  }
  protected charging() {
    return [{ x: this.x, y: this.y, r: this.radius, left: this.cd }];
  }
}

/** Stage 1: springs out of its box to throw a fan, ducks to puff a ring. */
class JackInTheBox extends MidBoss {
  readonly name = 'JACK-IN-THE-BOX';
  protected home = 205;
  private pop = 0;
  protected move(dt: number, w: World) {
    this.x = W / 2 + Math.sin(this.t * 0.9) * 150;
    this.y = this.home + w.safeTop + Math.sin(this.t * 2) * 8;
    this.pop = Math.max(0, this.pop - dt * 1.4);
  }
  protected attack(w: World) {
    this.cd = 1.25;
    this.pop = 1;
    if (this.n++ % 2) w.ring(this.x, this.y, 12, this.n * 0.4, 112);
    else w.aim({ x: this.x, y: this.y + 20 }, 3, 0.3, 140);
    w.grid.blast(this.x, this.y, 10, 150);
    audio.cloud();
  }
  protected paint(g: G) {
    const up = Math.sin(this.pop * Math.PI) * 30 + 24;
    g.strokeStyle = C.white;
    g.lineWidth = 3;
    g.beginPath();
    for (let i = 0; i <= 8; i++) g.lineTo(i % 2 ? 11 : -11, -8 - (up * i) / 8);
    g.stroke();
    neon(g, poly(-40, -14, 40, -14, 36, 44, -36, 44), C.violet, 4);
    inner(g, reg(5, 17, 0, 0.5), C.lemon, 0.9, 2.4);
    g.save();
    g.translate(0, -up - 18);
    g.rotate(Math.sin(this.t * 5) * 0.12);
    neon(g, poly(-20, -10, -30, -34, -4, -20, 0, -40, 4, -20, 30, -34, 20, -10), C.tangerine, 3);
    neon(g, reg(8, 22, Math.PI / 8), C.lemon, 3.4);
    face(g, 19, this.dying ? 'wow' : 'grin', this.t);
    g.restore();
  }
}

/** Stage 2: glides wall to wall, shedding V-shaped volleys with a clear side to dodge to. */
class PaperCrane extends MidBoss {
  readonly name = 'THE PAPER CRANE';
  protected move(_dt: number, w: World) {
    this.x = W / 2 + Math.sin(this.t * 0.75) * 195;
    this.y = this.home + w.safeTop + Math.sin(this.t * 1.5) * 26;
  }
  protected attack(w: World) {
    this.cd = 0.95;
    if (this.n++ % 3 === 2) return w.aim({ x: this.x, y: this.y + 20 }, 5, 0.26, 140);
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) w.fire(this.x + k * (26 + i * 18), this.y + 24 - i * 13, Math.PI / 2 - k * 0.1 * i, 118);
  }
  protected paint(g: G) {
    const flap = Math.sin(this.t * 6) * 18;
    g.rotate(Math.cos(this.t * 0.75) * 0.14);
    for (const k of [-1, 1]) {
      const wing = poly(k * 8, -8, k * 92, -30 - flap, k * 66, 8 - flap * 0.4, k * 16, 22);
      neon(g, wing, C.coral, 3.4);
      inner(g, poly(k * 8, -8, k * 66, 8 - flap * 0.4, k * 40, -18 - flap * 0.5), C.lemon, 0.6);
    }
    neon(g, poly(0, 50, 14, 14, 10, -24, 0, -40, -10, -24, -14, 14), C.white, 3.4, '#8a6a9a');
    neon(g, poly(-7, 44, 0, 64, 7, 44), C.lemon, 2.6);
    g.translate(0, 16);
    face(g, 13, this.dying ? 'wow' : 'cross', this.t);
  }
}

/** Stage 3: shakes itself, then pours gumballs in slow, swaying arms. */
class GumballMachine extends MidBoss {
  readonly name = 'THE GUMBALL MACHINE';
  protected radius = 58;
  protected move(_dt: number, w: World) {
    const shake = this.cd < 0.35 ? Math.sin(this.t * 60) * 3 : 0;
    this.x = W / 2 + Math.sin(this.t * 0.6) * 130 + shake;
    this.y = this.home + w.safeTop + Math.sin(this.t * 1.8) * 10;
  }
  protected attack(w: World) {
    // Bursts of eight, then a breath.
    const beat = this.n++ % 9;
    if (beat === 8) {
      this.cd = 1.1;
      return w.aim({ x: this.x, y: this.y + 30 }, 3, 0.35, 150);
    }
    this.cd = 0.15;
    for (let k = 0; k < 3; k++) w.fire(this.x, this.y + 10, this.n * 0.24 + (k / 3) * TAU, 112);
  }
  protected charging() {
    return this.n % 9 ? [] : super.charging();
  }
  protected paint(g: G) {
    neon(g, poly(-34, 26, 34, 26, 44, 66, -44, 66), C.magenta, 3.6);
    neon(g, reg(12, 46, Math.PI / 12), C.cyan, 3.8, '#3d3a86');
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + this.t * 0.5, r = 9 + ((i * 7) % 26);
      g.fillStyle = CONFETTI[i % 6];
      g.globalAlpha = 0.6;
      g.beginPath();
      g.arc(Math.cos(a) * r, 16 + Math.sin(a) * r * 0.6, 6, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
    neon(g, poly(-26, -42, 26, -42, 16, -56, -16, -56), C.magenta, 3.2);
    neon(g, reg(6, 8), C.lemon, 2.4);
    g.translate(0, -12);
    face(g, 26, this.dying ? 'wow' : 'smile', this.t);
  }
}

const ALL = [JackInTheBox, PaperCrane, GumballMachine] as const;
export const midBoss = (stage: number, loop: number): Boss => new ALL[stage](TUNING.midBoss.hp[stage], loop, TUNING.midBoss.loopGrowth);
