import { TAU, THREAT, C, clamp, type G } from './draw';
import { W } from './entities';
import { text, textWidth } from './font';

/**
 * The runway before a boss. First two strips of warning tape cross the screen
 * with the news; then they clear off, and a row of lamps under the score fills
 * up one by one, so there is time to get ready and no doubt about how much.
 */
export interface Alarm {
  /** Seconds since it began, and how long it lasts. */
  k: number; lead: number;
  mini: boolean;
  /** Reduced motion: nothing slides or flashes. */
  still: boolean;
}
const INK = '#1c0626', HAZARD = '#ffd83d';
const ease = (k: number) => 1 - (1 - clamp(k, 0, 1)) ** 3;

/** Hazard tape right across the screen, running one way or the other. */
function tape(g: G, y: number, h: number, slide: number, tilt: number, shown: number) {
  g.save();
  g.translate(W / 2, y);
  g.rotate(tilt);
  g.globalAlpha *= shown;
  g.fillStyle = 'rgba(8,3,28,0.4)';
  g.fillRect(-W, -h / 2 + 7, W * 2, h);
  g.fillStyle = INK;
  g.fillRect(-W, -h / 2, W * 2, h);
  g.fillStyle = HAZARD;
  g.beginPath();
  g.rect(-W, -h / 2 + 4, W * 2, h - 8);
  g.save();
  g.clip();
  g.fillRect(-W, -h / 2, W * 2, h);
  g.fillStyle = INK;
  const gap = 178, w = textWidth('ALERT', h * 0.44);
  for (let x = -W - gap + ((slide % gap) + gap) % gap; x < W; x += gap) {
    text(g, 'ALERT', x + w / 2, -h * 0.22, h * 0.44, INK, { align: 'center', edge: 'none', weight: 1.5 });
    for (let i = 0; i < 3; i++) { g.beginPath(); const q = x + w + 14 + i * 20; g.moveTo(q, h / 2); g.lineTo(q + 10, h / 2); g.lineTo(q + 24, -h / 2); g.lineTo(q + 14, -h / 2); g.fill(); }
  }
  g.restore();
  g.restore();
}
/** Eight lamps in a row: when the last one lights, here it comes. */
function lamps(g: G, y: number, k: number, words: string, shown: number, still: boolean) {
  const n = 8, on = k * n, w = 300;
  g.save();
  g.globalAlpha *= shown;
  g.translate(W / 2, y);
  g.beginPath();
  g.roundRect(-w / 2, -25, w, 50, 12);
  g.fillStyle = 'rgba(22,5,46,0.86)';
  g.fill();
  g.strokeStyle = HAZARD;
  g.lineWidth = 2.6;
  g.stroke();
  text(g, words, 0, -18, 14, C.white, { align: 'center', edge: 'none', weight: 1.3 });
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 32, lit = on >= i, now = lit && on < i + 1, hot = i >= n - 2;
    g.fillStyle = lit ? (hot ? THREAT.rim : HAZARD) : '#4a3a66';
    if (lit) {
      g.save();
      g.globalAlpha *= 0.3;
      g.beginPath();
      g.arc(x, 11, 12 + (now && !still ? (1 - (on - i)) * 7 : 0), 0, TAU);
      g.fill();
      g.restore();
    }
    g.beginPath();
    g.arc(x, 11, 6.2, 0, TAU);
    g.fill();
    if (lit) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - 1.6, 9.2, 1.9, 0, TAU); g.fill(); }
  }
  g.restore();
}

/** `top` is the first clear line under the score. */
export function drawAlarm(g: G, a: Alarm, top: number, H: number) {
  const { k, lead, mini, still } = a;
  if (mini) return lamps(g, top + 36, k / lead, 'SOMETHING BIG AHEAD!', ease(k * 5), still);
  // The news, then the lamps. A short alarm says it faster; the shortest never gets past the news.
  const from = lead > 6 ? 0.9 : 0.25, to = lead > 6 ? 4 : lead > 3 ? 2 : lead + 1;
  if (k > from && k < to + 0.35) {
    const come = ease((k - from) * 3.2), go = ease((k - to) / 0.35), shown = come * (1 - go), y = H * 0.38;
    const drift = still ? 0 : k * 95, off = still ? 0 : (1 - come) * W * 1.4, beat = still ? 0 : Math.max(0, Math.sin((k - from) * 8.4)) * 0.035;
    g.save();
    g.save();
    g.translate(-off, 0);
    tape(g, y - 88, 40, drift, -0.05, 1 - go);
    g.restore();
    g.save();
    g.translate(off, 0);
    tape(g, y + 88, 40, -drift, 0.05, 1 - go);
    g.restore();
    g.globalAlpha = shown;
    g.translate(W / 2, y);
    g.scale(0.8 + come * 0.2 + beat, 0.8 + come * 0.2 + beat);
    text(g, 'WARNING', 0, -50, 58, HAZARD, { align: 'center', weight: 1.5 });
    text(g, 'A BOSS APPROACHES!', 0, 24, 24, C.white, { align: 'center', weight: 1.35 });
    g.restore();
  }
  if (k > to) lamps(g, top + 36, k / lead, 'GET READY!', ease((k - to) * 4), still);
}
