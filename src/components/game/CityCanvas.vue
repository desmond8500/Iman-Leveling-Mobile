<template>
  <div ref="host" class="city-canvas" aria-hidden="true">
    <p v-if="failed" class="city-failed">La ville n’a pas pu s’afficher sur cet appareil.</p>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, toRaw, watch } from 'vue';
import type { HubPoint } from '@/data/hub';
import type { CityGame } from '@/game/city/createCityGame';
import type { CityViewState } from '@/game/city/types';

/**
 * La ville du parcours, dessinée par Phaser dans un canevas. Le moteur est chargé à part
 * (import dynamique) pour ne pas alourdir le reste de l'application.
 */
const props = defineProps<{
  state: CityViewState;
  /** Position de départ du joueur. */
  start: HubPoint;
}>();
const emit = defineEmits<{
  building: [id: string];
  imam: [];
  house: [];
  ready: [];
}>();

const host = ref<HTMLElement | null>(null);
const failed = ref(false);
let game: CityGame | null = null;
let observer: ResizeObserver | null = null;
let disposed = false;
/** Position voulue avant que le jeu soit prêt. */
let early: HubPoint | null = null;

/** Copie simple (sans proxy Vue) de l'état, pour la scène. */
const plain = (s: CityViewState): CityViewState => JSON.parse(JSON.stringify(toRaw(s))) as CityViewState;

onMounted(async () => {
  try {
    const { createCityGame } = await import('@/game/city/createCityGame');
    if (disposed || !host.value) return;
    game = createCityGame(host.value, {
      state: plain(props.state),
      start: early ?? props.start,
      callbacks: {
        building: (id) => emit('building', id),
        imam: () => emit('imam'),
        house: () => emit('house'),
        ready: () => emit('ready'),
      },
    });
    observer = new ResizeObserver(() => game?.resize());
    observer.observe(host.value);
  } catch (e) {
    console.error('Ville du parcours : Phaser indisponible', e);
    failed.value = true;
  }
});

watch(
  () => props.state,
  (s) => game?.scene.setState(plain(s)),
  { deep: true },
);

onBeforeUnmount(() => {
  disposed = true;
  observer?.disconnect();
  game?.destroy();
  game = null;
});

/** Le joueur marche le long du trajet ; résolu à l'arrivée. */
function walk(points: HubPoint[], speed: number): Promise<void> {
  if (game) return game.scene.walk(points, speed);
  if (points.length) early = { ...points[points.length - 1] };
  return Promise.resolve();
}
function place(p: HubPoint) {
  if (game) game.scene.place(p);
  else early = { ...p };
}
function focus(p: HubPoint, smooth = false) {
  game?.scene.focus(p, smooth);
}
function pos(): HubPoint {
  return game?.scene.playerPos ?? early ?? { ...props.start };
}
function pause() {
  game?.pause();
}
function resume() {
  game?.resume();
}

defineExpose({ walk, place, focus, pos, pause, resume });
</script>

<style scoped>
/* Le canevas remplit toujours son conteneur (sinon il peut se retrouver sans hauteur) */
.city-canvas {
  position: absolute;
  inset: 0;
  overflow: hidden;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.city-canvas :deep(canvas) {
  display: block;
}
.city-failed {
  position: absolute;
  inset: 40% 16px auto;
  margin: 0;
  color: #ffffff;
  font-weight: 800;
  text-align: center;
}
</style>
