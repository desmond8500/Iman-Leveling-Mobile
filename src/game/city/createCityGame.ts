import type { HubPoint } from '@/data/hub';
import { createGame, type GameHandle } from '@/game/core/createGame';
import { CityScene } from './CityScene';
import type { CityCallbacks, CityViewState } from './types';

export interface CityGame extends GameHandle {
  scene: CityScene;
}

/** Crée le jeu Phaser de la ville du parcours dans `parent`. */
export function createCityGame(parent: HTMLElement, init: { state: CityViewState; callbacks: CityCallbacks; start: HubPoint }): CityGame {
  const scene = new CityScene(init);
  return { ...createGame(parent, scene), scene };
}
