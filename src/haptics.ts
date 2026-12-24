import { save } from './storage';

/** iPhones have no vibration API, so the setting only appears where this is true. */
export const canBuzz = typeof navigator.vibrate === 'function' && matchMedia('(pointer: coarse)').matches;

let quietUntil = 0;
/** A short tap. Rapid repeats are dropped so auto-fire never becomes a drone. */
export function buzz(ms: number | number[]) {
  const now = performance.now();
  // Patterns mean you were hit: those always get through.
  const hit = Array.isArray(ms);
  if (!canBuzz || !save.haptics || !ms || (!hit && now < quietUntil)) return;
  quietUntil = now + (hit ? 600 : ms + 180);
  navigator.vibrate(ms);
}
