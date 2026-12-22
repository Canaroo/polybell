import { audio } from './audio';
import { CATALOG, RUSH, drawShip, drawTrail, drawWingman, owns, wingSlot, type Item, type Shelf } from './cosmetics';
import { BELLS, COLORS, drawBell } from './entities';
import { svgText } from './font';
import { canBuzz } from './haptics';
import { persist, save } from './storage';

type Act = () => void;

/** Menus and touch buttons: real DOM elements, lettered with the vector font. */
export class UI {
  readonly bomb: HTMLButtonElement;
  readonly burst: HTMLButtonElement;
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
    this.burst = document.createElement('button');
    this.burst.className = 'bomb burst';
    this.burst.setAttribute('aria-label', 'Star Burst');
    this.burst.innerHTML = `<svg viewBox="-20 -20 40 40" aria-hidden="true"><path d="M0-15 4.1-5.7 14.3-4.6 6.7 2.2 8.8 12.1 0 7-8.8 12.1-6.7 2.2-14.3-4.6-4.1-5.7Z"/></svg>${svgText('BURST')}`;
    root.append(this.menu, this.bomb, this.burst, this.muteBtn, this.pauseBtn);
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
  hud(playing: boolean, touch: boolean, shipBehindBomb: boolean, charged: boolean, shipBehindBurst: boolean) {
    this.burst.hidden = !playing || !touch || !charged;
    this.burst.classList.toggle('dim', shipBehindBurst);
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

  title(o: { start: (stage: number) => void; rush: Act }) {
    const again = () => this.title(o);
    const els: HTMLElement[] = [this.button('PLAY', () => o.start(0), 'main')];
    if (save.unlocked > 1) {
      const row = this.row(this.line('START AT STAGE', 'dim'));
      for (let i = 0; i < save.unlocked; i++) {
        const b = this.button(String(i + 1), () => o.start(i), 'small');
        b.setAttribute('aria-label', `Start at stage ${i + 1}`);
        row.append(b);
      }
      els.push(row);
    }
    const more = this.row(this.button('HANGAR', () => this.hangar(again), 'small'));
    if (owns(RUSH)) more.append(this.button('BOSS RUSH', o.rush, 'small'));
    more.append(this.button('HOW TO PLAY', () => this.help(again), 'small'));
    els.push(more);
    const facts = [save.hi ? `BEST ${save.hi}` : '', save.shards || save.owned.length ? `SHARDS ${save.shards}` : ''].filter(Boolean);
    if (facts.length) els.push(this.line(facts.join(' · '), 'gold'));
    this.show('title', ...els);
  }

  /** The shop: spend Star Shards on looks, wingman styles and Boss Rush. */
  hangar(back: Act, message = 'EARN STAR SHARDS BY PLAYING', focus = '') {
    const wallet = this.line(`${save.shards} STAR SHARDS`, 'gold');
    const cell = (item: Item, on: boolean, paint: (g: CanvasRenderingContext2D) => void, equip: Act) => {
      const mine = owns(item), can = save.shards >= item.cost;
      const b = document.createElement('button');
      b.className = `cell${on ? ' on' : ''}${mine ? '' : can ? ' can' : ' locked'}`;
      b.dataset.id = item.id;
      const status = on ? 'IN USE' : mine ? 'OWNED' : `${item.cost}`;
      b.setAttribute('aria-label', `${item.name}, ${mine ? status.toLowerCase() : `costs ${item.cost} Star Shards`}`);
      const c = document.createElement('canvas');
      c.width = 200;
      c.height = 150;
      const g = c.getContext('2d')!;
      g.scale(2, 2);
      g.translate(50, 37);
      paint(g);
      b.append(c, this.line(item.name, 'tiny'), this.line(status, 'tiny price'));
      b.addEventListener('click', () => {
        audio.unlock();
        if (!mine) {
          if (!can) {
            audio.block();
            return this.hangar(back, `${item.name} NEEDS ${item.cost - save.shards} MORE`, item.id);
          }
          save.shards -= item.cost;
          save.owned.push(item.id);
          audio.life();
        } else audio.ui();
        equip();
        persist();
        this.hangar(back, mine ? `${item.name} SELECTED` : `${item.name} UNLOCKED!`, item.id);
      });
      return b;
    };
    const shelf = (key: Shelf, paint: (g: CanvasRenderingContext2D, id: string) => void) =>
      CATALOG[key].map((item) => cell(item, save[key] === item.id, (g) => paint(g, item.id), () => (save[key] = item.id)));
    const small = (g: CanvasRenderingContext2D, id = save.ship) => {
      g.scale(0.62, 0.62);
      drawShip(g, 0, 0, 0, 0, id);
    };
    const ships = shelf('ship', (g, id) => drawShip(g, 0, 0, 0, 0, id));
    const trails = shelf('trail', (g, id) => {
      g.translate(0, -16);
      g.scale(0.8, 0.8);
      drawTrail(g, Array.from({ length: 22 }, (_, i) => ({ x: Math.sin(i * 0.28) * 7, y: 14 + i * 2.6 })), 1, id);
      small(g);
    });
    const wings = shelf('wing', (g, id) => {
      for (const i of [0, 1]) {
        const [x, y] = wingSlot(i, 0.35, id);
        g.save();
        g.scale(0.62, 0.62);
        g.translate(x, y);
        drawWingman(g);
        g.restore();
      }
      small(g);
    });
    const rush = cell(RUSH, false, (g) => {
      g.translate(0, 2);
      [0, 1, 2].forEach((i) => {
        g.save();
        g.translate((i - 1) * 27, 0);
        g.scale(0.5, 0.5);
        drawBell(g, [4, 0, 3][i], 0);
        g.restore();
      });
    }, () => {});
    this.show(
      'panel hangar',
      this.line('HANGAR', 'head'),
      wallet,
      this.line(message, 'dim'),
      this.line('SHIP', 'tiny shelf'),
      this.row(...ships),
      this.line('TRAIL', 'tiny shelf'),
      this.row(...trails),
      this.line('WINGMEN  ·  TIMED MODE', 'tiny shelf'),
      this.row(...wings, rush),
      this.button('DONE', back, 'main'),
    );
    if (focus) this.menu.querySelector<HTMLButtonElement>(`[data-id="${focus}"]`)?.focus({ preventScroll: true });
  }

  help(back: Act) {
    const row = () => Object.assign(document.createElement('div'), { className: 'legend' });
    const legend = row(), fixed = row();
    BELLS.forEach((b, i) => {
      const c = document.createElement('canvas');
      c.width = c.height = 132;
      const g = c.getContext('2d')!;
      g.scale(2.4, 2.4);
      g.translate(27.5, 29);
      drawBell(g, i, 0);
      const cell = document.createElement('div');
      cell.append(c, this.line(b.effect, 'tiny'));
      (i < COLORS ? legend : fixed).append(cell);
    });
    const touch = matchMedia('(pointer: coarse)').matches;
    const keys: [string, string][] = touch
      ? [['MOVE', 'DRAG ANYWHERE'], ['SHOOT', 'AUTOMATIC'], ['BOMB', 'BUTTON OR 2ND FINGER'], ['STAR BURST', 'BUTTON, WHEN CHARGED']]
      : [['MOVE', 'ARROWS OR WASD'], ['SHOOT', 'SPACE OR Z'], ['BOMB', 'X OR SHIFT'], ['STAR BURST', 'V, WHEN CHARGED'], ['AUTO-FIRE', 'C'], ['PAUSE · MUTE', 'P · M']];
    const table = document.createElement('div');
    table.className = 'keys';
    for (const [a, b] of keys) table.append(this.line(a, 'dim'), this.line(b, ''));
    this.show(
      'panel help',
      this.line('HOW TO PLAY', 'head'),
      this.line('SHOOT CLOUDS TO FREE BELLS.', ''),
      this.line('EACH SHOT CHANGES THE COLOR.', ''),
      this.line('FLY CLOSE TO LOCK IT, THEN CATCH IT.', ''),
      legend,
      this.line('BADGES NEVER CHANGE. GRAB THEM ALL.', ''),
      fixed,
      this.line('BOMBS HIT TARGETS ON THE GROUND.', ''),
      this.line('SKIM BULLETS AND GRAB GEMS TO CHARGE', ''),
      this.line('A SCREEN-CLEARING STAR BURST.', ''),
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
      ...(canBuzz ? [this.toggle('VIBRATION', () => save.haptics, (v) => (save.haptics = v))] : []),
      this.button('HOW TO PLAY', () => this.help(again), 'small'),
      this.button('QUIT TO TITLE', o.quit, 'small'),
    );
  }

  clear(o: { title: string; rows: [string, string][]; next: string; go: Act; quit?: Act }) {
    const table = document.createElement('div');
    table.className = 'keys';
    for (const [a, b] of o.rows) table.append(this.line(a, 'dim'), this.line(b, 'gold'));
    this.show('panel', this.line(o.title, 'head'), table, this.button(o.next, o.go, 'main'), ...(o.quit ? [this.button('TITLE', o.quit, 'small')] : []));
  }

  over(o: { score: number; best: boolean; stage: string; shards: number; rush: boolean; retry: Act; quit: Act }) {
    this.show(
      'panel',
      this.line('GAME OVER', 'head'),
      this.line(String(o.score), 'gold big'),
      ...(o.rush ? [] : [this.line(o.best ? 'NEW BEST SCORE!' : `BEST ${save.hi}`, 'dim')]),
      this.line(`+${o.shards} STAR SHARDS`, 'gold'),
      this.button(`RETRY ${o.stage}`, o.retry, 'main'),
      this.button('TITLE', o.quit, 'small'),
    );
  }
}
