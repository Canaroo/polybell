import { save } from './storage';

/** Everything you hear is synthesised here: no samples, no downloads. */
type Wave = OscillatorType;
export type Track = 'title' | 'stage0' | 'stage1' | 'stage2' | 'bay' | 'carnival' | 'reef' | 'garden' | 'frost' | 'arcade' | 'finale' | 'boss' | null;

interface Song {
  bpm: number;
  /** MIDI note of scale degree 0. */
  key: number;
  /** One diatonic triad root (scale degree) per bar. */
  chords: number[];
  /** Per bar, 16 steps of scale degrees 0-9 then a-e; "." rests. */
  lead: string[];
  bass: string;
  kick: string;
  snare: string;
  hat: string;
  soft?: boolean;
}

const SCALE = [0, 2, 4, 5, 7, 9, 11];
const SONGS: Record<Exclude<Track, null>, Song> = {
  title: {
    bpm: 104, key: 60, soft: true, chords: [0, 4, 5, 3, 0, 4, 3, 4],
    lead: ['4.....7.9.......', '8.....6.4.......', '5.....7.9...b...', 'a...9...7.......', '4.....7.9...7...', '8...9...8...6...', '5...7...a...9...', '8.......6.......'],
    bass: '0.......7.......', kick: '................', snare: '................', hat: '................',
  },
  stage0: {
    bpm: 134, key: 60, chords: [0, 4, 5, 3, 0, 4, 3, 4],
    lead: ['4..4..7.9...7...', '8..8..6.4.......', '5..5..7.9...b...', 'a..9..7.5.......', '4..4..7.9...7...', '8.9.8.6.4...6...', '5.7.a.9.7.5.7...', '8...6...8.......'],
    bass: '0..07.0.0..07.7.', kick: 'x.......x.....x.', snare: '....x.......x...', hat: '..x...x...x...xx',
  },
  stage1: {
    bpm: 144, key: 55, chords: [5, 3, 0, 4, 5, 3, 4, 4],
    lead: ['9...9.8.7.8.9...', 'a...9.7.5.......', '7...7.8.9.b.9...', '8.9.8.6.8.......', 'c...c.b.9.7.9...', 'a.c.a.9.7.......', '8.9.a.9.8.6.8...', 'b...8...6.8.b...'],
    bass: '0.7.0.7.0.7.0.77', kick: 'x...x...x...x...', snare: '....x.......x..x', hat: '..x...x...x...x.',
  },
  stage2: {
    bpm: 154, key: 57, chords: [3, 4, 2, 5, 3, 4, 0, 0],
    lead: ['a.a..9.7..5.7...', 'b.b..a.8..6.8...', '9.9..8.6..4.6...', 'c..b..9.7.......', 'a.a..9.7..a.c...', 'b.b..a.b..d.b...', 'e...b.9.7.9.b...', 'e.......7.7.7...'],
    bass: '00.70.0700.70.07', kick: 'x...x...x...x.x.', snare: '....x.......x.x.', hat: 'x.xxx.xxx.xxx.xx',
  },
  bay: {
    bpm: 126, key: 62, chords: [0, 3, 0, 4, 5, 3, 4, 0],
    lead: ['4...2.4.7...4...', '5...7.9.a.9.7...', '4...2.4.7.9.7...', '8...6...4.......', '9...9.7.5...7...', 'a.9.7...5.7.9...', '8.7.6...8...b...', '7.......4...7...'],
    bass: '0...7.0.0...7.7.', kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
  },
  carnival: {
    bpm: 148, key: 57, chords: [5, 2, 3, 0, 5, 2, 4, 4],
    lead: ['9..b..c..b..9...', '8..9..b..9..6...', 'a..9..7..5..7...', '7..9..b..9..7...', '9..b..c..e..c...', 'b..9..8..9..b...', 'b..a..8..6..8...', '8.9.a.b.c.b.a.8.'],
    bass: '0..7..0..7..0.7.', kick: 'x..x..x..x..x...', snare: '......x.....x...', hat: '..x..x..x..x..x.',
  },
  reef: {
    bpm: 122, key: 58, chords: [0, 5, 3, 4, 0, 5, 1, 4],
    lead: ['7..9..7.4.2.4...', '5..7..9.c...9...', 'a..9..7.5...7...', '8...6...4...6...', '7..9..b.9.7.9...', 'c..b..9.7...5...', '8..a..8.6.8.a...', 'b...8...6.4.6...'],
    bass: '0..0..7.0..0..7.', kick: 'x..x....x..x....', snare: '....x.......x.x.', hat: 'x.x.x.xxx.x.x.xx',
  },
  garden: {
    bpm: 140, key: 62, chords: [0, 1, 4, 0, 3, 1, 4, 4],
    lead: ['4.6.7...9.7.4...', '5.7.8...a.8.5...', '8.6.4.6.8...b...', '9...7...4...7...', 'a.a.9.7.5...7...', '8.8.7.5.3...5...', '6.8.b.a.8.6.8...', 'b.a.8.6.4.6.8...'],
    bass: '0...7...0...7.7.', kick: 'x...x...x...x...', snare: '..x...x...x...x.', hat: '..x...x...x...x.',
  },
  frost: {
    bpm: 132, key: 64, chords: [3, 0, 4, 5, 3, 0, 1, 4],
    lead: ['c...a...9.7.9...', '7...9...b...9...', '8.a.b...8...6...', '9.......7.9.b...', 'c...a...c.e.c...', 'b...9...7...4...', '5.7.8.a.c.a.8...', 'b.......8.......'],
    bass: '0..7..0.7..0..7.', kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx',
  },
  arcade: {
    bpm: 158, key: 52, chords: [5, 5, 3, 4, 5, 5, 1, 2],
    lead: ['9.c.e.c.9.c.e.c.', '9.b.c.b.9...7...', 'a.c.a.7.a.c.a.7.', 'b.8.b.d.b...8...', '9.c.e.c.9.c.e.c.', 'c.b.9.b.c...e...', 'a.8.5.8.a.8.5.8.', 'b.9.6.9.b.b.b...'],
    bass: '00770077007700.7', kick: 'x...x...x...x...', snare: '....x..x....x..x', hat: 'xxx.xxx.xxx.xxx.',
  },
  finale: {
    bpm: 150, key: 57, chords: [5, 3, 0, 4, 5, 3, 1, 2],
    lead: ['c.b.c.e.c...9...', 'a.9.a.c.a...7...', '9.8.9.b.9...7...', 'b.a.b.d.b...8...', 'e...c...b.c.b.9.', 'c...a...9.a.9.7.', '8.a.c.a.8.5.8.a.', 'b.9.6.9.b.d.b...'],
    bass: '0.7.7.0.7.7.0.7.', kick: 'x.....x.....x...', snare: '..x.x...x.x...x.', hat: 'x.x.x.x.x.x.x.xx',
  },
  boss: {
    bpm: 162, key: 53, chords: [5, 5, 3, 4, 5, 5, 3, 2],
    lead: ['5.55.5.7.5.4.5..', '9.99.9.b.9.8.9..', 'a.a.9.a.7...5...', '8.8.6.8.b...8...', '5.55.5.7.5.4.5..', 'c.cc.b.9.b.c....', 'a...9...7...5...', '6.6.8.6.4.6.8.b.'],
    bass: '0000700000007070', kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx',
  },
};

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const degree = (key: number, d: number) => key + SCALE[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
/** Pentatonic ladder: juggling a bell climbs it. */
const LADDER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];

class Synth {
  private ctx: AudioContext | null = null;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  private noise!: AudioBuffer;
  private last = new Map<string, number>();
  private track: Track = null;
  private step = 0;
  private nextAt = 0;
  private ducked = false;

  /** Must first be called from a user gesture, or browsers keep it silent. */
  unlock() {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      const ctx = (this.ctx = new Ctor());
      const squash = ctx.createDynamicsCompressor();
      squash.threshold.value = -16;
      squash.ratio.value = 5;
      squash.connect(ctx.destination);
      this.sfxBus = ctx.createGain();
      this.musicBus = ctx.createGain();
      this.sfxBus.connect(squash);
      this.musicBus.connect(squash);
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.applyVolumes();
    }
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
  }
  suspend() {
    void this.ctx?.suspend().catch(() => {});
  }
  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.sfxBus.gain.setTargetAtTime(save.sfx ? 1 : 0, t, 0.02);
    this.musicBus.gain.setTargetAtTime(save.music ? (this.ducked ? 0.22 : 0.72) : 0, t, 0.05);
  }
  duck(on: boolean) {
    this.ducked = on;
    this.applyVolumes();
  }

  // --- voices ---------------------------------------------------------------
  private env(bus: AudioNode, at: number, vol: number, dur: number, attack = 0.004): GainNode {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(dur, attack + 0.01));
    g.connect(bus);
    return g;
  }
  private tone(bus: AudioNode, type: Wave, f0: number, f1: number, dur: number, vol: number, at: number) {
    const o = this.ctx!.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, at);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
    o.connect(this.env(bus, at, vol, dur));
    o.start(at);
    o.stop(at + dur + 0.02);
  }
  private hiss(bus: AudioNode, kind: BiquadFilterType, f0: number, f1: number, dur: number, vol: number, at: number) {
    const s = this.ctx!.createBufferSource();
    s.buffer = this.noise;
    const f = this.ctx!.createBiquadFilter();
    f.type = kind;
    f.frequency.setValueAtTime(f0, at);
    f.frequency.exponentialRampToValueAtTime(f1, at + dur);
    s.connect(f).connect(this.env(bus, at, vol, dur, 0.002));
    s.start(at, Math.random() * 0.5);
    s.stop(at + dur + 0.02);
  }
  /** Two-operator FM chime. */
  private chime(bus: AudioNode, f: number, dur: number, vol: number, at: number, ratio = 3.5, index = 2.4) {
    const ctx = this.ctx!;
    const car = ctx.createOscillator(), mod = ctx.createOscillator(), depth = ctx.createGain();
    car.frequency.value = f;
    mod.frequency.value = f * ratio;
    depth.gain.setValueAtTime(f * index, at);
    depth.gain.exponentialRampToValueAtTime(f * 0.02, at + dur * 0.6);
    mod.connect(depth).connect(car.frequency);
    car.connect(this.env(bus, at, vol, dur, 0.002));
    car.start(at);
    mod.start(at);
    car.stop(at + dur + 0.02);
    mod.stop(at + dur + 0.02);
  }
  /** Runs a sound now, unless muted or the same sound just played. */
  private play(name: string, gap: number, fn: (t: number, bus: GainNode) => void) {
    if (!this.ctx || !save.sfx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    if (t - (this.last.get(name) ?? -9) < gap) return;
    this.last.set(name, t);
    fn(t, this.sfxBus);
  }

  // --- effects --------------------------------------------------------------
  shot() { this.play('shot', 0.07, (t, b) => { this.tone(b, 'square', 1250, 480, 0.07, 0.035, t); this.tone(b, 'sine', 900, 1500, 0.05, 0.05, t); }); }
  lob() { this.play('lob', 0.1, (t, b) => this.tone(b, 'triangle', 760, 190, 0.32, 0.12, t)); }
  bomb() { this.play('bomb', 0.05, (t, b) => { this.tone(b, 'sine', 180, 45, 0.24, 0.32, t); this.hiss(b, 'lowpass', 1800, 200, 0.2, 0.18, t); }); }
  juggle(n: number) {
    this.play('juggle', 0.03, (t, b) => {
      const f = hz(76 + LADDER[Math.min(n, LADDER.length - 1)]);
      this.chime(b, f, 0.6, 0.2, t);
      this.chime(b, f * 2, 0.3, 0.05, t + 0.03);
    });
  }
  pickup(color: number) {
    this.play('pickup', 0.05, (t, b) => [0, 4, 7, 12].forEach((s, i) => this.chime(b, hz(72 + color * 2 + s), 0.45, 0.15, t + i * 0.055, 2, 1.6)));
  }
  drop() { this.play('drop', 0.2, (t, b) => { this.chime(b, 520, 0.3, 0.08, t); this.chime(b, 390, 0.4, 0.08, t + 0.1); }); }
  cloud() { this.play('cloud', 0.05, (t, b) => { this.hiss(b, 'bandpass', 900, 2600, 0.16, 0.16, t); this.tone(b, 'sine', 420, 920, 0.14, 0.13, t); }); }
  /** Glassy geometric shatter; bigger targets ring lower and longer. */
  shatter(size: number) {
    this.play('shatter', 0.03, (t, b) => {
      this.hiss(b, 'highpass', 5200, 1400, 0.1 + size * 0.05, 0.1 + size * 0.02, t);
      const base = 1500 / (1 + size * 0.35);
      for (let i = 0; i < 3; i++) this.tone(b, 'triangle', base * (1 + Math.random() * 0.9), base * 0.4, 0.09 + size * 0.03, 0.07, t + i * 0.018);
    });
  }
  /** A gem landing in the meter: the note climbs as the meter fills. */
  gem(full: number) { this.play('gem', 0.04, (t, b) => this.chime(b, hz(79 + LADDER[Math.round(full * 12)]), 0.22, 0.08, t, 2, 0.8)); }
  starBurst() {
    this.play('burst', 0.3, (t, b) => {
      this.tone(b, 'sine', 90, 30, 0.9, 0.36, t);
      this.hiss(b, 'bandpass', 500, 7000, 0.6, 0.24, t);
      [0, 4, 7, 11, 14, 19].forEach((s, i) => this.chime(b, hz(74 + s), 0.7, 0.12, t + i * 0.035, 2, 1.8));
    });
  }
  /** A bell's colour clicking into place. */
  lock() { this.play('lock', 0.1, (t, b) => { this.tone(b, 'triangle', 1050, 1050, 0.05, 0.14, t); this.tone(b, 'triangle', 1570, 1570, 0.08, 0.14, t + 0.05); }); }
  tink() { this.play('tink', 0.05, (t, b) => this.tone(b, 'triangle', 2100, 1700, 0.04, 0.035, t)); }
  block() { this.play('block', 0.07, (t, b) => this.chime(b, 1900, 0.08, 0.05, t, 1.41, 1)); }
  shield() { this.play('shield', 0.05, (t, b) => { this.tone(b, 'sawtooth', 300, 900, 0.16, 0.08, t); this.chime(b, 660, 0.5, 0.18, t, 1.5, 3); }); }
  hurt() { this.play('hurt', 0.1, (t, b) => { this.tone(b, 'square', 660, 70, 0.5, 0.14, t); this.hiss(b, 'lowpass', 4000, 150, 0.5, 0.3, t); }); }
  life() { this.play('life', 0.1, (t, b) => [0, 4, 7, 12, 16, 19].forEach((s, i) => this.chime(b, hz(72 + s), 0.5, 0.16, t + i * 0.07, 2, 1.4))); }
  ui() { this.play('ui', 0.04, (t, b) => this.chime(b, 990, 0.2, 0.12, t, 2, 1)); }
  tick() { this.play('tick', 0.05, (t, b) => this.tone(b, 'square', 1500, 1200, 0.025, 0.035, t)); }
  warn() { this.play('warn', 0.3, (t, b) => [0, 0.36, 0.72].forEach((d) => { this.tone(b, 'square', 440, 660, 0.24, 0.07, t + d); this.tone(b, 'sine', 220, 330, 0.24, 0.16, t + d); })); }
  charge() { this.play('charge', 0.2, (t, b) => this.tone(b, 'sine', 300, 1500, 0.9, 0.06, t)); }
  laser() { this.play('laser', 0.1, (t, b) => { this.tone(b, 'sawtooth', 190, 95, 0.6, 0.1, t); this.hiss(b, 'bandpass', 2600, 700, 0.5, 0.12, t); }); }
  bossDown() {
    this.play('bossDown', 0.5, (t, b) => {
      this.tone(b, 'sine', 130, 28, 1.5, 0.4, t);
      this.hiss(b, 'lowpass', 6000, 90, 1.6, 0.36, t);
      for (let i = 0; i < 14; i++) this.chime(b, hz(96 - i * 2 + ((i * 5) % 7)), 0.5, 0.09, t + 0.1 + i * 0.07);
    });
  }
  fanfare() { this.play('fanfare', 0.5, (t, b) => ([[0, 0], [4, 0.12], [7, 0.24], [12, 0.36], [11, 0.6], [12, 0.72], [16, 0.84]] as const).forEach(([s, d]) => { this.chime(b, hz(67 + s), 0.7, 0.16, t + d, 2, 1.5); this.tone(b, 'triangle', hz(55 + s), hz(55 + s), 0.3, 0.1, t + d); })); }
  over() { this.play('over', 0.5, (t, b) => [12, 9, 5, 4, 0].forEach((s, i) => this.chime(b, hz(60 + s), 0.9, 0.15, t + i * 0.2, 2, 1.2))); }

  // --- music ----------------------------------------------------------------
  music(track: Track) {
    if (track === this.track) return;
    this.track = track;
    this.step = 0;
    this.nextAt = 0;
  }
  /** Called every frame: queues any notes that fall due in the next moment. */
  tickMusic() {
    const ctx = this.ctx;
    if (!ctx || !this.track || !save.music || ctx.state !== 'running') return;
    const song = SONGS[this.track];
    const len = 60 / song.bpm / 4;
    // First note, or we fell behind (tab was asleep): restart the clock cleanly.
    if (this.nextAt < ctx.currentTime) this.nextAt = ctx.currentTime + 0.05;
    while (this.nextAt < ctx.currentTime + 0.18) {
      this.playStep(song, this.step, this.nextAt, len);
      this.step = (this.step + 1) % (song.chords.length * 16);
      this.nextAt += len;
    }
  }
  private playStep(s: Song, step: number, t: number, len: number) {
    const bar = step >> 4, i = step & 15, b = this.musicBus, root = s.chords[bar];
    const n = s.lead[bar][i];
    if (n !== '.') {
      const f = hz(degree(s.key + 12, parseInt(n, 16)));
      if (s.soft) this.chime(b, f, 1.1, 0.16, t, 4, 1.1);
      else {
        this.chime(b, f, len * 3.4, 0.17, t, 2, 1.3);
        this.tone(b, 'square', f, f, len * 1.8, 0.04, t);
      }
    }
    const bassNote = s.bass[i];
    if (bassNote !== '.') {
      const f = hz(degree(s.key - 24, root) + (bassNote === '7' ? 12 : 0));
      this.tone(b, 'triangle', f, f, s.soft ? len * 7 : len * 1.7, 0.26, t);
    }
    if (!s.soft || i % 2 === 0) {
      const arp = [0, 2, 4, 7, 4, 2, 9, 4][(s.soft ? i >> 1 : i) % 8];
      const f = hz(degree(s.key + (s.soft ? 0 : 12), root + arp));
      this.tone(b, s.soft ? 'sine' : 'triangle', f, f, len * (s.soft ? 2.5 : 1), s.soft ? 0.06 : 0.05, t);
    }
    if (s.kick[i] === 'x') this.tone(b, 'sine', 150, 42, 0.14, 0.42, t);
    if (s.snare[i] === 'x') { this.hiss(b, 'highpass', 1500, 2400, 0.11, 0.15, t); this.tone(b, 'triangle', 240, 140, 0.07, 0.12, t); }
    if (s.hat[i] === 'x') this.hiss(b, 'highpass', 7500, 9000, 0.035, 0.06, t);
  }
}

export const audio = new Synth();
