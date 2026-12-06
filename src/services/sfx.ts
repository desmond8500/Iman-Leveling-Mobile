import { useGameSettingsStore } from '@/stores/gameSettings';

/**
 * Petits effets sonores du jeu, synthétisés à la volée (aucun fichier audio).
 * Le volume et les vibrations suivent les réglages du jeu.
 */
export type Sfx = 'tap' | 'good' | 'bad' | 'level' | 'select';

/** Notes (Hz, durée en s) de chaque effet. */
const NOTES: Record<Sfx, Array<[number, number]>> = {
  tap: [[660, 0.05]],
  select: [
    [523, 0.06],
    [784, 0.08],
  ],
  good: [
    [523, 0.08],
    [659, 0.08],
    [784, 0.14],
  ],
  bad: [
    [330, 0.1],
    [247, 0.16],
  ],
  level: [
    [523, 0.08],
    [659, 0.08],
    [784, 0.08],
    [1047, 0.22],
  ],
};

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
  return ctx;
}

/** Joue un effet au volume réglé ; `volume` force un volume (aperçu dans les réglages). */
export function playSfx(name: Sfx, volume?: number) {
  const level = (volume ?? useGameSettingsStore().data.sfx) / 100;
  if (level <= 0) return;
  const ac = audio();
  if (!ac) return;
  let t = ac.currentTime;
  for (const [freq, dur] of NOTES[name]) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'square';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12 * level, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
    t += dur * 0.9;
  }
}

/** Vibration courte, seulement si le joueur l'a laissée active. */
export function buzz(pattern: number | number[]) {
  if (!useGameSettingsStore().data.vibration) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* vibration indisponible */
  }
}
