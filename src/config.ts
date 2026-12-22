/**
 * Every number worth tweaking after a playtest, in one place.
 * Distances are game units (the playfield is 600 wide); times are seconds.
 */
export const TUNING = {
  /** How far apart the sky and the ground look. Visual only. */
  depth: {
    /** Drop shadow of anything flying, relative to the thing itself. */
    shadowX: 14,
    shadowY: 20,
    shadowAlpha: 0.42,
    /** Extra shadow distance, size and fade when a bell is at the top of a bounce. */
    bellLift: { distance: 1.1, grow: 0.35, fade: 0.45 },
    /** Ground targets are drawn at this size (hit areas do not change)... */
    groundScale: 0.84,
    /** ...and pushed this far (0-1) toward a cool slate. */
    groundMute: 0.24,
    /** Speed of the wisps between the ground and you, as a multiple of the ground. */
    wispSpeed: 1.32,
    wispAlpha: 0.13,
  },
  /** Flying this close to a bell locks its colour; past `release` it unlocks. */
  bell: { lock: 185, release: 215 },
  /** Fixed upgrades, by level (0 = not collected yet). They last for the whole run. */
  charms: {
    /** Seconds between cannon shots. */
    rapid: [0.12, 0.103, 0.09],
    blast: [40, 58, 76],
    blastDamage: [2, 3, 4],
    magnet: [120, 210, 330],
  },
  /** Side-view stages: scroll speed, and how far above the edge the ground sits. */
  side: { speed: 72, ground: 88 },
  /** The falling bomb. Visual only: flight time and aim are unchanged. */
  bomb: { scaleFrom: 1.2, scaleTo: 0.5, shadowX: 30, shadowY: 44, scorch: 2.6 },
  /** Shots from the ground climb for this long before they can touch you. */
  groundShot: { rise: 0.4, scaleFrom: 0.35 },

  /** Skimming bullets. Radius is measured from the centre of your hitbox. */
  graze: { radius: 34, score: 50, chainTime: 0.6, kills: 0.34, charge: 0.028 },
  /** Kills made this close to the target pay extra. */
  closeKill: { radius: 165, multiplier: 2 },
  /** Kill chain: every `step` kills adds x1, until `timer` runs out. */
  chain: { timer: 4.5, step: 6, max: 8 },
  medal: {
    /** Worth of each medal while you keep catching them; a miss drops `missDrop` steps. */
    values: [100, 200, 300, 500, 800, 1000, 1500, 2000, 3000],
    missDrop: 3,
    charge: 0.016,
  },
  /** The panic button. `bonus` pays for finishing a stage without it. */
  starBurst: { damage: 8, bossDamage: 28, safeTime: 1.2, bonus: 30000 },
  /** Score needed for each extra ship, then one more every `every`. */
  extends: { at: [100000, 300000, 600000, 1000000], every: 600000 },

  /** What a hit costs, and the help that follows. */
  recovery: {
    dropTiers: 1,
    /** The lost power floats out as a bell you can win back within this time. */
    bellTime: 8,
    /** For this long after losing a ship, an extra cloud arrives every `cloudEvery`. */
    pityTime: 10,
    cloudEvery: 3,
  },

  midBoss: { hp: [58, 46, 72, 58, 85], loopGrowth: 0.08, bonus: 10000, leavesAfter: 20 },

  /** Star Shards: one per `score` points, one per `medals` caught. */
  shards: { score: 6000, medals: 5 },
  /** Milliseconds of vibration; 0 turns one off. */
  haptics: { bell: 12, phase: 15, bomb: 30, hurt: 50 },
};
