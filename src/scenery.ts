import { TUNING } from './config';
import { type G } from './draw';
import { LANDS, LOOP_LENGTH, type Prop } from './lands';
import { Cut, puffs, seeded } from './paper';
import { SETS, TILE, type Live } from './sets';

const W = 600;
const COUNT = 5;
const STRIP = LOOP_LENGTH / COUNT;
/** Spare width either side, so a shaken screen never shows an edge. */
const SPARE = 12;

function canvas(w: number, h: number, k: number): [HTMLCanvasElement, G] {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * k);
  c.height = Math.ceil(h * k);
  const g = c.getContext('2d')!;
  g.scale(k, k);
  g.lineJoin = g.lineCap = 'round';
  return [c, g];
}
interface Layer { img: HTMLCanvasElement; speed: number; drop: number; top: boolean }
/** Something that moves on its own: a baked picture and how to place it each frame. */
interface Actor { img: HTMLCanvasElement; live: Live; speed: number; layer: number; top: boolean }

/**
 * The paper diorama behind the fight. Stages that fly up the screen look down
 * on a model landscape; sideways stages look into a toy theatre with several
 * layers of flats. Everything is drawn once per stage, at the exact size of
 * the screen's pixels, and after that only copied.
 */
export class Scenery {
  private look = 0;
  private loop = 0;
  private side = false;
  /** Canvas pixels per unit the pictures were made for (0 = not made yet), and the screen height. */
  private baked = 0;
  private tall = 0;
  private sky: HTMLCanvasElement | null = null;
  private strips: HTMLCanvasElement[] = [];
  private layers: Layer[] = [];
  private actors: Actor[] = [];
  private clouds: { img: HTMLCanvasElement; x: number; y: number; s: number }[] = [];
  private travel = 0;
  private drift = 0;
  private time = 0;

  bake(look: number, loop: number, side: boolean) {
    this.look = look;
    this.loop = loop;
    this.side = side;
    this.baked = 0;
  }
  /** Draws every picture again if the stage or the screen has changed. */
  private ready(g: G, H: number) {
    const k = g.getTransform().a;
    if (k === this.baked && H === this.tall) return k;
    this.baked = k;
    this.tall = H;
    const r = seeded(this.look * 97 + 11);
    if (this.side) this.bakeSet(k, H, r);
    else this.bakeLand(k, r);
    const mist = this.side ? SETS[this.look].cloud : '#ffffff';
    this.clouds = Array.from({ length: mist ? 6 : 0 }, (_, i) => {
      const s = 0.55 + r() * 0.6, [img, g] = canvas(190, 110, k), c = new Cut(g, k, r, this.loop);
      c.at(95, 50, s, () => c.put(puffs(1), mist, undefined, 1, false));
      return { img, x: r(), y: (i / 6) * 1700, s };
    });
    return k;
  }
  private bakeActor(live: Live, k: number, r: () => number): HTMLCanvasElement {
    const [img, g] = canvas(live.reach * 2, live.reach * 2, k);
    g.translate(live.reach, live.reach);
    live.draw(new Cut(g, k, r, this.loop, live.haze, live.far ?? 0));
    return img;
  }
  private bakeLand(k: number, r: () => number) {
    const land = LANDS[this.look], props: Prop[] = [];
    land.lay(new Cut(canvas(1, 1, 1)[1], k, r, this.loop), props);
    // Farther things first, so a tall roof covers whatever stands behind it.
    props.sort((a, b) => a.layer - b.layer || a.y - b.y);
    this.strips = Array.from({ length: COUNT }, (_, i) => {
      const [img, g] = canvas(W + SPARE * 2, STRIP, k), c = new Cut(g, k, r, this.loop);
      g.fillStyle = c.ink(land.ground);
      g.fillRect(0, 0, W + SPARE * 2, STRIP);
      for (const p of props) {
        // The landscape repeats, so things near one end show at the other too.
        for (const shift of [-LOOP_LENGTH, 0, LOOP_LENGTH]) {
          const y = p.y + shift - i * STRIP;
          if (y + p.reach < 0 || y - p.reach > STRIP) continue;
          g.save();
          g.translate(SPARE, y);
          p.draw(new Cut(g, k, seeded(p.seed), this.loop));
          g.restore();
        }
      }
      g.fillStyle = `rgba(22,8,56,${land.veil})`;
      g.fillRect(0, 0, W + SPARE * 2, STRIP);
      return img;
    });
    this.actors = land.live.map((live) => ({ img: this.bakeActor(live, k, r), live, speed: 1, layer: 0, top: false }));
  }
  private bakeSet(k: number, H: number, r: () => number) {
    const set = SETS[this.look];
    const [sky, g] = canvas(W + SPARE * 2, H + SPARE * 2, k), grad = g.createLinearGradient(0, 0, 0, H);
    const c = new Cut(g, k, r, this.loop);
    set.sky.forEach((col, i) => grad.addColorStop(i / (set.sky.length - 1), c.ink(col)));
    g.fillStyle = grad;
    g.fillRect(0, 0, W + SPARE * 2, H + SPARE * 2);
    g.translate(SPARE, SPARE);
    set.heaven(c, H);
    this.sky = sky;
    this.actors = [];
    this.layers = set.layers.map((l, layer) => {
      const [img, g] = canvas(TILE, l.h, k);
      l.draw(new Cut(g, k, r, this.loop, l.haze, l.far));
      for (const live of l.live ?? []) this.actors.push({ img: this.bakeActor({ haze: l.haze, far: l.far, ...live }, k, r), live, speed: l.speed, layer, top: !!l.top });
      return { img, speed: l.speed, top: !!l.top, drop: l.top ? 0 : l.drop ?? 2 - l.h };
    });
  }

  update(dt: number, speed: number) {
    this.time += dt;
    this.travel += speed * dt;
    this.drift = (this.drift + speed * TUNING.depth.wispSpeed * dt) % 1700;
  }
  /** Everything behind the fight in a side view; `floor` is the ground line. */
  drawFar(g: G, floor: number, H: number, top: number) {
    const k = this.ready(g, H);
    if (this.sky) g.drawImage(this.sky, -SPARE, -SPARE, this.sky.width / k, this.sky.height / k);
    for (let i = 0; i < this.layers.length - 1; i++) this.drawLayer(g, i, floor, top, k);
  }
  drawFloor(g: G, floor: number, H: number) {
    const k = this.ready(g, H);
    g.fillStyle = new Cut(g, k, Math.random, this.loop).ink(SETS[this.look].soil);
    g.fillRect(-SPARE, floor + 1, W + SPARE * 2, H - floor + SPARE);
    this.drawLayer(g, this.layers.length - 1, floor, 0, k);
  }
  private drawLayer(g: G, i: number, floor: number, top: number, k: number) {
    const l = this.layers[i], x = -((this.travel * l.speed) % TILE), base = l.top ? top : floor, y = Math.round((base + l.drop) * k) / k;
    for (const at of [x - TILE, x, x + TILE]) {
      if (at < W + SPARE && at + TILE > -SPARE) g.drawImage(l.img, Math.round(at * k) / k, y, l.img.width / k, l.img.height / k);
    }
    for (const a of this.actors) if (a.layer === i) {
      const ax = ((((a.live.x + x) % TILE) + TILE + a.live.reach) % TILE) - a.live.reach;
      if (ax - a.live.reach < W + SPARE) this.act(g, a, ax, base + a.live.y);
    }
  }
  private act(g: G, a: Actor, x: number, y: number) {
    const { reach, move } = a.live;
    g.save();
    g.translate(x, y);
    move(g, this.time);
    g.drawImage(a.img, -reach, -reach, reach * 2, reach * 2);
    g.restore();
  }
  drawGround(g: G, H: number) {
    const k = this.ready(g, H), at = this.travel % LOOP_LENGTH;
    this.strips.forEach((img, i) => {
      const y = ((i * STRIP + at) % LOOP_LENGTH) - STRIP;
      if (y < H + SPARE) g.drawImage(img, -SPARE, Math.round(y * k) / k, img.width / k, img.height / k);
    });
    // The strip leaving the bottom is already on its way back in at the top.
    const spare = LOOP_LENGTH - STRIP;
    if (H + SPARE > spare) this.strips.forEach((img, i) => {
      const y = ((i * STRIP + at) % LOOP_LENGTH) - STRIP + LOOP_LENGTH;
      if (y < H + SPARE) g.drawImage(img, -SPARE, Math.round(y * k) / k, img.width / k, img.height / k);
    });
    for (const a of this.actors) {
      const y = ((a.live.y + at + STRIP) % LOOP_LENGTH) - STRIP * 2 + STRIP;
      if (y - a.live.reach < H && y + a.live.reach > 0) this.act(g, a, a.live.x, y);
    }
  }
  /** Paper clouds between the ground and the ship. Overhead they keep to the edges. */
  drawSky(g: G, H: number, busy: number) {
    const k = this.ready(g, H);
    g.save();
    for (const c of this.clouds) {
      const w = c.img.width / k, h = c.img.height / k;
      if (this.side) {
        g.globalAlpha = 0.75;
        g.drawImage(c.img, W + 100 - ((c.y * 0.6 + this.drift) % 1020), 80 + c.x * H * 0.42, w, h);
      } else {
        const y = ((c.y + this.drift) % 1700) - 150;
        g.globalAlpha = 0.5 * (1 - busy * 0.6);
        if (y < H) g.drawImage(c.img, (c.x < 0.5 ? -70 : W - 120) + (c.x % 0.5) * 60, y, w, h);
      }
    }
    g.restore();
  }
}
