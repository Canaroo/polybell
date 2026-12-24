/**
 * Can you tell what is live from what is scenery?
 *
 *   npx vite --port 5199 --strictPort      (in another terminal)
 *   node tools/contrast.mjs [stages, from 1, e.g. 1,6,18]
 *
 * Plays every stage by day and after the turn, freezes it with enemies about,
 * and compares each one with the bare scenery behind it. The score is how much
 * darker than the background its darkest part is, plus how much lighter its
 * lightest part is, in steps of lightness (0-100 each way). Below FLOOR an
 * enemy counts as hard to see. Needs Playwright, which is not one of the
 * project's packages.
 */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const FLOOR = 65, URL = process.env.GAME ?? 'http://localhost:5199/';
const queue = process.argv[2] ? process.argv[2].split(',').map((n) => n - 1) : [...Array(20).keys()];
const browser = await chromium.launch(), rows = [];

function look([stage, night]) {
  const P = window.polybell, w = P.world, pl = w.player, cv = document.getElementById('game'), g = cv.getContext('2d');
  P.pause(false);
  P.newGame(stage);
  P.input.axis = () => [0, 0];
  Object.defineProperty(P.input, 'fire', { get: () => false, configurable: true });
  const R = P.runner(), step = () => { pl.inv = 1; P.step(1 / 120); };
  for (let i = 0; i < 200; i++) step();
  const t = night ? R.cues[R.mid].t + 6 : 14;
  if (night) R.i = R.mid + 1;
  while (R.cues[R.i] && R.cues[R.i].t < t) R.i++;
  R.t = Math.max(R.t, t - 0.5);
  w.scenery.turned = night ? 1 : 0;
  w.scenery.travel = w.scenery.far * (night ? 0.6 : 0.12);
  const near = () => w.enemies.filter((e) => e.x > 40 && e.x < 560 && e.y > 150 && e.y < w.H - 80 && (P.DEFS[e.kind].solid?.(e) ?? true));
  for (let i = 0; i < 3600 && !w.boss; i++) {
    step();
    if (i > 500 && near().length > 5 && near().some((e) => P.DEFS[e.kind].ground)) break;
  }
  P.pause(true);
  // Only the enemies and the scenery: shots passing in front would flatter the result.
  const lists = ['enemies', 'gates', 'bells', 'clouds', 'hearts', 'bombs', 'popups', 'waves', 'lasers', 'scars', 'banners'], kept = {}, foes = near();
  for (const n of lists) { kept[n] = w[n]; w[n] = []; }
  const pools = [w.orbs, w.shots, w.bits].map((p) => [p, p.n]);
  for (const [p] of pools) p.n = 0;
  for (const f of ['draw', 'drawCore', 'drawReticle']) pl[f] = () => {};
  const shot = () => { P.render(); return g.getImageData(0, 0, cv.width, cv.height).data; }, bare = shot();
  w.enemies = kept.enemies;
  const full = shot(), W = cv.width, H = cv.height, k = W / 600;
  for (const n of lists) w[n] = kept[n];
  for (const [p, n] of pools) p.n = n;
  for (const f of ['draw', 'drawCore', 'drawReticle']) delete pl[f];
  const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const light = (d, o) => { const y = 0.2126 * lin(d[o]) + 0.7152 * lin(d[o + 1]) + 0.0722 * lin(d[o + 2]); return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y; };
  return foes.map((e) => {
    const r = P.DEFS[e.kind].r, L = [];
    let back = 0, n = 0;
    for (let y = Math.max(0, ((e.y - r * 1.5) * k) | 0); y < Math.min(H, (e.y + r * 1.5) * k); y++) for (let x = Math.max(0, ((e.x - r * 1.5) * k) | 0); x < Math.min(W, (e.x + r * 1.5) * k); x++) {
      const o = (y * W + x) * 4;
      if (Math.abs(full[o] - bare[o]) + Math.abs(full[o + 1] - bare[o + 1]) + Math.abs(full[o + 2] - bare[o + 2]) > 20) L.push(light(full, o));
      back += light(bare, o);
      n++;
    }
    L.sort((a, b) => a - b);
    const at = (q) => L[(L.length * q) | 0] ?? 0;
    back /= n;
    return { kind: e.kind, ground: !!P.DEFS[e.kind].ground, score: Math.round(Math.max(0, back - at(0.08)) + Math.max(0, at(0.92) - back)) };
  });
}
await Promise.all([0, 1, 2].map(async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(() => localStorage.setItem('polybell.save.v1', JSON.stringify({ unlocked: 20, course: 20, rules: 3, stars: [], intro: true, flow: 2, music: false, sfx: false })));
  await page.goto(URL);
  await page.waitForFunction(() => window.polybell);
  while (queue.length) {
    const stage = queue.shift();
    for (const night of [false, true]) for (const f of await page.evaluate(look, [stage, night])) rows.push({ stage: stage + 1, half: night ? 2 : 1, ...f });
  }
}));
await browser.close();
const worst = new Map();
for (const r of rows) { const id = `${r.stage}/${r.half} ${r.kind}`; if (!(worst.get(id)?.score <= r.score)) worst.set(id, r); }
const all = [...worst.values()].sort((a, b) => a.score - b.score), bad = all.filter((r) => r.score < FLOOR), mid = (l) => l.map((r) => r.score).sort((a, b) => a - b)[l.length >> 1];
console.log(`${rows.length} enemies seen. Typical score: flying ${mid(rows.filter((r) => !r.ground))}, on the ground ${mid(rows.filter((r) => r.ground))}. Lowest:`);
for (const r of all.slice(0, 8)) console.log(`  stage ${r.stage}, half ${r.half}: ${r.kind} ${r.score}`);
console.log(bad.length ? `${bad.length} below ${FLOOR}: hard to see.` : `None below ${FLOOR}.`);
process.exitCode = bad.length ? 1 : 0;
