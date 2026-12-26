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
    groundMute: 0.1,
    /** Speed of the wisps between the ground and you, as a multiple of the ground. */
    wispSpeed: 1.32,
    wispAlpha: 0.13,
  },
  /** Flying this close to a bell locks its colour; past `release` it unlocks. */
  bell: { lock: 185, release: 215 },
  /** Fixed upgrades, by level (0 = not collected yet). They last for the whole run. */
  charms: {
    /** Seconds between cannon shots. */
    rapid: [0.12, 0.107, 0.097, 0.088],
    blast: [40, 52, 64, 76],
    blastDamage: [2, 3, 3, 4],
    magnet: [120, 190, 260, 340],
    /** Damage of each shot fired backwards. */
    backfire: 0.8,
  },
  /**
   * Catching a power that is already at level 3 sends it into overdrive for
   * `time` seconds, and pays `points`, growing with each one up to `grow` times.
   */
  overdrive: {
    time: 10, shieldTime: 6, points: 5000, grow: 5,
    rapid: 0.066, blast: 120, blastDamage: 8,
  },
  /** Side-view stages: scroll speed, and how far above the edge the ground sits. */
  /** Width of the dark edge around everything alive, so it never sinks into the scenery. */
  outline: { ship: 7, air: 7, ground: 5, boss: 6 },
  /** Width of the bright line outside that dark edge. Nothing in the scenery has one. */
  rim: 2.2,
  /**
   * How far each stage's scenery is faded toward the colour behind it (0-1), by
   * look. The stages packed with bright props the size of an enemy need the most.
   */
  calm: { up: 0.26, side: 0.14, busy: { 0: 0.35, 2: 0.35, 15: 0.38, 16: 0.38, 19: 0.35 } as Record<number, number> },
  side: { speed: 72, ground: 88 },
  /** Seconds of warning before the curtain: the first time, on a retry, in a Boss Rush, and before a mid-boss. */
  lead: { boss: 8, again: 4.5, rush: 1.8, mid: 3 },
  /** The falling bomb. Visual only: flight time and aim are unchanged. */
  bomb: { scaleFrom: 1.2, scaleTo: 0.5, shadowX: 30, shadowY: 44, scorch: 2.6 },
  /** Shots from the ground climb for this long before they can touch you. */
  groundShot: { rise: 0.4, scaleFrom: 0.35 },

  /**
   * How hard the game pushes. Bullets start at `bullets` of full speed and gain
   * `perStage` each stage; `pace` is how fast the waves are read out; `reload`
   * scales the wait between an enemy's shots (lower is fiercer); every
   * `volley`-th single aimed shot comes as a fan of three.
   * `bosses` is how much faster than normal every boss moves and attacks.
   */
  difficulty: { bullets: 1.42, perStage: 0.05, pace: 1.12, reload: 0.42, volley: 3, bosses: 1.15 },
  /**
   * Keeping up with a powered-up ship, the way the arcade classics do it: a
   * hidden rank that climbs with every power you carry, and drops the moment
   * you lose one. `full` power levels beyond the usual is as high as it goes.
   * At full rank waves come `load` thicker, faster-firing and sturdier (0.24 =
   * 24%), every shot flies `bullets` faster, small fry get `small` more health,
   * and bosses move and attack `temper` faster.
   *
   * Your firepower against a fresh ship's, to the power of `bosses`, is what a
   * boss divides your damage by: 0 ignores upgrades, 1 cancels them out.
   * `mercy` is the same for a weakened ship. `enemies` is the extra health
   * sturdy enemies get per extra ship's worth of guns. `overdrive` is what a
   * gun in overdrive adds to your firepower.
   *
   * `burst` caps the Flow State's screen clear at this share of a boss, and
   * `flow` is the share of its health one Flow State can take off a boss or a
   * mid-boss at full strength; past that it takes only `after` of it.
   */
  match: {
    full: 14, load: 0.24, bullets: 0.1, small: 1, temper: 0.14, bosses: 0.8, mercy: 0.5, enemies: 0.45, overdrive: 0.5, burst: 0.14,
    flow: { boss: 0.2, mini: 0.3, after: 0.06 },
  },
  /**
   * How a boss fight is paced. `mini` and `boss` are how many seconds one should
   * last a fresh ship that never misses: [on stage 1, more on each stage after].
   * However strong you are, it can't be over in less than `least` of that: damage
   * beyond the pace counts for only `spill`, after an allowance of `slack` of its
   * health. Its health is split into rounds; a round can't be skipped, and it
   * braces for `guard` seconds between them. Each round is `rise` faster. Past
   * `tires` times its length it starts to flag, so no fight turns into a slog.
   */
  bout: { mini: [10, 0.28], boss: [32, 0.95], least: 0.6, tires: 1.25, spill: 0.12, slack: 0.05, guard: 1.3, rise: 0.05 },
  /** Gates: width of the gap on the first stage, how much it narrows each stage, and its least. */
  gates: { width: 142, narrows: 5, least: 104 },
  /** Seconds between a wounded boss's special attacks; quicker in its last round. */
  encore: { mini: 4.5, boss: 6 },
  /** Kill chain: every `step` kills adds x1, until `timer` runs out. */
  chain: { timer: 4.5, step: 6, max: 8 },
  /**
   * Hearts do one thing: fill the Flow State. Enemies worth `from` points or more
   * drop one, and `fill` of them make a full meter. None drop while it is full.
   */
  heart: { fill: 16, from: 200, midBoss: 5, flight: 0.45 },
  /**
   * The Flow State: a screen clear, then `time` seconds in which nothing hurts
   * and anything within `reach` pops. A boss inside the glow loses `grind` a
   * second. The first one ever is announced: the game runs at `drag` of full
   * speed for `lesson` seconds while a card points at the button.
   */
  flow: { damage: 8, bossDamage: 28, time: 5.75, reach: 84, grind: 14, lesson: 1.5, drag: 0.8 },
  /** The ghost partner: how far away it flies, how long it waits to be fetched, and how close counts. */
  ghost: { reach: 70, waits: 1.6, grab: 62 },
  /** Points on each stage for one, two and three stars. */
  stars: [
    [135, 225, 335], [95, 155, 235], [105, 175, 260], [130, 215, 320], [120, 200, 300], [140, 235, 350], [100, 165, 250], [150, 250, 370], [140, 235, 350], [155, 260, 390],
    [145, 245, 365], [225, 375, 560], [150, 250, 370], [220, 370, 555], [190, 320, 475], [250, 420, 620], [175, 290, 435], [190, 315, 470], [170, 280, 420], [225, 375, 560],
  ].map((s) => s.map((n) => n * 1000)),
  /** Points for finishing a stage: each ship still flying, and never losing one. */
  finish: { ship: 5000, noLoss: 25000 },
  /** Points for the first hello from Crouton on each flight. */
  cat: 2500,
  /** Points for each enemy shot the Flow State's screen clear wipes out. */
  sweep: 50,
  /** Score needed for each extra ship, then one more every `every`. */
  extends: { at: [250000, 750000, 1500000, 2500000], every: 1500000 },

  /** What a hit costs, and the help that follows. */
  recovery: {
    dropTiers: 1,
    /** The lost power floats out as a bell you can win back within this time. */
    bellTime: 8,
  },

  /** Seconds into a boss fight when its one cloud drifts in. */
  bossCloud: 8,
  /** Hit points of each stage's boss on the first loop. */
  bossHp: [230, 360, 380, 370, 400, 420, 430, 250, 550, 610, 300, 920, 750, 750, 850, 1000, 1020, 1030, 1050, 1080],
  midBoss: { hp: [67, 94, 31, 99, 113, 121, 73, 124, 141, 154, 144, 218, 215, 216, 185, 241, 237, 237, 236, 135], loopGrowth: 0.08, bonus: 10000, leavesAfter: 50 },

  /** Milliseconds of vibration; 0 turns one off. */
  haptics: { bell: 12, phase: 15, bomb: 30, burst: 50, shield: [70, 40, 40], hurt: [130, 50, 220] },
};
