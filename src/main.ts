import { drawAlarm } from './alarm';
import { audio } from './audio';
import { TUNING } from './config';
import { COURSE, LAST } from './course';
import { drawShip } from './ship';
import { C, THREAT, clamp, rand, reg, type G } from './draw';
import { DEFS, W, World, drawBell, fmt } from './entities';
import { text, textWidth } from './font';
import { notice, placard } from './placard';
import { reach } from './walls';
import { beats, drawBill, drawShow, over, pennants, rehearse, ringAround, type Bar, type Show } from './theatre';
import { TRIP, drawJourney, drawMap, iris, ribbon } from './journey';
import { drawBadges, drawPaw, pawBadge } from './badges';
import { FLOW, drawHeart } from './spirit';
import { Input } from './input';
import { INTRO, drawIntro, endIntro, startIntro, stepIntro, stillOf } from './intro';
import { place } from './moves';
import { decode, encode, unpack, type Run } from './run';
import { StageRunner } from './stages';
import { persist, save } from './storage';
import { UI } from './ui';

type State = 'title' | 'map' | 'intro' | 'travel' | 'playing' | 'boss' | 'clear' | 'gameover';

const STEP = 1 / 120;
/** Height of the HUD band, in game units. */
const BAND = 96;
/** Everything in the world is laid out for a band of 64, so the rest counts as part of the notch. */
const EXTRA = BAND - 64;
let notch = 0, badgeRight = W;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const cabinet = document.getElementById('cabinet')!;
const canvas = document.getElementById('game') as HTMLCanvasElement;
const g = canvas.getContext('2d', { alpha: false })!;

/** A newer version has been downloaded: switch to it as soon as no game is running. */
let stale = false;
let state: State = 'title';
let paused = false;
let runner: StageRunner | null = null;
/** Seconds since the current state began, and since the stage began. */
let stateT = 0, stageT = 0;
let toast = { s: '', t: 9 };
/** Stage time of the first heart ever caught, to explain it; -1 before that. */
let heartHint = -1;
let newBest = false;
/** Boss Rush: every boss back to back, against the clock. */
let rush = false, rushTime = 0;
/** The current stage was started from its checkpoint. */
let fromCheckpoint = false;
/** ...with a clean score, so its stars are out of reach. */
let partial = false;
let scale = 1, left = 0, top = 0;
/** Upper limit on canvas pixels per CSS pixel; lowered if the device struggles. */
let quality = 3;
/** Where notices hang, in game units: below the HUD and, on touch, below its buttons. */
let noticeY = 64;
const MAX_PIXELS = 3.6e6;

const inPlay = () => (state === 'playing' || state === 'boss') && !paused;

const world = new World({
  gameOver() {
    state = 'gameover';
    stateT = 0;
    if (!rush) save.run = null;
    audio.music(null);
    audio.over();
    recordScore();
  },
  midDown() {
    if (state !== 'playing') return;
    mark(true);
    world.banner('CHECKPOINT', 'RETRY FROM HERE', C.mint);
    audio.checkpoint();
    audio.turn();
    audio.evening(true);
  },
  bossDown() {
    if (state === 'gameover') return; // a last stray shot can outlive the ship
    state = 'clear';
    stateT = 0;
    if (!rush) showClear();
    else if (world.stage < LAST) startStage(world.stage + 1, 0);
    else rushDone();
  },
});
const input = new Input({
  view: () => ({ scale, left, top }),
  playing: inPlay,
  onPause: togglePause,
  onMute: toggleMute,
  onToggle: (s) => (toast = { s, t: 0 }),
});
const ui = new UI(document.getElementById('ui')!, togglePause, toggleMute);
input.bindBomb(ui.bomb);
input.bindFlow(ui.burst);

// --- layout --------------------------------------------------------------------
/** Probes env(safe-area-inset-*), which only CSS can read. */
function inset(side: 'top' | 'bottom'): number {
  const d = document.createElement('div');
  d.style.cssText = `position:fixed;visibility:hidden;height:env(safe-area-inset-${side},0px)`;
  document.body.append(d);
  const h = d.offsetHeight;
  d.remove();
  return h;
}
/** 3:4 cabinet on wide screens; on phones the playfield grows taller to fill the display. */
function resize() {
  const vw = innerWidth, vh = innerHeight;
  if (!vw || !vh) return;
  const H = Math.round(clamp((W * vh) / vw, 800, 1340));
  const full = Math.abs((W * vh) / vw - H) < 1;
  scale = Math.min(vw / W, vh / H) * (full ? 1 : vh > 560 ? 0.97 : 1);
  // Snap the cabinet to whole device pixels: a half-pixel offset would blur every line.
  const px = devicePixelRatio || 1, snap = (v: number) => Math.round(v * px) / px;
  const w = snap(W * scale), h = snap(H * scale);
  left = snap((vw - w) / 2);
  top = snap((vh - h) / 2);
  // Beside a letterboxed touch screen there is room to move the buttons off the playfield.
  const gutter = left >= 84 && matchMedia('(pointer: coarse)').matches;
  cabinet.style.cssText = `left:${left}px;top:${top}px;width:${w}px;height:${h}px`;
  cabinet.classList.toggle('framed', !full);
  cabinet.classList.toggle('gutter', gutter);
  const st = Math.max(0, inset('top') - top), sb = Math.max(0, inset('bottom') - top);
  cabinet.style.setProperty('--u', `${scale}px`);
  cabinet.style.setProperty('--st', `${st}px`);
  cabinet.style.setProperty('--sb', `${sb}px`);
  notch = st / scale;
  world.safeTop = notch + EXTRA;
  world.safeBottom = sb / scale;
  // Side views keep the ground, and its targets, above the touch buttons.
  const touch = matchMedia('(pointer: coarse)').matches && !gutter;
  world.dock = touch ? (Math.max(18 * scale, 14) + Math.max(96 * scale, 64)) / scale + 6 : 0;
  const corner = matchMedia('(pointer: coarse)').matches && !gutter ? 54 / scale : 0;
  noticeY = notch + Math.max(BAND, corner);
  const dpr = Math.min(px, quality, Math.max(1, Math.sqrt(MAX_PIXELS / (w * h))));
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  if (world.H !== H) world.setHeight(H);
  badgeRight = clamp((ui.pauseEdge() - cabinet.getBoundingClientRect().x) / scale - 2, 380, W);
  // Where the Flow State button really is, so hearts can fly to it.
  const b = ui.meterBox(), c = cabinet.getBoundingClientRect();
  world.meter = { x: (b.x - c.x) / scale, y: (b.y - c.y) / scale };
}
addEventListener('resize', resize);
addEventListener('orientationchange', resize);

// --- flow ----------------------------------------------------------------------
function recordScore() {
  newBest = false;
  if (rush) return; // timed runs have their own record
  newBest = world.score > save.hi;
  if (newBest) save.hi = world.score;
  persist();
}
function goTitle() {
  recordScore();
  state = 'title';
  stateT = 0;
  paused = false;
  runner = null;
  world.clear();
  world.beginStage(0, 0);
  world.quiet = true;
  world.player.dead = Infinity;
  world.score = 0;
  audio.duck(false);
  audio.music('title');
  titleMenu();
  if (stale) location.reload();
}
const titleMenu = () => {
  state = 'title';
  ui.title({ start: () => fresh(() => depart(0)), resume: save.run && { at: whereabouts(save.run), go: resume }, map: openMap, scenes: screening, code: () => codeMenu() });
};
// --- saving --------------------------------------------------------------------
const whereabouts = (r: Run) => `${r.loop ? `LOOP+${r.loop}  ` : ''}STAGE ${r.stage + 1}${r.checkpoint ? ' CHECKPOINT' : ''}`;
/** Remembers the game from here on. It happens by itself at the start of every stage and at every checkpoint. */
function mark(checkpoint: boolean) {
  if (rush) return;
  save.run = world.snapshot(checkpoint);
  persist();
}
/** On the way out: ships lost since the last mark stay lost. */
function leave() {
  if (rush || !save.run || (state !== 'playing' && state !== 'boss')) return;
  save.run.lives = Math.max(1, Math.min(save.run.lives, world.lives));
  persist();
}
function resume() {
  const r = save.run;
  if (!r) return titleMenu();
  rush = false;
  world.restore(r);
  startStage(r.stage, r.loop, r.checkpoint, r);
}
/** A new game takes the place of a saved one, so ask first if there is anything to lose. */
function fresh(go: () => void) {
  const r = save.run;
  if (!r || (!r.stage && !r.loop && !r.checkpoint)) return go();
  state = 'title';
  ui.ask({ title: 'START OVER?', lines: ['YOU HAVE A SAVED GAME:', whereabouts(r), 'A NEW GAME TAKES ITS PLACE'], yes: ['NEW GAME', go], no: ['KEEP IT', titleMenu] });
}
function codeMenu(problem = '') {
  const any = save.unlocked > 1 || save.hi > 0 || save.run, code = any ? encode({ ...save, flow: save.flow === 2 }) : '';
  ui.code({ code, link: `${location.origin}${location.pathname}#save=${code}`, problem, load: offer, back: titleMenu });
}
/** Says what is in a code before anything changes. */
function offer(text: string) {
  const p = decode(text);
  if (!p) return codeMenu('THAT CODE DOESN\'T WORK. CHECK IT AGAIN');
  const count = (n: number) => n.toString(2).replace(/0/g, '').length;
  ui.ask({
    title: 'LOAD THIS SAVE?',
    rows: [
      ['STAGES OPEN', `${p.unlocked} OF ${COURSE.length}`],
      ['STARS', String(p.stars.reduce((a, b) => a + count(b), 0))],
      ['CROUTON FOUND', String(count(p.cat))],
      ['BEST SCORE', fmt(p.hi)],
      ...(p.run ? [['SAVED GAME', whereabouts(p.run)] as [string, string]] : []),
    ],
    lines: ['WHAT YOU EARNED HERE IS KEPT', ...(p.run && save.run ? [`IT REPLACES YOUR GAME AT ${whereabouts(save.run)}`] : [])],
    yes: ['LOAD', () => {
      unpack(save, p);
      persist();
      audio.fanfare();
      titleMenu();
    }],
    no: ['CANCEL', titleMenu],
  });
}
/** Opened from a save link: offer what it carries, and take it out of the address so it isn't offered again. */
function linked() {
  const code = /[#&]save=([^&]+)/.exec(location.hash)?.[1];
  if (!code) return false;
  history.replaceState(null, '', location.pathname + location.search);
  if (state !== 'title') {
    leave();
    goTitle();
  }
  offer(code);
  return true;
}
addEventListener('hashchange', linked);
/** Choosing a stage: the journey map, with the ship standing at the chosen stop. */
const atlas = { at: 0, from: 0, pick: 0, since: 9, shut: 0 };
function openMap() {
  state = 'map';
  stateT = 0;
  const pick = save.unlocked - 1;
  Object.assign(atlas, { at: pick, from: pick, pick, since: 9, shut: 0 });
  ui.map({ pick, choose, go: () => (atlas.shut ||= STEP), back: titleMenu, rush: startRush });
}
function choose(i: number) {
  if (i === atlas.pick || atlas.shut) return;
  Object.assign(atlas, { from: atlas.at, pick: i, since: 0 });
  audio.tick();
}
function stepMap(dt: number) {
  const { from, pick } = atlas, d = pick - from;
  atlas.since += dt;
  const k = calm.matches ? 1 : clamp(atlas.since / Math.min(1, 0.3 + Math.abs(d) * 0.11), 0, 1);
  atlas.at = from + d * k * k * (3 - 2 * k);
  if (atlas.shut && (atlas.shut += dt) > 0.5) fresh(() => newGame(pick));
}
/** Everything there is to watch. The opening is unlocked from the start. */
const SCENES = [{ name: 'THE SHOE HEIST', place: 'MARFA, TEXAS', still: () => stillOf() }];
function screening() {
  ui.scenes({ list: SCENES.map((s) => ({ ...s, still: s.still(), play: () => watch(goTitle) })), back: titleMenu });
}
/** Plays the opening scene, then goes on to `after`, whether it ran to the end or was skipped. */
let after: () => void = goTitle;
function watch(then: () => void) {
  after = then;
  state = 'intro';
  stateT = 0;
  audio.music('intro');
  startIntro();
  ui.scene(endScene);
}
function endScene() {
  if (state !== 'intro') return;
  save.intro = true;
  persist();
  endIntro();
  after();
}
function startRush() {
  rush = true;
  rushTime = 0;
  world.newGame(LAST);
  startStage(0, 0);
}
const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
function rushDone() {
  const best = !save.rush || rushTime < save.rush;
  if (best) save.rush = rushTime;
  persist();
  audio.music(null);
  audio.fanfare();
  ui.clear({
    title: 'BOSS RUSH CLEAR!',
    rows: [[best ? 'NEW BEST TIME' : 'TIME', clock(rushTime)], ...(best ? [] : [['BEST', clock(save.rush)] as [string, string]])],
    next: 'GO AGAIN',
    go: startRush,
    quit: goTitle,
  });
}
function newGame(stage: number) {
  rush = false;
  world.newGame(stage);
  startStage(stage, 0);
}
/** A new game from PLAY flies in from the corner of the map first. */
function depart(stage: number) {
  rush = false;
  world.newGame(stage);
  travel(stage, 0);
}
/** Across the map to the next stage; a tap skips ahead. */
let next = 0, nextLoop = 0;
function travel(stage: number, loop: number) {
  if (calm.matches) return startStage(stage, loop);
  next = stage;
  nextLoop = loop;
  state = 'travel';
  stateT = 0;
  ui.close();
  input.release();
  audio.voyage();
}
const arrive = () => startStage(next, nextLoop);
const skip = () => state === 'travel' && stateT > 0.5 && (stateT = Math.max(stateT, TRIP - 0.5));
function startStage(stage: number, loop: number, checkpoint = false, from?: Run) {
  state = 'playing';
  stateT = stageT = 0;
  heartHint = -1;
  paused = false;
  world.beginStage(stage, loop);
  if (from) world.rejoin(from);
  else mark(checkpoint);
  show = null;
  foe.met = null;
  world.quiet = false;
  runner = new StageRunner(stage, loop, rush, checkpoint, faced === `${stage}.${loop}`);
  world.route(runner.flight.seconds, runner.flight.from);
  fromCheckpoint = checkpoint;
  partial = checkpoint && !from;
  input.release();
  ui.close();
  audio.duck(false);
  audio.music(COURSE[stage].music);
  audio.evening(world.second);
}
function showClear() {
  faced = '';
  const { stage, loop } = world;
  const { ship, noLoss } = TUNING.finish, goals = TUNING.stars[stage];
  const fought = world.stagePoints - world.bellPoints;
  const ships = world.lives * ship, clean = world.shipsLost ? 0 : noLoss;
  world.addScore(ships + clean);
  const points = world.stagePoints, won = goals.filter((n) => points >= n).length;
  const had = save.stars[stage];
  save.stars[stage] |= (1 << won) - 1;
  if (stage < LAST) save.unlocked = Math.max(save.unlocked, stage + 2);
  const last = stage === LAST;
  // From here a saved game goes on to the next stage.
  save.run = { ...world.snapshot(false), stage: last ? 0 : stage + 1, loop: last ? loop + 1 : loop, points: 0, lost: false };
  recordScore();
  audio.music(null);
  audio.fanfare();
  const rows: [string, string][] = [['ENEMIES AND BOSSES', fmt(fought)], ['BELLS AND OVERDRIVE', fmt(world.bellPoints)], ['SHIPS LEFT', fmt(ships)]];
  if (clean) rows.push(['NO SHIPS LOST', fmt(clean)]);
  rows.push(['CROUTON', save.cat & (1 << stage) ? 'FOUND' : 'STILL HIDING']);
  ui.clear({
    title: last ? (loop ? `LOOP ${loop} CLEAR!` : 'YOU DID IT!') : 'STAGE CLEAR!',
    rows,
    stars: { points, goals, had, checkpoint: partial },
    next: last ? `START LOOP+${loop + 1}` : 'NEXT STAGE',
    go: () => travel(last ? 0 : stage + 1, last ? loop + 1 : loop),
  });
}
function togglePause() {
  if (state !== 'playing' && state !== 'boss') return;
  paused = !paused;
  input.release();
  audio.duck(paused);
  // Straight back into the fight: no card sliding across the bullets.
  if (!paused) return ui.close(true);
  ui.pause({
    resume: togglePause,
    kept: save.run && !rush ? whereabouts(save.run) : '',
    quit() {
      leave();
      goTitle();
    },
  });
}
function toggleMute() {
  const on = !(save.music || save.sfx);
  save.music = save.sfx = on;
  persist();
  audio.unlock();
  audio.applyVolumes();
  ui.syncMute();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    leave();
    if (inPlay()) togglePause();
    audio.suspend();
  } else audio.unlock();
});
addEventListener('blur', () => inPlay() && togglePause());
for (const type of ['pointerup', 'keydown']) addEventListener(type, () => audio.unlock());
for (const type of ['pointerdown', 'keydown']) addEventListener(type, skip);

// --- simulation ------------------------------------------------------------------
function step(dt: number) {
  stateT += dt;
  if (rush && inPlay() && !world.boss?.dying) rushTime += dt;
  toast.t += dt;
  if (state === 'travel') {
    if (stateT >= TRIP) arrive();
    return;
  }
  if (state === 'map') return stepMap(dt);
  if (state === 'intro') {
    stepIntro(dt, stateT);
    if (stateT >= INTRO) endScene();
    return;
  }
  world.update(dt, input);
  const dark = state !== 'playing' || !runner || world.boss ? 0 : runner.warning > 0.3 ? 1 : runner.near >= 0 ? 0.45 : 0;
  world.dread += clamp(dark - world.dread, -dt * 1.6, dt * 0.9);
  if (show && ((show.t += dt), over(show) || !world.boss)) show = null;
  if (show && !show.mini && show.full && show.t >= beats(show).open && show.t - dt < beats(show).open) audio.music('boss');
  if (state === 'playing') {
    stageT += dt;
    if (runner!.update(dt, world)) {
      state = 'boss';
      stateT = 0;
      openShow();
      // The band holds its breath until the scenery parts.
      audio.music(show!.full ? null : 'boss');
    } else if (world.boss && foe.met !== world.boss) openShow();
    if (world.boss) foe.met = world.boss;
    // Painted while the alarm is sounding, so the entrance itself never stutters.
    if (runner!.warning > 0.4 && !rush && !calm.matches) rehearse(world.look, world.loop, world.H, canvas.width / W);
  } else if (state === 'title') {
    // Attract mode: something is always gently poking the grid.
    if (Math.random() < dt * 1.6) world.grid.blast(rand(W), rand(world.H), rand(26, -14), 200);
    if (Math.random() < dt * 0.22) world.addCloud(rand(W - 80, 80));
  } else if (state === 'gameover' && stateT > 1.5 && stateT - dt <= 1.5) {
    const { stage, loop } = world;
    ui.over({
      score: world.score,
      best: newBest,
      rush,
      stage: rush ? 'BOSS RUSH' : `STAGE ${stage + 1}`,
      checkpoint: !rush && (fromCheckpoint || runner!.passedMid(world)),
      retry: (checkpoint) => {
        if (rush) return startRush();
        world.newGame(stage, checkpoint);
        startStage(stage, loop, checkpoint);
      },
      quit: goTitle,
    });
  }
}

// --- heads-up display --------------------------------------------------------------
const label = () => (world.loop ? `LOOP+${world.loop}  ` : '') + `STAGE ${world.stage + 1}`;
const mini = (x: number, y: number) => {
  g.save();
  g.translate(x, y);
  g.scale(0.36, 0.36);
  drawShip(g, 0, 0, 0, 0);
  g.restore();
};
/**
 * Everything lives in one slim band along the top edge. The ship can't fly up
 * there, so the HUD never covers a place where a bullet could hit you.
 */
const awning = { y: -1, p: new Path2D() };
function hud() {
  const y = notch;
  // A strip of card along the top, scalloped and stitched like the rest of the set.
  if (awning.y !== y) {
    const p = new Path2D(), n = 20, w = W / n;
    p.moveTo(-20, -20);
    p.lineTo(-20, y + BAND - 6);
    for (let i = -1; i <= n; i++) p.ellipse((i + 0.5) * w, y + BAND - 6, w / 2, 7, 0, Math.PI, 0, true);
    p.lineTo(W + 20, -20);
    awning.y = y;
    awning.p = p;
  }
  g.save();
  g.translate(0, 5);
  g.fillStyle = 'rgba(10,3,30,0.32)';
  g.fill(awning.p);
  g.restore();
  g.fillStyle = '#2b1c5e';
  g.fill(awning.p);
  g.strokeStyle = 'rgba(255,240,216,0.42)';
  g.lineWidth = 1.5;
  g.stroke(awning.p);
  g.setLineDash([6, 6]);
  g.globalAlpha = 0.35;
  g.beginPath();
  g.moveTo(0, y + BAND - 4.5);
  g.lineTo(W, y + BAND - 4.5);
  g.stroke();
  g.setLineDash([]);
  g.globalAlpha = 1;

  // Left: score, ships, multiplier.
  // The counter jumps and turns gold with every bonus, and says how much it was.
  const { n, t } = world.scored, big = t < 0.9 && n >= 500, kick = t < 0.25 ? 1 - t * 4 : 0;
  text(g, String(world.score).padStart(7, '0'), 14, y + 9 - kick * 3, 19, big ? C.lemon : C.white, { edge: 'none' });
  if (big) text(g, `+${fmt(n)}`, 14, y + BAND + 8 - t * 6, 17, C.lemon, { alpha: clamp((0.9 - t) * 5, 0, 1), weight: 1.2 });
  // Three stars fill one after another with this stage's points.
  if (!rush) {
    const goals = TUNING.stars[world.stage];
    for (let i = 0; i < 3; i++) {
      const from = i ? goals[i - 1] : 0, k = clamp((world.stagePoints - from) / (goals[i] - from), 0, 1), star = reg(5, 8.5, 0, 0.5);
      g.save();
      g.translate(157 + i * 18, y + 18);
      // An unearned star is a clear outline, so there is always something to aim for.
      g.fillStyle = 'rgba(13,5,36,0.55)';
      g.fill(star);
      g.strokeStyle = k < 1 ? '#b3a4ea' : '#fff3b0';
      g.lineWidth = 1.7;
      g.lineJoin = 'round';
      g.stroke(star);
      g.save();
      g.beginPath();
      g.rect(-9, 9 - 18 * k, 18, 18 * k);
      g.clip();
      g.fillStyle = k < 1 ? '#d9b84a' : C.lemon;
      g.fill(star);
      g.restore();
      g.restore();
    }
  }
  if (world.lives > 3) {
    mini(224, y + 17);
    text(g, `×${world.lives}`, 236, y + 12, 14, C.white, { edge: 'none' });
  } else for (let i = 0; i < world.lives; i++) mini(222 + i * 24, y + 17);
  const m = world.mult;
  if (m > 1) {
    const col = m >= 8 ? C.magenta : m >= 4 ? C.tangerine : C.lemon;
    text(g, `×${m}`, 288, y + 8, 15, col, { edge: 'none', weight: 1.25 });
    g.fillStyle = 'rgba(255,248,238,0.18)';
    g.fillRect(288, y + 26, 28, 3);
    g.fillStyle = col;
    g.fillRect(288, y + 26, 28 * clamp(world.multTimer / TUNING.chain.timer, 0, 1), 3);
  }

  // Right: where you are.
  const wide = Math.min(210, badgeRight - 330), mid = badgeRight - wide / 2 - 4, where = rush ? `BOSS RUSH ${clock(rushTime)}` : label();
  const room = rush ? wide : wide - 34, size = Math.min(13, (13 * room) / textWidth(where, 13)), at = rush ? mid : mid + 17;
  text(g, where, at, y + 11, size, '#d9cfff', { align: 'center', edge: 'none' });
  if (!rush) pawPrint(at - textWidth(where, size) / 2 - 21, y + 17);

  // Below: a badge for every power you have.
  const { tag } = world;
  drawBadges(g, world.player, 8, y + 33, badgeRight - 4, tag?.kind ?? 0, tag ? clamp(1 - (world.time - tag.t) * 1.6, 0, 1) : 0);
}
/** Whether Crouton has been found in this stage. The moment she is, her paw print flies up here from where she sat. */
function pawPrint(x: number, y: number) {
  const { paw } = world, found = !!(save.cat & (1 << world.stage)), t = paw ? world.time - paw.t : 9, trip = paw?.first && !calm.matches ? 0.9 : 0;
  const pop = paw && t > trip ? Math.max(0, 1 - (t - trip) * 1.7) : 0;
  if (pop > 0) {
    g.save();
    g.globalAlpha = pop;
    g.strokeStyle = '#ff9ec4';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x, y, 15 + (1 - pop) * 22, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
  pawBadge(g, x, y, found && t >= trip, 1 + Math.sin(pop * Math.PI) * 0.7);
  if (!paw || t >= trip) return;
  const k = t / trip, e = k * k * (3 - 2 * k);
  drawPaw(g, paw.x + (x - paw.x) * e, paw.y + (y - paw.y) * e - Math.sin(k * Math.PI) * 50, 2.8 - 1.85 * e, true, Math.sin(k * 9) * 0.35);
}
/** Who you're fighting and how much is left of it, along the bottom where nothing else happens. */
const foe = { who: null as object | null, chip: 1, hit: 0, was: 1, met: null as object | null };
let show: Show | null = null;
/** Where the bar goes: beside the Flow State button, clear of the bomb button. */
function barBox(): Bar {
  const right = W - (input.touch && !save.autoBomb && !cabinet.classList.contains('gutter') ? 140 : 14), x = Math.max(world.meter.x > 0 ? world.meter.x + 66 : 14, 14), w = right - x, h = 72;
  const name = (world.boss?.name ?? '').replace('THE ', '');
  return { x, y: world.H - world.safeBottom - h - 8, w, h, size: Math.min(20, (20 * (w - 108)) / textWidth(name || 'A', 20)) };
}
/** A boss has just turned up: the first meeting gets the whole performance. */
/** The last stage boss to turn up and not be beaten yet: next time, its warning is shorter. */
let faced = '';
function openShow() {
  const b = world.boss!, bit = 2 ** (world.stage * 2 + (b.mini ? 1 : 0)), fresh = !rush && Math.floor(save.met / bit) % 2 === 0;
  if (fresh) {
    save.met += bit;
    persist();
  }
  show = { t: 0, full: fresh && !calm.matches, mini: b.mini, look: world.look, loop: world.loop, name: b.name.replace('THE ', ''), still: calm.matches };
  b.hold = beats(show).wait;
  audio.entrance(world.look, show.full, b.mini);
  if (b.mini) return;
  if (!rush) faced = `${world.stage}.${world.loop}`;
  world.orbs.clear();
  for (const e of [...world.enemies]) world.damage(e, 999, true);
}
function bossBar() {
  const b = world.boss;
  if (!b || b.dying || !inPlay()) return;
  if (foe.who !== b) Object.assign(foe, { who: b, chip: 1, hit: 0, was: 1 });
  const box = barBox(), seen = show ? show.t - beats(show).land : 9;
  if (show) drawBill(g, show, world.H, world.side, box, (q) => pennants(q, 250, world.time));
  if (seen < 0) return;
  const { x, y, w, h, size } = box, k = clamp(b.hp / b.max, 0, 1);
  if (k < foe.was) foe.hit = 1;
  foe.was = k;
  foe.hit = Math.max(0, foe.hit - 0.07);
  // What was just knocked off lingers a moment in white.
  foe.chip = Math.max(k, foe.chip - Math.max(0.0012, (foe.chip - k) * 0.03));
  const low = k <= 0.34, beat = seen < 0.9 && !calm.matches ? Math.sin(Math.min(1, seen / 0.3) * Math.PI) * 0.07 : 0, right = x + w;
  g.save();
  g.translate(x + w / 2, y + h / 2);
  g.scale(1 + beat, 1 + beat);
  placard(g, w, h, '#2b1c5e', low ? THREAT.rim : '#fff0d8');
  g.translate(-x - w / 2, -y - h / 2);
  const left = `${Math.max(1, Math.ceil(k * 100))}%`;
  text(g, b.name.replace('THE ', ''), x + 14, y + 10 + (20 - size) / 2, size, C.white, { edge: 'none', weight: 1.3 });
  text(g, left, right - 14, y + 10, 20, low ? C.lemon : '#d9cfff', { align: 'right', edge: 'none', weight: 1.35 });
  const bx = x + 12, wide = w - 24, bw = wide * clamp(seen / 0.8 + 0.12, 0, 1), by = y + 37, bh = 25;
  const track = new Path2D();
  track.roundRect(bx, by, wide, bh, 6);
  g.save();
  g.clip(track);
  g.fillStyle = '#120a2e';
  g.fillRect(bx, by, wide, bh);
  g.fillStyle = C.white;
  g.fillRect(bx, by, bw * foe.chip, bh);
  g.fillStyle = low ? THREAT.rim : C.tangerine;
  g.fillRect(bx, by, bw * k, bh);
  g.fillStyle = 'rgba(255,255,255,0.34)';
  g.fillRect(bx, by, bw * k, 6);
  g.fillStyle = `rgba(255,255,255,${foe.hit * 0.45})`;
  g.fillRect(bx, by, bw * k, bh);
  // A notch where each round ends, and a bright edge where the health does.
  g.fillStyle = '#120a2e';
  for (const q of b.gates) g.fillRect(bx + wide * q - 2.5, by, 5, bh);
  g.fillStyle = C.white;
  g.fillRect(bx + bw * k - 3, by, 3, bh);
  g.restore();
  g.strokeStyle = '#120a2e';
  g.lineWidth = 5;
  g.stroke(track);
  g.strokeStyle = '#fff0d8';
  g.lineWidth = 2.2;
  g.stroke(track);
  g.restore();
  if (seen < 0.9) ringAround(g, x, y, w, h, 1 - seen / 0.9);
}
/** A sheet of blue paper folded round the edges of the screen for as long as the Flow State lasts, stitched in gold. */
function flowFrame() {
  const { flow } = world.player;
  if (flow <= 0) return;
  const t = world.time - world.flowIn, H = world.H, top = notch + BAND - 6, still = calm.matches;
  // It snaps open past its size and settles; at the end it folds away.
  const snap = still ? 1 : t < 0.12 ? (t / 0.12) * 1.25 : 1 + 0.25 * Math.max(0, 1 - (t - 0.12) * 7), k = snap * clamp(flow * 3, 0, 1);
  // The higher the multiplier, the deeper and quicker it breathes.
  const m = clamp((world.mult - 1) / 7, 0, 1), beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(world.time * (5 + m * 5)), glow = 0.45 + (0.25 + m * 0.3) * beat;
  g.save();
  g.strokeStyle = FLOW;
  for (const [w, a] of [[150, 0.04], [124, 0.045], [98, 0.05], [74, 0.055], [52, 0.06], [32, 0.07]] as const) {
    g.globalAlpha = a * (0.8 + beat * 0.4) * Math.min(1, flow * 2);
    g.lineWidth = w;
    g.strokeRect(0, top, W, H - top);
  }
  g.globalAlpha = 1;
  const e = (11 + beat * (1 + m * 3)) * k;
  // The four edges, each a strip with a lit side and a shaded one.
  g.fillStyle = '#1f55b8';
  for (const [x, y, w, h] of [[0, top, e, H], [W - e, top, e, H], [0, H - e, W, e], [0, top, W, e]]) g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,255,255,0.28)';
  for (const [x, y, w, h] of [[e - 2, top + e, 2, H], [W - e, top + e, 2, H], [e, H - e, W - e * 2, 2], [e, top + e - 2, W - e * 2, 2]]) g.fillRect(x, y, w, h);
  // Corners: the sheet is folded over twice, like the start of a paper boat.
  const c = 74 * k;
  for (const [x, y, sx, sy] of [[0, top, 1, 1], [W, top, -1, 1], [0, H, 1, -1], [W, H, -1, -1]]) {
    g.save();
    g.translate(x, y);
    g.scale(sx, sy);
    const tri = (r: number, col: string) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.lineTo(r, 0); g.lineTo(0, r); g.fill(); };
    g.save();
    g.translate(4, 5);
    tri(c + 3, 'rgba(8,4,30,0.35)');
    g.restore();
    tri(c, '#3f86e0');
    g.fillStyle = '#7fc0f8';
    g.beginPath(); g.moveTo(c, 0); g.lineTo(c * 0.5, c * 0.5); g.lineTo(c * 0.42, 0); g.fill();
    g.fillStyle = '#2a63c4';
    g.beginPath(); g.moveTo(0, c); g.lineTo(c * 0.5, c * 0.5); g.lineTo(0, c * 0.42); g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 1.6;
    g.globalAlpha = 0.75;
    g.beginPath(); g.moveTo(c, 0); g.lineTo(0, c); g.moveTo(0, 0); g.lineTo(c * 0.5, c * 0.5); g.stroke();
    // Gold thread along the fold.
    g.setLineDash([7, 6]);
    g.lineDashOffset = still ? 0 : -world.time * 22;
    g.globalAlpha = glow;
    g.strokeStyle = C.lemon;
    g.lineWidth = 2.6 + m * 1.4;
    g.beginPath(); g.moveTo(c + 9, 0); g.lineTo(0, c + 9); g.stroke();
    g.restore();
  }
  // And all the way round.
  const s = e + 5;
  g.setLineDash([10, 8]);
  g.lineDashOffset = still ? 0 : -world.time * 30;
  for (const [col, w, a] of [[C.lemon, 6 + m * 5, 0.22], [C.lemon, 2.4 + m * 1.2, glow + 0.2]] as const) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.globalAlpha = Math.min(1, a) * clamp(k, 0, 1);
    g.strokeRect(s, top + s, W - s * 2, H - top - s * 2);
  }
  g.restore();
}
/** The first time the meter ever fills: a card beside the button, and which key or tap it needs. The game goes on. */
function flowLesson() {
  const t = world.lesson;
  if (t < 0 || t > 7) return;
  const { meter } = world, a = clamp(Math.min(t * 6, (7 - t) * 3), 0, 1), w = 372, h = 86, beside = meter.x > 0;
  const x = beside ? Math.min(meter.x + 74, W - w - 14) : 26, y = Math.min(meter.y - h / 2, world.H - world.safeBottom - h - 12) - 78 * world.sill;
  const pop = calm.matches ? 1 : 1 + Math.max(0, 0.16 - t) * 2.4, nudge = calm.matches ? 0 : Math.sin(t * 7) * 5;
  g.save();
  g.globalAlpha = a;
  g.translate(x, y + h / 2);
  g.scale(pop, pop);
  g.translate(0, -h / 2);
  // Die-cut: one outline, arrow and all, with a paler sheet showing round it.
  const tag = (by: number) => {
    const p = new Path2D();
    p.moveTo(-by - 22 + nudge, h / 2);
    p.lineTo(0, h / 2 - 20 - by);
    p.lineTo(0, 10 - by);
    p.quadraticCurveTo(0, -by, 10, -by);
    p.lineTo(w - 10, -by);
    p.quadraticCurveTo(w + by, -by, w + by, 10);
    p.lineTo(w + by, h - 10);
    p.quadraticCurveTo(w + by, h + by, w - 10, h + by);
    p.lineTo(10, h + by);
    p.quadraticCurveTo(0, h + by, 0, h - 10 + by);
    p.lineTo(0, h / 2 + 20 + by);
    p.closePath();
    return p;
  };
  g.save();
  g.translate(4, 8);
  g.fillStyle = 'rgba(8,4,30,0.45)';
  g.fill(tag(5));
  g.restore();
  g.fillStyle = '#fff0d8';
  g.fill(tag(5));
  g.fillStyle = '#1a4fc4';
  g.fill(tag(0));
  g.strokeStyle = C.lemon;
  g.lineWidth = 2;
  g.setLineDash([7, 6]);
  g.strokeRect(9, 9, w - 18, h - 18);
  g.setLineDash([]);
  g.save();
  g.translate(48, h / 2 + 2);
  g.scale(1.25, 1.25);
  drawHeart(g, world.time);
  g.restore();
  text(g, 'FLOW STATE!', 90, 19, 23, C.white, { edge: 'none', weight: 1.35 });
  text(g, input.touch ? 'TAP THE BLUE HEART' : 'PRESS V TO START IT', 90, 53, 15, '#ffe9a8', { edge: 'none', weight: 1.15 });
  g.restore();
}
/** The whole edge of the screen glows red for a moment when a ship is lost. */
function hitFlash() {
  const k = world.hit;
  if (k <= 0) return;
  g.save();
  g.strokeStyle = THREAT.rim;
  for (const [w, a] of [[130, 0.16], [80, 0.22], [36, 0.45]] as const) {
    g.globalAlpha = a * k;
    g.lineWidth = w;
    g.strokeRect(0, 0, W, world.H);
  }
  g.restore();
}
/** Flashing arrowheads under the band, where something big is about to enter. */
function arrivals() {
  if (state !== 'playing' || !runner || world.boss) return;
  for (const { x, ground, k, from } of runner.incoming()) {
    if (from) {
      flankArrow(from, x / W, k);
      continue;
    }
    const s = 11 + (1 - k) * 5, bob = Math.sin(world.time * 14) * 3, y = noticeY + 16 + bob;
    g.save();
    if (world.side) {
      // Same arrows, turned to point in from the right-hand edge.
      g.translate(W - 26 + bob, ground ? world.floor - 26 : world.lane(x));
      g.rotate(Math.PI / 2);
      g.translate(-x, -y);
    }
    const p = new Path2D();
    // Square bracket for ground targets, arrowhead for fliers.
    if (ground) p.rect(x - s, y - s * 0.6, s * 2, s * 1.2);
    p.moveTo(x - s * 0.6, y - s * 0.3);
    p.lineTo(x, y + s * 0.4);
    p.lineTo(x + s * 0.6, y - s * 0.3);
    g.globalAlpha = (1 - k * 0.6) * (0.7 + 0.3 * Math.sin(world.time * 22));
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = '#1c0626';
    g.lineWidth = 7;
    g.stroke(p);
    g.strokeStyle = THREAT.rim;
    g.lineWidth = 3.4;
    g.stroke(p);
    g.restore();
  }
  g.globalAlpha = 1;
}
/** Company from the side or from behind: a big arrow on that edge, and the lane it will use. */
function flankArrow(from: 'left' | 'right' | 'rear', at: number, k: number) {
  const rear = from === 'rear', [x, y] = place(world, rear ? at : from === 'left' ? 0 : 1, rear ? 1 : at);
  // Which way it will travel on screen.
  const dir = world.side ? (rear ? 0 : from === 'left' ? Math.PI / 2 : -Math.PI / 2) : rear ? -Math.PI / 2 : from === 'left' ? 0 : Math.PI;
  const bob = Math.sin(world.time * 16) * 5;
  g.save();
  g.translate(clamp(x, 34, W - 34), clamp(y, notch + BAND + 40, world.H - world.safeBottom - 120));
  g.rotate(dir);
  g.lineCap = g.lineJoin = 'round';
  g.fillStyle = THREAT.rim;
  g.globalAlpha = 0.13 * (1 - k * 0.5);
  g.fillRect(-60, -30, 1300, 60);
  g.globalAlpha = 0.65 + 0.35 * Math.sin(world.time * 22);
  for (const [col, lw] of [['#1c0626', 11], [THREAT.rim, 5.5]] as const) {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.beginPath();
    for (const s of [0, 17, 34]) {
      g.moveTo(s - 10 + bob, -15);
      g.lineTo(s + 5 + bob, 0);
      g.lineTo(s - 10 + bob, 15);
    }
    g.stroke();
  }
  g.restore();
}
/** Big stage-name cards, the boss alarm, and first-flight hints. */
function captions() {
  const H = world.H;
  if (rush && state === 'playing' && !world.boss) notice(g, W / 2, H * 0.3, [{ s: `${world.stage + 1} OF ${COURSE.length}`, size: 20, color: C.lemon }]);
  const teaching = save.unlocked === 1 && world.stage === 0 && !world.loop && !rush;
  if (!rush && state === 'playing' && stageT < 2.8) {
    const a = clamp(Math.min(stageT * 4, (2.8 - stageT) * 3), 0, 1);
    const s = COURSE[world.stage].name, size = Math.min(34, (34 * (W - 60)) / textWidth(s, 34));
    ribbon(g, W / 2, H * 0.36 + 34, Math.max(320, textWidth(s, size) + 40), 104, '#4a3494', a);
    text(g, fromCheckpoint ? `${label()} · CHECKPOINT` : label(), W / 2, H * 0.36, 18, C.lemon, { align: 'center', alpha: a });
    text(g, s, W / 2, H * 0.36 + 36, size, C.white, { align: 'center', alpha: a, weight: 1.2 });
    if (world.side) text(g, 'FLY RIGHT!', W / 2, H * 0.36 + 108, 16, C.mint, { align: 'center', alpha: a });
  }
  if (runner && !world.boss && state === 'playing') {
    const mini = runner.near >= 0;
    if (mini || runner.warning >= 0) drawAlarm(g, { k: mini ? runner.near : runner.warning, lead: mini ? TUNING.lead.mid : runner.lead, mini, still: calm.matches }, noticeY, H);
  }
  if (state === 'playing' && teaching && !fromCheckpoint) {
    const hints: [number, number, string, string][] = [
      [0.4, 3.4, input.touch ? 'DRAG ANYWHERE TO FLY' : 'ARROWS OR MOUSE TO FLY', 'SHOOTING AND BOMBING ARE AUTOMATIC'],
      [3.6, 7, 'SHOOT THE CLOUD TO FREE A BELL', 'EACH SHOT CHANGES ITS POWER'],
      [7.2, 11.5, 'FLY CLOSE TO LOCK ITS COLOR', 'THEN CATCH IT. EACH POWER HAS 3 LEVELS'],
    ];
    if (world.heartCount && heartHint < 0) heartHint = stageT;
    if (heartHint >= 0) hints.push([Math.max(heartHint, 11.7), Math.max(heartHint, 11.7) + 4.5, 'BLUE HEARTS FILL YOUR FLOW STATE', 'CATCH THEM. NOTHING CAN HURT YOU IN IT']);
    for (const [from, to, a, b] of hints) {
      if (stageT < from || stageT > to) continue;
      const alpha = clamp(Math.min((stageT - from) * 3, (to - stageT) * 3), 0, 1);
      notice(g, W / 2, noticeY + 44, [{ s: a, size: 15, color: C.white }, { s: b, size: 13, color: C.mint, weight: 1.1 }], { alpha, max: W - 32 });
    }
  }
  if (toast.t < 1.3) notice(g, W / 2, noticeY + 26, [{ s: toast.s, size: 15, color: C.mint }], { alpha: clamp((1.3 - toast.t) * 3, 0, 1) });
}
/** The wordmark: eight letters bouncing in a row, with a bell swinging above. */
function logo(g: G) {
  const s = 'POLYBELL', size = 68, cols = [C.cyan, C.magenta, C.tangerine, C.lemon, C.mint, C.cyan, C.magenta, C.tangerine];
  const adv = 5.9 * (size / 6), y0 = 262 + notch * 0.5, x0 = W / 2 - textWidth(s, size) / 2;
  // Evening falls on the landscape, so the sign can light up.
  g.fillStyle = 'rgba(24,10,60,0.46)';
  g.fillRect(0, 0, W, world.H);
  g.save();
  g.translate(W / 2, y0 - 172);
  g.rotate(Math.sin(world.time * 2.4) * 0.28);
  g.translate(0, 62);
  g.scale(2.7, 2.7);
  drawBell(g, Math.floor(world.time / 1.4) % 5, 0);
  g.restore();
  g.strokeStyle = '#fff0d8';
  g.lineWidth = 2.4;
  g.beginPath();
  for (let x = -10; x <= W + 10; x += 10) g.lineTo(x, y0 - 25 + Math.sin(((x - 20) / 560) * Math.PI) * 9);
  g.stroke();
  [...s].forEach((ch, i) => {
    const t = world.time * 2.6 - i * 0.45, y = y0 - Math.max(0, Math.sin(t)) ** 2 * 13;
    // Each letter glows on its own card, pegged to a washing line.
    const cx = x0 + i * adv + size / 3, line = y0 - 25 + Math.sin(((cx - 20) / 560) * Math.PI) * 9;
    g.save();
    g.translate(cx, line);
    g.rotate(Math.sin(world.time * 1.7 + i * 0.8) * 0.045);
    const drop = y - line;
    g.fillStyle = 'rgba(10,3,30,0.4)';
    g.fillRect(-29, drop - 13, 64, size + 32);
    g.fillStyle = i % 2 ? '#3a2478' : '#2e1c66';
    g.fillRect(-32, drop - 18, 64, size + 34);
    g.strokeStyle = 'rgba(255,240,216,0.5)';
    g.lineWidth = 1.6;
    g.strokeRect(-32, drop - 18, 64, size + 34);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, drop - 14);
    g.stroke();
    g.fillStyle = '#f0c890';
    g.fillRect(-4, drop - 25, 8, 16);
    g.restore();
    text(g, ch, x0 + i * adv, y, size, cols[i], { edge: 'glow', weight: 1.3 });
    text(g, ch, x0 + i * adv, y, size, C.white, { edge: 'none', weight: 0.32, alpha: 0.85 });
  });
  text(g, "A VECTOR CUTE-'EM-UP", W / 2, y0 + 100, 14, '#e0d6ff', { align: 'center' });
}

function render() {
  const k = canvas.width / W;
  g.setTransform(k, 0, 0, k, 0, 0);
  if (state === 'travel') {
    drawJourney(g, k, world.H, next, nextLoop, stateT, notch);
    ui.hud(false, false, false, world.charge, false);
    return;
  }
  if (state === 'map') {
    drawMap(g, k, world.H, { ...atlas, t: stateT, open: save.unlocked, stars: save.stars, cat: save.cat }, notch);
    ui.hud(false, false, false, world.charge, false);
    return;
  }
  if (state === 'intro') {
    drawIntro(g, k, world.H, stateT, notch, calm.matches);
    if (audio.silent) text(g, input.touch || matchMedia('(pointer: coarse)').matches ? 'TAP FOR SOUND' : 'CLICK FOR SOUND', 20, notch + 26, 14, C.white, { alpha: 0.75 });
    ui.hud(false, false, false, world.charge, false);
    return;
  }
  world.draw(g);
  if (state === 'title') {
    if (!document.querySelector('.menu.help')) logo(g);
  } else {
    if (show && inPlay()) {
      drawShow(g, show, world.H, world.floor, world.side, k);
      // The ship is the star too: it stays in front of the scenery.
      world.player.draw(g, world);
    }
    if (state !== 'gameover' || stateT < 1.5) hud();
  }
  if (inPlay()) flowFrame();
  bossBar();
  hitFlash();
  if (!paused) {
    arrivals();
    captions();
  }
  if (inPlay()) flowLesson();
  if (state === 'playing' && !calm.matches) iris(g, world.player.x, world.player.y, clamp(stageT * 1.7, 0, 1), world.H);
  const p = world.player;
  ui.hud(inPlay(), input.touch && !save.autoBomb, p.x > W - 180 && p.y > world.H - 200, p.flow > 0 ? p.flow / TUNING.flow.time : world.charge, p.x < 180 && p.y > world.H - 200, p.flow > 0);
}

// --- main loop -----------------------------------------------------------------------
let last = 0, acc = 0, slowFrames = 0;
function frame(now: number) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000;
  last = now;
  const dt = Math.min(raw, 0.05);
  if (!paused) {
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      step(STEP);
      if (paused) break;
    }
  }
  audio.tickMusic();
  render();
  // If the device can't keep up, trade sharpness for smoothness (once per level).
  slowFrames = raw > 0.024 && raw < 0.2 ? slowFrames + 1 : Math.max(0, slowFrames - 0.5);
  if (slowFrames > 90 && quality > 1) {
    quality = Math.max(1, Math.min(quality, devicePixelRatio || 1) - 0.5);
    slowFrames = 0;
    resize();
  }
}

resize();
goTitle();
if (!linked() && !save.intro) watch(() => newGame(0));
requestAnimationFrame((now) => {
  last = now;
  frame(now);
});

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const sw = navigator.serviceWorker;
  const updating = !!sw.controller; // false on the very first visit
  sw.addEventListener('controllerchange', () => {
    if (!updating) return;
    stale = true;
    if (state === 'title' || state === 'map') location.reload();
  });
  sw.register('./sw.js', { updateViaCache: 'none' })
    .then((reg) => {
      const check = () => document.hidden || reg.update().catch(() => {});
      check();
      // An installed app can sit in the background for days without reloading.
      document.addEventListener('visibilitychange', check);
    })
    .catch(() => {
      /* offline play is a bonus; the game runs without it */
    });
}
if (import.meta.env.DEV) {
  // Lets a test drive the game without a human: see README.
  Object.assign(window, { polybell: { encode, decode, resume, reach, depart, world, input, save, audio, DEFS, step, render, startStage, newGame, watch, startRush, TUNING, rushTime: () => rushTime, state: () => state, runner: () => runner, pause: (v: boolean) => (paused = v) } });
}
