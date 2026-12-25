import { Capacitor, registerPlugin } from '@capacitor/core';
import { useSettingsStore } from '@/stores/settings';

/**
 * Vibreur. Sur Android, le navigateur intégré classe ses vibrations en « retour tactile » : elles sont
 * muettes dès que ce réglage du téléphone est coupé. On passe donc par le vibreur lui-même (plugin
 * natif « Vibreur », voir VibreurPlugin.java).
 */
interface VibreurPlugin {
  vibrate(options: { pattern: number[] }): Promise<void>;
}
const native = registerPlugin<VibreurPlugin>('Vibreur');

/** Durées en ms : vibration, pause, vibration… */
export function pulse(pattern: number | number[]) {
  const list = Array.isArray(pattern) ? pattern : [pattern];
  if (Capacitor.getPlatform() === 'android') {
    void native.vibrate({ pattern: list }).catch(() => undefined);
    return;
  }
  try {
    navigator.vibrate?.(list);
  } catch {
    // Pas de vibreur : sans importance.
  }
}

/** Vibration des compteurs de récitation, pour compter sans regarder l'écran ; se coupe dans les Paramètres. */
export function vibrate(pattern: number | number[]) {
  if (useSettingsStore().vibration) pulse(pattern);
}

/** En dessous d'environ 30 ms, beaucoup de moteurs de téléphone n'ont pas le temps de se lancer. */
export const VIBRATE = { count: 40, step: [120, 70, 120], end: [150, 80, 150, 80, 300] };
