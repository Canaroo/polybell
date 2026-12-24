import { CONFETTI, TAU, casting, mix, type G } from './draw';

/**
 * Wear and tear for the bosses. Each one breaks the way the thing it is made of
 * would: china chips, tin dents and pops its rivets, plush splits along its
 * seams, glass stars. Every mark is placed by hand on a particular part, drawn
 * in that part's own frame so it moves with it, and cut to its outline. Faces
 * are left alone.
 *
 * `n` is how far gone the boss is: 1 marked, 2 battered, 3 coming apart.
 */
const DARK = '#1a0b30';
type Pts = number[];
const trace = (g: G, p: Pts, shut = false) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  if (shut) g.closePath();
};
const blob = (g: G, x: number, y: number, rx: number, ry = rx, turn = 0) => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, TAU);
  g.fill();
};
/** Draws at a spot, turned, and puts everything back afterwards. */
function at(g: G, x: number, y: number, turn: number, fn: () => void, s = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(s, s);
  g.lineCap = g.lineJoin = 'round';
  fn();
  g.restore();
}

// --- the kinds of damage ---------------------------------------------------------------------
/** A fine crack that thins as it runs, with a lit edge so it reads as cut into the surface. Branches start part-way along. */
function crack(g: G, p: Pts, w = 2.6, ...limbs: Pts[]) {
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const run = (q: Pts, wide: number) => {
    const n = q.length / 2 - 1;
    for (const [off, col, k] of [[1.3, 'rgba(255,255,255,0.55)', 0.7], [0, DARK, 1]] as const) {
      g.strokeStyle = col;
      for (let i = 0; i < n; i++) {
        g.lineWidth = Math.max(0.9, wide * (1 - (i / n) * 0.72) * k);
        g.beginPath();
        g.moveTo(q[i * 2] + off, q[i * 2 + 1] + off);
        g.lineTo(q[i * 2 + 2] + off, q[i * 2 + 3] + off);
        g.stroke();
      }
    }
  };
  for (const l of limbs) run(l, w * 0.62);
  run(p, w);
  g.restore();
}
/** A piece gone: `edge` is the raw material showing round the break, `hole` what is behind it. */
function chip(g: G, p: Pts, edge: string, hole = DARK, lip = 3) {
  g.save();
  g.lineJoin = 'round';
  trace(g, p, true);
  g.fillStyle = hole;
  g.fill();
  g.clip();
  g.strokeStyle = edge;
  g.lineWidth = lip * 2;
  g.stroke();
  g.strokeStyle = 'rgba(26,11,48,0.55)';
  g.lineWidth = 1.4;
  g.stroke();
  g.restore();
}
/** Metal pushed in: dark where it turns from the light, bright along the far lip, with a crease across. */
function dent(g: G, x: number, y: number, rx: number, ry: number, turn = 0) {
  at(g, x, y, turn, () => {
    const l = g.createLinearGradient(0, -ry, 0, ry);
    l.addColorStop(0, 'rgba(18,8,44,0.72)');
    l.addColorStop(0.6, 'rgba(18,8,44,0.28)');
    l.addColorStop(1, 'rgba(255,255,255,0.42)');
    g.fillStyle = l;
    blob(g, 0, 0, rx, ry);
    g.strokeStyle = 'rgba(255,255,255,0.75)';
    g.lineWidth = 1.7;
    g.beginPath();
    g.ellipse(0, 0, rx, ry, 0, 0.35, Math.PI - 0.35);
    g.stroke();
    g.strokeStyle = 'rgba(18,8,44,0.7)';
    g.lineWidth = 1.5;
    trace(g, [-rx * 0.62, -ry * 0.1, -rx * 0.1, ry * 0.18, rx * 0.55, -ry * 0.12]);
    g.stroke();
  });
}
/** Long scrapes through the paint to whatever is under it. */
function scrape(g: G, x: number, y: number, len: number, turn: number, under: string, rows = 3) {
  at(g, x, y, turn, () => {
    for (let i = 0; i < rows; i++) {
      const v = (i - (rows - 1) / 2) * 4.4, a = -len / 2 + ((i * 7) % 5) * 2, b = len / 2 - ((i * 11) % 7) * 2;
      g.strokeStyle = 'rgba(26,11,48,0.6)';
      g.lineWidth = 3.4;
      trace(g, [a, v + 1, b, v - 0.6]);
      g.stroke();
      g.strokeStyle = under;
      g.lineWidth = 1.9;
      trace(g, [a, v, b, v - 1.6]);
      g.stroke();
    }
  });
}
/** Burnt: a soft smudge with a few cinders in it. */
function soot(g: G, x: number, y: number, r: number) {
  g.save();
  const s = g.createRadialGradient(x, y, 0, x, y, r);
  s.addColorStop(0, 'rgba(16,6,30,0.78)');
  s.addColorStop(0.55, 'rgba(16,6,30,0.42)');
  s.addColorStop(1, 'rgba(16,6,30,0)');
  g.fillStyle = s;
  blob(g, x, y, r);
  g.fillStyle = 'rgba(255,176,74,0.85)';
  for (const [a, d] of [[0.4, 0.3], [2.4, 0.42], [4.4, 0.22]]) blob(g, x + Math.cos(a) * r * d, y + Math.sin(a) * r * d, 1.3);
  g.restore();
}
/** Cloth split open: stuffing pushes out between two edges, and the stitches that held it hang loose. */
function rip(g: G, x: number, y: number, len: number, turn: number, wide = 7) {
  at(g, x, y, turn, () => {
    const l = len / 2, lens = new Path2D(`M${-l} 0Q0 ${-wide * 1.5} ${l} 0Q0 ${wide * 1.5} ${-l} 0Z`);
    g.fillStyle = DARK;
    g.fill(lens);
    g.fillStyle = '#fffaf0';
    for (let i = -2; i <= 2; i++) blob(g, i * l * 0.3, (i % 2 ? 1 : -1) * wide * 0.16, wide * (0.72 - Math.abs(i) * 0.13));
    g.fillStyle = '#d9cbe6';
    for (let i = -1; i <= 1; i++) blob(g, i * l * 0.34 + 2, wide * 0.26, wide * 0.26);
    g.strokeStyle = DARK;
    g.lineWidth = 2;
    g.stroke(lens);
    g.lineWidth = 1.6;
    for (let i = -2; i <= 2; i++) {
      const u = i * l * 0.38, v = wide * 0.78 * (1 - (u / l) ** 2);
      g.beginPath();
      g.moveTo(u, -v - 3);
      g.lineTo(u + 1.5, -v + 2);
      g.moveTo(u + 2, v + 3);
      g.lineTo(u + 0.5, v - 2);
      g.stroke();
    }
  });
}
/** A mend: a square of odd cloth, sewn on in a hurry. */
function patch(g: G, x: number, y: number, w: number, h: number, turn: number, col: string, thread = '#fffaf0') {
  at(g, x, y, turn, () => {
    trace(g, [-w / 2, -h / 2 + 1, w / 2 - 1, -h / 2, w / 2, h / 2 - 1, -w / 2 + 2, h / 2], true);
    g.fillStyle = col;
    g.fill();
    g.strokeStyle = DARK;
    g.lineWidth = 1.8;
    g.stroke();
    g.strokeStyle = thread;
    g.lineWidth = 1.6;
    g.setLineDash([3.2, 3]);
    trace(g, [-w / 2 + 3, -h / 2 + 4, w / 2 - 4, -h / 2 + 3, w / 2 - 3, h / 2 - 4, -w / 2 + 5, h / 2 - 3], true);
    g.stroke();
  });
}
/** A sticking plaster; two make a cross. */
function plaster(g: G, x: number, y: number, len: number, turn: number, crossed = false) {
  for (const a of crossed ? [turn + 1.5, turn] : [turn]) at(g, x, y, a, () => {
    const h = len * 0.32;
    g.beginPath();
    g.roundRect(-len / 2, -h / 2, len, h, h / 2);
    g.fillStyle = '#ffd9b0';
    g.fill();
    g.strokeStyle = DARK;
    g.lineWidth = 1.7;
    g.stroke();
    g.fillStyle = '#fff3e0';
    g.fillRect(-len * 0.17, -h / 2 + 1.6, len * 0.34, h - 3.2);
    g.fillStyle = '#c98a68';
    for (const s of [-1, 1]) for (const v of [-1, 1]) blob(g, s * len * 0.31, v * h * 0.18, 0.9);
  });
}
/** Glass struck at a point: uneven shards round a hole, with long cracks racing away from it. */
function star(g: G, x: number, y: number, r: number, turn = 0, hole = true) {
  at(g, x, y, turn, () => {
    const reach = [1, 0.5, 0.8, 0.42, 1.1, 0.55, 0.72], n = reach.length;
    const ray = (i: number, k: number): [number, number] => { const a = (i / n) * TAU + (i % 2) * 0.22; return [Math.cos(a) * r * k, Math.sin(a) * r * k]; };
    // Two of the shards have shifted, and catch the light.
    for (const [i, c] of [[0, 'rgba(255,255,255,0.4)'], [3, 'rgba(255,255,255,0.22)'], [5, 'rgba(20,8,50,0.4)']] as const) {
      trace(g, [0, 0, ...ray(i, 0.55), ...ray(i + 1, 0.5)], true);
      g.fillStyle = c;
      g.fill();
    }
    for (const [off, col] of [[1.2, 'rgba(20,8,50,0.75)'], [0, 'rgba(240,250,255,0.96)']] as const) {
      g.fillStyle = col;
      reach.forEach((k, i) => {
        // Each crack is a sliver: widest at the blow, kinked, and drawn out to nothing.
        const [ex, ey] = ray(i, k), [mx, my] = ray(i + 0.16, k * 0.5), px = (-ey / (r * k)) * 1.3, py = (ex / (r * k)) * 1.3;
        trace(g, [px + off, py + off, mx + px * 0.7 + off, my + py * 0.7 + off, ex + off, ey + off, mx - px * 0.7 + off, my - py * 0.7 + off, -px + off, -py + off], true);
        g.fill();
      });
    }
    if (!hole) return;
    trace(g, [-r * 0.27, -r * 0.1, r * 0.02, -r * 0.3, r * 0.27, -r * 0.08, r * 0.14, r * 0.22, -r * 0.16, r * 0.2], true);
    g.fillStyle = DARK;
    g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 1.3;
    g.stroke();
  });
}
/** Wood split along the grain: a long pale gash, dark down the middle, with one sliver lifting off. */
function splinter(g: G, x: number, y: number, len: number, turn: number, pale = '#f0c890') {
  at(g, x, y, turn, () => {
    const l = len / 2 + 3;
    trace(g, [-l, 0, -l * 0.45, -4, l * 0.2, -3, l, 0.5, l * 0.3, 4, -l * 0.4, 3.4], true);
    g.fillStyle = pale;
    g.fill();
    g.strokeStyle = DARK;
    g.lineWidth = 1.5;
    g.stroke();
    trace(g, [-l * 0.6, 0.2, l * 0.1, -1.1, l * 0.66, 0.5, l * 0.1, 1.5], true);
    g.fillStyle = DARK;
    g.fill();
    trace(g, [l * 0.1, -3, l * 0.62, -8.5, l * 0.5, -2.4], true);
    g.fillStyle = '#fff0d0';
    g.fill();
    g.stroke();
  });
}
/** A folded sheet that has been crushed: soft creases, light on one side and dark on the other. */
function crease(g: G, ...lines: Pts[]) {
  g.save();
  g.lineCap = g.lineJoin = 'round';
  for (const [off, col] of [[1.4, 'rgba(255,255,255,0.7)'], [0, 'rgba(40,12,60,0.62)']] as const) {
    g.strokeStyle = col;
    g.lineWidth = 1.8;
    for (const l of lines) {
      trace(g, l.map((v) => v + off));
      g.stroke();
    }
  }
  g.restore();
}
/** Paper torn in from an edge: the white fibres show along the tear. */
const torn = (g: G, p: Pts, behind = '#2a1850') => chip(g, p, '#fff8ea', behind, 3.4);
/** Sticky tape holding it together. */
function tape(g: G, x: number, y: number, len: number, turn: number) {
  at(g, x, y, turn, () => {
    const l = len / 2;
    trace(g, [-l, -5, -l + 2, -2.5, -l, 0, -l + 2, 2.5, -l, 5, l, 5, l - 2, 2.5, l, 0, l - 2, -2.5, l, -5], true);
    g.fillStyle = 'rgba(255,240,180,0.86)';
    g.fill();
    g.strokeStyle = 'rgba(26,11,48,0.55)';
    g.lineWidth = 1.2;
    g.stroke();
  });
}
/** A bolt that has gone, leaving its hole and a streak of rust. */
function hole(g: G, x: number, y: number, r = 3.2, rust = true) {
  g.save();
  if (rust) {
    const l = g.createLinearGradient(0, y, 0, y + r * 5);
    l.addColorStop(0, 'rgba(190,96,44,0.9)');
    l.addColorStop(1, 'rgba(190,96,44,0)');
    g.fillStyle = l;
    g.fillRect(x - r * 0.7, y, r * 1.4, r * 5);
  }
  g.fillStyle = DARK;
  blob(g, x, y, r);
  g.strokeStyle = 'rgba(255,255,255,0.7)';
  g.lineWidth = 1.1;
  g.beginPath();
  g.arc(x, y, r, 0.2, 2.2);
  g.stroke();
  g.restore();
}
/** A spring that has burst out, nodding. */
function coil(g: G, x: number, y: number, len: number, turn: number, t: number, col = '#e8ecff') {
  at(g, x, y, turn + Math.sin(t * 9) * 0.16, () => {
    const p: Pts = [];
    for (let i = 0; i <= 10; i++) p.push(i === 0 || i === 10 ? 0 : i % 2 ? 5.5 : -5.5, (-len * i) / 10);
    for (const [w, c] of [[5, DARK], [2.4, col]] as const) {
      g.strokeStyle = c;
      g.lineWidth = w;
      trace(g, p);
      g.stroke();
    }
  });
}
/** Bare wires, spitting. */
function wires(g: G, x: number, y: number, turn: number, t: number) {
  at(g, x, y, turn, () => {
    for (const [i, col] of ['#ff5f7a', '#5ff2ff', '#ffe85c'].entries()) {
      const s = Math.sin(t * 5 + i) * 3, d = `M0 0C${(i - 1) * 8} 8 ${(i - 1) * 12 + s} 10 ${(i - 1) * 9 + s} ${17 + i * 3}`;
      for (const [w, c] of [[4.6, DARK], [2.4, col]] as const) {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.stroke(new Path2D(d));
      }
    }
    const k = (t * 1.9) % 1;
    if (k > 0.45) return;
    g.strokeStyle = '#fff6c0';
    g.lineWidth = 1.8;
    g.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = 0.4 + i * 0.6, r = 5 + k * 22;
      g.moveTo(Math.cos(a) * r, 20 + Math.sin(a) * r);
      g.lineTo(Math.cos(a) * (r + 6), 20 + Math.sin(a) * (r + 6));
    }
    g.stroke();
  });
}
/** A lazy thread of smoke, drifting up and fading. */
function smoke(g: G, x: number, y: number, t: number, col = '#5a4a78', s = 1) {
  g.save();
  const was = g.globalAlpha;
  for (let i = 0; i < 4; i++) {
    const k = (t * 0.55 + i / 4) % 1;
    g.globalAlpha = was * Math.sin(k * Math.PI) * 0.6;
    g.fillStyle = i % 2 ? col : mix(col, '#ffffff', 0.25);
    blob(g, x + Math.sin(k * 5 + i) * 5 * s, y - k * 40 * s, (3.5 + k * 8) * s);
  }
  g.restore();
}
/** Something runny leaking out and dripping. */
function drip(g: G, x: number, y: number, len: number, t: number, col: string) {
  g.save();
  g.lineCap = 'round';
  for (const [w, c] of [[7, DARK], [4.2, col]] as const) {
    g.strokeStyle = c;
    g.lineWidth = w;
    trace(g, [x, y, x, y + len * (0.8 + Math.sin(t * 2) * 0.1)]);
    g.stroke();
  }
  const k = (t * 0.8) % 1;
  g.globalAlpha *= 1 - k * k;
  g.fillStyle = col;
  blob(g, x, y + len + k * k * 46, 2.8, 3.6);
  g.restore();
}
/** Air or water forced out through a leak. */
function jet(g: G, x: number, y: number, turn: number, t: number, col: string) {
  at(g, x, y, turn, () => {
    g.strokeStyle = col;
    for (let i = 0; i < 6; i++) {
      const k = (t * 1.7 + i / 6) % 1, a = ((i % 3) - 1) * 0.22;
      g.globalAlpha = 1 - k;
      g.lineWidth = 2.6 - k;
      trace(g, [Math.cos(a) * k * 30, Math.sin(a) * k * 30 + k * k * 8, Math.cos(a) * (k * 30 + 8), Math.sin(a) * (k * 30 + 8) + k * k * 10]);
      g.stroke();
    }
  });
}

// --- who gets what ---------------------------------------------------------------------------
/** Where someone has been at the hot dog. */
export const BITE = [[47, -11, 11], [45, 6, 11], [47, 21, 9]];
type Mark = (g: G, n: number, t: number) => void;
/** `on` is cut to the outline of the part; `off` may stick out of it: springs, smoke, loose wires. */
interface Marks { on?: Mark; off?: Mark }
const TIN = '#dfe9f6', CLAY = '#fff3e4', TIMBER = '#f0c890', HIDE = '#f6cfa0', RUBBER = '#fff3b0';

const MARKS: Record<string, Marks> = {
  // Glazed china covered in mirror tiles: tiles drop off, the glaze crazes, a chunk breaks out and it leaks tea.
  teapot: {
    on(g, n) {
      const tile = (c: number, r: number) => { g.fillStyle = '#251650'; g.fillRect(-80 + c * 18, -44 + r * 19, 17, 18); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1; g.strokeRect(-79 + c * 18, -43 + r * 19, 15, 16); };
      tile(7, 2); tile(6, 1);
      crack(g, [66, -26, 52, -20, 47, -8, 34, -14, 29, -24], 3, [47, -8, 50, 4, 44, 12]);
      if (n > 1) { tile(1, 3); tile(2, 3); tile(7, 3); crack(g, [-76, -6, -60, 0, -54, 12, -40, 14, -36, 26], 3.2, [-54, 12, -58, 24, -50, 34], [-60, 0, -52, -12]); }
      if (n > 2) { chip(g, [30, 54, 34, 38, 42, 34, 46, 24, 58, 28, 64, 22, 78, 40, 60, 54], CLAY, '#6a3518', 4); crack(g, [34, 38, 22, 34, 14, 40], 2.4); }
    },
    off(g, n, t) { if (n > 2) { drip(g, 48, 50, 14, t, '#d98a4a'); smoke(g, 50, 30, t, '#e8dcf6', 0.7); } },
  },
  lid: { on(g, n) { if (n > 1) { crack(g, [22, -18, 16, -10, 22, -4, 14, 2], 2.6); if (n > 2) chip(g, [-48, 3, -40, -5, -33, -4, -30, -12, -22, -20, -46, -20], CLAY); } } },
  // A wooden toy box: split boards, a sprung corner; the clown gets a plaster.
  jackbox: {
    on(g, n) {
      splinter(g, -26, 18, 26, 0.1);
      if (n > 1) { splinter(g, 27, 1, 20, 0.05); crack(g, [38, 22, 28, 20, 24, 26, 16, 25], 2.6); }
      if (n > 2) { chip(g, [-42, 46, -40, 26, -32, 30, -27, 24, -22, 34, -12, 34, -10, 46], TIMBER, DARK, 3.4); hole(g, 33, 36, 2.6, false); }
    },
    off(g, n, t) { if (n > 2) coil(g, -28, 36, 18, -1.9, t); },
  },
  jackhead: { on(g, n) { if (n > 1) plaster(g, 13, 13, 15, -0.5, n > 2); crack(g, [-12, -21, -9, -15, -14, -11], 2.2); } },
  // Leather: scuffed toe, bullet holes in the cuff, then the sole gapes open and shows its nails.
  boot: {
    on(g, n) {
      scrape(g, -45, 34, 20, -0.35, HIDE, 3);
      if (n > 1) { rip(g, 28, 14, 24, 1.45, 4.5); for (const [x, y] of [[-17, -43], [20, -45]]) { soot(g, x, y, 9); hole(g, x, y, 3.2, false); } }
      if (n > 2) { g.fillStyle = DARK; g.fill(new Path2D('M-70 42C-50 38-26 40-12 45L-14 48C-34 46-50 50-70 54Z')); g.fillStyle = TIN; for (const x of [-50, -40, -30, -21]) { trace(g, [x - 1.8, 40, x + 1.8, 40, x, 47], true); g.fill(); } patch(g, 22, -8, 14, 12, 0.2, '#8a5cc8'); }
    },
    off(g, n, t) { if (n > 2) smoke(g, 20, -48, t, '#c8b0a0', 0.6); },
  },
  // A snake: scraped scales, a bandaged neck, and a hat that has been shot through.
  snakeneck: { on(g, n) {
    if (n > 1) for (const x of [-9, 0, 9]) at(g, x, 0, x * 0.02, () => { g.fillStyle = '#fff3e0'; g.strokeStyle = DARK; g.lineWidth = 1.6; g.beginPath(); g.rect(-5.5, -22.5, 11, 45); g.fill(); g.stroke(); });
    else scrape(g, 0, -4, 24, 0.5, '#f2ffc0', 3);
  } },
  snakecoil: { on(g, n) {
    scrape(g, -42, -4, 26, -0.15, '#f2ffc0', 3);
    if (n > 1) { chip(g, [34, 8, 40, -4, 50, -6, 62, 2, 58, 13, 44, 15], '#f2ffc0', '#7a8f3c', 2.5); plaster(g, -8, 4, 24, -0.4, n > 2); }
  } },
  snakehat: { on(g, n) {
    hole(g, 10, -17, 3.4, false);
    if (n > 1) { crack(g, [-22, -24, -15, -19, -17, -12, -10, -9], 2.4); hole(g, -5, -24, 2.8, false); }
    if (n > 2) torn(g, [25, 14, 28, 3, 34, 6, 38, -1, 50, -6, 52, 12], '#5a2f50');
  } },
  // A steel cart: dents and lost rivets; the umbrella tears; somebody has had a bite of the hot dog.
  cart: {
    on(g, n) {
      dent(g, 28, 4, 14, 8, -0.2);
      if (n > 1) { hole(g, 46, -24, 2.8); hole(g, -46, -24, 2.8); scrape(g, -40, 10, 20, 0.9, TIN, 3); dent(g, 6, 24, 12, 6, 0.15); }
      if (n > 2) { chip(g, [56, 36, 38, 36, 36, 26, 41, 22, 38, 15, 46, 16, 52, 10], TIN, DARK, 2.6); soot(g, 38, -14, 13); }
    },
    off(g, n, t) { if (n > 2) smoke(g, 42, -36, t, '#e8dcf6', 0.9); },
  },
  brolly: { on(g, n) { if (n > 1) torn(g, [56, -68, 52, -80, 60, -86, 57, -96, 68, -92, 78, -84, 74, -68]); if (n > 2) { torn(g, [-30, -68, -24, -82, -14, -84, -16, -92, -4, -86, -6, -70]); g.strokeStyle = TIN; g.lineWidth = 2; trace(g, [21, -112, 66, -72]); g.stroke(); } } },
  hotdog: { off(g, n) { if (n < 2) return; g.strokeStyle = '#ffd8b0'; g.lineWidth = 3; for (const [x, y, r] of BITE) { g.beginPath(); g.arc(x, y, r + 1.2, 2.2, 4.2); g.stroke(); } } },
  // A bird: feathers knocked out in tufts, a bald patch, a plaster on the crown of its head.
  pigeon: {
    on(g, n) {
      const tuft = (x: number, y: number, a: number) => at(g, x, y, a, () => { for (const k of [-0.5, 0, 0.5]) at(g, 0, 0, k, () => { g.fillStyle = '#e4ecff'; g.fill(new Path2D('M0 0C5-4 5-13 0-17C-5-13-5-4 0 0Z')); g.strokeStyle = '#2a3470'; g.lineWidth = 1.5; g.stroke(new Path2D('M0 0C5-4 5-13 0-17C-5-13-5-4 0 0ZM0-1V-13')); }); });
      tuft(-26, 34, 2.7); tuft(-10, 46, 2.4);
      if (n > 1) { g.fillStyle = '#ffc9c0'; g.strokeStyle = '#2a3470'; g.lineWidth = 1.8; g.beginPath(); g.ellipse(34, 45, 17, 9, -0.35, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#d98a88'; for (const [x, y] of [[26, 47], [33, 43], [40, 44], [34, 49]]) blob(g, x, y, 1.3); tuft(20, 50, -2.4); tuft(49, 36, 2); }
      if (n > 2) { plaster(g, -44, 14, 26, 0.7, true); tuft(4, 40, 2.9); }
    },
  },
  dovehead: { on(g, n) { plaster(g, 18, 14, 18, -0.8, n > 2); } },
  wing: { on(g, n) { if (n > 1) torn(g, [68, 42, 60, 30, 64, 24, 54, 22, 60, 12, 90, 20], '#3a4a8c'); if (n > 2) torn(g, [30, 50, 34, 34, 28, 28, 40, 26, 46, 34, 44, 50], '#3a4a8c'); } },
  crown: { on(g, n) { crack(g, [22, -48, 17, -40, 22, -34, 18, -27], 2.4); if (n > 1) chip(g, [-12, -46, -9, -40, -4, -42, 2, -36, 6, -46, 8, -66, -6, -66], '#fff3b0', '#1b2a50', 2.4); } },
  // Factory steel: scratched enamel, a cracked screen, and in the end its wiring.
  robot: {
    on(g, n) {
      scrape(g, -30, 12, 16, 1.4, TIN, 3); dent(g, 6, 32, 11, 5, 0.1);
      if (n > 1) star(g, 18, -16, 13, 0.4); if (n > 2) { chip(g, [-38, -6, -28, -8, -26, -16, -18, -20, -22, -30, -40, -30], TIN, DARK, 2.8); soot(g, -24, -20, 12); }
    },
    off(g, n, t) { if (n > 1) wires(g, 31, 14, -0.5, t); if (n > 2) { wires(g, -28, -18, 1.2, t + 0.5); smoke(g, -26, -24, t); } },
  },
  // Bodywork: a creased wing, keyed doors, smashed glass and a headlight out.
  car: {
    on(g, n) {
      dent(g, 38, 40, 9, 17, 0.1); scrape(g, -43, 24, 34, 1.5, TIN, 2);
      if (n > 1) { star(g, 17, -49, 12, 0.3, false); g.fillStyle = DARK; blob(g, 36, 76, 8.5); star(g, 36, 76, 9, 0.8, false); dent(g, -38, 54, 8, 12, -0.2); }
      if (n > 2) { chip(g, [-52, -40, -40, -48, -37, -60, -32, -64, -34, -90, -52, -90], '#c0522a', '#1a2744', 3); star(g, -20, 7, 13, 1.2, false); soot(g, 0, 58, 24); crease(g, [-26, 60, -10, 66, 8, 61, 26, 67]); }
    },
    off(g, n, t) { if (n > 2) smoke(g, 4, 44, t, '#4a3a60', 1.3); },
  },
  // A camera: knocked case, split lens, and film spilling out of the reel.
  camera: {
    on(g, n) {
      dent(g, 24, 8, 14, 6, 0.1); scrape(g, -30, -12, 18, 0.5, '#ffc0f0', 3);
      if (n > 1) { crack(g, [62, 8, 50, 11, 45, 17, 34, 13], 2.8, [50, 11, 53, 21]); hole(g, 54, -27, 3, false); hole(g, -37, 13, 3, false); }
      if (n > 2) { chip(g, [66, 40, 40, 40, 42, 29, 48, 27, 47, 21, 56, 22, 66, 15], '#ffc0f0', DARK, 2.8); soot(g, 50, -26, 12); }
    },
    off(g, n, t) {
      if (n < 2) return;
      // Film unreeling, with its sprocket holes.
      const s = Math.sin(t * 3) * 5, d = new Path2D(`M66 -40C92 -30 74 -8 ${88 + s} 6C${98 + s} 20 ${74 + s} 28 ${84 - s} ${n > 2 ? 58 : 40}`);
      for (const [w, c, dash] of [[15, DARK, []], [11.5, '#6a4a9a', []], [11.5, '#1c1040', [6, 3]]] as [number, string, number[]][]) { g.lineCap = 'butt'; g.setLineDash(dash); g.strokeStyle = c; g.lineWidth = w; g.stroke(d); }
      g.setLineDash([]);
      if (n > 2) smoke(g, 52, -34, t);
    },
  },
  lens: { on(g, n) { if (n > 1) star(g, -82, 10, 20, 0.2); else crack(g, [-80, -30, -84, -18, -78, -10, -83, -2], 2.4); } },
  // A palm: scraped bark, one lens gone, a beauty spot of plaster.
  diva: { on(g, n) { scrape(g, 36, 6, 15, 1.2, '#ffd8b0', 3); if (n > 1) plaster(g, 30, 28, 17, -0.6); if (n > 2) { crack(g, [-20, -46, -14, -38, -19, -31, -12, -26], 3, [-14, -38, -6, -35]); crack(g, [-46, 10, -38, 14, -36, 22, -30, 26], 2.6); } } },
  shades: { on(g, n) { if (n > 1) star(g, 18, -3, 15, 0.5, n > 2); } },
  trunk: { on(g, n) { splinter(g, 2, -6, 22, 1.4); if (n > 1) { splinter(g, -9, 20, 20, 1.7); patch(g, 7, 24, 15, 13, 0.15, '#ff9be0'); } if (n > 2) plaster(g, 0, -30, 26, 0.2); } },
  // A balloon of a fish: patched, plastered, and leaking air.
  puffer: {
    on(g, n) { plaster(g, 19, 21, 15, -0.7); if (n > 1) { patch(g, -20, 24, 14, 12, 0.3, '#8fe0ff'); crack(g, [30, -26, 24, -20, 28, -14, 22, -10], 2.2); } if (n > 2) plaster(g, 6, 31, 17, 0.2, true); },
    off(g, n, t) { if (n > 1) jet(g, 30, -28, -0.8, t, '#eaf6ff'); if (n > 2) jet(g, -27, 31, 2.3, t + 0.3, '#eaf6ff'); },
  },
  // Riveted tin: dents, sprung plates, a cracked porthole, then she takes on water.
  whale: {
    on(g, n) {
      dent(g, 58, -6, 15, 9, 0.35); hole(g, 42, 15, 3.4);
      if (n > 1) { star(g, 20, -20, 11, 0.4, false); hole(g, -53, 14.5, 3.4); crack(g, [-26, -58, -30, -46, -24, -38, -29, -28], 3.4, [-24, -38, -16, -36]); scrape(g, -4, 6, 26, 0.1, TIN, 3); }
      if (n > 2) {
        at(g, 46, -30, 0.35, () => { trace(g, [-16, -11, 15, -12, 17, 10, -15, 12], true); g.fillStyle = '#c98a5c'; g.fill(); g.strokeStyle = DARK; g.lineWidth = 2.2; g.stroke(); for (const [x, y] of [[-12, -7], [11, -8], [13, 6], [-11, 8]]) hole(g, x, y, 1.9, false); });
        chip(g, [-28, 12, -20, 6, -14, 10, -6, 5, 2, 11, -4, 17, -14, 15, -20, 19], TIN, '#123058', 2.6);
      }
    },
    off(g, n, t) { if (n > 1) jet(g, -24, -40, -1.2, t, '#8fe0ff'); if (n > 2) { drip(g, -14, 15, 16, t, '#8fe0ff'); jet(g, 42, 15, 0.7, t + 0.4, '#8fe0ff'); } },
  },
  // Folded paper: crumpled, then torn in from the edges, then taped.
  cranewing: { on(g, n) {
    crease(g, [30, -26, 42, -14, 38, -2], [42, -14, 56, -18]);
    if (n > 1) { torn(g, [52, 14, 54, 0, 60, -4, 57, -12, 68, -8, 78, 6, 70, 18]); crease(g, [20, 4, 30, 0, 36, 6]); }
    if (n > 2) tape(g, 33, -8, 26, 0.9);
  } },
  cranebody: { on(g, n) { crease(g, [-8, 26, -2, 32, 6, 29]); if (n > 1) torn(g, [15, 12, 9, 4, 10, -4, 6, -8, 13, -18, 18, 0]); if (n > 2) tape(g, -3, 38, 18, -0.4); } },
  // Paper sails: the creases go first, then the tips.
  petal: { on(g, n) { crease(g, [-12, -6, -3, 2, -8, 12], [-3, 2, 6, 6]); if (n > 1) torn(g, [22, -10, 12, -8, 13, 0, 6, 3, 11, 10, 15, 16, 24, 6]); if (n > 2) { torn(g, [-6, -28, -3, -21, 3, -24, 7, -18, 10, -34, 0, -40]); tape(g, -6, 20, 18, 0.5); } } },
  gear: { on(g, n) { if (n > 1) { crack(g, [40, -34, 32, -27, 34, -19], 2.8); chip(g, [-54, 10, -44, 8, -40, 16, -46, 26, -56, 24], '#dfffe8', DARK, 2.4); } if (n > 2) chip(g, [4, 56, 6, 45, 15, 43, 22, 48, 20, 58], '#dfffe8', DARK, 2.4); } },
  // Painted wood on a merry-go-round: paint flakes off, then the timber goes.
  horse: {
    on(g, n) {
      chip(g, [30, 14, 34, 10, 41, 13, 39, 20, 32, 21], TIMBER, '#c08a50', 2);
      if (n > 1) { splinter(g, -30, 16, 22, 0.15); chip(g, [38, -10, 44, -8, 42, -2, 37, -4], TIMBER, '#c08a50', 2); }
      if (n > 2) { crack(g, [36, -16, 31, -8, 36, 0, 30, 6], 3.2); chip(g, [-14, 26, -10, 18, -4, 20, 0, 17, 6, 26], TIMBER, DARK, 2.8); }
    },
    off(g, n, t) { if (n > 2) coil(g, -4, 22, 16, 2.7, t); },
  },
  horseneck: { on(g, n) { if (n > 1) splinter(g, -34, -24, 22, 1.2); if (n > 2) plaster(g, -46, -23, 15, 0.5); else crack(g, [-26, -44, -33, -41, -31, -35], 2.4); } },
  // Moon rock: fresh craters with cracks running out, then a piece breaks clean off.
  moon: {
    on(g, n) {
      const crater = (x: number, y: number, r: number) => { g.fillStyle = '#6a4c14'; blob(g, x, y, r, r * 0.86); g.strokeStyle = '#fff3b0'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, r, r * 0.86, 0, 0.3, 2.6); g.stroke(); };
      crater(30, 28, 9); crack(g, [37, 33, 43, 33, 47, 39], 2.4); crack(g, [27, 36, 28, 43, 23, 48], 2.4);
      if (n > 1) { crater(-34, -30, 7); crack(g, [-39, -34, -47, -32, -52, -36], 2.6); crack(g, [-30, -36, -24, -40, -25, -48], 2.6); crack(g, [-52, 20, -42, 25, -38, 34, -28, 37], 3); }
      if (n > 2) { chip(g, [60, -4, 50, 2, 52, 10, 43, 14, 46, 22, 60, 26], '#fff3b0', '#5a2f8a', 4); plaster(g, 2, 41, 24, -0.15, true); }
    },
  },
  nightcap: { on(g, n) { if (n > 1) patch(g, 14, -58, 15, 11, -0.3, '#7dffc0'); if (n > 2) rip(g, 38, -68, 18, -0.7, 5); } },
  // A glass globe on a tin stand: it stars, it holes, and the gum gets out.
  gumball: {
    on(g, n) { star(g, 30, 22, 16, 0.2); if (n > 1) { crack(g, [-46, 4, -36, 8, -34, 18, -24, 22, -22, 32], 3, [-34, 18, -40, 26]); } if (n > 2) chip(g, [16, -46, 20, -36, 28, -38, 30, -27, 40, -26, 50, -30, 40, -50], '#dff8ff', DARK, 2.4); },
    off(g, n, t) { if (n > 1) for (let i = 0; i < (n > 2 ? 4 : 2); i++) { const k = (t * 0.7 + i * 0.27) % 1, x = 34 + k * 22, y = 24 + k * k * 74 - Math.abs(Math.sin(k * 9)) * 8 * (1 - k); g.save(); g.globalAlpha *= Math.min(1, (1 - k) * 3); g.fillStyle = DARK; blob(g, x, y, 7); g.fillStyle = CONFETTI[i % 6]; blob(g, x, y, 5.4); g.restore(); } },
  },
  gumbase: { on(g, n) { dent(g, -28, 48, 11, 7, -0.3); if (n > 1) { hole(g, 30, 34, 3.2); scrape(g, 28, 50, 18, -0.4, '#ffc0f0', 3); } if (n > 2) chip(g, [-46, 68, -42, 56, -34, 59, -30, 54, -22, 61, -20, 68], '#ffc0f0', DARK, 2.6); } },
  // Cut crystal: it breaks along its own facets.
  crystal: { on(g, n) {
    crack(g, [-62, -4, -48, 2, -38, 0], 2.6); crack(g, [30, 32, 20, 28, 18, 36, 8, 36], 2.8, [20, 28, 22, 20]);
    if (n > 1) { chip(g, [64, -6, 52, -10, 46, -4, 49, 6, 40, 10, 44, 20, 56, 12], '#ffffff', '#3a1a6a', 3.6); star(g, -24, 30, 14, 0.3, false); }
    if (n > 2) { chip(g, [-36, -48, -34, -38, -40, -33, -36, -26, -47, -18, -56, -16], '#ffffff', '#3a1a6a', 3.6); crack(g, [0, 66, 4, 54, -4, 48, 2, 38], 3.6, [-4, 48, -12, 44]); }
  } },
  snuffed: { off(g, _n, t) { smoke(g, 0, -20, t, '#8a7ab0', 0.5); } },
  // Plush: seams give, stuffing comes out, someone has tried to mend it.
  octopus: {
    on(g, n) { rip(g, 24, -14, 20, 1.1, 5); if (n > 1) { rip(g, -38, 6, 22, 1.35, 6); patch(g, -24, -26, 14, 12, -0.4, '#5ff2ff', DARK); } if (n > 2) { rip(g, 40, 14, 20, 1.9, 6.5); rip(g, 0, 22, 26, 0.05, 5); } },
    off(g, n, t) { if (n > 2) { g.fillStyle = '#fffaf0'; g.strokeStyle = DARK; g.lineWidth = 1.6; for (const [x, y, r] of [[47, 14, 6], [52, 19, 4.5], [46, 23, 4]]) { g.beginPath(); g.arc(x + Math.sin(t * 4 + x), y, r, 0, TAU); g.fill(); g.stroke(); } } },
  },
  // Clockwork in a shell: it chips away until you can see the works.
  snail: {
    on(g, n) {
      crack(g, [46, 6, 37, 8, 34, 2, 26, 6], 3, [34, 2, 34, -8]);
      if (n > 1) {
        const works = (p: Pts) => { chip(g, p, '#ffe0b0', '#3a2a10', 3); g.save(); trace(g, p, true); g.clip(); g.strokeStyle = '#ffd25a'; g.lineWidth = 3; g.setLineDash([3.4, 3]); g.beginPath(); g.arc((p[0] + p[6]) / 2, (p[1] + p[7]) / 2, 6.5, 0, TAU); g.stroke(); g.restore(); };
        works([-46, -12, -36, -14, -30, -22, -34, -32, -44, -34, -52, -24]);
        crack(g, [-14, 44, -12, 35, -18, 30, -14, 24], 2.8);
        if (n > 2) works([12, 48, 14, 36, 24, 32, 34, 34, 40, 44, 28, 52]);
      }
    },
  },
  snailbody: { on(g, n) { if (n > 1) plaster(g, -38, 35, 17, 0.3); scrape(g, 56, 38, 14, 0.4, '#f2ffc0', 2); }, off(g, n, t) { if (n > 2) coil(g, 40, -32, 20, 0.9, t, '#ffd25a'); } },
  // A rubber duck: scuffed, patched like an inner tube, going down slowly.
  duck: {
    on(g, n) {
      scrape(g, 6, 36, 24, 0.1, RUBBER, 3);
      if (n > 1) { at(g, 66, -8, -0.7, () => { g.fillStyle = '#3a2f5c'; g.beginPath(); g.roundRect(-12, -7, 24, 14, 6); g.fill(); g.strokeStyle = DARK; g.lineWidth = 1.8; g.stroke(); g.strokeStyle = '#8f7fc0'; g.lineWidth = 1.2; g.beginPath(); g.roundRect(-9, -4.500, 18, 9, 4); g.stroke(); }); crack(g, [-62, 22, -56, 30, -48, 31, -45, 38], 2.6); }
      if (n > 2) plaster(g, 30, 41, 22, -0.2, true);
    },
    off(g, n, t) { if (n > 1) jet(g, 74, 2, 0.2, t, '#fffbe0'); },
  },
  duckhead: { on(g, n) { if (n > 1) plaster(g, 23, 12, 16, -0.9, n > 2); else scrape(g, 24, 10, 12, 1, RUBBER, 2); } },
  duckcap: { on(g, n) { rip(g, 16, -46, 16, -0.3, 4); if (n > 1) torn(g, [-40, -54, -33, -46, -26, -49, -23, -41, -30, -34, -42, -42], '#1b2a50'); } },
  // Fur and wings: cellophane tears, fur comes off in stripes, the crown is chipped.
  beewing: { on(g, n) { torn(g, [104, -20, 97, -24, 90, -20, 86, -28, 94, -36, 110, -30], '#4a2a6a'); if (n > 1) { crack(g, [60, -44, 66, -36, 62, -28, 70, -22], 2.2); torn(g, [74, -56, 78, -48, 86, -50, 90, -58, 96, -72, 80, -66], '#4a2a6a'); } } },
  bee: { on(g, n) {
    const bald = (x: number, y: number, a: number) => at(g, x, y, a, () => { for (const k of [-6, 0, 6]) { g.fillStyle = '#fff3c8'; g.fill(new Path2D(`M${k} -12Q${k + 4} 0 ${k} 12Q${k - 4} 0 ${k} -12Z`)); g.strokeStyle = DARK; g.lineWidth = 1.5; g.stroke(new Path2D(`M${k} -12Q${k + 4} 0 ${k} 12Q${k - 4} 0 ${k} -12Z`)); } });
    bald(40, -14, 0.4); if (n > 1) plaster(g, -30, 32, 24, 0.5, n > 2); if (n > 2) bald(18, 48, 1.2);
  } },
  beecrown: { on(g, n) { if (n > 1) chip(g, [16, -66, 20, -72, 25, -70, 27, -78, 36, -88, 30, -92, 18, -84], '#ffd0f0', DARK, 2.4); crack(g, [-20, -74, -17, -66, -21, -60], 2.4); } },
  // Knitted and stuffed.
  penguin: {
    on(g, n) { rip(g, 27, -20, 15, 1.1, 4.5); if (n > 1) { rip(g, -9, 40, 20, 0.2, 5.5); patch(g, 18, 40, 13, 11, -0.4, '#ffe85c', DARK); } if (n > 2) rip(g, -30, 24, 22, 1.7, 6.5); },
    off(g, n, t) { if (n > 2) { g.fillStyle = '#fffaf0'; g.strokeStyle = DARK; g.lineWidth = 1.6; for (const [x, y, r] of [[-38, 24, 6], [-42, 30, 4.5], [-36, 32, 4]]) { g.beginPath(); g.arc(x + Math.sin(t * 4 + y), y, r, 0, TAU); g.fill(); g.stroke(); } } },
  },
  bobble: { on(g, n) { if (n > 1) patch(g, 8, -58, 13, 11, 0.2, '#7dffc0', DARK); if (n > 2) rip(g, -14, -58, 16, 1.1, 5); } },
  // The globe: stars in the glass, then a shard falls out and the water follows.
  globe: { on(g, n) { star(g, 40, -34, 18, 0.3); if (n > 1) { star(g, -46, 24, 16, 1, false); crack(g, [26, -44, 14, -50, 8, -62], 2.4); } if (n > 2) chip(g, [70, -12, 56, -10, 52, 0, 44, 2, 48, 14, 58, 14, 70, 20], '#dff8ff', '#1b2458', 3); } },
  globebase: { on(g, n) { crack(g, [46, 44, 40, 54, 46, 60, 38, 66], 2.8); if (n > 1) chip(g, [-72, 84, -66, 70, -58, 72, -54, 66, -46, 74, -46, 84], '#ffe0d0', DARK, 2.8); }, off(g, n, t) { if (n > 2) { drip(g, 56, 14, 26, t, '#8fe0ff'); drip(g, 49, 12, 14, t + 0.4, '#8fe0ff'); } } },
  // An arcade stick: scuffed ball, broken panel, sparks.
  stickball: { on(g, n) { scrape(g, 23, 14, 15, 1.1, '#ffd8c8', 3); if (n > 1) crack(g, [-34, 6, -26, 10, -25, 18, -17, 21], 2.8, [-25, 18, -29, 25]); if (n > 2) chip(g, [6, 36, 8, 27, 15, 27, 19, 20, 28, 24, 24, 36], '#ffd8c8', DARK, 2.8); } },
  stickpanel: {
    on(g, n) { crack(g, [64, 40, 58, 44, 60, 52, 54, 58], 2.6); if (n > 1) { chip(g, [-31, 36, -20, 34, -17, 42, -22, 47, -31, 46], TIN, DARK, 2.4); crack(g, [-58, 34, -60, 44, -54, 50], 2.6); } if (n > 2) chip(g, [16, 64, 18, 52, 26, 54, 30, 48, 34, 56, 34, 64], TIN, DARK, 2.6); },
    off(g, n, t) { if (n > 1) wires(g, -24, 41, 0.4, t); if (n > 2) smoke(g, 26, 52, t, '#5a4a78', 0.8); },
  },
  // Wood and lacquer.
  nuthat: { on(g, n) { crack(g, [-18, -84, -14, -76, -19, -68, -14, -60], 2.8); if (n > 1) chip(g, [26, -88, 12, -88, 14, -78, 19, -76, 18, -69, 26, -66], TIMBER, DARK, 2.6); } },
  nutcoat: { on(g, n) { chip(g, [22, 22, 27, 20, 30, 27, 24, 30], TIMBER, '#c08a50', 1.8); if (n > 1) { splinter(g, -17, 12, 18, 1.5); crack(g, [4, -4, 8, 4, 4, 11, 9, 20], 2.8); } if (n > 2) chip(g, [-32, 34, -29, 22, -23, 25, -19, 20, -14, 34], TIMBER, DARK, 2.8); } },
  nutface: { on(g, n) { if (n > 1) crack(g, [24, -40, 18, -35, 20, -28, 15, -23], 2.6); else crack(g, [24, -14, 18, -11, 19, -7], 2.2); } },
  nutlegs: { on(g, n) { if (n > 1) plaster(g, 14, 42, 18, 0.4); }, off(g, n, t) { if (n > 2) coil(g, -24, 24, 18, -1.3, t); } },
  // The cabinet: cracked window, dented side, dead lights, loose wiring.
  claw: {
    on(g, n) {
      dent(g, -61, 6, 6, 18, 0);
      if (n > 1) { dent(g, 60, 44, 12, 8, -0.5); hole(g, -65, 55, 4, false); scrape(g, 34, 56, 20, 0, TIN, 2); }
      if (n > 2) { chip(g, [-74, 64, -70, 42, -62, 46, -58, 40, -53, 50, -56, 64], TIN, DARK, 2.8); }
    },
    off(g, n, t) { if (n > 2) { wires(g, -62, 52, 0.7, t); smoke(g, 52, -60, t, '#5a4a78'); } },
  },
  clawglass: { on(g, n) { star(g, 41, -20, 16, 0.2); if (n > 1) { star(g, -42, 16, 15, 1.1, false); crack(g, [-54, -20, -44, -18, -41, -26, -33, -28], 2.4); } if (n > 2) chip(g, [56, 32, 34, 32, 36, 20, 42, 20, 42, 11, 50, 12, 56, 4], '#dff8ff', DARK, 2.6); } },
  clawsign: { on(g, n) { if (n > 1) { crack(g, [40, -88, 36, -80, 41, -74, 37, -64], 2.8); chip(g, [-54, -60, -48, -70, -42, -68, -36, -60], '#ffd0f0', DARK, 2.4); } } },
  // Lacquer: it crazes, a corner goes, the works spring out of the top.
  musicbox: {
    on(g, n) {
      crack(g, [72, 2, 62, 8, 60, 20, 50, 23], 3, [60, 20, 66, 28]); chip(g, [-72, 24, -64, 22, -60, 28, -66, 33, -71, 32], TIMBER, '#8a5a3a', 2);
      if (n > 1) { splinter(g, 30, 25, 24, 0.1); crack(g, [-44, -6, -48, 4, -42, 10, -46, 24], 3, [-42, 10, -34, 12]); }
      if (n > 2) { chip(g, [72, 74, 48, 74, 50, 62, 56, 60, 55, 53, 63, 52, 72, 42], TIMBER, DARK, 3.4); chip(g, [20, -8, 24, 2, 32, 0, 37, 6, 44, -8], TIMBER, DARK, 2.8); }
    },
    off(g, n, t) { if (n > 1) coil(g, 32, -4, n > 2 ? 30 : 18, 0.35, t, '#ffd25a'); if (n > 2) coil(g, 58, 60, 18, 2.1, t + 1); },
  },
  musiclid: { on(g, n) { if (n > 1) crack(g, [-96, -8, -92, 0, -98, 8], 3); if (n > 2) chip(g, [-134, -10, -118, -10, -120, -2, -126, 0, -124, 10, -134, 10], TIMBER, DARK, 2.6); } },
  // A game cartridge: cracked plastic, a torn label, then a corner off and the board showing.
  cartridge: {
    on(g, n) {
      crack(g, [48, -40, 38, -34, 40, -24, 34, -18], 3); torn(g, [-36, 20, -36, 2, -28, 6, -24, 14, -16, 20]);
      if (n > 1) { crack(g, [-50, -30, -40, -24, -42, -12, -36, -6], 3.2, [-42, -12, -48, -4]); scrape(g, 28, 27, 26, 0.1, '#c8bcf8', 2); }
      if (n > 2) { chip(g, [22, -72, 24, -56, 32, -54, 34, -44, 50, -46, 52, -72], '#c8bcf8', '#1c5a48', 3.4); torn(g, [36, 0, 26, 2, 24, 10, 16, 12, 18, 20, 36, 20]); tape(g, -24, -44, 26, -0.6); }
    },
    off(g, n, t) { if (n > 2) { wires(g, 40, -56, -0.7, t); smoke(g, 40, -58, t); } },
  },
  // Pixels drop out, leaving holes with square edges.
  pixel: { on(g, n) { g.fillStyle = DARK; for (let i = 0; i < n * 2; i++) g.fillRect(-14 + ((i * 11) % 24), -10 + ((i * 7) % 20), 6, 6); } },
  pixelwing: { on(g, n) { g.fillStyle = DARK; for (const [x, y, s] of [[20, -24, 8], [44, -20, 6], [34, -10, 7], [58, -24, 7], [12, -10, 6], [48, -8, 9]].slice(0, n * 2)) g.fillRect(x, y, s, s); } },
  pixelhead: {
    on(g, n) {
      g.fillStyle = DARK; for (const [x, y, w, h] of [[20, -46, 12, 6], [26, -40, 12, 6], [2, 2, 6, 12], [8, 8, 12, 6], [28, -8, 6, 18], [34, -14, 6, 12], [-50, -14, 6, 6], [-8, -20, 6, 18]].slice(0, 2 + n * 2)) g.fillRect(x, y, w, h);
      if (n > 2) { g.fillStyle = '#ffb04a'; for (const [x, y] of [[26, -46], [32, -34], [8, 8], [28, 4]]) g.fillRect(x, y, 5, 5); }
    },
    off(g, n, t) { if (n > 1) { g.fillStyle = '#7dffc0'; for (let i = 0; i < n * 2; i++) { const k = (t * 0.9 + i * 0.21) % 1; g.globalAlpha = 1 - k; g.fillRect(26 - i * 11, -20 + k * k * 70, 6, 6); } } },
  },
  // A wooden palette: splits along the grain, then a bite out of the rim.
  palette: { on(g, n) {
    splinter(g, -44, 32, 30, 0.2);
    if (n > 1) { splinter(g, 46, 8, 26, 1.2); crack(g, [70, -20, 58, -16, 54, -4, 44, 0], 3); soot(g, -58, -12, 13); }
    if (n > 2) { chip(g, [-10, 62, -14, 46, -24, 44, -30, 34, -40, 38, -46, 62], TIMBER, DARK, 3.6); tape(g, 52, 28, 26, -0.6); }
  } },
  // Old varnish crazes; the gilt goes; then the canvas tears.
  sitter: { on(g, n) { crack(g, [24, -26, 17, -20, 20, -12, 14, -4], 2, [20, -12, 27, -8]); if (n > 1) { crack(g, [-28, 8, -20, 6, -17, 14, -9, 18], 2.2); plaster(g, 14, -26, 16, 0.4); } if (n > 2) torn(g, [-30, -30, -20, -28, -17, -20, -10, -22, -12, -38]); } },
  frame: {
    on(g, n) {
      chip(g, [80, 40, 72, 42, 70, 54, 64, 58, 68, 70, 84, 72], '#fff3e4', '#8a5a3c', 3);
      if (n > 1) { splinter(g, -70, 40, 30, 1.5); splinter(g, 30, -82, 34, 0.05); chip(g, [-84, -60, -72, -58, -70, -44, -76, -34, -84, -32], '#fff3e4', '#8a5a3c', 3); }
      if (n > 2) { torn(g, [60, 72, 58, 44, 48, 40, 46, 28, 38, 30, 42, 54, 34, 72]); torn(g, [-60, -70, -58, -42, -48, -46, -40, -58, -30, -70]); tape(g, -46, 52, 34, 0.7); }
    },
  },
  waffle: {
    on(g, n) {
      dent(g, 32, -26, 13, 9, 0.6);
      if (n > 1) { dent(g, -36, 14, 12, 8, -0.8); scrape(g, 4, 42, 34, 0.05, TIN, 3); soot(g, 34, 26, 15); }
      if (n > 2) { chip(g, [54, -16, 44, -12, 42, 0, 48, 10, 58, 12], TIN, '#8a4a2c', 3.4); hole(g, -14, -42, 3.4); hole(g, 14, -45, 3.4); }
    },
    off(g, n, t) { if (n > 1) jet(g, 44, 22, 0.4, t, '#fff4e0'); if (n > 2) { smoke(g, -34, -30, t); coil(g, 40, 38, 15, 0.7, t); } },
  },
  // Toast: nibbled at the crust, charred, then a proper mouthful gone.
  toast: { on(g, n) {
    const bite = (x: number, y: number, r: number) => { g.fillStyle = '#7a3c28'; blob(g, x, y, r + 2.6); g.fillStyle = DARK; blob(g, x, y, r); };
    bite(88, -40, 13);
    if (n > 1) { soot(g, -54, -48, 20); crack(g, [-20, -76, -24, -66, -18, -60, -22, -52], 2.6); bite(80, -60, 12); }
    if (n > 2) { bite(-84, -36, 14); bite(-78, -56, 12); bite(66, -72, 11); }
  } },
  fillings: {
    on(g, n) { if (n > 1) { soot(g, 50, 30, 18); torn(g, [88, 6, 72, 8, 74, 16, 88, 20], '#8a4a2c'); } if (n > 2) { soot(g, -52, 10, 20); torn(g, [-88, 24, -70, 26, -72, 36, -88, 40], '#8a4a2c'); } },
    off(g, n, t) { drip(g, 52, 42, 12, t, '#ffd84a'); if (n > 1) drip(g, -58, 48, 16, t + 0.4, '#ff8a7a'); if (n > 2) { drip(g, 20, 54, 18, t + 0.7, '#ffd84a'); smoke(g, 60, -20, t, '#c8b8a8', 0.7); } },
  },
  worm: { on(g, n) { if (n > 1) plaster(g, 4, -8, 18, 0.7, n > 2); else scrape(g, 4, -8, 16, 0.4, '#f2ffc0', 2); } },
  wormhead: { on(g, n) { plaster(g, 27, -20, 16, 0.8); if (n > 1) { soot(g, -30, 24, 13); crack(g, [38, 6, 30, 9, 32, 16], 2.4); } if (n > 2) plaster(g, 24, 24, 17, -0.6, true); } },
  spectacles: { on(g, n) { if (n > 1) star(g, 12, -10, 10, 0.3, false); if (n > 2) crack(g, [-2, 2, 6, 0, 10, 6], 2); } },
  // A book: dog-ears, ripped pages, a cover coming off its boards.
  cover: { on(g, n) { for (const s of [-1, 1]) { scrape(g, s * 70, 38, 22, s * 0.2, '#c8a8f0', 2); if (n > 1) chip(g, [s * 98, 50, s * 84, 48, s * 82, 38, s * 90, 32, s * 98, 30], '#e8d8b8', DARK, 3); if (n > 2) tape(g, s * 40, 46, 28, s * 0.5); } } },
  pages: { on(g, n) { for (const s of [-1, 1]) { crease(g, [s * 60, 34, s * 72, 28, s * 88, 30]); if (n > 1) torn(g, [s * 90, -8, s * 76, -12, s * 74, 0, s * 80, 6, s * 78, 14, s * 90, 16]); if (n > 2) { torn(g, [s * 30, 42, s * 34, 28, s * 42, 30, s * 46, 20, s * 54, 24, s * 58, 38]); soot(g, s * 26, 6, 11); } } } },
  popup: { on(g, n) { crease(g, [-40, -14, -28, -24, -30, -36]); if (n > 1) { torn(g, [58, -18, 46, -20, 44, -30, 36, -28, 40, -42, 58, -46]); tape(g, -18, -26, 26, 0.6); } if (n > 2) { torn(g, [-58, -4, -46, -8, -48, -18, -38, -20, -42, -32, -58, -34]); crease(g, [10, -8, 18, -30, 8, -40]); } } },
  drum: { on(g, n) {
    scrape(g, 24, -8, 18, 0.6, '#8a7ab0', 2);
    if (n > 1) { chip(g, [22, 28, 30, 24, 28, 34, 20, 40, 14, 36], '#fffaf0', DARK, 2.4); crack(g, [-40, 0, -31, 2, -30, 10], 2.6); }
    if (n > 2) { chip(g, [-34, 30, -22, 26, -26, 36, -14, 44, -24, 48], '#fffaf0', DARK, 2.6); tape(g, 28, -18, 24, 0.8); tape(g, 27, -16, 24, -0.7); }
  } },
  neck: { on(g, n) { if (n > 1) splinter(g, 2, -96, 26, 1.3); if (n > 2) tape(g, 0, -52, 26, 0.2); } },
  // A guitar: road-worn, then split, then live wires.
  guitar: {
    on(g, n) {
      chip(g, [56, 40, 48, 42, 44, 52, 50, 62, 62, 60], '#ffd8e4', TIMBER, 2.6);
      if (n > 1) { chip(g, [-62, 20, -52, 22, -48, 34, -54, 46, -66, 44], '#ffd8e4', TIMBER, 2.6); splinter(g, 30, -26, 26, -1); crack(g, [-14, 94, -10, 82, -16, 74], 3.2); soot(g, 40, 76, 14); }
      if (n > 2) { chip(g, [-58, -62, -54, -42, -44, -46, -40, -36, -32, -44, -36, -64], '#ffd8e4', DARK, 3.4); crack(g, [62, 14, 50, 12, 46, 0, 36, -2], 3.4, [46, 0, 52, -8]); }
    },
    off(g, n, t) { if (n > 1) smoke(g, 42, 70, t); if (n > 2) { wires(g, -46, -40, 2.6, t); coil(g, 8, -120, 24, -0.5, t, '#fffaf0'); } },
  },
  starshade: { on(g, n) { crack(g, [14, -6, 6, -4, 4, 4, -3, 6], 2); if (n > 1) star(g, 4, 0, 11, 0.5, n > 2); } },
  batwing: { on(g, n) { for (const s of [-1, 1]) { rip(g, s * 72, -10, 18, s * 1.1, 4); if (n > 1) torn(g, [s * 100, -30, s * 90, -26, s * 88, -14, s * 96, -8, s * 106, -12]); if (n > 2) patch(g, s * 58, -4, 14, 12, 0.3, '#ff8fc4'); } } },
  gourd: {
    on(g, n) {
      const pulp = '#ffe0a0';
      chip(g, [48, -30, 40, -26, 36, -34, 28, -38, 38, -48, 54, -40], pulp, '#7a3410', 3);
      if (n > 1) { crack(g, [-58, 4, -46, 6, -42, 16, -32, 18], 3.4); dent(g, 44, 14, 9, 7, 0.5); }
      if (n > 2) { chip(g, [-56, 24, -44, 24, -40, 34, -28, 36, -30, 48, -56, 48], pulp, '#7a3410', 3.6); plaster(g, -40, -14, 18, 0.7, true); }
    },
    off(g, n, t) { if (n > 2) smoke(g, 40, -40, t, '#6a5a78', 0.8); },
  },
  bunnyear: { on(g, n) { if (n > 1) plaster(g, 0, -34, 17, 0.4); if (n > 2) torn(g, [-14, -64, 2, -64, 0, -54, 8, -50, 14, -56, 14, -66]); } },
  fir: {
    on(g, n) {
      const bare = (x: number, y: number, s: number) => { g.strokeStyle = '#a87850'; g.lineWidth = 3.4; g.lineCap = 'round'; for (const a of [-0.5, 0.1, 0.7]) { trace(g, [x, y, x + Math.sin(a) * s, y + Math.cos(a) * s]); g.stroke(); } };
      g.fillStyle = DARK; blob(g, 62, 46, 13, 9, 0.4); bare(60, 38, 17);
      if (n > 1) { g.fillStyle = DARK; blob(g, -44, 40, 15, 10, -0.4); bare(-44, 30, 19); soot(g, 26, 30, 16); }
      if (n > 2) { soot(g, -70, 60, 16); soot(g, 78, 60, 14); tape(g, 8, 52, 30, 0.2); }
    },
    off(g, n, t) { if (n > 1) wires(g, 70, 52, 0.8, t); if (n > 2) { smoke(g, -46, 34, t); coil(g, -78, 56, 16, 2.6, t); } },
  },
  firtop: { on(g, n) { if (n > 1) soot(g, 30, -22, 13); if (n > 2) { g.fillStyle = DARK; blob(g, -28, -20, 11, 8, -0.5); tape(g, 22, -40, 20, 0.8); } } },
};
/** Marks the part just drawn. `part` is its outline; without one, only what sticks out is drawn. */
export function mar(g: G, name: string, n: number, t: number, part?: Path2D) {
  if (n <= 0 || casting()) return;
  const { on, off } = MARKS[name];
  if (on && part) {
    g.save();
    g.clip(part);
    on(g, n, t);
    g.restore();
  }
  if (off) {
    g.save();
    off(g, n, t);
    g.restore();
  }
}
