import { save, persist } from './storage';

const FIRE = new Set(['Space', 'KeyZ']);
const BOMB = new Set(['KeyX', 'ShiftLeft', 'ShiftRight']);
const DIRS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
};

export interface InputHooks {
  /** Client pixels per world unit, and the canvas's top-left corner. */
  view(): { scale: number; left: number; top: number };
  playing(): boolean;
  onPause(): void;
  onMute(): void;
  onToggle(message: string): void;
}

/** Merges keyboard, touch and mouse into one small set of game controls. */
export class Input {
  /** True once the player has touched the screen: shows touch hints and buttons. */
  touch = matchMedia('(pointer: coarse)').matches;
  /** Active drag, in world units. Null when nothing is held. */
  finger: { x: number; y: number; touch: boolean } | null = null;
  private keys = new Set<string>();
  private dragId = -1;
  private mx = 0;
  private my = 0;
  private bombTaps = 0;
  private shotTap = false;
  private bombHeld = false;
  private flowTap = false;

  constructor(private hooks: InputHooks) {
    addEventListener('keydown', (e) => this.key(e));
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.release());
    addEventListener('pointerdown', (e) => this.down(e));
    addEventListener('pointermove', (e) => this.move(e));
    for (const type of ['pointerup', 'pointercancel'] as const) addEventListener(type, (e) => e.pointerId === this.dragId && this.endDrag());
    addEventListener('contextmenu', (e) => e.preventDefault());
    // iOS ignores user-scalable=no; stop pinch and rubber-band scrolling here.
    addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    addEventListener('gesturestart', (e) => e.preventDefault());
  }

  private key(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
    if (!e.repeat) {
      if (e.code === 'KeyP' || e.code === 'Escape') return this.hooks.onPause();
      if (e.code === 'KeyM') return this.hooks.onMute();
    }
    if (!this.hooks.playing()) return;
    if (e.code in DIRS || FIRE.has(e.code) || BOMB.has(e.code)) {
      e.preventDefault();
      this.keys.add(e.code);
      // Queue the press itself, so a tap shorter than a frame still counts.
      if (!e.repeat && BOMB.has(e.code)) this.bombTaps++;
      if (!e.repeat && FIRE.has(e.code)) this.shotTap = true;
    } else if (e.code === 'KeyV') this.flowTap = true;
    else if (e.code === 'KeyC' && !e.repeat) {
      const on = !(save.autoShot && save.autoBomb);
      save.autoShot = save.autoBomb = on;
      persist();
      this.hooks.onToggle(on ? 'AUTO-FIRE ON' : 'AUTO-FIRE OFF');
    }
  }

  private down(e: PointerEvent) {
    if (e.pointerType === 'touch') this.touch = true;
    if (!this.hooks.playing() || (e.target as Element).closest?.('button')) return;
    if (this.dragId >= 0) {
      if (e.pointerId !== this.dragId) this.bombTaps++; // second finger taps a bomb
      return;
    }
    this.dragId = e.pointerId;
    const v = this.hooks.view();
    this.finger = { x: (e.clientX - v.left) / v.scale, y: (e.clientY - v.top) / v.scale, touch: e.pointerType === 'touch' };
  }
  private move(e: PointerEvent) {
    if (e.pointerId !== this.dragId || !this.finger) return;
    const v = this.hooks.view();
    const x = (e.clientX - v.left) / v.scale, y = (e.clientY - v.top) / v.scale;
    this.mx += x - this.finger.x;
    this.my += y - this.finger.y;
    this.finger.x = x;
    this.finger.y = y;
  }
  private endDrag() {
    this.dragId = -1;
    this.finger = null;
  }

  /** Forget everything held, e.g. when a menu opens. */
  release() {
    this.keys.clear();
    this.endDrag();
    this.mx = this.my = this.bombTaps = 0;
    this.bombHeld = this.shotTap = this.flowTap = false;
  }

  /** The on-screen bomb button: tap for one, hold to keep lobbing. */
  bindBomb(el: HTMLElement) {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.bombTaps++;
      this.bombHeld = true;
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) el.addEventListener(type, () => (this.bombHeld = false));
  }

  bindFlow(el: HTMLElement) {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.flowTap = true;
    });
  }
  /** The Flow State button was pressed and nobody has acted on it yet. */
  get wantsFlow() {
    return this.flowTap;
  }
  /** True once per press. */
  takeFlow() {
    const tap = this.flowTap;
    this.flowTap = false;
    return tap;
  }

  get autoBomb() {
    return save.autoBomb;
  }
  get fire() {
    return save.autoShot || this.shotTap || this.finger !== null || this.held(FIRE);
  }
  get bomb() {
    return this.bombHeld || this.bombTaps > 0 || this.held(BOMB);
  }
  shotFired() {
    this.shotTap = false;
  }
  /** Clears queued taps once a bomb actually leaves the ship. */
  bombFired() {
    this.bombTaps = 0;
  }
  private held(set: Set<string>) {
    for (const k of set) if (this.keys.has(k)) return true;
    return false;
  }
  axis(): [number, number] {
    let x = 0, y = 0;
    for (const k of this.keys) {
      const d = DIRS[k];
      if (d) {
        x += d[0];
        y += d[1];
      }
    }
    x = Math.sign(x);
    y = Math.sign(y);
    return x && y ? [x * Math.SQRT1_2, y * Math.SQRT1_2] : [x, y];
  }
  /** Drag distance since the last call. */
  drag(): [number, number] {
    const d: [number, number] = [this.mx, this.my];
    this.mx = this.my = 0;
    return d;
  }
}
