/**
 * A tiny stroked vector font, so every word in the game is drawn with the same
 * glowing line as the ships. Glyphs live on a 4x6 lattice: each pair of digits
 * is an x,y point and "|" lifts the pen.
 */
const GLYPHS: Record<string, string> = {
  A: '0602204246|0444', B: '003041423303|334445360600', C: '4130100105163645', D: '00304145360600',
  E: '40000646|0333', F: '400006|0333', G: '41301001051636454323', H: '0006|4046|0343',
  I: '1030|2026|1636', J: '4045361605', K: '0006|400346', L: '000646', M: '0600234046', N: '06004640',
  O: '103041453616050110', P: '06003041423303', Q: '103041453616050110|2446', R: '06003041423303|2346',
  S: '413010010213334445361605', T: '0040|2026', U: '000516364540', V: '002640', W: '0006234640',
  X: '0046|4006', Y: '002340|2326', Z: '00400646',
  '0': '103041453616050110', '1': '112026|1636', '2': '01103041420646', '3': '011030414233|1333444536160 5',
  '4': '300444|3036', '5': '400003334445361605', '6': '4130100105163645443303', '7': '00404226',
  '8': '103041423313020110|130405163645443 3', '9': '4313020110304145361605',
  '+': '2125|0343', '-': '1333', '.': '2626', ',': '2516', '!': '2024|2626', ':': '2222|2525', '/': '0640', '%': '0640|0111|3545',
  '?': '01103041422324|2626', "'": '2021', '×': '0145|4105', '>': '103316', '<': '301336', '·': '2323', '&': '4616021030310545',
};

type Pt = [number, number];
const strokes = new Map<string, Pt[][]>();
for (const [ch, src] of Object.entries(GLYPHS)) {
  strokes.set(
    ch,
    src.replace(/ /g, '').split('|').map((s) => {
      const pts: Pt[] = [];
      for (let i = 0; i < s.length; i += 2) pts.push([+s[i], +s[i + 1]]);
      return pts;
    }),
  );
}

const paths = new Map<string, Path2D>();
function glyph(ch: string): Path2D | undefined {
  let p = paths.get(ch);
  if (!p) {
    const st = strokes.get(ch);
    if (!st) return undefined;
    p = new Path2D();
    for (const line of st) {
      p.moveTo(line[0][0], line[0][1]);
      for (const [x, y] of line) p.lineTo(x, y);
    }
    paths.set(ch, p);
  }
  return p;
}

const ADVANCE = 5.9;
export const textWidth = (s: string, size: number) => (s.length * ADVANCE - (ADVANCE - 4)) * (size / 6);

export interface TextStyle {
  align?: 'left' | 'center' | 'right';
  weight?: number;
  /** Behind the letters: a dark contrast edge (default), a neon glow, or nothing. */
  edge?: 'dark' | 'glow' | 'none';
  alpha?: number;
}

/** Draws text with (x, y) as the top of the line; size is the cap height. */
export function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, o: TextStyle = {}) {
  s = s.toUpperCase();
  const k = size / 6;
  const w = textWidth(s, size);
  const x0 = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
  const alpha = g.globalAlpha * (o.alpha ?? 1);
  const weight = o.weight ?? 1.05;
  g.save();
  g.translate(x0, y);
  g.scale(k, k);
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = color;
  for (const ch of s) {
    const p = glyph(ch);
    if (p) {
      if (o.edge !== 'none') {
        const glow = o.edge === 'glow';
        g.strokeStyle = glow ? color : '#140c30';
        g.globalAlpha = alpha * (glow ? 0.2 : 0.62);
        g.lineWidth = weight * 2.6;
        g.stroke(p);
        g.strokeStyle = color;
      }
      g.globalAlpha = alpha;
      g.lineWidth = weight;
      g.stroke(p);
    }
    g.translate(ADVANCE, 0);
  }
  g.restore();
}

/** The same lettering as one path, centred on 0 with its top at 0, for signs in the scenery. */
export function wordPath(s: string, size: number): Path2D {
  const p = new Path2D(), k = size / 6, x0 = -textWidth(s, size) / 2;
  [...s.toUpperCase()].forEach((ch, i) => {
    for (const l of strokes.get(ch) ?? []) l.forEach(([x, y], j) => p[j ? 'lineTo' : 'moveTo'](x0 + (x + i * ADVANCE) * k, y * k));
  });
  return p;
}

/** The same lettering as inline SVG, for buttons and menus. */
export function svgText(s: string): string {
  const up = s.toUpperCase();
  let d = '';
  [...up].forEach((ch, i) => {
    for (const line of strokes.get(ch) ?? []) {
      line.forEach(([x, y], j) => (d += `${j ? 'L' : 'M'}${(x + i * ADVANCE).toFixed(1)} ${y}`));
      if (line.length === 1) d += 'h0';
    }
  });
  const w = up.length * ADVANCE - (ADVANCE - 4);
  return `<svg class="vt" viewBox="-0.7 -0.7 ${(w + 1.4).toFixed(1)} 7.4" style="--w:${((w + 1.4) / 7.4).toFixed(3)}" aria-hidden="true"><path d="${d}"/></svg>`;
}
