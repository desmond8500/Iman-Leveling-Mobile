<template>
  <router-link to="/tabs/rpg" class="minimap" aria-label="Ouvrir la carte du parcours">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" fill="#4890e0" />
      <path d="M4 78 C6 56 12 46 26 40 C34 24 56 12 72 22 C88 30 96 46 94 64 C92 84 70 92 48 90 C26 94 8 92 4 78 Z" fill="#68b860" stroke="#f0e0a0" stroke-width="4" />
      <polyline :points="route" fill="none" stroke="#f8e8a8" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
      <g v-for="(p, i) in places" :key="p.id">
        <rect :x="p.map.x - 7" :y="p.map.y - 7" width="14" height="14" rx="3" :class="['spot', statusOf(i)]" />
      </g>
      <circle v-if="here" :cx="here.x" :cy="here.y" r="5" class="me" />
    </svg>
  </router-link>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { RpgPlace } from '@/utils/rpg';

/** Petite carte du parcours (en haut à droite de l'écran de jeu) : un point clignotant indique où tu es. */
const props = defineProps<{ places: readonly RpgPlace[]; statusOf: (i: number) => string; currentId?: string }>();

const route = computed(() => props.places.map((p) => `${p.map.x},${p.map.y}`).join(' '));
const here = computed(() => props.places.find((p) => p.id === props.currentId)?.map ?? null);
</script>

<style scoped>
.minimap {
  display: block;
  width: 62px;
  height: 62px;
  border: 3px solid var(--gba-frame-dark);
  border-radius: 8px;
  overflow: hidden;
  box-shadow: inset 0 0 0 2px var(--gba-frame-light), 0 3px 0 rgba(0, 0, 0, 0.35);
}
svg {
  display: block;
  width: 100%;
  height: 100%;
}
.spot {
  fill: #a0a0a8;
  stroke: #404048;
  stroke-width: 1.5;
}
.spot.open {
  fill: #f8d048;
}
.spot.cleared {
  fill: #e85838;
}
.me {
  fill: #f8f8f8;
  stroke: #e03030;
  stroke-width: 3;
  animation: blink 1s steps(2) infinite;
}
@keyframes blink {
  50% {
    opacity: 0.25;
  }
}
@media (prefers-reduced-motion: reduce) {
  .me {
    animation: none;
  }
}
</style>
