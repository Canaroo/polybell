import { mar } from './damage';
import { audio } from './audio';
import { Boss, type Hit } from './bosses';
import { C, TAU, THREAT, clamp, face, inner, lerp, neon, pick, poly, rand, reg, setRich, type G } from './draw';
import { INK, bow, bulbs, fill, line, ring, rosette, shine, stitch, studs, within } from './trims';
import { W, type World } from './entities';
import { MidBoss } from './minibosses';

/** How far a side-view boss may drift from the middle of the sky. */
const reach = (w: World, most: number) => Math.min(most, (w.floor - w.safeTop) * 0.26);

// --- mid-bosses of stages 6 to 10 ------------------------------------------------
/** Bathtub Reef: eight arms, eight bubbles, one half-turn at a time. */
export class OctoPlush extends MidBoss {
  readonly name = 'THE OCTO-PLUSH';
  protected readonly encore = 'spiral';
  protected berth = W - 125;
  protected move(_dt: number, w: World) {
    const u = this.t - this.intro;
    this.y = this.midY(w) + Math.sin(u * 0.9) * reach(w, 170);
    this.x = this.berth + Math.sin(u * 1.7) * 26;
  }
  protected attack(w: World) {
    if (this.n++ % 4 === 3) {
      this.cd = 1.2;
      return w.aim({ x: this.x - 30, y: this.y }, 5, 0.25, 145);
    }
    this.cd = 0.62;
    w.ring(this.x, this.y, 10, this.n * 0.31, 112);
    audio.cloud();
  }
  protected paint(g: G) {
    for (let i = 0; i < 6; i++) {
      const x = -40 + i * 16, sway = Math.sin(this.t * 4 + i) * 10;
      g.lineCap = 'round';
      g.strokeStyle = '#1c0c3a';
      g.lineWidth = 16;
      g.beginPath();
      g.moveTo(x, 20);
      g.quadraticCurveTo(x + sway, 44, x + sway * 1.6 + (i - 2.5) * 5, 62);
      g.stroke();
      g.strokeStyle = i % 2 ? C.magenta : '#ff9be0';
      g.lineWidth = 11;
      g.beginPath();
      g.moveTo(x, 20);
      g.quadraticCurveTo(x + sway, 44, x + sway * 1.6 + (i - 2.5) * 5, 62);
      g.stroke();
      studs(g, [x + sway * 0.55, 40, x + sway * 1.2 + (i - 2.5) * 3, 53], 2.4, C.white);
    }
    const head = new Path2D();
    head.moveTo(-50, 26);
    head.bezierCurveTo(-66, -62, 66, -62, 50, 26);
    head.closePath();
    neon(g, head, C.magenta, 4);
    // Plush: seams, a patch, spots and a sailor's bow.
    stitch(g, poly(8, -42, 14, 20), C.white);
    studs(g, [30, -14, 36, 4, 22, -30], 5, C.violet);
    neon(g, poly(20, 6, 36, 4, 38, 18, 22, 20), C.lemon, 1.8);
    stitch(g, poly(23, 8, 34, 7, 35, 16, 24, 17), INK, 1.5);
    bow(g, 4, -46, 16, C.cyan);
    shine(g, 0, 4, 40);
    mar(g, 'octopus', this.hurt, this.t, head);
    g.translate(-8, 0);
    face(g, 27, this.dying ? 'wow' : 'grin', this.t, -1);
  }
}

/** Clockwork Garden: draws in, then lets out a slow V from each side of its shell. */
export class Snail extends MidBoss {
  readonly name = 'THE WIND-UP SNAIL';
  protected readonly encore = 'snake';
  protected home = 180;
  protected radius = 56;
  protected move(_dt: number, w: World) {
    this.x = W / 2 + Math.sin(this.t * 0.7) * 170;
    this.y = this.home + w.safeTop + Math.sin(this.t * 1.6) * 12;
  }
  protected attack(w: World) {
    this.cd = 0.9;
    const k = this.n++ % 3;
    if (k === 2) return w.aim({ x: this.x, y: this.y + 30 }, 5, 0.22, 160);
    // Two loose arms that open like a gate; the middle stays clear.
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) w.fire(this.x + s * 34, this.y + 20, Math.PI / 2 - s * (0.28 + i * 0.2 + k * 0.1), 128 - i * 8);
    audio.lob();
  }
  protected paint(g: G) {
    neon(g, poly(-62, 44, -72, 18, -56, 8, -40, 26, 52, 26, 74, 44), C.lime, 3.6);
    for (const k of [0, 14]) neon(g, poly(-66 + k, 14, -72 + k, -14, -66 + k, -14), C.lime, 2.4);
    g.save();
    g.translate(8, -4);
    g.rotate(this.t * 0.8);
    neon(g, reg(14, 46), C.tangerine, 4);
    for (let i = 0; i < 7; i++) fill(g, poly(0, 0, ...[0, 0.45].flatMap((q) => [Math.cos(i * 0.898 + q) * 43, Math.sin(i * 0.898 + q) * 43])), i % 2 ? C.magenta : C.white, 0.35);
    studs(g, ring(14, 40), 2.8, C.lemon);
    for (const r of [34, 22, 10]) inner(g, reg(8, r, r), C.lemon, 0.75, 2.6);
    mar(g, 'snail', this.hurt, this.t, reg(14, 46));
    g.restore();
    studs(g, [-66, -16, -52, -16], 5, C.white);
    studs(g, line(7, -40, 36, 56, 36), 2.8, C.lemon);
    mar(g, 'snailbody', this.hurt, this.t, poly(-62, 44, -72, 18, -56, 8, -40, 26, 52, 26, 74, 44));
    // The key in its back.
    g.save();
    g.translate(52, -34);
    g.rotate(0.8);
    g.scale(Math.cos(this.t * 5), 1);
    neon(g, poly(-3, 0, -3, -12, -15, -18, -12, -30, 0, -24, 12, -30, 15, -18, 3, -12, 3, 0), C.cyan, 2.4);
    g.restore();
    g.translate(8, 0);
    face(g, 24, this.dying ? 'wow' : 'cross', this.t);
  }
}

/** Frosting Peaks: belly-flops up and down, tossing snowballs that fall back to earth. */
export class Penguin extends MidBoss {
  readonly name = 'THE PLUSH PENGUIN';
  protected readonly encore = 'rows';
  protected berth = W - 120;
  protected move(_dt: number, w: World) {
    const u = this.t - this.intro;
    this.y = this.midY(w) + Math.sin(u * 1.15) * reach(w, 190);
    this.x = this.berth + Math.cos(u * 1.15) * 30;
  }
  protected attack(w: World) {
    this.cd = 0.95;
    if (this.n++ % 3 === 2) return w.aim({ x: this.x - 40, y: this.y }, 5, 0.22, 158);
    for (let i = 0; i < 5; i++) w.fire(this.x - 34, this.y - 10, -1.85 - i * 0.24, 190 + i * 8, 0, 0, 170);
    audio.lob();
  }
  protected paint(g: G) {
    g.rotate(Math.cos((this.t - this.intro) * 1.15) * -0.3);
    const flap = Math.sin(this.t * 9) * 12;
    neon(g, poly(20, -16, 58, -4 + flap, 24, 14), C.blue, 3);
    neon(g, poly(-18, 50, -40, 58, -14, 60), C.tangerine, 2.6);
    neon(g, poly(14, 50, -6, 60, 24, 60), C.tangerine, 2.6);
    const body = new Path2D();
    body.ellipse(0, 0, 40, 54, 0, 0, TAU);
    neon(g, body, C.blue, 4);
    const front = new Path2D();
    front.ellipse(-10, 10, 25, 36, 0, 0, TAU);
    neon(g, front, C.white, 2.4, '#8d93d8');
    // Scarf, bobble hat and buttons.
    neon(g, poly(-34, 0, 30, -8, 34, 4, -32, 12), C.red, 2.6);
    neon(g, poly(20, 0, 34, -2, 44, 28 + flap * 0.5, 28, 32 + flap * 0.5), C.red, 2.4);
    for (const q of [0.25, 0.6]) studs(g, [-30 + q * 60, 5 - q * 8], 2.4, C.white);
    studs(g, [-14, 24, -13, 36], 3.2, C.lemon);
    mar(g, 'penguin', this.hurt, this.t, body);
    neon(g, poly(-34, -40, 30, -46, 20, -66, -6, -74, -28, -60), C.magenta, 2.8);
    mar(g, 'bobble', this.hurt, this.t, poly(-34, -40, 30, -46, 20, -66, -6, -74, -28, -60));
    neon(g, poly(-38, -36, 34, -43, 33, -51, -38, -46), C.white, 2.2);
    studs(g, [-6, -76], 7, C.white);
    neon(g, poly(-30, -14, -54, -8, -30, -4), C.tangerine, 2.6);
    g.translate(-14, -22);
    face(g, 17, this.dying ? 'wow' : 'cross', this.t, -1);
  }
}

/** Midnight Arcade: leans left or right, and a wall of light falls on that side. */
export class Joystick extends MidBoss {
  readonly name = 'THE JOYSTICK';
  protected readonly encore = 'cross';
  private lean = 0;
  private want = 1;
  protected move(dt: number, w: World) {
    this.x = W / 2 + Math.sin(this.t * 0.5) * 60;
    this.y = this.home + w.safeTop + Math.sin(this.t * 2) * 8;
    this.lean += (this.want - this.lean) * Math.min(1, dt * 7);
  }
  protected attack(w: World) {
    if (this.n++ % 3 === 2) {
      this.cd = 0.9;
      return w.aim({ x: this.x, y: this.y + 30 }, 5, 0.24, 155);
    }
    // Lean first, fire on the next beat: the lean is the warning.
    this.cd = 1.05;
    for (let i = 0; i < 7; i++) w.fire(this.x + this.want * (30 + i * 40), this.y + 20 - i * 6, Math.PI / 2 - this.want * 0.08, 150);
    this.want = -this.want;
    audio.block();
  }
  protected paint(g: G) {
    neon(g, poly(-62, 30, 62, 30, 74, 62, -74, 62), C.violet, 4);
    within(g, poly(-62, 30, 62, 30, 74, 62, -74, 62), () => {
      for (let i = 0; i < 9; i++) fill(g, poly(-80 + i * 20, 62, -70 + i * 20, 62, -62 + i * 20, 52, -72 + i * 20, 52), i % 2 ? C.cyan : C.lemon);
    });
    studs(g, [-56, 35, 56, 35], 2.6, C.white);
    studs(g, [-24, 40, 24, 40], 4.5, C.red);
    mar(g, 'stickpanel', this.hurt, this.t, poly(-62, 30, 62, 30, 74, 62, -74, 62));
    neon(g, poly(-15, 30, 15, 30, 11, 40, -11, 40), C.white, 2);
    for (const [x, c] of [[-44, C.lemon], [44, C.mint]] as const) {
      g.save();
      g.translate(x, 46);
      neon(g, reg(8, 9), c, 2.4);
      g.restore();
    }
    g.save();
    g.translate(0, 34);
    g.rotate(this.lean * 0.45);
    neon(g, poly(-7, 0, 7, 0, 6, -52, -6, -52), C.white, 3);
    g.translate(0, -66);
    neon(g, reg(14, 34), C.coral, 4);
    shine(g, 0, 0, 26);
    mar(g, 'stickball', this.hurt, this.t, reg(14, 34));
    neon(g, poly(-20, -24, -26, -46, -8, -34, 0, -52, 8, -34, 26, -46, 20, -24), C.lemon, 2.6);
    studs(g, [-26, -47, 0, -53, 26, -47], 3.6, C.cyan);
    face(g, 24, this.dying ? 'wow' : 'grin', this.t, this.lean);
    g.restore();
  }
}

/** The Grand Music Box: a jaw that fires in step, then a salute. */
export class Nutcracker extends MidBoss {
  readonly name = 'THE NUTCRACKER';
  protected readonly encore = 'fans';
  protected berth = W - 110;
  protected radius = 52;
  private jaw = 0;
  protected move(dt: number, w: World) {
    // Marches in clipped steps rather than gliding.
    const u = this.t - this.intro, goal = this.midY(w) + Math.sin(Math.floor(u * 1.6) * 1.05) * reach(w, 180);
    this.y += (goal - this.y) * Math.min(1, dt * 6);
    this.x = this.berth;
    this.jaw = Math.max(0, this.jaw - dt * 6);
  }
  protected attack(w: World) {
    const beat = this.n++ % 8;
    this.jaw = 1;
    if (beat < 5) {
      this.cd = beat === 4 ? 0.9 : 0.2;
      w.aim({ x: this.x - 34, y: this.y - 8 }, 1, 0, 190);
      audio.tick();
    } else {
      this.cd = beat === 7 ? 1.1 : 0.75;
      w.ring(this.x, this.y, 14, this.n * 0.4, 118);
      audio.cloud();
    }
  }
  protected charging() {
    const beat = this.n % 8;
    return beat && beat < 5 ? [] : super.charging();
  }
  protected paint(g: G) {
    neon(g, poly(-22, 26, 22, 26, 26, 62, -26, 62), C.blue, 3.4);
    neon(g, poly(-32, -4, 32, -4, 28, 32, -28, 32), C.red, 3.8);
    // Arms, epaulettes, frogging and boots.
    const salute = Math.sin(this.t * 5) * 5;
    neon(g, poly(-30, 0, -46, 16 + salute, -38, 24 + salute, -26, 12), C.red, 2.6);
    neon(g, poly(30, 0, 46, 18 - salute, 38, 26 - salute, 26, 12), C.red, 2.6);
    for (const y of [6, 18]) inner(g, poly(-16, y, 16, y), C.lemon, 0.9, 3);
    studs(g, [-16, 6, 16, 6, -16, 18, 16, 18], 2.8, C.lemon);
    mar(g, 'nutcoat', this.hurt, this.t, poly(-32, -4, 32, -4, 28, 32, -28, 32));
    for (const k of [-1, 1]) {
      neon(g, poly(k * 20, -6, k * 40, -4, k * 38, 6, k * 22, 5), C.lemon, 2.2);
      neon(g, poly(k * 4, 54, k * 28, 54, k * 30, 68, k * 3, 68), C.violet, 2.4);
    }
    inner(g, poly(0, 28, 0, 54), INK, 0.7, 2.5);
    mar(g, 'nutlegs', this.hurt, this.t, poly(-22, 26, 22, 26, 26, 62, -26, 62));
    neon(g, poly(-24, -46, 24, -46, 24, -6, -24, -6), C.peach, 3.4);
    mar(g, 'nutface', this.hurt, this.t, poly(-24, -46, 24, -46, 24, -6, -24, -6));
    neon(g, poly(-22, -20, 22, -20, 14, -8, 0, -13, -14, -8), C.white, 2);
    neon(g, poly(-15, -16 + this.jaw * 8, 15, -16 + this.jaw * 8, 11, -2 + this.jaw * 8, -11, -2 + this.jaw * 8), C.white, 2.4);
    neon(g, poly(-26, -46, 26, -46, 22, -84, -22, -84), C.violet, 3.4);
    neon(g, poly(-30, -44, 30, -44, 27, -51, -27, -51), C.lemon, 2.2);
    neon(g, poly(0, -84, -12, -104, 0, -116, 12, -104), C.magenta, 2.6);
    neon(g, poly(-8, -58, 0, -74, 8, -58), C.lemon, 2.4);
    mar(g, 'nuthat', this.hurt, this.t, poly(-26, -46, 26, -46, 22, -84, -22, -84));
    g.translate(-4, -32);
    face(g, 16, this.dying ? 'wow' : 'cross', this.t, -1);
  }
}

// --- Stage 6: Admiral Duck ----------------------------------------------------------
export class AdmiralDuck extends Boss {
  readonly name = 'ADMIRAL DUCK';
  protected readonly encore = 'rows';
  readonly bonus = 50000;
  protected berth = W - 135;
  protected cd = 1;
  private act = 0;
  private n = 0;
  /** Seconds into a charge across the tub; 0 when it isn't charging. */
  private dash = 0;
  private static readonly AIM = 0.95;
  protected get occupied() {
    return this.dash > 0;
  }
  protected fight(dt: number, w: World) {
    const u = this.t - this.intro, mad = this.rage > 0.5;
    if (this.dash > 0) {
      // Holds still, flashes, then ploughs left and drifts home.
      this.dash += dt;
      const k = this.dash - AdmiralDuck.AIM;
      if (k > 0) {
        this.x = this.berth - Math.sin(Math.min(1, k / 2.1) * Math.PI) * (this.berth - 95);
        if (Math.random() < dt * 40) w.bit(this.x + 60, this.y + rand(40, -40), rand(120, 20), rand(30, -30), C.cyan, 0.5, 6, 2);
      }
      if (k < 2.1) return;
      this.dash = 0;
      this.cd = 0.8;
      this.act++;
      return;
    }
    const home = this.midY(w) + Math.sin(u * 0.7) * reach(w, 180);
    this.y += (home - this.y) * Math.min(1, dt * 2.4);
    this.x = this.berth + Math.sin(u) * 12;
    this.cd -= dt;
    if (this.cd > 0) return;
    const mode = this.act % 3;
    if (mode === 0) {
      w.aim({ x: this.x - 70, y: this.y - 20 }, mad ? 5 : 4, 0.24, 165);
      this.next(4, mad ? 0.6 : 0.75);
    } else if (mode === 1) {
      // Soap bubbles: they set off level, then float up and away.
      for (let i = 0; i < 3; i++) w.fire(this.x - 60, this.y + 30, Math.PI - 0.62 + i * 0.36 + rand(0.12, -0.12), rand(190, 130), 0, 0, -58);
      audio.lob();
      this.next(mad ? 11 : 8, mad ? 0.27 : 0.36);
    } else {
      this.dash = 0.001;
      w.pop(this.x - 60, this.y - 90, 'QUACK!', C.lemon, 18);
      audio.warn();
    }
  }
  private next(times: number, wait: number) {
    this.cd = wait;
    if (++this.n % times) return;
    this.n = 0;
    this.act++;
    this.cd = 1;
  }
  protected shape(x: number, y: number): Hit {
    const dx = (x - this.x) / 72, dy = (y - this.y - 8) / 50;
    return dx * dx + dy * dy < 1 || Math.hypot(x - this.x + 38, y - this.y + 40) < 34 ? 1 : 0;
  }
  protected charging() {
    if (this.dash) return [];
    return this.act % 3 === 0 ? [{ x: this.x - 70, y: this.y - 20, r: 20, left: this.cd }] : [];
  }
  /** The lane it is about to plough through, lit the way a beam's would be. */
  drawTells(g: G, w: World) {
    super.drawTells(g, w);
    if (!this.dash || this.dash > AdmiralDuck.AIM) return;
    const k = this.dash / AdmiralDuck.AIM;
    g.save();
    g.fillStyle = THREAT.rim;
    g.globalAlpha = 0.08 + 0.12 * k;
    g.fillRect(0, this.y - 74, this.x, 134);
    g.strokeStyle = THREAT.rim;
    g.lineWidth = 3;
    g.lineCap = g.lineJoin = 'round';
    g.globalAlpha = 0.5 + 0.5 * Math.sin(this.dash * 30);
    g.beginPath();
    for (let i = 0; i < 4; i++) {
      const x = this.x - 110 - i * 90 - k * 40;
      g.moveTo(x, this.y - 28);
      g.lineTo(x - 22, this.y - 7);
      g.lineTo(x, this.y + 14);
    }
    g.stroke();
    g.restore();
  }
  protected paint(g: G) {
    const u = this.dash > 0 && this.dash < AdmiralDuck.AIM ? Math.sin(this.t * 60) * 3 : 0;
    g.translate(u, 0);
    g.rotate(Math.sin(this.t * 2.2) * 0.06);
    const body = new Path2D();
    body.moveTo(-70, 6);
    body.bezierCurveTo(-60, 74, 62, 70, 74, 4);
    body.bezierCurveTo(80, -20, 86, -34, 92, -40);
    body.bezierCurveTo(60, -40, 40, -10, 0, -14);
    body.closePath();
    neon(g, body, C.lemon, 4.4);
    const wing = new Path2D();
    wing.moveTo(-6, 6);
    wing.bezierCurveTo(20, 48, 56, 34, 64, 0);
    wing.bezierCurveTo(40, 10, 20, 2, -6, 6);
    wing.closePath();
    neon(g, wing, C.tangerine, 3);
    for (let i = 0; i < 3; i++) inner(g, poly(14 + i * 14, 10, 24 + i * 11, 24 - i * 3), C.white, 0.7, 2.5);
    // Medals, and a waterline of rivets: a very decorated duck.
    for (const [i, col] of [C.red, C.cyan, C.magenta].entries()) {
      neon(g, poly(-54 + i * 13, 10, -45 + i * 13, 10, -46 + i * 13, 21, -53 + i * 13, 21), col, 1.8);
      studs(g, [-49.5 + i * 13, 26], 4.4, C.lemon);
    }
    studs(g, line(8, -44, 47, 52, 44), 2.6, C.white);
    mar(g, 'duck', this.hurt, this.t, body);
    neon(g, poly(88, -38, 72, -30, 84, -14), C.tangerine, 2.2);
    neon(g, poly(-66, -44, -104, -34, -98, -22, -66, -24), C.tangerine, 3.4);
    g.save();
    g.translate(-38, -40);
    neon(g, reg(16, 35), C.lemon, 4.2);
    neon(g, poly(-34, -22, 32, -22, 24, -36, 38, -52, 0, -62, -38, -52, -26, -36), C.blue, 3.4);
    neon(g, poly(-34, -23, 32, -23, 30, -32, -31, -32), C.white, 2);
    studs(g, [-3, -44], 7, C.lemon);
    studs(g, [-29, -52, 29, -52], 3, C.lemon);
    mar(g, 'duckcap', this.hurt, this.t, poly(-34, -22, 32, -22, 24, -36, 38, -52, 0, -62, -38, -52, -26, -36));
    shine(g, 0, 0, 27, -0.9, -0.3);
    mar(g, 'duckhead', this.hurt, this.t, reg(16, 35));
    face(g, 24, this.dying ? 'wow' : 'cross', this.t, -1);
    g.restore();
  }
}

// --- Stage 7: the Queen Bumble --------------------------------------------------------
export class QueenBumble extends Boss {
  readonly name = 'THE QUEEN BUMBLE';
  protected readonly encore = 'cross';
  readonly bonus = 60000;
  protected cd = 1;
  private act = 0;
  private n = 0;
  protected fight(dt: number, w: World) {
    const u = this.t - this.intro, mad = this.rage > 0.5;
    this.x += (W / 2 + Math.sin(u * 0.8) * 165 - this.x) * Math.min(1, dt * 3);
    this.y = this.home + w.safeTop + Math.sin(u * 1.6) * 34;
    this.cd -= dt;
    if (this.cd > 0) return;
    const mode = this.act % 3;
    if (mode === 0) {
      // Honeycomb: six clumps of three, with a road between each.
      for (let k = 0; k < 6; k++) for (const o of [-0.17, 0, 0.17]) w.fire(this.x, this.y + 10, this.n * 0.38 + (k / 6) * TAU + o, o ? 118 : 134);
      w.grid.blast(this.x, this.y, 12, 180);
      audio.cloud();
      this.next(5, mad ? 0.62 : 0.8);
    } else if (mode === 1) {
      const b = w.spawn('bee', this.x + (this.n % 2 ? 60 : -60), this.y);
      b.cd = 0.7;
      audio.lob();
      this.next(mad ? 5 : 4, 0.6);
    } else {
      // A stinging line: one spot, five needles.
      w.aim({ x: this.x, y: this.y + 60 }, this.n % 5 === 4 ? 5 : 1, 0.26, 215);
      audio.tick();
      this.next(mad ? 15 : 10, this.n % 5 === 4 ? 0.7 : 0.11);
    }
  }
  private next(times: number, wait: number) {
    this.cd = wait;
    if (++this.n % times) return;
    this.n = 0;
    this.act++;
    this.cd = 1.1;
  }
  protected shape(x: number, y: number): Hit {
    const dx = (x - this.x) / 58, dy = (y - this.y) / 66;
    return dx * dx + dy * dy < 1 ? 1 : 0;
  }
  protected charging() {
    const mode = this.act % 3;
    if (mode === 0) return [{ x: this.x, y: this.y, r: 66, left: this.cd }];
    return mode === 2 && this.n % 5 === 0 ? [{ x: this.x, y: this.y + 60, r: 14, left: this.cd }] : [];
  }
  protected paint(g: G) {
    const f = Math.sin(this.t * 42) * 0.25;
    for (const k of [-1, 1]) {
      g.save();
      g.scale(k, 1);
      g.rotate(f);
      g.globalAlpha = 0.75;
      neon(g, poly(30, -22, 92, -70, 122, -34, 96, -4), C.cyan, 3);
      inner(g, poly(34, -22, 100, -44), C.white, 0.8, 2);
      inner(g, poly(34, -22, 92, -14), C.white, 0.8, 2);
      studs(g, [92, -50, 104, -34], 4, C.magenta);
      mar(g, 'beewing', this.hurt - (k < 0 ? 1 : 0), this.t, poly(30, -22, 92, -70, 122, -34, 96, -4));
      neon(g, poly(34, 0, 92, 8, 84, 36, 50, 26), C.cyan, 2.6);
      g.restore();
    }
    neon(g, poly(-10, 58, 0, 92, 10, 58), C.white, 3);
    const body = new Path2D();
    body.ellipse(0, 6, 54, 62, 0, 0, TAU);
    neon(g, body, C.lemon, 4.4);
    g.save();
    g.clip(body);
    g.fillStyle = '#3a1f52';
    g.globalAlpha = 0.85;
    for (const y of [20, 44]) g.fillRect(-60, y, 120, 12);
    g.restore();
    // Fur collar, necklace, legs in stockings.
    for (const k of [-1, 1]) for (const y of [26, 44]) {
      g.strokeStyle = INK;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(k * 46, y);
      g.lineTo(k * (62 + Math.sin(this.t * 8 + y) * 4), y + 14);
      g.stroke();
      studs(g, [k * (62 + Math.sin(this.t * 8 + y) * 4), y + 14], 4, C.magenta);
    }
    for (let i = 0; i < 9; i++) neon(g, poly(-48 + i * 11, 6, -37 + i * 11, 6, -42.5 + i * 11, 18), C.white, 1.8);
    studs(g, [0, 18], 7, C.cyan);
    shine(g, 0, 6, 46, -2.4, -1.9);
    mar(g, 'bee', this.hurt, this.t, body);
    neon(g, poly(-26, -52, -32, -84, -14, -68, 0, -92, 14, -68, 32, -84, 26, -52), C.magenta, 3.2);
    studs(g, [-32, -84, 0, -92, 32, -84], 4.5, C.lemon);
    studs(g, [-14, -58, 0, -58, 14, -58], 3.4, C.cyan);
    mar(g, 'beecrown', this.hurt, this.t, poly(-26, -52, -32, -84, -14, -68, 0, -92, 14, -68, 32, -84, 26, -52));
    g.translate(0, -20);
    face(g, 32, this.dying ? 'wow' : this.act % 3 === 2 ? 'cross' : 'grin', this.t);
  }
}

// --- Stage 8: the Snow Globe -----------------------------------------------------------
export class SnowGlobe extends Boss {
  readonly name = 'THE SNOW GLOBE';
  protected readonly encore = 'snake';
  readonly bonus = 70000;
  protected berth = W - 140;
  protected cd = 1;
  private act = 0;
  private n = 0;
  private shaken = 0;
  protected fight(dt: number, w: World) {
    const u = this.t - this.intro, mad = this.rage > 0.5;
    this.y = this.midY(w) + Math.sin(u * 0.6) * reach(w, 170);
    this.x = this.berth + Math.sin(u * 1.1) * 14;
    this.shaken = Math.max(0, this.shaken - dt);
    this.cd -= dt;
    if (this.cd > 0) return;
    const mode = this.act % 3;
    if (mode === 0) {
      // Snowfall over the whole sky: slow, swaying, and thin enough to weave through.
      w.fire(rand(W - 60, 20), -14, Math.PI / 2 + 0.12, rand(120, 78), 1, rand(6, 0.1));
      if (this.n % 9 === 8) w.aim({ x: this.x - 50, y: this.y }, 3, 0.26, 150);
      this.shaken = 0.3;
      this.next(mad ? 34 : 28, mad ? 0.16 : 0.19);
    } else if (mode === 1) {
      const n = mad ? 20 : 17;
      w.ring(this.x, this.y, n, this.n * 0.17, 122, Math.round(n * (0.5 + Math.sin(this.n * 1.3) * 0.13)), 3);
      audio.shatter(2);
      this.next(4, mad ? 0.85 : 1.05);
    } else {
      // Icicles: two of five columns; you always have three to stand in.
      const wide = (W - 130) / 5, a = Math.floor(rand(5)), b = (a + 2 + Math.floor(rand(2))) % 5;
      for (const k of [a, b]) w.lasers.push({ x: (k + 0.5) * wide, y: w.safeTop + 50, ang: Math.PI / 2, w: 58, warn: 1.25, dur: 0.6, t: 0, color: THREAT.rim });
      audio.charge();
      if (mad) w.aim({ x: this.x - 50, y: this.y }, 3, 0.3, 140);
      this.next(3, 1.75);
    }
  }
  private next(times: number, wait: number) {
    this.cd = wait;
    if (++this.n % times) return;
    this.n = 0;
    this.act++;
    // Long enough for the last of one attack to clear before the next begins.
    this.cd = 2.1;
  }
  protected shape(x: number, y: number): Hit {
    return Math.hypot(x - this.x, y - this.y + 6) < 66 ? 1 : 0;
  }
  protected charging() {
    return this.act % 3 === 1 ? [{ x: this.x, y: this.y, r: 66, left: this.cd }] : [];
  }
  protected paint(g: G) {
    g.rotate(this.shaken ? Math.sin(this.t * 40) * 0.05 : Math.sin(this.t * 1.5) * 0.05);
    neon(g, poly(-56, 44, 56, 44, 70, 82, -70, 82), C.coral, 4);
    within(g, poly(-56, 44, 56, 44, 70, 82, -70, 82), () => {
      for (let i = 0; i < 8; i++) fill(g, poly(-80 + i * 20, 82, -60 + i * 20, 82, -70 + i * 20, 66), i % 2 ? C.white : C.lemon);
    });
    bulbs(g, line(9, -52, 54, 52, 54), 3.4, this.t);
    mar(g, 'globebase', this.hurt, this.t, poly(-56, 44, 56, 44, 70, 82, -70, 82));
    const glass = new Path2D();
    glass.arc(0, -6, 66, 0, TAU);
    neon(g, glass, C.cyan, 4.4, '#3b4aa0');
    g.save();
    g.clip(glass);
    neon(g, poly(-80, 60, -40, 18, -10, 36, 26, 8, 80, 60), C.white, 2.6, '#a9b4ee');
    neon(g, poly(10, 30, 26, -4, 42, 30), C.mint, 2.4);
    neon(g, poly(14, 12, 26, -18, 38, 12), C.mint, 2.2);
    studs(g, [20, 22, 31, 24, 26, 6], 2.6, C.red);
    // A cottage with its lights on, and a snowman.
    neon(g, poly(-52, 40, -52, 24, -30, 24, -30, 40), C.peach, 2);
    neon(g, poly(-57, 25, -41, 10, -25, 25), C.red, 2);
    fill(g, poly(-45, 38, -45, 30, -37, 30, -37, 38), C.lemon);
    studs(g, [2, 38], 8, C.white);
    studs(g, [2, 27], 5.5, C.white);
    g.fillStyle = C.white;
    for (let i = 0; i < 16; i++) {
      const v = this.shaken ? 130 : 22;
      g.globalAlpha = 0.7;
      g.beginPath();
      g.arc(((i * 47) % 124) - 62 + Math.sin(this.t * 2 + i) * 6, ((i * 31 + this.t * v) % 130) - 72, 2.6, 0, TAU);
      g.fill();
    }
    g.restore();
    g.strokeStyle = C.white;
    g.globalAlpha = 0.6;
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(0, -6, 54, -2.5, -1.9);
    g.stroke();
    g.globalAlpha = 1;
    mar(g, 'globe', this.hurt, this.t, glass);
    g.beginPath();
    g.stroke();
    g.globalAlpha = 1;
    g.translate(-16, -14);
    setRich(false); // a pale face, on dark glass
    face(g, 28, this.dying ? 'wow' : this.shaken ? 'grin' : 'cross', this.t, -1);
  }
}

// --- Stage 9: the Claw Machine -----------------------------------------------------------
export class ClawMachine extends Boss {
  readonly name = 'THE CLAW MACHINE';
  protected readonly encore = 'rows';
  readonly bonus = 80000;
  protected home = 165;
  protected cd = 1.2;
  private n = 0;
  /** One or two claws: where they hang, and how far through a grab they are. */
  private claws = [{ x: W / 2, t: 0, wait: 2.5 }, { x: W / 2, t: 0, wait: 1e9 }];
  private static readonly AIM = 0.85;
  private static readonly GRAB = 2.5;
  /** 0 at the cabinet, 1 on the floor. */
  private drop(t: number) {
    const u = t - ClawMachine.AIM;
    return u <= 0 ? 0 : u < 0.42 ? (u / 0.42) ** 2 : u < 0.75 ? 1 : clamp(1 - (u - 0.75) / 0.9, 0, 1);
  }
  private claw(i: number, H: number) {
    const c = this.claws[i];
    return { x: c.x, y: lerp(this.y + 74, H - 70, this.drop(c.t)) };
  }
  private H = 800;
  protected fight(dt: number, w: World) {
    const u = this.t - this.intro, mad = this.rage > 0.5;
    this.H = w.H - w.safeBottom;
    this.x = W / 2 + Math.sin(u * 0.55) * 90;
    this.y = this.home + w.safeTop + Math.sin(u * 1.4) * 8;
    if (mad && this.claws[1].wait > 1e8) this.claws[1].wait = 1.6;
    for (const c of this.claws) {
      if (c.t > 0) {
        const before = this.drop(c.t);
        c.t += dt;
        if (before < 1 && this.drop(c.t) === 1) {
          w.jolt(8);
          w.grid.blast(c.x, this.H - 70, 30, 260);
          audio.bomb();
        }
        if (c.t > ClawMachine.GRAB + 0.1) Object.assign(c, { t: 0, wait: mad ? 1.5 : 1.1 });
        continue;
      }
      // Rides along above you, then stops dead: that is the moment to move.
      c.x += clamp(w.player.x - c.x, -260 * dt, 260 * dt);
      c.wait -= dt;
      if (c.wait <= 0 && w.player.dead <= 0) {
        c.t = 0.001;
        audio.charge();
      }
    }
    this.cd -= dt;
    if (this.cd > 0) return;
    const beat = this.n++ % 7;
    if (beat < 4) {
      // Prize balls spill in a swinging fan.
      const a = Math.PI / 2 + Math.sin(this.n * 0.7) * 0.7;
      for (const k of [-0.5, -0.17, 0.17, 0.5]) w.fire(this.x, this.y + 40, a + k, 126);
      this.cd = mad ? 0.42 : 0.55;
      audio.block();
    } else if (beat === 4) {
      w.ring(this.x, this.y + 20, mad ? 18 : 14, this.n * 0.3, 112);
      this.cd = 1.1;
    } else {
      w.aim({ x: this.x, y: this.y + 40 }, 3, 0.3, 160);
      this.cd = 0.8;
    }
  }
  protected touches(x: number, y: number, r: number) {
    return this.claws.some((c, i) => {
      if (c.t <= ClawMachine.AIM) return false;
      const p = this.claw(i, this.H);
      return Math.hypot(x - p.x, y - p.y) < 27 + r || (Math.abs(x - p.x) < 5 + r && y < p.y);
    });
  }
  protected shape(x: number, y: number): Hit {
    return Math.abs(x - this.x) < 66 && Math.abs(y - this.y) < 62 ? 1 : 0;
  }
  protected charging() {
    return this.n % 7 === 4 ? [{ x: this.x, y: this.y, r: 70, left: this.cd }] : [];
  }
  drawTells(g: G, w: World) {
    super.drawTells(g, w);
    for (const c of this.claws) {
      if (c.t <= 0 || c.t > ClawMachine.AIM) continue;
      const k = c.t / ClawMachine.AIM, top = this.y + 74;
      g.save();
      g.fillStyle = THREAT.rim;
      g.globalAlpha = 0.1 + 0.14 * k;
      g.fillRect(c.x - 34, top, 68, this.H - 40 - top);
      g.strokeStyle = THREAT.rim;
      g.lineWidth = 3;
      g.globalAlpha = 0.5 + 0.5 * Math.sin(c.t * 34);
      g.beginPath();
      g.ellipse(c.x, this.H - 60, 40 - 10 * k, 13, 0, 0, TAU);
      g.stroke();
      g.restore();
    }
  }
  protected paint(g: G) {
    this.claws.forEach((c, i) => {
      if (c.wait > 1e8) return;
      const p = this.claw(i, this.H), shut = this.drop(c.t) === 1 || c.t > ClawMachine.AIM + 0.75 ? 1 : 0;
      g.save();
      g.translate(p.x - this.x, 0);
      const live = c.t > ClawMachine.AIM, col = live ? THREAT.rim : C.lemon;
      g.strokeStyle = live ? THREAT.rim : C.white; // the cable stings too
      g.lineWidth = live ? 9 : 4;
      g.beginPath();
      g.moveTo(0, 60);
      g.lineTo(0, p.y - this.y - 22);
      g.stroke();
      if (live) {
        g.strokeStyle = C.white;
        g.lineWidth = 3;
        g.stroke();
      }
      g.translate(0, p.y - this.y);
      neon(g, reg(8, 15), col, 3);
      for (const k of [-1, 1]) neon(g, poly(k * 9, 2, k * 30, 10, k * (shut ? 12 : 26), 36, k * 21, 14), col, 3);
      g.restore();
    });
    neon(g, poly(-66, -62, 66, -62, 72, 62, -72, 62), C.violet, 4.6);
    studs(g, [-60, -56, 60, -56, -65, 55, 65, 55], 3.4, C.lemon);
    mar(g, 'claw', this.hurt, this.t, poly(-66, -62, 66, -62, 72, 62, -72, 62));
    bulbs(g, [...line(7, -61, -40, -66, 32), ...line(7, 61, -40, 66, 32)], 3, this.t);
    neon(g, poly(-54, -34, 54, -34, 54, 30, -54, 30), C.cyan, 3, '#2f2f78');
    fill(g, poly(-54, -34, -18, -34, -44, 30, -54, 30), C.white, 0.12);
    // Marquee, and a control panel.
    neon(g, poly(-52, -62, -40, -88, 40, -88, 52, -62), C.magenta, 3);
    rosette(g, 0, -75, 10, C.lemon, C.white, this.t);
    studs(g, [-28, -75, 28, -75], 4, C.cyan);
    mar(g, 'clawsign', this.hurt, this.t, poly(-52, -62, -40, -88, 40, -88, 52, -62));
    neon(g, poly(-50, 42, -36, 42, -36, 48, -50, 48), C.white, 1.8);
    studs(g, [-43, 38], 4.5, C.red);
    studs(g, [40, 46, 52, 46], 4, C.lemon);
    for (let i = 0; i < 9; i++) {
      g.save();
      g.translate(-44 + ((i * 23) % 90), 20 - (i % 3) * 11);
      neon(g, reg(6, 8, i), [C.magenta, C.lemon, C.mint][i % 3], 2);
      g.restore();
    }
    for (let i = 0; i < 7; i++) {
      g.fillStyle = Math.floor(this.t * 5 + i) % 2 ? C.lemon : C.coral;
      g.fillRect(-57 + i * 17, -53, 10, 9);
    }
    mar(g, 'clawglass', this.hurt, this.t, poly(-54, -34, 54, -34, 54, 30, -54, 30));
    neon(g, poly(-24, 40, 24, 40, 24, 54, -24, 54), C.magenta, 2.6);
    fill(g, poly(-19, 44, 19, 44, 19, 54, -19, 54), INK, 0.8);
    g.translate(0, -8);
    setRich(false); // a pale face, on dark glass
    face(g, 30, this.dying ? 'wow' : this.rage > 0.5 ? 'cross' : 'grin', this.t);
  }
}

// --- Stage 10: the Grand Music Box -----------------------------------------------------------
export class GrandMusicBox extends Boss {
  readonly name = 'THE GRAND MUSIC BOX';
  protected readonly encore = 'spiral';
  readonly bonus = 150000;
  protected berth = W - 145;
  protected encoreAt = 0.8;
  protected readonly speaks = true;
  private phase = 0;
  protected cd = 1.2;
  protected cd2 = 2.4;
  private n = 0;
  private spin = 0;
  protected fight(dt: number, w: World) {
    const u = this.t - this.intro;
    this.spin += dt * (1 + this.phase);
    this.y = this.midY(w) + Math.sin(u * 0.55) * reach(w, 140);
    this.x = this.berth + Math.sin(u * 0.9) * 10;
    this.cd -= dt;
    this.cd2 -= dt;
    const next = Math.min(2, Math.floor(this.rage * 3));
    if (next > this.phase) {
      this.phase = next;
      this.n = 0;
      this.cd = 1.8;
      this.cd2 = 3;
      w.lasers = [];
      this.alarm(w, ['', 'SECOND MOVEMENT', 'FINALE!'][next]);
      w.shock(this.x, this.y, 850, C.lemon);
      w.jolt(10);
      audio.shatter(5);
      audio.warn();
      return;
    }
    if (this.phase === 0) this.staves(w);
    else if (this.phase === 1) this.waltz(w);
    else this.finale(w);
  }
  /** Notes roll in along nine lines; the open ones wander by a step at a time. */
  private staves(w: World) {
    if (this.cd <= 0) {
      this.cd = 0.86;
      const top = w.safeTop + 90, gap = (w.floor - 24 - top) / 8;
      const open = Math.round(4 + Math.sin(this.n * 0.55) * 3.2);
      for (let i = 0; i < 9; i++) if (Math.abs(i - open) > 1 && (i + this.n) % 2) w.fire(W + 8, top + i * gap, Math.PI, 138);
      this.n++;
      audio.tick();
    }
    if (this.cd2 <= 0) {
      this.cd2 = 2.1;
      w.aim({ x: this.x - 60, y: this.y }, 5, 0.22, 150);
    }
  }
  /** The dancer turns: three arms that swing one way, then the other. */
  private waltz(w: World) {
    if (this.cd <= 0) {
      this.cd = 0.16;
      const flip = Math.floor(this.n / 34) % 2 ? -1 : 1;
      for (let k = 0; k < 4; k++) w.fire(this.x, this.y, this.n * 0.15 * flip + (k / 4) * TAU, 116);
      if (++this.n % 34 === 0) this.cd = 0.9;
    }
    if (this.cd2 <= 0) {
      this.cd2 = 2.6;
      w.aim({ x: this.x - 60, y: this.y }, 1, 0, 190);
    }
  }
  /** Beams on two staves of five, with a ring on every third bar. */
  private finale(w: World) {
    if (this.cd2 <= 0) {
      this.cd2 = 2.5;
      const top = w.safeTop + 64, tall = (w.floor - top) / 5, a = Math.floor(rand(5)), b = (a + 2 + Math.floor(rand(2))) % 5;
      for (const k of [a, b]) w.lasers.push({ x: W + 20, y: top + (k + 0.5) * tall, ang: Math.PI, w: Math.min(66, tall * 0.5), warn: 1.15, dur: 0.7, t: 0, color: pick([THREAT.rim, '#ff4d3d']) });
      audio.charge();
    }
    if (this.cd <= 0) {
      this.cd = 0.95;
      if (this.n++ % 3 === 2) w.ring(this.x, this.y, 18, this.n * 0.23, 116, Math.floor(rand(18)), 3);
      else w.aim({ x: this.x - 60, y: this.y }, 3, 0.32, 152);
    }
  }
  protected shape(x: number, y: number): Hit {
    return Math.abs(x - this.x) < 74 && y > this.y - 74 && y < this.y + 70 ? 1 : 0;
  }
  protected charging() {
    if (this.phase === 0) return [{ x: this.x - 60, y: this.y, r: 26, left: this.cd2 }];
    if (this.phase === 2) return [{ x: this.x, y: this.y, r: 76, left: this.cd }];
    return this.n ? [] : [{ x: this.x, y: this.y, r: 76, left: this.cd }];
  }
  protected paint(g: G) {
    const open = this.dying ? 1.2 : 0.9 + Math.sin(this.t * 2) * 0.05;
    // Lid, thrown back.
    g.save();
    g.translate(66, -4);
    g.rotate(open);
    neon(g, poly(-132, -8, 0, -8, 0, 8, -132, 8), C.magenta, 3.6);
    neon(g, poly(-122, 8, -10, 8, -10, 14, -122, 14), C.cyan, 2);
    studs(g, line(8, -122, 0, -12, 0), 3.4, C.lemon);
    mar(g, 'musiclid', this.hurt, this.t, poly(-132, -8, 0, -8, 0, 8, -132, 8));
    g.restore();
    // The dancer on her spring.
    g.save();
    g.translate(-10, -16);
    g.strokeStyle = C.white;
    g.lineWidth = 3;
    g.beginPath();
    for (let i = 0; i <= 6; i++) g.lineTo(i % 2 ? 7 : -7, 14 - i * 5);
    g.stroke();
    g.translate(0, -28);
    const s = Math.cos(this.spin * 4);
    neon(g, poly(-30 * Math.abs(s) - 6, 6, 30 * Math.abs(s) + 6, 6, 9, -14, -9, -14), C.peach, 3);
    neon(g, poly(-3, -12, 3, -12, s * 24 + 3, -46, s * 24 - 3, -46), C.white, 2.2);
    g.translate(0, -26);
    neon(g, reg(12, 13), C.white, 2.8, '#8a6a9a');
    neon(g, poly(-9, -9, -10, -20, -3, -13, 0, -23, 3, -13, 10, -20, 9, -9), C.lemon, 2);
    g.restore();
    // The box, its comb, and the winding key.
    neon(g, poly(-74, -6, 74, -6, 66, 70, -66, 70), C.violet, 4.6);
    const chest = poly(-74, -6, 74, -6, 66, 70, -66, 70);
    within(g, chest, () => {
      for (const y of [16, 62]) fill(g, poly(-80, y, 80, y, 80, y + 5, -80, y + 5), C.lemon);
      for (const k of [-1, 1]) fill(g, poly(k * 74, 70, k * 74, 46, k * 48, 70), C.magenta);
    });
    studs(g, line(9, -68, 64, 68, 64), 2.6, C.white);
    rosette(g, -52, 40, 10, C.magenta, C.lemon, this.t);
    rosette(g, 46, 40, 10, C.magenta, C.lemon, -this.t);
    mar(g, 'musicbox', this.hurt, this.t, chest);
    for (const x of [-58, 58]) neon(g, poly(x - 9, 70, x + 9, 70, x + 6, 82, x - 6, 82), C.lemon, 2.2);
    for (let i = 0; i < 9; i++) inner(g, poly(-56 + i * 14, 2, -56 + i * 14, 12 + (Math.sin(this.t * 9 + i) > 0.6 ? 6 : 0)), C.lemon, 0.9, 3);
    g.save();
    g.translate(80, 34);
    g.scale(1, Math.cos(this.t * (3 + this.phase * 3)));
    neon(g, poly(0, -4, 14, -4, 24, -20, 40, -14, 34, 0, 40, 14, 24, 20, 14, 4, 0, 4), C.lemon, 3);
    g.restore();
    g.translate(-8, 40);
    face(g, 32, this.dying ? 'wow' : (['sleepy', 'grin', 'cross'] as const)[this.phase], this.t, -1);
  }
}
