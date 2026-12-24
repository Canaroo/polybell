import { audio } from './audio';
import { TUNING } from './config';
import { COURSE, LAST } from './course';
import { drawShip } from './ship';
import { C, THREAT, clamp, rand, reg, type G } from './draw';
import { DEFS, W, World, drawBell, fmt } from './entities';
import { text, textWidth } from './font';
import { TRIP, drawJourney, iris, ribbon } from './journey';
import { drawBadges } from './badges';
import { FLOW, drawHeart } from './spirit';
import { Input } from './input';
import { place } from './moves';
import { StageRunner } from './stages';
import { persist, save } from './storage';
import { UI } from './ui';

type State = 'title' | 'travel' | 'playing' | 'boss' | 'clear' | 'gameover';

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
    audio.music(null);
    audio.over();
    recordScore();
  },
  midDown() {
    if (state !== 'playing') return;
    world.banner('CHECKPOINT', 'RETRY FROM HERE', C.mint);
    audio.checkpoint();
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
  ui.title({ start: newGame, rush: startRush });
  if (stale) location.reload();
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
/** Across the map to the next stage; a tap skips ahead. */
let next = 0;
function travel(stage: number, loop: number) {
  if (calm.matches || stage === 0) return startStage(stage, loop);
  next = stage;
  state = 'travel';
  stateT = 0;
  ui.close();
  input.release();
  audio.voyage();
}
const arrive = () => startStage(next, world.loop);
const skip = () => state === 'travel' && stateT > 0.5 && (stateT = Math.max(stateT, TRIP - 0.5));
function startStage(stage: number, loop: number, checkpoint = false) {
  state = 'playing';
  stateT = stageT = 0;
  heartHint = -1;
  paused = false;
  world.beginStage(stage, loop);
  world.quiet = false;
  runner = new StageRunner(stage, loop, rush, checkpoint);
  world.route(runner.flight.seconds, runner.flight.from);
  fromCheckpoint = checkpoint;
  input.release();
  ui.close();
  audio.duck(false);
  audio.music(COURSE[stage].music);
}
function showClear() {
  const { stage, loop } = world;
  const { ship, noLoss } = TUNING.finish, goals = TUNING.stars[stage];
  const fought = world.stagePoints - world.bellPoints;
  const ships = world.lives * ship, clean = world.shipsLost ? 0 : noLoss;
  world.addScore(ships + clean);
  const points = world.stagePoints, won = goals.filter((n) => points >= n).length;
  const had = save.stars[stage];
  save.stars[stage] |= (1 << won) - 1;
  if (stage < LAST) save.unlocked = Math.max(save.unlocked, stage + 2);
  recordScore();
  audio.music(null);
  audio.fanfare();
  const last = stage === LAST;
  const rows: [string, string][] = [['ENEMIES AND BOSSES', fmt(fought)], ['BELLS AND OVERDRIVE', fmt(world.bellPoints)], ['SHIPS LEFT', fmt(ships)]];
  if (clean) rows.push(['NO SHIPS LOST', fmt(clean)]);
  ui.clear({
    title: last ? (loop ? `LOOP ${loop} CLEAR!` : 'YOU DID IT!') : 'STAGE CLEAR!',
    rows,
    stars: { points, goals, had, checkpoint: fromCheckpoint },
    next: last ? `START LOOP+${loop + 1}` : 'NEXT STAGE',
    go: () => travel(last ? 0 : stage + 1, last ? loop + 1 : loop),
  });
}
function togglePause() {
  if (state !== 'playing' && state !== 'boss') return;
  paused = !paused;
  input.release();
  audio.duck(paused);
  if (!paused) return ui.close();
  ui.pause({ resume: togglePause, quit: goTitle });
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
  world.update(dt, input);
  if (state === 'playing') {
    stageT += dt;
    if (runner!.update(dt, world)) {
      state = 'boss';
      stateT = 0;
      audio.music('boss');
    }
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
      g.fillStyle = 'rgba(255,248,238,0.16)';
      g.fill(star);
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
    mini(222, y + 19);
    text(g, `×${world.lives}`, 236, y + 12, 14, C.white, { edge: 'none' });
  } else for (let i = 0; i < world.lives; i++) mini(218 + i * 23, y + 19);
  const m = world.mult;
  if (m > 1) {
    const col = m >= 8 ? C.magenta : m >= 4 ? C.tangerine : C.lemon;
    text(g, `×${m}`, 288, y + 8, 15, col, { edge: 'none', weight: 1.25 });
    g.fillStyle = 'rgba(255,248,238,0.18)';
    g.fillRect(288, y + 26, 28, 3);
    g.fillStyle = col;
    g.fillRect(288, y + 26, 28 * clamp(world.multTimer / TUNING.chain.timer, 0, 1), 3);
  }

  // Right: where you are, or who you're fighting.
  const wide = Math.min(210, badgeRight - 330), mid = badgeRight - wide / 2 - 4, b = world.boss;
  const line = (s: string, at: number, size: number, col: string) => text(g, s, mid, y + at, Math.min(size, (size * wide) / textWidth(s, size)), col, { align: 'center', edge: 'none' });
  if (b && !b.dying) {
    line(b.name.replace('THE ', ''), 6, 12, C.white);
    const w = wide * Math.min(1, b.t / 1.6);
    g.fillStyle = 'rgba(255,248,238,0.18)';
    g.fillRect(mid - w / 2, y + 22, w, 7);
    g.fillStyle = b.hp / b.max > 0.34 ? C.tangerine : THREAT.rim;
    g.fillRect(mid - w / 2, y + 22, (w * b.hp) / b.max, 7);
  } else line(rush ? `BOSS RUSH ${clock(rushTime)}` : label(), 11, 13, '#d9cfff');

  // Below: a badge for every power you have.
  const { tag } = world;
  drawBadges(g, world.player, 8, y + 33, badgeRight - 4, tag?.kind ?? 0, tag ? clamp(1 - (world.time - tag.t) * 1.6, 0, 1) : 0);
}
/** Blue light all round the screen for as long as the Flow State lasts. */
function flowGlow() {
  const { flow } = world.player;
  if (flow <= 0) return;
  g.save();
  g.strokeStyle = FLOW;
  const pulse = 0.8 + 0.2 * Math.sin(world.time * 10);
  for (const [w, a] of [[120, 0.14], [70, 0.2], [26, 0.5]] as const) {
    g.globalAlpha = a * pulse * Math.min(1, flow * 2);
    g.lineWidth = w;
    g.strokeRect(0, 0, W, world.H);
  }
  g.restore();
}
/** The pause that says the Flow State is ready, and points at the button. */
function flowReady() {
  const left = world.flowCue, t = TUNING.flow.cue - left;
  if (left <= 0) return;
  const H = world.H, a = clamp(Math.min(t * 7, left * 5), 0, 1), k = calm.matches ? 1 : 1 + Math.max(0, 0.18 - t) * 3, { x, y } = world.meter;
  g.save();
  g.globalAlpha = a * 0.62;
  g.fillStyle = '#0a0830';
  g.fillRect(0, 0, W, H);
  g.globalAlpha = a;
  // Rings closing in on the button, and hearts on their way to it.
  g.strokeStyle = '#8fe0ff';
  for (let i = 0; i < 3; i++) {
    const q = (t * 1.3 + i / 3) % 1;
    g.lineWidth = 2 + q * 4;
    g.globalAlpha = a * q;
    g.beginPath();
    g.arc(x, y, 62 + (1 - q) * 110, 0, Math.PI * 2);
    g.stroke();
  }
  g.globalAlpha = a;
  for (let i = 0; i < 5; i++) {
    const q = (t * 0.9 + i / 5) % 1;
    g.save();
    g.translate(W / 2 + (x - W / 2) * q, H * 0.42 + 90 + (y - H * 0.42 - 90) * q * q);
    g.scale(0.7, 0.7);
    drawHeart(g, t + i, false);
    g.restore();
  }
  g.translate(W / 2, H * 0.42);
  g.scale(k, k);
  ribbon(g, 0, 32, 556, 116, '#1a4fc4');
  g.save();
  g.translate(0, -74);
  g.scale(2.7, 2.7);
  drawHeart(g, t);
  g.restore();
  text(g, 'FLOW STATE READY!', 0, -6, 32, C.white, { align: 'center', weight: 1.35, edge: 'none' });
  text(g, input.touch ? 'TAP THE BLUE HEART WHEN YOU WANT IT' : 'PRESS V WHEN YOU WANT IT', 0, 48, 14, '#bfeaff', { align: 'center', edge: 'none' });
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
/** Name card for an enemy's first appearance: what it looks like, and its trick. */
function nameCard() {
  const c = world.card;
  if (!c || !inPlay()) return;
  const alpha = clamp(Math.min(c.t * 5, (4 - c.t) * 3), 0, 1), x = (1 - Math.min(1, c.t * 5)) * -60;
  g.save();
  g.translate(x, noticeY);
  g.globalAlpha = alpha;
  ribbon(g, W / 2, 43, W - 48, 70, '#3a2670');
  world.portrait(g, c.kind, 62, 43);
  text(g, 'NEW', 102, 18, 12, THREAT.rim, { edge: 'none', alpha, weight: 1.3 });
  text(g, c.name, 112 + textWidth('NEW', 12) * 1.1, 16, 18, C.lemon, { edge: 'none', alpha, weight: 1.2 });
  const size = Math.min(15, (15 * (W - 152)) / textWidth(c.tip, 15));
  text(g, c.tip, 102, 48, size, C.white, { edge: 'none', alpha });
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
  if (rush && state === 'playing' && !world.boss) text(g, `${world.stage + 1} OF ${COURSE.length}`, W / 2, H * 0.3, 20, C.lemon, { align: 'center' });
  const teaching = save.unlocked === 1 && world.stage === 0 && !world.loop && !rush;
  if (!rush && state === 'playing' && stageT < 2.8) {
    const a = clamp(Math.min(stageT * 4, (2.8 - stageT) * 3), 0, 1);
    const s = COURSE[world.stage].name, size = Math.min(34, (34 * (W - 60)) / textWidth(s, 34));
    ribbon(g, W / 2, H * 0.36 + 34, Math.max(320, textWidth(s, size) + 40), 104, '#4a3494', a);
    text(g, fromCheckpoint ? `${label()} · CHECKPOINT` : label(), W / 2, H * 0.36, 18, C.lemon, { align: 'center', alpha: a });
    text(g, s, W / 2, H * 0.36 + 36, size, C.white, { align: 'center', alpha: a, weight: 1.2 });
    if (world.side) text(g, 'FLY RIGHT!', W / 2, H * 0.36 + 108, 16, C.mint, { align: 'center', alpha: a });
  }
  if (runner && runner.warning >= 0 && !world.boss && state === 'playing') {
    const a = 0.55 + 0.45 * Math.sin(runner.warning * 13);
    ribbon(g, W / 2, H * 0.36 + 17, 540, 84, '#8a2f78', 0.92);
    text(g, 'A BOSS APPROACHES!', W / 2, H * 0.36, 32, C.white, { align: 'center', alpha: a, weight: 1.25 });
  }
  if (state === 'playing' && teaching && !fromCheckpoint && !world.card) {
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
      ribbon(g, W / 2, noticeY + 37, W - 60, 60, '#3a2670', alpha);
      text(g, a, W / 2, noticeY + 19, 15, C.white, { align: 'center', alpha });
      text(g, b, W / 2, noticeY + 45, 13, C.mint, { align: 'center', alpha });
    }
  }
  if (toast.t < 1.3) text(g, toast.s, W / 2, noticeY + 14, 15, C.mint, { align: 'center', alpha: clamp((1.3 - toast.t) * 3, 0, 1) });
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
    drawJourney(g, k, world.H, next, world.loop, stateT, notch);
    ui.hud(false, false, false, world.charge, false);
    return;
  }
  world.draw(g);
  if (state === 'title') {
    if (!document.querySelector('.menu.help')) logo(g);
  } else if (state !== 'gameover' || stateT < 1.5) hud();
  if (inPlay()) flowGlow();
  hitFlash();
  if (!paused) {
    arrivals();
    captions();
    nameCard();
  }
  if (inPlay()) flowReady();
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
    if (state === 'title') location.reload();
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
  Object.assign(window, { polybell: { world, input, save, audio, DEFS, step, render, startStage, newGame, startRush, TUNING, rushTime: () => rushTime, state: () => state, runner: () => runner, pause: (v: boolean) => (paused = v) } });
}
