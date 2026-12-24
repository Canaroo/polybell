import type { Track } from './audio';

/** The running order. Everything that depends on "which stage" looks here. */
export interface Leg {
  name: string;
  /** Flown sideways: the ship faces right, with the ground along the bottom. */
  side: boolean;
  /** Index into the palettes in `draw.ts` and the painters in `scenery.ts`. */
  look: number;
  music: Exclude<Track, null>;
}
export const COURSE: Leg[] = [
  { name: 'PASTEL PLAYGROUND', side: false, look: 0, music: 'stage0' },
  { name: 'EL PASO, TEXAS', side: true, look: 10, music: 'paso' },
  { name: 'TOY BOX BAY', side: true, look: 3, music: 'bay' },
  { name: 'ORIGAMI SKYWAY', side: false, look: 1, music: 'stage1' },
  { name: 'MOONLIT CARNIVAL', side: true, look: 4, music: 'carnival' },
  { name: 'NEON CANDY FACTORY', side: false, look: 2, music: 'stage2' },
  { name: 'BATHTUB REEF', side: true, look: 5, music: 'reef' },
  { name: 'CLOCKWORK GARDEN', side: false, look: 6, music: 'garden' },
  { name: 'FROSTING PEAKS', side: true, look: 7, music: 'frost' },
  { name: 'MIDNIGHT ARCADE', side: false, look: 8, music: 'arcade' },
  { name: 'THE GRAND MUSIC BOX', side: true, look: 9, music: 'finale' },
];
export const LAST = COURSE.length - 1;
/**
 * How hard a stage pushes, 0-9. El Paso and Toy Box Bay share a step, so
 * everything after them is as tough as it was tuned to be.
 */
export const tier = (stage: number) => (stage > 1 ? stage - 1 : stage);
