import { TAU, mix, poly, reg, shift, type G } from './draw';

/**
 * Cut-paper drawing: every shape is a solid piece of card with a soft shadow
 * under it, a shaded half and a pale cut edge. Scenery is built from these and
 * baked to images, so none of it costs anything while playing.
 */
export type Rand = () => number;
/** Small seeded generator, so scenery never disturbs gameplay's random numbers. */
export function seeded(seed: number): Rand {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const CARD = {
  cream: '#fff0d8', coral: '#f58a78', lemon: '#ffd966', mint: '#7fd6b4', sky: '#7fb8ea', pink: '#f39ac6', orange: '#f5a45c',
  violet: '#a78be0', plum: '#6a4a9c', brown: '#8a5a56', leaf: '#5fb58a', pine: '#3f8f86', night: '#2a1a56', brass: '#e0ae5c', grey: '#a8a4c8',
};
const SHADE = '#1c0c40';
export const disc = (x: number, y: number, r: number, ry = r) => {
  const p = new Path2D();
  p.ellipse(x, y, r, ry, 0, 0, TAU);
  return p;
};
export const box = (x: number, y: number, w: number, h: number, r = 0) => {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
};
/** Upper half of a disc, or the lower half when `down`. */
export const dome = (x: number, y: number, r: number, down = false, ry = r) => {
  const p = new Path2D();
  p.ellipse(x, y, r, ry, 0, down ? 0 : Math.PI, down ? Math.PI : TAU);
  p.closePath();
  return p;
};
export const cog = (r: number, n: number, tooth = r * 0.16) => {
  const p = new Path2D();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, w = Math.PI / n;
    for (const [d, q] of [[-0.62, r], [-0.42, r + tooth], [0.42, r + tooth], [0.62, r]]) p.lineTo(Math.cos(a + d * w) * q, Math.sin(a + d * w) * q);
  }
  p.closePath();
  return p;
};
export const petals = (n: number, r: number, size = 0.55) => {
  const p = new Path2D();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, x = Math.cos(a) * r * 0.6, y = Math.sin(a) * r * 0.6;
    p.moveTo(x + r * size, y);
    p.arc(x, y, r * size, 0, TAU);
  }
  return p;
};
export const puffs = (s: number) => {
  const p = new Path2D();
  for (const [x, y, r] of [[-52, 4, 20], [-24, -9, 28], [12, -14, 34], [46, 2, 22]]) {
    p.moveTo((x + r) * s, y * s);
    p.arc(x * s, y * s, r * s, 0, TAU);
  }
  p.rect(-56 * s, 2 * s, 106 * s, 22 * s);
  return p;
};

/** A pair of scissors: draws paper onto one canvas, at one distance. */
export class Cut {
  /** `haze` and `far` fade things toward the air colour; `k` is canvas pixels per unit. */
  constructor(readonly g: G, readonly k: number, public r: Rand, private loop = 0, public haze = '#000000', public far = 0, private lamps: G | null = null) {}
  /** Work put off, so a big picture can be drawn a little at a time. */
  private jobs: (() => void)[] | null = null;
  /** Areas of the previous, current and next tile, for the sideways stages. */
  zones: [number, number, number] = [0, 0, 0];
  /** Collects everything `draw` would do as separate jobs. */
  plan(draw: () => void) {
    this.jobs = [];
    draw();
    const jobs = this.jobs;
    this.jobs = null;
    return jobs;
  }
  do(fn: () => void) {
    if (this.jobs) this.jobs.push(fn);
    else fn();
  }
  /** Has any lamp been lit on this sheet? Tells the engine whether it needs drawing at all. */
  lit = false;
  /** Light on the lamp sheet, which fades in as evening comes. */
  glow(x: number, y: number, r: number, col = CARD.lemon, a = 0.5) {
    const { g, lamps } = this;
    if (!lamps) return;
    this.lit = true;
    const m = g.getTransform(), q = lamps.canvas.width / g.canvas.width;
    lamps.setTransform(m.a * q, m.b * q, m.c * q, m.d * q, m.e * q, m.f * q);
    // Light keeps most of its colour, even from something that stands well back.
    const c = this.ink(col, 0.35), l = lamps.createRadialGradient(x, y, 0, x, y, r);
    l.addColorStop(0, `${c}${Math.round(a * 255).toString(16).padStart(2, '0')}`);
    l.addColorStop(1, `${c}00`);
    lamps.fillStyle = l;
    lamps.fillRect(x - r, y - r, r * 2, r * 2);
  }
  /** Something that lights itself, like a screen: `fn` paints it again on the lamp sheet, so night can't dull it. */
  own(fn: (c: Cut) => void) {
    const { g, lamps } = this;
    fn(this);
    if (!lamps) return;
    this.lit = true;
    const m = g.getTransform(), q = lamps.canvas.width / g.canvas.width;
    lamps.setTransform(m.a * q, m.b * q, m.c * q, m.d * q, m.e * q, m.f * q);
    fn(new Cut(lamps, this.k * q, this.r, this.loop, this.haze, this.far * 0.6));
  }
  /** A window: dull by day, lit in the evening. */
  pane(x: number, y: number, w: number, h: number, r = 1, on = true) {
    this.dab(box(x, y, w, h, r), on ? CARD.lemon : CARD.night, 0.95);
    if (!on) return;
    this.glow(x + w / 2, y + h / 2, Math.max(w, h) * 2.1, '#ffb850', 0.38);
    if (!this.lamps) return;
    this.lamps.fillStyle = '#ffe9a0';
    this.lamps.fillRect(x, y, w, h);
  }
  /** Later loops turn the colours, away from the reds that enemy fire owns. */
  ink(col: string, k = 1) {
    const c = this.far ? mix(col, this.haze, this.far * k) : col;
    return this.loop ? shift(c, this.loop * -32, 1 + Math.min(this.loop, 4) * 0.08) : c;
  }
  pick<T>(...of: T[]): T {
    return of[(this.r() * of.length) | 0];
  }
  num(lo: number, hi: number) {
    return lo + this.r() * (hi - lo);
  }
  at(x: number, y: number, s: number, fn: () => void, rot = 0) {
    this.g.save();
    this.g.translate(x, y);
    if (rot) this.g.rotate(rot);
    this.g.scale(s, s);
    fn();
    this.g.restore();
  }
  /** One piece of card. `half` darkens everything right of that x. */
  put(p: Path2D, col: string, half?: number, lift = 1, edge = true) {
    const { g, k } = this;
    g.save();
    if (lift) {
      g.shadowColor = `rgba(14,5,40,${0.5 * (1 - this.far * 0.7)})`;
      g.shadowBlur = 11 * k * lift;
      g.shadowOffsetX = 2 * k * lift;
      g.shadowOffsetY = 6 * k * lift;
    }
    g.fillStyle = this.ink(col);
    g.fill(p);
    g.restore();
    if (half !== undefined) {
      g.save();
      g.clip(p);
      g.fillStyle = `rgba(28,10,64,${0.2 * (1 - this.far * 0.7)})`;
      g.fillRect(half, -2000, 2000, 4000);
      g.restore();
    }
    if (!edge) return;
    g.strokeStyle = `rgba(255,255,255,${0.26 * (1 - this.far)})`;
    g.lineWidth = 1.2;
    g.stroke(p);
  }
  /** Printed on: no shadow and no edge. */
  dab(p: Path2D, col: string, a = 1) {
    this.g.globalAlpha = a;
    this.g.fillStyle = this.ink(col);
    this.g.fill(p);
    this.g.globalAlpha = 1;
  }
  line(p: Path2D, col: string, w: number, a = 1, dash: number[] = []) {
    const { g } = this;
    g.globalAlpha = a;
    g.setLineDash(dash);
    g.strokeStyle = this.ink(col);
    g.lineWidth = w;
    g.stroke(p);
    g.setLineDash([]);
    g.globalAlpha = 1;
  }
  bulb(x: number, y: number, r: number, col = CARD.lemon) {
    this.dab(disc(x, y, r * 2.6), col, 0.22);
    this.dab(disc(x, y, r), mix(col, '#ffffff', 0.35));
    this.glow(x, y, r * 5.5, col, 0.55);
    this.glow(x, y, r * 1.6, '#fff6d0', 0.9);
  }
  /** Seen from above: the same outline stacked `up` units high, with the cast shadow that proves it. */
  stand(p: Path2D, up: number, col: string, half?: number) {
    const { g } = this, side = this.ink(mix(col, SHADE, 0.45));
    g.save();
    g.translate(up * 0.55 + 3, up * 0.4 + 5);
    g.fillStyle = `rgba(14,5,40,${0.34 * (1 - this.far * 0.7)})`;
    g.fill(p);
    g.restore();
    g.fillStyle = side;
    for (let s = 0; s < up; s += 1.5) {
      g.save();
      g.translate(0, -s);
      g.fill(p);
      g.restore();
    }
    g.save();
    g.translate(0, -up);
    this.put(p, col, half, 0);
    g.restore();
  }
}

// --- things seen from the side ----------------------------------------------------
export function tree(c: Cut, x: number, y: number, s: number, col: string) {
  c.at(x, y, s, () => {
    c.put(poly(-4, 0, 4, 0, 3, -28, -3, -28), CARD.brown);
    for (let k = 0; k < 3; k++) c.put(poly(-29 + k * 6, -20 - k * 20, 29 - k * 6, -20 - k * 20, 0, -60 - k * 20), mix(col, '#ffffff', k * 0.08), 3);
  });
}
export function tent(c: Cut, x: number, y: number, s: number, a: string, b: string) {
  c.at(x, y, s, () => {
    for (let i = 0; i < 6; i++) c.put(poly(-66 + i * 22, 0, -44 + i * 22, 0, -36 + i * 18, -70, -54 + i * 18, -70), i % 2 ? b : a, undefined, 0.5);
    c.put(poly(-15, 0, 15, 0, 0, -50), CARD.night);
    for (let i = 0; i < 6; i++) c.put(poly(-62 + i * 20.6, -70, -41 + i * 20.6, -70, 0, -128), i % 2 ? b : a, undefined, 0.5);
    for (let i = 0; i < 6; i++) c.put(dome(-51 + i * 20.6, -70, 10.3, true), i % 2 ? a : b, undefined, 0.5);
    c.put(poly(0, -126, 0, -152, 24, -143, 0, -134), CARD.lemon);
    for (let i = 0; i < 7; i++) c.bulb(-62 + i * 20.6, -56, 2.2);
  });
}
/** Bunting between two points, sagging by `sag`. */
export function bunting(c: Cut, x0: number, x1: number, y: number, sag: number, cols: string[]) {
  const n = Math.round((x1 - x0) / 25), yy = (x: number) => y + sag * (1 - (((x - x0) / (x1 - x0)) * 2 - 1) ** 2), p = new Path2D();
  for (let x = x0; x <= x1; x += 6) p.lineTo(x, yy(x));
  c.line(p, CARD.cream, 2, 0.8);
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + 0.5) * (x1 - x0)) / n;
    c.at(x, yy(x), 1, () => c.put(poly(-9, 0, 9, 0, 0, 19), cols[i % cols.length], 0, 0.5));
  }
}
export function lamp(c: Cut, x: number, y: number, tall = 112) {
  c.at(x, y, 1, () => {
    c.dab(poly(-6, -tall, 6, -tall, 46, 0, -46, 0), CARD.lemon, 0.13);
    c.put(poly(-3, 0, 3, 0, 2, -tall, -2, -tall), CARD.violet);
    c.put(box(-7, -8, 14, 8, 2), CARD.violet);
    c.bulb(0, -tall - 7, 8);
  });
}
/** A little paper person, for crowds. */
export function peg(c: Cut, x: number, y: number, h: number) {
  c.at(x, y, 1, () => {
    c.put(poly(-7, 0, 7, 0, 5, -h, -5, -h), c.pick(CARD.violet, CARD.pink, CARD.sky, CARD.orange, CARD.mint), 0, 0.5);
    c.put(disc(0, -h - 6, 6), c.pick(CARD.cream, '#f0c09a', '#b87a5a'), undefined, 0.5);
    c.dab(dome(0, -h - 7, 6.5), c.pick(CARD.coral, CARD.lemon, CARD.night, CARD.leaf));
  });
}
/** A cut-out dangling on a thread from the top of the stage. */
export function hung(c: Cut, x: number, len: number, fn: () => void) {
  c.dab(box(x - 0.8, -10, 1.6, len + 10), CARD.cream, 0.55);
  c.at(x, len, 1, fn);
}

// --- things seen from above ---------------------------------------------------------
export function bush(c: Cut, x: number, y: number, r: number, col: string) {
  c.at(x, y, 1, () => {
    c.stand(petals(7, r), r * 0.45, col);
    c.at(0, -r * 0.45, 1, () => {
      c.put(petals(6, r * 0.66), mix(col, '#ffffff', 0.12), undefined, 0.6);
      c.put(petals(5, r * 0.34), mix(col, '#ffffff', 0.26), undefined, 0.5);
    });
  });
}
export function flower(c: Cut, x: number, y: number, r: number, col: string) {
  c.at(x, y, 1, () => {
    c.put(petals(5, r), col, undefined, 0.5);
    c.dab(disc(0, 0, r * 0.32), CARD.lemon);
  }, c.r() * 3);
}
/** A pitched-roof house: two slopes, a chimney and a row of lit windows. */
export function house(c: Cut, x: number, y: number, w: number, d: number, up: number, wall: string, roof: string) {
  c.at(x, y, 1, () => {
    c.stand(box(-w / 2, -d / 2, w, d, 2), up, wall);
    const n = Math.floor(w / 15), door = n >> 1;
    for (let i = 0; i < n; i++) {
      const at = -w / 2 + 6 + i * 15;
      if (i === door) c.dab(box(at - 1, d / 2 - up * 0.8, 9, up * 0.8, 2), mix(roof, SHADE, 0.35));
      else c.pane(at, d / 2 - up * 0.72, 7, up * 0.42, 1, i % 3 !== 1);
    }
    c.at(0, -up, 1, () => {
      const e = 5;
      c.put(poly(-w / 2 - e, 0, w / 2 + e, 0, w / 2 + e, d / 2 + e, -w / 2 - e, d / 2 + e), roof);
      c.put(poly(-w / 2 - e, -d / 2 - e, w / 2 + e, -d / 2 - e, w / 2 + e, 0, -w / 2 - e, 0), mix(roof, '#ffffff', 0.2), undefined, 0);
      for (let i = 1; i < 4; i++) {
        c.dab(box(-w / 2 - e, (i * d) / 7, w + e * 2, 1.4), SHADE, 0.16);
        for (let q = (i % 2) * 5; q < w + e * 2; q += 10) c.dab(box(-w / 2 - e + q, ((i - 1) * d) / 7 + 1, 1.2, d / 7), SHADE, 0.13);
      }
      c.dab(box(-w / 2 - e, -1.5, w + e * 2, 3, 1), '#ffffff', 0.28);
      if (w > 57) c.at(-w * 0.2, d * 0.24, 1, () => { c.put(box(-7, -7, 14, 12, 2), wall, undefined, 0.5); c.pane(-4, -4, 8, 7); });
      c.at(w * 0.24, -d * 0.18, 1, () => c.stand(box(-5, -5, 10, 10, 1), 10, CARD.cream));
    });
  });
}
/** A child's block with something printed on its lid. */
export function block(c: Cut, x: number, y: number, s: number, up: number, col: string, mark = 0) {
  c.at(x, y, 1, () => {
    c.stand(box(-s / 2, -s / 2, s, s, 3), up, col);
    c.at(0, -up, 1, () => {
      c.dab(box(-s * 0.37, -s * 0.37, s * 0.74, s * 0.74, 2), '#ffffff', 0.32);
      c.put(mark > 5 ? reg(5, s * 0.3, 0, 0.5) : mark > 4 ? disc(0, 0, s * 0.24) : reg(3 + (mark % 3), s * 0.28), mix(col, SHADE, 0.4), undefined, 0);
    });
  });
}

/** Paper steps, seen from above: planks across a walkway. */
export function deck(c: Cut, x: number, y: number, w: number, h: number, up = 8, col = '#c98a6a') {
  c.at(x, y, 1, () => {
    c.stand(box(-w / 2, -h / 2, w, h, 2), up, col);
    const long = w > h, n = Math.floor((long ? w : h) / 11);
    for (let i = 1; i < n; i++) c.dab(long ? box(-w / 2 + (i * w) / n, -h / 2 - up, 1.6, h) : box(-w / 2, -h / 2 - up + (i * h) / n, w, 1.6), SHADE, 0.22);
    for (const s of [-1, 1]) for (let i = 0; i <= 3; i++) c.at(long ? (i / 3 - 0.5) * (w - 8) : s * (w / 2 - 3), long ? s * (h / 2 - 3) : (i / 3 - 0.5) * (h - 8), 1, () => c.stand(disc(0, 0, 3.4), up + 7, CARD.cream));
  });
}
/** A gateway over the road where one area ends and the next begins. */
export function arch(c: Cut, x: number, y: number, w: number, a: string, b: string) {
  c.at(x, y, 1, () => {
    for (const s of [-1, 1]) c.at((s * w) / 2, 0, 1, () => { c.stand(box(-12, -12, 24, 24, 4), 40, a); c.at(0, -40, 1, () => c.stand(disc(0, 0, 8), 7, b)); });
    c.at(0, -40, 1, () => {
      c.stand(box(-w / 2 - 4, -7, w + 8, 14, 5), 9, b);
      for (let i = 0; i < Math.floor(w / 17); i++) c.bulb(-w / 2 + 14 + i * 17, -9, 3, i % 2 ? CARD.lemon : CARD.cream);
    });
  });
}
/** A flat round lily pad, notch and all. */
export function pad(c: Cut, x: number, y: number, r: number, col: string, bloom = '') {
  c.at(x, y, 1, () => {
    const p = new Path2D();
    p.moveTo(0, 0);
    p.arc(0, 0, r, 0.35, TAU - 0.2);
    p.closePath();
    c.put(p, col, undefined, 0.6);
    for (let i = 1; i < 6; i++) c.line(poly(0, 0, Math.cos(i * 1.02) * r * 0.8, Math.sin(i * 1.02) * r * 0.8), '#ffffff', 1.4, 0.25);
    if (bloom) { c.put(petals(7, r * 0.5), bloom, undefined, 0.6); c.put(petals(5, r * 0.28), CARD.cream, undefined, 0.4); }
  }, c.r() * 6);
}
