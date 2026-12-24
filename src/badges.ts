import { C, TAU, mix, reg, type G } from './draw';
import { BELLS, TOP, bellIcon, type Player } from './entities';
import { TUNING } from './config';
import { text, textWidth } from './font';

const NAMES = ['', 'SPEED', 'SPREAD', 'WINGMAN', 'SHIELD', 'RAPID', 'BOMBS', 'MAGNET', 'BACKFIRE'];
const H = 53, GAP = 4;
/**
 * One big badge for each power you have: its name, its level as a number, and
 * three thick bars. Level 3 turns gold and says MAX. Fewer powers make wider
 * badges, so the row always uses the room there is.
 */
export function drawBadges(g: G, p: Player, x: number, y: number, right: number, grown: number, kick: number) {
  const have = NAMES.map((_, i) => i).filter((k) => k && p.level(k) > 0);
  if (!have.length) return text(g, 'CATCH BELLS TO POWER UP', x + 4, y + 20, 13, '#a99be0', { edge: 'none' });
  const w = Math.min(120, (right - x - GAP * (have.length - 1)) / have.length), wide = w > 92;
  have.forEach((kind, i) => {
    const n = p.level(kind), over = p.over[kind], max = n >= TOP, { color } = BELLS[kind], main = max || over > 0 ? C.lemon : color;
    g.save();
    g.translate(x + i * (w + GAP) + w / 2, y + H / 2);
    if (kind === grown && kick > 0) g.scale(1 + kick * 0.16, 1 + kick * 0.3);
    g.translate(-w / 2, -H / 2);
    g.fillStyle = 'rgba(10,3,30,0.4)';
    g.beginPath();
    g.roundRect(1, 3, w, H, 7);
    g.fill();
    g.fillStyle = over > 0 ? '#8a6a10' : mix(color, '#1a0d42', 0.74);
    g.strokeStyle = main;
    g.lineWidth = max || over > 0 ? 2.6 : 1.8;
    g.beginPath();
    g.roundRect(0, 0, w, H, 7);
    g.fill();
    g.stroke();
    const name = NAMES[kind], small = Math.min(11, (11 * (w - 12)) / textWidth(name, 11));
    text(g, name, w / 2, 5, small, C.white, { align: 'center', edge: 'none' });
    g.save();
    g.translate(wide ? 24 : 17, 28.5);
    bellIcon(g, kind, 7.6, color, 2.6);
    g.restore();
    const s = over > 0 ? String(Math.ceil(over)) : max ? 'MAX' : wide ? `LV ${n}` : String(n), room = w - (wide ? 46 : 35);
    const size = Math.min(14, (14 * room) / textWidth(s, 14));
    text(g, s, (wide ? 40 : 31) + room / 2, 28.5 - size / 2, size, main, { align: 'center', edge: 'none', weight: 1.35 });
    if (over > 0) {
      g.fillStyle = 'rgba(13,5,36,0.55)';
      g.fillRect(6, 41.5, w - 12, 7);
      g.fillStyle = C.lemon;
      g.fillRect(6, 41.5, (w - 12) * (over / (kind === 4 ? TUNING.overdrive.shieldTime : TUNING.overdrive.time)), 7);
    } else for (let k = 0; k < TOP; k++) {
      const each = (w - 12 - 6) / TOP;
      g.fillStyle = k < n ? main : 'rgba(255,248,238,0.17)';
      g.fillRect(6 + k * (each + 3), 41.5, each, 7);
    }
    if (max && wide) {
      g.translate(w - 5, 4);
      g.fillStyle = C.lemon;
      g.strokeStyle = '#1a0d42';
      g.lineWidth = 3;
      const star = reg(5, 8, 0, 0.5);
      g.stroke(star);
      g.fill(star);
    }
    g.restore();
  });
}

const PAD = new Path2D('M0 0C5 0 8 4 7 7.500S2 9 0 9-6 10.500-7 7.500-5 0 0 0Z');
for (const [x, y, rx, ry] of [[-8, -1.5, 2.6, 3.4], [8, -1.5, 2.6, 3.4], [-3.2, -6, 2.7, 3.7], [3.2, -6, 2.7, 3.7]]) {
  PAD.moveTo(x + rx, y);
  PAD.ellipse(x, y, rx, ry, 0, 0, TAU);
}
/** Crouton's paw print: pink once she has been found in a stage, an empty outline until then. */
export function drawPaw(g: G, x: number, y: number, s: number, found: boolean, turn = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(s, s);
  g.lineJoin = 'round';
  g.lineWidth = found ? 4.4 : 1.7;
  g.strokeStyle = found ? '#1c0c40' : '#b3a4ea';
  if (!found) {
    g.fillStyle = 'rgba(13,5,36,0.55)';
    g.fill(PAD);
  }
  g.stroke(PAD);
  if (found) {
    g.fillStyle = '#ff9ec4';
    g.fill(PAD);
  }
  g.restore();
}
/** The same on a round of card, white when she has been found, as seen on the stage map and in the HUD. */
export function pawBadge(g: G, x: number, y: number, found: boolean, s = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = found ? '#fff3e4' : '#3b2684';
  g.beginPath();
  g.arc(0, 0, 14.5, 0, TAU);
  g.fill();
  g.strokeStyle = found ? '#ff9ec4' : 'rgba(255,240,216,0.45)';
  g.lineWidth = 2;
  g.stroke();
  drawPaw(g, 0, -1, 0.86, found, 0.2);
  g.restore();
}
