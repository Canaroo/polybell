import { audio } from './audio';
import { Boss, type Hit } from './bosses';
import { mar } from './damage';
import { TUNING } from './config';
import { C, CONFETTI, TAU, face, inner, neon, poly, reg, setRich, type G } from './draw';
import { INK, bulbs, fill, line, rosette, shine, studs, within } from './trims';
import { W, type World } from './entities';

/** A quick mid-stage scrap: arrives fast, dies in one bang, leaves if ignored. */
export abstract class MidBoss extends Boss {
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
  protected readonly encore = 'snake';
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
    const box = poly(-40, -14, 40, -14, 36, 44, -36, 44);
    within(g, box, () => {
      for (let i = 0; i < 6; i++) fill(g, poly(-40 + i * 15, 28, -32.5 + i * 15, 44, -47.5 + i * 15, 44), i % 2 ? C.cyan : C.magenta);
      fill(g, poly(-44, -14, 44, -14, 44, -6, -44, -6), C.tangerine);
    });
    studs(g, line(6, -33, -10, 33, -10), 2.6, C.lemon);
    neon(g, reg(5, 17, 0, 0.5), C.lemon, 2.4);
    mar(g, 'jackbox', this.hurt, this.t, box);
    // The crank keeps turning.
    const c = this.t * 4;
    neon(g, poly(38, 12, 48, 12, 48, 18, 38, 18), C.white, 2);
    neon(g, poly(48, 15, 48 + Math.cos(c) * 3, 15 + Math.sin(c) * 14), C.white, 3);
    studs(g, [50, 15 + Math.sin(c) * 14], 5, C.red);
    g.save();
    g.translate(0, -up - 18);
    g.rotate(Math.sin(this.t * 5) * 0.12);
    neon(g, poly(-20, -10, -30, -34, -4, -20, 0, -40, 4, -20, 30, -34, 20, -10), C.tangerine, 3);
    neon(g, reg(8, 22, Math.PI / 8), C.lemon, 3.4);
    studs(g, [-30, -34, 0, -40, 30, -34], 4, C.lemon);
    mar(g, 'jackhead', this.hurt, this.t, reg(8, 22, Math.PI / 8));
    for (let i = 0; i < 5; i++) fill(g, poly(-20 + i * 9, 16, -11 + i * 9, 16, -15.5 + i * 9, 28), i % 2 ? C.cyan : C.magenta);
    face(g, 19, this.dying ? 'wow' : 'grin', this.t);
    g.restore();
  }
}

/** Stage 2: glides wall to wall, shedding V-shaped volleys with a clear side to dodge to. */
class PaperCrane extends MidBoss {
  readonly name = 'THE PAPER CRANE';
  protected readonly encore = 'rows';
  protected move(_dt: number, w: World) {
    this.x = W / 2 + Math.sin(this.t * 0.75) * 195;
    this.y = this.home + w.safeTop + Math.sin(this.t * 1.5) * 26;
  }
  protected attack(w: World) {
    this.cd = 1.15;
    if (this.n++ % 3 === 2) return w.aim({ x: this.x, y: this.y + 20 }, 5, 0.26, 140);
    for (const k of [-1, 1]) for (let i = 0; i < 2; i++) w.fire(this.x + k * (26 + i * 18), this.y + 24 - i * 13, Math.PI / 2 - k * 0.1 * i, 118);
  }
  protected paint(g: G) {
    const flap = Math.sin(this.t * 6) * 18;
    g.rotate(Math.cos(this.t * 0.75) * 0.14);
    for (const k of [-1, 1]) {
      const wing = poly(k * 8, -8, k * 92, -30 - flap, k * 66, 8 - flap * 0.4, k * 16, 22);
      neon(g, wing, C.coral, 3.4);
      fill(g, poly(k * 8, -8, k * 92, -30 - flap, k * 40, 2 - flap * 0.3), C.white, 0.24);
      for (let i = 1; i < 4; i++) studs(g, [k * (20 + i * 16), -6 - i * 5 - flap * (0.2 + i * 0.16)], 3.4, i % 2 ? C.lemon : C.magenta);
      inner(g, poly(k * 8, -8, k * 66, 8 - flap * 0.4, k * 40, -18 - flap * 0.5), C.lemon, 0.6);
      g.save();
      g.scale(k, 1);
      mar(g, 'cranewing', Math.max(0, this.hurt - (k < 0 ? 0 : 1)), this.t, poly(8, -8, 92, -30 - flap, 66, 8 - flap * 0.4, 16, 22));
      g.restore();
    }
    neon(g, poly(0, 50, 14, 14, 10, -24, 0, -40, -10, -24, -14, 14), C.white, 3.4, '#8a6a9a');
    fill(g, poly(0, 50, 14, 14, 10, -24, 0, -40), INK, 0.16);
    neon(g, poly(-12, -30, 0, -68, 12, -30, 0, -38), C.magenta, 2.6);
    neon(g, poly(-6, -34, 0, -56, 6, -34), C.lemon, 1.8);
    rosette(g, 0, -14, 9, C.coral, C.lemon, this.t);
    neon(g, poly(-7, 44, 0, 64, 7, 44), C.lemon, 2.6);
    mar(g, 'cranebody', this.hurt, this.t, poly(0, 50, 14, 14, 10, -24, 0, -40, -10, -24, -14, 14));
    g.translate(0, 16);
    face(g, 13, this.dying ? 'wow' : 'cross', this.t);
  }
}

/** Stage 3: shakes itself, then pours gumballs in slow, swaying arms. */
class GumballMachine extends MidBoss {
  readonly name = 'THE GUMBALL MACHINE';
  protected readonly encore = 'cross';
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
    neon(g, poly(-14, 40, 14, 40, 14, 60, -14, 60), C.lemon, 2.4);
    neon(g, reg(8, 7), C.white, 2);
    studs(g, [-30, 34, 30, 34, -36, 58, 36, 58], 3, C.lemon);
    mar(g, 'gumbase', this.hurt, this.t, poly(-34, 26, 34, 26, 44, 66, -44, 66));
    g.save();
    g.translate(0, 50);
    g.rotate(this.t * 3);
    neon(g, poly(-9, -2, 9, -2, 9, 2, -9, 2), C.white, 1.6);
    g.restore();
    neon(g, reg(12, 46, Math.PI / 12), C.cyan, 3.8, '#3d3a86');
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + this.t * 0.5, r = 9 + ((i * 7) % 26);
      g.fillStyle = CONFETTI[i % 6];
      g.globalAlpha = 0.95;
      g.beginPath();
      g.arc(Math.cos(a) * r, 16 + Math.sin(a) * r * 0.6, 6, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
    shine(g, 0, 0, 37);
    mar(g, 'gumball', this.hurt, this.t, reg(12, 46, Math.PI / 12));
    neon(g, poly(-26, -42, 26, -42, 16, -56, -16, -56), C.magenta, 3.2);
    g.translate(0, -12);
    bulbs(g, line(5, -20, -33, 20, -33), 2.6, this.t);
    setRich(false); // a pale face, on dark glass
    face(g, 26, this.dying ? 'wow' : 'smile', this.t);
  }
}

export const TOP_MIDS = [JackInTheBox, PaperCrane, GumballMachine] as const;
