/** État de la carte du monde décidé par l'application (Vue). */
export interface WorldViewState {
  /** Lieux ouverts (les autres portent un cadenas). */
  open: string[];
  /** Lieu de la quête en cours (marqué d'un « ! »). */
  quest: string;
  /** Lieu choisi (illuminé). */
  picked: string;
  /** Portrait du héros (adresse de l'image). */
  portrait: string;
  /** Lumière de l'heure posée sur la carte. */
  tint: { color: string; opacity: number };
  /** Animations coupées. */
  still: boolean;
}

export interface WorldCallbacks {
  place: (id: string) => void;
  ready: () => void;
}
