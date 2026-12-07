import { onBeforeUnmount, ref } from 'vue';
import { useGameSettingsStore } from '@/stores/gameSettings';
import type { Point } from '@/utils/iso';
import { easeInOut, pathLength, pointAlong } from '@/utils/walk';

/**
 * Déplace un avatar le long d'une ligne brisée (animation requestAnimationFrame).
 * `speed` est en unités de la carte par seconde (multipliée par la vitesse des réglages du jeu). Si l'utilisateur préfère moins
 * d'animations, l'avatar saute directement à l'arrivée.
 */
export function useWalker(initial: Point) {
  const pos = ref<Point>({ ...initial });
  const walking = ref(false);
  const facing = ref<1 | -1>(1);
  /** Direction à l'écran du dernier pas : haut, bas, gauche ou droite. */
  const heading = ref<'up' | 'down' | 'left' | 'right'>('down');
  let frame = 0;

  const game = useGameSettingsStore();
  const reduced = () => game.reducedMotion;

  function place(p: Point) {
    cancelAnimationFrame(frame);
    walking.value = false;
    pos.value = { ...p };
  }

  function walk(points: Point[], speed: number): Promise<void> {
    cancelAnimationFrame(frame);
    if (points.length < 2 || reduced()) {
      if (points.length) pos.value = { ...points[points.length - 1] };
      walking.value = false;
      return Promise.resolve();
    }
    const duration = Math.max(0.35, pathLength(points) / (speed * game.walkFactor)) * 1000;
    const startX = points[0].x;
    walking.value = true;
    return new Promise((resolve) => {
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / duration);
        const p = pointAlong(points, easeInOut(t));
        const dx = p.x - pos.value.x;
        const dy = p.y - pos.value.y;
        if (Math.abs(dx) > 0.01) facing.value = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) heading.value = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
        pos.value = p;
        if (t < 1) frame = requestAnimationFrame(step);
        else {
          walking.value = false;
          resolve();
        }
      };
      pos.value = { x: startX, y: points[0].y };
      frame = requestAnimationFrame(step);
    });
  }

  onBeforeUnmount(() => cancelAnimationFrame(frame));
  return { pos, walking, facing, heading, walk, place };
}
