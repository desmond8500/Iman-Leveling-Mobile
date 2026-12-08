import { createGame, type GameHandle } from '@/game/core/createGame';
import { HouseScene } from './HouseScene';
import type { HouseCallbacks, HousePosition, HouseViewState } from './types';

export interface HouseGame extends GameHandle {
  scene: HouseScene;
}

/** Crée le jeu Phaser de la maison (vue de dessus, manette activée) dans `parent`. */
export function createHouseGame(parent: HTMLElement, init: { state: HouseViewState; callbacks: HouseCallbacks; start: HousePosition }): HouseGame {
  const scene = new HouseScene(init);
  return { ...createGame(parent, scene, { gamepad: true }), scene };
}
