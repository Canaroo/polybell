/** Colour, palette and glowing-vector drawing helpers. */
export type G = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const rand = (a = 1, b = 0) => b + Math.random() * (a - b);
export const pick = <T>(a: readonly T[]): T => a[(Math.random() * a.length) | 0];

export const C = {
  cyan: '#5ff2ff', magenta: '#ff6fd0', tangerine: '#ffa24d', lemon: '#ffe85c', mint: '#7dffc0',
  white: '#fff8ee', red: '#ff6478', violet: '#b9a0ff', peach: '#ffc09a', coral: '#ff8f7d',
  lime: '#c6ff5e', blue: '#5aa8ff', ink: '#1a1338',
} as const;
export const CONFETTI = [C.cyan, C.magenta, C.tangerine, C.lemon, C.mint, C.white];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c: number[]) => '#' + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const mixCache = new Map<string, string>();
export function mix(a: string, b: string, t: number): string {
  const key = a + b + t;
  let m = mixCache.get(key);
  if (!m) {
    const x = rgb(a), y = rgb(b);
    m = hex(x.map((v, i) => lerp(v, y[i], t)));
    mixCache.set(key, m);
  }
  return m;
}

/** Rotates hue and pushes saturation: used to intensify colours on each loop. */
function shift(color: string, deg: number, sat: number): string {
  const [r, g, b] = rgb(color).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const s = d ? clamp((d / (1 - Math.abs(2 * l - 1))) * sat, 0, 1) : 0;
  const hue = (((h * 60 + deg) % 360) + 360) % 360;
  const f = (n: number) => {
    const k = (n + hue / 30) % 12;
    return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return hex([f(0), f(8), f(4)]);
}

export interface Palette { top: string; bottom: string; glowA: string; glowB: string; grid: string; hot: string; decorA: string; decorB: string }
const PALETTES: Palette[] = [
  { top: '#1e173b', bottom: '#45296f', glowA: '#7a4bb5', glowB: '#b8628f', grid: '#8f78e8', hot: '#8dffd0', decorA: '#7dffc0', decorB: '#ffc09a' },
  { top: '#14243f', bottom: '#17586b', glowA: '#1f8a94', glowB: '#38679f', grid: '#4fbfd0', hot: '#ffb09f', decorA: '#ff8f7d', decorB: '#ffe85c' },
  { top: '#2b1240', bottom: '#6b1f5f', glowA: '#a82f84', glowB: '#5b2f9e', grid: '#e068c4', hot: '#c6ff5e', decorA: '#c6ff5e', decorB: '#5ff2ff' },
];
export function palette(stage: number, loop: number): Palette {
  const p = PALETTES[stage];
  if (!loop) return p;
  const o = { ...p };
  for (const k of Object.keys(o) as (keyof Palette)[]) o[k] = shift(p[k], loop * 32, 1 + Math.min(loop, 4) * 0.15);
  return o;
}

/** Paints the soft twilight backdrop once; the game then blits it each frame. */
export function backdrop(p: Palette, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w / 2;
  c.height = h / 2;
  const g = c.getContext('2d')!;
  g.scale(0.5, 0.5);
  const lin = g.createLinearGradient(0, 0, 0, h);
  lin.addColorStop(0, p.top);
  lin.addColorStop(1, p.bottom);
  g.fillStyle = lin;
  g.fillRect(0, 0, w, h);
  const blob = (x: number, y: number, r: number, col: string, a: number) => {
    const rad = g.createRadialGradient(x, y, 0, x, y, r);
    rad.addColorStop(0, col);
    rad.addColorStop(1, col + '00');
    g.globalAlpha = a;
    g.fillStyle = rad;
    g.fillRect(0, 0, w, h);
  };
  blob(w * 0.15, h * 0.3, w * 0.75, p.glowA, 0.42);
  blob(w * 0.95, h * 0.72, w * 0.85, p.glowB, 0.4);
  blob(w * 0.4, h * 1.05, w * 0.8, p.glowA, 0.4);
  return c;
}

const polyCache = new Map<string, Path2D>();
/** Regular polygon, or a star when `inner` (0-1) is given. */
export function reg(n: number, r: number, rot = 0, inner = 1): Path2D {
  const key = `${n},${r},${rot},${inner}`;
  let p = polyCache.get(key);
  if (!p) {
    p = new Path2D();
    const m = inner === 1 ? n : n * 2;
    for (let i = 0; i < m; i++) {
      const a = rot - Math.PI / 2 + (i / m) * TAU;
      const q = inner !== 1 && i % 2 ? r * inner : r;
      p.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    p.closePath();
    polyCache.set(key, p);
  }
  return p;
}
export function poly(...pts: number[]): Path2D {
  const p = new Path2D();
  for (let i = 0; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]);
  p.closePath();
  return p;
}

/** 0-1: how far shapes are bleached toward white as a hit-flash. */
let flash = 0;
export const setFlash = (amount: number) => (flash = amount);

/** A glowing outlined shape: tinted fill, soft halo, crisp line. */
export function neon(g: G, p: Path2D, color: string, lw = 3, fill: string | null = mix(color, C.ink, 0.45)) {
  const a = g.globalAlpha;
  g.lineJoin = g.lineCap = 'round';
  if (fill) {
    g.fillStyle = flash && fill[0] === '#' ? mix(fill, C.white, flash) : fill;
    g.fill(p);
  }
  g.strokeStyle = flash ? mix(color, C.white, flash) : color;
  g.globalAlpha = a * 0.16;
  g.lineWidth = lw * 4.2;
  g.stroke(p);
  g.globalAlpha = a * 0.26;
  g.lineWidth = lw * 2.3;
  g.stroke(p);
  g.globalAlpha = a;
  g.lineWidth = lw;
  g.stroke(p);
}

/** Faint inner layer that gives flat primitives a second, folded surface. */
export function inner(g: G, p: Path2D, color: string, alpha = 0.55, lw = 1.6) {
  const a = g.globalAlpha;
  g.globalAlpha = a * alpha;
  g.strokeStyle = color;
  g.lineWidth = lw;
  g.stroke(p);
  g.globalAlpha = a;
}

export type Mood = 'smile' | 'grin' | 'cross' | 'sleepy' | 'wow';
/** The face that makes a polygon a character. `s` is roughly half its width. */
export function face(g: G, s: number, mood: Mood, t: number, lookX = 0) {
  const ex = s * 0.42, dx = lookX * s * 0.09;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = g.fillStyle = C.white;
  g.lineWidth = Math.max(1.6, s * 0.12);
  const blink = t % 3.1 < 0.12;
  g.beginPath();
  if (mood === 'sleepy' || blink) {
    for (const k of [-1, 1]) {
      g.moveTo(k * ex - s * 0.15, 0);
      g.quadraticCurveTo(k * ex, s * 0.14, k * ex + s * 0.15, 0);
    }
    g.stroke();
  } else {
    for (const k of [-1, 1]) {
      g.moveTo(k * ex + s * 0.17, 0);
      g.ellipse(k * ex, 0, s * 0.17, s * 0.23, 0, 0, TAU);
    }
    g.fill();
    g.fillStyle = C.ink;
    g.beginPath();
    for (const k of [-1, 1]) {
      g.moveTo(k * ex + dx + s * 0.1, s * 0.05);
      g.arc(k * ex + dx, s * 0.05, s * 0.1, 0, TAU);
    }
    g.fill();
  }
  if (mood === 'cross') {
    g.beginPath();
    for (const k of [-1, 1]) {
      g.moveTo(k * (ex + s * 0.22), -s * 0.4);
      g.lineTo(k * (ex - s * 0.18), -s * 0.24);
    }
    g.stroke();
  }
  g.fillStyle = '#ff8fb0';
  const a = g.globalAlpha;
  g.globalAlpha = a * 0.75;
  g.beginPath();
  for (const k of [-1, 1]) g.ellipse(k * s * 0.72, s * 0.26, s * 0.13, s * 0.08, 0, 0, TAU);
  g.fill();
  g.globalAlpha = a;
  g.beginPath();
  if (mood === 'wow') g.arc(0, s * 0.36, s * 0.11, 0, TAU);
  else if (mood === 'grin') {
    g.moveTo(-s * 0.24, s * 0.26);
    g.quadraticCurveTo(0, s * 0.66, s * 0.24, s * 0.26);
    g.closePath();
    g.fillStyle = C.white;
    g.fill();
  } else if (mood === 'cross') {
    g.moveTo(-s * 0.16, s * 0.42);
    g.quadraticCurveTo(0, s * 0.28, s * 0.16, s * 0.42);
  } else {
    g.moveTo(-s * 0.17, s * 0.28);
    g.quadraticCurveTo(0, s * 0.48, s * 0.17, s * 0.28);
  }
  g.stroke();
}

/** Glow-baked sprites for things drawn by the hundred. */
export interface Sprite { img: HTMLCanvasElement; w: number; h: number }
function sprite(w: number, h: number, fn: (g: G) => void): Sprite {
  const S = 3;
  const img = document.createElement('canvas');
  img.width = w * S;
  img.height = h * S;
  const g = img.getContext('2d')!;
  g.scale(S, S);
  g.translate(w / 2, h / 2);
  g.lineJoin = g.lineCap = 'round';
  fn(g);
  return { img, w, h };
}
export const stamp = (g: G, s: Sprite, x: number, y: number, k = 1) =>
  g.drawImage(s.img, x - (s.w * k) / 2, y - (s.h * k) / 2, s.w * k, s.h * k);

/** Enemy fire is always this: dark halo, hot ring, white heart. Nothing else looks like it. */
const orb = (ring: string) =>
  sprite(44, 44, (g) => {
    g.fillStyle = 'rgba(24,8,40,0.85)';
    g.beginPath();
    g.arc(0, 0, 12.5, 0, TAU);
    g.fill();
    g.shadowColor = ring;
    g.shadowBlur = 20;
    g.strokeStyle = ring;
    g.lineWidth = 3.4;
    g.beginPath();
    g.arc(0, 0, 8.6, 0, TAU);
    g.stroke();
    g.stroke();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(0, 0, 4.2, 0, TAU);
    g.fill();
  });
const shard = (col: string, w: number, h: number) =>
  sprite(w + 22, h + 22, (g) => {
    g.shadowColor = col;
    g.shadowBlur = 22;
    g.fillStyle = col;
    g.strokeStyle = col;
    g.lineWidth = 2;
    const p = poly(0, -h / 2, w / 2, h / 2, 0, h / 3, -w / 2, h / 2);
    g.fill(p);
    g.stroke(p);
    g.shadowBlur = 0;
    g.fillStyle = '#ffffff';
    g.fill(poly(0, -h / 2 + 2, w / 4, h / 3, -w / 4, h / 3));
  });
export const SPR = {
  orb: [orb('#ff3f9f'), orb('#ff7a1f')],
  shot: shard('#46dcff', 10, 26),
  wing: shard('#e6f6ff', 12, 20),
  mini: shard('#6dffb8', 8, 16),
};
