<template>
  <svg class="mosaic" :class="{ full: placed === pieces.length }" viewBox="0 0 200 200" role="img" :aria-label="label">
    <polygon class="frame" :points="starPoints(C, C, 98, 5, 0.79)" />
    <line v-for="p in pieces" :key="`l${p.id}`" class="line" v-bind="p.line" />
    <g v-for="p in pieces" :key="p.id" :class="['piece', { done: p.done, current: p.id === current && !p.done, drop: p.id === dropped }]">
      <polygon :points="starPoints(p.x, p.y, 27)" />
      <path :transform="`translate(${p.x} ${p.y}) scale(1.12)`" :d="PRAYER_ICONS[p.id]" />
    </g>
    <polygon class="core" :points="starPoints(C, C, 37, 8, undefined, Math.PI / 8)" />
    <path v-if="placed === pieces.length" class="tick" d="M86 101l10 10 19-21" />
    <text v-else class="count" :x="C" :y="C + 7" text-anchor="middle">{{ placed }} / {{ pieces.length }}</text>
  </svg>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { PrayerId } from '@/types';
import { starPoints } from './arabic/star';
import { PRAYER_ICONS } from './prayerIcons';

/** Mosaïque du jour : une pièce par prière obligatoire, posée quand la prière est cochée. */
const props = defineProps<{
  prayers: { id: PrayerId; name: string; done: boolean }[];
  /** Jour affiché : changer de jour ne rejoue pas l'animation. */
  day: string;
  /** Prière mise en avant (prochaine pièce). */
  current?: PrayerId | null;
}>();

const C = 100;
const pieces = computed(() =>
  props.prayers.map((p, i) => {
    const a = (i * 2 * Math.PI) / props.prayers.length;
    const b = a + Math.PI / props.prayers.length;
    return {
      ...p,
      x: C + 64 * Math.sin(a),
      y: C - 64 * Math.cos(a),
      line: { x1: C + 37 * Math.sin(b), y1: C - 37 * Math.cos(b), x2: C + 76 * Math.sin(b), y2: C - 76 * Math.cos(b) },
    };
  }),
);
const placed = computed(() => pieces.value.filter((p) => p.done).length);
const label = computed(() => {
  const done = props.prayers.filter((p) => p.done).map((p) => p.name);
  return `Mosaïque du jour : ${done.length} prières sur ${props.prayers.length}${done.length ? ` (${done.join(', ')})` : ''}`;
});

/** Pièce qui vient d'être posée. */
const dropped = ref<PrayerId | null>(null);
watch(
  () => ({ day: props.day, done: props.prayers.filter((p) => p.done).map((p) => p.id) }),
  (now, before) => {
    const added = now.done.filter((id) => !before.done.includes(id));
    dropped.value = now.day === before.day && added.length === 1 ? added[0] : null;
  },
);
</script>

<style scoped>
.mosaic {
  display: block;
  flex: none;
  width: 140px;
  height: 140px;
  overflow: visible;
}
.frame {
  fill: var(--iman-bg-top);
  stroke: var(--iman-gold);
  stroke-opacity: 0.55;
  stroke-width: 2;
}
.full .frame {
  stroke-opacity: 1;
  stroke-width: 3;
}
.line {
  stroke: var(--iman-gold);
  stroke-opacity: 0.4;
  stroke-width: 2;
}
.piece polygon {
  fill: var(--iman-card);
  stroke: rgba(255, 255, 255, 0.16);
  stroke-width: 1.6;
}
.piece path {
  fill: none;
  stroke: var(--iman-text-soft);
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.piece.done polygon {
  fill: var(--iman-emerald);
  stroke: var(--iman-gold);
}
.piece.current polygon {
  fill: var(--iman-gold);
  stroke: var(--iman-gold);
}
.piece.done path,
.piece.current path {
  stroke: #06100e;
}
.core {
  fill: var(--iman-bg-top);
  stroke: var(--iman-gold);
  stroke-width: 2.5;
}
.count {
  font-size: 21px;
  font-weight: 800;
  fill: var(--iman-gold);
}
.tick {
  fill: none;
  stroke: var(--iman-gold);
  stroke-width: 6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.drop {
  transform-box: fill-box;
  transform-origin: center;
  animation: drop 0.6s cubic-bezier(0.3, 1.5, 0.6, 1) backwards;
}
@keyframes drop {
  from {
    opacity: 0;
    transform: scale(2.2) rotate(45deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .drop {
    animation: none;
  }
}
</style>
