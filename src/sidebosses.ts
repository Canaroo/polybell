import { mar } from './damage';
import { audio } from './audio';
import { Boss, type Hit } from './bosses';
import { C, TAU, face, inner, lerp, neon, poly, rand, reg, type G } from './draw';
import { bow, bulbs, circle, fill, line, ring, rosette, shine, stitch, studs, within } from './trims';
import { W, type World } from './entities';
import { MidBoss } from './minibosses';

/** How far a side-view boss may drift from the middle of the sky. */
const reach = (w: World, most: number) => Math.min(most, (w.floor - w.safeTop) * 0.26);

// --- mid-bosses ---------------------------------------------------------------
/** Toy Box Bay: takes a deep breath, then lets it all out. */
export class Puffer extends MidBoss {
  readonly name = 'THE PUFFER';
  protected readonly encore = 'spiral';
  protected berth = W - 120;
  private puff = 0;
  protected move(dt: number, w: World) {
    const u = this.t - this.intro, swell = this.n % 2 && this.cd < 0.6 ? 1 : 0;
    this.y = this.midY(w) + Math.sin(u * 1.1) * reach(w, 150);
    this.x = this.berth + Math.sin(u * 0.8) * 30;
    this.puff += (swell - this.puff) * Math.min(1, dt * 7);
    this.radius = 42 + this.puff * 17;
  }
  protected attack(w: World) {
    this.cd = 1.2;
    if (this.n++ % 2) {
      w.ring(this.x, this.y, 13, this.n * 0.5, 115);
      w.grid.blast(this.x, this.y, 16, 200);
      audio.cloud();
    } else w.aim({ x: this.x - 30, y: this.y }, 3, 0.3, 140);
  }
  protected paint(g: G) {
    const s = this.radius / 42, wag = Math.sin(this.t * 8) * 9;
    neon(g, poly(34 * s, 0, 34 * s + 28, -18 + wag, 34 * s + 22, 0, 34 * s + 28, 18 + wag), C.coral, 3);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.3, r = 40 * s, q = r + 9 + this.puff * 9;
      neon(g, poly(Math.cos(a - 0.13) * r, Math.sin(a - 0.13) * r, Math.cos(a) * q, Math.sin(a) * q, Math.cos(a + 0.13) * r, Math.sin(a + 0.13) * r), C.lemon, 2.2);
    }
    neon(g, reg(12, 42 * s), C.tangerine, 3.8);
    within(g, reg(12, 42 * s), () => {
      fill(g, poly(-60 * s, 14 * s, 60 * s, 14 * s, 60 * s, 60 * s, -60 * s, 60 * s), C.white, 0.5);
      for (const [x, y, r] of [[18, -20, 8], [28, -4, 6], [6, -32, 5], [22, 10, 4]]) studs(g, [x * s, y * s], r * s * 0.8, C.magenta);
    });
    const fin = Math.sin(this.t * 10) * 7;
    neon(g, poly(12 * s, 8 * s, 32 * s, 2 * s + fin, 30 * s, 20 * s + fin, 14 * s, 18 * s), C.coral, 2.4);
    bow(g, 6 * s, -44 * s, 13, C.cyan);
    shine(g, 0, 0, 34 * s);
    g.save();
    g.scale(s, s);
    mar(g, 'puffer', this.hurt, this.t, reg(12, 42));
    g.restore();
    g.translate(-9 * s, 0);
    face(g, 24 * s, this.dying || this.puff > 0.4 ? 'wow' : 'cross', this.t, -1);
  }
}

/** Moonlit Carnival: gallops on the spot, kicking horseshoes in high arcs. */
export class RockingHorse extends MidBoss {
  readonly name = 'THE ROCKING HORSE';
  protected readonly encore = 'fans';
  protected berth = W - 125;
  protected move(_dt: number, w: World) {
    const u = this.t - this.intro;
    this.y = this.midY(w) + Math.sin(u * 0.9) * reach(w, 150) - Math.abs(Math.sin(u * 3)) * 26;
    this.x = this.berth + Math.sin(u * 1.3) * 34;
  }
  protected attack(w: World) {
    this.cd = 1.05;
    if (this.n++ % 3 === 2) return w.aim({ x: this.x - 40, y: this.y - 20 }, 4, 0.27, 150);
    for (let i = 0; i < 4; i++) w.fire(this.x - 30, this.y + 10, -1.9 - i * 0.24, 205, 0, 0, 190);
    audio.lob();
  }
  protected paint(g: G) {
    g.rotate(Math.sin((this.t - this.intro) * 6) * 0.14);
    g.strokeStyle = C.lemon;
    g.lineWidth = 6;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(0, -34, 98, 0.72, Math.PI - 0.72);
    g.stroke();
    for (const x of [-28, 26]) neon(g, poly(x - 6, 14, x + 6, 14, x + (x < 0 ? -2 : 12), 50, x + (x < 0 ? -12 : 2), 50), C.white, 2.8);
    neon(g, poly(44, -8, 70, -20, 64, 6, 74, 22, 44, 10), C.magenta, 3);
    neon(g, poly(-40, -12, 42, -14, 48, 8, 36, 24, -34, 24, -44, 8), C.white, 3.8);
    // Dapples, and a saddle blanket with a fringe.
    studs(g, [30, -4, 36, 8, 26, 12], 4, C.peach);
    neon(g, poly(-15, -16, 27, -16, 24, 16, -11, 16), C.cyan, 2.4);
    studs(g, line(6, -9, 16, 22, 16), 2.8, C.lemon);
    neon(g, poly(-20, -14, -30, -56, -54, -52, -74, -34, -68, -22, -48, -26, -42, 6), C.white, 3.6);
    neon(g, poly(-20, -10, -12, -34, -20, -58, -34, -62, -28, -40), C.magenta, 3);
    mar(g, 'horseneck', this.hurt, this.t, poly(-20, -14, -30, -56, -54, -52, -74, -34, -68, -22, -48, -26, -42, 6));
    neon(g, poly(-10, -18, 22, -18, 16, 6, -6, 6), C.violet, 3);
    rosette(g, 5, -5, 9, C.magenta, C.lemon, this.t);
    mar(g, 'horse', this.hurt, this.t, poly(-40, -12, 42, -14, 48, 8, 36, 24, -34, 24, -44, 8));
    // Bridle, bells and hooves.
    g.strokeStyle = C.red;
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(-60, -50);
    g.lineTo(-55, -25);
    g.moveTo(-57, -36);
    g.quadraticCurveTo(-30, -14, -10, -14);
    g.stroke();
    studs(g, [-57, -36, -40, -23, -24, -16], 3.4, C.lemon);
    neon(g, poly(-36, -60, -30, -78, -22, -62), C.white, 2.2);
    for (const x of [-34, 32]) neon(g, poly(x - 6, 44, x + 6, 44, x + 7, 52, x - 7, 52), C.tangerine, 2);
    g.translate(-46, -40);
    face(g, 13, this.dying ? 'wow' : 'cross', this.t, -1);
  }
}

// --- Toy Box Bay: the Wind-Up Whale ----------------------------------------------
export class WindUpWhale extends Boss {
  readonly name = 'THE WIND-UP WHALE';
  protected readonly encore = 'cross';
  readonly bonus = 30000;
  protected berth = W - 146;
  protected cd = 1;
  private act = 0;
  private left = 3;
  /** Attack in progress: 0 snap at you, 1 rain from the blowhole, 2 a wave with a gap. */
  private get mode() {
    return [0, 1, 0, 2][this.act % 4];
  }
  protected fight(dt: number, w: World) {
    const u = this.t - this.intro, mad = this.rage > 0.5;
    this.y = this.midY(w) + Math.sin(u * 0.62) * reach(w, 190);
    this.x = this.berth + Math.sin(u * 0.9) * 16;
    this.cd -= dt;
    if (this.cd > 0) return;
    if (this.mode === 0) {
      w.aim(this.mouth, mad ? 5 : 3, 0.27, 150);
      this.cd = mad ? 0.68 : 0.85;
    } else if (this.mode === 1) {
      w.fire(this.x - 12, this.y - 66, -1.72 - rand(0.95), rand(250, 170), 0, 0, 185);
      this.cd = mad ? 0.11 : 0.15;
      if (this.left % 4 === 0) audio.lob();
    } else {
      // A wall of bubbles rolls in from behind, always with a wide way through.
      const lanes = Math.floor((w.floor - w.safeTop - 80) / 44), wide = 5;
      const gap = Math.floor(rand(lanes - wide));
      for (let i = 0; i < lanes; i++) if (i < gap || i >= gap + wide) w.fire(W + 10, w.safeTop + 88 + i * 44, Math.PI, 122);
      w.grid.blast(this.x, this.y, 30, 300);
      audio.block();
      this.cd = mad ? 1.9 : 2.3;
    }
    if (--this.left > 0) return;
    this.act++;
    this.left = [3, mad ? 18 : 13, 3, 2][this.act % 4];
    this.cd = 1;
  }
  private get mouth() {
    return { x: this.x - 92, y: this.y + 14 };
  }
  protected shape(x: number, y: number): Hit {
    const dx = (x - this.x) / 104, dy = (y - this.y) / 60;
    return dx * dx + dy * dy < 1 ? 1 : 0;
  }
  protected charging() {
    if (this.mode === 2) return [{ x: this.x + 60, y: this.y, r: 70, left: this.cd }];
    return this.mode === 1 ? [{ x: this.x - 12, y: this.y - 62, r: 18, left: this.left > 12 ? this.cd : 9 }] : [{ ...this.mouth, r: 24, left: this.cd }];
  }
  protected paint(g: G) {
    const wag = Math.sin(this.t * 4) * 12;
    // The key that winds it, turning faster as it tires.
    g.save();
    g.translate(26, -58);
    g.scale(Math.cos(this.t * (3 + this.rage * 8)), 1);
    neon(g, poly(-4, 0, -4, -18, -22, -26, -18, -44, 0, -36, 18, -44, 22, -26, 4, -18, 4, 0), C.lemon, 3);
    g.restore();
    neon(g, poly(84, 6, 116, -34 + wag, 136, -40 + wag, 124, -6 + wag, 138, 24 + wag, 114, 20 + wag), C.cyan, 3.6);
    const body = new Path2D();
    body.moveTo(-104, 4);
    body.bezierCurveTo(-100, -72, 40, -80, 98, 0);
    body.bezierCurveTo(60, 62, -84, 74, -104, 4);
    body.closePath();
    neon(g, body, C.blue, 4.4);
    const belly = new Path2D();
    belly.moveTo(-96, 20);
    belly.bezierCurveTo(-50, 30, 20, 30, 62, 24);
    belly.bezierCurveTo(20, 60, -70, 62, -96, 20);
    belly.closePath();
    neon(g, belly, C.white, 2.4, '#6d6bb8');
    for (let i = 0; i < 5; i++) inner(g, poly(-70 + i * 26, 27, -60 + i * 25, 46), C.white, 0.5, 2);
    // Riveted plates, portholes with someone home, and a painted anchor.
    within(g, body, () => {
      stitch(g, poly(-30, -70, -22, 30), C.white);
      stitch(g, poly(40, -60, 36, 40), C.white);
    });
    studs(g, line(7, -76, 14, 66, 15), 2.8, C.lemon);
    for (const x of [-6, 20]) {
      studs(g, [x, -20], 10, C.lemon);
      studs(g, [x, -20], 6, '#8fe0ff');
    }
    shine(g, -20, 22, 76, -2.3, -1.75);
    mar(g, 'whale', this.hurt, this.t, body);
    neon(g, poly(-6, 26, 30, 30, 22, 62 + wag * 0.6, 2, 52), C.cyan, 3);
    // Spray from the blowhole.
    for (let i = 0; i < 5; i++) {
      const k = (this.t * 0.9 + i / 5) % 1;
      g.globalAlpha = 1 - k;
      studs(g, [-12 + (i - 2) * k * 16, -70 - Math.sin(k * 2.6) * 34], 4.5 - k * 2, C.cyan);
    }
    g.globalAlpha = 1;
    neon(g, poly(-22, -56, -2, -58, -4, -66, -20, -65), C.violet, 2.6);
    g.translate(-56, -8);
    face(g, 25, this.dying ? 'wow' : this.mode === 1 ? 'grin' : 'cross', this.t, -1);
  }
}

// --- Moonlit Carnival: the Moon Carousel -------------------------------------------
export class MoonCarousel extends Boss {
  readonly name = 'THE MOON CAROUSEL';
  protected readonly encore = 'spiral';
  readonly bonus = 40000;
  protected berth = W - 150;
  private spin = 0;
  protected cd = 1;
  private n = 0;
  private act = 0;
  private shut = 1;
  private car(i: number) {
    const a = this.spin + (i / 6) * TAU;
    return { x: this.x + Math.cos(a) * 104, y: this.y + Math.sin(a) * 104, a };
  }
  protected fight(dt: number, w: World) {
    const u = this.t - this.intro, mad = this.rage > 0.5;
    this.spin += dt * (mad ? 0.95 : 0.65);
    this.y = this.midY(w) + Math.sin(u * 0.5) * reach(w, 150);
    this.x = this.berth + Math.sin(u * 0.7) * 14;
    this.cd -= dt;
    if (this.cd > 0) return;
    const mode = this.act % 3;
    if (mode === 0) {
      // The cars take turns, front ones first.
      const cars = [0, 1, 2, 3, 4, 5].map((i) => this.car(i)).filter((c) => c.x < this.x + 20);
      if (cars.length) w.aim(cars[this.n % cars.length], mad ? 3 : 2, 0.3, 150);
      this.next(7, 0.5);
    } else if (mode === 1) {
      w.ring(this.x, this.y, mad ? 20 : 16, this.n * 0.21, 112, Math.floor(rand(16)), 3);
      audio.cloud();
      this.next(4, mad ? 0.85 : 1.05);
    } else {
      // Two of five lanes light up; the other three are always clear.
      const top = w.safeTop + 64, tall = (w.floor - top) / 5, a = Math.floor(rand(5)), b = (a + 2 + Math.floor(rand(2))) % 5;
      for (const k of [a, b]) w.lasers.push({ x: W + 20, y: top + (k + 0.5) * tall, ang: Math.PI, w: Math.min(66, tall * 0.5), warn: 1.15, dur: 0.75, t: 0, color: '#ff2a63' });
      audio.charge();
      this.next(2, 2.1);
    }
  }
  private next(times: number, wait: number) {
    this.cd = wait;
    if (++this.n % times) return;
    this.n = 0;
    this.act++;
    this.cd = 1.2;
  }
  protected shape(x: number, y: number): Hit {
    for (let i = 0; i < 6; i++) {
      const c = this.car(i);
      if (Math.hypot(x - c.x, y - c.y) < 23) return 2;
    }
    return Math.hypot(x - this.x, y - this.y) < 60 ? 1 : 0;
  }
  protected charging() {
    return this.act % 3 === 1 ? [{ x: this.x, y: this.y, r: 58, left: this.cd }] : [];
  }
  protected paint(g: G) {
    this.shut = lerp(this.shut, this.act % 3 === 2 ? 1 : 0, 0.1);
    g.strokeStyle = C.violet;
    g.lineWidth = 3;
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = this.spin + (i / 6) * TAU;
      g.moveTo(Math.cos(a) * 52, Math.sin(a) * 52);
      g.lineTo(Math.cos(a) * 104, Math.sin(a) * 104);
    }
    g.stroke();
    g.beginPath();
    g.arc(0, 0, 104, 0, TAU);
    g.lineWidth = 2;
    g.stroke();
    bulbs(g, ring(24, 104, this.spin), 3, this.t);
    for (let i = 0; i < 6; i++) {
      const c = this.car(i);
      g.save();
      g.translate(c.x - this.x, c.y - this.y);
      neon(g, poly(-20, -6, 20, -6, 15, 18, -15, 18), i % 2 ? C.magenta : C.cyan, 3);
      neon(g, poly(-23, -8, 0, -26, 23, -8), C.lemon, 2.6);
      for (let k = 0; k < 4; k++) fill(g, poly(-20 + k * 10, -7, -10 + k * 10, -7, -15 + k * 10, 1), k % 2 ? C.white : C.tangerine);
      studs(g, [-7, 8, 7, 8], 3, C.lemon);
      studs(g, [0, -28], 3.4, C.white);
      g.restore();
    }
    neon(g, reg(16, 58), C.lemon, 4.4);
    for (const [x, y, r] of [[-30, -32, 8], [4, -44, 5], [-42, 16, 6], [-10, 42, 7], [18, 34, 4]]) {
      fill(g, circle(x, y, r), '#8a6a1f', 0.4);
    }
    stitch(g, reg(16, 50), C.white);
    // The dark of the moon: a crescent that closes as it charges its beams.
    g.save();
    g.beginPath();
    g.arc(0, 0, 54, 0, TAU);
    g.clip();
    g.fillStyle = 'rgba(30,22,84,0.5)';
    g.beginPath();
    g.arc(62 - this.shut * 34, -14, 52, 0, TAU);
    g.fill();
    g.restore();
    mar(g, 'moon', this.hurt, this.t, reg(16, 58));
    // A nightcap, for the hour.
    neon(g, poly(-40, -44, 22, -56, 44, -84, 62, -66), C.violet, 3);
    mar(g, 'nightcap', this.hurt, this.t, poly(-40, -44, 22, -56, 44, -84, 62, -66));
    neon(g, poly(-46, -38, 26, -52, 24, -62, -48, -48), C.white, 2.4);
    studs(g, [62, -66], 7, C.white);
    g.translate(-14, 4);
    face(g, 28, this.dying ? 'wow' : this.shut > 0.5 ? 'cross' : 'sleepy', this.t, -1);
  }
}
