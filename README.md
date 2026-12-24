# Polybell

**[Play it in your browser](https://canaroo.github.io/polybell/)**

A whimsical vector cute-'em-up for the browser. Juggle bells, bomb toy tanks and
defeat a disco teapot. It installs as an app, runs offline, and has no ads,
trackers, external assets or runtime dependencies.

## Run it

```bash
npm install
npm run dev       # local development
npm run build     # typecheck, then build to dist/
npm run preview   # serve dist/, including the service worker
```

`dist/` is a static site that works from any folder or sub-path. Installing it
and playing offline require HTTPS (or `localhost`).

The version shown on the title and pause screens comes from `package.json`. To change it, run
`npm version 1.5.0 --no-git-tag-version` before building.

## Controls

| | Keyboard | Touch |
| --- | --- | --- |
| Move | Arrows or WASD | Drag anywhere |
| Shoot | Automatic (Space or Z) | Automatic |
| Bomb the ground | Automatic (X or Shift) | Automatic |
| Star Burst, when full | V | Tap the star |
| Auto shot on/off | C | Pause menu |
| Pause / mute | P or Esc / M | Top-right buttons |

Dragging with the mouse works too. Auto shot and auto bomb start on; both can be turned off in
the pause menu, and a bomb button then appears on touch screens. Auto bomb only drops when a
target is in the sights.

## Bells

There are six clouds in each stage. Shoot a cloud to free a bell. Each hit from the main cannon bounces the bell and
moves it to the next colour; the dot below it shows what comes next, and a bright
halo means it can be hit again. **Fly close and the bell locks:** a white ring closes
around it, your shots pass through, and its colour is yours to catch. Back off and it
unlocks. Only the small glowing core of your ship can be hurt.

| Bell | Effect |
| --- | --- |
| Yellow | Bonus: 500 up to 10,000 while you never drop a bell |
| Blue | Speed |
| White | Wider shot |
| Green | Wingmen |
| Red | Shield that absorbs 3 hits |

Badges with a white rim bounce like bells but never change, and
they last for the whole run.

| Badge | Effect |
| --- | --- |
| Orange | Rapid fire |
| Lime | Bigger, stronger bombs |
| Pink | Gems fly to you from further away |

### Levels and overdrive

Every power has three levels, shown as three steps under its icon at the top of the screen.
Full ones turn gold. Catching a power that is already full starts an **overdrive**: about ten
seconds of something stronger (six for the shield, which makes you untouchable), with a countdown
under the icon, plus 5,000 points that grow to 25,000 for each further one in the stage.

## Gems and the Star Burst

Gems do one thing: fill the star at the bottom left. Tougher enemies drop them, a caught gem
flies into the star, and 24 fill it. The full star wipes enemy fire and hits everything on
screen, and pays 50 points for every shot it wipes out.

## Stages

Ten stages alternate between flying up and flying sideways, and get harder as they go:

1. Pastel Playground
2. Toy Box Bay (sideways)
3. Origami Skyway
4. Moonlit Carnival (sideways)
5. Neon Candy Factory
6. Bathtub Reef (sideways)
7. Clockwork Garden
8. Frosting Peaks (sideways)
9. Midnight Arcade
10. The Grand Music Box (sideways)

Each has a mid-boss, a boss, and one new enemy that arrives alone with its name and a tip, then
returns in tougher company: Yo-Yo, Sea Urchin, Pinwheel, Magic Hat, Jawbreaker, Submarine,
Dragonfly, Snowman, Ghost and Maestro. Any stage you have reached can be started from the title
screen. Boss Rush opens after stage 5, and finishing stage 10 starts a faster loop.

Each stage has three score targets, one star each, and the title screen remembers your best.
Everything adds up: enemies, bells, overdrives, Star Bursts, ships left, and losing none.

Along the way, squadrons fly set routes (zigzags, weaves, loops, splits), some arrive from the
sides or behind with an arrow to warn you, and walls with a single gap have to be threaded.

Bosses match your power: a loaded ship still beats them sooner, but never in seconds. When one is
nearly beaten it makes a **last stand**, an extra attack it hasn't used before.

Beating the mid-boss sets a checkpoint. After a game over you can retry from there with a fresh
score, or restart the whole stage.

You start with 3 ships and earn more by score. When you're hit you lose one power level, which
floats out as a bell you can win back.

## Code map

| File | Holds |
| --- | --- |
| `src/config.ts` | **Every balance number worth tweaking after a playtest** |
| `src/course.ts` | The running order: each stage's name, direction, look and music |
| `src/main.ts` | Loop (fixed 120 Hz step), state machine, HUD, layout |
| `src/foes.ts` | The ten headline enemies and their name cards |
| `src/entities.ts` | World, player, bells, clouds, enemies, particles, collisions |
| `src/bosses.ts` | The boss life cycle, and the three top-down bosses |
| `src/sidebosses.ts` | Bosses and mid-bosses of the sideways stages |
| `src/latebosses.ts` | Bosses and mid-bosses of stages 6 to 10 |
| `src/roster.ts` | Which boss guards which stage |
| `src/minibosses.ts` | The three top-down mid-bosses |
| `src/stages.ts` | Stage timelines and the wave spawner |
| `src/moves.ts` | Formation routes, gates, and the bosses' last stands |
| `src/scenery.ts` | Builds each stage's scenery just ahead of the flight, lights it, then scrolls it |
| `src/lands.ts`, `src/sets.ts` | The landscapes seen from above, and the sideways stage sets: three areas per stage |
| `src/journey.ts` | The map the ship crosses between stages, and the paper ribbons |
| `src/wear.ts` | The small hats enemies wear to match each stage |
| `src/paper.ts` | Cut-paper drawing tools the scenery is made with |
| `src/trims.ts` | Studs, stitches and bulbs that decorate the bosses |
| `src/ship.ts` | The ship and its wingmen |
| `src/haptics.ts` | Vibration |
| `src/grid.ts` | Spring-physics ripples |
| `src/audio.ts` | Synthesised effects and music |
| `src/input.ts` | Keyboard, touch and mouse |
| `src/ui.ts`, `src/style.css` | Menus and touch buttons |
| `src/draw.ts`, `src/font.ts` | Palettes, glow drawing, the vector font |
| `src/storage.ts` | High score, unlocked stages, stars, settings |
| `sw.js`, `manifest.json` | PWA files; `vite.config.ts` fills in the precache list |

### Visual rules

- **Hot rim, bright core means danger.** The `THREAT` colours in `src/draw.ts` are reserved for enemy fire, lasers and attack warnings.
- **Shape backs up colour.** Enemy fire is round, player fire is a thin streak or chevron, your hitbox is a cyan diamond, and ground targets sit on square pads.
- **Paper is scenery, neon is alive.** Everything behind the fight is matt cut paper; ships, enemies and pick-ups glow and have a dark edge. Scenery never copies the shape of an enemy or pick-up from its own stage.
- **Everything alive has a thick dark outline.** Widths are in `outline` in `src/config.ts`. Scenery never gets one, and a light wash keeps it calmer than the fight, most of all in the middle of the screen.
- **Busy edges, calm middle.** Large scenery keeps to the sides, where fewer shots need reading.
- **Layers are strict.** `World.draw` in `src/entities.ts` lists them back to front. Enemy fire is on top of everything except your hitbox.
- **Shadows show height.** Flyers cast a soft offset shadow, and bells cast a wider one the higher they bounce. Ground targets sit flat, smaller and cooler.
- **Shots from the ground climb first.** Small and dim, they can't hurt you; at full size they can.
- **Damage shows on the body.** Big enemies and bosses pale and crack below 50% health, and flicker below 20%.
- **Sideways stages keep the same promises.** Ground targets stand on dark plinths, and flyers cast shade on the ground line.
- **The HUD stays in the top band**, where the ship can't fly.

### Tuning

Start with `src/config.ts`. `difficulty` sets bullet speed, how much each stage adds, wave pace,
how often enemies fire, how often they fire fans and how fast bosses are; gems, boss health, star targets, extra ships, bells, upgrades and
haptics are there too. `match` sets how closely
bosses keep up with a powered-up ship, and `gates` how tight the gaps are. Beyond that:

- **Waves:** each stage is a list of timed calls in `src/stages.ts`, and `SHOWS` there lists its formations, flankers and gates.
- **Enemy health and score:** `DEFS` in `src/entities.ts` and `FOES` in `src/foes.ts`.
- **Starting ships:** `START_LIVES` in `src/entities.ts`.

In development, `window.polybell` exposes the world and a `step(dt)` function, so
a script can simulate play much faster than real time.
