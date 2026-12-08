import { createGame, type GameHandle } from '@/game/core/createGame';
import { WorldScene } from './WorldScene';
import type { WorldCallbacks, WorldViewState } from './types';

export interface WorldGame extends GameHandle {
  scene: WorldScene;
}

/** Crée le jeu Phaser de la carte du monde dans `parent`. */
export function createWorldGame(parent: HTMLElement, init: { state: WorldViewState; callbacks: WorldCallbacks }): WorldGame {
  const scene = new WorldScene(init);
  return { ...createGame(parent, scene), scene };
}
