/** Persistent save data. Every access is guarded: storage can be blocked. */
export interface Save {
  hi: number;
  /** Number of stages the player may start from (1-5). */
  unlocked: number;
  music: boolean;
  sfx: boolean;
  /** Auto-fire: null means "on for touch, off for keyboard". */
  autoShot: boolean | null;
  autoBomb: boolean;
  haptics: boolean;
  shards: number;
  /** Ids of everything bought. */
  owned: string[];
  ship: string;
  trail: string;
  wing: string;
  /** How many stages the game had when this was written. */
  course: number;
  /** Best Boss Rush time in seconds; 0 = never finished. */
  rush: number;
}

const KEY = 'polybell.save.v1';
const DEFAULTS: Save = { hi: 0, unlocked: 1, music: true, sfx: true, autoShot: null, autoBomb: false,
  haptics: true, shards: 0, owned: [], ship: 'rocket', trail: 'flame', wing: 'orbit', course: 5, rush: 0,
};

function load(): Save {
  const s: Save = { ...DEFAULTS, owned: [] };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Save> | null;
    if (raw && typeof raw === 'object') {
      if (Number.isFinite(raw.hi)) s.hi = Math.max(0, Math.floor(raw.hi!));
      if (Number.isFinite(raw.unlocked)) s.unlocked = Math.min(5, Math.max(1, Math.floor(raw.unlocked!)));
      // Saves from the three-stage game: sideways stages now sit between the old ones.
      if (raw.course !== 5) s.unlocked = Math.min(5, s.unlocked * 2 - 1);
      if (typeof raw.music === 'boolean') s.music = raw.music;
      if (typeof raw.sfx === 'boolean') s.sfx = raw.sfx;
      if (typeof raw.autoShot === 'boolean') s.autoShot = raw.autoShot;
      if (typeof raw.autoBomb === 'boolean') s.autoBomb = raw.autoBomb;
      if (typeof raw.haptics === 'boolean') s.haptics = raw.haptics;
      if (Number.isFinite(raw.shards)) s.shards = Math.max(0, Math.floor(raw.shards!));
      if (Number.isFinite(raw.rush) && raw.course === 5) s.rush = Math.max(0, raw.rush!);
      if (Array.isArray(raw.owned)) s.owned = raw.owned.filter((v) => typeof v === 'string');
      for (const k of ['ship', 'trail', 'wing'] as const) if (typeof raw[k] === 'string') s[k] = raw[k];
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
