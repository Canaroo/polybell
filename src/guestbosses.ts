import { audio } from './audio';
import { Boss, type Hit } from './bosses';
import { limb, oval } from './citybosses';
import { mar } from './damage';
import { C, TAU, THREAT, clamp, face, inner, lerp, mix, neon, poly, rand, reg, type G } from './draw';
import { W, type World } from './entities';
import { MidBoss } from './minibosses';
import { bow, bulbs, circle, fill, line, ring, shine, stitch, studs, within } from './trims';

/** The middles and ends of the six newest stages. */
const drift = (w: World, most: number) => Math.min(most, (w.floor - w.safeTop) * 0.26);
const block = (x: number, y: number, w: number, h = w) => poly(x, y, x + w, y, x + w, y + h, x, y + h);
/** A boss that works through `modes` one after another, `times` shots each. */
abstract class Actor extends Boss {
  protected act = 0;
  protected left = 4;
  protected n = 0;
  protected abstract times(mad: boolean): number[];
  protected get mode() {
    return this.act % this.times(false).length;
  }
  protected get mad() {
    return this.rage > 0.5;
  }
  protected next(rest = 1) {
    this.n++;
    if (--this.left > 0) return;
    this.act++;
    this.left = this.times(this.mad)[this.mode];
    this.cd = Math.max(this.cd, rest);
  }
  protected charging() {
    return [{ x: this.x, y: this.y, r: 70, left: this.cd }];
  }
}

// --- Cartridge Kingdom -------------------------------------------------------------------
/** Halfway: blow on it, click it in, and it bites. */
export class CartridgeChomper extends MidBoss {
  readonly name = 'THE CARTRIDGE CHOMPER';
  protected readonly encore = 'cross';
  protected radius = 60;
  protected berth = W - 128;
  private bite = 0;
  protected move(dt: number, w: World) {
    const u = this.t - this.intro;
    // Up and down in steps, as befits its age.
    this.y = this.midY(w) + Math.round((Math.sin(u * 0.95) * drift(w, 165)) / 12) * 12;
    this.x = this.berth + Math.round((Math.sin(u * 1.5) * 24) / 12) * 12;
    this.bite = Math.max(0, this.bite - dt * 2.4);
  }
  protected attack(w: World) {
    this.bite = 1;
    audio.block();
    if (this.n++ % 3 === 2) {
      this.cd = 1.2;
      return w.aim({ x: this.x - 50, y: this.y }, 5, 0.24, 150);
    }
    // A column of squares with two missing.
    this.cd = 1.15;
    const gap = 1 + Math.floor(rand(4));
    for (let i = 0; i < 8; i++) if (i !== gap && i !== gap + 1) w.fire(this.x - 50, this.y + (i - 3.5) * 24, Math.PI + (i - 3.5) * 0.11, 146);
  }
  protected paint(g: G) {
    const open = Math.sin(this.bite * Math.PI) * 13 + 3;
    // The lower jaw: a row of gold contacts.
    neon(g, block(-40, 34 + open, 80, 20), C.violet, 3.6, '#4a3c8c');
    for (let i = 0; i < 7; i++) fill(g, block(-34 + i * 10, 28 + open, 7, 12), C.lemon);
    fill(g, block(-38, 30, 76, open + 6), '#2a0f38');
    const shell = poly(-48, -60, -38, -68, 38, -68, 48, -60, 48, 32, -48, 32);
    neon(g, shell, C.violet, 4.6, '#7a68c8');
    within(g, shell, () => { for (let i = 0; i < 5; i++) { fill(g, block(-50, -58 + i * 7, 14, 3), '#4a3c8c'); fill(g, block(36, -58 + i * 7, 14, 3), '#4a3c8c'); } fill(g, block(-50, 22, 100, 12), '#4a3c8c'); });
    for (let i = 0; i < 7; i++) fill(g, block(-34 + i * 10, 28, 7, 10), C.white);
    // The label, and who lives on it.
    const label = block(-34, -56, 68, 74);
    neon(g, label, C.lemon, 3, '#2f86a8');
    within(g, label, () => { fill(g, block(-34, -2, 68, 24), '#5fc08a'); for (let i = 0; i < 6; i++) fill(g, block(-34 + i * 13, -6 - (i % 2) * 5, 12, 12), '#5fc08a'); for (let i = 0; i < 7; i++) fill(g, block(-28 + ((i * 23) % 60), -50 + ((i * 11) % 22), 4), C.white, 0.8); });
    studs(g, [-42, 26, 42, 26], 3, C.cyan);
    mar(g, 'cartridge', this.hurt, this.t, shell);
    g.translate(-3, -16);
    face(g, 25, this.dying ? 'wow' : this.bite > 0.2 ? 'grin' : 'cross', this.t, -1);
  }
}
/** The boss: thirty-two colours, sixteen joints, no curves. */
export class PixelDragon extends Actor {
  readonly name = 'THE PIXEL DRAGON';
  protected readonly encore = 'snake';
  readonly bonus = 30000;
  protected berth = W - 170;
  private jaw = 0;
  private floor = 1000;
  protected times(mad: boolean) { return [mad ? 7 : 6, mad ? 4 : 3, mad ? 16 : 13]; }
  protected fight(dt: number, w: World) {
    const u = this.t - this.intro;
    this.floor = w.floor;
    this.y = this.midY(w) + Math.sin(u * 0.72) * drift(w, 180);
    this.x = this.berth + Math.sin(u * 1.05) * 34;
    this.jaw = Math.max(0, this.jaw - dt * 2.6);
    this.cd -= dt;
    if (this.cd > 0) return;
    const m = { x: this.x - 58, y: this.y + 10 };
    this.jaw = 1;
    if (this.mode === 0) {
      w.aim(m, this.n % 2 ? 3 : 2, 0.26, 168);
      this.cd = this.mad ? 0.44 : 0.56;
    } else if (this.mode === 1) {
      // Blocks: a square of shots, four to a side, hollow in the middle.
      const a = Math.atan2(w.player.cy - m.y, w.player.cx - m.x), n = this.mad ? 5 : 4;
      for (let i = 0; i < n * n; i++) {
        const q = (i % n) - (n - 1) / 2, r = Math.floor(i / n) - (n - 1) / 2;
        if (Math.max(Math.abs(q), Math.abs(r)) < (n - 1) / 2) continue;
        w.fire(m.x + q * 25, m.y + r * 25, a, 142);
      }
      audio.block();
      this.cd = 1.15;
    } else {
      for (const k of [0, 1, 2]) w.fire(this.x, this.y, Math.PI + Math.sin(this.n * 0.42) * 0.7 + (k - 1) * 0.72, 132);
      this.cd = 0.17;
    }
    this.next(1.05);
  }
  /** Joints of the neck and tail, from just behind the head to off the edge. */
  private joint(i: number) {
    const k = i / 11, wave = Math.sin(this.t * 2.2 - i * 0.62) * (16 + i * 3);
    return { x: this.x + 34 + i * 20, y: Math.min(this.floor - 24, this.y + 12 + wave + Math.sin(k * 3) * 46), s: 38 - i * 1.6 };
  }
  protected shape(x: number, y: number): Hit {
    if (Math.abs(x - this.x + 6) < 58 && Math.abs(y - this.y) < 50) return 1;
    for (let i = 0; i < 10; i++) { const p = this.joint(i); if (Math.abs(x - p.x) < p.s * 0.6 && Math.abs(y - p.y) < p.s * 0.6) return 1; }
    return 0;
  }
  protected charging() {
    return this.mode === 2 ? [] : [{ x: this.x - 50, y: this.y + 8, r: 40, left: this.cd }];
  }
  protected paint(g: G, w: World) {
    this.floor = w.floor;
    for (let i = 10; i >= 0; i--) {
      const p = this.joint(i), q = p.s / 2;
      g.save();
      g.translate(Math.round((p.x - this.x) / 4) * 4, Math.round((p.y - this.y) / 4) * 4);
      neon(g, poly(-q * 0.4, -q, 0, -q - 13, q * 0.4, -q), C.magenta, 2.2);
      neon(g, block(-q, -q, p.s), i % 2 ? C.mint : C.lime, 3.2, i % 2 ? '#2f8f70' : '#5a9a2a');
      fill(g, block(-q * 0.55, q * 0.3, p.s * 0.55, q * 0.6), C.lemon, 0.85);
      fill(g, block(-q * 0.8, -q * 0.8, q * 0.5), C.white, 0.5);
      if (i % 4 === 1) mar(g, 'pixel', this.hurt, this.t, block(-q, -q, p.s));
      g.restore();
    }
    // Wings, two frames of them.
    const f = Math.floor(this.t * 5) % 2;
    g.save();
    g.translate(54, -14);
    const wing = f ? poly(0, 0, 0, -26, 14, -26, 14, -52, 28, -52, 28, -78, 58, -78, 58, -52, 72, -52, 72, -26, 58, -26, 58, -13, 28, -13, 28, 0) : poly(0, 0, 0, -13, 28, -13, 28, -26, 72, -26, 72, -13, 86, -13, 86, 13, 58, 13, 58, 0, 28, 0, 28, 13, 0, 13);
    neon(g, wing, C.magenta, 3.6, '#8a2f86');
    mar(g, 'pixelwing', this.hurt, this.t, wing);
    g.restore();
    // The head: every edge a right angle.
    const drop = Math.round((Math.sin(this.jaw * Math.PI) * 18) / 6) * 6 + 6;
    neon(g, poly(-62, 18 + drop, 10, 18 + drop, 10, 30 + drop, 24, 30 + drop, 24, 6, -8, 6, -8, 10 + drop, -62, 10 + drop), C.mint, 3.4, '#2f8f70');
    fill(g, block(-52, 8, 48, drop + 6), this.cd < 0.3 && this.mode !== 2 ? THREAT.alt : '#5a1238');
    for (let i = 0; i < 4; i++) { fill(g, block(-60 + i * 15, 10, 8, 8), C.white); fill(g, block(-54 + i * 13, 4 + drop, 7, 8), C.white); }
    const head = poly(-72, -16, -48, -16, -48, -40, -12, -40, -12, -52, 40, -52, 40, 18, -72, 18);
    for (const x of [-4, 22]) { neon(g, poly(x, -50, x, -74, x + 8, -74, x + 8, -86, x + 18, -86, x + 18, -50), C.lemon, 3, '#c8902a'); }
    neon(g, head, C.mint, 5, '#3aa87c');
    within(g, head, () => { for (let i = 0; i < 12; i++) fill(g, block(-10 + (i % 4) * 13, -48 + Math.floor(i / 4) * 24, 6), i % 2 ? C.lime : C.white, 0.4); fill(g, block(-72, 6, 80, 12), '#2f8f70', 0.7); });
    fill(g, block(-66, -10, 7), '#241040'); fill(g, block(-54, -10, 7), '#241040');
    mar(g, 'pixelhead', this.hurt, this.t, head);
    // One square eye, and a brow that means it.
    fill(g, block(-34, -32, 24), C.white); fill(g, block(-32, -26, 13, 15), '#241040'); fill(g, block(-31, -25, 5), C.white);
    fill(g, poly(-38, -40, -14, -34, -8, -34, -8, -27, -20, -27, -38, -33), this.dying ? C.mint : '#1c5a48');
  }
}

// --- The Paintbox Gallery ----------------------------------------------------------------------
/** Halfway: every colour on it takes a turn. */
export class ThePalette extends MidBoss {
  readonly name = 'THE PALETTE';
  protected readonly encore = 'spiral';
  protected radius = 60;
  private wells = [[-46, 6], [-36, -26], [-8, -42], [24, -38], [48, -14]];
  protected move(_dt: number, w: World) {
    const u = this.t - this.intro;
    this.x = W / 2 + Math.sin(u * 0.85) * 155;
    this.y = this.home + w.safeTop + Math.sin(u * 1.7) * 14;
  }
  protected attack(w: World) {
    const k = this.n++ % 7;
    if (k > 4) {
      this.cd = k === 6 ? 1.15 : 0.7;
      w.ring(this.x, this.y, 13, this.n * 0.3, 118);
      return audio.cloud();
    }
    // A dab from each well, round the rim.
    this.cd = 0.3;
    const [x, y] = this.wells[k];
    w.aim({ x: this.x + x, y: this.y + y + 12 }, 3, 0.36, 152);
  }
  protected paint(g: G) {
    // Brushes stuck through the thumb-hole.
    for (const [a, col] of [[0.5, C.cyan], [0.85, C.lemon]] as const) { g.save(); g.translate(26, 24); g.rotate(a); neon(g, block(-3.5, -10, 7, 62), C.peach, 2.4); neon(g, block(-5, 46, 10, 12), C.white, 2); neon(g, new Path2D('M-6 58Q-9 72 0 86Q9 72 6 58Z'), col, 2.2); g.restore(); }
    const board = new Path2D('M-68 8C-72-46-20-66 24-58C72-50 84-6 56 14C40 26 46 38 38 50C22 68-62 58-68 8Z');
    neon(g, board, C.peach, 4.6, '#b8784c');
    within(g, board, () => { for (let i = 0; i < 6; i++) inner(g, new Path2D(`M-80 ${-44 + i * 22}Q-10 ${-58 + i * 22} 90 ${-40 + i * 22}`), '#8a5438', 0.45, 2.4); });
    fill(g, oval(28, 26, 12, 10), '#1c1040');
    for (const [i, [x, y]] of this.wells.entries()) {
      const hot = this.n % 7 === i && this.cd < 0.24, s = hot ? 1.25 : 1 + Math.sin(this.t * 3 + i) * 0.05;
      g.save(); g.translate(x, y); g.scale(s, s);
      neon(g, new Path2D('M-14 2C-16-10-4-14 4-12C16-12 17 2 11 9C4 15-12 14-14 2Z'), [C.cyan, C.magenta, C.lemon, C.lime, C.violet][i], 2.4);
      fill(g, circle(-4, -4, 3), C.white, 0.85);
      g.restore();
    }
    mar(g, 'palette', this.hurt, this.t, board);
    g.translate(-10, 14);
    neon(g, new Path2D('M-32-22C-34-38 20-42 28-24C12-20-14-18-32-22Z'), C.magenta, 3); // a beret
    studs(g, [-2, -36], 3.4, C.magenta);
    face(g, 24, this.dying ? 'wow' : this.n % 7 > 4 ? 'cross' : 'smile', this.t);
  }
}
/** The boss: three hundred years on the same wall, and tired of being looked at. */
export class Masterpiece extends Actor {
  readonly name = 'THE MASTERPIECE';
  protected readonly encore = 'rows';
  readonly bonus = 30000;
  protected home = 185;
  private lean = 0;
  protected times(mad: boolean) { return [mad ? 6 : 5, mad ? 18 : 14, 2]; }
  protected fight(dt: number, w: World) {
    const u = this.t - this.intro;
    this.x = W / 2 + Math.sin(u * 0.7) * 118;
    this.y = this.home + w.safeTop + Math.sin(u * 1.3) * 16;
    this.lean = Math.max(0, this.lean - dt);
    this.cd -= dt;
    if (this.cd > 0) return;
    if (this.mode === 0) {
      // It looks down its nose at you, and the look comes in fans.
      this.lean = 0.4;
      w.aim({ x: this.x, y: this.y + 20 }, this.n % 2 ? 6 : 5, 0.25, 150);
      this.cd = this.mad ? 0.72 : 0.88;
    } else if (this.mode === 1) {
      // Gilt off the four corners, turning.
      const a = this.n * 0.2;
      for (const [i, [x, y]] of [[-70, -76], [70, -76], [70, 76], [-70, 76]].entries()) w.fire(this.x + x, this.y + y, a + (i / 4) * TAU, 126);
      audio.tick();
      this.cd = this.mad ? 0.17 : 0.2;
    } else {
      // Two broad strokes of the brush, one through where you are.
      const wide = W / 6, here = clamp(Math.floor(w.player.cx / wide), 0, 5), other = (here + 2 + (this.n % 3)) % 6;
      for (const k of [here, other]) w.lasers.push({ x: (k + 0.5) * wide, y: this.y + 90, ang: Math.PI / 2, w: 62, warn: 1.1, dur: 0.6, t: 0, color: THREAT.rim });
      audio.charge();
      this.cd = this.mad ? 1.6 : 1.9;
    }
    this.next(1);
  }
  protected shape(x: number, y: number): Hit {
    return Math.abs(x - this.x) < 78 && Math.abs(y - this.y) < 86 ? 1 : 0;
  }
  protected charging() {
    return this.mode === 0 ? [{ x: this.x, y: this.y, r: 76, left: this.cd }] : [];
  }
  protected paint(g: G) {
    const frame = poly(-82, -92, 82, -92, 82, 92, -82, 92), pic = block(-60, -70, 120, 140), eye = this.lean > 0 ? 3 : 0;
    neon(g, frame, C.lemon, 5, '#c8902a');
    within(g, frame, () => { for (let i = -9; i < 10; i++) { fill(g, circle(i * 18, -81, 7), C.lemon, 0.7); fill(g, circle(i * 18, 81, 7), C.lemon, 0.7); fill(g, circle(-71, i * 18, 7), C.lemon, 0.7); fill(g, circle(71, i * 18, 7), C.lemon, 0.7); } });
    for (const [x, y] of [[-76, -86], [76, -86], [76, 86], [-76, 86]]) { g.save(); g.translate(x, y); g.rotate(this.mode === 1 ? this.t * 4 : Math.sin(this.t) * 0.2); neon(g, reg(8, 22, 0, 0.66), C.lemon, 3); neon(g, reg(6, 9), C.magenta, 2); g.restore(); }
    neon(g, poly(-20, -92, -12, -112, 0, -104, 12, -112, 20, -92), C.lemon, 3); studs(g, [0, -97], 4.5, C.cyan);
    neon(g, pic, C.white, 3, '#3c6c98');
    within(g, pic, () => {
      // Hills and a crooked river behind the sitter, in broad dabs.
      fill(g, poly(-60, 10, -30, -14, 0, 6, 34, -20, 60, 0, 60, 70, -60, 70), '#5f9c88'); fill(g, poly(28, -8, 40, 12, 28, 28, 60, 60, 60, 20, 44, 2), '#a8d8f0');
      for (let i = 0; i < 9; i++) inner(g, new Path2D(`M${-60 + i * 14} ${-62 + (i % 3) * 9}q8-6 15 0`), C.white, 0.6, 3.4);
    });
    g.save();
    g.translate(0, this.lean > 0 ? 7 : 0);
    // Shoulders and ruff may spill a little over the frame: that is the trouble with it.
    neon(g, new Path2D('M-66 78C-62 34-34 26 0 26C34 26 62 34 66 78Z'), C.violet, 4, '#5c3c9c');
    for (const x of [-34, -17, 0, 17, 34]) inner(g, poly(x * 0.6, 40, x * 1.4, 78), C.lemon, 0.8, 2.6);
    neon(g, new Path2D('M-40-6C-50-62 50-62 40-6C44 18 40 26 30 30H-30C-40 26-44 18-40-6Z'), C.tangerine, 3.6, '#8a4a34'); // the hair
    neon(g, oval(0, -4, 29, 34), C.peach, 3.6, '#e8b08c');
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.08 + (i / 8) * 0.84); g.save(); g.translate(Math.cos(a) * 32, 14 + Math.sin(a) * 18); neon(g, reg(8, 10), C.white, 2.2, '#d8d4f0'); g.restore(); }
    studs(g, [-29, 12, 29, 12], 3.8, C.cyan);
    for (const x of [-11, 11]) { fill(g, oval(x, -8, 8, 6), C.white); fill(g, circle(x + Math.sin(this.t) * 2, -7 + eye * 0.6, 3.6), '#241040'); fill(g, new Path2D(`M${x - 9} ${-8 + eye}A9 7 0 0 1 ${x + 9} ${-8 + eye}Z`), '#d89474'); inner(g, new Path2D(`M${x - 9} ${-21 + eye}Q${x} ${-27 + eye * 2} ${x + 9} ${-21 + eye}`), '#7a3c2c', 1, 3); }
    inner(g, new Path2D('M-1-4Q-6 7 2 8'), '#b8705a', 1, 2.6);
    fill(g, this.dying ? oval(0, 17, 6, 7) : new Path2D('M-10 16Q-3 12 0 15Q3 12 10 14Q2 22-10 16Z'), '#b8385c');
    for (const x of [-19, 19]) fill(g, circle(x, 6, 5), C.magenta, 0.4);
    mar(g, 'sitter', this.hurt, this.t, oval(0, -4, 29, 34));
    g.restore();
    mar(g, 'frame', this.hurt, this.t, (() => { const p = new Path2D(); p.addPath(frame); return p; })());
    shine(g, -10, 0, 64, -2.6, -2.2);
  }
}

// --- The Blue Plate Diner ----------------------------------------------------------------------------
/** Halfway: ready when the light goes green, whether you are or not. */
export class WaffleIron extends MidBoss {
  readonly name = 'THE WAFFLE IRON';
  protected readonly encore = 'rows';
  protected radius = 60;
  private lid = 0;
  protected move(dt: number, w: World) {
    const u = this.t - this.intro;
    this.x = W / 2 + Math.sin(u * 0.95) * 150;
    this.y = this.home + 14 + w.safeTop + Math.abs(Math.sin(u * 2)) * 12;
    this.lid = Math.max(0, this.lid - dt * 1.5);
  }
  protected attack(w: World) {
    this.lid = 1;
    if (this.n++ % 3 === 2) {
      this.cd = 1.3;
      w.ring(this.x, this.y, 16, this.n * 0.2, 122, Math.floor(rand(16)), 3);
      return audio.cloud();
    }
    // Four by three, hot off the grid.
    this.cd = 1.2;
    const a = Math.atan2(w.player.cy - this.y, w.player.cx - this.x);
    for (let i = 0; i < 12; i++) { const q = (i % 4) - 1.5, r = Math.floor(i / 4) - 1; w.fire(this.x + q * 30, this.y + 30 + r * 26, a + q * 0.1, 146); }
    audio.block();
  }
  protected paint(g: G) {
    const up = Math.sin(this.lid * Math.PI) * 34, ready = this.cd < 0.4;
    neon(g, poly(-12, 40, 12, 40, 16, 62, -16, 62), '#8c98b8', 3);
    const pan = circle(0, 16, 54);
    neon(g, pan, C.white, 4, '#5c6888');
    neon(g, circle(0, 14, 44), C.tangerine, 3, '#d8904c');
    within(g, circle(0, 14, 44), () => { for (let i = -3; i < 4; i++) { fill(g, block(i * 14 - 2, -40, 4, 110), '#a8642c'); fill(g, block(-60, 14 + i * 14 - 2, 120, 4), '#a8642c'); } });
    if (up > 6) { neon(g, block(-7, 8, 14, 12), C.lemon, 2); }
    g.save();
    g.translate(0, -up);
    g.scale(1, 1 - up / 130);
    const lid = circle(0, 0, 56);
    neon(g, lid, C.cyan, 4.8, '#7a90b8');
    inner(g, circle(0, 0, 45), C.white, 0.6, 2.6);
    neon(g, poly(-20, -50, -16, -70, 16, -70, 20, -50), '#3c3468', 3.4);
    studs(g, ring(8, 50, 0.4), 2.8, C.white);
    neon(g, circle(-26, 32, 6), ready ? C.lime : C.red, 2);
    mar(g, 'waffle', this.hurt, this.t, lid);
    shine(g, 0, 0, 38, -2.7, -2.1);
    face(g, 27, this.dying ? 'wow' : up > 8 ? 'grin' : 'cross', this.t);
    g.restore();
  }
}
/** The boss: toast, everything, toast, everything, toast. */
export class TripleDecker extends Actor {
  readonly name = 'THE TRIPLE DECKER';
  protected readonly encore = 'cross';
  readonly bonus = 30000;
  protected home = 190;
  private olive = 0;
  protected times(mad: boolean) { return [mad ? 9 : 7, 3, mad ? 6 : 5]; }
  /** How far a layer has slid out, each the opposite way to its neighbours. */
  private slide(i: number) {
    const k = this.mode === 0 && !this.dying ? 1 : 0.18;
    return Math.sin(this.t * 2.1 + i * Math.PI) * 26 * k;
  }
  protected fight(dt: number, w: World) {
    const u = this.t - this.intro;
    this.x = W / 2 + Math.sin(u * 0.62) * 105;
    this.y = this.home + w.safeTop + Math.sin(u * 1.5) * 14;
    this.olive = Math.max(0, this.olive - dt * 2);
    this.cd -= dt;
    if (this.cd > 0) return;
    if (this.mode === 0) {
      // Fillings fall out of whichever side is sticking out.
      for (const s of [-1, 1]) { const i = this.n % 4; w.fire(this.x + s * 76 + this.slide(i), this.y - 40 + i * 24, Math.PI / 2 - s * (0.5 - i * 0.11), 150); w.fire(this.x + s * 60 + this.slide(i), this.y - 34 + i * 24, Math.PI / 2 + s * 0.16, 136); }
      audio.enemyShot();
      this.cd = this.mad ? 0.3 : 0.38;
    } else if (this.mode === 1) {
      const n = this.mad ? 22 : 18;
      w.ring(this.x, this.y, n, this.n * 0.17, 116, Math.floor(n * 0.14 + rand(n * 0.3)), 4);
      w.grid.blast(this.x, this.y, 14, 220);
      audio.cloud();
      this.cd = 1.15;
    } else {
      // The olive, off the end of its stick.
      this.olive = 1;
      w.aim({ x: this.x, y: this.y - 60 }, 1, 0, 215);
      w.aim({ x: this.x, y: this.y - 60 }, 4, 0.42, 142);
      this.cd = this.mad ? 0.66 : 0.8;
    }
    this.next(1);
  }
  protected shape(x: number, y: number): Hit {
    return Math.abs(x - this.x) < 88 && Math.abs(y - this.y - 4) < 72 ? 1 : 0;
  }
  protected charging() {
    return this.mode === 0 ? [] : [{ x: this.x, y: this.mode === 2 ? this.y - 84 : this.y, r: this.mode === 2 ? 26 : 84, left: this.cd }];
  }
  protected paint(g: G) {
    const slab = (y: number, h: number, wide: number, col: string, dark: string, i: number, extra?: (p: Path2D) => void) => {
      g.save(); g.translate(this.slide(i), y);
      const p = new Path2D(); p.roundRect(-wide / 2, 0, wide, h, h * 0.45); neon(g, p, col, 3.6, dark); within(g, p, () => extra?.(p)); g.restore();
    };
    const wavy = (y: number, i: number, col: string) => { g.save(); g.translate(this.slide(i), y); const p = new Path2D(); p.moveTo(-90, 0); for (let x = -90; x <= 90; x += 6) p.lineTo(x, 11 + Math.sin(x * 0.17 + this.t * 2) * 5); p.lineTo(90, 0); p.closePath(); neon(g, p, col, 2.8); g.restore(); };
    const toast = (y: number, i: number) => slab(y, 25, 164, C.peach, '#d89a58', i, () => { fill(g, block(-90, 4, 180, 14), '#f4cc94'); for (let k = 0; k < 9; k++) fill(g, circle(-72 + k * 18, 8 + ((k * 7) % 9), 2.2), '#d89a58'); });
    toast(54, 0);
    slab(41, 14, 156, C.coral, '#a84c48', 1, () => { for (let k = 0; k < 4; k++) fill(g, oval(-58 + k * 38, 7, 14, 4), '#f0a898', 0.8); });
    g.save(); g.translate(this.slide(2), 32); neon(g, poly(-84, 0, 84, 0, 80, 9, 40, 9, 26, 22, 12, 9, -48, 9, -58, 18, -68, 9), C.lemon, 3); g.restore();
    wavy(22, 3, C.lime);
    toast(-2, 2);
    slab(-15, 15, 150, C.magenta, '#a8446c', 3, () => { for (let k = 0; k < 6; k++) inner(g, new Path2D(`M${-74 + k * 27} 4q8 7 18 2`), C.white, 0.5, 2.4); });
    wavy(-26, 1, C.mint);
    // The top slice carries the face, and the stick goes through the lot.
    g.save();
    g.translate(this.slide(0), 0);
    neon(g, block(-2.5, -112, 5, 50), C.peach, 2.2);
    const top = new Path2D('M-84-26C-92-62-58-74 0-74C58-74 92-62 84-26Z');
    neon(g, top, C.peach, 4.8, '#d89a58');
    within(g, top, () => { fill(g, new Path2D('M-70-30C-76-56-48-64 0-64C48-64 76-56 70-30Z'), '#f0c080'); for (let k = 0; k < 14; k++) fill(g, circle(-66 + ((k * 31) % 134), -60 + ((k * 13) % 30), 2), '#c88a4c'); });
    mar(g, 'toast', this.hurt, this.t, top);
    g.save(); g.translate(0, -112 - Math.sin(this.olive * Math.PI) * 14); neon(g, oval(0, 0, 17, 14), C.lime, 3.2, '#5a9a2a'); fill(g, circle(0, 1, 5), this.mode === 2 && this.cd < 0.3 ? THREAT.rim : C.red); fill(g, circle(-7, -5, 3), C.white, 0.8); g.restore();
    neon(g, poly(3, -104, 30, -96, 3, -86), C.cyan, 2.4);
    g.translate(0, -44);
    face(g, 27, this.dying ? 'wow' : this.mode === 1 ? 'grin' : 'cross', this.t);
    g.restore();
    mar(g, 'fillings', this.hurt, this.t, block(-88, -26, 176, 80));
  }
}

// --- The Storybook Library ---------------------------------------------------------------------------------
/** Halfway: it has read everything here, and eaten most of it. */
export class Bookworm extends MidBoss {
  readonly name = 'THE BOOKWORM';
  protected readonly encore = 'snake';
  protected radius = 46;
  protected berth = W - 180;
  private chew = 0;
  protected move(dt: number, w: World) {
    const u = this.t - this.intro;
    this.y = this.midY(w) + Math.sin(u * 0.9) * drift(w, 160);
    this.x = this.berth + Math.sin(u * 1.35) * 40;
    this.chew = Math.max(0, this.chew - dt * 2);
  }
  private seg(i: number) {
    return { x: this.x + 26 + i * 23, y: this.y + 12 + Math.sin(this.t * 2.6 - i * 0.7) * (9 + i * 4) + i * 3, r: 31 - i * 1.6 };
  }
  protected shape(x: number, y: number): Hit {
    if (super.shape(x, y)) return 1;
    for (let i = 0; i < 7; i++) { const p = this.seg(i); if (Math.hypot(x - p.x, y - p.y) < p.r * 0.86) return 1; }
    return 0;
  }
  protected attack(w: World) {
    this.chew = 1;
    if (this.n++ % 4 === 3) {
      this.cd = 1.3;
      w.ring(this.x, this.y, 15, this.n * 0.2, 118);
      return audio.cloud();
    }
    this.cd = 0.66;
    w.aim({ x: this.x - 34, y: this.y + 8 }, this.n % 2 ? 4 : 3, 0.27, 152);
  }
  protected paint(g: G) {
    for (let i = 7; i >= 0; i--) {
      const p = this.seg(i), body = circle(0, 0, p.r);
      g.save();
      g.translate(p.x - this.x, p.y - this.y);
      for (const s of [-1, 1]) neon(g, oval(s * 6, p.r + 1, 5, 6), C.tangerine, 2);
      neon(g, body, i % 2 ? C.lime : C.mint, 3.6, i % 2 ? '#7ab83c' : '#4aa884');
      within(g, body, () => { fill(g, oval(-p.r * 0.2, p.r * 0.7, p.r, p.r * 0.5), C.lemon, 0.7); });
      if (i % 3 === 1) mar(g, 'worm', this.hurt, this.t, body);
      g.restore();
    }
    const head = circle(0, 0, 41);
    for (const s of [-1, 1]) { inner(g, new Path2D(`M${s * 10} -36Q${s * 14} -56 ${s * 24 + Math.sin(this.t * 3) * 3} -60`), C.lime, 1, 4); studs(g, [s * 24 + Math.sin(this.t * 3) * 3, -60], 5, C.magenta); }
    neon(g, head, C.lime, 4.6, '#8ac84c');
    within(g, head, () => { fill(g, oval(-6, 30, 30, 20), C.lemon, 0.55); for (const x of [-32, 22]) fill(g, circle(x, 14, 8), C.magenta, 0.45); });
    mar(g, 'wormhead', this.hurt, this.t, head);
    g.save(); g.translate(-6, 2); face(g, 29, this.dying ? 'wow' : this.chew > 0.2 ? 'grin' : 'cross', this.t, -1); g.restore();
    // Reading glasses, on a chain.
    for (const x of [-21, 9]) { g.strokeStyle = '#241040'; g.lineWidth = 7; g.stroke(circle(x, -6, 14)); g.strokeStyle = C.lemon; g.lineWidth = 3.6; g.stroke(circle(x, -6, 14)); fill(g, circle(x, -6, 12), C.cyan, 0.16); }
    inner(g, poly(-8, -7, -4, -7), C.lemon, 1, 4); inner(g, new Path2D('M23-6Q42-2 40 18'), C.lemon, 0.9, 2);
    mar(g, 'spectacles', this.hurt, this.t, circle(9, -6, 13));
    // A graduation cap, of course.
    neon(g, poly(-40, -38, 0, -52, 40, -38, 0, -24), C.violet, 3.2, '#3a2c78'); inner(g, poly(0, -38, -30, -34, -32, -18), C.lemon, 1, 2.4); studs(g, [-32, -16], 3.4, C.lemon);
  }
}
/** The boss: open it anywhere and something comes out. */
export class BigBadBook extends Actor {
  readonly name = 'THE BIG BAD BOOK';
  protected readonly encore = 'fans';
  readonly bonus = 30000;
  protected berth = W - 138;
  /** Counts up from 0 as a new page's cut-out stands up. */
  private rise = 1;
  private puff = 0;
  protected times(mad: boolean) { return [mad ? 6 : 5, 3, mad ? 11 : 9]; }
  protected fight(dt: number, w: World) {
    const u = this.t - this.intro, act = this.act;
    this.y = this.midY(w) + 34 + Math.sin(u * 0.74) * drift(w, 150);
    this.x = this.berth + Math.sin(u * 1.2) * 20;
    this.rise = Math.min(1, this.rise + dt * 1.6);
    this.puff = Math.max(0, this.puff - dt * 2);
    this.cd -= dt;
    if (this.cd > 0) return;
    if (this.mode === 0) {
      // The castle: cannonballs over the battlements.
      for (let i = 0; i < (this.mad ? 4 : 3); i++) w.fire(this.x - 20, this.y - 74, -2 - i * 0.24, rand(290, 250), 1, 0, 205);
      audio.lob();
      this.cd = this.mad ? 0.62 : 0.76;
    } else if (this.mode === 1) {
      // The sea: a wave the height of the page, with one way through.
      const top = w.safeTop + 76, n = Math.floor((w.floor - 26 - top) / 31), gap = 1 + Math.floor(rand(n - 4));
      for (let i = 0; i <= n; i++) if (i < gap || i > gap + 3) w.fire(this.x - 50 + Math.sin(i * 0.9) * 14, top + i * 31, Math.PI, 138);
      audio.cloud();
      this.cd = this.mad ? 1.35 : 1.6;
    } else {
      // The wolf: he huffs, and he puffs.
      this.puff = 1;
      const a = Math.atan2(w.player.cy - this.y + 60, w.player.cx - this.x + 60), k = Math.sin(this.n * 1.3) * 0.32;
      for (const s of [-1, 0, 1]) w.fire(this.x - 66, this.y - 58, a + k + s * 0.4, 172 - Math.abs(s) * 18);
      this.cd = this.mad ? 0.25 : 0.3;
    }
    this.next(1.35);
    if (this.act !== act) { this.rise = 0; audio.tick(); }
  }
  protected shape(x: number, y: number): Hit {
    const u = x - this.x, v = y - this.y;
    return (Math.abs(u) < 88 && Math.abs(v - 22) < 40) || (Math.abs(u + 8) < 52 && v > -122 && v < 0) ? 1 : 0;
  }
  protected charging() {
    return [{ x: this.x - (this.mode === 2 ? 60 : 16), y: this.y - 62, r: this.mode === 1 ? 74 : 44, left: this.cd }];
  }
  protected paint(g: G) {
    // Covers, then a good thick wad of pages either side.
    for (const s of [-1, 1]) { const cover = poly(0, 62, s * 96, 46, s * 96, 4, 0, 20); neon(g, cover, C.violet, 4.4, '#4a2f8c'); mar(g, 'cover', this.hurt - (s < 0 ? 0 : 1), this.t, cover); }
    for (const s of [-1, 1]) {
      const page = new Path2D(`M0 52Q${s * 44} 28 ${s * 88} 38V-6Q${s * 44} -18 0 8Z`);
      neon(g, page, C.white, 3.2, '#f4e4c4');
      for (let i = 0; i < 4; i++) inner(g, new Path2D(`M${s * 12} ${14 + i * 9}Q${s * 44} ${-4 + i * 9} ${s * 78} ${4 + i * 8.5}`), '#8a6c8c', 0.65, 2);
      mar(g, 'pages', this.hurt, this.t, page);
    }
    neon(g, poly(-6, 60, -10, 88, 0, 80, 10, 88, 6, 60), C.magenta, 2.6);
    // Whatever the page has on it stands up.
    g.save();
    const up = this.rise < 1 ? 1 - (1 - this.rise) ** 3 * (1 + Math.sin(this.rise * 14) * 0.2) : 1;
    g.translate(-4, 8);
    g.scale(1, Math.max(0.02, up));
    if (this.mode === 0) {
      for (const [x, h, col] of [[-40, 84, C.cyan], [40, 74, C.cyan], [0, 116, C.magenta]] as const) { neon(g, block(x - 16, -h, 32, h), C.white, 3, '#cfc8e8'); neon(g, poly(x - 21, -h, x, -h - 34, x + 21, -h), col, 3); fill(g, new Path2D(`M${x - 5} ${-h + 34}V${-h + 20}A5 5 0 0 1 ${x + 5} ${-h + 20}V${-h + 34}Z`), C.lemon); }
      const keep = block(-56, -46, 112, 46); neon(g, keep, C.white, 3.4, '#cfc8e8'); for (let i = 0; i < 6; i++) neon(g, block(-56 + i * 20, -56, 12, 12), C.white, 2.2, '#cfc8e8');
      mar(g, 'popup', this.hurt, this.t, keep);
    } else if (this.mode === 1) {
      const wave = new Path2D('M-66 0C-60-70-10-124 50-92C76-76 66-46 46-50C54-70 22-76 14-46C8-22 40-4 66 0Z');
      neon(g, wave, C.cyan, 4, '#2f78b8'); for (const q of [0, 14, 28]) inner(g, new Path2D(`M${-52 + q} -4C${-44 + q} ${-54 + q * 0.7} ${-8 + q * 0.4} ${-92 + q} ${34} ${-84 + q * 0.5}`), C.white, 0.75, 3);
      studs(g, [52, -98, 64, -86, 38, -106], 5, C.white); mar(g, 'popup', this.hurt, this.t, wave);
      g.save(); g.translate(10, -98 + Math.sin(this.t * 4) * 3); neon(g, poly(-18, 0, 18, 0, 11, 11, -11, 11), C.tangerine, 2.2); neon(g, poly(0, -2, 0, -26, 16, -4), C.white, 2.2); g.restore();
    } else {
      const wolf = new Path2D('M-34 0C-46-20-44-34-34-44L-72-44C-84-46-84-58-72-62L-34-78L-30-110L-10-86L10-112L20-82C40-66 44-30 40 0Z');
      neon(g, wolf, C.violet, 4.2, '#6a5ab8'); within(g, wolf, () => { fill(g, new Path2D('M-90-50L-30-58L-20-20L-40 4H-90Z'), '#b8b0e8'); for (const [a, b] of [[-27, -98], [8, -98]]) fill(g, poly(a - 5, b + 14, a + 1, b - 4, a + 8, b + 14), C.magenta); });
      fill(g, circle(-76, -58, 6), '#241040'); const o = 4 + this.puff * 9; fill(g, oval(-60, -42, 9, o * 0.7), this.cd < 0.25 ? THREAT.alt : '#5a1238');
      mar(g, 'popup', this.hurt, this.t, wolf);
      for (const x of [-34, -10]) { fill(g, oval(x, -66, 7, 6), C.lemon); fill(g, circle(x - 2, -65, 3), '#241040'); fill(g, poly(x - 9, -76, x + 8, -72, x + 8, -68, x - 9, -71), '#3a2c78'); }
    }
    g.restore();
    // The book itself is not amused.
    g.translate(0, 34);
    neon(g, reg(10, 22), C.lemon, 2.6);
    face(g, 21, this.dying ? 'wow' : 'cross', this.t, -1);
  }
}

// --- Thunder Rock Festival -----------------------------------------------------------------------------------
/** Halfway: nobody is playing it. */
export class DrumKit extends MidBoss {
  readonly name = 'THE DRUM KIT';
  protected readonly encore = 'spiral';
  protected radius = 62;
  protected berth = W - 128;
  private hit = [0, 0, 0];
  protected move(dt: number, w: World) {
    const u = this.t - this.intro;
    this.y = this.midY(w) + Math.sin(u * 0.86) * drift(w, 160);
    this.x = this.berth + Math.sin(u * 1.6) * 20;
    this.hit = this.hit.map((h) => Math.max(0, h - dt * 5));
  }
  protected attack(w: World) {
    // Boom, tap, tap-tap; boom, tap, crash.
    const k = this.n++ % 7;
    this.cd = [0.7, 0.42, 0.24, 0.6, 0.7, 0.42, 1.1][k];
    if (k === 0 || k === 4) {
      this.hit[0] = 1;
      w.ring(this.x, this.y + 10, 14, this.n * 0.23, 122);
      return audio.block();
    }
    this.hit[k === 6 ? 2 : 1] = 1;
    if (k === 6) { w.aim({ x: this.x - 40, y: this.y }, 7, 0.23, 158); return audio.tink(); }
    w.aim({ x: this.x - 44, y: this.y - 30 }, 2, 0.32, 172);
    audio.tick();
  }
  protected paint(g: G) {
    const [boom, tap, crash] = this.hit, t = this.t;
    for (const s of [-1, 1]) { // cymbals on their stands
      neon(g, poly(s * 52 - 2, -56, s * 52 + 2, -56, s * 46 + 3, 60, s * 46 - 3, 60), C.white, 2);
      g.save(); g.translate(s * 56, -62); g.rotate(s * 0.16 + Math.sin(t * 40) * crash * 0.24); neon(g, oval(0, 0, 38, 8), C.lemon, 3, '#c8902a'); studs(g, [0, -4], 3.6, C.white); g.restore();
    }
    for (const [i, x] of [-27, 27].entries()) { // toms
      g.save(); g.translate(x, -46 + (tap > 0 && i === this.n % 2 ? tap * 5 : 0)); neon(g, poly(-24, -10, 24, -10, 21, 18, -21, 18), C.cyan, 3.2, '#2f6ca8'); neon(g, oval(0, -10, 24, 8), C.white, 2.6, '#e8e4f8'); studs(g, line(3, -16, 6, 16, 6), 2.6, C.lemon); g.restore();
      // Sticks, holding themselves.
      g.save(); g.translate(x * 1.1, -78 + (i === this.n % 2 ? tap * 18 : 0)); g.rotate((i ? 1 : -1) * 0.7); neon(g, block(-2.5, -26, 5, 46), C.peach, 2); studs(g, [0, 21], 4, C.peach); g.restore();
    }
    for (const s of [-1, 1]) neon(g, poly(s * 40, 40, s * 60, 66, s * 52, 68, s * 34, 48), C.white, 2.2);
    const drum = circle(0, 12, 52 + boom * 5);
    neon(g, drum, C.magenta, 5, '#8a2f86');
    const skin = circle(0, 12, 41 + boom * 4);
    neon(g, skin, C.white, 3, '#e4dcf4');
    within(g, skin, () => { fill(g, reg(10, 40, t * 0.2, 0.62), C.lemon, 0.55); });
    studs(g, ring(8, 46.5, 0.39, 46.5, 0, 12), 3.4, C.lemon);
    mar(g, 'drum', this.hurt, t, skin);
    g.translate(0, 14);
    face(g, 26 + boom * 2, this.dying ? 'wow' : crash > 0 ? 'grin' : 'cross', t, -1);
  }
}
/** The boss: six strings, four hundred watts, no off switch. */
export class Headliner extends Actor {
  readonly name = 'THE HEADLINER';
  protected readonly encore = 'rows';
  readonly bonus = 30000;
  protected berth = W - 128;
  private kick = 0;
  /** Which strings are humming, 0-5, for the paint. */
  private live: number[] = [];
  protected times(mad: boolean) { return [mad ? 6 : 5, 2, mad ? 22 : 18]; }
  protected fight(dt: number, w: World) {
    const u = this.t - this.intro;
    this.y = this.midY(w) + 10 + Math.sin(u * 0.7) * drift(w, 150);
    this.x = this.berth + Math.sin(u * 1.3) * 22;
    this.kick = Math.max(0, this.kick - dt * 2.4);
    this.cd -= dt;
    if (this.cd > 0) return;
    this.kick = 1;
    if (this.mode === 0) {
      // Power chords, with everything behind them.
      w.aim({ x: this.x - 52, y: this.y + 24 }, this.n % 2 ? 7 : 6, 0.22, 156);
      audio.tick();
      this.cd = this.mad ? 0.72 : 0.86;
    } else if (this.mode === 1) {
      // Strings pulled tight across the whole field: get between them.
      const top = w.safeTop + 84, gap = (w.floor - 22 - top) / 6, here = clamp(Math.floor((w.player.cy - top) / gap), 0, 5);
      this.live = [here, (here + 2) % 6, ...(this.mad ? [(here + 4) % 6] : [])];
      for (const k of this.live) w.lasers.push({ x: this.x - 40, y: top + (k + 0.5) * gap, ang: Math.PI, w: Math.min(50, gap * 0.62), warn: 1.15, dur: 0.6, t: 0, color: THREAT.rim });
      audio.charge();
      this.cd = this.mad ? 1.7 : 2;
    } else {
      // The solo. It goes on a bit.
      const a = Math.PI + Math.sin(this.n * 0.34) * 0.95;
      w.fire(this.x - 40, this.y - 10, a, 178);
      if (this.n % 2) w.fire(this.x - 40, this.y - 10, Math.PI * 2 - a, 132);
      this.cd = this.mad ? 0.12 : 0.145;
    }
    this.next(1.1);
  }
  protected shape(x: number, y: number): Hit {
    const u = x - this.x, v = y - this.y;
    return Math.hypot(u, v - 34) < 66 || Math.hypot(u, v + 22) < 46 || (Math.abs(u) < 19 && v < 0 && v > -168) ? 1 : 0;
  }
  protected charging() {
    return this.mode === 0 ? [{ x: this.x, y: this.y + 24, r: 66, left: this.cd }] : [];
  }
  protected paint(g: G) {
    const t = this.t, solo = this.mode === 2 && !this.dying;
    g.rotate(Math.sin(t * (solo ? 9 : 1.6)) * (solo ? 0.05 : 0.04) - this.kick * 0.05);
    // Neck, frets, and a head like a lightning bolt.
    const neck = poly(-12, -16, -9, -134, 9, -134, 12, -16);
    neon(g, neck, C.peach, 3.6, '#7a4038');
    for (let i = 0; i < 9; i++) inner(g, poly(-10, -126 + i * 12, 10, -126 + i * 12), C.white, 0.75, 2);
    for (const y of [-108, -84, -60]) fill(g, circle(0, y, 3), C.cyan);
    mar(g, 'neck', this.hurt, t, neck);
    const crown = poly(-12, -132, -22, -150, -8, -154, -20, -180, 18, -154, 6, -150, 14, -132);
    neon(g, crown, C.lemon, 3.4, '#c8902a'); studs(g, [-19, -146, -15, -164, 17, -148, 13, -160], 3.4, C.white);
    // The body: horns, flames, a scratchplate.
    const body = new Path2D('M-10-12C-22-26-34-60-56-58C-62-38-46-22-50-4C-70 16-72 74-30 88C-10 94 10 94 30 88C72 74 70 16 50-4C46-22 62-38 56-58C34-60 22-26 10-12Z');
    neon(g, body, C.magenta, 5.2, '#b8285c');
    within(g, body, () => {
      for (const [x, h] of [[-54, 44], [-30, 62], [-6, 46], [18, 66], [42, 48]]) { fill(g, new Path2D(`M${x} 98C${x - 6} 76 ${x + 6} 70 ${x + 10} ${98 - h}C${x + 18} 74 ${x + 28} 78 ${x + 24} 98Z`), C.tangerine); fill(g, new Path2D(`M${x + 5} 98C${x + 4} 86 ${x + 9} 82 ${x + 11} ${98 - h * 0.55}C${x + 16} 84 ${x + 20} 88 ${x + 18} 98Z`), C.lemon); }
      fill(g, new Path2D('M-52-60C-46-40-34-22-46-2C-34-10-24-22-28-36Z'), C.white, 0.35);
    });
    mar(g, 'guitar', this.hurt, t, body);
    neon(g, block(-22, 56, 44, 10), C.white, 2.4, '#a8a4d0'); studs(g, [36, 60, 46, 44], 5, C.lemon);
    for (let i = 0; i < 6; i++) { const x = -8.5 + i * 3.4, hum = (this.mode === 1 && this.live.includes(i)) || solo ? Math.sin(t * 60 + i) * 2.4 : 0; inner(g, new Path2D(`M${x * 0.8} -132Q${x + hum} -30 ${x} 58`), this.mode === 1 && this.live.includes(i) ? THREAT.alt : C.white, 0.9, 1.5); }
    // The face is all sunglasses.
    g.translate(0, 18);
    neon(g, reg(12, 31), C.magenta, 3, '#8a1f4c');
    g.save(); g.translate(0, 6); face(g, 25, this.dying ? 'wow' : 'grin', t, -1); g.restore();
    for (const s of [-1, 1]) { const lens = reg(5, 19, 0, 0.56); g.save(); g.translate(s * 15 - 2, -4); neon(g, lens, C.cyan, 3, '#1c1040'); fill(g, poly(-6, -6, 0, -8, -4, 5, -7, 3), C.white, 0.8); if (s > 0) mar(g, 'starshade', this.hurt, t, lens); g.restore(); }
  }
}

// --- The Holiday Mash-Up -------------------------------------------------------------------------------------------
/** Halfway: October and December could not agree, so nobody backed down. */
export class CountPumpkinclaus extends MidBoss {
  readonly name = 'COUNT PUMPKINCLAUS';
  protected readonly encore = 'fans';
  protected radius = 58;
  private spit = 0;
  protected move(dt: number, w: World) {
    const u = this.t - this.intro;
    this.x = W / 2 + Math.sin(u * 0.9) * 165;
    this.y = this.home + w.safeTop + Math.sin(u * 2.2) * 20;
    this.spit = Math.max(0, this.spit - dt * 2.4);
  }
  protected attack(w: World) {
    this.spit = 1;
    if (this.n++ % 4 === 3) {
      this.cd = 1.2;
      w.ring(this.x, this.y, 20, this.n * 0.2, 126, Math.floor(rand(20)), 4);
      return audio.cloud();
    }
    // Seeds, from one side of the grin and then the other.
    this.cd = 0.62;
    const s = this.n % 2 ? 1 : -1;
    for (let i = 0; i < 4; i++) w.fire(this.x + s * 22, this.y + 26, Math.PI / 2 - s * (i * 0.24 - 0.12), 152);
  }
  protected paint(g: G) {
    const flap = Math.sin(this.t * 7) * 12;
    for (const s of [-1, 1]) { const wing = poly(s * 40, -6, s * 66, -34 - flap, s * 104, -28 - flap, s * 92, -10 - flap * 0.4, s * 96, 10 - flap * 0.3, s * 78, 2, s * 70, 20, s * 58, 8, s * 44, 20); neon(g, wing, C.violet, 3.6, '#4a2f8c'); inner(g, poly(s * 44, 2, s * 66, -34 - flap, s * 78, 2), C.magenta, 0.7, 2); mar(g, 'batwing', s > 0 ? this.hurt : this.hurt - 1, this.t, wing); }
    const gourd = new Path2D('M0-40C18-54 50-44 56-10C60 26 38 46 0 44C-38 46-60 26-56-10C-50-44-18-54 0-40Z');
    neon(g, gourd, C.tangerine, 4.8, '#d8702c');
    within(g, gourd, () => { for (const x of [-34, -14, 14, 34]) inner(g, new Path2D(`M${x * 0.5} -46Q${x * 1.7} 0 ${x * 0.5} 48`), '#a84c1c', 0.7, 3.4); fill(g, oval(-26, -20, 8, 14, 0.4), C.white, 0.35); });
    mar(g, 'gourd', this.hurt, this.t, gourd);
    const lit = this.cd < 0.25 ? THREAT.alt : C.lemon;
    if (this.dying) { g.save(); g.translate(0, 4); face(g, 34, 'wow', this.t); g.restore(); }
    else {
      for (const s of [-1, 1]) fill(g, poly(s * 12, -6, s * 34, -18, s * 32, 2), lit);
      const o = this.spit * 6; fill(g, poly(-36, 10, -24, 14, -18, 8, -10, 16, 0, 10, 10, 16, 18, 8, 24, 14, 36, 10, 24, 27 + o, 12, 24 + o, 6, 33 + o, -6, 33 + o, -12, 24 + o, -24, 27 + o), lit);
    }
    // The hat, with a brim that meant to be a beard.
    neon(g, new Path2D('M-34-36C-26-76 14-96 52-74C40-70 38-62 34-36Z'), C.red, 4, '#c0304c'); neon(g, new Path2D('M-42-34C-46-48-34-48-30-44C-24-54-10-52-6-46C2-54 16-54 20-46C28-52 42-48 42-36C38-26-38-26-42-34Z'), C.white, 3, '#e4e0f8'); studs(g, [54, -72 + Math.sin(this.t * 5) * 3], 8, C.white);
    bow(g, 0, 50, 14, C.mint);
  }
}
/** The boss: every decoration out of every box in the attic, all at once. */
export class MerryMashUp extends Actor {
  readonly name = 'THE MERRY MASH-UP';
  protected readonly encore = 'spiral';
  readonly bonus = 30000;
  protected home = 190;
  private wave = 0;
  protected times(mad: boolean) { return [mad ? 8 : 6, mad ? 20 : 16, 4]; }
  protected fight(dt: number, w: World) {
    const u = this.t - this.intro;
    this.x = W / 2 + Math.sin(u * 0.66) * 112;
    this.y = this.home + w.safeTop + Math.sin(u * 1.4) * 16;
    this.wave = Math.max(0, this.wave - dt * 1.8);
    this.cd -= dt;
    if (this.cd > 0) return;
    this.wave = 1;
    if (this.mode === 0) {
      // Baubles off alternate branches, spreading as they drop.
      const s = this.n % 2 ? 1 : -1;
      for (let i = 0; i < (this.mad ? 6 : 5); i++) w.fire(this.x + s * 62, this.y + 10, Math.PI / 2 - s * (i * 0.23 - 0.3), 138 + (i % 2) * 26);
      this.cd = this.mad ? 0.52 : 0.64;
    } else if (this.mode === 1) {
      // The sparkler on top.
      for (const k of [0, 1, 2]) w.fire(this.x, this.y - 104, this.n * 0.23 + (k / 3) * TAU, 134);
      audio.tick();
      this.cd = this.mad ? 0.14 : 0.17;
    } else {
      // Hearts from both hands, then one from the middle, each ring with a way out.
      const n = this.mad ? 17 : 14, k = this.n % 3;
      w.ring(this.x + [-86, 86, 0][k], this.y + 16, n, this.n * 0.4, 124, Math.floor(n * 0.12 + rand(n * 0.3)), 4);
      audio.cloud();
      this.cd = this.mad ? 0.72 : 0.86;
    }
    this.next(1.1);
  }
  protected shape(x: number, y: number): Hit {
    const u = Math.abs(x - this.x), v = y - this.y;
    return v > -112 && v < 78 && u < lerp(22, 92, clamp((v + 112) / 150, 0, 1)) ? 1 : 0;
  }
  protected charging() {
    return this.mode === 1 ? [] : [{ x: this.x, y: this.y + 6, r: 78, left: this.cd }];
  }
  protected paint(g: G) {
    const t = this.t;
    neon(g, block(-18, 62, 36, 26), C.peach, 3.2, '#8a5038');
    // Rabbit ears, because spring would not be left out.
    for (const s of [-1, 1]) { g.save(); g.translate(s * 20, -84); g.rotate(s * (0.3 + Math.sin(t * 3 + s) * 0.08)); neon(g, oval(0, -28, 13, 34), C.white, 3.4, '#f0e4f4'); fill(g, oval(0, -26, 6, 24), C.magenta, 0.75); mar(g, 'bunnyear', s > 0 ? this.hurt : this.hurt - 1, t, oval(0, -28, 13, 34)); g.restore(); }
    // Mittens on candy-stripe arms, each holding a heart.
    for (const s of [-1, 1]) {
      const y = 16 - Math.sin(this.wave * Math.PI) * 16;
      limb(g, new Path2D(`M${s * 56} 18Q${s * 74} ${26} ${s * 86} ${y}`), 13, C.white);
      g.save(); g.setLineDash([7, 8]); inner(g, new Path2D(`M${s * 56} 18Q${s * 74} ${26} ${s * 86} ${y}`), C.magenta, 0.9, 11); g.restore();
      g.save(); g.translate(s * 92, y - 6); neon(g, circle(0, 0, 13), C.cyan, 3, '#3a78c8'); g.translate(s * 3, -20); const b = 1 + Math.sin(t * 6) * 0.08; g.scale(b, b); neon(g, new Path2D('M0 14C-26-4-15-22 0-9C15-22 26-4 0 14Z'), C.magenta, 3); g.restore();
    }
    // Four skirts of fir, widest at the foot.
    const skirt = (y: number, wide: number, high: number) => { const p = new Path2D(); p.moveTo(0, y - high); p.quadraticCurveTo(wide * 0.45, y - high * 0.35, wide, y); const n = 7; for (let i = 0; i < n; i++) { const a = wide - ((i + 0.5) / n) * wide * 2, b = wide - ((i + 1) / n) * wide * 2; p.quadraticCurveTo(a, y + 15, b, y); } p.quadraticCurveTo(-wide * 0.45, y - high * 0.35, 0, y - high); p.closePath(); return p; };
    for (const [y, w, h] of [[64, 92, 74], [32, 76, 70], [-4, 58, 66], [-42, 40, 56]]) {
      const p = skirt(y, w, h); neon(g, p, C.mint, 4.2, '#2f8f70');
      within(g, p, () => { fill(g, poly(w * 0.1, y - h, w + 10, y + 20, w * 0.3, y + 20), '#1c5a50', 0.35); });
      if (y === 64 || y === -4) mar(g, y > 0 ? 'fir' : 'firtop', this.hurt, t, p);
      bulbs(g, line(6, -w * 0.78, y - 2, w * 0.78, y - 2), 4.4, t + y);
    }
    for (const [x, y, col] of [[-60, 44, C.magenta], [58, 46, C.lemon], [-44, 14, C.cyan], [46, 14, C.violet]] as const) { neon(g, circle(x, y, 8.5), col, 2.4); fill(g, circle(x - 3, y - 3, 2.4), C.white); }
    // An egg and a little pumpkin among the branches.
    neon(g, oval(-28, 50, 9, 12, -0.2), C.lemon, 2.4); inner(g, poly(-36, 50, -20, 48), C.magenta, 1, 3); neon(g, oval(30, 52, 12, 9), C.tangerine, 2.4); fill(g, block(28.5, 40, 3, 5), C.lime);
    // The sparkler where the star should be.
    neon(g, block(-2.5, -112, 5, 28), C.white, 2); g.save(); g.translate(0, -112); g.rotate(t * 3); neon(g, reg(5, 21, 0, 0.5), C.lemon, 3, '#f0b040'); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, d = 25 + ((t * 40 + i * 17) % 17); fill(g, circle(Math.cos(a) * d, Math.sin(a) * d, 2.6), i % 2 ? (this.mode === 1 ? THREAT.alt : C.white) : C.lemon); } g.restore();
    neon(g, circle(0, 8, 30), C.mint, 2.6, mix(C.mint, '#1c5a50', 0.5));
    stitch(g, circle(0, 8, 26));
    g.translate(0, 10);
    face(g, 27, this.dying ? 'wow' : this.mode === 1 ? 'grin' : 'cross', t);
  }
}
