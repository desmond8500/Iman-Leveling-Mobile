/** Réglages propres au jeu du Parcours (indépendants des réglages de l'application). */
export type AnimationMode = 'auto' | 'on' | 'off';
/** Plein écran, fenêtré, ou laissé au choix de l'appareil. */
export type DisplayMode = 'fullscreen' | 'window' | 'auto';

export interface GameSettings {
  /** Volume des effets sonores, de 0 à 100 (0 = muet). */
  sfx: number;
  vibration: boolean;
  /** auto = suit le réglage « réduire les animations » de l'appareil. */
  animations: AnimationMode;
  /** Vrai si le mode d'affichage est « plein écran » (gardé pour les anciennes sauvegardes). */
  fullscreen: boolean;
  display: DisplayMode;
  /** Afficher les astuces et conseils du jeu. */
  tips: boolean;
  /** Vitesse d'écriture des dialogues : 1 lente, 2 normale, 3 rapide. */
  textSpeed: 1 | 2 | 3;
  /** Vitesse de marche du personnage : 1 lente, 2 normale, 3 rapide. */
  walkSpeed: 1 | 2 | 3;
  /** La ville suit l'heure réelle (nuit, horaires d'ouverture, foule). */
  realtimeWorld: boolean;
}

export const defaultGameSettings = (): GameSettings => ({
  sfx: 70,
  vibration: true,
  animations: 'auto',
  fullscreen: false,
  display: 'auto',
  tips: true,
  textSpeed: 2,
  walkSpeed: 2,
  realtimeWorld: true,
});

const level = (v: unknown, fallback: 1 | 2 | 3): 1 | 2 | 3 => (v === 1 || v === 2 || v === 3 ? v : fallback);

/** Remet en forme des réglages lus sur l'appareil (valeurs manquantes ou altérées). */
export function normalizeGameSettings(raw: unknown): GameSettings {
  const base = defaultGameSettings();
  if (typeof raw !== 'object' || raw === null) return base;
  const s = raw as Partial<Record<keyof GameSettings, unknown>>;
  const display: DisplayMode =
    s.display === 'fullscreen' || s.display === 'window' || s.display === 'auto' ? s.display : s.fullscreen === true ? 'fullscreen' : 'auto';
  return {
    sfx: typeof s.sfx === 'number' && Number.isFinite(s.sfx) ? Math.round(Math.min(100, Math.max(0, s.sfx))) : base.sfx,
    vibration: typeof s.vibration === 'boolean' ? s.vibration : base.vibration,
    animations: s.animations === 'on' || s.animations === 'off' || s.animations === 'auto' ? s.animations : base.animations,
    fullscreen: display === 'fullscreen',
    display,
    tips: typeof s.tips === 'boolean' ? s.tips : base.tips,
    textSpeed: level(s.textSpeed, base.textSpeed),
    walkSpeed: level(s.walkSpeed, base.walkSpeed),
    realtimeWorld: typeof s.realtimeWorld === 'boolean' ? s.realtimeWorld : base.realtimeWorld,
  };
}

/** Caractères par seconde des dialogues selon le réglage. */
export const TEXT_SPEEDS: Record<1 | 2 | 3, number> = { 1: 25, 2: 45, 3: 90 };
/** Multiplicateur de la vitesse de marche selon le réglage. */
export const WALK_FACTORS: Record<1 | 2 | 3, number> = { 1: 0.7, 2: 1, 3: 1.6 };

/** Vrai si les animations du jeu doivent être coupées. */
export function animationsOff(mode: AnimationMode, systemReduced: boolean): boolean {
  return mode === 'off' || (mode === 'auto' && systemReduced);
}
