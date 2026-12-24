import { C, TAU, inner, neon, poly, reg, type G } from './draw';

/** Finishing touches for the big characters: studs, stitches, stripes and shine. */
export const INK = '#241040';
export function studs(g: G, pts: number[], r: number, col: string) {
  for (let i = 0; i < pts.length; i += 2) {
    g.fillStyle = INK;
    g.beginPath();
    g.arc(pts[i], pts[i + 1], r + 1.5, 0, TAU);
    g.fill();
    g.fillStyle = col;
    g.beginPath();
    g.arc(pts[i], pts[i + 1], r, 0, TAU);
    g.fill();
    g.fillStyle = C.white;
    g.globalAlpha *= 0.8;
    g.beginPath();
    g.arc(pts[i] - r * 0.3, pts[i + 1] - r * 0.35, r * 0.32, 0, TAU);
    g.fill();
    g.globalAlpha /= 0.8;
  }
}
/** Lights running round a ring or along a line, taking turns to glow. */
export function bulbs(g: G, pts: number[], r: number, t: number) {
  for (let i = 0; i < pts.length; i += 2) {
    const on = Math.floor(t * 6 + i / 2) % 3 === 0, col = [C.lemon, C.magenta, C.cyan][(i / 2) % 3];
    g.fillStyle = INK;
    g.beginPath();
    g.arc(pts[i], pts[i + 1], r + 1.4, 0, TAU);
    g.fill();
    g.fillStyle = on ? C.white : col;
    g.beginPath();
    g.arc(pts[i], pts[i + 1], on ? r * 1.15 : r, 0, TAU);
    g.fill();
  }
}
export const ring = (n: number, r: number, turn = 0, ry = r, x = 0, y = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TAU + turn) * r, y + Math.sin((i / n) * TAU + turn) * ry]).flat();
export const line = (n: number, x0: number, y0: number, x1: number, y1: number) => Array.from({ length: n }, (_, i) => [x0 + ((x1 - x0) * i) / (n - 1), y0 + ((y1 - y0) * i) / (n - 1)]).flat();
/** Paints inside a shape only. */
export function within(g: G, p: Path2D, fn: () => void) {
  g.save();
  g.clip(p);
  fn();
  g.restore();
}
export function stitch(g: G, p: Path2D, col: string = C.white, lw = 2) {
  g.save();
  g.setLineDash([5, 5]);
  inner(g, p, col, 0.75, lw);
  g.restore();
}
/** A curved highlight, as on anything polished. */
export function shine(g: G, x: number, y: number, r: number, from = -2.6, to = -1.8) {
  g.save();
  g.lineCap = 'round';
  g.strokeStyle = C.white;
  g.globalAlpha *= 0.75;
  g.lineWidth = Math.max(2.5, r * 0.09);
  g.beginPath();
  g.arc(x, y, r, from, to);
  g.stroke();
  g.beginPath();
  g.arc(x, y, r, to + 0.18, to + 0.2);
  g.stroke();
  g.restore();
}
export function fill(g: G, p: Path2D, col: string, a = 1) {
  const was = g.globalAlpha;
  g.globalAlpha = was * a;
  g.fillStyle = col;
  g.fill(p);
  g.globalAlpha = was;
}
export function rosette(g: G, x: number, y: number, r: number, a: string, b: string, turn = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  neon(g, reg(8, r, 0, 0.72), a, 2);
  neon(g, reg(5, r * 0.5, 0, 0.5), b, 1.6);
  g.restore();
}
/** A little bow. */
export function bow(g: G, x: number, y: number, s: number, col: string) {
  g.save();
  g.translate(x, y);
  neon(g, poly(0, 0, -s, -s * 0.6, -s, s * 0.6), col, 2.2);
  neon(g, poly(0, 0, s, -s * 0.6, s, s * 0.6), col, 2.2);
  studs(g, [0, 0], s * 0.24, C.lemon);
  g.restore();
}
export const circle = (x: number, y: number, r: number) => {
  const p = new Path2D();
  p.arc(x, y, r, 0, TAU);
  return p;
};
