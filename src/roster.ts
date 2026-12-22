import { TOP_BOSSES, type Boss } from './bosses';
import { TUNING } from './config';
import { TOP_MIDS } from './minibosses';
import { MoonCarousel, Puffer, RockingHorse, WindUpWhale } from './sidebosses';

/** Who waits at the middle and the end of each stage, in running order. */
const MIDS = [TOP_MIDS[0], Puffer, TOP_MIDS[1], RockingHorse, TOP_MIDS[2]];
const BOSSES = [TOP_BOSSES[0], WindUpWhale, TOP_BOSSES[1], MoonCarousel, TOP_BOSSES[2]];
/** Hit points for each boss at loop 0. */
const BOSS_HP = [320, 240, 250, 270, 680];

export const midBoss = (stage: number, loop: number): Boss => new MIDS[stage](TUNING.midBoss.hp[stage], loop, TUNING.midBoss.loopGrowth);
export const stageBoss = (stage: number, loop: number): Boss => new BOSSES[stage](BOSS_HP[stage], loop);
