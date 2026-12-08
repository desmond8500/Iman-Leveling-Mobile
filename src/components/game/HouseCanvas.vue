<template>
  <div ref="host" class="house-canvas" aria-hidden="true">
    <p v-if="failed" class="house-failed">La maison n’a pas pu s’afficher sur cet appareil.</p>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, toRaw, watch } from 'vue';
import type { HouseGame } from '@/game/house/createHouseGame';
import type { HousePosition, HouseViewState } from '@/game/house/types';

/** La maison vue de dessus, dessinée par Phaser (moteur chargé à part, à la demande). */
const props = defineProps<{ state: HouseViewState; start: HousePosition }>();
const emit = defineEmits<{
  exit: [];
  talk: [id: string, sprite: string];
  say: [text: string, sprite: string];
  moved: [pos: HousePosition];
  failed: [];
}>();

const host = ref<HTMLElement | null>(null);
const failed = ref(false);
let game: HouseGame | null = null;
let observer: ResizeObserver | null = null;
let disposed = false;

const plain = (s: HouseViewState): HouseViewState => JSON.parse(JSON.stringify(toRaw(s))) as HouseViewState;

onMounted(async () => {
  try {
    const { createHouseGame } = await import('@/game/house/createHouseGame');
    if (disposed || !host.value) return;
    game = createHouseGame(host.value, {
      state: plain(props.state),
      start: { ...props.start },
      callbacks: {
        exit: () => emit('exit'),
        talk: (id, sprite) => emit('talk', id, sprite),
        say: (text, sprite) => emit('say', text, sprite),
        moved: (pos) => emit('moved', pos),
        ready: () => undefined,
      },
    });
    observer = new ResizeObserver(() => game?.resize());
    observer.observe(host.value);
  } catch (e) {
    console.error('Maison : Phaser indisponible', e);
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
  game?.scene.setKeyboard(false);
  game?.destroy();
  game = null;
});

defineExpose({
  /** Retour sur l'écran : le jeu reprend avec le clavier. */
  enter() {
    game?.resume();
    game?.scene.wake();
  },
  /** On quitte l'écran : pause, et le clavier est rendu à l'application. */
  pause() {
    game?.scene.setKeyboard(false);
    game?.pause();
  },
});
</script>

<style scoped>
/* Le canevas remplit toujours son conteneur */
.house-canvas {
  position: absolute;
  inset: 0;
  overflow: hidden;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.house-canvas :deep(canvas) {
  display: block;
}
.house-failed {
  position: absolute;
  inset: 40% 16px auto;
  margin: 0;
  color: #ffffff;
  font-weight: 800;
  text-align: center;
}
</style>
