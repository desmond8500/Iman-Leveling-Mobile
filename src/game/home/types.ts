/** Ce que l'écran d'accueil du parcours doit savoir (décidé par l'application). */
export interface HomeViewState {
  /** Animations coupées (réglages du jeu ou de l'appareil). */
  still: boolean;
  /** Marges de l'encoche et de la barre du bas (pixels CSS). */
  insets: { top: number; bottom: number };
}

export type HomeAction = 'start' | 'settings' | 'quit';

export interface HomeCallbacks {
  action: (a: HomeAction) => void;
  ready: () => void;
}
