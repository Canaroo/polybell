import { clamp, type G, type Palette } from './draw';

/**
 * The reactive background: a sheet of points tied to their neighbours and to
 * their rest positions by springs. Anything loud in the game shoves it.
 */
export class Grid {
  private readonly sp = 30;
  private cols = 0;
  private rows = 0;
  private dx = new Float32Array(0);
  private dy = new Float32Array(0);
  private vx = new Float32Array(0);
  private vy = new Float32Array(0);
  private scroll = 0;
  /** Scroll right-to-left instead of top-to-bottom. */
  side = false;
  private shifted = 0;
  private acc = 0;

  resize(w: number, h: number) {
    const cols = Math.ceil(w / this.sp) + 3;
    const rows = Math.ceil(h / this.sp) + 4;
    if (cols === this.cols && rows === this.rows) return;
    this.cols = cols;
    this.rows = rows;
    const n = cols * rows;
    this.dx = new Float32Array(n);
    this.dy = new Float32Array(n);
    this.vx = new Float32Array(n);
    this.vy = new Float32Array(n);
  }

  update(dt: number, speed: number) {
    this.scroll += speed * dt;
    while (this.scroll >= this.sp) {
      this.scroll -= this.sp;
      this.shifted++;
      const { cols, rows } = this;
      for (const a of [this.dx, this.dy, this.vx, this.vy]) {
        if (this.side) {
          a.copyWithin(0, 1);
          for (let r = 0; r < rows; r++) a[r * cols] = a[r * cols + cols - 1] = a[r * cols + cols - 2] = 0;
          continue;
        }
        a.copyWithin(cols, 0, (rows - 1) * cols);
        a.fill(0, 0, cols);
        a.fill(0, (rows - 1) * cols);
      }
    }
    this.acc = Math.min(this.acc + dt, 0.05);
    while (this.acc >= 1 / 60) {
      this.acc -= 1 / 60;
      this.step();
    }
  }

  /** Where column 0 and row 0 rest. */
  private get left() {
    return -this.sp - (this.side ? this.scroll : 0);
  }
  private get top() {
    return -2 * this.sp + (this.side ? 0 : this.scroll);
  }

  private step() {
    const { cols, rows, dx, dy, vx, vy } = this;
    const LINK = 0.2, HOME = 0.012, DAMP = 0.945;
    for (let r = 1; r < rows - 1; r++) {
      for (let c = 1, i = r * cols + 1; c < cols - 1; c++, i++) {
        vx[i] = (vx[i] + (dx[i - 1] + dx[i + 1] + dx[i - cols] + dx[i + cols] - 4 * dx[i]) * LINK - dx[i] * HOME) * DAMP;
        vy[i] = (vy[i] + (dy[i - 1] + dy[i + 1] + dy[i - cols] + dy[i + cols] - 4 * dy[i]) * LINK - dy[i] * HOME) * DAMP;
      }
    }
    for (let i = 0; i < dx.length; i++) {
      dx[i] = clamp(dx[i] + vx[i], -70, 70);
      dy[i] = clamp(dy[i] + vy[i], -70, 70);
    }
  }

  private each(x: number, y: number, radius: number, fn: (i: number, ox: number, oy: number, fall: number) => void) {
    const { sp, cols, rows } = this;
    const { left, top } = this;
    const c0 = Math.max(1, Math.floor((x - radius - left) / sp)), c1 = Math.min(cols - 2, Math.ceil((x + radius - left) / sp));
    const r0 = Math.max(1, Math.floor((y - radius - top) / sp)), r1 = Math.min(rows - 2, Math.ceil((y + radius - top) / sp));
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const i = r * cols + c;
        const ox = c * sp + left + this.dx[i] - x, oy = r * sp + top + this.dy[i] - y;
        const d = Math.hypot(ox, oy);
        if (d < radius) fn(i, ox / (d + 8), oy / (d + 8), (1 - d / radius) ** 2);
      }
    }
  }

  /** Radial shove: positive force blows outward, negative sucks inward. */
  blast(x: number, y: number, force: number, radius: number) {
    this.each(x, y, radius, (i, ox, oy, f) => {
      this.vx[i] += ox * force * f;
      this.vy[i] += oy * force * f;
    });
  }

  /** Directional shove, for shots and thrusters. */
  push(x: number, y: number, fx: number, fy: number, radius: number) {
    this.each(x, y, radius, (i, _ox, _oy, f) => {
      this.vx[i] += fx * f;
      this.vy[i] += fy * f;
    });
  }

  /** `calm` (0-1) quiets the ripple highlights while bullets need the attention. */
  draw(g: G, p: Palette, calm = 0) {
    const { cols, rows, sp, dx, dy } = this;
    const { left, top } = this, across = this.side ? 0 : this.shifted, along = this.side ? this.shifted : 0;
    const minor = new Path2D(), major = new Path2D(), hot = new Path2D();
    const X = (c: number, i: number) => c * sp + left + dx[i];
    const Y = (r: number, i: number) => r * sp + top + dy[i];
    const HOT = 45;
    for (let r = 0; r < rows; r++) {
      const path = (((r - across) % 4) + 4) % 4 === 0 ? major : minor;
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c, x = X(c, i), y = Y(r, i);
        if (c) path.lineTo(x, y);
        else path.moveTo(x, y);
        if (dx[i] * dx[i] + dy[i] * dy[i] > HOT && c && r) {
          hot.moveTo(X(c - 1, i - 1), Y(r, i - 1));
          hot.lineTo(x, y);
          hot.lineTo(X(c, i - cols), Y(r - 1, i - cols));
        }
      }
    }
    for (let c = 0; c < cols; c++) {
      const path = (c + along) % 4 === 1 ? major : minor;
      for (let r = 0; r < rows; r++) {
        const i = r * cols + c;
        if (r) path.lineTo(X(c, i), Y(r, i));
        else path.moveTo(X(c, i), Y(r, i));
      }
    }
    g.save();
    g.lineJoin = 'round';
    g.strokeStyle = p.grid;
    g.lineWidth = 0.8;
    g.globalAlpha = 0.14;
    g.stroke(minor);
    g.lineWidth = 1.1;
    g.globalAlpha = 0.26;
    g.stroke(major);
    g.strokeStyle = p.hot;
    g.lineWidth = 1.1;
    g.globalAlpha = 0.28 - 0.14 * calm;
    g.stroke(hot);
    g.restore();
  }
}
