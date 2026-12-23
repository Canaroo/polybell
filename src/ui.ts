import { audio } from './audio';
import { COURSE } from './course';
import { BELLS, COLORS, drawBell, drawCrystal } from './entities';
import { svgText } from './font';
import { canBuzz } from './haptics';
import { persist, save } from './storage';

type Act = () => void;
const STAR = 'M0-15 4.1-5.7 14.3-4.6 6.7 2.2 8.8 12.1 0 7-8.8 12.1-6.7 2.2-14.3-4.6-4.1-5.7Z';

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
    this.burst.innerHTML = `<svg viewBox="-20 -20 40 40" class="star" aria-hidden="true"><path d="M0-15 4.1-5.7 14.3-4.6 6.7 2.2 8.8 12.1 0 7-8.8 12.1-6.7 2.2-14.3-4.6-4.1-5.7Z"/></svg><span class="key">${svgText('V')}</span><span class="tap">${svgText('TAP')}</span>`;
    this.burst.prepend(Object.assign(document.createElement('i'), { className: 'fill' }));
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
  /** Shows the in-game buttons. The Star Burst meter is always there, filling up. */
  hud(playing: boolean, bombButton: boolean, shipBehindBomb: boolean, charge: number, shipBehindBurst: boolean) {
    this.burst.hidden = !playing;
    this.burst.classList.toggle('dim', shipBehindBurst);
    this.bomb.classList.toggle('dim', shipBehindBomb);
    this.pauseBtn.hidden = !playing;
    this.bomb.hidden = !playing || !bombButton;
    if (charge === this.shown) return;
    const up = charge > this.shown;
    this.shown = charge;
    this.burst.style.setProperty('--full', `${Math.round(charge * 100)}%`);
    this.burst.classList.toggle('ready', charge >= 1);
    this.burst.setAttribute('aria-label', charge >= 1 ? 'Star Burst, ready' : `Star Burst, ${Math.round(charge * 100)}% full`);
    if (up && playing) this.burst.animate([{ transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 180, easing: 'ease-out' });
  }
  private shown = -1;
  /** Centre of the Star Burst meter in client pixels, even while it is hidden. */
  meterBox() {
    const was = this.burst.hidden;
    this.burst.hidden = false;
    const r = this.burst.getBoundingClientRect();
    this.burst.hidden = was;
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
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
      const grid = document.createElement('div');
      grid.className = 'stages';
      for (let i = 0; i < save.unlocked; i++) {
        const b = this.button(String(i + 1), () => o.start(i), 'small'), n = this.count(save.stars[i]);
        b.setAttribute('aria-label', `Start at stage ${i + 1}, ${COURSE[i].name.toLowerCase()}, ${n} of 3 stars`);
        b.append(this.pips(save.stars[i]));
        grid.append(b);
      }
      els.push(this.line('START AT STAGE', 'dim'), grid);
    }
    const more = this.row();
    if (save.unlocked > 5) more.append(this.button('BOSS RUSH', o.rush, 'small'));
    more.append(this.button('HOW TO PLAY', () => this.help(again), 'small'));
    els.push(more);
    if (save.hi) els.push(this.line(`BEST ${save.hi}`, 'gold'));
    els.push(this.version());
    this.show(`title${save.unlocked > 5 ? ' tall' : ''}`, ...els);
  }
  private version = () => this.line(`VERSION ${__APP_VERSION__}`, 'version');
  private count = (bits: number) => [0, 1, 2].filter((i) => bits & (1 << i)).length;
  private pips(bits: number) {
    const d = document.createElement('span');
    d.className = 'pips';
    for (const i of [0, 1, 2]) d.innerHTML += `<svg viewBox="-16 -16 32 32" aria-hidden="true" class="${bits & (1 << i) ? 'won' : ''}"><path d="${STAR}"/></svg>`;
    return d;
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
      ? [['MOVE', 'DRAG ANYWHERE'], ['SHOOT AND BOMB', 'AUTOMATIC'], ['STAR BURST', 'TAP THE STAR WHEN FULL']]
      : [['MOVE', 'ARROWS, WASD OR MOUSE'], ['SHOOT AND BOMB', 'AUTOMATIC'], ['STAR BURST', 'V WHEN FULL'], ['AUTO ON OR OFF', 'C'], ['PAUSE · MUTE', 'P · M']];
    const table = document.createElement('div');
    table.className = 'keys';
    for (const [a, b] of keys) table.append(this.line(a, 'dim'), this.line(b, ''));
    const gem = document.createElement('canvas');
    gem.width = gem.height = 110;
    const g = gem.getContext('2d')!;
    g.scale(2.4, 2.4);
    g.translate(23, 23);
    drawCrystal(g);
    const gems = row();
    gems.classList.add('gems');
    gems.append(gem, this.line('GEMS FILL YOUR STAR BURST', ''));
    this.show(
      'panel help',
      this.line('HOW TO PLAY', 'head'),
      this.line('ROUND RED SHOTS HURT. DODGE THEM.', 'danger'),
      this.line('SHOOT CLOUDS TO FREE A BELL. EACH SHOT', ''),
      this.line('CHANGES ITS POWER. FLY CLOSE TO LOCK IT.', ''),
      legend,
      this.line('BADGES ARE UPGRADES FOR THE WHOLE RUN', ''),
      fixed,
      gems,
      table,
      this.button('GOT IT', back, 'main'),
    );
  }

  pause(o: { resume: Act; quit: Act }) {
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
        this.toggle('AUTO SHOT', () => save.autoShot, (v) => (save.autoShot = v)),
        this.toggle('AUTO BOMB', () => save.autoBomb, (v) => (save.autoBomb = v)),
      ),
      ...(canBuzz ? [this.toggle('VIBRATION', () => save.haptics, (v) => (save.haptics = v))] : []),
      this.button('HOW TO PLAY', () => this.help(again), 'small'),
      this.button('QUIT TO TITLE', o.quit, 'small'),
      this.version(),
    );
  }

  clear(o: { title: string; rows: [string, string][]; stars?: { name: string; won: boolean; had: boolean }[]; next: string; go: Act; quit?: Act }) {
    const table = document.createElement('div');
    table.className = 'keys';
    for (const [a, b] of o.rows) table.append(this.line(a, 'dim'), this.line(b, 'gold'));
    const stars = document.createElement('div');
    stars.className = 'stars';
    for (const s of o.stars ?? []) {
      const d = document.createElement('div');
      d.className = s.won ? 'won' : s.had ? 'had' : '';
      d.setAttribute('role', 'img');
      d.setAttribute('aria-label', `${s.name.toLowerCase()}: ${s.won ? 'star won' : s.had ? 'won before' : 'not yet'}`);
      d.innerHTML = `<svg viewBox="-16 -16 32 32" aria-hidden="true"><path d="${STAR}"/></svg>`;
      d.append(this.line(s.name, 'tiny'));
      stars.append(d);
    }
    this.show('panel', this.line(o.title, 'head'), ...(o.stars ? [stars] : []), table, this.button(o.next, o.go, 'main'), ...(o.quit ? [this.button('TITLE', o.quit, 'small')] : []));
  }

  over(o: { score: number; best: boolean; stage: string; rush: boolean; retry: Act; quit: Act }) {
    this.show(
      'panel',
      this.line('GAME OVER', 'head'),
      this.line(String(o.score), 'gold big'),
      ...(o.rush ? [] : [this.line(o.best ? 'NEW BEST SCORE!' : `BEST ${save.hi}`, 'dim')]),
      this.button(`RETRY ${o.stage}`, o.retry, 'main'),
      this.button('TITLE', o.quit, 'small'),
    );
  }
}
