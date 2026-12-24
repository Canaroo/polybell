import { TUNING } from './config';
import { turning } from './course';
import { clamp, mix, poly, type G } from './draw';
import { cartridge } from './cartridge';
import { festival } from './festival';
import { LANDS as HOMELANDS, SECTION, Plot, type Prop } from './lands';
import { NEWLANDS } from './newlands';
import { storybook } from './storybook';
import { Crouton } from './crouton';
import { Cut, puffs, seeded } from './paper';
import { losangeles } from './losangeles';
import { TURNS, drawMotes } from './nightfall';
import { newyork } from './newyork';
import { paso } from './paso';
import { SETS as THEATRES, TILE, type Live } from './sets';

const SETS: typeof THEATRES = { ...THEATRES, 10: paso, 11: newyork, 13: losangeles, 14: cartridge, 17: storybook, 18: festival };
const LANDS: typeof HOMELANDS = { ...HOMELANDS, ...NEWLANDS };
const W = 600;
const STRIP = 360;
/** Spare width either side, so a shaken screen never shows an edge. */
const SPARE = 12;
/** The lamp sheets are all soft edges, so a third of the detail will do. */
const LAMP = 0.34;
/** How much of a frame, in milliseconds, may go on drawing scenery that is still out of sight. */
const BUDGET = 1.6;
/** Where along a stage the second and third area begin (0 = start, 1 = boss). */
const AREAS = [0.34, 0.7];
/** Seconds before a sheet's light is brought up to date. It drifts so slowly that the steps can't be seen. */
const RETONE = 3;

/** Where along a stage (0-1) the mid-boss waits, near enough: a flight that starts beyond it starts in the second half. */
const HALF = 0.5;
/** How long the turn takes to cross the screen, in seconds. */
const SWEEP = 2.8;
/** Width of the strip its torn edge keeps to. */
const BAND = 96;

/** The light over a stage: a wash of `tint`, and how brightly lamps burn (0-1). */
export interface Mood { tint: string; wash: number; lamps: number; sky?: string[] }

function canvas(w: number, h: number, k: number, solid = false): [HTMLCanvasElement, G] {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * k);
  c.height = Math.ceil(h * k);
  const g = c.getContext('2d', { alpha: !solid })!;
  g.scale(k, k);
  g.lineJoin = g.lineCap = 'round';
  return [c, g];
}
const pigeon = (wing: string): Pick<Live, 'reach' | 'draw'> => ({
  reach: 22,
  draw(c) {
    c.put(poly(6, -2, 20, 2, 18, 6, 6, 6), '#6f7488', undefined, 0.3);
    c.put(new Path2D('M-9-5C-6-10 10-6 12 2C10 9-6 10-10 2Z'), '#8c92a8', undefined, 0.4);
    c.put(new Path2D('M-9-13a5 5 0 1 0 0.1 0Z'), '#6f7f8c', undefined, 0.3);
    c.dab(poly(-14, -9, -18, -7, -14, -6), '#e0a868');
    c.put(new Path2D(wing), '#aab0c4', undefined, 0.3);
    if (wing.startsWith('M-4-2')) for (const x of [-2, 3]) c.line(poly(x, 7, x, 12), '#d8907c', 1.6);
  },
});
const PECK = pigeon('M-4-2C2-6 10-2 14 4L2 5Z'), FLAP = pigeon('M-4-3C-4-14 4-20 12-20L9-2Z'), GLIDE = pigeon('M-4 1C0 12 8 16 15 14L9 0Z');
/** A stretch of scenery, finished job by job. */
interface Sheet { cut: Cut; img: HTMLCanvasElement; lamps: HTMLCanvasElement; jobs: (() => void)[]; next: number;
  /** The finished picture in the light of each half, and when that light was laid on. */
  show: (HTMLCanvasElement | undefined)[]; toned: number[] }
const finish = (s: Sheet) => {
  while (s.next < s.jobs.length) s.jobs[s.next++]();
  if (s.jobs.length) s.jobs = [];
  s.next = 0;
};

let grain: HTMLCanvasElement | null = null;
/** Paper fibres, printed over every sheet. */
function fibre(g: G) {
  if (!grain) {
    const r = seeded(5), [c, q] = canvas(160, 160, 1);
    for (let i = 0; i < 900; i++) {
      q.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(20,8,50,0.09)';
      q.fillRect(r() * 160, r() * 160, 1 + r() * 3, 1);
    }
    grain = c;
  }
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = g.createPattern(grain, 'repeat')!;
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.restore();
}

/**
 * The paper diorama behind the fight. Stages that fly up the screen look down
 * on a model landscape; sideways stages look into a toy theatre with several
 * layers of flats. A stage passes through three areas on the way to its boss.
 * Sheets are drawn once, a little ahead of time and at the exact size of the
 * screen's pixels; after that they are only copied.
 */
export class Scenery {
  private look = 0;
  private loop = 0;
  private side = false;
  /** Canvas pixels per unit the pictures were made for (0 = not made yet), and the screen height. */
  private baked = 0;
  private tall = 0;
  /** Sun or moon, one for each half. */
  private heaven: (HTMLCanvasElement | null)[] = [null, null];
  /** Sky, sun and light flattened into one picture, and the moment it was made. The sun is slow, so once a second is plenty. */
  private sky: (HTMLCanvasElement | null)[] = [null, null];
  private skyAt = [-9, -9];
  private strips = new Map<number, Sheet>();
  private sections = new Map<number, { props: Prop[]; live: Live[] }>();
  private tiles: Map<string, Sheet>[] = [];
  private actors = new Map<object, HTMLCanvasElement>();
  private toned = [new Map<HTMLCanvasElement, { img: HTMLCanvasElement; at: number }>(), new Map<HTMLCanvasElement, { img: HTMLCanvasElement; at: number }>()];
  /** Which half is being painted: 0 before the mid-boss, 1 after. */
  private half = 0;
  /** How far the turn has crossed the screen: 0 not begun, 1 done. */
  private turned = 0;
  /** The mid-boss is beaten; the second half's pictures are being got ready, a few a frame. */
  private due = false;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');
  /** Set once a frame has brought one sheet's light up to date: the rest wait their turn. */
  private busy = false;
  private clouds: { img: HTMLCanvasElement; x: number; y: number; s: number }[] = [];
  private travel = 0;
  /** Distance to the boss. */
  private far = 11000;
  private drift = 0;
  private time = 0;

  /** The cat, and where on the ground she is when seen from above. */
  private readonly crouton = new Crouton();
  private haunts = new Map<number, [number, number]>();
  /** Is she near this point? Says where, the first time she notices. */
  greet(x: number, y: number) {
    return this.crouton.greet(x, y, this.time, this.side ? 150 : 105);
  }
  private drawCat(g: G, k: number, m: Mood, where: (i: number) => [number, number] | null) {
    this.crouton.draw(g, this.look, this.time, where, (as) => this.shaded(this.actor(as, k), { ...m, wash: m.wash * 0.75 }));
  }

  bake(look: number, loop: number, side: boolean) {
    this.crouton.reset();
    this.haunts.clear();
    this.look = look;
    this.loop = turning(look, loop);
    this.side = side;
    this.baked = 0;
    this.travel = 0;
    this.far = 11000;
    this.turned = 0;
    this.due = false;
  }
  /** How far it is to the boss, and where along the way (0-1) this flight begins. */
  route(far: number, from: number) {
    this.far = far;
    this.travel = from * far;
    this.turned = from > 0.3 ? 1 : 0;
    this.due = false;
    this.baked = 0;
  }
  /** The mid-boss is down: day becomes night, or whatever this stage has instead. */
  nightfall() {
    if (!this.turned) this.due = true;
  }
  get second() {
    return this.due || this.turned > 0;
  }
  private zone(at: number) {
    const f = at / this.far, [a, b] = (this.side && SETS[this.look].areas) || AREAS;
    return f < a ? 0 : f < b ? 1 : 2;
  }
  /** Drops every picture if the stage or the screen has changed. */
  private ready(g: G, H: number) {
    const k = g.getTransform().a;
    if (k === this.baked && H === this.tall) return k;
    this.baked = k;
    this.tall = H;
    this.strips.clear();
    this.sections.clear();
    this.actors.clear();
    for (const t of this.toned) t.clear();
    this.heaven = [null, null];
    this.sky = [null, null];
    this.tear = null;
    this.tiles = this.side ? SETS[this.look].layers.map(() => new Map()) : [];
    const r = seeded(this.look * 97 + 11), mist = this.side ? SETS[this.look].cloud : LANDS[this.look].cloud;
    this.clouds = Array.from({ length: mist ? 6 : 0 }, (_, i) => {
      const s = 0.55 + r() * 0.6, [img, g] = canvas(190, 110, k), c = new Cut(g, k, r, this.loop);
      c.at(95, 50, s, () => c.put(puffs(1), mist, undefined, 1, false));
      return { img, x: r(), y: (i / 6) * 1700, s };
    });
    return k;
  }
  private sheet(w: number, h: number, k: number, r: () => number, haze?: string, far?: number, solid = false): [Sheet, Cut] {
    const [img, g] = canvas(w, h, k, solid), [lamps, l] = canvas(w, h, k * LAMP);
    const cut = new Cut(g, k, r, this.loop, haze, far, l);
    return [{ cut, img, lamps, jobs: [], next: 0, show: [], toned: [0, 0] }, cut];
  }
  private actor(live: Pick<Live, 'reach' | 'draw'>, k: number, haze?: string, far?: number) {
    let img = this.actors.get(live);
    if (!img) {
      const [made, g] = canvas(live.reach * 2, live.reach * 2, k);
      g.translate(live.reach, live.reach);
      live.draw(new Cut(g, k, seeded(live.reach), this.loop, haze, far));
      this.actors.set(live, (img = made));
    }
    return img;
  }
  private act(g: G, live: Live, img: HTMLCanvasElement, x: number, y: number) {
    g.save();
    g.translate(x, y);
    live.move(g, this.time);
    g.drawImage(img, -live.reach, -live.reach, live.reach * 2, live.reach * 2);
    g.restore();
  }
  /** How far the scenery stands back: see `calm` in `config.ts`. */
  private calm(k = 1) {
    const { up, side, busy } = TUNING.calm;
    return (this.side ? side : busy[this.look] ?? up) * k;
  }
  /** Spends the rest of its allowance on sheets that aren't on screen yet. */
  private work(sheets: Iterable<Sheet>) {
    const end = performance.now() + BUDGET;
    for (const s of sheets) {
      while (s.next < s.jobs.length) {
        if (performance.now() > end) return;
        s.jobs[s.next++]();
      }
    }
  }

  // --- the light -----------------------------------------------------------------
  /** The light of the half being painted, always on the move. */
  private mood(): Mood {
    const { first, then } = TURNS[this.look], f = clamp(this.travel / this.far, 0, 1);
    const [a, b] = this.half ? then : first, k = this.half ? clamp((f - HALF) / 0.45, 0, 1) : clamp((f - 0.08) / 0.36, 0, 1);
    return { tint: mix(a.tint, b.tint, k), wash: a.wash + (b.wash - a.wash) * k, lamps: a.lamps + (b.lamps - a.lamps) * k, sky: a.sky?.map((c, i) => mix(c, b.sky![i], k)) };
  }
  /**
   * Paints the scenery in the light of whichever half it is. While one turns
   * into the other, the new one is laid over the old like a sheet of paper with
   * a torn edge, drawn across from where the flight is heading.
   */
  private halves(g: G, H: number, paint: (g: G, m: Mood) => void, top = -SPARE) {
    this.half = this.turned >= 1 ? 1 : 0;
    if (!(this.turned > 0 && this.turned < 1)) return paint(g, this.mood());
    // Each half is painted only where it shows; just the strip along the tear needs both.
    const k = this.baked, t = this.turned, long = (this.side ? H : W) + SPARE * 2, wide = this.side ? W : H;
    const near = Math.round((-SPARE - BAND + (wide + SPARE * 2 + BAND) * t * t * (3 - 2 * t)) * k) / k, { mask, edge, strip } = (this.tear ??= this.bakeTear(long, k));
    const within = (a: number, b: number, m: Mood) => {
      this.shown = this.side ? [W - b, W - a] : [a, b];
      g.save();
      g.beginPath();
      if (this.side) g.rect(W - b, top, b - a, H + SPARE - top);
      else g.rect(-SPARE, a, long, b - a);
      g.clip();
      paint(g, m);
      g.restore();
    };
    within(near - 2, wide + SPARE, this.mood());
    this.half = 1;
    const m = this.mood(), q = strip.getContext('2d')!, x = this.side ? W - near - BAND : -SPARE, y = this.side ? top : near, w = this.side ? BAND : long, h = this.side ? H + SPARE - top : BAND;
    this.shown = this.side ? [x, x + BAND] : [y, y + BAND];
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.globalCompositeOperation = 'source-over';
    // Only as much of the strip as is asked for: `sy` pixels are left alone at its top.
    const sy = this.side ? Math.round((top + SPARE) * k) : 0, sw = strip.width, sh = strip.height - sy;
    q.clearRect(0, sy, sw, sh);
    q.setTransform(k, 0, 0, k, -x * k, sy - y * k);
    q.beginPath();
    q.rect(x, y, w, h);
    q.save();
    q.clip();
    paint(q, m);
    q.restore();
    q.globalCompositeOperation = 'destination-in';
    q.drawImage(mask, 0, sy, sw, sh, x, y, w, h);
    g.drawImage(strip, 0, sy, sw, sh, x, y, w, h);
    if (near > -SPARE) within(-SPARE, near + 1, m);
    this.shown = [-1e4, 1e4];
    g.drawImage(edge, 0, sy, sw, sh, x, y, w, h);
  }
  /** The stretch of the screen being painted, along the way it is flown: nothing outside it needs drawing. */
  private shown = [-1e4, 1e4];
  private seen(at: number, reach: number) {
    return at + reach > this.shown[0] && at - reach < this.shown[1];
  }
  /** The torn edge: what of the strip has turned, and the cut paper with its shadow. Drawn once, then only moved along. */
  private tear: { mask: HTMLCanvasElement; edge: HTMLCanvasElement; strip: HTMLCanvasElement } | null = null;
  private bakeTear(long: number, k: number) {
    const [w, h] = this.side ? [BAND, long] : [long, BAND], [mask, g] = canvas(w, h, k), [edge, q] = canvas(w, h, k), [strip] = canvas(w, h, k), p = new Path2D();
    const to = (d: number, u: number) => (this.side ? p.lineTo(BAND - d, u) : p.lineTo(u, d));
    to(-60, -60);
    for (let i = 0, u = -40; u < long + 60; i++, u += 26) to(36 + Math.sin(u * 0.013 + 1) * 22 + ((i * 37) % 11) * 1.7, u);
    to(-60, long + 60);
    p.closePath();
    g.fill(p);
    for (const [lw, col] of [[26, 'rgba(10,4,34,0.1)'], [16, 'rgba(10,4,34,0.12)'], [9, 'rgba(10,4,34,0.16)']] as const) {
      q.strokeStyle = col;
      q.lineWidth = lw;
      q.stroke(p);
    }
    // The shadow falls only on what is still to turn.
    q.globalCompositeOperation = 'destination-out';
    q.fill(p);
    q.globalCompositeOperation = 'source-over';
    q.strokeStyle = 'rgba(255,240,216,0.9)';
    q.lineWidth = 4;
    q.stroke(p);
    return { mask, edge, strip };
  }
  /** Lays the second half's light on the sheets in view, one a frame, so that the turn itself never stutters. */
  private prepare(H: number, k: number, sheets: Iterable<Sheet>, y: (s: Sheet) => number, front: (s: Sheet) => boolean) {
    if (!this.due) return;
    this.half = 1;
    const m = this.mood();
    let waiting = false;
    if (this.side && !this.sky[1]) {
      this.paintSky(H, k, m);
      waiting = true;
    } else for (const s of sheets) {
      if (s.show[1] || s.next < s.jobs.length) continue;
      this.lit(s, m, k, y(s), front(s));
      waiting = true;
      break;
    }
    this.half = 0;
    if (waiting) return;
    this.due = false;
    this.turned = this.still.matches ? 1 : 0.001;
  }

  /** One wash over everything paper: strongest where the fighting is, lighter at the edges. */
  private veil(g: G, m: Mood, H: number) {
    g.fillStyle = this.wash(g, m, H);
    g.fillRect(-SPARE, -SPARE, W + SPARE * 2, H + SPARE * 2);
  }
  /**
   * A sheet with the lamps and the wash already on it, `y` down the screen.
   * Copying one finished picture is far cheaper than laying light over the
   * whole screen every frame. `clear` leaves the wash off, for the front row.
   */
  private lit(s: Sheet, m: Mood, k: number, y: number, clear = false) {
    finish(s);
    const v = this.half, stale = Math.abs(this.time - s.toned[v]) > RETONE, have = s.show[v];
    if (have && (!stale || this.busy)) return have;
    if (have) this.busy = true;
    const { width, height } = s.img;
    const show = (s.show[v] ??= Object.assign(document.createElement('canvas'), { width, height }));
    s.toned[v] = this.time;
    const g = show.getContext('2d', { alpha: this.side })!, w = width / k, h = height / k;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, w, h);
    g.drawImage(s.img, 0, 0, w, h);
    const wash = () => {
      // The front row stays clear by day, and only half goes into the dark with the rest.
      if (clear && !this.half) return;
      g.save();
      if (clear) g.globalAlpha = 0.6;
      g.globalCompositeOperation = 'source-atop';
      if (this.side) g.translate(0, -y);
      else g.translate(SPARE, 0);
      g.fillStyle = this.wash(g, m, this.tall);
      g.fillRect(this.side ? 0 : -SPARE, this.side ? y : 0, w, h);
      g.restore();
    };
    // Lamps shine through the evening from above; in most theatres it settles over them too, until the second half.
    const over = this.side && !SETS[this.look].bright && !this.half;
    if (!over) wash();
    if (m.lamps > 0.02 && s.cut.lit) {
      g.globalAlpha = m.lamps;
      g.drawImage(s.lamps, 0, 0, w, h);
      g.globalAlpha = 1;
    }
    if (over) wash();
    return show;
  }
  /** The same wash over a moving toy. */
  private shaded(img: HTMLCanvasElement, m: Mood) {
    let t = this.toned[this.half].get(img);
    if (!t || Math.abs(this.time - t.at) > RETONE * 4) {
      const { width, height } = img;
      t ??= { img: Object.assign(document.createElement('canvas'), { width, height }), at: 0 };
      t.at = this.time;
      const g = t.img.getContext('2d')!;
      g.globalCompositeOperation = 'copy';
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.globalAlpha = clamp(m.wash * (this.side ? 1 : 0.9), 0, 1);
      g.fillStyle = new Cut(g, 1, Math.random, this.loop).ink(m.tint);
      g.fillRect(0, 0, width, height);
      g.globalAlpha = 1;
      this.toned[this.half].set(img, t);
    }
    return t.img;
  }
  private wash(g: G, m: Mood, H: number) {
    const l = this.side ? g.createLinearGradient(0, 0, 0, H) : g.createLinearGradient(0, 0, W, 0);
    const c = new Cut(g, 1, Math.random, this.loop).ink(m.tint);
    const at = (p: number, a: number) => l.addColorStop(p, `${c}${Math.round(clamp(a, 0, 1) * 255).toString(16).padStart(2, '0')}`);
    if (this.side) { at(0, m.wash * 0.85); at(0.2, m.wash * 1.1); at(0.62, m.wash * 1.1); at(0.85, m.wash * 0.6); at(1, m.wash * 0.75); }
    else { at(0, m.wash * 0.62); at(0.3, m.wash * 1.15); at(0.7, m.wash * 1.15); at(1, m.wash * 0.62); }
    return l;
  }

  /** Somebody barged in from the right: every pigeon on the street takes off. */
  startle() {
    if (this.look === 11 && this.time - this.scared > 6) this.scared = this.time;
  }
  private scared = -9;
  /** New York's pigeons: pecking about on the kerb until something bursts in, then back again. */
  private pigeons(g: G, floor: number, k: number) {
    const x0 = this.travel * 0.85, t = this.time - this.scared;
    for (let i = Math.floor(x0 / 150) - 1; i * 150 - x0 < W + 60; i++) {
      const late = ((i * 7) % 5) * 0.08, u = t - late, home = i * 150 + ((i * 53) % 90) - x0;
      // Away over the rooftops, then a glide back down.
      const f = u < 0 ? 0 : u < 2.2 ? u / 2.2 : u < 3.4 ? 1 : Math.max(0, 1 - (u - 3.4) / 1.8), up = f * f * (190 + ((i * 31) % 4) * 45);
      if (f >= 1) continue;
      const img = this.shaded(this.actor(f > 0 && Math.floor(this.time * 11 + i) % 2 ? FLAP : f > 0 ? GLIDE : PECK, k), this.mood());
      g.save();
      g.translate(home - f * (90 + ((i * 17) % 3) * 40), floor - 13 - up);
      g.rotate(f > 0 ? 0.25 * (u < 3 ? 1 : -1) : Math.max(0, Math.sin(this.time * 2.3 + i * 1.7) - 0.5) * -0.9);
      g.globalAlpha = Math.min(1, (1 - f) * 4);
      g.drawImage(img, -22, -22, 44, 44);
      g.restore();
    }
  }

  update(dt: number, speed: number) {
    this.time += dt;
    if (this.turned > 0 && this.turned < 1 && (this.turned = Math.min(1, this.turned + dt / SWEEP)) === 1) this.forget();
    // While the stage turns there is enough to paint: the light can wait.
    this.busy = this.turned > 0 && this.turned < 1;
    this.travel += speed * dt;
    this.drift = (this.drift + speed * TUNING.depth.wispSpeed * dt) % 1700;
  }

  /** Lets go of the first half's pictures once it is over. */
  private forget() {
    this.heaven[0] = this.sky[0] = null;
    this.toned[0].clear();
    for (const s of [...this.tiles.flatMap((t) => [...t.values()]), ...this.strips.values()]) s.show[0] = undefined;
  }

  // --- side views ------------------------------------------------------------------
  private bakeHeaven(k: number, H: number) {
    const set = SETS[this.look], rise = Math.abs(set.sink), [img, g] = canvas(W + SPARE * 2, H + SPARE * 2 + rise, k), own = this.half ? TURNS[this.look].heaven : undefined;
    g.translate(SPARE, SPARE + (set.sink > 0 ? rise : 0));
    (own ?? set.heaven)(new Cut(g, k, seeded(this.look * 97 + 11 + this.half), this.loop), H);
    return (this.heaven[this.half] = img);
  }
  /** Tile `n` of a layer, drawn afresh only when a different area begins. */
  private tile(i: number, n: number, k: number): Sheet {
    const l = SETS[this.look].layers[i], at = (m: number) => this.zone((m * TILE - 150) / l.speed);
    const zones: [number, number, number] = [at(n - 1), at(n), at(n + 1)], key = zones.join(''), have = this.tiles[i].get(key);
    if (have) return have;
    const [s, c] = this.sheet(TILE, l.h, k, seeded(this.look * 31 + i), l.haze, l.far + (1 - l.far) * this.calm());
    c.zones = zones;
    s.jobs = c.plan(() => l.draw(c));
    s.jobs.push(() => fibre(c.g));
    this.tiles[i].set(key, s);
    return s;
  }
  /** Everything behind the fight in a side view; `floor` is the ground line. */
  drawFar(g: G, floor: number, H: number, top: number) {
    const k = this.ready(g, H), set = SETS[this.look];
    this.top = top;
    this.halves(g, H, (g, m) => {
      const v = this.half;
      if (!this.sky[v] || (!this.busy && Math.abs(this.time - this.skyAt[v]) > 1)) this.paintSky(H, k, m);
      g.drawImage(this.sky[v]!, -SPARE, -SPARE, this.sky[v]!.width / k, this.sky[v]!.height / k);
      for (let i = 0; i < set.layers.length - 1; i++) this.drawLayer(g, i, floor, top, k, m);
      if (this.look === 11) this.pigeons(g, floor, k);
      this.drawCat(g, k, m, (i) => { const x = W + 120 + Crouton.at(i, this.far) - this.travel; return x > -120 && x < W + 120 ? [x, floor] : null; });
    });
    const motes = TURNS[this.look].motes;
    if (motes && this.turned > 0) drawMotes(g, motes, floor, this.time, this.turned);
    this.work(this.tiles.flatMap((t) => [...t.values()]));
  }
  private paintSky(H: number, k: number, m: Mood) {
    const v = this.half, set = SETS[this.look], w = W + SPARE * 2, h = H + SPARE * 2, sky = (this.sky[v] ??= document.createElement('canvas'));
    this.skyAt[v] = this.time;
    if (sky.width !== Math.ceil(w * k) || sky.height !== Math.ceil(h * k)) Object.assign(sky, { width: Math.ceil(w * k), height: Math.ceil(h * k) });
    const q = sky.getContext('2d', { alpha: false })!, fade = q.createLinearGradient(0, 0, 0, H), c = new Cut(q, k, Math.random, this.loop), heaven = this.heaven[v] ?? this.bakeHeaven(k, H);
    q.setTransform(k, 0, 0, k, SPARE * k, SPARE * k);
    m.sky!.forEach((col, i) => fade.addColorStop(i / (m.sky!.length - 1), c.ink(col)));
    q.fillStyle = fade;
    q.fillRect(-SPARE, -SPARE, w, h);
    // The sun goes down over the first half. Whatever replaces it stays put.
    const sunk = (v ? 0 : clamp(this.travel / this.far / HALF, 0, 1)) * set.sink, rise = set.sink > 0 ? set.sink : 0;
    q.drawImage(heaven, -SPARE, -SPARE - rise + sunk, heaven.width / k, heaven.height / k);
    this.veil(q, { ...m, wash: v ? m.wash * 0.35 : m.wash }, H);
  }
  drawFloor(g: G, floor: number, H: number) {
    const k = this.ready(g, H), layers = SETS[this.look].layers, front = layers.length - 1;
    this.halves(g, H, (g, m) => {
      g.fillStyle = new Cut(g, k, Math.random, this.loop).ink(SETS[this.look].soil);
      g.fillRect(-SPARE, floor + 1, W + SPARE * 2, H - floor + SPARE);
      this.drawLayer(g, front, floor, 0, k, m);
    }, Math.min(this.level(front, floor, 0, k), Math.round(floor * k) / k));
    const at = new Map(this.tiles.flatMap((t, i) => [...t.values()].map((s) => [s, i] as const)));
    this.prepare(H, k, at.keys(), (s) => this.level(at.get(s)!, floor, this.top, k), (s) => at.get(s) === front);
  }
  /** Where the top of a layer is on the screen. */
  private level(i: number, floor: number, top: number, k: number) {
    const l = SETS[this.look].layers[i];
    return Math.round(((l.top ? top : floor) + (l.top ? 0 : l.drop ?? 2 - l.h)) * k) / k;
  }
  private top = 0;
  private drawLayer(g: G, i: number, floor: number, top: number, k: number, m: Mood) {
    const l = SETS[this.look].layers[i], x = this.travel * l.speed, first = Math.floor((x - SPARE) / TILE), base = l.top ? top : floor;
    const y = this.level(i, floor, top, k), last = Math.floor((x + W + SPARE) / TILE);
    const front = i === SETS[this.look].layers.length - 1;
    // The next one along is started early, and pictures of areas gone by are let go.
    const keep = new Set<Sheet>([this.tile(i, last + 1, k)]);
    for (let n = first; n <= last; n++) {
      const s = this.tile(i, n, k), at = Math.round((n * TILE - x) * k) / k;
      keep.add(s);
      if (!this.seen(at + TILE / 2, TILE / 2)) continue;
      g.drawImage(this.lit(s, m, k, y, front), at, y, s.img.width / k, s.img.height / k);
    }
    for (const [key, s] of this.tiles[i]) if (!keep.has(s)) this.tiles[i].delete(key);
    for (const live of l.live ?? []) for (let n = first - 1; n <= last; n++) {
      const at = n * TILE + live.x - x;
      if (at + live.reach < -SPARE || at - live.reach > W + SPARE || !this.seen(at, live.reach + (live.roam ?? 0) + 40)) continue;
      if (live.in && !live.in.includes(this.zone((n * TILE - 150) / l.speed))) continue;
      const img = this.actor(live.as ?? live, k, live.haze ?? l.haze, (live.far ?? l.far) + (1 - (live.far ?? l.far)) * this.calm());
      this.act(g, live, front ? img : this.shaded(img, live.lit ? { ...m, wash: m.wash * 0.2 } : m), at, base + live.y);
    }
  }

  // --- seen from above ---------------------------------------------------------------
  /** Everything standing on one section, worked out as it comes near. Heights run down the screen, from 0 at the start of the flight. */
  private section(s: number) {
    let got = this.sections.get(s);
    if (!got) {
      const land = LANDS[this.look], z = this.zone((s + 0.4) * SECTION), r = seeded(this.look * 97 + s * 13 + 11), plot = new Plot(new Cut(canvas(1, 1, 1)[1], 1, r, this.loop), land, z, s);
      if (s >= 0) {
        land.lay(plot, z, s);
        // Crouton takes whatever room is left.
        for (let i = 0; i < Crouton.count; i++) {
          const up = Crouton.at(i, this.far) + this.tall + 100;
          if (Math.floor(up / SECTION) !== s) continue;
          const [x, y] = plot.roomy((s + 1) * SECTION - up, 66);
          this.haunts.set(i, [x, y - (s + 1) * SECTION]);
        }
      }
      if (land.path && land.gate && s > 0 && z !== this.zone((s - 0.6) * SECTION)) plot.gateway(land.gate[z - 1]);
      got = { props: plot.out, live: plot.live };
      this.sections.set(s, got);
    }
    return got;
  }
  private strip(n: number, k: number): Sheet {
    const have = this.strips.get(n);
    if (have) return have;
    const land = LANDS[this.look], [s, c] = this.sheet(W + SPARE * 2, STRIP, k, seeded(n * 7 + this.look), undefined, undefined, true), top = -(n + 1) * STRIP;
    const near: Prop[] = [], sec = Math.floor((n * STRIP) / SECTION);
    for (const q of [sec - 1, sec, sec + 1]) near.push(...this.section(q).props);
    const props = near.filter((p) => p.y + p.reach > top && p.y - p.reach < top + STRIP).sort((a, b) => a.layer - b.layer || a.y - b.y);
    const zoneAt = (q: number) => this.zone((Math.max(0, q) + 0.4) * SECTION), g = c.g;
    s.jobs.push(() => {
      g.fillStyle = c.ink(land.ground[zoneAt(sec - 1)]);
      // A little past the end: a part-painted last row of pixels would show as a dark line.
      g.fillRect(0, 0, W + SPARE * 2, STRIP + 2);
      // Where a new area begins, its sheet lies on top of the last one with a torn edge.
      for (const q of [sec, sec + 1]) {
        const y = -q * SECTION - top, p = new Path2D(), r = seeded(q * 5 + 3);
        p.moveTo(-40, -2000);
        for (let x = -40; x <= W + 60; x += 34) p.lineTo(x, y + Math.sin(x * 0.02 + q) * 16 + (r() - 0.5) * 18);
        p.lineTo(W + 60, -2000);
        if (zoneAt(q) !== zoneAt(q - 1)) c.put(p, land.ground[zoneAt(q)], undefined, 1.3);
      }
    });
    for (const p of props) s.jobs.push(() => {
      // Everything stands back toward the ground it is on, so nothing in the scenery is as bold as what flies over it.
      c.haze = land.ground[zoneAt(Math.floor(-p.y / SECTION))];
      c.far = this.calm(p.layer < 2 ? 0.7 : 1);
      const kept = c.r;
      c.r = seeded(p.seed);
      g.save();
      g.translate(SPARE, p.y - top);
      p.draw(c);
      g.restore();
      c.r = kept;
      c.far = 0;
    });
    s.jobs.push(() => fibre(g));
    this.strips.set(n, s);
    return s;
  }
  drawGround(g: G, H: number) {
    const k = this.ready(g, H), first = Math.max(0, Math.floor((this.travel - SPARE) / STRIP)), last = Math.floor((this.travel + H + SPARE) / STRIP);
    const y = (n: number) => Math.round((H + this.travel - (n + 1) * STRIP) * k) / k;
    this.strip(last + 1, k);
    for (const n of this.strips.keys()) if (n < first || n > last + 1) this.strips.delete(n);
    this.halves(g, H, (g, m) => this.ground(g, H, k, m, first, last, y));
    const motes = TURNS[this.look].motes;
    if (motes && this.turned > 0) drawMotes(g, motes, H, this.time, this.turned);
    this.prepare(H, k, this.strips.values(), () => 0, () => false);
    for (const s of this.sections.keys()) if ((s + 3) * SECTION < this.travel) this.sections.delete(s);
    this.work(this.strips.values());
  }
  private ground(g: G, H: number, k: number, m: Mood, first: number, last: number, y: (n: number) => number) {
    for (let n = first; n <= last; n++) {
      const s = this.strip(n, k);
      if (!this.seen(y(n) + STRIP / 2, STRIP / 2 + 2)) continue;
      g.drawImage(this.lit(s, m, k, 0), -SPARE, y(n), s.img.width / k, s.img.height / k);
    }
    const land = LANDS[this.look], down = H + this.travel, shown = (at: number, r: number) => at + r > -SPARE && at - r < H + SPARE && this.seen(at, r);
    for (const r of land.riders ?? []) {
      // Traffic is spaced evenly along the road and keeps to its own area.
      const slip = this.time * r.speed, i0 = Math.floor((-down - 80 - slip) / r.gap), i1 = Math.ceil((H + 80 - down - slip) / r.gap);
      for (let i = i0; i <= i1; i++) {
        const Y = i * r.gap + slip + r.gap * (r.shift ?? 0), at = Y + down;
        if (Y > 0 || !shown(at, r.reach) || !r.in.includes(this.zone((Math.floor(-Y / SECTION) + 0.4) * SECTION))) continue;
        const turn = Math.atan2(land.path!(Y - 6) - land.path!(Y + 6), 12) + (r.speed > 0 ? Math.PI : 0), img = this.shaded(this.actor(r, k, LANDS[this.look].ground[r.in[0]], this.calm()), m);
        g.save();
        g.translate(land.path!(Y) + r.lane, at);
        g.rotate(turn);
        g.drawImage(img, -r.reach, -r.reach, r.reach * 2, r.reach * 2);
        g.restore();
      }
    }
    for (let s = Math.max(0, Math.floor((this.travel - 200) / SECTION)); s <= Math.floor((this.travel + H + 200) / SECTION); s++) for (const live of this.section(s).live) {
      const at = live.y + down;
      if (shown(at, live.reach + (live.roam ?? 0))) this.act(g, live, this.shaded(this.actor(live.as ?? live, k, land.ground[this.zone((s + 0.4) * SECTION)], this.calm()), m), live.x, at);
    }
    this.drawCat(g, k, m, (i) => { const q = this.haunts.get(i); return q && shown(q[1] + down, 120) ? [q[0], q[1] + down] : null; });
  }
  /** Paper clouds between the ground and the ship. Overhead they keep to the edges. */
  drawSky(g: G, H: number, busy: number) {
    const k = this.ready(g, H), night = this.turned;
    g.save();
    for (const c of this.clouds) {
      const w = c.img.width / k, h = c.img.height / k, y = this.side ? 80 + c.x * H * 0.42 : ((c.y + this.drift) % 1700) - 150;
      if (y > H) continue;
      const x = this.side ? W + 100 - ((c.y * 0.6 + this.drift) % 1020) : (c.x < 0.5 ? -70 : W - 120) + (c.x % 0.5) * 60, a = this.side ? 0.6 : 0.45 * (1 - busy * 0.6);
      // Clouds take the light of the half they are in, and fade across as it turns.
      for (const v of [0, 1]) {
        if (!(v ? night : 1 - night)) continue;
        this.half = v;
        g.globalAlpha = a * (v ? night * 0.8 : 1 - night);
        g.drawImage(this.shaded(c.img, this.mood()), x, y, w, h);
      }
    }
    g.restore();
  }
}
