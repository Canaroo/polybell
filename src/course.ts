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
  { name: 'NEW YORK CITY', side: true, look: 11, music: 'nyc' },
  { name: 'DETROIT, MICHIGAN', side: false, look: 12, music: 'detroit' },
  { name: 'LOS ANGELES', side: true, look: 13, music: 'la' },
  { name: 'BLUE PLATE DINER', side: false, look: 16, music: 'diner' },
  { name: 'TOY BOX BAY', side: true, look: 3, music: 'bay' },
  { name: 'ORIGAMI SKYWAY', side: false, look: 1, music: 'stage1' },
  { name: 'CARTRIDGE KINGDOM', side: true, look: 14, music: 'cartridge' },
  { name: 'THE PAINTBOX GALLERY', side: false, look: 15, music: 'gallery' },
  { name: 'MOONLIT CARNIVAL', side: true, look: 4, music: 'carnival' },
  { name: 'NEON CANDY FACTORY', side: false, look: 2, music: 'stage2' },
  { name: 'BATHTUB REEF', side: true, look: 5, music: 'reef' },
  { name: 'CLOCKWORK GARDEN', side: false, look: 6, music: 'garden' },
  { name: 'FROSTING PEAKS', side: true, look: 7, music: 'frost' },
  { name: 'MIDNIGHT ARCADE', side: false, look: 8, music: 'arcade' },
  { name: 'THUNDER ROCK FESTIVAL', side: true, look: 18, music: 'festival' },
  { name: 'HOLIDAY MASH-UP', side: false, look: 19, music: 'holiday' },
  { name: 'STORYBOOK LIBRARY', side: true, look: 17, music: 'library' },
  { name: 'THE GRAND MUSIC BOX', side: true, look: 9, music: 'finale' },
];
export const LAST = COURSE.length - 1;
/**
 * How hard a stage pushes, 0 to about 9. The four cities and the diner after
 * them share a step; from there it climbs steadily to the Grand Music Box.
 */
export const tier = (stage: number) => (stage > 4 ? 1 + (stage - 5) * 0.6 : Math.min(stage, 1));
/** Which way later loops turn a stage's colours. Sand and brick would turn the red of enemy fire, so they go the other way. */
export const turning = (look: number, loop: number) => ([10, 11, 12, 13, 16, 17].includes(look) ? -loop : loop);
