import { createGame, type GameHandle } from '@/game/core/createGame';
import { HomeScene } from './HomeScene';
import type { HomeCallbacks, HomeViewState } from './types';

export interface HomeGame extends GameHandle {
  scene: HomeScene;
}

/** Crée le jeu Phaser de l'écran d'accueil du parcours dans `parent`. */
export function createHomeGame(parent: HTMLElement, init: { state: HomeViewState; callbacks: HomeCallbacks }): HomeGame {
  const scene = new HomeScene(init);
  return { ...createGame(parent, scene), scene };
}
