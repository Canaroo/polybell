import { EnvironmentTheme } from '../types';

export const getEnvironmentTheme = (floor: number): EnvironmentTheme => {
  if (floor <= 5) {
    return EnvironmentTheme.DUNGEON;
  }
  if (floor <= 10) {
    return EnvironmentTheme.JUNGLE;
  }
  return EnvironmentTheme.HOSPITAL;
};
