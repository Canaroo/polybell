import { TAU, clamp, mix, poly, reg, type G } from './draw';
import { wordPath } from './font';
import { CARD as P, Cut, box, disc, dome, petals } from './paper';

/**
 * Crouton, a grey and white tabby with somewhere better to be. She turns up in
 * every stage, never in the way: strolling, napping, or after something that
 * flutters. Fly close and she stops, looks up at you, and says hello.
 */
/** Taken from her photo: a dark tabby with a warm patch on her back, white legs and bib, and a smudge beside her nose. */
export const COAT = {
  fur: '#87837f', stripe: '#3c3940', warm: '#ad8a66', white: '#fdf8f0', nose: '#eba09c', ear: '#b98a84', eyes: '#bfc98a',
};
type Pose = 'walk' | 'step' | 'sit' | 'nap' | 'up' | 'leap';
const curve = (d: string) => new Path2D(d);

/** Thick ringed tail with a dark tip at the end of `d`. */
const tail = (c: Cut, d: string, tip: [number, number]) => {
  const p = curve(d);
  c.line(p, 'rgba(14,5,40,0.35)', 14); c.line(p, COAT.fur, 11.5); c.g.lineCap = 'butt'; c.line(p, COAT.stripe, 11.5, 1, [5, 6]); c.g.lineCap = 'round'; c.line(p, '#ffffff', 2, 0.16);
  c.dab(disc(...tip, 5.8), COAT.stripe);
};
/** Her face, on the origin. `up`: gazing at the sky; `shut`: fast asleep. */
function head(c: Cut, mood: 'side' | 'up' | 'shut') {
  const { fur, stripe, white, nose, ear, eyes } = COAT, x = mood === 'side' ? 2 : 0, y = mood === 'up' ? -2.5 : 0;
  for (const s of [-1, 1]) { c.put(curve(`M${s * 4} -12L${s * 16.5} -8Q${s * 19} -20 ${s * 15.5} -26Q${s * 9} -24 ${s * 4} -12Z`), fur, undefined, 0.4); c.dab(curve(`M${s * 8} -13L${s * 14.5} -11Q${s * 16} -19 ${s * 14} -22.5Q${s * 10} -20 ${s * 8} -13Z`), ear); }
  const face = curve('M-17 0C-18-12-9-17 0-17S18-12 17 0C16 10 8 14 0 14S-16 10-17 0Z');
  c.put(face, fur, undefined, 0.6);
  // Fine dark lines over the crown and out from the eyes.
  c.line(curve(`M${x - 8} -9.500L${x - 5} -15.500M${x - 1.5} -13V-16.500M${x + 3} -9.500V-16M${x + 8} -9L${x + 6.5} -15`), stripe, 2.4);
  for (const s of [-1, 1]) c.line(curve(`M${s * 16.6} -3.500L${s * 11.5} -1.500M${s * 16.5} 1.500L${s * 12.5} 1.500`), stripe, 2.2);
  // White from the cheeks down, rising in a blaze that leans to one side.
  c.g.save();
  c.g.clip(face);
  c.dab(curve(`M${x - 2.5} ${y - 13}C${x + 1} ${y - 10} ${x + 2.2} ${y - 4} ${x + 3} ${y + 1.5}C${x + 8} ${y + 4} ${x + 13} ${y + 4} 19 ${y + 3}V20H-19V${y + 3}C${x - 13} ${y + 4} ${x - 9} ${y + 3} ${x - 4.6} ${y + 0.5}C${x - 6} ${y - 4} ${x - 6.5} ${y - 9} ${x - 2.5} ${y - 13}Z`), white);
  c.g.restore();
  if (mood === 'shut') for (const s of [-1, 1]) c.line(curve(`M${x + s * 7.5 - 3.4} 0Q${x + s * 7.5} 3.4 ${x + s * 7.5 + 3.4} 0`), '#241040', 2);
  else for (const s of [-1, 1]) {
    const r = mood === 'up' ? 4.7 : 4.2, ex = x + s * 7.6, ey = y - 1.5;
    c.dab(disc(ex, ey, r + 1), '#241040'); c.dab(disc(ex, ey, r), eyes); c.dab(disc(ex, ey - (mood === 'up' ? 0.6 : 0), mood === 'up' ? 3.2 : 2.7), '#18101e'); c.dab(disc(ex + 1.2, ey - 1.7, 1.2), '#ffffff');
  }
  c.dab(poly(x - 2.8, y + 4, x + 2.8, y + 4, x, y + 7.2), nose);
  // The smudge.
  c.dab(disc(x - 4.4, y + 6.6, 1.9, 1.4), stripe, 0.85);
  c.line(curve(mood === 'up' ? `M${x - 3} ${y + 9}Q${x} ${y + 13} ${x + 3} ${y + 9}` : `M${x - 3.4} ${y + 9}Q${x - 1.6} ${y + 10.8} ${x} ${y + 7.8}Q${x + 1.6} ${y + 10.8} ${x + 3.4} ${y + 9}`), '#5a3a5c', 1.4);
  for (const s of [-1, 1]) for (const k of [-1, 1]) c.line(poly(x + s * 9, y + 6 + k, x + s * 21, y + 5 + k * 3), '#ffffff', 1, 0.8);
}
/** One picture of her, facing right, paws on y 0. */
export function cat(c: Cut, pose: Pose) {
  const { fur, stripe, warm, white } = COAT;
  /** Coat pattern, kept inside her outline. */
  const coat = (body: Path2D, marks: () => void) => { c.put(body, fur, undefined, 0.9); c.g.save(); c.g.clip(body); marks(); c.g.restore(); };
  if (pose === 'nap') {
    coat(curve('M-30-3C-33-22-14-31 6-28C24-26 33-14 30-3C28 1-28 1-30-3Z'), () => {
      c.dab(disc(-10, -23, 13, 6), warm, 0.6);
      for (const x of [-24, -17, -10, -3]) c.line(curve(`M${x} -31Q${x - 4} -20 ${x + 1} -12`), stripe, 2.8);
      c.dab(curve('M4 2C8-14 28-14 32-4V4H4Z'), white);
      c.dab(disc(-13, 1, 9, 6), white);
    });
    c.at(18, -15, 0.92, () => head(c, 'shut'), 0.12);
    tail(c, 'M-26-6C-22 1-2 1 11-3', [11, -3]);
    return;
  }
  if (pose === 'sit' || pose === 'up') {
    coat(curve('M-19 0C-24-16-14-34 0-36C13-34 16-16 15 0Z'), () => {
      c.dab(disc(-10, -25, 8, 7), warm, 0.6);
      for (const y of [-4, -10, -16, -22, -28]) c.line(curve(`M-24 ${y}Q-13 ${y - 4} -7 ${y + 1}`), stripe, 2.6);
      // Bib and front legs, then her white thigh.
      c.dab(curve('M-5-36C-6-24-3-14-3 2H16V-36Z'), white);
      c.dab(curve('M-14 2C-13-9-6-11-3-8V2Z'), white);
      c.line(curve('M-9-17Q-3-13 1-14.5'), stripe, 3.4, 0.9);
    });
    for (const x of [-9, 0, 8]) c.put(disc(x, -1.6, 5.4, 3.5), white, undefined, 0.3);
    // Her tail hangs round the front.
    tail(c, 'M-17-4C-31-1-36-12-30-24', [-30, -24]);
    c.at(1, -44, 1, () => head(c, pose === 'up' ? 'up' : 'side'));
    return;
  }
  const k = pose === 'walk' ? 1 : -1, hop = pose === 'leap';
  tail(c, hop ? 'M-22-22C-34-24-42-18-48-24' : 'M-22-24C-34-28-30-44-38-50', hop ? [-48, -24] : [-38, -50]);
  const leg = (x: number, to: number, far: boolean) => { const foot = hop ? -4 : -3, p = curve(`M${x} -14L${x + to} ${foot}`); c.line(p, 'rgba(14,5,40,0.3)', 9.5); c.line(p, far ? mix(white, stripe, 0.22) : white, 7.5); c.put(disc(x + to + 1.5, foot + 0.6, 4.8, 3.2), white, undefined, 0.3); };
  leg(-15, hop ? -13 : -k * 6, true); leg(13, hop ? 14 : k * 6, true);
  leg(-19, hop ? -13 : k * 6, false); leg(17, hop ? 14 : -k * 6, false);
  coat(curve('M-25-20C-25-33-10-33 2-32C16-32 24-30 23-19C22-9 10-9-2-9C-14-9-25-9-25-20Z'), () => {
    c.dab(disc(-9, -29, 12, 5), warm, 0.6);
    for (const x of [-21, -15, -9, -3, 3, 9]) c.line(curve(`M${x} -34Q${x - 3} -24 ${x + 1} -16`), stripe, 2.5);
    c.dab(curve('M-14-7C0-15 9-15 13-33H28V-6Z'), white);
  });
  c.at(26, -38, 0.98, () => head(c, 'side'));
}

// --- places she likes ------------------------------------------------------------------------
/** `lift` is how high up she stands; `over` is drawn in front of her. */
interface Place { lift: number; act: 'stroll' | 'nap' | 'play'; back(c: Cut): void; over?(c: Cut): void; bubble?: boolean }
const WOOD = '#c08a64';
const planks = (c: Cut, w: number, h: number, col = WOOD) => { c.put(box(-w / 2, 0, w, h, 2), col, undefined, 0.9); for (let y = 11; y < h; y += 12) c.dab(box(-w / 2, y, w, 1.8), P.night, 0.22); c.put(box(-w / 2 - 5, -2, w + 10, 9, 3), mix(col, '#ffffff', 0.3), undefined, 0.6); };
const sign = (c: Cut, y: number, s: string, size: number, col: string) => c.at(0, y, 1, () => c.line(wordPath(s, size), col, size * 0.17));
const PLACES: Record<number, [Place, Place]> = {
  0: [
    { lift: 0, act: 'play', back: (c) => { c.at(0, 8, 1, () => { c.put(box(-70, -34, 140, 54, 3), P.cream, undefined, 0.7); for (let i = 0; i < 7; i++) for (let k = 0; k < 3; k++) if ((i + k) % 2) c.dab(box(-70 + i * 20, -34 + k * 18, 20, 18), P.coral, 0.85); }); c.at(-46, -4, 1, () => { c.put(box(-17, -18, 34, 22, 4), WOOD, 4, 0.8); c.line(new Path2D('M-13-18Q0-40 13-18'), '#8a5a56', 4); }); } },
    { lift: 0, act: 'nap', back: (c) => { c.put(disc(0, 2, 74, 30), P.sky, undefined, 0.8); c.put(disc(0, 0, 64, 23), '#f4d8a4', undefined, 0.3); c.at(44, 0, 1, () => { c.put(poly(-13, 0, 13, 0, 9, -20, -9, -20), '#ecc88c', 2); c.put(poly(0, -20, 0, -38, 13, -32, 0, -27), P.coral); }); }, over: (c) => c.put(poly(-56, 10, -40, 10, -42, -5, -54, -5), P.lemon, -48, 0.6) },
  ],
  1: [
    { lift: 0, act: 'nap', back: (c) => c.put(poly(-16, -2, 0, -58, 16, -2), P.cream, 0, 0.7), over: (c) => { c.put(poly(-66, -14, -34, 20, 34, 20, 66, -14, 26, -6, -26, -6), '#fdf4e4', undefined, 1); c.dab(poly(-34, 20, 0, -6, 34, 20), P.night, 0.1); c.line(poly(-66, -14, -26, -6, 26, -6, 66, -14), P.coral, 2.4, 0.8); } },
    { lift: 0, act: 'play', back: (c) => { c.put(disc(0, 2, 68, 27), '#5fb58a', undefined, 0.9); for (let i = 0; i < 9; i++) c.line(poly(0, 0, Math.cos(i * 0.7) * 60, Math.sin(i * 0.7) * 23), '#ffffff', 1.6, 0.25); c.at(-48, 0, 1, () => { c.put(petals(7, 14), P.pink, undefined, 0.6); c.put(petals(5, 7), P.cream, undefined, 0.3); }); } },
  ],
  2: [
    { lift: 0, act: 'nap', back: (c) => { c.put(disc(0, 0, 56, 30), P.pink, undefined, 1); c.dab(disc(0, -6, 34, 13), '#8a3a78', 0.6); }, over: (c) => { const p = new Path2D(); p.ellipse(0, 0, 56, 30, 0, 0.12, Math.PI - 0.12); p.ellipse(0, -8, 35, 10, 0, Math.PI - 0.12, 0.12, true); p.closePath(); c.put(p, P.pink, undefined, 0.6); for (let i = 0; i < 12; i++) c.at(Math.cos(0.3 + i * 0.23) * 46, Math.sin(0.3 + i * 0.23) * 21, 1, () => c.dab(box(-4, -1.5, 8, 3, 1), [P.lemon, P.mint, P.cream, P.sky][i % 4]), i); } },
    { lift: 0, act: 'stroll', back: (c) => { c.put(box(-76, -8, 152, 28, 8), P.mint, undefined, 0.9); for (let x = -66; x < 74; x += 22) c.put(disc(x, 14, 8), P.cream, x + 2, 0.4); c.dab(box(-76, -4, 152, 5), '#ffffff', 0.4); } },
  ],
  3: [
    { lift: 36, act: 'stroll', back: (c) => { planks(c, 178, 38); for (const x of [-76, 0, 76]) c.put(box(x - 6, -8, 12, 48, 3), '#8a5a56', x + 1, 0.6); c.at(0, 22, 1, () => { c.put(disc(0, 0, 13), P.coral, undefined, 0.6); c.dab(disc(0, 0, 6), WOOD); }); } },
    { lift: 16, act: 'nap', back: (c) => { c.put(box(-3, -78, 6, 80), '#8a5a56'); c.put(poly(4, -76, 48, -18, 4, -14), P.cream, 20); c.put(poly(-4, -70, -34, -20, -4, -16), P.coral); }, over: (c) => { c.put(new Path2D('M-72-12H72C66 14 48 18 34 18H-34C-48 18-66 14-72-12Z'), '#5f8ac8', undefined, 1); c.put(box(-74, -16, 148, 8, 3), P.cream, undefined, 0.5); sign(c, -3, 'CROUTON', 12, P.cream); } },
  ],
  4: [
    { lift: 38, act: 'play', back: (c) => { c.put(poly(-48, 0, 48, 0, 56, 40, -56, 40), P.violet, undefined, 1); for (let x = -46; x < 46; x += 23) c.put(poly(x, 6, x + 11.5, 34, x + 23, 6), P.lemon, undefined, 0.2); c.put(box(-54, -5, 108, 10, 4), P.coral, undefined, 0.7); for (let x = -44; x < 48; x += 22) c.bulb(x, 0, 2.6); } },
    { lift: 34, act: 'nap', back: (c) => { for (let i = 0; i < 15; i++) c.put(petals(5, 11), i % 3 ? '#fff4d0' : P.lemon, undefined, 0.3), c.g.translate(i % 2 ? 9 : -4, i % 2 ? -5 : 5); }, over: (c) => { for (let i = 0; i < 6; i++) c.put(poly(-46 + i * 15.4, -7, -30.6 + i * 15.4, -7, -26 + i * 13, 36, -39 + i * 13, 36), i % 2 ? P.cream : P.coral, undefined, 0.6); for (let x = -42; x < 46; x += 14) c.put(petals(5, 8), '#fff4d0', undefined, 0.3), c.at(x, -8, 1, () => c.put(petals(5, 9), x % 28 ? '#fff4d0' : P.lemon, undefined, 0.3)); } },
  ],
  5: [
    { lift: 40, act: 'stroll', bubble: true, back: (c) => { c.put(box(-62, 2, 124, 40, 4), WOOD, undefined, 1); c.put(box(-66, -4, 132, 16, 7), mix(WOOD, '#ffffff', 0.2), undefined, 0.7); for (const x of [-46, 0, 46]) c.put(box(x - 5, -4, 10, 46, 2), P.brass, undefined, 0.4); c.put(disc(0, 20, 7), P.lemon, 1, 0.5); c.dab(disc(0, 20, 2.4), P.night); } },
    { lift: 14, act: 'nap', bubble: true, back: (c) => { c.at(0, 0, 1, () => { c.put(dome(0, 0, 60, false, 54), P.pink, undefined, 1); for (let i = -4; i < 5; i++) c.line(poly(0, 0, i * 13, -48 + Math.abs(i) * 5), '#ffffff', 3, 0.4); }); }, over: (c) => { const p = new Path2D(); p.moveTo(-62, -6); for (let i = 0; i < 6; i++) p.ellipse(-51.5 + i * 20.6, -4, 10.3, 6, 0, Math.PI, 0); p.quadraticCurveTo(52, 18, 0, 18); p.quadraticCurveTo(-52, 18, -62, -6); c.put(p, '#f6b8d4', undefined, 0.8); } },
  ],
  6: [
    { lift: 0, act: 'nap', back: (c) => { c.at(0, 12, 1, () => { c.stand(disc(0, 0, 58, 26), 12, P.cream); c.at(0, -12, 1, () => { c.line(disc(0, 0, 48, 20), P.brass, 3); for (let i = 0; i < 12; i++) c.dab(disc(Math.cos((i / 12) * TAU) * 48, Math.sin((i / 12) * TAU) * 20, 2.6), P.plum); c.put(poly(-42, 0, -30, -30, -26, 2), P.brass); }); }); } },
    { lift: 0, act: 'play', back: (c) => { c.put(disc(0, 4, 70, 26), '#8a5a56', undefined, 0.8); for (let i = 0; i < 6; i++) c.at(-58 + i * 23, -10 - (i % 2) * 4, 1, () => { c.line(poly(0, 0, 0, 14), '#5fb58a', 3); c.put(petals(6, 10), [P.pink, P.lemon, P.coral][i % 3], undefined, 0.5); c.dab(disc(0, 0, 3), P.cream); }); }, over: (c) => { for (let i = 0; i < 7; i++) c.at(-60 + i * 20, 17, 1, () => { c.put(petals(5, 8), [P.cream, P.violet][i % 2], undefined, 0.5); c.dab(disc(0, 0, 2.6), P.lemon); }); } },
  ],
  7: [
    { lift: 20, act: 'nap', back: (c) => { c.line(new Path2D('M-70 18H56Q76 18 70 0'), P.coral, 6); for (const x of [-44, 0, 44]) c.put(box(x - 3, 2, 6, 16), '#8a5a56', undefined, 0.4); c.put(box(-66, -4, 128, 8, 3), P.coral, undefined, 0.8); c.put(box(-46, -9, 92, 8, 4), P.lemon, undefined, 0.4); }, over: (c) => { c.put(new Path2D('M-36-4C-38-16-20-19 0-18S30-16 28-4V0H-36Z'), P.sky, undefined, 0.5); for (let x = -30; x < 26; x += 11) c.dab(reg(4, 4), P.cream), c.at(x, -7, 1, () => c.dab(reg(4, 4), P.cream)); } },
    { lift: 44, act: 'stroll', back: (c) => { c.put(box(-88, 0, 176, 46, 3), '#c49070', undefined, 1); for (let y = 13; y < 44; y += 15) c.dab(box(-88, y, 176, 2), '#8a5a4c', 0.4); for (let x = -74, i = 0; x < 88; x += 37, i++) c.put(disc(x, 25, 7), [P.coral, P.mint, P.lemon][i % 3], x + 1, 0.5); const p = new Path2D('M-94-6H94V6'); for (let x = 94, i = 0; x > -94; x -= 23.5, i++) p.ellipse(x - 11.75, 6, 11.75, 7 + (i % 3) * 4, 0, 0, Math.PI); p.closePath(); c.put(p, '#fbf9ff', undefined, 0.6); } },
  ],
  8: [
    { lift: 0, act: 'play', back: (c) => { c.at(0, 12, 1, () => { c.stand(box(-68, -24, 136, 42, 12), 10, '#6a58c0'); c.at(0, -10, 1, () => { c.put(poly(-48, -8, -40, -8, -40, -16, -30, -16, -30, -8, -22, -8, -22, 2, -30, 2, -30, 10, -40, 10, -40, 2, -48, 2), P.cream, undefined, 0.4); c.put(disc(46, -8, 8), P.coral, 48, 0.5); c.put(disc(34, 6, 8), P.mint, 36, 0.5); }); }); } },
    { lift: 0, act: 'nap', back: (c) => { for (let i = 3; i >= 0; i--) c.at((i % 2) * 5 - 2, 12 - (3 - i) * 7 + 9, 1, () => c.stand(disc(0, 0, 50, 21), 6, i % 2 ? P.lemon : P.brass)); c.line(disc(0, -6, 40, 15), '#ffffff', 2, 0.5); } },
  ],
  9: [
    { lift: 34, act: 'play', back: (c) => { for (const [y, w, col] of [[0, 128, P.coral], [12, 146, P.sky], [24, 134, P.violet]] as const) { c.put(box(-w / 2, y, w, 12, 2), col, undefined, 0.8); c.dab(box(-w / 2 + 6, y + 4, w - 14, 4), P.cream, 0.9); } } },
    { lift: 16, act: 'nap', back: (c) => c.put(new Path2D('M-84 0C-84-40-52-46-30-36C-10-28 10-28 26-34C52-44 82-34 82 0Z'), '#6a3a5c', undefined, 1), over: (c) => { c.put(new Path2D('M-86-8H84C84 14 60 18 34 16C10 12-10 12-30 16C-58 20-86 14-86-8Z'), '#8a4a68', undefined, 0.9); c.put(box(-88, -12, 174, 7, 3), P.brass, undefined, 0.5); for (const x of [-50, 46]) c.put(box(x - 6, -10, 12, 14, 2), P.lemon, undefined, 0.4); } },
  ],
  10: [
    { lift: 52, act: 'stroll', back: (c) => { c.put(box(-92, 0, 184, 54, 4), '#dba883', undefined, 1); c.put(box(-97, -4, 194, 11, 5), '#f4dcb8', undefined, 0.6); for (const x of [-70, -26, 26, 70]) c.put(disc(x, 17, 4.4), P.brown, undefined, 0.5); for (const x of [-48, 48]) c.at(x, 12, 1, () => { c.line(poly(0, -4, 0, 6), P.cream, 2); for (let i = 0; i < 7; i++) c.put(new Path2D('M0 0Q6 5 1 14Q-5 6 0 0Z'), '#d8584c', 0, 0.3), c.g.translate(i % 2 ? 5 : -5, 4); }); c.put(box(-11, 20, 22, 34, 10), '#5fa8b0', undefined, 0.5); } },
    { lift: 38, act: 'nap', back: (c) => { c.put(disc(0, 0, 42, 10), '#8a4a3c', undefined, 0.6); for (const [x, y] of [[-34, -26], [36, -20]]) { c.put(box(x - 6, y, 12, 30, 6), P.leaf, x + 1); c.put(petals(5, 6), P.pink, undefined, 0); c.at(x, y, 1, () => c.put(petals(5, 7), P.pink, undefined, 0.4)); } }, over: (c) => { c.put(poly(-40, 4, 40, 4, 30, 40, -30, 40), '#d0785c', 8, 0.9); c.put(box(-47, -7, 94, 14, 4), '#e09070', undefined, 0.6); for (let x = -28; x < 30; x += 14) c.put(reg(4, 7), P.mint, undefined, 0), c.at(x, 21, 1, () => c.put(reg(4, 7), x % 28 ? P.lemon : P.mint, undefined, 0.3)); } },
  ],
  11: [
    { lift: 74, act: 'stroll', back: (c) => { c.put(box(-70, 12, 140, 64, 2), '#3f7a70', undefined, 1); c.put(box(-56, 34, 112, 28, 1), P.night, undefined, 0.2); for (let x = -50, i = 0; x < 50; x += 17, i++) c.put(box(x, 37, 13, 21, 1), [P.cream, P.coral, P.sky, P.lemon][i % 4], undefined, 0.3); for (let i = 0; i < 9; i++) c.put(new Path2D(`M${-81 + i * 18} 0H${-63 + i * 18}V17a9 7 0 0 1-18 0Z`), i % 2 ? P.cream : P.coral, undefined, 0.5); c.put(box(-84, -4, 168, 8, 2), '#2f5f58', undefined, 0.5); } },
    { lift: 40, act: 'nap', back: (c) => { c.put(box(-34, -70, 68, 72, 2), '#a8605c', undefined, 0.9); c.put(box(-20, -56, 40, 58, 18), '#4f7a94', undefined, 0.5); c.pane(-12, -46, 24, 18, 8); for (let i = 0; i < 4; i++) c.put(box(-46 - i * 12, i * 10, 92 + i * 24, 12, 1), mix('#b8a898', '#ffffff', 0.24 - i * 0.07), undefined, 0.7); for (const s of [-1, 1]) { c.line(poly(s * 42, -26, s * 84, 14), P.night, 4); for (let k = 0; k < 4; k++) c.line(poly(s * (46 + k * 12), -20 + k * 10, s * (46 + k * 12), 4 + k * 10), P.night, 2.4); } } },
  ],
  12: [
    { lift: 0, act: 'stroll', back: (c) => { c.at(0, 4, 1, () => { c.stand(disc(0, 0, 76, 34), 6, '#241a40'); c.at(0, -6, 1, () => { for (const r of [66, 56, 46, 36]) c.line(disc(0, 0, r, r * 0.44), '#8078b0', 1.6, 0.7); c.put(disc(0, 0, 25, 11), P.coral, undefined, 0.3); c.dab(disc(0, 0, 4, 2), P.cream); }); }); c.line(poly(84, -34, 62, -4, 40, 2), P.cream, 5); c.put(disc(84, -34, 8), P.brass, 86, 0.6); } },
    { lift: 0, act: 'nap', back: (c) => { c.at(0, 14, 1, () => { c.put(new Path2D('M-72 6C-76-12-62-16-40-18L-26-42H26L40-18C62-16 76-12 72 6Z'), '#4fa0b0', undefined, 1); c.put(poly(-33, -20, -23, -38, 23, -38, 33, -20), '#22305c', undefined, 0.3); }); }, over: (c) => c.at(0, 14, 1, () => { c.put(new Path2D('M-74-9H74V10Q74 16 66 16H-66Q-74 16-74 10Z'), '#5fb4c0', undefined, 0.7); c.put(box(-34, -2, 68, 11, 3), P.cream, undefined, 0.4); for (let x = -28; x < 32; x += 9) c.dab(box(x, 0, 4, 7), P.night, 0.7); for (const s of [-1, 1]) { c.put(disc(s * 54, 2, 9), P.lemon, undefined, 0.5); c.glow(s * 54, 2, 30, P.lemon, 0.5); } }) },
  ],
  13: [
    { lift: 58, act: 'stroll', back: (c) => { for (const x of [-52, 0, 52]) c.put(poly(x - 4, 4, x + 4, 4, x * 1.2 + 4, 60, x * 1.2 - 4, 60), P.cream, undefined, 0.5); c.line(poly(-52, 12, 6, 54), P.cream, 4); c.line(poly(52, 12, -6, 54), P.cream, 4); c.put(box(-80, -3, 160, 10, 2), WOOD, undefined, 0.8); c.at(-54, -3, 1, () => { c.put(box(-24, -48, 48, 48, 2), P.sky, 6, 0.9); c.put(poly(-32, -46, 32, -46, 22, -62, -22, -62), P.coral, undefined, 0.6); c.pane(-12, -36, 24, 17, 2); }); } },
    { lift: 6, act: 'nap', back: (c) => { c.line(poly(-46, 6, -34, -86), P.cream, 5); c.at(-34, -84, 1, () => { for (let i = 0; i < 5; i++) c.put(new Path2D(`M${-50 + i * 20} 4Q${-40 + i * 20} 13 ${-30 + i * 20} 4L0-34Z`), i % 2 ? P.cream : P.coral, undefined, 0.5); }, 0.14); c.put(box(-54, -3, 116, 11, 4), P.mint, undefined, 0.7); for (let x = -44; x < 60; x += 20) c.dab(box(x, -3, 9, 11), P.cream, 0.8); c.at(74, -4, 1, () => { c.put(disc(0, 0, 11), P.lemon, 2, 0.6); c.line(new Path2D('M-10-4Q0 2 10-4'), P.coral, 3); }); } },
  ],
  14: [ // on a floating block; asleep in a treasure chest
    { lift: 96, act: 'stroll', back: (c) => { for (let i = -3; i < 3; i++) { c.put(box(i * 28, 0, 27, 27, 1), i % 2 ? P.brass : '#c88a4c', undefined, 0.6); c.dab(box(i * 28 + 4, 4, 6, 6), '#ffffff', 0.5); for (const [x, y] of [[4, 18], [18, 18], [18, 4]]) c.dab(box(i * 28 + x, y, 4, 4), P.night, 0.35); } } },
    { lift: 24, act: 'nap', back: (c) => { c.put(poly(-56, -2, 56, -2, 50, -50, 40, -58, -40, -58, -50, -50), '#a86a48', undefined, 0.9); c.dab(poly(-46, -6, 46, -6, 40, -46, -40, -46), '#5a2f40'); for (let i = 0; i < 9; i++) c.put(box(-44 + i * 10, -12 - (i % 3) * 4, 10, 12, 1), P.lemon, undefined, 0.2); }, over: (c) => { c.put(box(-60, -4, 120, 34, 1), '#b8784c', undefined, 0.9); for (const x of [-46, 38]) c.put(box(x, -4, 8, 34), P.brass, undefined, 0.3); c.put(box(-9, -8, 18, 18, 1), P.lemon, undefined, 0.5); c.dab(box(-3, -2, 6, 7), P.night); } },
  ],
  15: [ // modelling for a sketch; asleep in a frame
    { lift: 0, act: 'play', back: (c) => { c.at(0, 12, 1, () => { c.stand(disc(0, 0, 66, 26), 10, P.cream); c.at(0, -10, 1, () => c.line(disc(0, 0, 54, 19), P.coral, 3, 0.8)); }); for (const [x, col] of [[-66, P.sky], [62, P.lemon]] as const) c.at(x, 12, 1, () => { c.put(box(-9, -14, 18, 24, 3), '#d8e4f0', undefined, 0.6); c.dab(box(-9, -4, 18, 14, 3), col); c.line(poly(2, -14, 8, -34), P.brown, 3); }); } },
    { lift: 0, act: 'nap', back: (c) => { c.put(box(-72, -52, 144, 78, 3), P.brass, undefined, 1.1); c.put(box(-60, -41, 120, 56), '#7ab0c8', undefined, 0.2); c.dab(poly(-60, 15, -60, -4, -26, -20, 6, -2, 34, -14, 60, 0, 60, 15), '#6fa884'); c.dab(disc(38, -28, 8), P.lemon); }, over: (c) => { c.put(box(-72, 12, 144, 15, 3), P.brass, undefined, 0.6); for (const x of [-62, 62]) c.at(x, 19, 1, () => c.put(petals(5, 8), P.lemon, undefined, 0.3)); } },
  ],
  16: [ // on a stool at the counter; asleep in a bread basket
    { lift: 0, act: 'stroll', back: (c) => { c.put(box(-92, -12, 184, 38, 12), '#c8dce4', undefined, 1); c.put(box(-86, -7, 172, 27, 9), '#e8f4f6', undefined, 0.3); c.at(-68, 2, 1, () => { c.put(disc(0, 0, 15), P.cream, undefined, 0.6); c.dab(disc(0, 0, 10), '#6a4030'); }); c.at(66, 4, 1, () => { c.put(disc(0, 0, 18, 13), '#ffffff', undefined, 0.5); c.put(poly(-10, 4, 12, 2, 2, -10), '#d88a4c', undefined, 0.5); }); } },
    { lift: 0, act: 'nap', back: (c) => { c.put(disc(0, 2, 70, 30), '#b8804c', undefined, 1); c.put(disc(0, -2, 60, 22), P.cream, undefined, 0.3); for (let i = 0; i < 5; i++) c.dab(box(-56 + i * 25, -14, 11, 24), P.coral, 0.4); c.at(-40, -10, 1, () => c.put(disc(0, 0, 20, 12), '#d89a58', undefined, 0.6)); c.at(42, -9, 1, () => c.put(disc(0, 0, 19, 12), '#e0a868', undefined, 0.6)); }, over: (c) => { const p = new Path2D(); p.ellipse(0, 2, 70, 30, 0, 0.1, Math.PI - 0.1); p.ellipse(0, -6, 58, 17, 0, Math.PI - 0.1, 0.1, true); p.closePath(); c.put(p, '#c89058', undefined, 0.7); for (let i = -3; i < 4; i++) c.line(new Path2D(`M${i * 17} ${13 - Math.abs(i)}q6 8 0 14`), '#8a5a38', 2.4, 0.6); } },
  ],
  17: [ // on the library steps; asleep across an open book
    { lift: 62, act: 'stroll', back: (c) => { c.put(box(-88, 0, 176, 12, 2), '#a86a4c', undefined, 0.8); for (const x of [-72, 66]) c.put(box(x, 10, 9, 54, 1), '#8a5444', undefined, 0.5); for (let x = -58, i = 0; x < 58; x += 15, i++) c.put(box(x, 26 + (i % 3) * 4, 13, 38 - (i % 3) * 4, 1), [P.coral, P.mint, P.lemon, P.sky, P.violet][i % 5], undefined, 0.4); c.put(box(-72, 60, 147, 6), '#8a5444', undefined, 0.4); } },
    { lift: 30, act: 'nap', back: (c) => { c.put(poly(-92, 4, 92, 4, 84, 32, -84, 32), '#a84c5c', undefined, 0.9); for (const s of [-1, 1]) { c.put(new Path2D(`M0 14Q${s * 40} -10 ${s * 84} 2V20Q${s * 40} 8 0 28Z`), P.cream, undefined, 0.6); for (let i = 0; i < 3; i++) c.line(new Path2D(`M${s * 56} ${4 + i * 4}Q${s * 66} ${2 + i * 4} ${s * 78} ${5 + i * 4}`), '#a88a78', 1.6, 0.7); } } },
  ],
  18: [ // front row, on a flight case; asleep in a guitar case
    { lift: 46, act: 'play', back: (c) => { c.put(box(-66, 0, 132, 48, 4), '#4a3f80', undefined, 1); c.line(box(-60, 6, 120, 36, 2), '#c8d0e4', 4); for (const x of [-60, 60]) for (const y of [6, 42]) c.put(disc(x, y, 6), '#c8d0e4', undefined, 0.3); c.at(0, 24, 1, () => c.dab(poly(3, -14, -9, 3, -1, 3, -4, 15, 10, -4, 2, -4, 6, -14), P.lemon)); } },
    { lift: 18, act: 'nap', back: (c) => { c.put(new Path2D('M-84-2C-90-44-40-52-16-34C10-46 28-40 34-28H92V-2Z'), '#3c3468', undefined, 1); c.dab(new Path2D('M-74-6C-78-38-38-42-14-26C8-36 22-32 28-20H84V-6Z'), P.coral); }, over: (c) => { c.put(new Path2D('M-88-6H94C94 10 84 20 62 20H-56C-78 20-88 10-88-6Z'), '#4a3f80', undefined, 0.8); for (const x of [-50, 2, 56]) c.put(box(x - 6, -8, 12, 11, 2), P.brass, undefined, 0.3); } },
  ],
  19: [ // unravelling the tinsel; asleep in a present
    { lift: 0, act: 'play', back: (c) => { c.put(disc(0, 6, 78, 24), '#ffffff', undefined, 0.8); const p = new Path2D(); for (let x = -76; x <= 76; x += 4) p.lineTo(x, 8 + Math.sin(x * 0.09) * 12); c.line(p, P.lemon, 7); c.line(p, '#ffffff', 2.4, 0.8, [3, 6]); for (const [x, col] of [[-62, P.coral], [58, P.violet]] as const) c.at(x, -6, 1, () => { c.put(disc(0, 0, 13), col, undefined, 0.6); c.put(box(-4, -18, 8, 7, 1), P.brass, undefined, 0.3); c.dab(disc(-4, -4, 3.4), '#ffffff', 0.7); }); } },
    { lift: 0, act: 'nap', back: (c) => { c.put(box(-60, -38, 120, 42, 2), '#2f6a60', undefined, 0.8); for (let i = 0; i < 7; i++) c.put(poly(-56 + i * 16, -8, -48 + i * 16, -34 - (i % 2) * 7, -40 + i * 16, -8), i % 2 ? '#ffffff' : P.pink, undefined, 0.2); }, over: (c) => { c.put(box(-62, -8, 124, 36, 2), '#4f9c84', undefined, 0.9); c.put(box(-9, -8, 18, 36), P.coral, undefined, 0.4); for (const s of [-1, 1]) c.put(new Path2D(`M0 2C${s * 6}-14 ${s * 32}-14 ${s * 28} 0C${s * 25} 10 ${s * 8} 8 0 2Z`), P.coral, undefined, 0.4); } },
  ],
};
/** Where along a flight she can be found: how far (0-1), and which place it is. */
const SPOTS = [[0.12, 0], [0.42, 1], [0.8, 0]] as const;
const REACH = 112, SMALL = 62;
/** What she does at a place, `t` seconds in: how far she has wandered, which way she faces, her pose and any hop. */
function habit(act: Place['act'], t: number, nudge: number): { x: number; face: number; pose: Pose; y: number } {
  if (act === 'nap') return { x: 0, face: 1, pose: 'nap', y: 0 };
  if (act === 'play') {
    // Sits, wiggles, then goes for it.
    const k = (t + nudge) % 3.2, up = k > 2.2 && k < 2.8 ? Math.sin(((k - 2.2) / 0.6) * Math.PI) : 0, side = Math.floor((t + nudge) / 3.2) % 2 ? -1 : 1;
    return { x: side * (k < 2.2 ? -16 : -16 + Math.min(1, (k - 2.2) / 0.6) * 32), face: side, pose: up > 0.05 ? 'leap' : 'sit', y: -up * 24 };
  }
  // There, a rest, and back again.
  const k = (t + nudge * 2) % 10, go = k < 3.4 ? k / 3.4 : k < 5 ? 1 : k < 8.4 ? 1 - (k - 5) / 3.4 : 0, walking = k < 3.4 || (k > 5 && k < 8.4);
  return { x: -44 + go * 88, face: k < 5 ? 1 : -1, pose: walking ? (Math.floor(t * 7) % 2 ? 'walk' : 'step') : 'sit', y: walking ? -Math.abs(Math.sin(t * 11)) * 1.6 : 0 };
}
/** Where she is on this flight, and whether she has noticed you. */
export class Crouton {
  /** When each spot's greeting began, or -1. */
  private met = [-1, -1, -1];
  private places: { x: number; y: number }[] = [];
  reset() {
    this.met = [-1, -1, -1];
    this.places = [];
  }
  /** Distance flown when spot `i` comes into view. */
  static at = (i: number, far: number) => SPOTS[i][0] * far;
  static count = SPOTS.length;
  /** Called as the scenery is drawn: `where` puts each spot on the screen, or nowhere. */
  draw(g: G, look: number, t: number, where: (i: number) => [number, number] | null, picture: (as: { reach: number; draw(c: Cut): void }) => HTMLCanvasElement) {
    this.places = [];
    for (let i = 0; i < SPOTS.length; i++) {
      const at = where(i);
      if (!at) continue;
      const place = PLACES[look][SPOTS[i][1]], since = this.met[i] < 0 ? -1 : t - this.met[i], own = i === 2 && place.act === 'nap' ? 'play' : place.act, [x, y] = at;
      // Once greeted she keeps watching you go.
      const h = since < 0 ? habit(own, t, i * 1.3) : { ...habit(own, this.met[i], i * 1.3), pose: 'up' as Pose, y: since < 0.5 ? -Math.sin((since / 0.5) * Math.PI) * 16 : 0 };
      this.places[i] = { x: x + h.x, y: y - place.lift - 28 };
      g.save();
      g.translate(x, y - place.lift);
      g.drawImage(picture(part(look, SPOTS[i][1], 'back', place.back)), -REACH, -REACH, REACH * 2, REACH * 2);
      if (own === 'play' && since < 0) flutter(g, t + i, h.x);
      g.save();
      g.translate(h.x, h.y);
      const breath = h.pose === 'nap' ? 1 + Math.sin(t * 1.9) * 0.025 : 1;
      g.scale(h.pose === 'up' ? 1 : h.face, breath);
      g.drawImage(picture(sprite(h.pose)), -SMALL, -SMALL, SMALL * 2, SMALL * 2);
      g.restore();
      if (place.over) g.drawImage(picture(part(look, SPOTS[i][1], 'over', place.over)), -REACH, -REACH, REACH * 2, REACH * 2);
      if (place.bubble) bubble(g, h.x + (h.pose === 'nap' ? 0 : h.face * 6), h.y - 28);
      if (h.pose === 'nap') snore(g, t);
      if (since >= 0) love(g, h.x, since);
      g.restore();
    }
  }
  /** Has the ship come near enough to be noticed? Returns where she is, once per spot. */
  greet(x: number, y: number, t: number, near: number) {
    for (let i = 0; i < this.places.length; i++) {
      const p = this.places[i];
      if (!p || this.met[i] >= 0 || p.x < 10 || p.x > 590 || p.y < 90 || Math.hypot(p.x - x, p.y - y) > near) continue;
      this.met[i] = t;
      return p;
    }
    return null;
  }
}
const kept = new Map<string, { reach: number; draw(c: Cut): void }>();
const keep = (key: string, reach: number, draw: (c: Cut) => void) => kept.get(key) ?? (kept.set(key, { reach, draw }), kept.get(key)!);
const part = (look: number, n: number, which: string, draw: (c: Cut) => void) => keep(`${look}.${n}.${which}`, REACH, draw);
const sprite = (pose: Pose) => keep(pose, SMALL, (c) => cat(c, pose));
/** A paper butterfly on an invisible string. */
function flutter(g: G, t: number, x: number) {
  g.save();
  g.translate(x * -0.5 + Math.sin(t * 1.7) * 26, -78 + Math.sin(t * 3.1) * 9);
  const w = 0.35 + Math.abs(Math.sin(t * 9)) * 0.65;
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s * w, 1);
    g.fillStyle = 'rgba(14,5,40,0.3)';
    g.fill(curveOf('M0 3Q12-9 13 3Q12 10 0 7Z'));
    g.fillStyle = P.lemon;
    g.fill(curveOf('M0 0Q12-12 13 0Q11 6 0 4Z'));
    g.fillStyle = P.orange;
    g.fill(curveOf('M0 3Q9 5 8 11Q3 12 0 6Z'));
    g.restore();
  }
  g.fillStyle = P.plum;
  g.fillRect(-1.2, -4, 2.4, 12);
  g.restore();
}
const paths = new Map<string, Path2D>();
const curveOf = (d: string) => paths.get(d) ?? (paths.set(d, new Path2D(d)), paths.get(d)!);
function bubble(g: G, x: number, y: number) {
  g.save();
  g.fillStyle = 'rgba(220,246,255,0.16)';
  g.strokeStyle = 'rgba(255,255,255,0.75)';
  g.lineWidth = 2.2;
  g.beginPath();
  g.arc(x, y, 44, 0, TAU);
  g.fill();
  g.stroke();
  g.lineWidth = 4;
  g.beginPath();
  g.arc(x, y, 36, -2.6, -2);
  g.stroke();
  g.restore();
}
function snore(g: G, t: number) {
  g.save();
  g.strokeStyle = P.cream;
  g.lineWidth = 2.4;
  g.lineJoin = g.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const k = (t * 0.4 + i * 0.5) % 1, s = 4 + k * 5, x = 34 + k * 14, y = -36 - k * 26;
    g.globalAlpha = Math.sin(k * Math.PI) * 0.85;
    g.beginPath();
    g.moveTo(x - s / 2, y - s / 2);
    g.lineTo(x + s / 2, y - s / 2);
    g.lineTo(x - s / 2, y + s / 2);
    g.lineTo(x + s / 2, y + s / 2);
    g.stroke();
  }
  g.restore();
}
function love(g: G, x: number, since: number) {
  if (since > 2.2) return;
  g.save();
  g.fillStyle = P.pink;
  for (let i = 0; i < 4; i++) {
    const k = clamp((since - i * 0.16) / 1.5, 0, 1);
    if (k <= 0 || k >= 1) continue;
    g.save();
    g.globalAlpha = Math.sin(k * Math.PI);
    g.translate(x + (i - 1.5) * 17 + Math.sin(k * 6 + i) * 5, -66 - k * 40);
    g.scale(0.7, 0.7);
    g.fill(curveOf('M0 9C-13 0-10-9-5-9-2-9 0-6 0-4 0-6 2-9 5-9 10-9 13 0 0 9Z'));
    g.restore();
  }
  g.restore();
}
