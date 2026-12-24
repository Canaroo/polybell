import { tidyRun, type Run } from './run';

/** Persistent save data. Every access is guarded: storage can be blocked. */
export interface Save {
  hi: number;
  /** Number of stages the player may start from (1-20). */
  unlocked: number;
  music: boolean;
  sfx: boolean;
  autoShot: boolean;
  autoBomb: boolean;
  haptics: boolean;
  /** Best result on each stage as bits: 1, 3 or 7 for one, two or three stars. */
  stars: number[];
  /** How many stages the game had when this was written. */
  course: number;
  /** Goes up when stars or boss times stop being comparable with older ones. */
  rules: number;
  /** Best Boss Rush time in seconds; 0 = never finished. */
  rush: number;
  /** The opening scene has been shown. */
  intro: boolean;
  /** The Flow State lesson: 0 not given yet, 1 the button was pointed out, 2 it has been used. */
  flow: number;
  /** Bosses met so far, two bits a stage (boss, mid-boss): each gets its full entrance once. */
  met: number;
  /** Stages where Crouton the cat has been spotted, one bit each. */
  cat: number;
  /** The game to come back to, if one was left in the middle. */
  run: Run | null;
}

const KEY = 'polybell.save.v1', COURSE = 20, RULES = 4;
/** Where the fourteen stages of 1.7 to 1.10 are now that six more stand between them. */
const FOURTEEN = [0, 1, 2, 3, 4, 6, 7, 10, 11, 12, 13, 14, 15, 19];
const DEFAULTS: Save = { hi: 0, unlocked: 1, music: true, sfx: true, autoShot: true, autoBomb: true, haptics: true, stars: [], course: COURSE, rules: RULES, rush: 0, intro: false, flow: 0, met: 0, cat: 0, run: null };

function load(): Save {
  const s: Save = { ...DEFAULTS, stars: Array(COURSE).fill(0) };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Save> | null;
    if (raw && typeof raw === 'object') {
      const whole = (v: unknown, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, Math.floor(v as number))) : a);
      const now = raw.course === COURSE, last = now || raw.course === 14, most = now ? COURSE : 14;
      s.unlocked = whole(raw.unlocked, 1, most);
      // Saves from the three-stage game: sideways stages now sit between the old ones.
      if (raw.unlocked && raw.course === undefined) s.unlocked = Math.min(5, s.unlocked * 2 - 1);
      // El Paso became the second stage in 1.6, and three more cities followed it in 1.7.
      const ten = raw.course === 10, eleven = raw.course === 11;
      if (!last && !eleven && s.unlocked > 1) s.unlocked++;
      if (!last && s.unlocked > 2) s.unlocked = Math.min(14, s.unlocked + 3);
      if (!now) s.unlocked = FOURTEEN[s.unlocked - 1] + 1;
      // Anyone with a save has started playing already: no opening scene unless they ask for it.
      s.intro = typeof raw.intro === 'boolean' ? raw.intro : raw.course !== undefined;
      s.flow = whole(raw.flow, 0, 2);
      const met = whole(raw.met, 0, 4 ** most - 1), cat = whole(raw.cat, 0, 2 ** most - 1);
      // Two bits a stage and one bit a stage, each moved along with its stage.
      const move = (v: number, base: number) => FOURTEEN.reduce((sum, to, i) => sum + (Math.floor(v / base ** i) % base) * base ** to, 0);
      s.met = now ? met : move(met, 4);
      s.cat = now ? cat : move(cat, 2);
      // Somebody new runs New York as of 1.14, and nobody has seen them arrive yet.
      if (raw.rules !== RULES && Math.floor(s.met / 16) % 2) s.met -= 16;
      if (now) s.run = tidyRun(raw.run);
      for (const k of ['music', 'sfx', 'haptics'] as const) if (typeof raw[k] === 'boolean') s[k] = raw[k];
      // Scores, times and auto-fire habits from the five-stage game don't carry over:
      // hearts don't score, there are more bosses, and auto-fire is now on by default.
      if (ten || eleven || last) {
        s.hi = whole(raw.hi, 0, 1e12);
        for (const k of ['autoShot', 'autoBomb'] as const) if (typeof raw[k] === 'boolean') s[k] = raw[k];
        // Stars are for points now, and the bosses are tougher, so both start afresh.
        // Boss Rush times start again whenever the bosses change; stars only when the scoring does.
        const same = raw.rules === RULES || raw.rules === 3;
        if (!same && raw.rules !== 2) return s;
        if (same && now && Number.isFinite(raw.rush)) s.rush = Math.max(0, raw.rush!);
        if (Array.isArray(raw.stars)) {
          const [one, ...rest] = raw.stars, paso = ten ? [0] : [rest.shift()];
          const old = last ? raw.stars : [one, ...paso, 0, 0, 0, ...rest];
          if (now) s.stars = s.stars.map((_, i) => whole(old[i], 0, 7));
          else FOURTEEN.forEach((to, i) => (s.stars[to] = whole(old[i], 0, 7)));
        }
      }
    }
  } catch {
    /* corrupted or blocked storage: play with defaults */
  }
  return s;
}

export const save = load();

export function persist(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* private mode or quota: progress just lasts for this session */
  }
}
