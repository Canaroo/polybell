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
/**
 * Colour of anything that can hurt you. Reserved: only enemy fire, lasers and
 * attack warnings use these, so "hot rim, bright core" always means danger.
 */
export const THREAT = { rim: '#ff2a63', alt: '#ff6a1f', core: '#ffffff', coreAlt: '#fff27a' } as const;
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
export function shift(color: string, deg: number, sat: number): string {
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
  { top: '#2a2a66', bottom: '#a3567c', glowA: '#5a62b8', glowB: '#c9786f', grid: '#8f9cf0', hot: '#ffe85c', decorA: '#5ff2ff', decorB: '#ffc09a' },
  { top: '#0d1236', bottom: '#33307c', glowA: '#3f3a96', glowB: '#6a3f94', grid: '#7a86e8', hot: '#ffc09a', decorA: '#ffe85c', decorB: '#ff6fd0' },
  { top: '#123a5e', bottom: '#1c7a86', glowA: '#2a9aa8', glowB: '#3a6fb8', grid: '#6fd0e0', hot: '#ffc09a', decorA: '#ff8fc4', decorB: '#ffe85c' },
  { top: '#16302e', bottom: '#3a5a34', glowA: '#3f8a5a', glowB: '#7a7a3a', grid: '#86c98a', hot: '#ffb0dc', decorA: '#ffb0dc', decorB: '#ffe85c' },
  { top: '#2c2c62', bottom: '#8a7fc0', glowA: '#6a78c8', glowB: '#c08ac0', grid: '#b8c4ff', hot: '#ffb0dc', decorA: '#ffffff', decorB: '#ffb0dc' },
  { top: '#100c26', bottom: '#241a5c', glowA: '#4a2f96', glowB: '#1f5a96', grid: '#7a5cff', hot: '#5ff2ff', decorA: '#5ff2ff', decorB: '#ff6fd0' },
  { top: '#2a0f33', bottom: '#7a3550', glowA: '#96406a', glowB: '#a8703a', grid: '#e0a070', hot: '#fff8ee', decorA: '#ffe85c', decorB: '#ff8f7d' },
  { top: '#2c3a72', bottom: '#b0705a', glowA: '#6a6ab8', glowB: '#d08a5a', grid: '#e8b878', hot: '#8dffd0', decorA: '#ffe85c', decorB: '#5ff2ff' },
  { top: '#24345c', bottom: '#8a6a6a', glowA: '#5a78b0', glowB: '#c88a5a', grid: '#9ab0e0', hot: '#ffe85c', decorA: '#ffe85c', decorB: '#5ff2ff' },
  { top: '#0f1c3c', bottom: '#5a3444', glowA: '#1f6a86', glowB: '#b8703a', grid: '#5fb0c0', hot: '#ffc09a', decorA: '#5ff2ff', decorB: '#ffc09a' },
  { top: '#4a3a7a', bottom: '#d88a78', glowA: '#b86aa0', glowB: '#ffb070', grid: '#ffc0a8', hot: '#8dffd0', decorA: '#ffe85c', decorB: '#7dffc0' },
  { top: '#1a2458', bottom: '#4a7ab0', glowA: '#4a6ad0', glowB: '#7a4ab8', grid: '#7ab0ff', hot: '#ffe85c', decorA: '#ffe85c', decorB: '#ff6fd0' },
  { top: '#2c2648', bottom: '#77668c', glowA: '#8a6ab0', glowB: '#5a88a8', grid: '#c0b0e0', hot: '#8dffd0', decorA: '#5ff2ff', decorB: '#ffe85c' },
  { top: '#17333c', bottom: '#3c7474', glowA: '#2f8a8a', glowB: '#a86a5a', grid: '#8fd0c8', hot: '#ffe85c', decorA: '#ffc09a', decorB: '#5ff2ff' },
  { top: '#241838', bottom: '#74503c', glowA: '#6a4a8a', glowB: '#b07a3c', grid: '#d0a878', hot: '#8dffd0', decorA: '#ffe85c', decorB: '#7dffc0' },
  { top: '#1c1048', bottom: '#8a3c78', glowA: '#6a2fb0', glowB: '#d06a4a', grid: '#c07ae0', hot: '#5ff2ff', decorA: '#ffe85c', decorB: '#5ff2ff' },
  { top: '#122a3c', bottom: '#2f5a60', glowA: '#2f7a78', glowB: '#7a4a90', grid: '#80c0c0', hot: '#ffe85c', decorA: '#ffe85c', decorB: '#ff8fc4' },
];
export function palette(look: number, loop: number): Palette {
  const p = PALETTES[look];
  if (!loop) return p;
  const o = { ...p };
  for (const k of Object.keys(o) as (keyof Palette)[]) o[k] = shift(p[k], loop * 32, 1 + Math.min(loop, 4) * 0.15);
  return o;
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

/** A second wash over every colour: slate for the ground plane, heat for the wounded. */
let tint = '', tintBy = 0, thin = 1;
export function setTint(color: string, amount: number, lineScale = 1) {
  tint = color;
  tintBy = amount;
  thin = lineScale;
}

/**
 * Rich shapes are for the big characters: a dark outline, and a solid body lit
 * from above, so they hold their own in front of the paper scenery.
 */
let rich = false;
const CAST = '#0d0524';
/** The thin bright line outside that dark edge. Only what is live has one: on dark scenery it does the work the dark edge does on pale scenery. */
export const RIM = '#fff3dc';
/**
 * While this is set, shapes leave only a fat dark silhouette. Drawing a whole
 * character once like this and once normally puts one clean edge around all of
 * it, which is what lifts everything alive off the paper scenery.
 */
let cast = 0, castIn = '';
export const setCast = (width: number, color = CAST) => {
  cast = width;
  castIn = color;
};
export const casting = () => cast > 0;
export const setRich = (on: boolean) => (rich = on);
function lit(g: G, color: string, fill: string, dull: boolean): CanvasGradient {
  const wash = (c: string) => (flash ? mix(c, C.white, flash) : c);
  const base = dull ? mix(color, C.ink, 0.16) : fill, l = g.createLinearGradient(0, -80, 0, 80);
  l.addColorStop(0, wash(mix(base, C.white, 0.22)));
  l.addColorStop(0.5, wash(base));
  l.addColorStop(1, wash(mix(base, '#4a1a6a', 0.45)));
  return l;
}

export function neon(g: G, p: Path2D, color: string, lw = 3, fill: string | null = mix(color, C.ink, 0.45)) {
  const a = g.globalAlpha, dull = mix(color, C.ink, 0.45) === fill;
  if (tintBy) {
    color = mix(color, tint, tintBy);
    if (fill && fill[0] === '#') fill = mix(fill, tint, tintBy);
  }
  lw *= thin;
  if (cast) {
    g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = castIn;
    g.lineWidth = lw + cast * 2;
    g.stroke(p);
    return;
  }
  g.lineJoin = g.lineCap = 'round';
  if (rich) {
    g.strokeStyle = '#1c0c3a';
    g.lineWidth = lw + 6;
    g.globalAlpha = a * 0.8;
    g.stroke(p);
    g.globalAlpha = a;
  }
  if (fill) {
    g.fillStyle = (rich && fill[0] === '#' && lit(g, color, fill, dull)) || (flash && fill[0] === '#' ? mix(fill, C.white, flash) : fill);
    g.fill(p);
  }
  g.strokeStyle = flash ? mix(color, C.white, flash) : color;
  g.globalAlpha = a * 0.1;
  g.lineWidth = lw * 3.6;
  g.stroke(p);
  g.globalAlpha = a * 0.24;
  g.lineWidth = lw * 2.1;
  g.stroke(p);
  g.globalAlpha = a;
  g.lineWidth = lw;
  g.stroke(p);
}

/** Faint inner layer that gives flat primitives a second, folded surface. */
export function inner(g: G, p: Path2D, color: string, alpha = 0.55, lw = 1.6) {
  if (cast) return;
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
  if (cast) return;
  const ex = s * 0.42, dx = lookX * s * 0.09;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.strokeStyle = g.fillStyle = C.white;
  g.lineWidth = Math.max(1.6, s * 0.12);
  const blink = t % 3.1 < 0.12;
  if (rich) {
    // Bright bodies need inked features to read.
    g.strokeStyle = '#2a1246';
    g.lineWidth *= 1.25;
    if (mood !== 'sleepy' && !blink) {
      g.beginPath();
      for (const k of [-1, 1]) {
        g.moveTo(k * ex + s * 0.23, 0);
        g.ellipse(k * ex, 0, s * 0.23, s * 0.29, 0, 0, TAU);
      }
      g.fillStyle = '#2a1246';
      g.fill();
      g.fillStyle = C.white;
    }
  }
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
function sprite(w: number, h: number, fn: (g: G) => void, S = 3): Sprite {
  // 3 is enough: the densest target screen shows about 2.6 pixels per unit.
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

const shades = new Map<Path2D, Sprite>();
/** A soft-edged dark copy of any outline, baked on first use. `r` is its reach from the centre. */
export function shade(p: Path2D, r: number): Sprite {
  let s = shades.get(p);
  if (!s) {
    const size = r * 2 + 12;
    s = sprite(size, size, (g) => {
      // Draw off-canvas and keep only the blurred shadow, for an even soft edge.
      g.shadowColor = '#0a0420';
      g.shadowBlur = 5;
      g.shadowOffsetX = 9999;
      g.translate(-3333, 0);
      g.fill(p);
    }, 1); // blurry anyway, so a small copy is enough
    shades.set(p, s);
  }
  return s;
}

/** Enemy fire: dark moat, saturated rim, solid bright core. Always round, always opaque. */
const orb = (rim: string, core: string) =>
  sprite(48, 48, (g) => {
    const disc = (r: number, fill: string) => {
      g.fillStyle = fill;
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.fill();
    };
    g.shadowColor = rim;
    g.shadowBlur = 26;
    disc(11, rim);
    g.shadowBlur = 0;
    disc(13, '#1c0626');
    disc(11, rim);
    disc(5.6, core);
  });
/** Player fire: a thin, cool, see-through streak that fades toward its tail. */
const streak = (col: string, w: number, h: number) =>
  sprite(w + 14, h + 14, (g) => {
    const fade = g.createLinearGradient(0, -h / 2, 0, h / 2);
    fade.addColorStop(0, '#e8fcff');
    fade.addColorStop(0.55, col);
    fade.addColorStop(1, col + '00');
    g.shadowColor = col;
    g.shadowBlur = 10;
    g.fillStyle = fade;
    g.fill(poly(0, -h / 2, w / 2, -h / 4, w / 5, h / 2, -w / 5, h / 2, -w / 2, -h / 4));
  });
/** Side shots are open chevrons: same cool family, different shape. */
const chevron = (col: string, w: number, h: number) =>
  sprite(w + 14, h + 14, (g) => {
    g.shadowColor = g.strokeStyle = col;
    g.shadowBlur = 8;
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(-w / 2, h / 2);
    g.lineTo(0, -h / 2);
    g.lineTo(w / 2, h / 2);
    g.stroke();
  });
export const SPR = {
  orb: [orb(THREAT.rim, THREAT.core), orb(THREAT.alt, THREAT.coreAlt)],
  shot: streak('#6fe6ff', 8, 34),
  wing: chevron('#a9c8ff', 9, 11),
  tail: streak('#c4a0ff', 8, 30),
  mini: streak('#8dffd0', 5, 22),
  ghost: streak('#f0ecff', 7, 30),
};
