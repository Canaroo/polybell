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
  private side = false;
  /** Side view: hills far off, nearer buildings, and the ground itself. */
  private bands: { img: HTMLCanvasElement; h: number; speed: number; x: number; drop: number }[] = [];
  /** Canvas pixels per unit the terrain was baked for. */
  private baked = 0;
  private wisps: { img: HTMLCanvasElement; x: number; y: number; s: number }[] = [];
  private streaks: { x: number; y: number; h: number }[] = [];
  private ground = 0;
  private travel = 0;
  private sky = 0;

  bake(p: Palette, look: number, side: boolean) {
    this.pal = p;
    this.stage = look;
    this.side = side;
    this.baked = 0;
    const r = seeded(look * 31 + 5);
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
    const paint = LAND[this.stage];
    this.baked = k;
    this.strips = Array.from({ length: COUNT }, (_, i) => {
      const [c, g] = canvas(W, STRIP, k);
      paint(g, this.pal, r, i);
      return c;
    });
  }
  private bakeBands(k: number) {
    this.baked = k;
    const paint = VISTA[this.stage].bands, r = seeded(this.stage * 53 + 7);
    this.bands = paint.map(({ h, speed, drop, draw }) => {
      const [img, g] = canvas(TILE, h, k);
      draw(g, this.pal, r, h);
      return { img, h, speed, drop, x: 0 };
    });
  }
  /** Everything behind the fight in a side view; `floor` is the ground line. */
  drawFar(g: G, floor: number) {
    this.drawBands(g, floor, 0, -1);
  }
  drawFloor(g: G, floor: number, H: number) {
    g.fillStyle = VISTA[this.stage].soil;
    g.fillRect(-10, floor, W + 20, H - floor + 10);
    this.drawBands(g, floor, -1);
  }
  private drawBands(g: G, floor: number, from: number, to?: number) {
    const k = g.getTransform().a;
    if (k !== this.baked) this.bakeBands(k);
    for (const b of this.bands.slice(from, to)) {
      const x = -((this.travel * b.speed) % TILE), y = Math.round((floor + b.drop) * k) / k;
      for (const at of [x, x + TILE]) if (at < W) g.drawImage(b.img, Math.round(at * k) / k, y, b.img.width / k, b.img.height / k);
    }
  }
  update(dt: number, speed: number) {
    this.travel += speed * dt;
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
    if (this.side) {
      // Side view: the wisps are high, thin cloud, slipping past behind the ship.
      for (const w of this.wisps) {
        const x = W + 160 - ((w.y + this.sky) % 1020);
        g.drawImage(w.img, x - 120 * w.s, 80 + (w.x / W) * H * 0.6, 240 * w.s, 100 * w.s);
      }
      g.restore();
      return;
    }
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
/** Width of one repeating stretch of side-view scenery. */
const TILE = 900;
interface Band { h: number; speed: number; drop: number; draw(g: G, p: Palette, r: Rand, h: number): void }
/** Draws a thing twice where needed, so the tile repeats without a seam. */
function wrap(g: G, x: number, reach: number, fn: () => void) {
  for (const at of [x, x - TILE, x + TILE]) {
    if (at + reach < 0 || at - reach > TILE) continue;
    g.save();
    g.translate(at, 0);
    fn();
    g.restore();
  }
}
/** A rolling skyline built from whole sine waves, so both ends meet. */
function ridge(g: G, h: number, base: number, waves: [n: number, size: number, shift: number][], fill: string, edge: string, a: number) {
  const p = new Path2D();
  const y = (x: number) => base - waves.reduce((s, [n, size, shift]) => s + Math.sin((x / TILE) * n * TAU + shift) * size, 0);
  p.moveTo(0, h);
  for (let x = 0; x <= TILE; x += 10) p.lineTo(x, y(x));
  p.lineTo(TILE, h);
  g.fillStyle = fill;
  g.globalAlpha = a;
  g.fill(p);
  g.strokeStyle = edge;
  g.lineWidth = 1.6;
  g.globalAlpha = 0.3;
  g.beginPath();
  for (let x = -10; x <= TILE + 10; x += 10) g.lineTo(x, y(x));
  g.stroke();
}
const shape = (g: G, p: Path2D, col: string, fill = 0.14, line = 0.3) => {
  g.fillStyle = g.strokeStyle = col;
  g.lineWidth = 1.5;
  g.globalAlpha = fill;
  g.fill(p);
  g.globalAlpha = line;
  g.stroke(p);
};
/** The strip you bomb: a bright lip, then studs or planks receding below it. */
function turf(g: G, p: Palette, h: number, studs: boolean) {
  g.fillStyle = p.grid;
  g.globalAlpha = 0.16;
  g.fillRect(0, 0, TILE, 16);
  g.fillStyle = p.decorA;
  g.globalAlpha = 0.75;
  g.fillRect(0, 0, TILE, 2.5);
  for (let x = 0; x < TILE; x += 45) {
    g.fillStyle = (x / 45) % 2 ? p.decorA : p.decorB;
    g.globalAlpha = 0.1;
    if (studs) {
      g.beginPath();
      g.roundRect(x + 8, 24, 29, 14, 7);
      g.roundRect(x + 30, 52, 29, 12, 6);
      g.fill();
    } else g.fill(poly(x, 16, x + 22, 16, x + 4, h, x - 26, h));
  }
}
/** Side stage 1: a bay of toy boats, block castles and paper sails. */
const BAY: Band[] = [
  {
    h: 260, speed: 0.18, drop: -258,
    draw(g, p, _r, h) {
      // A low sun, striped like a beach ball, sets the horizon.
      g.fillStyle = p.decorB;
      for (let i = 0; i < 6; i++) {
        g.globalAlpha = 0.2 - i * 0.022;
        g.beginPath();
        g.arc(640, 170, 92 - i * 14, Math.PI, 0);
        g.fill();
      }
      ridge(g, h, 178, [[2, 22, 0], [5, 9, 1]], '#3a3a86', p.grid, 0.55);
    },
  },
  {
    h: 170, speed: 0.5, drop: -168,
    draw(g, p, r, h) {
      for (let i = 0; i < 6; i++) {
        const x = i * 150 + r() * 50, s = 0.8 + r() * 0.5, castle = i % 3 === 1;
        wrap(g, x, 80, () => {
          g.translate(0, h - 30);
          g.scale(s, s);
          if (castle) {
            shape(g, poly(-46, 0, -46, -44, -30, -44, -30, -62, -14, -62, -14, -44, 14, -44, 14, -76, 34, -76, 34, 0), p.decorA);
            shape(g, poly(8, -76, 24, -104, 40, -76), p.decorB);
          } else {
            shape(g, poly(-34, -10, 34, -10, 22, 10, -22, 10), p.decorB);
            shape(g, poly(-2, -14, -2, -72, -34, -14), p.decorA);
            shape(g, poly(4, -14, 4, -62, 28, -14), '#ffffff', 0.1, 0.22);
          }
        });
      }
      ridge(g, h, 146, [[9, 5, 0]], '#3c4a9a', p.decorA, 0.8);
    },
  },
  { h: 90, speed: 1, drop: 0, draw: (g, p, _r, h) => turf(g, p, h, false) },
];
/** Side stage 2: a night fairground, with a big wheel turning past. */
const CARNIVAL: Band[] = [
  {
    h: 420, speed: 0.12, drop: -418,
    draw(g, p, r, h) {
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 60; i++) {
        g.globalAlpha = 0.15 + r() * 0.35;
        g.beginPath();
        g.arc(r() * TILE, r() * 300, 0.8 + r() * 1.1, 0, TAU);
        g.fill();
      }
      ridge(g, h, 368, [[3, 20, 2], [7, 7, 0]], '#20205c', p.grid, 0.75);
    },
  },
  {
    h: 330, speed: 0.45, drop: -328,
    draw(g, p, _r, h) {
      wrap(g, 230, 130, () => {
        g.translate(0, h - 155);
        shape(g, poly(0, 0, -52, 155, -40, 155, 0, 14, 40, 155, 52, 155), p.grid, 0.1, 0.28);
        g.lineWidth = 2;
        g.strokeStyle = p.decorB;
        for (const s of [118, 100]) {
          g.globalAlpha = 0.34;
          g.stroke(reg(12, s));
        }
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          g.globalAlpha = 0.2;
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(Math.cos(a) * 118, Math.sin(a) * 118);
          g.stroke();
          g.save();
          g.translate(Math.cos(a) * 118, Math.sin(a) * 118 + 9);
          shape(g, reg(6, 11), i % 2 ? p.decorA : p.decorB, 0.3, 0.45);
          g.restore();
        }
      });
      for (const [x, s, col] of [[470, 1, p.decorB], [610, 0.75, p.decorA], [780, 1.15, '#5ff2ff']] as const) {
        wrap(g, x, 90, () => {
          g.translate(0, h - 16);
          g.scale(s, s);
          for (let i = 0; i < 4; i++) shape(g, poly(-60 + i * 30, 0, -30 + i * 30, 0, -22 + i * 22, -58, -44 + i * 22, -58), i % 2 ? '#ffffff' : col, 0.12, 0.2);
          shape(g, poly(-50, -58, 50, -58, 0, -104), col, 0.18, 0.4);
          shape(g, poly(0, -104, 0, -122, 16, -114), p.decorA, 0.4, 0.5);
        });
      }
      ridge(g, h, h - 14, [[6, 4, 0]], '#1c1c54', p.grid, 0.9);
    },
  },
  { h: 90, speed: 1, drop: 0, draw: (g, p, _r, h) => turf(g, p, h, true) },
];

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

/** Side stage 3: the bottom of the bath, with coral sponges and a chain to the plug. */
const REEF: Band[] = [
  {
    h: 300, speed: 0.16, drop: -298,
    draw(g, p, r, h) {
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 7; i++) {
        const x = i * 130 + r() * 40;
        g.globalAlpha = 0.045;
        g.fill(poly(x, 0, x + 46, 0, x + 6, h, x - 60, h));
      }
      ridge(g, h, 220, [[2, 26, 1], [6, 8, 0]], '#1b5a78', p.grid, 0.6);
    },
  },
  {
    h: 190, speed: 0.5, drop: -188,
    draw(g, p, r, h) {
      for (let i = 0; i < 8; i++) {
        const x = i * 112 + r() * 40, col = i % 2 ? p.decorA : p.decorB, tall = 60 + r() * 70, fan = i % 3 === 0;
        wrap(g, x, 70, () => {
          g.translate(0, h - 18);
          if (fan) for (let k = -2; k <= 2; k++) shape(g, poly(-4, 0, 4, 0, k * 22 + 7, -tall * (1 - Math.abs(k) * 0.12), k * 22 - 7, -tall * (1 - Math.abs(k) * 0.12)), col, 0.12, 0.26);
          else for (const [dx, k] of [[-20, 0.6], [0, 1], [20, 0.75]]) {
            const tube = new Path2D();
            tube.roundRect(dx - 9, -tall * k, 18, tall * k, 9);
            shape(g, tube, col, 0.12, 0.28);
          }
        });
      }
      ridge(g, h, 172, [[7, 6, 0]], '#226a80', p.decorA, 0.85);
    },
  },
  { h: 90, speed: 1, drop: 0, draw: (g, p, _r, h) => turf(g, p, h, true) },
];
/** Side stage 4: cake mountains under piped icing. */
const PEAKS: Band[] = [
  {
    h: 400, speed: 0.14, drop: -398,
    draw(g, p, r, h) {
      for (let i = 0; i < 5; i++) {
        const x = i * 180 + r() * 50, tall = 190 + r() * 120;
        wrap(g, x, 180, () => {
          g.translate(0, h);
          shape(g, poly(-160, 0, 0, -tall, 160, 0), '#6a70c4', 0.34, 0.25);
          shape(g, poly(-52, -tall * 0.675, 0, -tall, 52, -tall * 0.675, 34, -tall * 0.62, 18, -tall * 0.7, 0, -tall * 0.6, -18, -tall * 0.7, -34, -tall * 0.62), p.decorA, 0.24, 0.4);
        });
      }
      ridge(g, h, h - 60, [[3, 16, 1]], '#575cae', p.grid, 0.7);
    },
  },
  {
    h: 170, speed: 0.5, drop: -168,
    draw(g, p, r, h) {
      for (let i = 0; i < 7; i++) {
        const x = i * 130 + r() * 40, s = 0.7 + r() * 0.5, cane = i % 3 === 1;
        wrap(g, x, 60, () => {
          g.translate(0, h - 22);
          g.scale(s, s);
          if (cane) {
            g.strokeStyle = p.decorB;
            g.globalAlpha = 0.36;
            g.lineWidth = 9;
            g.beginPath();
            g.moveTo(0, 0);
            g.lineTo(0, -76);
            g.arc(17, -76, 17, Math.PI, 0);
            g.stroke();
          } else for (let k = 0; k < 3; k++) shape(g, poly(-38 + k * 9, -k * 28, 38 - k * 9, -k * 28, 0, -50 - k * 28), k === 2 ? p.decorA : '#8fd8c0', 0.14, 0.3);
        });
      }
      ridge(g, h, 150, [[5, 9, 0]], '#8c8cd0', p.decorA, 0.85);
    },
  },
  { h: 90, speed: 1, drop: 0, draw: (g, p, _r, h) => turf(g, p, h, false) },
];
/** Side stage 5: inside the music box, between brass gears and velvet curtains. */
const THEATRE: Band[] = [
  {
    h: 520, speed: 0.12, drop: -518,
    draw(g, p, _r, h) {
      for (let i = 0; i < 6; i++) shape(g, poly(i * 150, 0, i * 150 + 74, 0, i * 150 + 58, h, i * 150 + 16, h), '#a03a5c', 0.1, 0.12);
      for (const [x, y, s] of [[150, 260, 84], [420, 170, 56], [700, 300, 104]] as const) {
        wrap(g, x, s + 20, () => {
          g.translate(0, y);
          for (let k = 0; k < 12; k++) {
            g.save();
            g.rotate((k / 12) * TAU);
            shape(g, poly(-8, -s + 4, 8, -s + 4, 5, -s - 14, -5, -s - 14), p.decorA, 0.12, 0.22);
            g.restore();
          }
          shape(g, reg(24, s), p.decorA, 0.08, 0.28);
          shape(g, reg(24, s * 0.4), p.decorA, 0.08, 0.24);
        });
      }
    },
  },
  {
    h: 200, speed: 0.5, drop: -198,
    draw(g, p, r, h) {
      for (let i = 0; i < 18; i++) {
        const x = i * 50 + 25, tall = 50 + r() * 100;
        shape(g, poly(x - 15, h - 12, x + 15, h - 12, x + 15, h - 12 - tall, x, h - 24 - tall, x - 15, h - 12 - tall), i % 3 ? p.decorB : p.decorA, 0.11, 0.26);
      }
      ridge(g, h, 186, [[1, 0, 0]], '#5a2444', p.decorA, 0.9);
    },
  },
  { h: 90, speed: 1, drop: 0, draw: (g, p, _r, h) => turf(g, p, h, true) },
];
/** Stage 7: clipped hedges, flower beds and half-buried cogs. */
function garden(g: G, p: Palette, r: Rand, i: number) {
  const mid = road(g, p, r, 330, 40);
  for (let n = 0; n < 5; n++) {
    const left = n % 2 === 0, x = left ? 16 + r() * 60 : Math.max(mid, 330) + 50 + r() * 40, y = 14 + n * 68;
    block(g, x, y, left ? 110 + r() * 60 : 100 + r() * 50, 22, 12, '#7fd08a');
  }
  for (let n = 0; n < 9; n++) {
    const x = n % 2 ? 420 + r() * 160 : 24 + r() * 200, y = 30 + n * 37, s = 8 + r() * 7;
    g.save();
    g.translate(x, y);
    g.fillStyle = n % 3 ? p.decorA : p.decorB;
    g.globalAlpha = 0.17;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + n;
      g.beginPath();
      g.arc(Math.cos(a) * s, Math.sin(a) * s, s * 0.62, 0, TAU);
      g.fill();
    }
    g.restore();
  }
  g.save();
  g.translate(i % 2 ? 90 : 500, 200);
  g.strokeStyle = p.decorB;
  g.lineWidth = 1.4;
  g.globalAlpha = 0.18;
  g.stroke(reg(16, 62, 0, 0.84));
  g.stroke(reg(16, 24));
  g.restore();
}
/** Stage 9: a circuit-board carpet with glowing tracks. */
function arcade(g: G, p: Palette, r: Rand, i: number) {
  road(g, p, r, 250, 30);
  g.lineWidth = 2;
  for (let n = 0; n < 9; n++) {
    let x = Math.round((r() * W) / 40) * 40, y = 20 + n * 38;
    g.strokeStyle = g.fillStyle = n % 2 ? p.decorA : p.decorB;
    g.globalAlpha = 0.17;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 3; k++) {
      x += (r() < 0.5 ? -1 : 1) * (40 + ((r() * 3) | 0) * 40);
      g.lineTo(x, y);
      y = Math.min(STRIP - 8, y + 20);
      g.lineTo(x, y);
    }
    g.stroke();
    g.globalAlpha = 0.24;
    g.fillRect(x - 5, y - 5, 10, 10);
  }
  for (let n = 0; n < 4; n++) {
    const x = 30 + r() * 500, y = 20 + n * 86;
    block(g, x, y, 34, 34, 16 + r() * 14, n % 2 ? p.decorA : p.decorB);
  }
  void i;
}
type Painter = (g: G, p: Palette, r: Rand, i: number) => void;
/** Which painter each `look` in course.ts uses. */
const LAND: Record<number, Painter> = { 0: town, 1: canyon, 2: candyWorks, 6: garden, 8: arcade };
const VISTA: Record<number, { bands: Band[]; soil: string }> = {
  3: { bands: BAY, soil: '#2b2050' },
  4: { bands: CARNIVAL, soil: '#151540' },
  5: { bands: REEF, soil: '#12405a' },
  7: { bands: PEAKS, soil: '#4a4a92' },
  9: { bands: THEATRE, soil: '#3a1630' },
};
