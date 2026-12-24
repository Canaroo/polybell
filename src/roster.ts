import { TOP_BOSSES, type Boss } from './bosses';
import { TUNING } from './config';
import { HollywoodDiva, HotDogCart, MovieCamera, MuscleCar, PigeonKing, RobotArm } from './citybosses';
import { BigBoot, SheriffRattler } from './desert';
import { BigBadBook, Bookworm, CartridgeChomper, CountPumpkinclaus, DrumKit, Headliner, Masterpiece, MerryMashUp, PixelDragon, ThePalette, TripleDecker, WaffleIron } from './guestbosses';
import { AdmiralDuck, ClawMachine, GrandMusicBox, Joystick, Nutcracker, OctoPlush, Penguin, QueenBumble, Snail, SnowGlobe } from './latebosses';
import { TOP_MIDS } from './minibosses';
import { MoonCarousel, Puffer, RockingHorse, WindUpWhale } from './sidebosses';

/** Who waits at the middle and the end of each stage, in running order. */
const MIDS = [
  TOP_MIDS[0], BigBoot, HotDogCart, RobotArm, MovieCamera, WaffleIron, Puffer, TOP_MIDS[1], CartridgeChomper, ThePalette,
  RockingHorse, TOP_MIDS[2], OctoPlush, Snail, Penguin, Joystick, DrumKit, CountPumpkinclaus, Bookworm, Nutcracker,
];
const BOSSES = [
  TOP_BOSSES[0], SheriffRattler, PigeonKing, MuscleCar, HollywoodDiva, TripleDecker, WindUpWhale, TOP_BOSSES[1], PixelDragon, Masterpiece,
  MoonCarousel, TOP_BOSSES[2], AdmiralDuck, QueenBumble, SnowGlobe, ClawMachine, Headliner, MerryMashUp, BigBadBook, GrandMusicBox,
];

/** How long its fight is meant to be. */
const paced = (b: Boss, [first, more]: number[], stage: number) => {
  b.lasts = first + more * stage;
  return b;
};
export const midBoss = (stage: number, loop: number) => paced(new MIDS[stage](TUNING.midBoss.hp[stage], loop, TUNING.midBoss.loopGrowth), TUNING.bout.mini, stage);
export const stageBoss = (stage: number, loop: number) => paced(new BOSSES[stage](TUNING.bossHp[stage], loop), TUNING.bout.boss, stage);
