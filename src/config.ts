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

  /**
   * How hard the game pushes. Bullets start at `bullets` of full speed and gain
   * `perStage` each stage; `pace` is how fast the waves are read out; `reload`
   * scales the wait between an enemy's shots (lower is fiercer).
   */
  difficulty: { bullets: 1.08, perStage: 0.05, pace: 1.1, reload: 0.75 },
  /** Kill chain: every `step` kills adds x1, until `timer` runs out. */
  chain: { timer: 4.5, step: 6, max: 8 },
  /**
   * Gems do one thing: fill the Star Burst. Enemies worth `from` points or more
   * drop one, and `fill` of them make a full meter. None drop while it is full.
   */
  gem: { fill: 24, from: 200, midBoss: 5, flight: 0.45 },
  /** The panic button. */
  starBurst: { damage: 8, bossDamage: 28, safeTime: 1.2 },
  /** Share of a stage's enemies to defeat for the Sharpshooter star. */
  sharpshooter: { up: 0.9, sideways: 0.75 },
  /** Score needed for each extra ship, then one more every `every`. */
  extends: { at: [150000, 450000, 900000, 1500000], every: 800000 },

  /** What a hit costs, and the help that follows. */
  recovery: {
    dropTiers: 1,
    /** The lost power floats out as a bell you can win back within this time. */
    bellTime: 8,
  },

  /** Seconds into a boss fight when its one cloud drifts in. */
  bossCloud: 8,
  /** Hit points of each stage's boss on the first loop. */
  bossHp: [300, 240, 200, 260, 480, 350, 340, 420, 430, 620],
  midBoss: { hp: [58, 46, 72, 58, 85, 70, 95, 72, 100, 80], loopGrowth: 0.08, bonus: 10000, leavesAfter: 20 },

  /** Milliseconds of vibration; 0 turns one off. */
  haptics: { bell: 12, phase: 15, bomb: 30, hurt: 50 },
};
