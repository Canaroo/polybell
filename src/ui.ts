import { audio } from './audio';
import { COURSE } from './course';
import { BELLS, COLORS, drawBell, fmt } from './entities';
import { drawHeart } from './spirit';
import { svgText } from './font';
import { canBuzz } from './haptics';
import { spot } from './journey';
import { persist, save } from './storage';

type Act = () => void;
const STAR = 'M0-15 4.1-5.7 14.3-4.6 6.7 2.2 8.8 12.1 0 7-8.8 12.1-6.7 2.2-14.3-4.6-4.1-5.7Z';

const TICK = '<svg viewBox="0 0 24 24" class="mark" aria-hidden="true"><path class="on" d="m5 12.500 5 5 9-11"/><path class="off" d="m6.500 6.500 11 11m0-11-11 11"/></svg>';
const still = matchMedia('(prefers-reduced-motion: reduce)');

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
    this.burst.setAttribute('aria-label', 'Flow State');
    this.burst.innerHTML = `<svg viewBox="-20 -20 40 40" class="star" aria-hidden="true"><path d="M0 14C-22-1-17-15-8-15-4-15-1-13 0-9 1-13 4-15 8-15 17-15 22-1 0 14Z"/></svg><span class="key">${svgText('V')}</span><span class="tap">${svgText('TAP')}</span>`;
    this.burst.prepend(Object.assign(document.createElement('i'), { className: 'fill' }));
    root.append(this.menu, this.bomb, this.burst, this.muteBtn, this.pauseBtn);
    this.syncMute();
    // Arrow keys walk through whatever menu is open.
    addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      // On the map the road runs upwards.
      const up = this.menu.classList.contains('map') ? 1 : -1, step = { ArrowDown: -up, ArrowRight: 1, ArrowUp: up, ArrowLeft: -1 }[e.key];
      const stops = [...this.menu.querySelectorAll<HTMLButtonElement>('.stop')], items = stops.includes(document.activeElement as HTMLButtonElement) ? stops : [...this.menu.querySelectorAll('button')];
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
  /** Shows the in-game buttons. The Flow State meter is always there, filling up. */
  hud(playing: boolean, bombButton: boolean, shipBehindBomb: boolean, charge: number, shipBehindBurst: boolean, flowing = false) {
    this.burst.hidden = !playing;
    this.burst.classList.toggle('dim', shipBehindBurst && charge < 1);
    this.burst.classList.toggle('flowing', flowing);
    this.bomb.classList.toggle('dim', shipBehindBomb);
    this.pauseBtn.hidden = !playing;
    this.bomb.hidden = !playing || !bombButton;
    if (charge === this.shown) return;
    const up = charge > this.shown;
    this.shown = charge;
    this.burst.style.setProperty('--full', `${Math.round(charge * 100)}%`);
    this.burst.classList.toggle('ready', charge >= 1 && !flowing);
    this.burst.setAttribute('aria-label', charge >= 1 ? 'Flow State, ready' : `Flow State, ${Math.round(charge * 100)}% full`);
    if (up && playing) this.burst.animate([{ transform: 'scale(1.3) rotate(-5deg)', filter: 'brightness(1.9)' }, { transform: 'scale(0.94) rotate(2deg)', filter: 'brightness(1.2)', offset: 0.55 }, { transform: 'none', filter: 'none' }], { duration: 300, easing: 'ease-out' });
  }
  private shown = -1;
  /** Left edge of the pause button in client pixels, even while it is hidden. */
  pauseEdge() {
    const was = this.pauseBtn.hidden;
    this.pauseBtn.hidden = false;
    const { x } = this.pauseBtn.getBoundingClientRect();
    this.pauseBtn.hidden = was;
    return x;
  }
  /** Centre of the Flow State meter in client pixels, even while it is hidden. */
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
  /** Whatever is open slides off as a loose sheet, so one screen turns into the next. */
  private leave() {
    if (!this.menu.childElementCount || still.matches || this.menu.classList.contains('scene')) return;
    const old = document.createElement('div');
    old.className = `${this.menu.className} leaving`;
    old.inert = true;
    old.append(...this.menu.childNodes);
    this.menu.before(old); // underneath whatever comes next
    setTimeout(() => old.remove(), 230);
    audio.rustle();
  }
  /** Counts a number up in place, ticking as it goes. */
  private count(s: (n: number) => string, to: number, cls: string, wait: number, time: number) {
    const el = this.line(s(to), cls);
    if (still.matches || !to) return el;
    const from = performance.now() + wait;
    let last = '';
    const step = () => {
      const k = Math.min(1, Math.max(0, (performance.now() - from) / time)), now = s(Math.round((to * (1 - (1 - k) ** 2)) / 10) * 10);
      const text = k < 1 ? now : s(to);
      if (text !== last) {
        el.innerHTML = svgText(text);
        if (last) audio.tick();
      }
      last = text;
      if (k < 1) requestAnimationFrame(() => el.isConnected && step());
    };
    step();
    return el;
  }
  private show(cls: string, ...els: HTMLElement[]) {
    this.leave();
    this.menu.className = `menu open ${cls}`;
    // Panels are a stack of loose sheets with everything pasted on the top one.
    const card = Object.assign(document.createElement('div'), { className: 'card' });
    card.append(...els);
    this.menu.replaceChildren(...(cls.startsWith('panel') ? [card] : els));
    this.menu.querySelector<HTMLButtonElement>('.btn.main')?.focus({ preventScroll: true });
  }
  /** `now` skips the slide, for when play carries on underneath. */
  close(now = false) {
    if (!now) this.leave();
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
  private switches(...els: HTMLElement[]) {
    const d = Object.assign(document.createElement('div'), { className: 'switches' });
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
    // A tick or a cross says it as well as the colour does.
    b.insertAdjacentHTML('beforeend', TICK);
    b.setAttribute('role', 'switch');
    const sync = () => {
      b.classList.toggle('lit', get());
      b.setAttribute('aria-checked', String(get()));
    };
    sync();
    return b;
  }

  /** With a game to go back to, that comes first and says where it left off. */
  title(o: { start: Act; resume: { at: string; go: Act } | null; map: Act; scenes: Act; code: Act }) {
    const again = () => this.title(o);
    const more = this.row(this.button('HOW TO PLAY', () => this.help(again), 'small'), this.button('SCREENING ROOM', o.scenes, 'small'), this.button('SAVE CODE', o.code, 'small'));
    more.classList.add('more');
    const maps = save.unlocked > 1 ? [this.button('STAGE MAP', o.map, 'second')] : [];
    this.show(
      'title',
      ...(o.resume ? [this.going(o.resume), this.row(this.button('NEW GAME', o.start, 'second'), ...maps)] : [this.button('PLAY', o.start, 'main'), ...maps]),
      more,
      ...(save.hi ? [this.line(`BEST ${fmt(save.hi)}`, 'gold')] : []),
      this.version(),
    );
  }
  private going({ at, go }: { at: string; go: Act }) {
    const b = this.button('CONTINUE', go, 'main going');
    b.setAttribute('aria-label', `Continue, ${at.toLowerCase()}`);
    b.append(this.line(at, 'tiny'));
    return b;
  }
  /** A question with two answers. */
  ask(o: { title: string; rows?: [string, string][]; lines: string[]; yes: [string, Act]; no: [string, Act] }) {
    const table = document.createElement('div');
    table.className = 'keys';
    for (const [a, b] of o.rows ?? []) table.append(this.line(a, 'dim'), this.line(b, ''));
    this.show('panel ask', this.line(o.title, 'head'), ...(o.rows ? [table] : []), ...o.lines.map((s, i) => this.line(s, i === 1 && !o.rows ? 'gold' : 'dim')), this.row(this.button(o.no[0], o.no[1], 'small'), this.button(o.yes[0], o.yes[1], 'main')));
  }
  /** Taking a game to another device: a link to send, a code to type, and somewhere to type one. */
  code(o: { code: string; link: string; problem: string; load: (code: string) => void; back: Act }) {
    const mine: HTMLElement[] = [];
    if (o.code) {
      const groups = o.code.split('-'), lines: HTMLElement[] = [], told = this.line('OPEN THE LINK ON THE OTHER DEVICE', 'dim');
      const wide = groups.length > 9 ? 4 : 3;
      for (let i = 0; i < groups.length; i += wide) lines.push(this.line(groups.slice(i, i + wide).join('-'), 'gold'));
      const box = Object.assign(document.createElement('div'), { className: 'ticket' });
      box.append(...lines);
      const say = (s: string) => (told.innerHTML = svgText(s)) && told.setAttribute('aria-label', s);
      const copy = (s: string, done: string) => navigator.clipboard.writeText(s).then(() => say(done)).catch(() => say('COPYING IS BLOCKED HERE: TYPE THE CODE'));
      const send = async () => {
        if (!navigator.share || !matchMedia('(pointer: coarse)').matches) return copy(o.link, 'LINK COPIED!');
        await navigator.share({ title: 'My Polybell save', url: o.link }).catch((e: Error) => (e.name === 'AbortError' ? undefined : copy(o.link, 'LINK COPIED!')));
      };
      mine.push(box, this.row(this.button('COPY CODE', () => copy(o.code, 'CODE COPIED!'), 'small'), this.button('SEND LINK', () => void send(), 'main')), told);
    }
    const input = Object.assign(document.createElement('input'), { type: 'text', placeholder: 'CODE OR LINK', autocomplete: 'off', spellcheck: false, className: 'typed' });
    input.setAttribute('autocapitalize', 'characters');
    input.setAttribute('aria-label', 'Save code or link');
    const load = () => (input.value.trim() ? o.load(input.value) : input.focus());
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault(); // or the same press would answer the question that comes next
      load();
    });
    const entry = this.row(input, this.button('LOAD', load, 'small'));
    entry.classList.add('entry');
    this.show('panel code', this.line('SAVE CODE', 'head'), ...mine, this.line(o.problem || 'GOT A CODE? PUT IT IN HERE', o.problem ? 'danger' : 'lead'), entry, this.button('BACK', o.back, 'small'));
  }
  private version = () => this.line(`VERSION ${__APP_VERSION__}`, 'version');

  /** The map itself is drawn on the canvas; over each stop lies a clear button. One tap points the ship at it, the next flies there. */
  map(o: { pick: number; choose: (stage: number) => void; go: Act; back: Act; rush: Act }) {
    let pick = o.pick;
    const stops = COURSE.slice(0, save.unlocked).map(({ name }, i) => {
      const b = document.createElement('button'), won = [0, 1, 2].filter((n) => save.stars[i] & (1 << n)).length, [x, y] = spot(i, 1);
      b.className = 'stop';
      b.style.left = `${x / 6}%`;
      b.style.top = `${y * 100}%`;
      b.setAttribute('aria-label', `Stage ${i + 1}, ${name.toLowerCase()}, ${won} of 3 stars, Crouton ${save.cat & (1 << i) ? 'found' : 'still hiding'}`);
      const choose = () => {
        pick = i;
        stops.forEach((s, n) => s.setAttribute('aria-pressed', String(n === i)));
        o.choose(i);
      };
      let ready = false;
      b.addEventListener('pointerdown', () => (ready = pick === i));
      b.addEventListener('focus', choose);
      b.addEventListener('click', (e) => {
        audio.unlock();
        if (e.detail ? ready : pick === i) {
          audio.ui();
          o.go();
        } else choose();
      });
      b.setAttribute('aria-pressed', String(i === pick));
      return b;
    });
    const row = this.row(this.button('BACK', o.back, 'small'), this.button('FLY!', o.go, 'main'), ...(save.unlocked > 5 ? [this.button('BOSS RUSH', o.rush, 'small')] : []));
    row.classList.add('ways');
    this.show('map', ...stops, row);
    stops[pick].focus({ preventScroll: true });
  }

  /** Every scene seen so far, to watch again. */
  scenes(o: { list: { name: string; place: string; still: HTMLCanvasElement; play: Act }[]; back: Act }) {
    const reels = o.list.map(({ name, place, still: frame, play }) => {
      const b = this.button(name, play, 'small reel');
      b.setAttribute('aria-label', `Watch ${name.toLowerCase()}`);
      const words = document.createElement('span');
      words.append(this.line(name, ''), this.line(place, 'dim'));
      b.replaceChildren(frame, Object.assign(document.createElement('i'), { className: 'tape' }), words);
      return b;
    });
    this.show('panel', this.line('SCREENING ROOM', 'head'), ...reels, this.button('BACK', o.back, 'main'));
  }
  /** While a scene plays there is only a way out of it. */
  scene(skip: Act) {
    this.show('scene', this.button('SKIP', skip, 'small'));
  }
  help(back: Act) {
    const row = () => Object.assign(document.createElement('div'), { className: 'legend' });
    const legend = row(), fixed = row();
    fixed.classList.add('fixed');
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
      ? [['MOVE', 'DRAG ANYWHERE'], ['FLOW STATE', 'TAP THE HEART']]
      : [['MOVE', 'ARROWS, WASD OR MOUSE'], ['FLOW STATE', 'V'], ['PAUSE · MUTE', 'P · M']];
    const table = document.createElement('div');
    table.className = 'keys';
    for (const [a, b] of keys) table.append(this.line(a, 'dim'), this.line(b, ''));
    const heart = document.createElement('canvas');
    heart.width = heart.height = 110;
    const g = heart.getContext('2d')!;
    g.scale(1.7, 1.7);
    g.translate(32, 32);
    drawHeart(g, 0.2);
    const hearts = row();
    hearts.classList.add('hearts');
    hearts.append(heart, this.line('FILLS YOUR FLOW STATE', ''));
    this.show(
      'panel help',
      this.line('HOW TO PLAY', 'head'),
      this.line('DODGE THE RED SHOTS', 'danger lead'),
      this.line('SHOOT CLOUDS FOR BELLS', 'lead'),
      this.line('SHOTS CHANGE A BELL. FLY CLOSE TO LOCK IT.', 'dim'),
      legend,
      fixed,
      this.line('PAST LEVEL 3: OVERDRIVE!', 'gold'),
      hearts,
      table,
      this.button('GOT IT', back, 'main'),
    );
  }

  /** `kept` says where a saved game will pick up again; empty when there is nothing to save. */
  pause(o: { resume: Act; quit: Act; kept: string }) {
    const again = () => this.pause(o);
    this.show(
      'panel paused',
      this.line('PAUSED', 'head'),
      this.button('RESUME', o.resume, 'main'),
      this.switches(
        this.toggle('MUSIC', () => save.music, (v) => (save.music = v)),
        this.toggle('SOUND', () => save.sfx, (v) => (save.sfx = v)),
        this.toggle('AUTO SHOT', () => save.autoShot, (v) => (save.autoShot = v)),
        this.toggle('AUTO BOMB', () => save.autoBomb, (v) => (save.autoBomb = v)),
        ...(canBuzz ? [this.toggle('VIBRATION', () => save.haptics, (v) => (save.haptics = v))] : []),
      ),
      this.row(this.button('HOW TO PLAY', () => this.help(again), 'small'), this.button(o.kept ? 'SAVE & QUIT' : 'QUIT TO TITLE', o.quit, 'small')),
      ...(o.kept ? [this.line(`SAVED AT ${o.kept}`, 'dim')] : []),
      this.version(),
    );
  }

  clear(o: { title: string; rows: [string, string][]; stars?: { points: number; goals: number[]; had: number; checkpoint: boolean }; next: string; go: Act; quit?: Act }) {
    const table = document.createElement('div');
    table.className = 'keys';
    for (const [a, b] of o.rows) table.append(this.line(a, 'dim'), this.line(b, ''));
    this.show('panel', this.line(o.title, 'head'), ...(o.stars ? this.starBar(o.stars) : []), table, this.button(o.next, o.go, 'main'), ...(o.quit ? [this.button('TITLE', o.quit, 'small')] : []));
  }
  /** The stage's points filling a bar, past the marks where each star is won. */
  private starBar({ points, goals, had, checkpoint }: { points: number; goals: number[]; had: number; checkpoint: boolean }) {
    const top = goals[2], won = goals.filter((n) => points >= n).length;
    const bar = document.createElement('div');
    bar.className = 'starbar';
    bar.setAttribute('role', 'img');
    bar.setAttribute('aria-label', `${won} of 3 stars, ${fmt(points)} points`);
    const fill = document.createElement('i'), share = Math.min(1, points / top);
    fill.style.width = `${share * 100}%`;
    bar.append(fill);
    goals.forEach((n, i) => {
      const d = document.createElement('div');
      d.className = points >= n ? 'won' : had & (1 << i) ? 'had' : '';
      d.style.left = `${(n / top) * 100}%`;
      d.innerHTML = `<svg viewBox="-16 -16 32 32" aria-hidden="true"><path d="${STAR}"/></svg>`;
      (d.firstElementChild as SVGElement).style.animationDelay = `${0.35 + (n / top) * 0.9}s`;
      d.append(this.line(fmt(n), 'tiny'));
      bar.append(d);
      if (points >= n) setTimeout(() => bar.isConnected && audio.star(i + 1), 350 + (n / top) * 900);
    });
    const more = won < 3 ? `${fmt(goals[won] - points)} MORE FOR STAR ${won + 1}` : 'ALL 3 STARS!';
    return [this.count((n) => `${fmt(n)} POINTS`, points, 'gold big', 350, 900), bar, this.line(checkpoint && won < 3 ? `${more}. TRY THE WHOLE STAGE` : more, 'dim')];
  }

  over(o: { score: number; best: boolean; stage: string; rush: boolean; checkpoint: boolean; retry: (checkpoint: boolean) => void; quit: Act }) {
    this.show(
      'panel',
      this.line('GAME OVER', 'head'),
      this.count(fmt, o.score, 'gold big', 250, 700),
      ...(o.rush ? [] : [this.line(o.best ? 'NEW BEST SCORE!' : `BEST ${fmt(save.hi)}`, 'dim')]),
      ...(o.checkpoint ? [this.button('RETRY FROM CHECKPOINT', () => o.retry(true), 'main'), this.button(`RESTART ${o.stage}`, () => o.retry(false), 'small')] : [this.button(`RETRY ${o.stage}`, () => o.retry(false), 'main')]),
      this.button('TITLE', o.quit, 'small'),
    );
  }
}
