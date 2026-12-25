import { BANDS, unpack, type Band, type Drum, type Note, type Voice } from './bands';
import { LEVELS, SOLOS, type Solo } from './instruments';
import { save } from './storage';

/** Everything you hear is synthesised here: no samples, no downloads. */
type Wave = OscillatorType;
export type Track = 'title' | 'stage0' | 'stage1' | 'stage2' | 'paso' | 'nyc' | 'detroit' | 'la' | 'intro' | 'bay' | 'carnival' | 'reef' | 'garden' | 'frost' | 'arcade' | 'alert' | 'finale'
  | 'diner' | 'cartridge' | 'gallery' | 'festival' | 'holiday' | 'library' | 'boss' | null;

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
  /** Sleigh bells instead of hi-hats. */
  tamb?: boolean;
}

const SCALE = [0, 2, 4, 5, 7, 9, 11];
const SONGS: Record<Exclude<Track, null | keyof typeof BANDS>, Song> = {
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
  // A canter: gallop in the drums, two horns' worth of tune on top.
  paso: {
    bpm: 138, key: 57, chords: [5, 5, 3, 4, 5, 3, 1, 4],
    lead: ['9...9.9.c.b.9...', 'e...c...b.9.b...', 'a...a.a.c.a.7...', 'b.a.8.a.b...8...', '9...9.9.c.b.c...', 'e.d.c.a.c...7...', '8...a...c.b.a...', 'b...8.b.d...b...'],
    bass: '0...7.7.0...7.7.', kick: 'x...x...x...x...', snare: '..xx..xx..xx.xxx', hat: 'x...x...x...x...',
  },
  // Dusk in the desert: slow and wide. The chase has its own sounds.
  intro: {
    bpm: 96, key: 57, soft: true, chords: [5, 5, 3, 4, 5, 3, 1, 4],
    lead: ['9.....c...b.....', '9.......7.......', 'a.....c...e.....', 'b...............', '9..9..c..c..e...', 'a..a..c..c..e...', '8..8..a..a..c...', 'b..b..d..b......'],
    bass: '0.......7.......', kick: '................', snare: '................', hat: '................',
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
  // Counter stools and a jukebox: a boogie that walks up and back.
  diner: {
    bpm: 142, key: 62, chords: [0, 0, 3, 3, 4, 3, 0, 4],
    lead: ['7.9.b.9.7...4...', '7.9.b.c.b.9.7...', 'a.c.e.c.a...7...', 'a...c...a.7.5...', 'b.d.b.8.6...8...', 'a.c.a.7.5.7.a...', '9.7.4.7.9...b...', 'b...8...b.8.6...'],
    bass: '0.0.7.0.0.7.7.0.', kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
  },
  // Small, square and in a tremendous hurry.
  cartridge: {
    bpm: 152, key: 60, chords: [0, 3, 4, 0, 5, 3, 1, 4],
    lead: ['7.9.b...9.7.4...', 'a.a.c...a.7.5...', 'b...8.6.8...b...', '9.7.9.b.7.......', 'c.c.e...c.9.7...', 'a...c.a.7...5...', '8.a.c...a...8...', 'b.8.6.8.b.d.b...'],
    bass: '0.0.7.0.0.0.7.7.', kick: 'x...x...x...x...', snare: '....x.......x.x.', hat: 'x.x.x.x.x.x.xxx.',
  },
  // A slow walk round the pictures, hands behind the back.
  gallery: {
    bpm: 120, key: 65, chords: [0, 2, 3, 4, 0, 5, 1, 4],
    lead: ['4...7...9...7...', '6...9...b...9...', 'a..9..7.5.......', '8...6.8.b.......', '9...b.9.7...4...', 'c...9...7.9.....', 'a.8...5.8...a...', 'b...8...6.......'],
    bass: '0.....7.0...7...', kick: 'x.......x.......', snare: '....x.......x..x', hat: '..x...x...x...x.',
  },
  // Four on the floor and everybody's hands up.
  festival: {
    bpm: 156, key: 52, chords: [5, 5, 3, 4, 5, 0, 3, 4],
    lead: ['9.9...9.c.9.7...', '9.9...c.e.c.9...', 'a.a...c.a.7.a...', 'b.b...d.b.8.b...', 'e...c...9.c.....', 'b...9...7.9.b...', 'a.c.a.7.5.7.a...', 'b.8.b.d.b.......'],
    bass: '0000000000007070', kick: 'x...x...x...x.x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
  },
  // Spooky for four bars, then somebody finds the sleigh bells.
  holiday: {
    bpm: 138, key: 60, chords: [5, 5, 3, 3, 0, 4, 1, 2],
    lead: ['9.....c.b.a.9...', '7.....9.........', 'a.....c.b.a.7...', '5...7...a.......', '7.7.9.b.9.7.4...', '8.8.b.d.b.8.6...', '8...a...c...a...', '9...6...b.......'],
    bass: '0...7...0...7.7.', kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', tamb: true,
  },
  // Lamplight, dust, and a story with a wolf in it.
  library: {
    bpm: 118, key: 57, chords: [5, 1, 4, 0, 5, 3, 1, 2],
    lead: ['9.....c...b.9...', 'a...8.....5...8.', 'b.....8...6.8...', '7...9...b.......', 'c...e...c...9...', 'a.....c...a.7...', '8...a.c...a.8...', '9...b...6.......'],
    bass: '0.....7.0.....7.', kick: 'x.....x...x.....', snare: '....x.......x...', hat: '..x...x...x..xx.',
  },
  boss: {
    bpm: 162, key: 53, chords: [5, 5, 3, 4, 5, 5, 3, 2],
    lead: ['5.55.5.7.5.4.5..', '9.99.9.b.9.8.9..', 'a.a.9.a.7...5...', '8.8.6.8.b...8...', '5.55.5.7.5.4.5..', 'c.cc.b.9.b.c....', 'a...9...7...5...', '6.6.8.6.4.6.8.b.'],
    bass: '0000700000007070', kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx',
  },
};

/** The cities' own bands, ready to play. */
const SCORES = Object.fromEntries(Object.entries(BANDS).map(([k, band]: [string, Band]) => [k, { band, parts: band.parts.map((p) => ({ ...p, notes: unpack(p.bars) })), length: 16 * Math.max(...band.parts.map((p) => p.bars.length)) }]));
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const degree = (key: number, d: number) => key + SCALE[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
/** Pentatonic ladder: juggling a bell climbs it. */
const LADDER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];

class Synth {
  private ctx: AudioContext | null = null;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  /** Whoever has the tune. */
  private leadBus!: GainNode;
  /** Sounds you must never miss: these skip the queue, and everything else dips under them. */
  private alertBus!: GainNode;
  private dip!: GainNode;
  private noise!: AudioBuffer;
  private last = new Map<string, number>();
  private track: Track = null;
  private step = 0;
  private nextAt = 0;
  private ducked = false;

  /** Must first be called from a user gesture, or browsers keep it silent. */
  /** Still waiting for the first tap, which browsers insist on before any sound. */
  get silent() {
    return this.ctx?.state !== 'running' && (save.music || save.sfx);
  }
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
      this.dip = ctx.createGain();
      this.sfxBus.connect(this.dip);
      this.musicBus.connect(this.dip);
      this.leadBus = ctx.createGain();
      this.leadBus.connect(this.musicBus);
      this.level();
      this.dip.connect(squash);
      const limit = ctx.createDynamicsCompressor();
      limit.threshold.value = -5;
      limit.ratio.value = 14;
      limit.attack.value = 0.001;
      limit.connect(ctx.destination);
      this.alertBus = ctx.createGain();
      this.alertBus.connect(limit);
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
    for (const b of [this.sfxBus, this.alertBus]) b.gain.setTargetAtTime(save.sfx ? 1 : 0, t, 0.02);
    this.musicBus.gain.setTargetAtTime(save.music ? (this.ducked ? 0.22 : 0.72 * this.low) : 0, t, this.low < 1 ? 0.45 : 0.05);
  }
  private low = 1;
  /** The music steps back for a mid-boss's alarm, and comes back up as it arrives. */
  dim(on: boolean) {
    if ((this.low < 1) === on) return;
    this.low = on ? 0.3 : 1;
    this.applyVolumes();
  }
  duck(on: boolean) {
    this.ducked = on;
    this.applyVolumes();
  }

  // --- voices ---------------------------------------------------------------
  private env(bus: AudioNode, at: number, vol: number, dur: number, attack = 0.004): GainNode {
    const g = this.ctx!.createGain();
    g.gain.value = 0; // silent until then: one early sample at full volume is a click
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

  /** Plays over everything, pulling the music and other effects down for `hold` seconds. */
  private alert(name: string, gap: number, hold: number, fn: (t: number, bus: GainNode) => void) {
    this.play(name, gap, (t) => {
      const { gain } = this.dip;
      gain.cancelScheduledValues(t);
      gain.setValueAtTime(0.12, t);
      gain.setValueAtTime(0.12, t + hold);
      gain.linearRampToValueAtTime(1, t + hold + 0.5);
      fn(t, this.alertBus);
    });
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
  /** A heart landing in the meter: the note climbs as the meter fills. */
  /** Its charge arrives: barely a tick, because the catch has already been celebrated. */
  fed() { this.play('fed', 0.04, (t, b) => this.tone(b, 'sine', 620, 880, 0.07, 0.035, t)); }
  heart(full: number) { this.play('heart', 0.04, (t, b) => this.chime(b, hz(79 + LADDER[Math.round(full * 12)]), 0.22, 0.08, t, 2, 0.8)); }
  /** Stiff paper snapping open: two hard cracks and the flutter after them. */
  private snap(b: GainNode, t: number) {
    this.hiss(b, 'highpass', 7000, 2400, 0.045, 0.7, t);
    this.hiss(b, 'bandpass', 3200, 1500, 0.07, 0.6, t + 0.05);
    this.tone(b, 'triangle', 420, 130, 0.06, 0.4, t + 0.05);
    for (let i = 0; i < 4; i++) this.hiss(b, 'bandpass', 2600 - i * 300, 1200, 0.03, 0.22 - i * 0.045, t + 0.12 + i * 0.045);
  }
  /** Card being unfolded, for the opening scene. */
  paper() { this.play('paper', 0.1, (t, b) => this.snap(b, t)); }
  /** A paper snap and a great whoosh, then a shimmering run that lasts as long as the Flow State does. */
  enterFlow(time: number) {
    this.play('flow', 0.3, (t, b) => {
      this.snap(b, t);
      this.tone(b, 'sine', 90, 30, 0.9, 0.36, t);
      this.hiss(b, 'bandpass', 500, 7000, 0.6, 0.24, t);
      [0, 4, 7, 11, 14, 19].forEach((s, i) => this.chime(b, hz(74 + s), 0.7, 0.12, t + i * 0.035, 2, 1.8));
      for (let d = 0.5, i = 0; d < time - 0.3; d += 0.18, i++) this.chime(b, hz(72 + [0, 7, 12, 16, 19, 16, 12, 7][i % 8] + (i > 15 ? 2 : 0)), 0.3, 0.07, t + d, 2, 1.2);
    });
  }
  flowEnd() { this.play('flowEnd', 0.2, (t, b) => { this.tone(b, 'triangle', 1040, 330, 0.4, 0.26, t); this.chime(b, hz(67), 0.5, 0.1, t + 0.1, 2, 1); }); }
  /** A friendly spook: two gliding "oo"s, then a sparkle. */
  ghost() { this.play('ghost', 0.3, (t, b) => { this.tone(b, 'sine', 420, 760, 0.28, 0.24, t); this.tone(b, 'sine', 760, 560, 0.4, 0.24, t + 0.28); [0, 7, 12].forEach((s, i) => this.chime(b, hz(79 + s), 0.6, 0.12, t + 0.5 + i * 0.07, 2, 1.4)); }); }
  poof() { this.play('poof', 0.2, (t, b) => { this.hiss(b, 'lowpass', 2600, 300, 0.32, 0.4, t); this.tone(b, 'sine', 700, 210, 0.4, 0.2, t); }); }
  /** A bell's colour clicking into place. */
  lock() { this.play('lock', 0.1, (t, b) => { this.tone(b, 'triangle', 1050, 1050, 0.05, 0.14, t); this.tone(b, 'triangle', 1570, 1570, 0.08, 0.14, t + 0.05); }); }
  tink() { this.play('tink', 0.05, (t, b) => this.tone(b, 'triangle', 2100, 1700, 0.04, 0.035, t)); }
  block() { this.play('block', 0.07, (t, b) => this.chime(b, 1900, 0.09, 0.12, t, 1.41, 1)); }
  // -- being hit: low, harsh and falling, unlike anything the player does --
  /** A ship is lost: thump, crunch, then a falling wail while the rest goes quiet. */
  hurt() {
    this.alert('hurt', 0.1, 0.75, (t, b) => {
      this.tone(b, 'sine', 170, 34, 0.5, 0.95, t);
      // The bass above is felt on headphones; phone speakers need this part.
      this.hiss(b, 'bandpass', 2400, 420, 0.5, 2.6, t);
      this.hiss(b, 'lowpass', 5200, 700, 0.3, 0.9, t);
      this.tone(b, 'square', 760, 120, 0.34, 0.5, t);
      this.tone(b, 'sawtooth', 1130, 190, 0.26, 0.4, t);
      for (const f of [622, 659]) this.tone(b, 'sawtooth', f * 1.5, f * 0.4, 0.8, 0.26, t + 0.12);
      this.tone(b, 'sine', 90, 30, 0.4, 0.6, t + 0.17);
    });
  }
  /** The shield takes it: a hard metallic clang, plus breaking glass if it was the last one. */
  shieldHit(broken: boolean) {
    this.alert('shieldHit', 0.05, 0.22, (t, b) => {
      this.tone(b, 'sine', 240, 80, 0.16, 0.6, t);
      this.chime(b, 587, 0.5, 0.75, t, 1.41, 4);
      this.chime(b, 880, 0.3, 0.4, t, 2.76, 3);
      this.hiss(b, 'bandpass', 3600, 1800, 0.12, 1.3, t);
      if (broken) for (let i = 0; i < 6; i++) this.tone(b, 'triangle', 2600 - i * 300, 900 - i * 90, 0.12, 0.34, t + 0.12 + i * 0.05);
    });
  }
  /** A shot slips past: air, no impact. */
  whoosh() { this.play('whoosh', 0.16, (t, b) => { this.hiss(b, 'bandpass', 700, 3400, 0.13, 0.3, t); this.hiss(b, 'bandpass', 3200, 600, 0.16, 0.2, t + 0.1); }); }
  /** Through a gate: a quick rising swish. */
  thread() { this.play('thread', 0.2, (t, b) => { this.hiss(b, 'bandpass', 900, 4200, 0.16, 0.22, t); this.chime(b, hz(86), 0.3, 0.12, t + 0.05, 2, 1); }); }
  /** Back in the air after losing a ship. */
  ready() { this.play('ready', 0.3, (t, b) => [0, 7, 12].forEach((s, i) => this.tone(b, 'triangle', hz(67 + s), hz(67 + s), 0.12, 0.16, t + i * 0.08))); }
  lastShip() { this.play('lastShip', 0.5, (t, b) => [0, 0.22, 0.6, 0.82].forEach((d) => { this.tone(b, 'sine', 95, 45, 0.18, 0.4, t + 0.35 + d); this.tone(b, 'triangle', 460, 200, 0.16, 0.5, t + 0.35 + d); })); }

  // -- getting stronger: bright, rising, and higher the further you are --
  /** One note per level, so level 3 sounds like the top. */
  levelUp(n: number) {
    this.play('level', 0.05, (t, b) => {
      for (let i = 0; i <= n; i++) this.chime(b, hz(67 + [0, 4, 7, 12][i] + (n - 1) * 2), 0.4, 0.17, t + i * 0.075, 2, 1.6);
      if (n === 3) this.chime(b, hz(95), 0.8, 0.12, t + 0.32, 2, 1);
    });
  }
  /** Engines winding up into a held chord. */
  overdrive() {
    this.play('overdrive', 0.2, (t, b) => {
      this.tone(b, 'sawtooth', 110, 880, 0.42, 0.13, t);
      this.hiss(b, 'bandpass', 400, 6000, 0.42, 0.18, t);
      [0, 4, 7, 12, 16].forEach((s) => this.chime(b, hz(72 + s), 0.9, 0.12, t + 0.38, 2, 2));
    });
  }
  overEnd() { this.play('overEnd', 0.1, (t, b) => this.tone(b, 'triangle', 780, 260, 0.34, 0.26, t)); }
  /** Bonus points: two quick coin notes, higher with each one in a row. */
  coin(n: number) { this.play('coin', 0.05, (t, b) => [0, 5].forEach((s, i) => { const f = hz(83 + Math.min(n, 4) * 2 + s); this.tone(b, 'square', f, f, i ? 0.32 : 0.07, 0.07, t + i * 0.07); this.chime(b, f, 0.4, 0.1, t + i * 0.07, 2, 1); })); }
  /** The multiplier went up a step. */
  chain(n: number) { this.play('chain', 0.1, (t, b) => [0, 3].forEach((s, i) => this.tone(b, 'triangle', hz(72 + n * 2 + s), hz(72 + n * 2 + s), 0.09, 0.1, t + i * 0.06))); }
  star(n: number) { this.play('star', 0.2, (t, b) => [0, 4, 7, 12, 19].forEach((s, i) => this.chime(b, hz(74 + n * 2 + s), 0.7, 0.15, t + i * 0.06, 2, 1.6))); }
  /** The Flow State is ready. */
  charged() { this.play('charged', 0.3, (t, b) => { [0, 7, 12, 19, 24].forEach((s, i) => this.chime(b, hz(76 + s), 0.6, 0.12, t + i * 0.045, 3, 1.2)); this.tone(b, 'sine', 380, 1520, 0.3, 0.08, t); }); }
  checkpoint() { this.play('checkpoint', 0.5, (t, b) => [0, 7, 4, 12].forEach((s, i) => { this.chime(b, hz(65 + s), 0.6, 0.18, t + i * 0.12, 2, 1.4); this.tone(b, 'triangle', hz(53 + s), hz(53 + s), 0.2, 0.1, t + i * 0.12); })); }

  // -- what the other side is up to: soft, hollow, and falling --
  enemyShot() { this.play('enemyShot', 0.11, (t, b) => this.tone(b, 'triangle', 620, 260, 0.1, 0.11, t)); }
  /** Something bigger leaves the barrel: a torpedo or a snowball. */
  launch() { this.play('launch', 0.1, (t, b) => { this.tone(b, 'triangle', 220, 760, 0.24, 0.3, t); this.hiss(b, 'bandpass', 700, 2600, 0.25, 0.4, t); }); }
  /** A new face: a cheeky two-note hello. */
  card() { this.play('card', 0.5, (t, b) => [[0, 0], [6, 0.13], [5, 0.26]].forEach(([s, d]) => { this.tone(b, 'square', hz(60 + s), hz(60 + s), 0.11, 0.07, t + d); this.chime(b, hz(72 + s), 0.3, 0.1, t + d, 1.5, 2); })); }
  bossHit() { this.play('bossHit', 0.06, (t, b) => { this.tone(b, 'triangle', 760, 330, 0.07, 0.12, t); this.hiss(b, 'highpass', 4200, 3000, 0.03, 0.07, t); }); }
  /** A boss loses its temper. */
  rage() { this.play('rage', 0.4, (t, b) => [0, 0.16, 0.32].forEach((d, i) => { this.tone(b, 'sawtooth', 130 + i * 50, 320 + i * 90, 0.18, 0.14, t + d); this.tone(b, 'square', 65 + i * 25, 160 + i * 45, 0.18, 0.08, t + d); })); }
  life() { this.play('life', 0.1, (t, b) => [0, 4, 7, 12, 16, 19].forEach((s, i) => this.chime(b, hz(72 + s), 0.5, 0.16, t + i * 0.07, 2, 1.4))); }
  /** A card tab pressed down: a dry click, the paper giving, and a small bright note. */
  ui() { this.play('ui', 0.04, (t, b) => { this.tone(b, 'triangle', 420, 170, 0.045, 0.2, t); this.hiss(b, 'bandpass', 2600, 4600, 0.06, 0.16, t + 0.008); this.chime(b, 990, 0.14, 0.05, t + 0.02, 2, 1); }); }
  /** A sheet of card sliding across another. */
  rustle() { this.play('rustle', 0.12, (t, b) => { this.hiss(b, 'bandpass', 1500, 4200, 0.09, 0.07, t); this.hiss(b, 'bandpass', 4200, 2200, 0.13, 0.06, t + 0.07); }); }
  tick() { this.play('tick', 0.05, (t, b) => this.tone(b, 'square', 1500, 1200, 0.025, 0.035, t)); }
  /** The stage's tune runs down like a clock, and the air goes still. */
  windDown() {
    this.play('windDown', 1, (t, b) => {
      for (const [type, f, v] of [['triangle', 330, 0.16], ['sawtooth', 165, 0.05]] as const) this.tone(b, type, f, 38, 1.05, v, t);
      this.hiss(b, 'lowpass', 1800, 90, 1.3, 0.2, t);
    });
  }
  /** The siren: a rising wail, twice, over a low horn. */
  siren() {
    this.play('siren', 0.4, (t, b) => {
      for (const d of [0, 0.56]) {
        for (const [q, v] of [[1, 0.085], [1.414, 0.04]]) this.tone(b, 'sawtooth', 370 * q, 830 * q, 0.5, v, t + d);
        this.tone(b, 'sine', 185, 415, 0.5, 0.2, t + d);
      }
      for (const f of [87.3, 92.5]) this.tone(b, 'square', f, f * 0.985, 1.05, 0.06, t);
    });
  }
  /** One heavy footstep somewhere out of sight; `k` is how near (0-1). */
  tread(k: number) {
    this.play('tread', 0.1, (t, b) => {
      this.tone(b, 'sine', 92, 30, 0.42, 0.22 + 0.32 * k, t);
      this.hiss(b, 'lowpass', 260 + 500 * k, 70, 0.3, 0.12 + 0.24 * k, t);
    });
  }
  warn() { this.play('warn', 0.3, (t, b) => [0, 0.36, 0.72].forEach((d) => { this.tone(b, 'square', 440, 660, 0.24, 0.07, t + d); this.tone(b, 'sine', 220, 330, 0.24, 0.16, t + d); })); }
  /**
   * A boss makes its entrance. Under every one: a rumble, then a thump as the
   * scenery opens. On top: something from the stage itself.
   */
  entrance(look: number, full: boolean, mini: boolean) {
    const at = full && !mini ? 1.55 : 0.5;
    this.play('entrance', 0.5, (t, b) => {
      this.snap(b, t);
      if (full) {
        this.hiss(b, 'lowpass', 90, 420, at, mini ? 0.5 : 0.95, t);
        for (let i = 0; i < at * 9; i++) this.tone(b, 'sine', 62 + (i % 2) * 9, 44, 0.2, 0.22 + i * 0.012, t + i * 0.11);
      }
      this.tone(b, 'sine', 130, 34, 0.6, 0.5, t + at);
      this.hiss(b, 'lowpass', 3600, 200, 0.5, 0.34, t + at);
      if (full) this.herald(look, b, t + at);
    });
  }
  /** Each stage's own flourish. */
  private herald(look: number, b: GainNode, t: number) {
    const run = (type: Wave, notes: number[], gap: number, dur: number, vol: number) => notes.forEach((n, i) => this.tone(b, type, hz(n), hz(n), dur, vol, t + i * gap));
    const bells = (notes: number[], gap: number, vol = 0.16) => notes.forEach((n, i) => this.chime(b, hz(n), 0.7, vol, t + i * gap, 2, 1.6));
    switch (look) {
      case 12: // an engine turning over, catching, and roaring
        for (let i = 0; i < 26; i++) { const k = i / 26, f = 46 + 90 * Math.sin(k * Math.PI) ** 1.5; for (const [q, v] of [[1, 0.24], [2.02, 0.13], [3.1, 0.07]]) this.tone(b, 'sawtooth', f * q, f * q * 1.06, 0.09, v, t + i * 0.055); }
        this.hiss(b, 'bandpass', 300, 1500, 1.3, 0.4, t);
        break;
      case 11: // an oven bell, two cabs, and a flock of pigeons
        this.chime(b, hz(91), 1.3, 0.16, t, 2, 1.6);
        for (const [d, f] of [[0, 392], [0.28, 392], [0.62, 466]]) for (const q of [1, 1.26]) this.tone(b, 'square', f * q, f * q, d > 0.5 ? 0.42 : 0.18, 0.07, t + d);
        for (let i = 0; i < 10; i++) this.hiss(b, 'bandpass', 1500, 900, 0.05, 0.22, t + 0.5 + i * 0.07);
        break;
      case 13: // a clapperboard, a crowd, and cameras
        this.hiss(b, 'highpass', 2600, 1800, 0.05, 0.8, t); this.hiss(b, 'bandpass', 900, 1500, 1.5, 0.26, t + 0.1);
        for (let i = 0; i < 6; i++) this.hiss(b, 'highpass', 6000, 8000, 0.03, 0.3, t + 0.3 + i * 0.17);
        break;
      case 10: // a rattle, and a horn call across the canyon
        for (let i = 0; i < 24; i++) this.hiss(b, 'highpass', 7000, 6200, 0.026, 0.24, t + i * 0.036);
        run('square', [69, 72, 76, 81], 0.14, 0.24, 0.07);
        break;
      case 3: for (const q of [1, 1.5]) this.tone(b, 'sawtooth', 87 * q, 82 * q, 1.2, 0.16, t); break; // a ship's horn
      case 5: for (let i = 0; i < 12; i++) this.tone(b, 'sine', 320 + ((i * 97) % 400), 900 + ((i * 61) % 500), 0.09, 0.14, t + i * 0.08); break;
      case 8: run('square', [72, 76, 79, 84, 88, 91, 96], 0.06, 0.08, 0.07); break;
      case 9: bells([81, 77, 74, 69, 65, 62, 57], 0.12, 0.2); break;
      case 7: for (let i = 0; i < 9; i++) for (const n of [96, 100, 103]) this.chime(b, hz(n), 0.2, 0.06, t + i * 0.12, 2, 1); break;
      case 6: for (let i = 0; i < 3; i++) this.tone(b, 'sawtooth', 190, 250, 0.3, 0.1, t + i * 0.24); bells([74, 78, 81], 0.2); break;
      case 4: for (let i = 0; i < 20; i++) this.hiss(b, 'bandpass', 1100, 700, 0.035, 0.12 + i * 0.012, t + i * 0.045); this.hiss(b, 'highpass', 5000, 9000, 0.7, 0.34, t + 0.95); break;
      case 1: for (let i = 0; i < 6; i++) this.hiss(b, 'bandpass', 2400 + i * 300, 1400, 0.05, 0.34, t + i * 0.12); bells([76, 81, 86], 0.16); break;
      case 2: bells([84, 81, 86, 83, 88], 0.09, 0.13); this.tone(b, 'sine', 300, 1100, 0.5, 0.12, t); break;
      case 14: run('square', [60, 67, 72, 76, 79, 84], 0.07, 0.07, 0.07); run('square', [48, 48, 55, 48], 0.14, 0.12, 0.05); this.hiss(b, 'lowpass', 3000, 300, 0.4, 0.2, t + 0.55); break; // switched on
      case 15: for (let i = 0; i < 4; i++) this.hiss(b, 'bandpass', 700 + i * 240, 2400 - i * 200, 0.24, 0.42, t + i * 0.24); bells([77, 81, 84], 0.2, 0.12); break; // four strokes of a wet brush
      case 16: bells([91], 0.1, 0.24); this.chime(b, hz(91), 0.9, 0.22, t + 0.26, 2, 1.6); this.hiss(b, 'highpass', 3000, 5200, 1.2, 0.2, t + 0.45); break; // order up, and a sizzle
      case 17: this.tone(b, 'sawtooth', 70, 120, 0.8, 0.07, t); for (let i = 0; i < 5; i++) this.hiss(b, 'bandpass', 3200, 1500, 0.09, 0.3, t + 0.5 + i * 0.13); this.tone(b, 'sine', 120, 50, 0.3, 0.34, t + 1.2); break; // a creak, pages, thud
      case 18: for (const [n, d] of [[40, 0], [47, 0.02], [52, 0.04], [56, 0.06], [59, 0.08], [64, 0.1]]) this.tone(b, 'sawtooth', hz(n), hz(n) * 0.995, 1.3, 0.05, t + d); this.hiss(b, 'bandpass', 900, 1500, 1.5, 0.3, t + 0.2); break; // one big chord, and a roar
      case 19: for (let i = 0; i < 9; i++) this.hiss(b, 'highpass', 8200, 9600, 0.05, 0.3, t + i * 0.13); this.tone(b, 'sine', 420, 880, 0.7, 0.1, t); this.tone(b, 'sine', 880, 390, 0.6, 0.1, t + 0.7); break; // sleigh bells, and something at the window
      default: bells([72, 76, 79, 84], 0.12); run('triangle', [60, 64, 67, 72], 0.12, 0.16, 0.12);
    }
  }
  /** A small, polite meow. */
  meow() {
    this.play('meow', 0.8, (t, b) => {
      for (const [q, v] of [[1, 0.17], [2, 0.08], [3, 0.04]]) { this.tone(b, 'triangle', 540 * q, 860 * q, 0.13, v, t); this.tone(b, 'triangle', 860 * q, 470 * q, 0.34, v, t + 0.12); }
      this.hiss(b, 'bandpass', 1500, 900, 0.3, 0.05, t + 0.1);
    });
  }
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
  /** Off across the map: a rising run of bells. */
  /** Two hops, a swoop, a tune that climbs the trail with a trill where the loop is, and a landing. */
  voyage() {
    this.play('voyage', 0.5, (t, b) => {
      for (const at of [0.02, 0.44]) this.tone(b, 'sine', 260, 620, 0.12, 0.12, t + at);
      this.hiss(b, 'bandpass', 500, 3000, 0.5, 0.2, t + 0.85);
      [0, 4, 7, 9, 12].forEach((s, i) => this.chime(b, hz(60 + s), 0.6, 0.12, t + 0.95 + i * 0.2, 2, 1.4));
      [16, 19, 21, 24, 21, 19].forEach((s, i) => this.chime(b, hz(60 + s), 0.35, 0.08, t + 1.95 + i * 0.09, 2, 1.4));
      [16, 14, 19, 21].forEach((s, i) => this.chime(b, hz(60 + s), 0.6, 0.12, t + 2.6 + i * 0.2, 2, 1.4));
      [12, 16, 19, 24].forEach((s) => this.chime(b, hz(60 + s), 0.9, 0.09, t + 3.55, 2, 1.4));
      this.tone(b, 'triangle', 180, 90, 0.12, 0.2, t + 3.55);
    });
  }
  over() { this.play('over', 0.5, (t, b) => [12, 9, 5, 4, 0].forEach((s, i) => this.chime(b, hz(60 + s), 0.9, 0.15, t + i * 0.2, 2, 1.2))); }

  // --- music ----------------------------------------------------------------
  /** Brings the theme instruments to one loudness: a held note carries further than a plucked one. */
  private level() {
    if (this.ctx) this.leadBus.gain.value = LEVELS[SOLOS[this.track!]!] ?? 1;
  }
  /** The second half of a stage: the same tune with the drums turned down, until the boss brings them back. */
  evening(on: boolean) {
    // Not in New York, which only gets louder after dark.
    this.hush = on && this.track !== 'nyc' ? 0.62 : 1;
  }
  private hush = 1;
  /** Night drawn across the stage: a long sheet of paper, and a few falling notes. */
  turn() {
    this.play('turn', 1, (t, b) => {
      this.hiss(b, 'bandpass', 900, 3600, 1.1, 0.1, t);
      this.hiss(b, 'bandpass', 3600, 700, 1.4, 0.08, t + 1);
      [16, 12, 9, 7, 4, 0].forEach((s, i) => this.chime(b, hz(72 + s), 0.9, 0.07, t + 0.7 + i * 0.22, 2, 1));
    });
  }
  /** `bar` is where to come in, for a piece that has less time than usual. */
  music(track: Track, bar = 0) {
    this.dim(false);
    if (track === this.track) return;
    this.track = track;
    this.hush = 1;
    this.level();
    this.step = bar * 16;
    this.nextAt = 0;
  }
  /** Called every frame: queues any notes that fall due in the next moment. */
  tickMusic() {
    const ctx = this.ctx;
    if (!ctx || !this.track || !save.music || ctx.state !== 'running') return;
    const score = SCORES[this.track], song = score ? null : SONGS[this.track as keyof typeof SONGS];
    const len = 60 / (song?.bpm ?? score.band.bpm) / 4;
    // First note, or we fell behind (tab was asleep): restart the clock cleanly.
    if (this.nextAt < ctx.currentTime) this.nextAt = ctx.currentTime + 0.05;
    while (this.nextAt < ctx.currentTime + 0.18) {
      if (song) this.playStep(song, this.step, this.nextAt, len);
      else this.playBand(score, this.step, this.nextAt + (this.step % 2 ? score.band.swing * len : 0), len);
      this.step = (this.step + 1) % (song ? song.chords.length * 16 : score.length);
      this.nextAt += len;
    }
  }
  private playBand(s: (typeof SCORES)[string], step: number, t: number, len: number) {
    const { key, drums } = s.band;
    for (const p of s.parts) {
      const n: Note | null = p.notes[step % p.notes.length];
      if (n) for (const q of n.notes) this.voice(p.voice, hz(key + q), n.steps * len, p.vol / Math.sqrt(n.notes.length), t);
    }
    for (const k in drums) {
      const bars = drums[k as Drum]!, hit = bars[(step >> 4) % bars.length][step & 15];
      if (hit !== '.') this.drum(k as Drum, (hit === 'o' ? 0.4 : 1) * this.hush, t);
    }
  }
  /** Two slightly detuned waves through a filter that opens and closes: horns, slaps, scratches and leads. */
  private reed(type: Wave, f: number, dur: number, vol: number, t: number, o: { from: number; peak: number; to: number; rise: number; attack: number; spread: number; q?: number; bend?: number; /** Vibrato: [times a second, cents] */ wobble?: [number, number] }) {
    const ctx = this.ctx!, filter = ctx.createBiquadFilter(), g = ctx.createGain(), end = t + dur;
    filter.type = 'lowpass';
    filter.Q.value = o.q ?? 1;
    filter.frequency.setValueAtTime(o.from, t);
    filter.frequency.linearRampToValueAtTime(o.peak, t + o.rise);
    filter.frequency.exponentialRampToValueAtTime(o.to, Math.max(end, t + o.rise + 0.02));
    g.gain.value = 0;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + o.attack);
    g.gain.setValueAtTime(vol, Math.max(t + o.attack, end - 0.03));
    g.gain.linearRampToValueAtTime(0.0001, end + 0.05);
    filter.connect(g).connect(this.leadBus);
    for (const d of [-o.spread, o.spread]) {
      const w = ctx.createOscillator();
      w.type = type;
      w.detune.value = d;
      w.frequency.setValueAtTime(f * (o.bend ?? 1), t);
      if (o.bend) w.frequency.exponentialRampToValueAtTime(f, t + 0.06);
      if (o.wobble) {
        const lfo = ctx.createOscillator(), deep = ctx.createGain();
        lfo.frequency.value = o.wobble[0];
        // Held notes grow into it, as a player's would.
        deep.gain.setValueAtTime(0, t);
        deep.gain.linearRampToValueAtTime(o.wobble[1], t + 0.16);
        lfo.connect(deep).connect(w.detune);
        lfo.start(t);
        lfo.stop(end + 0.07);
      }
      w.connect(filter);
      w.start(t);
      w.stop(end + 0.07);
    }
  }
  private voice(v: Voice, f: number, dur: number, vol: number, t: number) {
    const b = this.musicBus;
    switch (v) {
      case 'deep': // felt as much as heard, with enough edge on it for a phone's speaker
        this.tone(b, 'sine', f * 1.05, f, Math.max(dur, 0.24), 0.26 * vol, t);
        this.reed('triangle', f * 2, Math.max(dur, 0.16), 0.05 * vol, t, { from: 700, peak: 1300, to: 260, rise: 0.008, attack: 0.004, spread: 3, q: 2 });
        break;
      case 'sax': // a reed, a bit of breath, and a lean into every note
        this.hiss(b, 'bandpass', f * 3, f * 2.4, Math.min(dur, 0.12), 0.05 * vol, t);
        this.reed('sawtooth', f, dur * 0.93, 0.058 * vol, t, { from: 700, peak: 2700, to: 1500, rise: 0.045, attack: 0.016, spread: 3, q: 3.2, bend: 0.95, wobble: [5.4, 16] });
        this.reed('square', f, dur * 0.9, 0.018 * vol, t, { from: 900, peak: 1700, to: 1000, rise: 0.05, attack: 0.02, spread: 7 });
        break;
      case 'finger': this.reed('triangle', f, Math.max(dur, 0.13), 0.066 * vol, t, { from: 500, peak: 1100, to: 300, rise: 0.01, attack: 0.004, spread: 3 }); this.tone(b, 'square', f * 2, f * 2, 0.05, 0.022 * vol, t); break;
      case 'slap': this.reed('sawtooth', f, Math.max(dur, 0.12), 0.066 * vol, t, { from: 2400, peak: 2600, to: 220, rise: 0.004, attack: 0.003, spread: 4, q: 5 }); this.tone(b, 'sine', f, f, 0.18, 0.13 * vol, t); break;
      case 'brass': this.reed('sawtooth', f, dur * 0.92, 0.075 * vol, t, { from: 500, peak: 3800, to: 1500, rise: 0.05, attack: 0.018, spread: 9, bend: 0.965 }); break;
      case 'clav': this.reed('square', f, 0.06, 0.05 * vol, t, { from: 700, peak: 2800, to: 500, rise: 0.03, attack: 0.002, spread: 2, q: 6 }); break;
      case 'lead': this.reed('sawtooth', f, dur * 0.95, 0.07 * vol, t, { from: 900, peak: 2900, to: 1300, rise: 0.07, attack: 0.012, spread: 6, q: 3, bend: 0.94 }); break;
      case 'pad': this.reed('sawtooth', f, dur * 0.97, 0.03 * vol, t, { from: 400, peak: 1300, to: 600, rise: dur * 0.5, attack: 0.16, spread: 12 }); break;
      case 'strings': this.reed('sawtooth', f, dur * 0.98, 0.024 * vol, t, { from: 1200, peak: 3000, to: 2200, rise: 0.2, attack: 0.12, spread: 10 }); break;
      case 'vibes': this.chime(b, f, 0.7, 0.13 * vol, t, 4, 0.7); break;
      case 'keys': this.chime(b, f, Math.max(dur, 0.32), 0.11 * vol, t, 1, 1.1); break;
    }
  }
  /** The melody, on the instrument that belongs to the place. */
  private solo(v: Solo, f: number, dur: number, len: number, t: number) {
    const b = this.leadBus, low = f / 2;
    /** A string let go: bright at the touch, then gone. */
    const pluck = (type: Wave, q: number, ring: number, vol: number, bright: number, at = t) => {
      const ctx = this.ctx!, o = ctx.createOscillator(), dull = ctx.createBiquadFilter();
      o.type = type;
      o.frequency.value = q;
      dull.type = 'lowpass';
      dull.frequency.setValueAtTime(bright, at);
      dull.frequency.exponentialRampToValueAtTime(Math.max(300, q * 1.2), at + ring * 0.6);
      o.connect(dull).connect(this.env(b, at, vol, ring, 0.006));
      o.start(at);
      o.stop(at + ring + 0.02);
    };
    switch (v) {
      case 'recorder': // a breath, then a clear, slightly shaky note
        this.hiss(b, 'bandpass', f * 2, f * 1.5, 0.05, 0.1, t);
        this.reed('triangle', f, dur * 0.8, 0.075, t, { from: 1800, peak: 3600, to: 2600, rise: 0.04, attack: 0.022, spread: 2, wobble: [5.5, 14] });
        break;
      case 'kazoo': // humming through waxed paper
        this.reed('sawtooth', low, dur * 0.82, 0.06, t, { from: 900, peak: 2100, to: 1500, rise: 0.05, attack: 0.02, spread: 5, q: 6, bend: 0.93, wobble: [6.5, 22] });
        this.reed('square', low * 1.004, dur * 0.8, 0.022, t, { from: 3000, peak: 5200, to: 3600, rise: 0.05, attack: 0.02, spread: 14 });
        break;
      case 'koto': // plucked, bent a touch, and its octave after it
        pluck('sawtooth', f, 0.7, 0.13, 6500);
        pluck('triangle', f, 0.9, 0.1, 4000);
        this.tone(b, 'sine', f * 2.01, f * 2, 0.16, 0.05, t);
        break;
      case 'calliope': // whistles run on steam, never quite in tune
        this.hiss(b, 'bandpass', f * 3, f * 2, dur * 0.7, 0.05, t);
        this.reed('sine', f, dur * 0.72, 0.075, t, { from: 5000, peak: 6000, to: 5000, rise: 0.03, attack: 0.025, spread: 13 });
        this.reed('triangle', f * 2, dur * 0.72, 0.028, t, { from: 5000, peak: 6000, to: 5000, rise: 0.03, attack: 0.025, spread: 16 });
        break;
      case 'bottles': // blown across the top
        this.hiss(b, 'bandpass', f, f, Math.min(dur, 0.3), 0.3, t);
        this.reed('sine', f, dur * 0.8, 0.1, t, { from: 3000, peak: 4000, to: 3000, rise: 0.05, attack: 0.05, spread: 3 });
        this.tone(b, 'sine', f * 0.97, f, 0.1, 0.08, t);
        break;
      case 'steelpan':
        this.chime(b, f, Math.max(0.42, dur), 0.17, t, 2.003, 0.9);
        this.tone(b, 'sine', f * 2.4, f * 2, 0.22, 0.09, t);
        this.tone(b, 'sine', f * 3.01, f * 3.01, 0.12, 0.045, t);
        break;
      case 'harpsichord': // two quills to a note
        pluck('sawtooth', f, 0.5, 0.1, 9000);
        pluck('square', f * 2, 0.34, 0.035, 9000);
        this.hiss(b, 'highpass', 5000, 4000, 0.012, 0.1, t);
        break;
      case 'accordion':
        this.reed('sawtooth', f, dur * 0.92, 0.036, t, { from: 1400, peak: 2800, to: 2000, rise: 0.08, attack: 0.035, spread: 15 });
        this.reed('square', low, dur * 0.92, 0.024, t, { from: 1000, peak: 1900, to: 1400, rise: 0.08, attack: 0.035, spread: 9 });
        break;
      case 'talkbox': // the filter does the talking: 'wow'
        this.reed('sawtooth', low, dur * 0.88, 0.055, t, { from: 380, peak: 2300, to: 460, rise: Math.min(0.09, dur * 0.4), attack: 0.008, spread: 6, q: 11, bend: 0.94 });
        this.reed('square', f, dur * 0.8, 0.024, t, { from: 700, peak: 3000, to: 800, rise: Math.min(0.09, dur * 0.4), attack: 0.008, spread: 4, q: 7 });
        break;
      case 'harp': // a finger roll into each note
        pluck('triangle', low, 1.1, 0.13, 2600);
        pluck('triangle', f, 1.2, 0.17, 5200, t + 0.018);
        this.tone(b, 'sine', f * 2, f * 2, 0.5, 0.045, t + 0.03);
        break;
      case 'twang': // bent up to the note, with a slap of echo
        this.reed('sawtooth', low, dur * 0.9, 0.06, t, { from: 4200, peak: 4300, to: 700, rise: 0.006, attack: 0.003, spread: 3, q: 4, bend: 0.94, wobble: [5, 12] });
        pluck('sawtooth', low, 0.24, 0.05, 3000, t + len * 1.5);
        break;
      case 'pulse': // one square wave, and a second one answering
        this.tone(b, 'square', f, f, Math.max(0.1, dur * 0.8), 0.075, t);
        this.tone(b, 'square', f, f, len * 1.2, 0.024, t + len * 1.5);
        this.tone(b, 'square', f * 2, f, 0.03, 0.05, t);
        break;
      case 'clarinet': // hollow: only the odd harmonics
        this.reed('square', low, dur * 0.94, 0.07, t, { from: 500, peak: 1500, to: 1100, rise: 0.09, attack: 0.04, spread: 1, wobble: [4.6, 9] });
        this.hiss(b, 'bandpass', 1800, 1500, 0.05, 0.03, t);
        break;
      case 'overdrive': // a fifth on the bottom and everything turned up
        this.reed('sawtooth', low, dur * 0.94, 0.048, t, { from: 2600, peak: 4200, to: 2400, rise: 0.03, attack: 0.004, spread: 10, q: 2, bend: 0.95, wobble: [6, 16] });
        this.reed('square', low * 1.5, dur * 0.9, 0.022, t, { from: 2000, peak: 3400, to: 1700, rise: 0.03, attack: 0.004, spread: 8, q: 2 });
        break;
      case 'theremin': // slides into every note and trembles there
        this.reed('sine', f, dur * 0.98, 0.12, t, { from: 5000, peak: 6000, to: 5000, rise: 0.05, attack: 0.04, spread: 2, bend: 0.86, wobble: [6.2, 38] });
        this.reed('triangle', f, dur * 0.98, 0.03, t, { from: 3000, peak: 4000, to: 3000, rise: 0.05, attack: 0.04, spread: 6, bend: 0.86, wobble: [6.2, 38] });
        break;
      case 'oboe':
        this.reed('sawtooth', low, dur * 0.94, 0.055, t, { from: 800, peak: 1800, to: 1300, rise: 0.07, attack: 0.03, spread: 2, q: 5, wobble: [5.2, 13] });
        this.reed('square', low * 2, dur * 0.9, 0.012, t, { from: 1500, peak: 3200, to: 2200, rise: 0.07, attack: 0.03, spread: 2 });
        break;
    }
  }
  private drum(d: Drum, vol: number, t: number) {
    const b = this.musicBus;
    if (d === 'kick') this.tone(b, 'sine', 150, 42, 0.15, 0.42 * vol, t);
    else if (d === 'snare') { this.hiss(b, 'highpass', 1500, 2400, 0.11, 0.13 * vol, t); this.tone(b, 'triangle', 230, 140, 0.07, 0.1 * vol, t); }
    else if (d === 'clap') for (const q of [0, 0.011, 0.024]) this.hiss(b, 'bandpass', 1500, 1200, q ? 0.09 : 0.02, 0.17 * vol, t + q);
    else if (d === 'hat') this.hiss(b, 'highpass', 7500, 9000, 0.035, 0.05 * vol, t);
    else if (d === 'open') this.hiss(b, 'highpass', 6500, 8000, 0.2, 0.06 * vol, t);
    else if (d === 'ride') { this.hiss(b, 'highpass', 6800, 8200, 0.24, 0.035 * vol, t); this.chime(b, 3100, 0.12, 0.014 * vol, t, 1.41, 2); }
    else if (d === 'tamb') { this.hiss(b, 'highpass', 9000, 10500, 0.05, 0.055 * vol, t); this.tone(b, 'triangle', 6200, 6100, 0.03, 0.01 * vol, t); }
    else if (d === 'brush') this.hiss(b, 'bandpass', 2600, 3400, 0.13, 0.025 * vol, t);
    else this.tone(b, 'sine', 210, 90, 0.16, 0.26 * vol, t);
  }
  private playStep(s: Song, step: number, t: number, len: number) {
    const bar = step >> 4, i = step & 15, b = this.musicBus, root = s.chords[bar];
    const n = s.lead[bar][i];
    if (n !== '.') {
      const f = hz(degree(s.key + 12, parseInt(n, 16)));
      const solo = SOLOS[this.track!];
      if (s.soft) this.chime(b, f, 1.1, 0.16, t, 4, 1.1);
      else if (solo) {
        // Held until the next note, or nearly.
        let held = 1;
        while (i + held < 16 && s.lead[bar][i + held] === '.') held++;
        this.solo(solo, f, Math.min(held, 6) * len, len, t);
        this.chime(b, f, len * 2, 0.035, t, 2, 1);
      } else {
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
    if (s.kick[i] === 'x') this.tone(b, 'sine', 150, 42, 0.14, 0.42 * this.hush, t);
    if (s.snare[i] === 'x') { this.hiss(b, 'highpass', 1500, 2400, 0.11, 0.15 * this.hush, t); this.tone(b, 'triangle', 240, 140, 0.07, 0.12 * this.hush, t); }
    if (s.hat[i] === 'x') {
      if (s.tamb) this.drum('tamb', this.hush, t);
      else this.hiss(b, 'highpass', 7500, 9000, 0.035, 0.06 * this.hush, t);
    }
  }
}

export const audio = new Synth();
