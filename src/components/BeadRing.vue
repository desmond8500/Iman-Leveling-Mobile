<template>
  <!-- Anneau de perles : une perle par récitation, le compte au centre. -->
  <svg class="ring" :class="{ full }" viewBox="0 0 320 320" aria-hidden="true">
    <template v-if="ring.total > 1">
      <template v-for="(b, i) in positions" :key="i">
        <polygon v-if="ring.total <= 40" :class="['bead', { lit: i < ring.lit, last: i === ring.lit - 1 }]" :points="starPoints(b.x, b.y, 12)" />
        <circle v-else :class="['bead', { lit: i < ring.lit, last: i === ring.lit - 1 }]" :cx="b.x" :cy="b.y" r="3.8" />
      </template>
    </template>
    <polygon class="core" :points="starPoints(160, 160, 112)" />
    <text class="count" x="160" y="176" text-anchor="middle">{{ count }}</text>
    <text v-if="target !== null" class="target" x="160" y="204" text-anchor="middle">sur {{ target }}</text>
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { starPoints } from '@/components/arabic/star';
import { beads } from '@/utils/tasbih';

const props = defineProps<{ count: number; target: number | null; /** Objectif atteint : les perles changent de couleur. */ full?: boolean }>();
const ring = computed(() => beads(props.count, props.target));
const positions = computed(() =>
  Array.from({ length: ring.value.total }, (_, i) => {
    const a = (i * 2 * Math.PI) / ring.value.total;
    return { x: 160 + 144 * Math.sin(a), y: 160 - 144 * Math.cos(a) };
  }),
);
</script>

<style scoped>
.ring {
  overflow: visible;
}
.bead {
  fill: var(--iman-card);
  stroke: rgba(255, 255, 255, 0.2);
}
.bead.lit {
  fill: var(--iman-gold);
  stroke: var(--iman-gold);
}
.bead.last {
  transform-box: fill-box;
  transform-origin: center;
  animation: light 0.25s ease-out;
}
.full .bead.lit {
  fill: var(--iman-emerald);
}
.core {
  fill: var(--iman-card);
  stroke: var(--iman-gold);
  stroke-width: 2.5;
}
button:active .core {
  fill: var(--iman-card-done);
}
.full .core {
  stroke: var(--iman-emerald);
}
.count {
  font-size: 66px;
  font-weight: 800;
  fill: #fff;
}
.target {
  font-size: 17px;
  fill: var(--iman-text-soft);
}
@keyframes light {
  from {
    transform: scale(1.9);
  }
}
@media (prefers-reduced-motion: reduce) {
  .bead.last {
    animation: none;
  }
}
</style>
