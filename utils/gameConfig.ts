import { MAZE_SIZES } from '../constants';

export const getMazeDimensions = (floor: number): { width: number; height: number } => {
  if (floor < 5) {
    return MAZE_SIZES.SMALL;
  }
  if (floor < 10) {
    return MAZE_SIZES.MEDIUM;
  }
  return MAZE_SIZES.LARGE;
};
