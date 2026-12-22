import { TUNING } from './config';
import { TAU, poly, reg, type G, type Palette } from './draw';

const W = 600;
const STRIP = 360;
const COUNT = 5;

/** Small seeded generator, so scenery never disturbs gameplay's random numbers. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function canvas(w: number, h: number, k: number): [HTMLCanvasElement, G] {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * k);
  c.height = Math.ceil(h * k);
  const g = c.getContext('2d')!;
  g.scale(k, k);
  g.lineJoin = g.lineCap = 'round';
  return [c, g];
}

/**
 * The two scrolling planes that give the world its height: terrain painted on
 * the ground, and faint wisps drifting past between the ground and the ship.
 * Both are baked once per stage and then only copied.
 */
export class Scenery {
  private strips: HTMLCanvasElement[] = [];
  private pal!: Palette;
  private stage = 0;
  /** Canvas pixels per unit the terrain was baked for. */
  private baked = 0;
  private wisps: { img: HTMLCanvasElement; x: number; y: number; s: number }[] = [];
  private streaks: { x: number; y: number; h: number }[] = [];
  private ground = 0;
  private sky = 0;

  bake(p: Palette, stage: number) {
    this.pal = p;
    this.stage = stage;
    this.baked = 0;
    const r = seeded(stage * 31 + 5);
    const sprites = [0, 1, 2].map(() => {
      const [c, g] = canvas(240, 130, 1);
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 5; i++) {
        g.save();
        g.globalAlpha = 0.5;
        g.translate(50 + i * 34, 65 + (r() - 0.5) * 34);
        g.scale(1, 0.62);
        g.fill(reg(6, 26 + r() * 18, r()));
        g.restore();
      }
      return c;
    });
    this.wisps = Array.from({ length: 6 }, (_, i) => ({ img: sprites[i % 3], x: r() * W, y: (i / 6) * 1700, s: 0.9 + r() * 0.7 }));
    this.streaks = Array.from({ length: 9 }, (_, i) => ({ x: r() * W, y: (i / 9) * 1700, h: 50 + r() * 80 }));
  }
  /** Baking at the exact screen scale turns the whole ground into plain pixel copies. */
  private bakeGround(k: number) {
    const r = seeded(this.stage * 97 + 11);
    const paint = [town, canyon, candyWorks][this.stage];
    this.baked = k;
    this.strips = Array.from({ length: COUNT }, (_, i) => {
      const [c, g] = canvas(W, STRIP, k);
      paint(g, this.pal, r, i);
      return c;
    });
  }
  update(dt: number, speed: number) {
    this.ground = (this.ground + speed * dt) % (STRIP * COUNT);
    this.sky = (this.sky + speed * TUNING.depth.wispSpeed * dt) % 1700;
  }
  drawGround(g: G, H: number) {
    const k = g.getTransform().a;
    if (k !== this.baked) this.bakeGround(k);
    this.strips.forEach((img, i) => {
      const y = ((i * STRIP + this.ground) % (STRIP * COUNT)) - STRIP;
      if (y < H) g.drawImage(img, 0, Math.round(y * k) / k, img.width / k, img.height / k);
    });
  }
  drawSky(g: G, H: number, busy: number) {
    const a = TUNING.depth.wispAlpha * (1 - busy * 0.6);
    g.save();
    g.globalAlpha = a;
    for (const w of this.wisps) {
      const y = ((w.y + this.sky) % 1700) - 150;
      if (y < H) g.drawImage(w.img, w.x - 120 * w.s, y, 240 * w.s, 130 * w.s);
    }
    g.strokeStyle = '#ffffff';
    g.lineWidth = 1.4;
    g.globalAlpha = a * 0.9;
    g.beginPath();
    for (const s of this.streaks) {
      const y = ((s.y + this.sky) % 1700) - 150;
      if (y > H) continue;
      g.moveTo(s.x, y);
      g.lineTo(s.x, y + s.h);
    }
    g.stroke();
    g.restore();
  }
}

type Rand = () => number;
/** A road that leaves each strip where the next one picks it up. */
function road(g: G, p: Palette, r: Rand, x: number, wide: number) {
  const bend = x + (r() - 0.5) * 150, path = new Path2D();
  path.moveTo(x, -20);
  path.bezierCurveTo(x, 110, bend, 90, bend, STRIP / 2);
  path.bezierCurveTo(bend, STRIP - 90, x, STRIP - 110, x, STRIP + 20);
  const line = (lw: number, col: string, a: number, dash: number[] = []) => {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.globalAlpha = a;
    g.setLineDash(dash);
    g.stroke(path);
  };
  line(wide + 5, p.grid, 0.16);
  line(wide, '#120a2c', 0.24);
  line(2, p.decorB, 0.24, [14, 16]);
  g.setLineDash([]);
  g.globalAlpha = 1;
  return bend;
}
/** A box seen from above: the roof slides toward the horizon, which shows its height. */
function block(g: G, x: number, y: number, w: number, h: number, up: number, col: string) {
  const roof = poly(x, y - up, x + w, y - up, x + w, y + h - up, x, y + h - up);
  g.globalAlpha = 0.2;
  g.fillStyle = '#0c0622';
  g.fill(poly(x + 4, y + h, x + w, y + h, x + w + 10, y + h + 9, x + 14, y + h + 9));
  g.fill(poly(x, y + h - up, x + w, y + h - up, x + w, y + h, x, y + h));
  g.fillStyle = g.strokeStyle = col;
  g.globalAlpha = 0.09;
  g.fill(roof);
  g.lineWidth = 1.2;
  g.globalAlpha = 0.17;
  g.stroke(roof);
  g.stroke(poly(x, y + h - up, x + w, y + h - up, x + w, y + h, x, y + h));
}
/** Stage 1: a toy-block town either side of the road. */
function town(g: G, p: Palette, r: Rand, i: number) {
  const mid = road(g, p, r, 210, 44);
  for (let y = 40; y < STRIP - 40; y += 74) {
    for (const [from, to] of [[14, Math.min(mid, 210) - 60], [Math.max(mid, 210) + 40, W - 60]]) {
      for (let x = from + r() * 20; x < to; x += 62 + r() * 50) {
        if (r() < 0.45) continue;
        const col = r() < 0.5 ? p.decorA : p.decorB, w = 26 + r() * 22, h = 24 + r() * 16, up = 8 + r() * 20;
        block(g, x, y, w, h, up, col);
        g.save();
        g.translate(x + w / 2, y + h / 2 - up);
        g.globalAlpha = 0.16;
        g.stroke(reg(3 + ((r() * 3) | 0), 7, r()));
        g.restore();
      }
    }
  }
  void i;
}
/** Stage 2: folded paper canyons, stepping down into the dark. */
function canyon(g: G, p: Palette, r: Rand, i: number) {
  road(g, p, r, 400, 34);
  for (let n = 0; n < 3; n++) {
    const cx = n === 2 ? 520 + r() * 60 : 70 + r() * 200, cy = 60 + n * 105 + r() * 30;
    const k = Array.from({ length: 9 }, () => 0.7 + r() * 0.5);
    for (let step = 0; step < 4; step++) {
      const size = (88 - step * 20) * (0.8 + (i % 2) * 0.2);
      const pts = k.flatMap((m, j) => {
        const a = (j / 9) * TAU;
        return [cx + Math.cos(a) * size * m * 1.25, cy + step * 5 + Math.sin(a) * size * m * 0.66];
      });
      const ring = poly(...pts);
      g.fillStyle = step ? '#06182a' : p.decorB;
      g.globalAlpha = step ? 0.13 : 0.05;
      g.fill(ring);
      g.strokeStyle = step % 2 ? p.decorA : p.decorB;
      g.lineWidth = 1.2;
      g.globalAlpha = 0.17 - step * 0.025;
      g.stroke(ring);
    }
  }
}
/** Stage 3: conveyor belts and gumdrop domes. */
function candyWorks(g: G, p: Palette, r: Rand, i: number) {
  road(g, p, r, 300, 54);
  const y = 70 + r() * 200;
  g.fillStyle = '#120a2c';
  g.globalAlpha = 0.2;
  g.fillRect(0, y, W, 26);
  g.strokeStyle = p.decorB;
  g.lineWidth = 1.3;
  g.globalAlpha = 0.17;
  g.beginPath();
  for (let x = 0; x < W; x += 22) {
    g.moveTo(x, y + 3);
    g.lineTo(x + 8, y + 13);
    g.lineTo(x, y + 23);
  }
  g.stroke();
  g.strokeRect(-5, y, W + 10, 26);
  for (let n = 0; n < 6; n++) {
    const x = n % 2 ? 420 + r() * 150 : 30 + r() * 150, cy = 40 + n * 56, s = 16 + r() * 16;
    if (Math.abs(cy - y - 13) < s + 16) continue;
    const col = (n + i) % 2 ? p.decorA : p.decorB;
    g.fillStyle = '#0c0622';
    g.globalAlpha = 0.2;
    g.beginPath();
    g.ellipse(x + 7, cy + 8, s, s * 0.8, 0, 0, TAU);
    g.fill();
    g.fillStyle = g.strokeStyle = col;
    g.globalAlpha = 0.1;
    g.beginPath();
    g.arc(x, cy, s, 0, TAU);
    g.fill();
    g.globalAlpha = 0.18;
    g.stroke();
    g.beginPath();
    g.arc(x, cy, s * 0.62, Math.PI, Math.PI * 1.5);
    g.stroke();
  }
}
