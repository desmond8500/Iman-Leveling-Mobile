import Phaser from 'phaser';
import type { HubPoint } from '@/data/hub';
import { CityScene } from './CityScene';
import type { CityCallbacks, CityViewState } from './types';

/** Densité de pixels utilisée pour le canevas (limitée pour garder 60 images/s sur les petits téléphones). */
const pixelRatio = () => Math.min(2, Math.max(1, window.devicePixelRatio || 1));

export interface CityGame {
  scene: CityScene;
  /** À appeler quand le conteneur change de taille. */
  resize: () => void;
  pause: () => void;
  resume: () => void;
  destroy: () => void;
}

/**
 * Crée le jeu Phaser de la ville dans `parent`. Le canevas est rendu à la densité de l'écran
 * (net sur téléphone) puis affiché à la taille du conteneur.
 */
export function createCityGame(parent: HTMLElement, init: { state: CityViewState; callbacks: CityCallbacks; start: HubPoint }): CityGame {
  const size = () => {
    const r = pixelRatio();
    return { w: Math.max(1, Math.round(parent.clientWidth * r)), h: Math.max(1, Math.round(parent.clientHeight * r)), r };
  };
  const first = size();
  const scene = new CityScene(init);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: first.w,
    height: first.h,
    backgroundColor: '#0f3a31',
    banner: false,
    audio: { noAudio: true },
    disableContextMenu: true,
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / first.r },
    render: { antialias: true, powerPreference: 'low-power' },
    scene: [scene],
  });

  let last = `${first.w}x${first.h}`;
  const resize = () => {
    const s = size();
    const sig = `${s.w}x${s.h}`;
    if (sig === last) return;
    last = sig;
    game.scale.setZoom(1 / s.r);
    game.scale.resize(s.w, s.h);
    if (scene.sys?.isActive()) scene.fit(s.w, s.h);
  };

  return {
    scene,
    resize,
    pause: () => game.pause(),
    resume: () => game.resume(),
    destroy: () => game.destroy(true),
  };
}
