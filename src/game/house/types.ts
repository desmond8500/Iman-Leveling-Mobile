export type Facing = 'up' | 'down' | 'left' | 'right';
export type FloorId = 'rdc' | 'r1';

/** État de la maison décidé par l'application (Vue). */
export interface HouseViewState {
  avatarId: string;
  /** Rencontres déjà réussies (le « ! » devient un ✓). */
  cleared: string[];
  /** Lumière de l'heure posée sur la maison. */
  tint: { color: string; opacity: number };
  /** Animations coupées. */
  still: boolean;
  /** Multiplicateur de la vitesse de marche. */
  walkFactor: number;
  /** Une fenêtre est ouverte (dialogue) : le héros ne bouge plus. */
  frozen: boolean;
}

/** Position du héros, gardée entre deux visites tant que l'app reste ouverte. */
export interface HousePosition {
  floor: FloorId;
  x: number;
  y: number;
  face: Facing;
}

export interface HouseCallbacks {
  /** Le héros sort par la porte d'entrée. */
  exit: () => void;
  /** Le héros parle à un membre de la famille (rencontre du parcours). */
  talk: (encounterId: string, sprite: string) => void;
  /** Un habitant dit une phrase (sans rencontre). */
  say: (text: string, sprite: string) => void;
  /** Changement d'étage, ou nouvelle position (pour la garder). */
  moved: (pos: HousePosition) => void;
  ready: () => void;
}
