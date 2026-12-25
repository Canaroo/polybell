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
`npm version 1.14.1 --no-git-tag-version` before building.

## Controls

| | Keyboard | Touch |
| --- | --- | --- |
| Move | Arrows or WASD | Drag anywhere |
| Shoot | Automatic (Space or Z) | Automatic |
| Bomb the ground | Automatic (X or Shift) | Automatic |
| Flow State, when full | V | Tap the blue heart |
| Auto shot on/off | C | Pause menu |
| Pause / mute | P or Esc / M | Top-right button; sound is in the pause menu |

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
| Pink | Heart magnet: hearts fly to you from further away |
| Violet | Backfire: every shot also fires behind you |

Three of them drift through every stage, dealt in turn, so all four turn up equally often.

### Levels and overdrive

Every power you own has a big badge at the top of the screen with its name, level and three bars.
At level 3 it turns gold and says MAX. Catching a power that is already full starts an **overdrive**: about ten
seconds of something stronger (six for the shield, which makes you untouchable), with a countdown
on its badge, plus 5,000 points that grow to 25,000 for each further one in the stage.

## Hearts and the Flow State

Neon blue hearts do one thing: fill the Flow State meter at the bottom left. The moment you catch one it bursts at your ship, and only a few pale sparks run down to the meter: anything still blue and heart-shaped is still yours to catch. Tougher enemies drop
them, and 16 fill it. The first time it is ready, the game slows a little and a paper tag points at the button; after
that it never interrupts. Use it at once or save it. It clears the screen, paying 50 points for every shot it wipes out, and then for
5.75 seconds nothing can hurt you and anything your glow touches pops. A folded paper frame pulses with your
multiplier around the screen. A shrinking ring shows the time left. One Flow State takes a big bite out of a boss
(around a third of its health, or a bit over half for a mid-boss), never the whole thing.

## The ghost partner

Beat a mid-boss and a ghost of your own ship floats out. Catch it and it holds hands with you,
copies every move and fires everything you fire, until you lose a ship. Then: poof.

## Stages

Twenty stages, some flown up the screen and some sideways, get harder as they go:

| | Stage | Direction | Tune carried by |
| --- | --- | --- | --- |
| 1 | Pastel Playground | Up | Recorder |
| 2 | El Paso, Texas | Sideways | The city's own band |
| 3 | New York City | Sideways | The city's own band |
| 4 | Detroit, Michigan | Up | The city's own band |
| 5 | Los Angeles | Sideways | The city's own band |
| 6 | Blue Plate Diner | Up | Twangy guitar |
| 7 | Toy Box Bay | Sideways | Kazoo |
| 8 | Origami Skyway | Up | Koto |
| 9 | Cartridge Kingdom | Sideways | 8-bit chip |
| 10 | The Paintbox Gallery | Up | Clarinet |
| 11 | Moonlit Carnival | Sideways | Steam organ |
| 12 | Neon Candy Factory | Up | Blown bottles |
| 13 | Bathtub Reef | Sideways | Steel pan |
| 14 | Clockwork Garden | Up | Harpsichord |
| 15 | Frosting Peaks | Sideways | Accordion |
| 16 | Midnight Arcade | Up | Talk box |
| 17 | Thunder Rock Festival | Sideways | Overdriven guitar |
| 18 | Holiday Mash-Up | Up | Theremin and sleigh bells |
| 19 | Storybook Library | Sideways | Oboe |
| 20 | The Grand Music Box | Sideways | Harp |

El Paso has a cast of its own: bats, tumbleweeds, hot chiles, roadrunners, armadillos and scorpions,
then the Big Boot and Sheriff Rattler, below the Franklin Mountains and their star.

The other cities do too: New York has the Hot Dog Cart and the Big Slice, a whole pizza that loses a slice every time you take an eighth of its health, Detroit the Robot Arm and the
Muscle Car, and Los Angeles the Movie Camera and the Hollywood Diva.

Six more places have three enemies each and two bosses of their own: the diner (Waffle Iron, Triple Decker), the cartridge
(Cartridge Chomper, Pixel Dragon), the gallery (Palette, Masterpiece), the festival (Drum Kit, Headliner), the holidays
(Count Pumpkinclaus, Merry Mash-Up) and the library (Bookworm, Big Bad Book).

Every other stage has a mid-boss, a boss, and one new enemy that arrives alone, then
returns in tougher company: Yo-Yo, Sea Urchin, Pinwheel, Magic Hat, Jawbreaker, Submarine,
Dragonfly, Snowman, Ghost and Maestro. Any stage you have reached can be started from the
stage map. Boss Rush, also on the map, opens after stage 5, and finishing stage 20 starts a faster loop.

Each stage has three score targets, one star each, and the stage map remembers your best.
Everything adds up: enemies, bells, overdrives, Flow States, ships left, and losing none.

A stage boss gives you a runway: the music winds down, a siren sounds, and for about 8 seconds the lights are low,
the tension builds and a row of lamps counts down to the curtain, with a cloud to shoot for one last bell. On a retry it
takes 4.5 seconds, a mid-boss gets 3, and a Boss Rush barely waits at all (`lead` in `src/config.ts`).

Along the way, squadrons fly set routes (zigzags, weaves, loops, splits), some arrive from the
sides or behind with an arrow to warn you, and the scenery itself pinches in, leaving one gap to thread: canyon cliffs in El Paso, scaffolding in New York,
palm trees in Los Angeles. Every stage has its own shapes, and the same bright edge shows exactly what is solid.

Between stages, and when you press PLAY, the ship flies the map to the next one. Tap to skip. The **stage map** on the
title screen is the same map: each stop shows its stars and whether Crouton has been found there. Tap a stop to send the
ship to it, and tap again (or FLY) to start. Stops you haven't reached are dark and locked.

Each boss gets an entrance with scenery from its own stage: the full show the first time you meet it, a short one
after that. Its name card then slides down to become the health bar at the bottom of the screen.

Boss fights come in **rounds**: three for a boss, two for a mid-boss, marked by notches on the health bar. Between rounds
the boss shrugs off shots for a moment, clears the air, and comes back faster with an attack it hasn't used before. The
last round adds another. Later bosses take longer than early ones.

Bosses match your power: a loaded ship still beats them sooner, but no burst of shots can skip a round. If a fight drags on
well past its usual length, the boss tires and takes more damage.

Beating the mid-boss turns the stage: the light has been warming towards evening, and now night is drawn across the screen
like a torn sheet of paper, with lamps, windows and stars coming on behind it. Each stage has its own version (the lights go
out in the arcade, the reef glows, the northern lights come up over the peaks), and the two that open in the dark, the
carnival and the holiday mash-up, end at daybreak. The drums soften until the boss arrives. A retry from the checkpoint
starts after the turn.

Beating the mid-boss sets a checkpoint. After a game over you can retry from there with a fresh
score, or restart the whole stage.

The game keeps pace with your firepower. The more power levels you carry, Overdrive included, the thicker the waves, the
faster the shots and the tougher the enemies. Lose a power and it eases off.

You start with 3 ships and earn more by score. When you're hit you lose one power level, which
floats out as a bell you can win back.

## Saving

The game saves itself at the start of every stage and at every checkpoint. **SAVE & QUIT** in the pause menu goes back to the
title, where **CONTINUE** picks the game up from that point with the ships, powers and score you had there. Ships lost since then stay
lost. Closing the app does the same. A game over ends the saved game, and Boss Rush runs aren't saved.

**SAVE CODE** on the title screen moves everything to another device: send yourself the link, or type the code. It carries the stages
you have opened, stars, Crouton sightings, records and the game in progress. Loading one never takes anything away: the better of the two is kept, and only a game in progress is replaced, after asking. Nothing is sent to
a server; the code is the save. On an iPhone, the home-screen app keeps its saves apart from Safari's, so type or paste
the code inside the app.

## Crouton

A grey and white tabby lives in the background of every stage. Fly close and she looks up and meows, for a small bonus
once a flight. Each stage where you have found her gets a paw print on the stage map,
and during play the badge beside the stage number turns from an empty outline to a pink paw.

## The Screening Room

A first launch opens with a short scene in Marfa, Texas, then goes straight into stage 1. It can be skipped,
and watched again from the Screening Room on the title screen.

## Code map

| File | Holds |
| --- | --- |
| `src/config.ts` | **Every balance number worth tweaking after a playtest** |
| `src/course.ts` | The running order: each stage's name, direction, look and music |
| `src/main.ts` | Loop (fixed 120 Hz step), state machine, HUD, layout |
| `src/foes.ts` | The headline enemies |
| `src/crouton.ts` | The cat: her coat, her poses, and her places in every stage |
| `src/guests.ts`, `src/guestbosses.ts` | Enemies and bosses of the diner, cartridge, gallery, festival, holidays and library |
| `src/newlands.ts`, `src/cartridge.ts`, `src/festival.ts`, `src/storybook.ts` | Their scenery |
| `src/instruments.ts` | Which instrument carries each stage's tune, and how loud |
| `src/run.ts` | A game in progress, and save codes |
| `src/alarm.ts` | The warning before a boss: tape across the screen, then a row of lamps counting down |
| `src/theatre.ts` | Boss entrances |
| `src/regalia.ts` | The rosette behind each boss |
| `src/damage.ts` | Wear and tear: what breaks on each boss, and how |
| `src/placard.ts` | The die-cut card behind every message |
| `src/bands.ts` | The music for New York, Detroit and Los Angeles, and the four bars before a boss, written out in parts |
| `src/locals.ts`, `src/desert.ts`, `src/paso.ts` | El Paso: its enemies, its two bosses, its scenery |
| `src/newyork.ts`, `src/losangeles.ts`, `src/lands.ts` | City scenery (Detroit is with the other top-down stages) |
| `src/citizens.ts`, `src/citybosses.ts` | The three cities' enemies and bosses |
| `src/walls.ts` | The obstacles for every stage: one outline each, used for both drawing and collisions |
| `src/intro.ts` | The Marfa scene |
| `src/spirit.ts` | Hearts, the Flow State's glow, the ghost partner, the flying piggy and the rocket |
| `src/badges.ts` | The power badges at the top of the screen |
| `src/entities.ts` | World, player, bells, clouds, enemies, particles, collisions |
| `src/bosses.ts` | The boss life cycle, and the three top-down bosses |
| `src/sidebosses.ts` | Bosses and mid-bosses of the sideways stages |
| `src/latebosses.ts` | Bosses and mid-bosses of the reef, garden, peaks, arcade and music box |
| `src/roster.ts` | Which boss guards which stage |
| `src/minibosses.ts` | The three top-down mid-bosses |
| `src/stages.ts` | Stage timelines and the wave spawner |
| `src/moves.ts` | Formation routes, gates, and the bosses' last stands |
| `src/scenery.ts` | Builds each stage's scenery just ahead of the flight, lights it, then scrolls it |
| `src/lands.ts`, `src/sets.ts` | The landscapes seen from above, and the sideways stage sets: three areas per stage |
| `src/journey.ts` | The map the ship crosses between stages, and the paper ribbons |
| `src/wear.ts` | The small hats enemies wear to match each stage |
| `src/nightfall.ts` | The light of each stage before and after its mid-boss, and what hangs in the sky afterwards |
| `src/paper.ts` | Cut-paper drawing tools the scenery is made with |
| `src/trims.ts` | Studs, stitches and bulbs that decorate the bosses |
| `src/ship.ts` | The ship and its wingmen |
| `src/haptics.ts` | Vibration |
| `src/grid.ts` | Spring-physics ripples |
| `src/audio.ts` | Synthesised effects and music |
| `src/input.ts` | Keyboard, touch and mouse |
| `src/ui.ts`, `src/style.css` | Menus and touch buttons |
| `src/draw.ts`, `src/font.ts` | Palettes, glow drawing, the vector font |
| `src/storage.ts` | High score, unlocked stages, stars, settings, the game in progress |
| `sw.js`, `manifest.json` | PWA files; `vite.config.ts` fills in the precache list |

### Visual rules

After changing scenery or an enemy, run `node tools/contrast.mjs` with the dev server on port 5199. It plays every stage
and fails if any enemy is hard to tell from what's behind it. It needs Playwright.

- **Hot rim, bright core means danger.** The `THREAT` colours in `src/draw.ts` are reserved for enemy fire, lasers and attack warnings.
- **Shape backs up colour.** Enemy fire is round, player fire is a thin streak or chevron, your hitbox is a cyan diamond, and ground targets sit on square pads.
- **Paper is scenery, neon is alive.** Everything behind the fight is matt cut paper; ships, enemies and pick-ups glow and have a dark edge. Scenery never copies the shape of an enemy or pick-up from its own stage.
- **A bright edge means it's live.** Your ship, enemies and bosses have a thick dark outline with a thin bright line outside it, so they stand out on pale and dark scenery alike. Widths are `outline` and `rim` in `src/config.ts`. Scenery never gets either.
- **Scenery stands back.** Its colours are faded toward the ground or sky behind it by `calm` in `src/config.ts`, more in the stages packed with bright props. A light wash on top is strongest in the middle of the screen.
- **The ship never fades.** While nothing can hurt it, a cyan ring turns around it and closes in as the time runs out.
- **Busy edges, calm middle.** Large scenery keeps to the sides, where fewer shots need reading.
- **Layers are strict.** `World.draw` in `src/entities.ts` lists them back to front. Enemy fire is on top of everything except your hitbox.
- **Shadows show height.** Flyers cast a soft offset shadow, and bells cast a wider one the higher they bounce. Ground targets sit flat, smaller and cooler.
- **Shots from the ground climb first.** Small and dim, they can't hurt you; at full size they can.
- **Damage shows on the body.** Big enemies crack below 50% health and flicker below 20%. Each boss breaks in three steps the way its material would (china chips, tin dents, plush splits at the seams, glass stars), always cut to the part it is on and never across the face.
- **Sideways stages keep the same promises.** Ground targets stand on dark plinths, and flyers cast shade on the ground line.
- **The HUD stays in the top band**, where the ship can't fly.
- **Menus are card, the fight is neon.** Buttons are tilted paper tabs that press flat, and screens slide off as loose sheets. Nothing in the fight tilts or carries texture.
- **On and off never rely on colour.** Switches show a tick or a cross, and unearned stars are outlined.

### Tuning

Start with `src/config.ts`. `difficulty` sets bullet speed, how much each stage adds, wave pace,
how often enemies fire, how often they fire fans and how fast bosses are; hearts, the Flow State, the ghost, boss health, star targets, extra ships, bells, upgrades and
haptics are there too. `match` sets how closely
everything keeps up with a powered-up ship, `bout` how long boss fights last, and `gates` how tight the gaps are. Beyond that:

- **Waves:** each stage is a list of timed calls in `src/stages.ts`, and `SHOWS` there lists its formations, flankers and gates.
- **Enemy health and score:** `DEFS` in `src/entities.ts` and `FOES` in `src/foes.ts`.
- **Starting ships:** `START_LIVES` in `src/entities.ts`.

In development, `window.polybell` exposes the world and a `step(dt)` function, so
a script can simulate play much faster than real time.
