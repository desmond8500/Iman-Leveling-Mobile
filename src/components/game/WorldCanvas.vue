<template>
  <div ref="host" class="world-canvas" aria-hidden="true">
    <p v-if="failed" class="world-failed">La carte du monde n’a pas pu s’afficher sur cet appareil.</p>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, toRaw, watch } from 'vue';
import type { WorldGame } from '@/game/world/createWorldGame';
import type { WorldViewState } from '@/game/world/types';

/** Carte du monde dessinée par Phaser (moteur chargé à part, à la demande). */
const props = defineProps<{ state: WorldViewState }>();
const emit = defineEmits<{ place: [id: string]; ready: []; failed: [] }>();

const host = ref<HTMLElement | null>(null);
const failed = ref(false);
let game: WorldGame | null = null;
let observer: ResizeObserver | null = null;
let disposed = false;

const plain = (s: WorldViewState): WorldViewState => JSON.parse(JSON.stringify(toRaw(s))) as WorldViewState;

onMounted(async () => {
  try {
    const { createWorldGame } = await import('@/game/world/createWorldGame');
    if (disposed || !host.value) return;
    game = createWorldGame(host.value, {
      state: plain(props.state),
      callbacks: {
        place: (id) => emit('place', id),
        ready: () => emit('ready'),
      },
    });
    observer = new ResizeObserver(() => game?.resize());
    observer.observe(host.value);
  } catch (e) {
    console.error('Carte du monde : Phaser indisponible', e);
    failed.value = true;
    emit('failed');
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

defineExpose({
  /** Retour sur l'écran : le jeu reprend. */
  enter() {
    game?.resume();
  },
  pause() {
    game?.pause();
  },
});
</script>

<style scoped>
/* Le canevas remplit toujours son conteneur (sinon il peut se retrouver sans hauteur) */
.world-canvas {
  position: absolute;
  inset: 0;
  overflow: hidden;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.world-canvas :deep(canvas) {
  display: block;
}
.world-failed {
  position: absolute;
  inset: 40% 16px auto;
  margin: 0;
  color: #ffffff;
  font-weight: 800;
  text-align: center;
}
</style>
