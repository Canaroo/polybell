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

## Controls

| | Keyboard | Touch |
| --- | --- | --- |
| Move | Arrows or WASD | Drag anywhere |
| Shoot | Space or Z | Automatic |
| Bomb the ground | X or Shift | Bomb button, or tap a second finger |
| Star Burst, when charged | V | Burst button |
| Auto-fire on/off | C | Pause menu |
| Pause / mute | P or Esc / M | Top-right buttons |

Dragging with the mouse works too.

## Bells

Shoot a cloud to free a bell. Each hit from the main cannon bounces the bell and
moves it to the next colour; the dot below it shows what comes next, and a bright
halo means it can be hit again. **Fly close and the bell locks:** a white ring closes
around it, your shots pass through, and its colour is yours to catch. Back off and it
unlocks. Only the small glowing core of your ship can be hurt.

| Bell | Effect |
| --- | --- |
| Yellow | Bonus: 500 up to 10,000 while you never drop a bell |
| Blue | Speed, up to 3 |
| White | Twin, then spread shot |
| Green | Wingman, up to 2 |
| Red | Shield that absorbs 3 hits |

Badges with a white rim bounce like bells but never change. Each has two levels, and
they last for the whole run.

| Badge | Effect |
| --- | --- |
| Orange | Rapid fire |
| Lime | Bigger, stronger bombs |
| Pink | Gems fly to you from further away |

## Stages

Five stages alternate between flying up and flying sideways: Pastel Playground, Toy Box
Bay (sideways), Origami Skyway, Moonlit Carnival (sideways) and Neon Candy Factory. In the
sideways stages you see the world from the side, and bombs drop onto the ground below.

## Scoring and power

- **Skim bullets** (graze) for points, multiplier and Star Burst charge.
- **Get close.** Kills made near the target pay double and drop bigger gems.
- **Catch gems** without missing and each is worth more than the last.
- **Star Burst** wipes enemy fire and hits everything on screen. Finishing a stage without it pays a bonus.
- **When you're hit** you lose one power level, which floats out as a bell you can win back. Extra clouds arrive for the next 10 seconds.
- **Star Shards** come from score and gems, and buy ships, trails, wingman styles and Boss Rush in the Hangar. None of them changes damage, speed, lives or scoring.

## Code map

| File | Holds |
| --- | --- |
| `src/config.ts` | **Every balance number worth tweaking after a playtest** |
| `src/course.ts` | The running order: each stage's name, direction, look and music |
| `src/main.ts` | Loop (fixed 120 Hz step), state machine, HUD, layout |
| `src/entities.ts` | World, player, bells, clouds, enemies, particles, collisions |
| `src/bosses.ts` | The boss life cycle, and the three top-down bosses |
| `src/sidebosses.ts` | Bosses and mid-bosses of the sideways stages |
| `src/roster.ts` | Which boss guards which stage, and boss health |
| `src/minibosses.ts` | The three top-down mid-bosses |
| `src/stages.ts` | Stage timelines and the wave spawner |
| `src/scenery.ts` | Scrolling terrain, and the wisps between ground and sky |
| `src/cosmetics.ts` | Hangar catalogue, ships, trails, wingman formations |
| `src/haptics.ts` | Vibration |
| `src/grid.ts` | Spring-physics background |
| `src/audio.ts` | Synthesised effects and music |
| `src/input.ts` | Keyboard, touch and mouse |
| `src/ui.ts`, `src/style.css` | Menus and touch buttons |
| `src/draw.ts`, `src/font.ts` | Palettes, glow drawing, the vector font |
| `src/storage.ts` | High score, Star Shards, unlocks, settings |
| `sw.js`, `manifest.json` | PWA files; `vite.config.ts` fills in the precache list |

### Visual rules

- **Hot rim, bright core means danger.** The `THREAT` colours in `src/draw.ts` are reserved for enemy fire, lasers and attack warnings.
- **Shape backs up colour.** Enemy fire is round, player fire is a thin streak or chevron, your hitbox is a cyan diamond, and ground targets sit on square pads.
- **Layers are strict.** `World.draw` in `src/entities.ts` lists them back to front. Enemy fire is on top of everything except your hitbox.
- **Shadows show height.** Flyers cast a soft offset shadow, and bells cast a wider one the higher they bounce. Ground targets sit flat, smaller and cooler.
- **Shots from the ground climb first.** Small and dim, they can't hurt you; at full size they can.
- **Damage shows on the body.** Big enemies and bosses pale and crack below 50% health, and flicker below 20%.
- **Sideways stages keep the same promises.** Ground targets stand on dark plinths, and flyers cast shade on the ground line.
- **The HUD stays in the top band**, where the ship can't fly.

### Tuning

Start with `src/config.ts`: shadows, bomb scale, graze radius, chain timer, gems, power
loss, extra ships, mid-boss health, shard rates and haptics all live there. Beyond that:

- **Waves:** each stage is a list of timed calls in `src/stages.ts`.
- **Enemy health and score:** `DEFS` in `src/entities.ts`.
- **Overall bullet speed:** `World.speedMul` in `src/entities.ts`.
- **Boss health:** `BOSS_HP` in `src/roster.ts`.
- **Bell lock distance and upgrade strength:** `bell` and `charms` in `src/config.ts`.
- **Starting ships:** `START_LIVES` in `src/entities.ts`.
- **Hangar prices:** `CATALOG` in `src/cosmetics.ts`.

In development, `window.polybell` exposes the world and a `step(dt)` function, so
a script can simulate play much faster than real time.
