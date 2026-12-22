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
  { name: 'TOY BOX BAY', side: true, look: 3, music: 'bay' },
  { name: 'ORIGAMI SKYWAY', side: false, look: 1, music: 'stage1' },
  { name: 'MOONLIT CARNIVAL', side: true, look: 4, music: 'carnival' },
  { name: 'NEON CANDY FACTORY', side: false, look: 2, music: 'stage2' },
];
export const LAST = COURSE.length - 1;
