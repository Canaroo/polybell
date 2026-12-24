import type { Track } from './audio';

/**
 * Every stage that isn't a city plays its tune on an instrument of its own.
 * The notes, the beat and the bass are the same as ever; only the voice that
 * carries the melody belongs to the place. See `Synth.solo` for how each is made.
 */
export type Solo =
  | 'recorder' | 'kazoo' | 'koto' | 'calliope' | 'bottles' | 'steelpan' | 'harpsichord' | 'accordion' | 'talkbox' | 'harp'
  | 'twang' | 'pulse' | 'clarinet' | 'overdrive' | 'theremin' | 'oboe';
export const SOLOS: Partial<Record<Exclude<Track, null>, Solo>> = {
  stage0: 'recorder',
  diner: 'twang',
  bay: 'kazoo',
  stage1: 'koto',
  cartridge: 'pulse',
  gallery: 'clarinet',
  carnival: 'calliope',
  stage2: 'bottles',
  reef: 'steelpan',
  garden: 'harpsichord',
  frost: 'accordion',
  arcade: 'talkbox',
  festival: 'overdrive',
  holiday: 'theremin',
  library: 'oboe',
  finale: 'harp',
};
/** How far each is turned up or down, measured so that they all carry over the band equally. */
export const LEVELS: Record<Solo, number> = {
  recorder: 0.79, twang: 1.24, kazoo: 0.79, koto: 0.79, pulse: 2.48, clarinet: 0.58, calliope: 0.70, bottles: 0.60, steelpan: 0.99, harpsichord: 2.0, accordion: 1.29, talkbox: 0.83, overdrive: 0.95, theremin: 0.40, oboe: 0.94, harp: 0.68,
};
