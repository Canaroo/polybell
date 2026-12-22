import { audio } from './audio';
import { C, TAU, clamp, rand, reg, type G } from './draw';
import { BELLS, W, World, bellIcon, drawBell, drawShip } from './entities';
import { text, textWidth } from './font';
import { Input } from './input';
import { STAGES, StageRunner } from './stages';
import { persist, save } from './storage';
import { UI } from './ui';

type State = 'title' | 'playing' | 'boss' | 'clear' | 'gameover';

const STEP = 1 / 120;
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
let scale = 1, left = 0, top = 0, quality = 2;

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
    showClear();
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
  const w = W * scale, h = H * scale;
  left = (vw - w) / 2;
  top = (vh - h) / 2;
  cabinet.style.cssText = `left:${left}px;top:${top}px;width:${w}px;height:${h}px`;
  cabinet.classList.toggle('framed', !full);
  const st = Math.max(0, inset('top') - top), sb = Math.max(0, inset('bottom') - top);
  cabinet.style.setProperty('--u', `${scale}px`);
  cabinet.style.setProperty('--st', `${st}px`);
  cabinet.style.setProperty('--sb', `${sb}px`);
  world.safeTop = st / scale;
  world.safeBottom = sb / scale;
  const dpr = Math.min(devicePixelRatio || 1, quality);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  if (world.H !== H) world.setHeight(H);
}
addEventListener('resize', resize);
addEventListener('orientationchange', resize);

// --- flow ----------------------------------------------------------------------
function recordScore() {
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
  ui.title(newGame);
}
function newGame(stage: number) {
  world.newGame(stage);
  startStage(stage, 0);
}
function startStage(stage: number, loop: number) {
  state = 'playing';
  stateT = stageT = 0;
  paused = false;
  world.beginStage(stage, loop);
  world.quiet = false;
  runner = new StageRunner(stage, loop);
  livesAtStart = world.lives;
  input.release();
  ui.close();
  audio.duck(false);
  audio.music(`stage${stage as 0 | 1 | 2}`);
}
function showClear() {
  const { stage, loop } = world;
  const lives = world.lives * 5000, perfect = world.lives >= livesAtStart ? 25000 : 0;
  world.addScore(lives + perfect);
  if (stage < 2) save.unlocked = Math.max(save.unlocked, stage + 2);
  recordScore();
  audio.music(null);
  audio.fanfare();
  const last = stage === 2;
  const rows: [string, string][] = [['SHIPS', `+${lives}`]];
  if (perfect) rows.push(['NO SHIPS LOST', `+${perfect}`]);
  rows.push(['SCORE', String(world.score)]);
  ui.clear({
    title: last ? (loop ? `LOOP ${loop} CLEAR!` : 'YOU DID IT!') : 'STAGE CLEAR!',
    rows,
    next: last ? `START LOOP+${loop + 1}` : 'NEXT STAGE',
    go: () => startStage((stage + 1) % 3, last ? loop + 1 : loop),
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
      stage: `STAGE ${stage + 1}`,
      retry: () => {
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
  g.scale(0.42, 0.42);
  drawShip(g, 0, 0, 0, 0);
  g.restore();
};
function hud() {
  const y = 16 + world.safeTop;
  text(g, String(world.score).padStart(7, '0'), 16, y, 22, C.white);
  const m = world.mult;
  if (m > 1) {
    const col = m >= 8 ? C.magenta : m >= 4 ? C.tangerine : C.lemon;
    text(g, `×${m}`, 16, y + 33, 17, col, { weight: 1.2 });
    g.globalAlpha = 0.9;
    g.fillStyle = col;
    g.fillRect(58, y + 40, 62 * clamp(world.multTimer / 4.5, 0, 1), 4);
    g.globalAlpha = 1;
  }
  text(g, label(), W / 2 + 20, y + 3, 13, '#cfc3ff', { align: 'center' });

  const by = world.H - 22 - world.safeBottom;
  for (let i = 0; i < Math.min(world.lives, 9); i++) mini(24 + i * 29, by);
  // Bells in effect, shown with the same symbols the bells carry.
  const p = world.player;
  let x = 24;
  const levels: [number, number][] = [[1, p.speed], [2, p.spread], [3, p.options], [4, p.shield]];
  for (const [kind, n] of levels) {
    if (!n) continue;
    const { color } = BELLS[kind];
    g.save();
    g.translate(x, by - 38);
    g.fillStyle = 'rgba(26,19,56,0.7)';
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.fill(reg(6, 16));
    g.stroke(reg(6, 16));
    bellIcon(g, kind, 6.5, color, 2);
    g.fillStyle = color;
    for (let i = 0; i < n; i++) {
      g.beginPath();
      g.arc((i - (n - 1) / 2) * 7, 21, 2.2, 0, TAU);
      g.fill();
    }
    g.restore();
    x += 40;
  }
  if (world.chain > 1) text(g, `BELL CHAIN ${world.chain}`, 16, by - 86 + (x > 24 ? 0 : 40), 12, C.lemon);

  const b = world.boss;
  if (b && !b.dying) {
    const w = 400 * Math.min(1, b.t / 1.6), bx = (W - w) / 2, yy = y + 50;
    text(g, b.name, W / 2, yy - 4, 12, C.white, { align: 'center', alpha: clamp(b.t - 0.4, 0, 1) });
    g.fillStyle = 'rgba(26,19,56,0.75)';
    g.fillRect(bx - 3, yy + 15, w + 6, 12);
    g.fillStyle = b.hp / b.max > 0.34 ? C.magenta : C.tangerine;
    g.fillRect(bx, yy + 18, (w * b.hp) / b.max, 6);
  }
}
/** Big stage-name cards, the boss alarm, and first-flight hints. */
function captions() {
  const H = world.H;
  if (state === 'playing' && stageT < 2.8) {
    const a = clamp(Math.min(stageT * 4, (2.8 - stageT) * 3), 0, 1);
    const s = STAGES[world.stage].name, size = Math.min(34, (34 * (W - 60)) / textWidth(s, 34));
    text(g, label(), W / 2, H * 0.36, 18, C.lemon, { align: 'center', alpha: a });
    text(g, s, W / 2, H * 0.36 + 36, size, C.white, { align: 'center', alpha: a, weight: 1.2 });
  }
  if (runner && runner.warning >= 0 && !world.boss && state === 'playing') {
    const a = 0.55 + 0.45 * Math.sin(runner.warning * 13);
    g.fillStyle = 'rgba(255,111,208,0.16)';
    g.fillRect(0, H * 0.36 - 26, W, 90);
    text(g, 'A BOSS APPROACHES!', W / 2, H * 0.36, 32, C.magenta, { align: 'center', alpha: a, weight: 1.25 });
  }
  if (state === 'playing' && save.unlocked === 1 && world.stage === 0 && !world.loop) {
    const touch = input.touch;
    const hints: [number, number, string, string][] = [
      [3, 6.5, 'SHOOT CLOUDS TO FREE BELLS', touch ? 'DRAG ANYWHERE TO FLY' : 'ARROWS TO FLY · SPACE TO SHOOT'],
      [7, 12.5, 'SHOOT A BELL TO CHANGE ITS COLOR', 'THEN FLY INTO IT'],
      [13.5, 20, 'BOMB THE TANKS BELOW', touch ? 'TAP BOMB' : 'PRESS X'],
    ];
    for (const [from, to, a, b] of hints) {
      if (stageT < from || stageT > to) continue;
      const alpha = clamp(Math.min((stageT - from) * 3, (to - stageT) * 3), 0, 1);
      text(g, a, W / 2, H * 0.6, 16, C.white, { align: 'center', alpha });
      text(g, b, W / 2, H * 0.6 + 28, 13, C.mint, { align: 'center', alpha });
    }
  }
  if (toast.t < 1.3) text(g, toast.s, W / 2, H * 0.72, 16, C.mint, { align: 'center', alpha: clamp((1.3 - toast.t) * 3, 0, 1) });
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
    text(g, ch, x0 + i * adv + 3, y + 6, size, '#3a2470', { glow: false, weight: 1.55 });
    text(g, ch, x0 + i * adv, y, size, cols[i], { weight: 1.3 });
    text(g, ch, x0 + i * adv, y, size, C.white, { glow: false, weight: 0.32, alpha: 0.85 });
  });
  text(g, "A VECTOR CUTE-'EM-UP", W / 2, y0 + 100, 14, '#e0d6ff', { align: 'center' });
}

function render() {
  const k = canvas.width / W;
  g.setTransform(k, 0, 0, k, 0, 0);
  world.draw(g);
  if (state === 'title') {
    if (!document.querySelector('.menu.help')) logo(g);
  } else if (state !== 'gameover' || stateT < 1.5) hud();
  if (!paused) captions();
  ui.hud(inPlay(), input.touch);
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
    quality -= 0.5;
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
  Object.assign(window, { polybell: { world, input, save, step, render, startStage, newGame, state: () => state, runner: () => runner, pause: (v: boolean) => (paused = v) } });
}
