<template>
  <div ref="host" class="home-canvas" aria-hidden="true">
    <p v-if="failed" class="home-failed">L’écran du parcours n’a pas pu s’afficher sur cet appareil.</p>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, toRaw, watch } from 'vue';
import type { HomeGame } from '@/game/home/createHomeGame';
import type { HomeAction, HomeViewState } from '@/game/home/types';

/** Écran d'accueil du parcours dessiné par Phaser (moteur chargé à part, à la demande). */
const props = defineProps<{ state: HomeViewState }>();
const emit = defineEmits<{ action: [a: HomeAction]; ready: []; failed: [] }>();

const host = ref<HTMLElement | null>(null);
const failed = ref(false);
let game: HomeGame | null = null;
let observer: ResizeObserver | null = null;
let disposed = false;

const plain = (s: HomeViewState): HomeViewState => JSON.parse(JSON.stringify(toRaw(s))) as HomeViewState;

onMounted(async () => {
  try {
    const { createHomeGame } = await import('@/game/home/createHomeGame');
    if (disposed || !host.value) return;
    game = createHomeGame(host.value, {
      state: plain(props.state),
      callbacks: {
        action: (a) => emit('action', a),
        ready: () => emit('ready'),
      },
    });
    observer = new ResizeObserver(() => game?.resize());
    observer.observe(host.value);
  } catch (e) {
    console.error('Accueil du parcours : Phaser indisponible', e);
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
  /** Retour sur l'écran : le jeu reprend et rejoue l'entrée. */
  enter() {
    game?.resume();
    game?.scene.enter();
  },
  pause() {
    game?.pause();
  },
});
</script>

<style scoped>
/* Le canevas remplit toujours son conteneur (sinon il peut se retrouver sans hauteur) */
.home-canvas {
  position: absolute;
  inset: 0;
  overflow: hidden;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.home-canvas :deep(canvas) {
  display: block;
}
.home-failed {
  position: absolute;
  inset: 40% 16px auto;
  margin: 0;
  color: #ffffff;
  font-weight: 800;
  text-align: center;
}
</style>
