import { TUNING } from './config';
import { COURSE, LAST } from './course';
import type { Save } from './storage';

/**
 * A game in progress, as it stood at the start of the stage or at its
 * checkpoint. Coming back puts you there again with the powers and points you
 * had, so leaving and returning never earns anything twice.
 */
export interface Run {
  stage: number; loop: number;
  /** Past the mid-boss: come back in after it. */
  checkpoint: boolean;
  lives: number; score: number;
  /** How many of those points belong to this stage, for its stars. */
  points: number;
  /** A ship has been lost in this stage already. */
  lost: boolean;
  speed: number; spread: number; options: number; shield: number;
  charms: number[];
  ghost: boolean;
  /** Flow State charge, 0-1. */
  charge: number;
}

/** What travels in a save code: progress worth keeping, but not the settings, which belong to the device. */
export type Parcel = Pick<Save, 'hi' | 'unlocked' | 'stars' | 'rush' | 'cat'> & { flow: boolean; run: Run | null };

const whole = (v: unknown, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, Math.floor(v as number))) : a);
const MOST = 1e12;
/** Makes sense of a stored run whatever has happened to it, or gives up on it. */
export function tidyRun(v: unknown): Run | null {
  if (!v || typeof v !== 'object') return null;
  const r = v as Partial<Run>;
  if (!Number.isInteger(r.stage) || r.stage! < 0 || r.stage! > LAST) return null;
  const score = whole(r.score, 0, MOST), charms = Array.isArray(r.charms) ? r.charms : [], tier = (v: unknown) => whole(v, 0, 3);
  return {
    stage: r.stage!, loop: whole(r.loop, 0, 99), checkpoint: r.checkpoint === true, lives: whole(r.lives, 1, 9), score, points: whole(r.points, 0, score), lost: r.lost === true,
    speed: tier(r.speed), spread: tier(r.spread), options: tier(r.options), shield: tier(r.shield),
    charms: [0, 1, 2, 3].map((i) => tier(charms[i])), ghost: r.ghost === true, charge: Number.isFinite(r.charge) ? Math.min(1, Math.max(0, r.charge!)) : 0,
  };
}
/** Extra ships already given for a score, and what the next one costs. */
export function ladder(score: number) {
  const { at, every } = TUNING.extends;
  let step = 0, next = at[0];
  while (score >= next) next = at[++step] ?? next + every;
  return { step, next };
}

// --- save codes -----------------------------------------------------------------
// Letters that can't be mistaken for each other or for a digit.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', CHECK = 20, FORMAT = 1;

class Writer {
  readonly bits: number[] = [];
  /** `v` in exactly `n` bits, highest first. */
  put(v: number, n: number) {
    for (let i = n - 1; i >= 0; i--) this.bits.push(Math.floor(v / 2 ** i) % 2);
    return this;
  }
  /** A number of any size: how many bits it takes, then the bits. */
  big(v: number) {
    const n = v ? Math.floor(Math.log2(v)) + 1 : 0;
    return this.put(n, 6).put(v, n);
  }
}
class Reader {
  private i = 0;
  constructor(private readonly bits: number[]) {}
  get(n: number) {
    if (this.i + n > this.bits.length) throw new Error('short');
    let v = 0;
    while (n--) v = v * 2 + this.bits[this.i++];
    return v;
  }
  big() {
    return this.get(this.get(6));
  }
}
/** Catches a mistyped or missing character. */
function sum(bits: number[]) {
  let h = 0x811c9dc5;
  for (const b of bits) h = Math.imul(h ^ (b + 1), 0x01000193);
  return ((h ^ (h >>> 15)) >>> 0) % 2 ** CHECK;
}

export function encode(p: Parcel): string {
  const w = new Writer().put(FORMAT, 3).put(p.unlocked - 1, 5);
  for (let i = 0; i < p.unlocked; i++) w.put([0, 1, 1, 2, 1, 2, 2, 3][p.stars[i] & 7], 2).put((p.cat >> i) & 1, 1);
  w.put(p.flow ? 1 : 0, 1).big(p.hi).big(Math.round(p.rush * 100));
  const r = p.run;
  w.put(r ? 1 : 0, 1);
  if (r) {
    w.put(r.stage, 5).put(Math.min(r.loop, 15), 4).put(+r.checkpoint, 1).put(r.lives, 4).big(r.score).big(r.points).put(+r.lost, 1);
    for (const v of [r.speed, r.spread, r.options, r.shield, ...r.charms]) w.put(v, 2);
    w.put(+r.ghost, 1).put(Math.floor(r.charge * 15), 4);
  }
  while (w.bits.length % 5) w.bits.push(0);
  const all = [...new Writer().put(sum(w.bits), CHECK).bits, ...w.bits];
  let s = '';
  for (let i = 0; i < all.length; i += 5) s += ALPHABET[all.slice(i, i + 5).reduce((a, b) => a * 2 + b, 0)];
  return s.replace(/.{4}(?=.)/g, '$&-');
}
/** Reads a code, or a link with one in it, however it was typed. Null if it isn't a good one. */
export function decode(text: string): Parcel | null {
  const typed = (/save=([^&\s]+)/i.exec(text)?.[1] ?? text).toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
  const bits: number[] = [];
  for (const ch of typed) {
    const v = ALPHABET.indexOf(ch);
    if (v < 0 || bits.length > 4000) return null;
    for (let i = 4; i >= 0; i--) bits.push((v >> i) & 1);
  }
  const body = bits.slice(CHECK);
  if (!body.length || new Reader(bits).get(CHECK) !== sum(body)) return null;
  try {
    const r = new Reader(body);
    if (r.get(3) !== FORMAT) return null;
    const unlocked = r.get(5) + 1;
    if (unlocked > COURSE.length) return null;
    const stars = Array<number>(COURSE.length).fill(0);
    let cat = 0;
    for (let i = 0; i < unlocked; i++) {
      stars[i] = (1 << r.get(2)) - 1;
      cat |= r.get(1) << i;
    }
    const flow = r.get(1) === 1, hi = Math.min(MOST, r.big()), rush = r.big() / 100;
    let run: Run | null = null;
    if (r.get(1)) {
      const stage = r.get(5), loop = r.get(4), checkpoint = r.get(1) === 1, lives = r.get(4), score = r.big(), points = r.big(), lost = r.get(1) === 1, [speed, spread, options, shield, ...charms] = Array.from({ length: 8 }, () => r.get(2));
      run = tidyRun({ stage, loop, checkpoint, lives, score, points, lost, speed, spread, options, shield, charms, ghost: r.get(1) === 1, charge: r.get(4) / 15 });
    }
    return { unlocked, stars, cat, hi, rush, flow, run };
  } catch {
    return null;
  }
}
/** Adds a parcel to what is already here: the better of the two in everything, and the parcel's game in progress if it has one. */
export function unpack(s: Save, p: Parcel) {
  const known = s.unlocked;
  s.unlocked = Math.max(s.unlocked, p.unlocked);
  s.stars = s.stars.map((v, i) => v | (p.stars[i] ?? 0));
  s.cat |= p.cat;
  s.hi = Math.max(s.hi, p.hi);
  if (p.rush) s.rush = s.rush ? Math.min(s.rush, p.rush) : p.rush;
  if (p.flow) s.flow = 2;
  // Bosses beaten on the other device don't need their long introductions here.
  for (let i = known - 1; i < p.unlocked - 1; i++) for (const bit of [2 ** (i * 2), 2 ** (i * 2 + 1)]) if (Math.floor(s.met / bit) % 2 === 0) s.met += bit;
  s.intro = true;
  if (p.run) s.run = p.run;
}
