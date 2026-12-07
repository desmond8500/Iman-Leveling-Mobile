<template>
  <svg
    class="csprite"
    :class="[anim, { portrait }]"
    :viewBox="portrait ? '0 0 100 100' : `0 0 ${set.w} ${set.h}`"
    preserveAspectRatio="xMidYMax meet"
    :width="w"
    :height="h"
    :style="{ '--d': `${-phase * 0.37}s` }"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
  >
    <image v-if="portrait" :href="(mood && set.moods?.[mood]) || set.portrait" width="100" height="100" />
    <g v-else :transform="mirrored ? `translate(${set.w} 0) scale(-1 1)` : undefined">
      <template v-if="anim === 'walk' && dirFrames">
        <image v-for="(src, i) in dirFrames" :key="src" class="f4" :style="{ animationDelay: `calc(var(--d) - ${i * 0.13}s)` }" :href="src" :width="set.w" :height="set.h" />
      </template>
      <template v-else-if="anim === 'walk'">
        <image class="f1" :href="set.walk[0]" :width="set.w" :height="set.h" />
        <image class="f2" :href="set.walk[1]" :width="set.w" :height="set.h" />
      </template>
      <image v-else class="body" :href="frame" :width="set.w" :height="set.h" />
    </g>
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { spriteSet, type Heading } from '@/data/characters';

/**
 * Personnage en image, joueur ou PNJ. Mêmes réglages que VectorSprite : `px` fixe la taille
 * (largeur = 16 × px, hauteur = 25 × px, ancré aux pieds), `facing` = -1 le tourne vers la gauche.
 * `turned` le montre de profil, tourné vers `facing` (un PNJ qui regarde le joueur).
 */
const props = withDefaults(
  defineProps<{
    id: string;
    anim?: 'idle' | 'walk' | 'happy' | 'back' | 'turned' | 'talk';
    /** Expression du portrait (PNJ qui en ont plusieurs). */
    mood?: 'heureux' | 'reflechi' | 'surpris' | 'inquiet' | 'sourire';
    px?: number;
    facing?: 1 | -1;
    phase?: number;
    label?: string;
    portrait?: boolean;
    size?: number;
    /** Direction de la marche (héros) ; sinon gauche ou droite selon `facing`. */
    heading?: Heading;
  }>(),
  { anim: 'idle', px: 3, facing: 1, phase: 0, label: undefined, portrait: false, size: undefined, heading: undefined, mood: undefined },
);

const set = computed(() => spriteSet(props.id));
const frame = computed(() => {
  switch (props.anim) {
    case 'happy':
      return set.value.happy;
    case 'back':
      return set.value.back;
    case 'turned':
      return set.value.turned;
    case 'talk':
      return set.value.talk ?? set.value.idle;
    default:
      return set.value.idle;
  }
});
/** Héros : les quatre images de la marche dans la direction suivie. */
const dirFrames = computed(() => {
  const dirs = set.value.walkDirs;
  if (!dirs) return null;
  return dirs[props.heading ?? (props.facing > 0 ? 'right' : 'left')];
});
/** Les poses de profil ont un sens dessiné : on les retourne pour regarder vers `facing`
    (sauf la marche des héros, dessinée dans chaque direction). */
const mirrored = computed(() => {
  if (props.anim === 'walk' && dirFrames.value) return false;
  return (props.anim === 'walk' || props.anim === 'turned') && props.facing !== set.value.turnedFaces;
});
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
.idle .body,
.talk .body,
.turned .body {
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
/* Marche des héros : quatre images, chacune visible un quart du cycle */
.walk .f4 {
  opacity: 0;
  animation: frame4 0.52s steps(1) infinite;
}
@keyframes frame4 {
  0% {
    opacity: 1;
  }
  25% {
    opacity: 0;
  }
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
:global(html.game-still) .walk .f2,
:global(html.game-still) .walk .f4 {
  opacity: 0;
}
:global(html.game-still) .walk .f4:first-child {
  opacity: 1;
}
@media (prefers-reduced-motion: reduce) {
  .body,
  .f1 {
    animation: none;
  }
  .f2,
  .f4 {
    animation: none;
    opacity: 0;
  }
  .f4:first-child {
    opacity: 1;
  }
}
</style>
