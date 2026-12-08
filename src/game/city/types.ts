import type { HubBackground, HubPoint } from '@/data/hub';
import type { Crowd } from '@/utils/cityTime';

/** Ce que montre le panneau d'un bâtiment : lieu en cours, terminé, verrouillé, simple lien ou fermé. */
export type BuildingLook = 'open' | 'cleared' | 'locked' | 'link' | 'closed';

/** Un passant de la ville (pieds en `at`). */
export interface CityCrowdMember {
  key: string;
  at: HubPoint;
  sprite: string;
  /** Image dont l'ombre est déjà dessinée. */
  ownShadow: boolean;
  /** Décalage de l'animation de respiration. */
  phase: number;
  facing: 1 | -1;
}

/** État de la ville décidé par l'application (Vue) et dessiné par la scène Phaser. */
export interface CityViewState {
  background: HubBackground;
  /** Ciel de nuit (lune, étoiles, pas d'oiseaux ni de pigeons). */
  night: boolean;
  /** Lampadaires allumés. */
  lit: boolean;
  /** Façades des bâtiments fermés assombries. */
  dark: boolean;
  /** Fréquentation du parc. */
  park: Crowd;
  buildings: Record<string, BuildingLook>;
  selectedId: string;
  crowd: CityCrowdMember[];
  avatarId: string;
  /** Animations coupées (réglages du jeu ou de l'appareil). */
  still: boolean;
  /** Multiplicateur de la vitesse de marche (réglages du jeu). */
  walkFactor: number;
}

/** Ce que la scène signale à l'application. */
export interface CityCallbacks {
  /** Un bâtiment a été touché. */
  building: (id: string) => void;
  /** L'imam a été touché. */
  imam: () => void;
  /** Le tableau de la maison a été touché. */
  house: () => void;
  /** Les images sont chargées, la ville est affichée. */
  ready: () => void;
}
