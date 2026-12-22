import { save } from './storage';

/** iPhones have no vibration API, so the setting only appears where this is true. */
export const canBuzz = typeof navigator.vibrate === 'function' && matchMedia('(pointer: coarse)').matches;

let quietUntil = 0;
/** A short tap. Rapid repeats are dropped so auto-fire never becomes a drone. */
export function buzz(ms: number) {
  const now = performance.now();
  if (!canBuzz || !save.haptics || !ms || now < quietUntil) return;
  quietUntil = now + ms + 180;
  navigator.vibrate(ms);
}
