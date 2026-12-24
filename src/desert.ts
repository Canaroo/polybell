import { mar } from './damage';
import { audio } from './audio';
import { Boss, type Hit } from './bosses';
import { C, TAU, THREAT, clamp, face, inner, lerp, mix, neon, poly, rand, reg, type G } from './draw';
import { W, type World } from './entities';
import { MidBoss } from './minibosses';
import { bow, fill, line, shine, studs, within } from './trims';

/** The two bosses of El Paso: a boot, and the snake that lived in it. */
const SAND = '#e8b878';
const HAT_BRIM = new Path2D('M-46 4C-52-8-34-2-24-4L24-4C34-2 52-8 46 4C30 13-30 13-46 4Z'), HAT_TOP = new Path2D('M-24-2C-26-24-20-37-9-34C-3-29 3-29 9-34C20-37 26-24 24-2Z');
const HAT = new Path2D(HAT_BRIM);
HAT.addPath(HAT_TOP);
/** A ten-gallon hat, sitting at 0,0. */
export function stetson(g: G, col: string, band: string) {
  neon(g, HAT_TOP, col, 3);
  fill(g, poly(-24, -10, 24, -10, 24, -3, -24, -3), band);
  neon(g, HAT_BRIM, col, 3);
}

/** Halfway: a cowboy boot with nobody in it, or so it seems. Stamps on the ground and throws its spur. */
export class BigBoot extends MidBoss {
  readonly name = 'THE BIG BOOT';
  protected readonly encore = 'fans';
  protected berth = W - 118;
  /** Counts down through a stamp; the ground shakes halfway. */
  private stamp = 0;
  protected move(dt: number, w: World) {
    const u = this.t - this.intro, y = this.midY(w) + Math.sin(u * 0.95) * Math.min(140, (w.floor - w.safeTop) * 0.24), was = this.stamp;
    this.stamp = Math.max(0, was - dt);
    const down = this.stamp ? Math.sin((1 - this.stamp) * Math.PI) ** 3 : 0;
    this.x = this.berth + Math.sin(u * 1.2) * 26;
    this.y = lerp(y, w.floor - 78, down);
    if (was >= 0.5 && this.stamp < 0.5) {
      for (let i = 0; i < 7; i++) w.fire(this.x - 40, w.floor - 24, -1.72 - i * 0.17, 225 + (i % 2) * 46, 0, 0, 185);
      w.burst(this.x - 30, w.floor - 6, SAND, 12, 200);
      w.burst(this.x + 30, w.floor - 6, SAND, 12, 200);
      w.jolt(8);
      audio.bomb();
    }
  }
  protected attack(w: World) {
    if (this.n++ % 3 === 2) {
      this.stamp = 1;
      this.cd = 1.9;
    } else {
      this.cd = 1.05;
      w.aim({ x: this.x - 40, y: this.y + 20 }, 4, 0.27, 150);
    }
  }
  protected paint(g: G) {
    const wiggle = Math.sin(this.t * 7) * 0.05;
    g.rotate(wiggle + (this.stamp > 0.5 ? 0.16 : 0));
    // The spur, always spinning.
    g.save();
    g.translate(47, 38);
    g.rotate(this.t * 6);
    neon(g, reg(8, 19, 0, 0.55), C.lemon, 2.8);
    g.restore();
    const boot = new Path2D('M-26-62C-10-52 12-52 30-64L33 4C36 20 40 34 40 50L-52 50C-66 50-66 30-50 24C-34 18-22 12-24-8Z');
    neon(g, poly(12, 50, 41, 50, 38, 68, 18, 68), '#b0704a', 3);
    neon(g, boot, C.tangerine, 4.4);
    within(g, boot, () => {
      fill(g, poly(-80, 42, 60, 42, 60, 60, -80, 60), '#7a3f2c');
      fill(g, new Path2D('M-40-70L40-70L36-24C16-6-10-6-26-24Z'), C.cyan, 0.92);
    });
    for (const [x, y, s] of [[3, -36, 1], [-12, -28, 0.6], [18, -28, 0.6]]) {
      g.save();
      g.translate(x, y);
      g.scale(s, s);
      neon(g, reg(5, 13, 0, 0.5), C.lemon, 2.2);
      g.restore();
    }
    neon(g, new Path2D('M-26-62C-10-52 12-52 30-64L31-54C12-42-10-42-26-52Z'), C.white, 2.6);
    for (const k of [0, 9]) inner(g, new Path2D(`M-50 ${32 - k}C-38 ${24 - k}-24 ${30 - k}-14 ${18 - k}`), C.white, 0.85, 2.2);
    studs(g, line(5, -44, 46, 30, 46), 2.4, C.lemon);
    neon(g, poly(28, 26, 44, 30, 46, 42, 34, 44), C.lemon, 2.4);
    shine(g, 0, 4, 34, -0.4, 0.4);
    mar(g, 'boot', this.hurt, this.t, boot);
    g.translate(2, 8);
    face(g, 22, this.dying ? 'wow' : this.stamp ? 'cross' : 'grin', this.t, -1);
  }
}

const REST = { x: -62, y: -30 }, STRIKE = { warn: 0.95, out: 0.2, hold: 0.24, back: 0.55 };
const LUNGE = STRIKE.warn + STRIKE.out + STRIKE.hold + STRIKE.back;
/** El Paso's boss: coiled on the ground, neck as tall as the sky, badge on its chest. */
export class SheriffRattler extends Boss {
  readonly name = 'SHERIFF RATTLER';
  protected readonly encore = 'rows';
  readonly bonus = 25000;
  protected berth = W - 122;
  protected cd = 1;
  private act = 0;
  private left = 3;
  /** Time into a strike, or -1; and the height it is aimed at. */
  private lunge = -1;
  private at = 0;
  private floor = 1000;
  private rattle = 0;
  private get mode() {
    return [0, 1, 0, 2][this.act % 4];
  }
  /** How far out the head is, 0-1. */
  private get reach() {
    const t = this.lunge - STRIKE.warn;
    if (this.lunge < 0 || t < 0) return 0;
    if (t < STRIKE.out) return t / STRIKE.out;
    return clamp(1 - (t - STRIKE.out - STRIKE.hold) / STRIKE.back, 0, 1);
  }
  private get head() {
    const k = this.reach, x = this.x + REST.x + Math.sin(this.t * 1.3) * 8, y = this.y + REST.y;
    // Draws back before it goes.
    const cock = this.lunge >= 0 && !k ? Math.min(1, this.lunge / 0.4) * 34 : 0;
    return { x: lerp(x + cock, 96, k), y: this.lunge >= 0 ? lerp(y, this.at, Math.max(k, Math.min(1, this.lunge / 0.5))) : y };
  }
  /** A point along the neck: 0 at the coils, 1 at the head. */
  private neck(u: number) {
    const h = this.head, k = this.reach, foot = this.floor - 92, bend = Math.sin(u * TAU * 0.95 + this.t * 1.6) * 30 * (1 - u * u) * (1 - k * 0.6);
    // Struck out, the neck rises first and then runs level.
    const rise = Math.min(1, u * (1 + k * 1.1)), run = lerp(u, clamp((u - 0.42) / 0.58, 0, 1), k);
    return { x: lerp(this.x + 14, h.x, run) + bend * Math.sin(u * Math.PI), y: lerp(foot, h.y, rise) };
  }
  protected fight(dt: number, w: World) {
    const u = this.t - this.intro, mad = this.rage > 0.5;
    this.floor = w.floor;
    this.y = this.midY(w) - 20 + Math.sin(u * 0.72) * Math.min(170, (w.floor - w.safeTop) * 0.24);
    this.rattle = Math.max(0, this.rattle - dt);
    if (this.lunge >= 0) {
      this.lunge += dt;
      if (this.lunge - dt < STRIKE.warn && this.lunge >= STRIKE.warn) {
        audio.launch();
        w.jolt(5);
      }
      if (this.lunge > LUNGE) this.lunge = -1;
      return;
    }
    this.cd -= dt;
    if (this.cd > 0) return;
    if (this.mode === 0) {
      w.aim(this.head, mad ? 5 : 3, 0.26, 150);
      this.cd = mad ? 0.72 : 0.92;
    } else if (this.mode === 1) {
      // The rattle throws rings with a doorway that walks round.
      const n = mad ? 20 : 17, t = this.tail;
      this.rattle = 0.5;
      w.ring(t.x, t.y, n, this.left * 0.17, 116, Math.floor(n * 0.42 + rand(3)), 4);
      w.grid.blast(t.x, t.y, 13, 200);
      audio.cloud();
      this.cd = mad ? 0.95 : 1.15;
    } else {
      this.lunge = 0;
      this.at = clamp(w.player.cy, w.safeTop + 100, w.floor - 60);
      audio.charge();
      this.cd = 0.45;
    }
    if (--this.left > 0) return;
    this.act++;
    this.left = [3, 4, 3, mad ? 3 : 2][this.act % 4];
    this.cd = Math.max(this.cd, 1);
  }
  protected get occupied() {
    return this.lunge >= 0;
  }
  private get tail() {
    return { x: this.x + 84 + Math.sin(this.t * 2) * 5, y: this.floor - 190 };
  }
  private onNeck(x: number, y: number, r: number) {
    for (let i = 0; i <= 14; i++) {
      const p = this.neck(i / 14);
      if (Math.hypot(x - p.x, y - p.y) < r) return true;
    }
    return false;
  }
  protected shape(x: number, y: number): Hit {
    const h = this.head;
    if (Math.hypot(x - h.x, y - h.y) < 46 || this.onNeck(x, y, 30)) return 1;
    const dx = (x - this.x - 10) / 108, dy = (y - this.floor + 52) / 58;
    return dx * dx + dy * dy < 1 ? 1 : 0;
  }
  protected charging() {
    if (this.mode === 0) return [{ ...this.head, r: 52, left: this.cd }];
    return this.mode === 1 ? [{ ...this.tail, r: 30, left: this.cd }] : [];
  }
  drawTells(g: G, w: World) {
    super.drawTells(g, w);
    if (this.lunge < 0 || this.lunge > STRIKE.warn || this.dying) return;
    // Everywhere the head is about to be.
    g.save();
    g.globalAlpha = 0.16 + 0.1 * Math.sin(this.t * 30);
    g.fillStyle = THREAT.rim;
    g.fillRect(-20, this.at - 42, this.x, 84);
    g.globalAlpha = 0.9;
    g.strokeStyle = THREAT.rim;
    g.lineWidth = 3.4;
    g.setLineDash([16, 11]);
    g.lineDashOffset = this.t * 160;
    g.beginPath();
    for (const s of [-42, 42]) {
      g.moveTo(this.x - 20, this.at + s);
      g.lineTo(-20, this.at + s);
    }
    g.stroke();
    g.restore();
  }
  protected paint(g: G, w: World) {
    this.floor = w.floor;
    const ox = -this.x, oy = -this.y, body = '#b7d85a', dark = '#5d7a34';
    g.translate(ox, oy);
    // Tail and rattle, behind the coils.
    const t = this.tail, shake = (this.rattle > 0 || (this.mode === 1 && this.cd < 0.5) ? Math.sin(this.t * 90) * 7 : Math.sin(this.t * 5) * 2);
    const tail = new Path2D();
    tail.moveTo(this.x + 60, this.floor - 60);
    tail.bezierCurveTo(this.x + 118, this.floor - 80, this.x + 100, this.floor - 130, t.x, t.y + 34);
    this.tube(g, tail, 22, body);
    g.save();
    g.translate(t.x, t.y + 30);
    g.rotate(shake * 0.05);
    for (let i = 0; i < 4; i++) neon(g, poly(-13 + i * 2, -i * 14, 13 - i * 2, -i * 14, 11 - i * 2, -13 - i * 14, -11 + i * 2, -13 - i * 14), C.lemon, 2.8);
    g.restore();
    // Coils, piled from the ground up.
    for (const [y, rx, x] of [[-24, 108, 8], [-60, 88, 12], [-92, 64, 14]]) {
      const c = new Path2D();
      c.ellipse(this.x + x, this.floor + y, rx, 26, 0, 0, TAU);
      neon(g, c, body, 4.4);
      within(g, c, () => {
        for (let i = -4; i <= 4; i++) fill(g, poly(this.x + x + i * 30 - 13, this.floor + y, this.x + x + i * 30, this.floor + y - 13, this.x + x + i * 30 + 13, this.floor + y, this.x + x + i * 30, this.floor + y + 13), dark, 0.9);
        fill(g, poly(this.x + x - 120, this.floor + y + 14, this.x + x + 120, this.floor + y + 14, this.x + x + 120, this.floor + y + 40, this.x + x - 120, this.floor + y + 40), '#fff0c8', 0.55);
      });
      g.save();
      g.translate(this.x + x, this.floor + y);
      const own = new Path2D();
      own.ellipse(0, 0, rx, 26, 0, 0, TAU);
      if (y < -70 || y > -40) mar(g, 'snakecoil', this.hurt, this.t, own);
      g.restore();
    }
    // The neck, one long tube with diamonds down its back.
    const n = new Path2D();
    for (let i = 0; i <= 26; i++) { const p = this.neck(i / 26); n.lineTo(p.x, p.y); }
    this.tube(g, n, 46, body);
    for (let i = 1; i < 12; i++) {
      const p = this.neck(i / 12.5), q = this.neck(i / 12.5 + 0.03);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(Math.atan2(q.y - p.y, q.x - p.x));
      fill(g, poly(-15, 0, 0, -11, 15, 0, 0, 11), dark, 0.95);
      fill(g, poly(-6, 0, 0, -4, 6, 0, 0, 4), C.lemon, 0.9);
      g.restore();
    }
    const b = this.neck(0.2);
    for (const [u, n] of [[0.62, this.hurt], [0.42, this.hurt - 1]]) {
      const p = this.neck(u), q = this.neck(u + 0.03), band = poly(-30, -23, 30, -23, 30, 23, -30, 23);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(Math.atan2(q.y - p.y, q.x - p.x));
      mar(g, 'snakeneck', Math.max(0, n), this.t, band);
      g.restore();
    }
    g.save();
    g.translate(b.x - 4, b.y);
    neon(g, reg(6, 25, 0, 0.62), C.lemon, 3);
    studs(g, [0, 0], 6, C.white);
    g.restore();
    // Head: jaws open when it strikes.
    const h = this.head, open = this.lunge >= 0 ? 0.42 : this.mode === 0 && this.cd < 0.25 ? 0.22 : 0.04;
    g.translate(h.x, h.y);
    g.rotate(Math.sin(this.t * 2.2) * 0.05);
    if (Math.sin(this.t * 3) > -0.2 || open > 0.1) {
      const l = 36 + Math.sin(this.t * 24) * 6;
      neon(g, poly(-38, 14, -38 - l, 12, -50 - l, 4, -38 - l, 14, -50 - l, 24, -38 - l, 16, -38, 18), C.magenta, 2.6);
    }
    g.save();
    g.rotate(-open);
    neon(g, new Path2D('M-52 12C-48 34 0 38 34 22L30 4Z'), body, 3.4, '#8a4a6a');
    g.restore();
    neon(g, new Path2D('M-60 8C-64-14-34-36 2-38C34-38 46-18 44 2C40 22 14 20-8 16Z'), body, 4.4);
    if (open > 0.1) for (const x of [-46, -26]) neon(g, poly(x - 5, 10, x + 5, 12, x - 1, 30), C.white, 2.2);
    studs(g, [-52, -2], 2.6, dark);
    // A moustache, for authority.
    neon(g, new Path2D('M-30 8C-44-2-60 8-64 18C-52 14-42 20-30 12C-18 20-8 14 2 16C-2 4-18-2-30 8Z'), C.white, 2.4, '#d8c8e8');
    g.save();
    g.translate(-10, -30);
    g.rotate(-0.12);
    stetson(g, C.peach, C.magenta);
    mar(g, 'snakehat', this.hurt, this.t, HAT);
    bow(g, 18, -8, 6, C.lemon);
    g.restore();
    g.translate(-14, -12);
    face(g, 26, this.dying ? 'wow' : 'cross', this.t, -1);
  }
  /** One thick rope of snake: dark edge, bright rim, softer middle. */
  private tube(g: G, p: Path2D, wide: number, col: string) {
    g.save();
    g.lineCap = g.lineJoin = 'round';
    for (const [c, lw] of [['#140c30', wide + 14], [mix(col, C.white, 0.25), wide + 2], [mix(col, C.ink, 0.12), wide - 5]] as const) {
      g.strokeStyle = c;
      g.lineWidth = lw;
      g.stroke(p);
    }
    g.restore();
  }
}
