import { audio } from './audio';
import { TUNING } from './config';
import { COURSE, LAST } from './course';
import { drawShip } from './cosmetics';
import { C, TAU, THREAT, clamp, rand, type G } from './draw';
import { BELLS, COLORS, W, World, bellIcon, drawBell } from './entities';
import { text, textWidth } from './font';
import { Input } from './input';
import { StageRunner } from './stages';
import { persist, save } from './storage';
import { UI } from './ui';

type State = 'title' | 'playing' | 'boss' | 'clear' | 'gameover';

const STEP = 1 / 120;
/** Height of the HUD band, in game units. */
const BAND = 64;
const cabinet = document.getElementById('cabinet')!;
const canvas = document.getElementById('game') as HTMLCanvasElement;
const g = canvas.getContext('2d', { alpha: false })!;

let state: State = 'title';
let paused = false;
let runner: StageRunner | null = null;
/** Seconds since the current state began, and since the stage began. */
let stateT = 0, stageT = 0;
let livesAtStart = 0;
let toast = { s: '', t: 9 };
let newBest = false;
/** Boss Rush: every boss back to back, against the clock. */
let rush = false, rushTime = 0;
/** Star Shards already paid out for the current run. */
let banked = 0;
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
input.bindBurst(ui.burst);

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
  world.safeTop = st / scale;
  world.safeBottom = sb / scale;
  // Side views keep the ground, and its targets, above the touch buttons.
  const touch = matchMedia('(pointer: coarse)').matches && !gutter;
  world.dock = touch ? (Math.max(24 * scale, 18) + Math.max(116 * scale, 68)) / scale + 6 : 0;
  const corner = matchMedia('(pointer: coarse)').matches && !gutter ? 54 / scale : 0;
  noticeY = world.safeTop + Math.max(BAND, corner);
  const dpr = Math.min(px, quality, Math.max(1, Math.sqrt(MAX_PIXELS / (w * h))));
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  if (world.H !== H) world.setHeight(H);
}
addEventListener('resize', resize);
addEventListener('orientationchange', resize);

// --- flow ----------------------------------------------------------------------
/** Pays out what the run has earned since the last payout; returns the run's total. */
function bankShards() {
  const { score, medals } = TUNING.shards;
  const earned = Math.floor(world.score / score) + Math.floor(world.medalCount / medals);
  save.shards += Math.max(0, earned - banked);
  banked = Math.max(banked, earned);
  persist();
  return banked;
}
function recordScore() {
  bankShards();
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
  world.score = world.medalCount = 0;
  audio.duck(false);
  audio.music('title');
  ui.title({ start: newGame, rush: startRush });
}
function startRush() {
  rush = true;
  rushTime = banked = 0;
  world.newGame(LAST);
  startStage(0, 0);
}
const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
function rushDone() {
  const best = !save.rush || rushTime < save.rush;
  if (best) save.rush = rushTime;
  const shards = bankShards();
  audio.music(null);
  audio.fanfare();
  ui.clear({
    title: 'BOSS RUSH CLEAR!',
    rows: [[best ? 'NEW BEST TIME' : 'TIME', clock(rushTime)], ...(best ? [] : [['BEST', clock(save.rush)] as [string, string]]), ['STAR SHARDS', `+${shards}`]],
    next: 'GO AGAIN',
    go: startRush,
    quit: goTitle,
  });
}
function newGame(stage: number) {
  rush = false;
  banked = 0;
  world.newGame(stage);
  startStage(stage, 0);
}
function startStage(stage: number, loop: number) {
  state = 'playing';
  stateT = stageT = 0;
  paused = false;
  world.beginStage(stage, loop);
  world.quiet = false;
  runner = new StageRunner(stage, loop, rush);
  livesAtStart = world.lives;
  input.release();
  ui.close();
  audio.duck(false);
  audio.music(COURSE[stage].music);
}
function showClear() {
  const { stage, loop } = world;
  const lives = world.lives * 5000, perfect = world.lives >= livesAtStart ? 25000 : 0;
  const noBurst = world.burstUsed ? 0 : TUNING.starBurst.bonus;
  world.addScore(lives + perfect + noBurst);
  if (stage < LAST) save.unlocked = Math.max(save.unlocked, stage + 2);
  recordScore();
  audio.music(null);
  audio.fanfare();
  const last = stage === LAST;
  const rows: [string, string][] = [['SHIPS', `+${lives}`]];
  if (perfect) rows.push(['NO SHIPS LOST', `+${perfect}`]);
  if (noBurst) rows.push(['NO STAR BURST', `+${noBurst}`]);
  if (world.grazes) rows.push(['BULLETS SKIMMED', String(world.grazes)]);
  rows.push(['SCORE', String(world.score)], ['STAR SHARDS THIS RUN', `+${banked}`]);
  ui.clear({
    title: last ? (loop ? `LOOP ${loop} CLEAR!` : 'YOU DID IT!') : 'STAGE CLEAR!',
    rows,
    next: last ? `START LOOP+${loop + 1}` : 'NEXT STAGE',
    go: () => startStage(last ? 0 : stage + 1, last ? loop + 1 : loop),
  });
}
function togglePause() {
  if (state !== 'playing' && state !== 'boss') return;
  paused = !paused;
  input.release();
  audio.duck(paused);
  if (!paused) return ui.close();
  ui.pause({ resume: togglePause, quit: goTitle, auto: () => input.autoShot });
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

// --- simulation ------------------------------------------------------------------
function step(dt: number) {
  stateT += dt;
  if (rush && inPlay() && !world.boss?.dying) rushTime += dt;
  toast.t += dt;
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
      shards: banked,
      rush,
      stage: rush ? 'BOSS RUSH' : `STAGE ${stage + 1}`,
      retry: () => {
        if (rush) return startRush();
        banked = 0;
        world.newGame(stage);
        startStage(stage, loop);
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
function hud() {
  const y = world.safeTop;
  g.fillStyle = 'rgba(16,9,40,0.66)';
  g.fillRect(0, 0, W, y + BAND);
  g.fillStyle = 'rgba(207,195,255,0.28)';
  g.fillRect(0, y + BAND - 1, W, 1);

  // Star Burst charge runs along the band's lower edge, out of the way until it's full.
  const full = world.charge >= 1;
  g.fillStyle = 'rgba(207,195,255,0.14)';
  g.fillRect(0, y + BAND - 4, W, 4);
  g.fillStyle = full ? (Math.sin(world.time * 10) > 0 ? C.white : C.cyan) : C.violet;
  g.fillRect(0, y + BAND - 4, W * world.charge, 4);

  // Left: score, ships, multiplier.
  text(g, String(world.score).padStart(7, '0'), 14, y + 9, 19, C.white, { edge: 'none' });
  if (world.lives > 4) {
    mini(24, y + 48);
    text(g, `×${world.lives}`, 40, y + 41, 14, C.white, { edge: 'none' });
  } else for (let i = 0; i < world.lives; i++) mini(23 + i * 25, y + 48);
  const m = world.mult;
  if (m > 1) {
    const col = m >= 8 ? C.magenta : m >= 4 ? C.tangerine : C.lemon;
    text(g, `×${m}`, 126, y + 38, 15, col, { edge: 'none', weight: 1.25 });
    g.fillStyle = 'rgba(255,248,238,0.18)';
    g.fillRect(126, y + 57, 30, 3);
    g.fillStyle = col;
    g.fillRect(126, y + 57, 30 * clamp(world.multTimer / TUNING.chain.timer, 0, 1), 3);
  }

  // Centre: where you are, or who you're fighting.
  const mid = 316, b = world.boss;
  if (b && !b.dying) {
    text(g, b.name.replace('THE ', ''), mid, y + 7, 12, C.white, { align: 'center', edge: 'none' });
    const w = 232 * Math.min(1, b.t / 1.6);
    g.fillStyle = 'rgba(255,248,238,0.18)';
    g.fillRect(mid - w / 2, y + 24, w, 6);
    g.fillStyle = b.hp / b.max > 0.34 ? C.tangerine : THREAT.rim;
    g.fillRect(mid - w / 2, y + 24, (w * b.hp) / b.max, 6);
  } else text(g, rush ? `BOSS RUSH ${clock(rushTime)}` : label(), mid, y + 11, 13, '#d9cfff', { align: 'center', edge: 'none' });

  // Below it: bells in effect, with the same symbols and colours the bells carry.
  const p = world.player;
  const levels = [[0, world.chain], [1, p.speed], [2, p.spread], [3, p.options], [4, p.shield], ...p.charms.map((n, i) => [COLORS + i, n])].filter(([k, n]) => n > (k ? 0 : 1));
  const wide = (k: number, n: number) => (k ? 32 : 30 + textWidth(String(n), 12));
  let x = mid - levels.reduce((s, [k, n]) => s + wide(k, n), 0) / 2;
  for (const [kind, n] of levels) {
    const { color } = BELLS[kind];
    g.save();
    g.translate(x + 12, y + 47);
    bellIcon(g, kind, 7, color, 2.2);
    g.fillStyle = color;
    if (!kind) text(g, String(n), 13, -6, 12, color, { edge: 'none' });
    else
      for (let i = 0; i < n; i++) {
        g.beginPath();
        g.arc(14, 6 - i * 6, 2, 0, TAU);
        g.fill();
      }
    g.restore();
    x += wide(kind, n);
  }
}
/** Flashing arrowheads under the band, where something big is about to enter. */
function arrivals() {
  if (state !== 'playing' || !runner || world.boss) return;
  for (const { x, ground, k } of runner.incoming()) {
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
/** Big stage-name cards, the boss alarm, and first-flight hints. */
function captions() {
  const H = world.H;
  const since = world.time - world.chargedAt;
  if (inPlay() && since >= 0 && since < 2) {
    const s = input.touch ? 'STAR BURST READY!' : 'STAR BURST READY · PRESS V';
    text(g, s, W / 2, noticeY + 14, 15, C.cyan, { align: 'center', alpha: clamp((2 - since) * 3, 0, 1) });
  }
  if (rush && state === 'playing' && !world.boss) text(g, `${world.stage + 1} OF ${COURSE.length}`, W / 2, H * 0.3, 20, C.lemon, { align: 'center' });
  if (!rush && state === 'playing' && stageT < 2.8) {
    const a = clamp(Math.min(stageT * 4, (2.8 - stageT) * 3), 0, 1);
    const s = COURSE[world.stage].name, size = Math.min(34, (34 * (W - 60)) / textWidth(s, 34));
    text(g, label(), W / 2, H * 0.36, 18, C.lemon, { align: 'center', alpha: a });
    text(g, s, W / 2, H * 0.36 + 36, size, C.white, { align: 'center', alpha: a, weight: 1.2 });
    if (world.side) text(g, 'FLY RIGHT!', W / 2, H * 0.36 + 88, 16, C.mint, { align: 'center', alpha: a });
  }
  if (runner && runner.warning >= 0 && !world.boss && state === 'playing') {
    const a = 0.55 + 0.45 * Math.sin(runner.warning * 13);
    g.fillStyle = 'rgba(255,111,208,0.16)';
    g.fillRect(0, H * 0.36 - 26, W, 90);
    text(g, 'A BOSS APPROACHES!', W / 2, H * 0.36, 32, C.magenta, { align: 'center', alpha: a, weight: 1.25 });
  }
  if (state === 'playing' && save.unlocked === 1 && world.stage === 0 && !world.loop && !rush) {
    const touch = input.touch;
    const hints: [number, number, string, string][] = [
      [3, 6.5, 'SHOOT CLOUDS TO FREE BELLS', touch ? 'DRAG ANYWHERE TO FLY' : 'ARROWS TO FLY · SPACE TO SHOOT'],
      [7, 12.5, 'SHOOT A BELL TO CHANGE ITS COLOR', 'FLY CLOSE TO LOCK IT, THEN CATCH IT'],
      [13.5, 20, 'BOMB THE TANKS BELOW', touch ? 'TAP BOMB' : 'PRESS X'],
    ];
    for (const [from, to, a, b] of hints) {
      if (stageT < from || stageT > to) continue;
      const alpha = clamp(Math.min((stageT - from) * 3, (to - stageT) * 3), 0, 1);
      g.fillStyle = `rgba(16,9,40,${0.66 * alpha})`;
      g.fillRect(0, noticeY, W, 62);
      text(g, a, W / 2, noticeY + 12, 15, C.white, { align: 'center', alpha });
      text(g, b, W / 2, noticeY + 38, 13, C.mint, { align: 'center', alpha });
    }
  }
  if (toast.t < 1.3) text(g, toast.s, W / 2, noticeY + 14, 15, C.mint, { align: 'center', alpha: clamp((1.3 - toast.t) * 3, 0, 1) });
}
/** The wordmark: eight letters bouncing in a row, with a bell swinging above. */
function logo(g: G) {
  const s = 'POLYBELL', size = 68, cols = [C.cyan, C.magenta, C.tangerine, C.lemon, C.mint, C.cyan, C.magenta, C.tangerine];
  const adv = 5.9 * (size / 6), y0 = 262 + world.safeTop * 0.5, x0 = W / 2 - textWidth(s, size) / 2;
  g.save();
  g.translate(W / 2, y0 - 172);
  g.rotate(Math.sin(world.time * 2.4) * 0.28);
  g.translate(0, 62);
  g.scale(2.7, 2.7);
  drawBell(g, Math.floor(world.time / 1.4) % 5, 0);
  g.restore();
  [...s].forEach((ch, i) => {
    const t = world.time * 2.6 - i * 0.45, y = y0 - Math.max(0, Math.sin(t)) ** 2 * 13;
    text(g, ch, x0 + i * adv + 3, y + 6, size, '#3a2470', { edge: 'none', weight: 1.55 });
    text(g, ch, x0 + i * adv, y, size, cols[i], { edge: 'glow', weight: 1.3 });
    text(g, ch, x0 + i * adv, y, size, C.white, { edge: 'none', weight: 0.32, alpha: 0.85 });
  });
  text(g, "A VECTOR CUTE-'EM-UP", W / 2, y0 + 100, 14, '#e0d6ff', { align: 'center' });
}

function render() {
  const k = canvas.width / W;
  g.setTransform(k, 0, 0, k, 0, 0);
  world.draw(g);
  if (state === 'title') {
    if (!document.querySelector('.menu.help, .menu.hangar')) logo(g);
  } else if (state !== 'gameover' || stateT < 1.5) hud();
  if (!paused) {
    arrivals();
    captions();
  }
  const p = world.player;
  ui.hud(inPlay(), input.touch, p.x > W - 180 && p.y > world.H - 200, world.charge >= 1, p.x < 180 && p.y > world.H - 200);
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
  navigator.serviceWorker.register('./sw.js').catch(() => {
    /* offline play is a bonus; the game runs without it */
  });
}
if (import.meta.env.DEV) {
  // Lets a test drive the game without a human: see README.
  Object.assign(window, { polybell: { world, input, save, step, render, startStage, newGame, startRush, TUNING, rushTime: () => rushTime, state: () => state, runner: () => runner, pause: (v: boolean) => (paused = v) } });
}
