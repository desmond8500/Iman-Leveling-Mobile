/** Vibration des compteurs de récitation, pour compter sans regarder l'écran. */
export function vibrate(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Pas de vibreur : sans importance.
  }
}

export const VIBRATE = { count: 18, step: [70, 50, 70], end: [90, 70, 90, 70, 160] };
