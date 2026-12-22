import { audio } from './audio';
import { BELLS, drawBell } from './entities';
import { svgText } from './font';
import { persist, save } from './storage';

type Act = () => void;

/** Menus and touch buttons: real DOM elements, lettered with the vector font. */
export class UI {
  readonly bomb: HTMLButtonElement;
  private readonly menu: HTMLDivElement;
  private readonly pauseBtn: HTMLButtonElement;
  private readonly muteBtn: HTMLButtonElement;

  constructor(root: HTMLElement, onPause: Act, onMute: Act) {
    this.menu = document.createElement('div');
    this.menu.className = 'menu';
    this.pauseBtn = this.icon('pause', 'Pause', onPause);
    this.muteBtn = this.icon('mute', 'Mute', onMute);
    this.bomb = document.createElement('button');
    this.bomb.className = 'bomb';
    this.bomb.setAttribute('aria-label', 'Drop bomb');
    this.bomb.innerHTML = `<svg viewBox="-20 -20 40 40" aria-hidden="true"><path d="M0-14 13.3-4.3 8.2 11.3-8.2 11.3-13.3-4.3Z"/><path d="M0-6 5.7-1.9 3.5 4.9-3.5 4.9-5.7-1.9Z"/></svg>${svgText('BOMB')}`;
    root.append(this.menu, this.bomb, this.muteBtn, this.pauseBtn);
    this.syncMute();
    // Arrow keys walk through whatever menu is open.
    addEventListener('keydown', (e) => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      const items = [...this.menu.querySelectorAll('button')];
      if (!step || !items.length) return;
      e.preventDefault();
      const at = items.indexOf(document.activeElement as HTMLButtonElement);
      items[at < 0 ? 0 : (at + step + items.length) % items.length].focus();
    });
  }

  private icon(cls: string, label: string, act: Act) {
    const b = document.createElement('button');
    b.className = `icon ${cls}`;
    b.setAttribute('aria-label', label);
    b.innerHTML =
      cls === 'pause'
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5l4.5 4v-13l-4.5 4Z"/><path class="on" d="M15.5 9q2 3 0 6M18 6.5q4 5.5 0 11"/><path class="off" d="m16 9.5 5 5m0-5-5 5"/></svg>';
    b.addEventListener('click', () => {
      act();
      b.blur(); // so Space keeps firing instead of pressing this again
    });
    return b;
  }
  syncMute() {
    const muted = !save.music && !save.sfx;
    this.muteBtn.classList.toggle('muted', muted);
    this.muteBtn.setAttribute('aria-pressed', String(muted));
  }
  /** Shows the in-game buttons that make sense right now. */
  hud(playing: boolean, touch: boolean, shipBehindBomb: boolean) {
    this.bomb.classList.toggle('dim', shipBehindBomb);
    this.pauseBtn.hidden = !playing;
    this.bomb.hidden = !playing || !touch;
  }

  private button(label: string, act: Act, cls = '') {
    const b = document.createElement('button');
    b.className = `btn ${cls}`;
    b.setAttribute('aria-label', label);
    b.innerHTML = svgText(label);
    b.addEventListener('click', () => {
      audio.unlock();
      audio.ui();
      act();
    });
    return b;
  }
  private line(s: string, cls: string) {
    const d = document.createElement('div');
    d.className = `line ${cls}`;
    d.setAttribute('role', 'text');
    d.setAttribute('aria-label', s);
    d.innerHTML = svgText(s);
    return d;
  }
  private show(cls: string, ...els: HTMLElement[]) {
    this.menu.className = `menu open ${cls}`;
    this.menu.replaceChildren(...els);
    this.menu.querySelector<HTMLButtonElement>('.btn.main')?.focus({ preventScroll: true });
  }
  close() {
    this.menu.className = 'menu';
    this.menu.replaceChildren();
    (document.activeElement as HTMLElement | null)?.blur?.();
  }
  private row(...els: HTMLElement[]) {
    const d = document.createElement('div');
    d.className = 'row';
    d.append(...els);
    return d;
  }
  private toggle(label: string, get: () => boolean, set: (v: boolean) => void) {
    const b = this.button(label, () => {
      set(!get());
      persist();
      audio.applyVolumes();
      this.syncMute();
      sync();
    }, 'small toggle');
    const sync = () => {
      b.classList.toggle('lit', get());
      b.setAttribute('aria-pressed', String(get()));
    };
    sync();
    return b;
  }

  title(start: (stage: number) => void) {
    const els = [this.button('PLAY', () => start(0), 'main')];
    if (save.unlocked > 1) {
      const row = this.row(this.line('START AT STAGE', 'dim'));
      for (let i = 0; i < save.unlocked; i++) {
        const b = this.button(String(i + 1), () => start(i), 'small');
        b.setAttribute('aria-label', `Start at stage ${i + 1}`);
        row.append(b);
      }
      els.push(row as unknown as HTMLButtonElement);
    }
    els.push(this.button('HOW TO PLAY', () => this.help(() => this.title(start)), 'small'));
    if (save.hi) els.push(this.line(`BEST ${save.hi}`, 'gold') as unknown as HTMLButtonElement);
    this.show('title', ...els);
  }

  help(back: Act) {
    const legend = document.createElement('div');
    legend.className = 'legend';
    BELLS.forEach((b, i) => {
      const c = document.createElement('canvas');
      c.width = c.height = 132;
      const g = c.getContext('2d')!;
      g.scale(2.4, 2.4);
      g.translate(27.5, 29);
      drawBell(g, i, 0);
      const cell = document.createElement('div');
      cell.append(c, this.line(b.effect, 'tiny'));
      legend.append(cell);
    });
    const touch = matchMedia('(pointer: coarse)').matches;
    const keys: [string, string][] = touch
      ? [['MOVE', 'DRAG ANYWHERE'], ['SHOOT', 'AUTOMATIC'], ['BOMB', 'BUTTON OR 2ND FINGER']]
      : [['MOVE', 'ARROWS OR WASD'], ['SHOOT', 'SPACE OR Z'], ['BOMB', 'X OR SHIFT'], ['AUTO-FIRE', 'C'], ['PAUSE · MUTE', 'P · M']];
    const table = document.createElement('div');
    table.className = 'keys';
    for (const [a, b] of keys) table.append(this.line(a, 'dim'), this.line(b, ''));
    this.show(
      'panel help',
      this.line('HOW TO PLAY', 'head'),
      this.line('SHOOT CLOUDS TO FREE BELLS.', ''),
      this.line('EACH SHOT CHANGES THE COLOR.', ''),
      this.line('CATCH THE ONE YOU WANT.', ''),
      legend,
      this.line('BOMBS HIT TARGETS ON THE GROUND.', ''),
      table,
      this.button('GOT IT', back, 'main'),
    );
  }

  pause(o: { resume: Act; quit: Act; auto: () => boolean }) {
    const again = () => this.pause(o);
    this.show(
      'panel',
      this.line('PAUSED', 'head'),
      this.button('RESUME', o.resume, 'main'),
      this.row(
        this.toggle('MUSIC', () => save.music, (v) => (save.music = v)),
        this.toggle('SOUND', () => save.sfx, (v) => (save.sfx = v)),
      ),
      this.row(
        this.toggle('AUTO SHOT', o.auto, (v) => (save.autoShot = v)),
        this.toggle('AUTO BOMB', () => save.autoBomb, (v) => (save.autoBomb = v)),
      ),
      this.button('HOW TO PLAY', () => this.help(again), 'small'),
      this.button('QUIT TO TITLE', o.quit, 'small'),
    );
  }

  clear(o: { title: string; rows: [string, string][]; next: string; go: Act }) {
    const table = document.createElement('div');
    table.className = 'keys';
    for (const [a, b] of o.rows) table.append(this.line(a, 'dim'), this.line(b, 'gold'));
    this.show('panel', this.line(o.title, 'head'), table, this.button(o.next, o.go, 'main'));
  }

  over(o: { score: number; best: boolean; stage: string; retry: Act; quit: Act }) {
    this.show(
      'panel',
      this.line('GAME OVER', 'head'),
      this.line(String(o.score), 'gold big'),
      this.line(o.best ? 'NEW BEST SCORE!' : `BEST ${save.hi}`, 'dim'),
      this.button(`RETRY ${o.stage}`, o.retry, 'main'),
      this.button('TITLE', o.quit, 'small'),
    );
  }
}
