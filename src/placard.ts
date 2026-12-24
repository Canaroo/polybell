import { mix, type G } from './draw';
import { text, textWidth } from './font';

/**
 * Die-cut paper cards: a pale backing sheet, a matte strip glued on top of it
 * and a line of stitching. Everything the game says out loud sits on one, so
 * words never have to fight with the scenery.
 */
const CREAM = '#fff0d8';
/** A strip with notched corners, `by` units bigger all round. */
function die(w: number, h: number, by: number) {
  const p = new Path2D(), x = w / 2 + by, y = h / 2 + by, c = Math.min(9, h * 0.2);
  p.moveTo(-x + c, -y);
  p.lineTo(x - c, -y);
  p.quadraticCurveTo(x - c, -y + c, x, -y + c);
  p.lineTo(x, y - c);
  p.quadraticCurveTo(x - c, y - c, x - c, y);
  p.lineTo(-x + c, y);
  p.quadraticCurveTo(-x + c, y - c, -x, y - c);
  p.lineTo(-x, -y + c);
  p.quadraticCurveTo(-x + c, -y + c, -x + c, -y);
  p.closePath();
  return p;
}
/** An empty card, centred on the origin. */
export function placard(g: G, w: number, h: number, col = '#3a2670', trim = CREAM) {
  const top = die(w, h, 0), back = die(w, h, 4);
  g.save();
  g.translate(3, 7);
  g.fillStyle = 'rgba(8,3,28,0.42)';
  g.fill(back);
  g.restore();
  g.fillStyle = trim;
  g.fill(back);
  g.fillStyle = col;
  g.fill(top);
  // A lighter upper half, as if the card had been folded and flattened again.
  g.save();
  g.clip(top);
  g.fillStyle = 'rgba(255,255,255,0.07)';
  g.fillRect(-w / 2, -h / 2, w, h / 2);
  g.restore();
  g.strokeStyle = mix(col, '#0d0524', 0.5);
  g.lineWidth = 1.2;
  g.stroke(top);
  if (h < 34) return;
  g.setLineDash([6, 5]);
  g.strokeStyle = 'rgba(255,240,216,0.42)';
  g.lineWidth = 1.4;
  g.beginPath();
  for (const s of [-1, 1]) {
    g.moveTo(-w / 2 + 12, s * (h / 2 - 5));
    g.lineTo(w / 2 - 12, s * (h / 2 - 5));
  }
  g.stroke();
  g.setLineDash([]);
}
export interface Line { s: string; size: number; color: string; weight?: number }
/** A card cut to fit its words: every line shrinks if it must, so nothing ever runs off the edge. */
export function notice(g: G, x: number, y: number, lines: Line[], o: { col?: string; trim?: string; max?: number; min?: number; alpha?: number; scale?: number; tilt?: number; pad?: number } = {}) {
  const max = o.max ?? 520, big = Math.max(...lines.map((l) => l.size)), pad = o.pad ?? Math.max(16, big * 0.95), gap = big * 0.5;
  const fit = lines.map((l) => ({ ...l, size: Math.min(l.size, (l.size * (max - pad * 2)) / textWidth(l.s, l.size)) }));
  const w = Math.max(o.min ?? 0, ...fit.map((l) => textWidth(l.s, l.size) + pad * 2)), h = fit.reduce((s, l) => s + l.size, 0) + gap * (fit.length - 1) + Math.max(18, big * 1.1);
  g.save();
  g.globalAlpha *= o.alpha ?? 1;
  g.translate(x, y);
  if (o.tilt) g.rotate(o.tilt);
  if (o.scale) g.scale(o.scale, o.scale);
  placard(g, w, h, o.col, o.trim);
  let at = -h / 2 + Math.max(18, big * 1.1) / 2;
  for (const l of fit) {
    text(g, l.s, 0, at, l.size, l.color, { align: 'center', edge: 'none', weight: l.weight ?? 1.2 });
    at += l.size + gap;
  }
  g.restore();
  return [w, h];
}
