/** Persistent save data. Every access is guarded: storage can be blocked. */
export interface Save {
  hi: number;
  /** Number of stages the player may start from (1-14). */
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
}

const KEY = 'polybell.save.v1', COURSE = 14, RULES = 3;
const DEFAULTS: Save = { hi: 0, unlocked: 1, music: true, sfx: true, autoShot: true, autoBomb: true, haptics: true, stars: [], course: COURSE, rules: RULES, rush: 0, intro: false, flow: 0, met: 0, cat: 0 };

function load(): Save {
  const s: Save = { ...DEFAULTS, stars: Array(COURSE).fill(0) };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Save> | null;
    if (raw && typeof raw === 'object') {
      const whole = (v: unknown, a: number, b: number) => (Number.isFinite(v) ? Math.min(b, Math.max(a, Math.floor(v as number))) : a);
      s.unlocked = whole(raw.unlocked, 1, COURSE);
      // Saves from the three-stage game: sideways stages now sit between the old ones.
      if (raw.unlocked && raw.course === undefined) s.unlocked = Math.min(5, s.unlocked * 2 - 1);
      // El Paso became the second stage in 1.6, and three more cities followed it in 1.7.
      const ten = raw.course === 10, eleven = raw.course === 11;
      if (raw.course !== COURSE && !eleven && s.unlocked > 1) s.unlocked++;
      if (raw.course !== COURSE && s.unlocked > 2) s.unlocked = Math.min(COURSE, s.unlocked + 3);
      // Anyone with a save has started playing already: no opening scene unless they ask for it.
      s.intro = typeof raw.intro === 'boolean' ? raw.intro : raw.course !== undefined;
      s.flow = whole(raw.flow, 0, 2);
      s.met = whole(raw.met, 0, 2 ** (COURSE * 2) - 1);
      s.cat = whole(raw.cat, 0, 2 ** COURSE - 1);
      for (const k of ['music', 'sfx', 'haptics'] as const) if (typeof raw[k] === 'boolean') s[k] = raw[k];
      // Scores, times and auto-fire habits from the five-stage game don't carry over:
      // hearts don't score, there are more bosses, and auto-fire is now on by default.
      if (ten || eleven || raw.course === COURSE) {
        s.hi = whole(raw.hi, 0, 1e12);
        for (const k of ['autoShot', 'autoBomb'] as const) if (typeof raw[k] === 'boolean') s[k] = raw[k];
        // Stars are for points now, and the bosses are tougher, so both start afresh.
        // Boss Rush times start again whenever the bosses change; stars only when the scoring does.
        if (raw.rules !== RULES && raw.rules !== 2) return s;
        if (raw.rules === RULES && raw.course === COURSE && Number.isFinite(raw.rush)) s.rush = Math.max(0, raw.rush!);
        if (Array.isArray(raw.stars)) {
          const [one, ...rest] = raw.stars, paso = ten ? [0] : [rest.shift()];
          const old = raw.course === COURSE ? raw.stars : [one, ...paso, 0, 0, 0, ...rest];
          s.stars = s.stars.map((_, i) => whole(old[i], 0, 7));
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
