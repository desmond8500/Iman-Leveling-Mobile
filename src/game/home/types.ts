/** Ce que montre l'écran d'accueil du parcours (décidé par l'application). */
export interface HomeViewState {
  /** Nom affiché sur la carte du joueur. */
  name: string;
  level: number;
  /** « 620 / 1 200 » */
  xpText: string;
  /** Remplissage de la jauge d'expérience, 0..100. */
  xpPct: number;
  /** Hasanat gagnées, déjà formatées. */
  hasanat: string;
  /** Lieux terminés, « 1/3 ». */
  places: string;
  /** « Commencer » ou « Continuer ». */
  startLabel: string;
  avatarId: string;
  /** Animations coupées (réglages du jeu ou de l'appareil). */
  still: boolean;
  /** Marges de l'encoche et de la barre du bas (pixels CSS). */
  insets: { top: number; bottom: number };
}

export type HomeAction = 'start' | 'settings' | 'quit' | 'character';

export interface HomeCallbacks {
  action: (a: HomeAction) => void;
  ready: () => void;
}
