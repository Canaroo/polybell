# Polybell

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
| Auto-fire on/off | C | Pause menu |
| Pause / mute | P or Esc / M | Top-right buttons |

Dragging with the mouse works too.

## Bells

Shoot a cloud to free a bell. Each hit from the main cannon bounces the bell and
moves it to the next colour; the dot below it shows what comes next, and a bright
halo means it can be hit again. Only the small glowing core of your ship can be hurt.

| Bell | Effect |
| --- | --- |
| Yellow | Bonus: 500 up to 10,000 while you never drop a bell |
| Blue | Speed, up to 3 |
| White | Twin, then spread shot |
| Green | Wingman, up to 2 |
| Red | Shield that absorbs 3 hits |

## Code map

| File | Holds |
| --- | --- |
| `src/main.ts` | Loop (fixed 120 Hz step), state machine, HUD, layout |
| `src/entities.ts` | World, player, bells, clouds, enemies, particles, collisions |
| `src/bosses.ts` | The three bosses and their attack patterns |
| `src/stages.ts` | Stage timelines and the wave spawner |
| `src/grid.ts` | Spring-physics background |
| `src/audio.ts` | Synthesised effects and music |
| `src/input.ts` | Keyboard, touch and mouse |
| `src/ui.ts`, `src/style.css` | Menus and touch buttons |
| `src/draw.ts`, `src/font.ts` | Palettes, glow drawing, the vector font |
| `src/storage.ts` | High score, unlocked stages, settings |
| `sw.js`, `manifest.json` | PWA files; `vite.config.ts` fills in the precache list |

### Visual rules

- **Hot rim, bright core means danger.** The `THREAT` colours in `src/draw.ts` are reserved for enemy fire, lasers and attack warnings.
- **Shape backs up colour.** Enemy fire is round, player fire is a thin streak or chevron, your hitbox is a cyan diamond, and ground targets sit on square pads.
- **Layers are strict.** `World.draw` in `src/entities.ts` lists them back to front. Enemy fire is on top of everything except your hitbox.
- **The HUD stays in the top band**, where the ship can't fly.

### Tuning

- **Waves:** each stage is a list of timed calls in `src/stages.ts`.
- **Enemy health and score:** `DEFS` in `src/entities.ts`.
- **Overall bullet speed:** `World.speedMul` in `src/entities.ts`.
- **Boss health:** `BOSS_HP` in `src/bosses.ts`.
- **Lives:** `START_LIVES` and `LIFE_AT` in `src/entities.ts`.

In development, `window.polybell` exposes the world and a `step(dt)` function, so
a script can simulate play much faster than real time.
