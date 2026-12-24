import { BITE, mar } from './damage';
import { audio } from './audio';
import { Boss, type Hit } from './bosses';
import { C, TAU, THREAT, clamp, face, inner, lerp, mix, neon, poly, rand, reg, type G } from './draw';
import { W, type World } from './entities';
import { MidBoss } from './minibosses';
import { bow, bulbs, circle, fill, line, ring, shine, studs, within } from './trims';

/** The six who run New York, Detroit and Los Angeles. */
const STEEL = '#a9c4dc', DOVE = '#9fb4e8', BUN = '#e8b068', TRUNK = '#c98a5c', FROND = '#7be08a';
export const oval = (x: number, y: number, rx: number, ry: number, turn = 0) => {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, turn, 0, TAU);
  return p;
};
/** One thick limb: dark edge, bright rim, softer middle. */
export function limb(g: G, p: Path2D, wide: number, col: string) {
  g.save();
  g.lineCap = g.lineJoin = 'round';
  for (const [c, lw] of [['#140c30', wide + 12], [mix(col, C.white, 0.3), wide + 2], [mix(col, C.ink, 0.15), wide - 5]] as const) {
    g.strokeStyle = c;
    g.lineWidth = lw;
    g.stroke(p);
  }
  g.restore();
}

// --- New York --------------------------------------------------------------------
/** Halfway: bounces down the avenue on its wheels, and every landing shakes out the relish. */
export class HotDogCart extends MidBoss {
  readonly name = 'THE HOT DOG CART';
  protected readonly encore = 'fans';
  protected berth = W - 122;
  private hop = 0;
  protected move(_dt: number, w: World) {
    const u = (this.t - this.intro) * 1.15, was = this.hop, low = w.floor - 74, high = Math.min(330, (w.floor - w.safeTop) * 0.5);
    this.hop = u % Math.PI;
    // It drops in from the middle of the sky, then hops for as long as it lasts.
    this.y = lerp(this.midY(w), low - Math.abs(Math.sin(u)) * high, clamp(u * 1.4, 0, 1));
    this.x = this.berth + Math.sin(u * 0.5) * 30;
    if (this.hop >= was || u < 1) return;
    for (let i = 0; i < 5; i++) w.fire(this.x - 40, w.floor - 24, -1.8 - i * 0.2, 218 + (i % 2) * 44, 1, 0, 185);
    w.burst(this.x, w.floor - 6, BUN, 12, 200);
    w.jolt(6);
    audio.bomb();
  }
  protected attack(w: World) {
    this.cd = 1.5;
    this.n++;
    w.aim({ x: this.x - 46, y: this.y - 6 }, 3, 0.3, 150);
  }
  protected paint(g: G) {
    const squash = Math.max(0, 1 - this.hop * 5) * 0.16;
    g.translate(0, squash * 60);
    g.scale(1 + squash, 1 - squash);
    // Umbrella on its pole.
    neon(g, poly(18, -30, 24, -30, 24, -88, 18, -88), C.white, 2);
    const brolly = new Path2D('M-46-78C-34-124 76-124 88-78L70-70L54-80L38-70L21-80L4-70L-12-80L-28-70Z');
    neon(g, brolly, C.lemon, 3.6);
    within(g, brolly, () => { for (const x of [-34, 6, 46]) fill(g, new Path2D(`M21-116L${x}-60L${x + 22}-60Z`), C.coral); });
    mar(g, 'brolly', this.hurt, this.t, brolly);
    // The cart: a steel box with a striped skirt, and a window with the menu inside.
    neon(g, poly(-52, -34, 54, -34, 50, 34, -48, 34), STEEL, 4.2, '#4a6a94');
    const body = poly(-52, -34, 54, -34, 50, 34, -48, 34);
    within(g, body, () => { for (let i = 0; i < 8; i++) fill(g, poly(-54 + i * 14, 12, -47 + i * 14, 12, -47 + i * 14, 40, -54 + i * 14, 40), i % 2 ? C.white : C.coral); });
    neon(g, poly(-58, -40, 60, -40, 60, -30, -58, -30), C.white, 2.6);
    for (const x of [-30, 34]) {
      g.save();
      g.translate(x, 42);
      g.rotate(-this.t * 5);
      neon(g, reg(12, 16), C.lemon, 3);
      for (let i = 0; i < 3; i++) inner(g, poly(Math.cos(i * 1.05) * 12, Math.sin(i * 1.05) * 12, -Math.cos(i * 1.05) * 12, -Math.sin(i * 1.05) * 12), C.white, 0.8, 2);
      g.restore();
    }
    // The star of the show, riding on top.
    g.save();
    g.translate(-18, -52);
    g.rotate(Math.sin(this.t * 6) * 0.07);
    // Bites are cut right out of it, so whatever is behind shows through.
    g.save();
    if (this.hurt > 1) for (const [x, y, r] of BITE) {
      const rest = new Path2D();
      rest.rect(-90, -60, 180, 120);
      rest.arc(x, y, r, 0, TAU);
      g.clip(rest, 'evenodd');
    }
    limb(g, new Path2D('M-36 2C-18 12 18 12 36 2'), 27, BUN);
    limb(g, new Path2D('M-46-5C-20 6 20 6 46-5'), 17, C.coral);
    g.save();
    g.strokeStyle = C.lemon;
    g.lineWidth = 4;
    g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    for (let i = 0; i <= 10; i++) g.lineTo(-36 + i * 7.2, -5 + (i % 2 ? 4 : -4) + Math.sin((i / 10) * Math.PI) * 6);
    g.stroke();
    g.restore();
    g.restore();
    mar(g, 'hotdog', this.hurt, this.t);
    g.restore();
    studs(g, line(4, 18, -16, 42, -16), 3, C.lemon);
    mar(g, 'cart', this.hurt, this.t, body);
    shine(g, 0, 0, 38, -2.7, -2.2);
    g.translate(-14, -8);
    face(g, 22, this.dying ? 'wow' : 'cross', this.t, -1);
  }
}

const PERCH = 74;
/** The boss: a pigeon the size of a block, on top of the tallest building in town. */
export class PigeonKing extends Boss {
  readonly name = 'THE PIGEON KING';
  protected readonly encore = 'cross';
  readonly bonus = 30000;
  protected berth = W - 138;
  protected cd = 1;
  private act = 0;
  private left = 3;
  private flap = 0;
  private n = 0;
  private floor = 1000;
  private get mode() {
    return [0, 1, 0, 2][this.act % 4];
  }
  private get head() {
    // Pigeons can't move without nodding.
    return { x: this.x - 44 + Math.sin(this.t * 5) * 9, y: this.y - 66 };
  }
  protected fight(dt: number, w: World) {
    const u = this.t - this.intro, mad = this.rage > 0.5;
    this.floor = w.floor;
    // The tower goes up and down like a lift.
    this.y = this.midY(w) + Math.sin(u * 0.62) * Math.min(180, (w.floor - w.safeTop) * 0.25);
    this.flap = Math.max(0, this.flap - dt);
    this.cd -= dt;
    if (this.cd > 0) return;
    const { x, y } = this.head;
    if (this.mode === 0) {
      w.aim({ x: x - 30, y }, mad ? 5 : 3, 0.27, 152);
      this.cd = mad ? 0.72 : 0.92;
    } else if (this.mode === 1) {
      // One beat of the wings: a wall of feathers with a door in it.
      const top = w.safeTop + 80, n = Math.round((w.floor - 20 - top) / 44), gap = clamp(Math.round(n / 2 + Math.sin(this.n++ * 2.1 + this.act) * n * 0.32), 2, n - 2);
      for (let i = 0; i <= n; i++) if (Math.abs(i - gap) > 1.6) w.fire(W + 8, top + i * 44, Math.PI, 122);
      this.flap = 0.55;
      w.grid.blast(this.x, this.y, 16, 260);
      audio.launch();
      this.cd = mad ? 1.35 : 1.6;
    } else {
      // Coo! The morning edition comes to help.
      for (let i = 0; i < (mad ? 4 : 3); i++) {
        const e = w.enter('gazette', 120 + i * 120);
        Object.assign(e, { cd: 1 + i * 0.4, a: i });
      }
      w.pop(x - 20, y - 60, 'COO!', C.lemon, 22);
      audio.card();
      this.cd = 2.4;
    }
    if (--this.left > 0) return;
    this.act++;
    this.left = [3, mad ? 4 : 3, 3, 1][this.act % 4];
    this.cd = Math.max(this.cd, 1);
  }
  protected shape(x: number, y: number): Hit {
    const h = this.head, dx = (x - this.x - 12) / 78, dy = (y - this.y) / 60;
    if (Math.hypot(x - h.x, y - h.y) < 38 || dx * dx + dy * dy < 1) return 1;
    return Math.abs(x - this.x - 10) < 62 && y > this.y + PERCH ? 2 : 0;
  }
  protected charging() {
    return this.mode === 0 ? [{ x: this.head.x - 8, y: this.head.y, r: 44, left: this.cd }] : this.mode === 1 ? [{ x: this.x + 10, y: this.y, r: 92, left: this.cd }] : [];
  }
  protected paint(g: G, w: World) {
    this.floor = w.floor;
    // The skyscraper it stands on, all the way to the street.
    const foot = this.floor - this.y + 6;
    neon(g, poly(-20, PERCH + 44, 40, PERCH + 44, 40, PERCH, -20, PERCH), STEEL, 3, '#3a5480');
    neon(g, poly(-52, foot, -52, PERCH + 38, 72, PERCH + 38, 72, foot), STEEL, 3.6, '#2f4672');
    for (let y = PERCH + 54, r = 0; y < foot - 16; y += 27, r++) for (let i = 0; i < 4; i++) fill(g, poly(-41 + i * 28, y, -26 + i * 28, y, -26 + i * 28, y + 15, -41 + i * 28, y + 15), (i * 3 + r * 5) % 7 > 2 ? C.lemon : '#1b2a50', 0.95);
    for (const y of [PERCH + 38, PERCH + 2]) neon(g, poly(y > PERCH + 10 ? -60 : -30, y - 5, y > PERCH + 10 ? 80 : 50, y - 5, y > PERCH + 10 ? 80 : 50, y + 5, y > PERCH + 10 ? -60 : -30, y + 5), C.lemon, 2.4);
    // Feet, tail, body.
    for (const x of [-6, 26]) for (const k of [-10, 0, 10]) neon(g, poly(x - 2, 52, x + 2, 52, x + k + 2, 74, x + k - 2, 74), C.coral, 2);
    neon(g, poly(70, -6, 134, 26, 126, 38, 118, 40, 112, 50, 62, 34), DOVE, 3.4, '#4a5c9c');
    for (const k of [0, 1]) inner(g, poly(76, 8 + k * 10, 116, 34 + k * 6), C.white, 0.7, 2.6);
    const body = new Path2D('M-46-44C-78 0-66 60 6 62C60 62 92 34 86 0C78-38 30-34 6-46C-10-54-32-60-46-44Z');
    neon(g, body, DOVE, 4.6, '#5a6cb4');
    within(g, body, () => {
      fill(g, oval(-44, -26, 40, 26, 0.5), C.mint, 0.75);
      fill(g, oval(-48, -8, 38, 14, 0.3), C.magenta, 0.7);
      fill(g, oval(0, 60, 70, 20), C.white, 0.3);
    });
    mar(g, 'pigeon', this.hurt, this.t, body);
    // The wing beats once for every wall of feathers.
    const up = this.flap > 0 ? Math.sin((1 - this.flap / 0.55) * Math.PI) : 0;
    g.save();
    g.translate(10, -18);
    g.rotate(-up * 1.5 + Math.sin(this.t * 2) * 0.04);
    const wing = new Path2D('M-22-8C10-30 56-14 84 22L70 24L66 36L50 34L42 44L26 38C0 36-24 18-22-8Z');
    neon(g, wing, mix(DOVE, C.white, 0.3), 3.8, '#6f82cc');
    for (const k of [0, 1]) inner(g, new Path2D(`M${-4 + k * 6} ${4 + k * 10}C${20 + k * 4} ${2 + k * 10} ${40} ${10 + k * 8} ${62 - k * 10} ${24 + k * 7}`), '#2a3470', 0.9, 3.4);
    mar(g, 'wing', this.hurt, this.t, wing);
    g.restore();
    // A gold chain, because it can.
    studs(g, Array.from({ length: 7 }, (_, i) => [-70 + i * 9, -34 + Math.sin((i / 6) * Math.PI) * 15 + i * 1.5]).flat(), 4.4, C.lemon);
    g.translate(this.head.x - this.x, this.head.y - this.y);
    limb(g, new Path2D('M18 40C16 22 10 12 4 4'), 42, DOVE);
    neon(g, circle(0, 0, 33), DOVE, 4.4, '#5a6cb4');
    if (this.hurt > 1) mar(g, 'dovehead', this.hurt, this.t, circle(0, 0, 33));
    neon(g, poly(-26, -4, -58, 8, -26, 16), C.tangerine, 3);
    neon(g, oval(-28, -4, 8, 5), C.white, 2);
    neon(g, poly(-22, -26, -28, -56, -10, -42, 2, -62, 13, -42, 31, -54, 24, -24), C.lemon, 3.4);
    studs(g, [-28, -56, 2, -62, 31, -54], 4, C.magenta);
    studs(g, [-10, -34, 2, -36, 14, -33], 3, C.cyan);
    mar(g, 'crown', this.hurt, this.t, poly(-22, -26, -28, -56, -10, -42, 2, -62, 13, -42, 31, -54, 24, -24));
    g.translate(-2, 0);
    face(g, 24, this.dying ? 'wow' : this.mode === 2 ? 'grin' : 'cross', this.t, -1);
  }
}

// --- Detroit, from above ------------------------------------------------------------
/** Halfway: bolted to the line, reaching for you. The claw is the part that minds being hit. */
export class RobotArm extends MidBoss {
  readonly name = 'THE ROBOT ARM';
  protected readonly encore = 'spiral';
  protected home = 215;
  protected radius = 46;
  private snap = 0;
  private get base() {
    return { x: W / 2, y: this.top + 96 };
  }
  private top = 0;
  protected move(dt: number, w: World) {
    const u = this.t - this.intro;
    this.top = w.safeTop;
    this.x = W / 2 + Math.sin(u * 0.85) * 178;
    this.y = this.home + w.safeTop + Math.sin(u * 1.7) * 38;
    this.snap = Math.max(0, this.snap - dt * 3);
  }
  protected attack(w: World) {
    this.snap = 1;
    if (this.n++ % 3 < 2) {
      this.cd = 1.05;
      return w.aim({ x: this.x, y: this.y + 34 }, 3, 0.29, 146);
    }
    this.cd = 1.4;
    w.ring(this.x, this.y + 20, 12, this.n * 0.5, 112);
    w.burst(this.x, this.y + 20, C.lemon, 14, 240);
    audio.block();
  }
  protected shape(x: number, y: number): Hit {
    if (super.shape(x, y)) return 1;
    return Math.hypot(x - this.base.x, y - this.base.y) < 34 ? 2 : 0;
  }
  protected paint(g: G, w: World) {
    this.top = w.safeTop;
    const bx = this.base.x - this.x, by = this.base.y - this.y, d = Math.hypot(bx, by), L = 128;
    // Two equal links: the elbow sits off to the outside.
    const h = Math.sqrt(Math.max(0, L * L - (d * d) / 4)), side = this.x < W / 2 ? 1 : -1, ex = bx / 2 + (by / d) * h * side, ey = by / 2 - (bx / d) * h * side;
    neon(g, new Path2D(`M${bx - 48} ${by - 60}H${bx + 48}V${by + 8}L${bx + 30} ${by + 30}H${bx - 30}L${bx - 48} ${by + 8}Z`), STEEL, 3.4, '#33527a');
    for (let i = 0; i < 5; i++) fill(g, poly(bx - 40 + i * 18, by + 4, bx - 31 + i * 18, by + 4, bx - 37 + i * 18, by + 16, bx - 46 + i * 18, by + 16), i % 2 ? C.white : C.lemon);
    limb(g, poly(bx, by, ex, ey), 32, C.tangerine);
    limb(g, poly(0, -22, ex, ey), 25, C.tangerine);
    for (const [x, y, r] of [[bx, by, 21], [ex, ey, 18]]) {
      neon(g, circle(x, y, r), STEEL, 3, '#33527a');
      neon(g, reg(6, r * 0.45, this.t), C.lemon, 2);
    }
    // The hand.
    const grip = 0.35 + Math.sin(this.snap * Math.PI) * 0.5 + (this.cd < 0.35 ? 0.25 : 0);
    for (const k of [-1, 1]) {
      g.save();
      g.scale(k, 1);
      g.translate(20, 18);
      g.rotate(-grip);
      neon(g, poly(-6, -8, 13, -4, 21, 20, 8, 45, 1, 40, 7, 20, -6, 10), C.lemon, 3.2);
      g.restore();
    }
    neon(g, reg(8, 37, Math.PI / 8), C.tangerine, 4.4);
    for (const [x, y] of [[-24, -20], [24, -20], [-24, 20], [24, 20]]) studs(g, [x, y], 3.4, C.white);
    neon(g, reg(8, 26, Math.PI / 8), C.cyan, 2.4, '#123a58');
    shine(g, 0, 0, 30);
    mar(g, 'robot', this.hurt, this.t, reg(8, 37, Math.PI / 8));
    face(g, 21, this.dying ? 'wow' : this.cd < 0.4 ? 'cross' : 'grin', this.t);
  }
}

const REV = 1.05, RUN = 0.72, AWAY = 0.7, BACK = 0.9;
/** The boss: eight cylinders and a bad temper. Seen from above, nose toward you. */
export class MuscleCar extends Boss {
  readonly name = 'THE MUSCLE CAR';
  protected readonly encore = 'snake';
  readonly bonus = 30000;
  protected home = 190;
  protected cd = 1;
  private act = 0;
  private left = 4;
  private n = 0;
  private turn = 0;
  /** Seconds into a charge down the road, or -1; and the lane it takes. */
  charge = -1;
  lane = W / 2;
  private get mode() {
    return [0, 1, 0, 2][this.act % 4];
  }
  protected fight(dt: number, w: World) {
    const u = this.t - this.intro, mad = this.rage > 0.5, home = this.home + w.safeTop;
    if (this.charge >= 0) {
      const was = this.charge, end = w.H + 170;
      this.charge += dt;
      const t = this.charge - REV;
      this.turn *= 1 - Math.min(1, dt * 8);
      if (t < 0) {
        this.x += (this.lane - this.x) * Math.min(1, dt * 7);
        this.y += (home - 34 - this.y) * Math.min(1, dt * 5);
        return;
      }
      if (was < REV) {
        audio.launch();
        audio.laser();
        w.jolt(7);
      }
      if (t < RUN) {
        this.y = lerp(home - 34, end, (t / RUN) ** 1.5);
        if (Math.random() < dt * 60) w.burst(this.x + rand(34, -34), this.y - 80, C.white, 2, 90);
      } else if (t < RUN + AWAY) this.y = -200;
      else this.y = lerp(-200, home, 1 - (1 - Math.min(1, (t - RUN - AWAY) / BACK)) ** 3);
      if (t > RUN + AWAY && was - REV <= RUN + AWAY) this.x = W / 2 + Math.sin(u * 0.7) * 60;
      if (t < RUN + AWAY + BACK) return;
      this.charge = -1;
      this.settle = 0;
      return;
    }
    this.settle = Math.min(1, this.settle + dt * 0.8);
    const spin = this.mode === 1;
    this.x += (W / 2 + Math.sin(u * 0.7) * (spin ? 90 : 165) - this.x) * Math.min(1, dt * 2.2) * this.settle;
    this.y += (home + Math.sin(u * 1.5) * 14 + (spin ? 26 : 0) - this.y) * Math.min(1, dt * 3);
    // Burning donuts: the whole car goes round.
    if (spin) this.turn += dt * (mad ? 3.6 : 3);
    else this.turn += (Math.round(this.turn / TAU) * TAU - this.turn) * Math.min(1, dt * 6);
    this.cd -= dt;
    if (this.cd > 0) return;
    if (this.mode === 0) {
      // Headlights: each eye takes its own shot.
      const k = this.n++ % 2 ? 1 : -1;
      w.aim({ x: this.x + k * 34, y: this.y + 74 }, mad ? 4 : 3, 0.27, 154);
      this.cd = mad ? 0.62 : 0.8;
    } else if (this.mode === 1) {
      for (const k of [0, 1]) w.fire(this.x - Math.sin(this.turn + k * Math.PI) * 74, this.y + Math.cos(this.turn + k * Math.PI) * 74, this.turn + Math.PI / 2 + k * Math.PI, 124);
      this.cd = mad ? 0.15 : 0.19;
    } else {
      this.charge = 0;
      this.lane = clamp(w.player.x, 74, W - 74);
      w.pop(this.x, this.y - 100, 'VROOOM!', C.lemon, 22);
      audio.rage();
      this.cd = 0.8;
    }
    if (--this.left > 0) return;
    this.act++;
    this.left = [mad ? 5 : 4, mad ? 26 : 20, 4, mad ? 2 : 1][this.act % 4];
    this.cd = Math.max(this.cd, 1);
  }
  private settle = 1;
  protected get occupied() {
    return this.charge >= 0 || this.mode === 1;
  }
  protected shape(x: number, y: number): Hit {
    const c = Math.cos(-this.turn), s = Math.sin(-this.turn), dx = x - this.x, dy = y - this.y, u = dx * c - dy * s, v = dx * s + dy * c;
    return Math.abs(u) < 48 && Math.abs(v) < 84 ? 1 : 0;
  }
  protected charging() {
    return this.mode === 0 && this.charge < 0 ? [{ x: this.x + (this.n % 2 ? 34 : -34), y: this.y + 74, r: 20, left: this.cd }] : [];
  }
  drawTells(g: G, w: World) {
    super.drawTells(g, w);
    if (this.charge < 0 || this.charge > REV || this.dying) return;
    const k = this.charge / REV;
    g.save();
    g.fillStyle = THREAT.rim;
    g.globalAlpha = 0.09 + 0.13 * k;
    g.fillRect(this.lane - 56, this.y + 90, 112, w.H);
    g.strokeStyle = THREAT.rim;
    g.lineWidth = 4;
    g.lineCap = g.lineJoin = 'round';
    g.globalAlpha = 0.55 + 0.45 * Math.sin(this.charge * 30);
    g.beginPath();
    for (const s of [-56, 56]) {
      g.moveTo(this.lane + s, this.y + 90);
      g.lineTo(this.lane + s, w.H + 20);
    }
    for (let y = this.y + 130 + k * 50; y < w.H; y += 100) {
      g.moveTo(this.lane - 26, y);
      g.lineTo(this.lane, y + 24);
      g.lineTo(this.lane + 26, y);
    }
    g.stroke();
    g.restore();
  }
  protected paint(g: G) {
    const rev = this.charge >= 0 && this.charge < REV;
    if (rev) g.translate(Math.sin(this.t * 80) * 3, 0);
    g.rotate(this.turn);
    for (const [x, y] of [[-46, -52], [46, -52], [-47, 46], [47, 46]]) neon(g, new Path2D(`M${x - 9} ${y - 19}h18v38h-18z`), C.violet, 2.6, '#2c2050');
    // Exhaust.
    if (rev || this.charge > REV) for (const x of [-28, 28]) neon(g, poly(x - 8, -84, x + 8, -84, x, -112 - Math.sin(this.t * 50) * 12), C.lemon, 2.4, C.tangerine);
    const body = new Path2D('M-34-86C-46-84-48-66-46-40L-50 20C-52 56-46 78-34 86C-14 92 14 92 34 86C46 78 52 56 50 20L46-40C48-66 46-84 34-86Z');
    neon(g, body, C.blue, 5, '#1f4fb4');
    within(g, body, () => {
      for (const x of [-17, 5]) fill(g, poly(x, -100, x + 12, -100, x + 12, 100, x, 100), C.white, 0.92);
      fill(g, poly(-60, -90, -38, -90, -44, 90, -60, 90), C.white, 0.16);
    });
    // Glass, then the roof between.
    neon(g, new Path2D('M-34 6C-20 16 20 16 34 6L28-12C14-6-14-6-28-12Z'), C.cyan, 2.6, '#14385a');
    neon(g, new Path2D('M-30-52C-14-58 14-58 30-52L26-40C12-44-12-44-26-40Z'), C.cyan, 2.4, '#14385a');
    // The blower, breathing.
    const puff = 1 + Math.sin(this.t * (rev ? 40 : 14)) * 0.06;
    g.save();
    g.translate(0, 42);
    g.scale(puff, puff);
    neon(g, poly(-17, -13, 17, -13, 14, 15, -14, 15), STEEL, 3, '#486a90');
    for (const x of [-8, 0, 8]) fill(g, poly(x - 2, -8, x + 2, -8, x + 2, 10, x - 2, 10), '#14243c');
    g.restore();
    // Grille and headlights.
    neon(g, poly(-26, 74, 26, 74, 22, 88, -22, 88), STEEL, 2.6, '#1a2744');
    for (let i = -3; i <= 3; i++) fill(g, poly(i * 7 - 1.4, 76, i * 7 + 1.4, 76, i * 6 + 1.4, 86, i * 6 - 1.4, 86), C.white);
    for (const k of [-1, 1]) {
      neon(g, circle(k * 36, 76, 9), C.lemon, 3, rev ? C.white : undefined);
      studs(g, [k * 38, -82], 4, C.red);
    }
    bulbs(g, line(5, -22, -72, 22, -72), 2.6, this.t);
    mar(g, 'car', this.hurt, this.t, body);
    g.translate(0, -24);
    neon(g, reg(10, 25), C.lemon, 3);
    face(g, 24, this.dying ? 'wow' : 'cross', this.t);
  }
}

// --- Los Angeles -----------------------------------------------------------------
/** Halfway: quiet on set. It calls ACTION, and then the film flies. */
export class MovieCamera extends MidBoss {
  readonly name = 'THE MOVIE CAMERA';
  protected readonly encore = 'rows';
  protected berth = W - 124;
  private roll = 0;
  protected move(dt: number, w: World) {
    const u = this.t - this.intro;
    this.y = this.midY(w) + Math.sin(u * 0.85) * Math.min(160, (w.floor - w.safeTop) * 0.26);
    this.x = this.berth + Math.sin(u * 1.4) * 24;
    if (this.roll <= 0) return;
    // A strip of film whips out of the gate.
    const was = Math.ceil(this.roll / 0.085);
    this.roll -= dt;
    if (Math.ceil(Math.max(0, this.roll) / 0.085) !== was) w.fire(this.x - 74, this.y + 2, Math.PI + Math.sin(this.roll * 7) * 0.62, 176);
  }
  protected attack(w: World) {
    if (this.n++ % 3 === 2) {
      this.roll = 1.1;
      this.cd = 2;
      w.pop(this.x - 30, this.y - 96, 'ACTION!', C.lemon, 20);
      return audio.tick();
    }
    this.cd = 1.05;
    w.aim({ x: this.x - 66, y: this.y }, 4, 0.27, 150);
  }
  protected paint(g: G) {
    const turning = this.roll > 0 ? 9 : 2.2;
    for (const k of [-1, 0, 1]) neon(g, poly(4 + k * 5, 34, 12 + k * 5, 34, 14 + k * 38, 92, 6 + k * 38, 92), TRUNK, 2.6);
    for (const [x, y, r] of [[-14, -60, 27], [40, -54, 32]]) {
      g.save();
      g.translate(x, y);
      g.rotate(-this.t * turning);
      neon(g, reg(18, r), C.violet, 3.6);
      for (let i = 0; i < 5; i++) {
        g.rotate(TAU / 5);
        fill(g, circle(0, -r * 0.6, r * 0.24), '#1c1040');
      }
      studs(g, [0, 0], r * 0.16, C.lemon);
      g.restore();
    }
    const body = poly(-44, -34, 60, -34, 64, 34, -44, 38);
    neon(g, body, C.magenta, 4.6, '#8a2f86');
    within(g, body, () => {
      for (let i = 0; i < 9; i++) fill(g, poly(-52 + i * 16, 20, -44 + i * 16, 20, -52 + i * 16, 40, -60 + i * 16, 40), i % 2 ? C.white : '#1c1040');
      fill(g, poly(-60, 17, 70, 17, 70, 20, -60, 20), C.lemon);
    });
    neon(g, poly(-44, -20, -84, -32, -84, 34, -44, 22), C.cyan, 3.6, '#1a4668');
    neon(g, oval(-84, 1, 9, 33), C.white, 3, this.cd < 0.35 || this.roll > 0 ? THREAT.rim : '#0f2740');
    fill(g, oval(-86, -10, 3, 8), C.white, 0.9);
    mar(g, 'lens', this.hurt, this.t, oval(-84, 1, 9, 33));
    neon(g, reg(5, 13, this.t * 0.5, 0.5), C.lemon, 2.2);
    studs(g, line(3, 44, -22, 44, 6), 4, C.lemon);
    if (Math.sin(this.t * 6) > 0) studs(g, [-34, -24], 5, C.red);
    shine(g, 4, 0, 36, -2.7, -2.2);
    mar(g, 'camera', this.hurt, this.t, body);
    g.translate(10, -8);
    face(g, 23, this.dying ? 'wow' : this.roll > 0 ? 'grin' : 'cross', this.t, -1);
  }
}

/** The boss: ninety feet tall, sunglasses at dusk, and never not on stage. */
export class HollywoodDiva extends Boss {
  readonly name = 'THE HOLLYWOOD DIVA';
  protected readonly encore = 'spiral';
  readonly bonus = 30000;
  protected berth = W - 140;
  protected cd = 1;
  private act = 0;
  private left = 4;
  private n = 0;
  private flip = 0;
  private floor = 1000;
  private get mode() {
    return [0, 1, 0, 2][this.act % 4];
  }
  protected fight(dt: number, w: World) {
    const u = this.t - this.intro, mad = this.rage > 0.5;
    this.floor = w.floor;
    this.y = this.midY(w) - 24 + Math.sin(u * 0.66) * Math.min(165, (w.floor - w.safeTop) * 0.24);
    this.x = this.berth + Math.sin(u * 1.1) * 26;
    this.flip = Math.max(0, this.flip - dt);
    this.cd -= dt;
    if (this.cd > 0) return;
    if (this.mode === 0) {
      // Coconuts, tossed over the shoulder in high arcs.
      for (let i = 0; i < (mad ? 3 : 2); i++) w.fire(this.x - 34, this.y - 40, -2.08 - i * 0.3 + rand(0.07, -0.07), rand(285, 235), 1, 0, 205);
      audio.lob();
      this.cd = mad ? 0.5 : 0.64;
    } else if (this.mode === 1) {
      // The hair flip: a full circle, with a way through that walks round.
      const n = mad ? 20 : 17;
      this.flip = 0.6;
      w.ring(this.x, this.y - 10, n, this.n++ * 0.19, 118, Math.floor(n * 0.42 + rand(3)), 4);
      w.grid.blast(this.x, this.y, 14, 220);
      audio.cloud();
      this.cd = mad ? 0.95 : 1.15;
    } else {
      // Limelight: two beams from above, one of them where you are.
      const wide = W / 6, here = clamp(Math.floor(w.player.cx / wide), 0, 3), other = (here + 2) % 4;
      for (const k of [here, other]) w.lasers.push({ x: (k + 0.5) * wide, y: w.safeTop + 50, ang: Math.PI / 2, w: 60, warn: 1.15, dur: 0.65, t: 0, color: THREAT.rim });
      audio.charge();
      this.cd = mad ? 1.7 : 2;
    }
    if (--this.left > 0) return;
    this.act++;
    this.left = [mad ? 6 : 5, 3, mad ? 6 : 5, 2][this.act % 4];
    this.cd = Math.max(this.cd, 1);
  }
  /** A point down the trunk: 0 at the head, 1 at the ground. */
  private trunk(u: number) {
    return { x: this.x + 14 * u + Math.sin(u * Math.PI) * (30 + Math.sin(this.t * 1.4) * 14), y: lerp(this.y + 20, this.floor + 6, u) };
  }
  protected shape(x: number, y: number): Hit {
    if (Math.hypot(x - this.x, y - this.y) < 60) return 1;
    for (let i = 1; i <= 10; i++) {
      const p = this.trunk(i / 10);
      if (Math.abs(x - p.x) < 24 && Math.abs(y - p.y) < 40) return 1;
    }
    return 0;
  }
  protected charging() {
    return this.mode === 2 ? [] : [{ x: this.x, y: this.y, r: 66, left: this.cd }];
  }
  protected paint(g: G, w: World) {
    this.floor = w.floor;
    // The trunk, ringed, with her own star at the foot of it.
    const p = new Path2D();
    for (let i = 0; i <= 14; i++) { const q = this.trunk(i / 14); p.lineTo(q.x - this.x, q.y - this.y); }
    limb(g, p, 38, TRUNK);
    const rings = Math.max(6, Math.round((this.floor - this.y) / 26));
    for (let i = 2; i < rings; i++) { const q = this.trunk(i / rings), x = q.x - this.x, y = q.y - this.y; inner(g, new Path2D(`M${x - 17} ${y - 3}Q${x} ${y + 7} ${x + 17} ${y - 3}`), '#5a2f34', 0.9, 3.4); }
    for (const u of [0.4, 0.62]) {
      const a = this.trunk(u), b = this.trunk(u + 0.03);
      g.save();
      g.translate(a.x - this.x, a.y - this.y);
      g.rotate(Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2);
      mar(g, 'trunk', this.hurt - (u > 0.5 ? 1 : 0), this.t, poly(-19, -46, 19, -46, 19, 46, -19, 46));
      g.restore();
    }
    const foot = this.trunk(0.86);
    g.save();
    g.translate(foot.x - this.x, foot.y - this.y);
    neon(g, reg(5, 21, 0, 0.5), C.lemon, 3, '#c8902a');
    g.restore();
    // Fronds for hair. They whirl when she flips it.
    const whirl = this.flip > 0 ? Math.sin((1 - this.flip / 0.6) * Math.PI) * 0.7 : 0;
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * 1.06 + (i / 8) * Math.PI * 1.12;
      g.save();
      g.translate(0, -20);
      g.rotate(a + Math.sin(this.t * 2 + i) * 0.06 + whirl);
      const leaf = new Path2D('M18-7C50-24 82-20 108 6L92 4L90 13L76 6L72 15L58 6L52 13L40 5L20 9Z');
      neon(g, leaf, i % 2 ? FROND : C.mint, 3, i % 2 ? '#2f8a5c' : '#3aa87c');
      inner(g, new Path2D('M20 0C50-10 78-8 98 3'), C.white, 0.75, 2.4);
      g.restore();
    }
    neon(g, circle(0, 0, 47), C.peach, 4.8, '#e08a6a');
    within(g, circle(0, 0, 47), () => {
      for (const x of [-34, 24]) fill(g, oval(x, 16, 13, 8), C.magenta, 0.55);
      fill(g, circle(26, -26, 26), C.white, 0.16);
    });
    studs(g, [-20, -46, 6, -50, 30, -40], 8, TRUNK); // coconuts
    bow(g, 36, -30, 15, C.magenta);
    mar(g, 'diva', this.hurt, this.t, circle(0, 0, 47));
    // Earrings that catch the light.
    for (const x of [-42, 45]) { g.save(); g.translate(x, 30 + Math.sin(this.t * 4 + x) * 2); neon(g, reg(5, 10, this.t, 0.5), C.lemon, 2); g.restore(); }
    // The sunglasses: enormous, and pointed.
    for (const x of [-25, 13]) {
      const l = new Path2D(`M${x - 19} ${-14}C${x - 6} -20 ${x + 10} -19 ${x + 18} -12C${x + 19} 6 ${x + 8} 11 ${x - 2} 10C${x - 14} 9 ${x - 20} 0 ${x - 19} -14Z`);
      neon(g, l, C.cyan, 3.4, '#241250');
      fill(g, poly(x - 11, -11, x - 3, -13, x - 9, 4, x - 14, 0), C.white, 0.8);
      if (x > 0) mar(g, 'shades', this.hurt, this.t, l);
    }
    neon(g, poly(-46, -15, -58, -26, -42, -22), C.cyan, 2.4);
    neon(g, poly(31, -15, 46, -27, 34, -22), C.cyan, 2.4);
    const mouth = this.dying || this.flip > 0 ? 9 : 5;
    neon(g, new Path2D(`M-24 24C-18 17-12 17-8 20C-4 17 2 17 8 24C2 ${24 + mouth} -18 ${24 + mouth} -24 24Z`), C.magenta, 3);
    studs(g, [16, 17], 2.4, '#5a2f34');
    studs(g, ring(7, 45, 0.35, 45).filter((_, i, all) => all[(i >> 1) * 2 + 1] > 34), 4, C.white);
  }
}
