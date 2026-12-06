<template>
  <svg
    class="csprite"
    :class="[anim, { portrait }]"
    :viewBox="portrait ? '0 0 100 100' : `0 0 ${CHAR_W} ${CHAR_H}`"
    preserveAspectRatio="xMidYMax meet"
    :width="w"
    :height="h"
    :style="{ '--d': `${-phase * 0.37}s` }"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
  >
    <image v-if="portrait" :href="characterImage(id, 'portrait')" width="100" height="100" />
    <g v-else :transform="mirrored ? `translate(${CHAR_W} 0) scale(-1 1)` : undefined">
      <template v-if="anim === 'walk'">
        <image class="f1" :href="characterImage(id, 'side')" :width="CHAR_W" :height="CHAR_H" />
        <image class="f2" :href="characterImage(id, 'walk')" :width="CHAR_W" :height="CHAR_H" />
      </template>
      <image v-else class="body" :href="characterImage(id, anim)" :width="CHAR_W" :height="CHAR_H" />
    </g>
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { CHAR_H, CHAR_W, characterImage } from '@/data/characters';

/**
 * Personnage jouable en image. Mêmes réglages que VectorSprite : `px` fixe la taille
 * (largeur = 16 × px, hauteur = 25 × px, ancré aux pieds), `facing` = -1 le tourne vers la gauche.
 */
const props = withDefaults(
  defineProps<{
    id: string;
    anim?: 'idle' | 'walk' | 'happy' | 'back';
    px?: number;
    facing?: 1 | -1;
    phase?: number;
    label?: string;
    portrait?: boolean;
    size?: number;
  }>(),
  { anim: 'idle', px: 3, facing: 1, phase: 0, label: undefined, portrait: false, size: undefined },
);

/** Les poses de profil sont dessinées tournées vers la gauche. */
const mirrored = computed(() => props.anim === 'walk' && props.facing > 0);
const w = computed(() => (props.portrait ? (props.size ?? 16 * props.px) : 16 * props.px));
const h = computed(() => (props.portrait ? (props.size ?? 16 * props.px) : 25 * props.px));
</script>

<style scoped>
.csprite {
  overflow: visible;
}
.csprite g,
.csprite image {
  transform-box: fill-box;
}
.idle .body {
  transform-origin: 50% 100%;
  animation: breathe 2.4s ease-in-out infinite;
  animation-delay: var(--d);
}
.happy .body {
  transform-origin: 50% 100%;
  animation: hop 0.9s ease-in-out infinite;
  animation-delay: var(--d);
}
.walk .f1 {
  animation: frame 0.36s steps(1) infinite;
  animation-delay: var(--d);
}
.walk .f2 {
  animation: frame 0.36s steps(1) infinite reverse;
  animation-delay: var(--d);
}
@keyframes frame {
  0% {
    opacity: 1;
  }
  50% {
    opacity: 0;
  }
}
@keyframes breathe {
  50% {
    transform: scale(1.015, 0.985);
  }
}
@keyframes hop {
  50% {
    transform: translateY(-6%);
  }
}
/* Animations coupées dans les réglages du jeu : une seule image de marche */
:global(html.game-still) .walk .f2 {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .body,
  .f1 {
    animation: none;
  }
  .f2 {
    animation: none;
    opacity: 0;
  }
}
</style>
