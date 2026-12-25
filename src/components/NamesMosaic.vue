<template>
  <div class="mosaic">
    <svg viewBox="0 0 358 358" :role="interactive ? undefined : 'img'" :aria-hidden="interactive || undefined" :aria-label="interactive ? undefined : `Mosaïque ${mosaic} : ${placed} noms sur ${pieces.length}`">
      <polygon class="frame" :points="starPoints(C, C, 176, 9, 0.8)" />
      <line v-for="p in pieces" :key="`l${p.n}`" class="line" v-bind="p.line" />
      <g v-for="p in pieces" :key="p.n" :class="['piece', { done: p.done, drop: p.n === dropped, chosen: p.n === selected }]">
        <polygon :points="starPoints(p.x, p.y, 42)" />
        <text v-if="p.done" :x="p.x" :y="p.y + (p.lines.length > 1 ? -2 : 6)" text-anchor="middle" lang="ar" direction="rtl" :class="{ small: p.lines.length > 1 }">
          <tspan v-for="(l, i) in p.lines" :key="i" :x="p.x" :dy="i ? 15 : 0">{{ l }}</tspan>
        </text>
        <text v-else class="num" :x="p.x" :y="p.y + 7" text-anchor="middle">{{ p.n }}</text>
      </g>
      <polygon class="core" :points="starPoints(C, C, 62, 8, undefined, Math.PI / 8)" />
      <text class="count" :x="C" :y="C + 5" text-anchor="middle">{{ placed }} / {{ pieces.length }}</text>
      <text class="unit" :x="C" :y="C + 25" text-anchor="middle">{{ placed > 1 ? 'noms' : 'nom' }}</text>
    </svg>
    <template v-if="interactive">
      <button
        v-for="p in pieces"
        :key="`b${p.n}`"
        type="button"
        :style="{ left: `${(p.x / 358) * 100}%`, top: `${(p.y / 358) * 100}%` }"
        :aria-label="`${p.translit}, ${p.done ? 'appris' : 'à apprendre'}`"
        :aria-pressed="p.n === selected"
        @click="emit('select', p.n)"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useNamesStore } from '@/stores/names';
import { isPlaced, mosaicNames } from '@/utils/namesQuiz';
import { starPoints } from './arabic/star';

/** Mosaïque de neuf noms : chaque pièce montre son numéro, puis le nom une fois appris. */
const props = defineProps<{ mosaic: number; interactive?: boolean; selected?: number | null; /** Nom qui vient d'être posé. */ dropped?: number | null }>();
const emit = defineEmits<{ select: [n: number] }>();
const store = useNamesStore();
const C = 179;

const pieces = computed(() => {
  const list = mosaicNames(props.mosaic);
  return list.map((x, i) => {
    const a = (i * 2 * Math.PI) / list.length;
    const b = a + Math.PI / list.length;
    return {
      n: x.n,
      translit: x.translit,
      done: isPlaced(store.data, x.n),
      // Sans voyelles, pour rester lisible en petit ; un nom de plusieurs mots passe à la ligne.
      lines: x.arabic.replace(/[ً-ٰٟ]/g, '').split(/ (?!الجلال)/),
      x: C + 129 * Math.sin(a),
      y: C - 129 * Math.cos(a),
      line: { x1: C + 62 * Math.sin(b), y1: C - 62 * Math.cos(b), x2: C + 138 * Math.sin(b), y2: C - 138 * Math.cos(b) },
    };
  });
});
const placed = computed(() => pieces.value.filter((p) => p.done).length);
</script>

<style scoped>
.mosaic {
  position: relative;
  width: 100%;
  max-width: 420px;
  margin: 0 auto;
  aspect-ratio: 1;
}
svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.frame,
.core {
  fill: var(--iman-bg-top);
  stroke: var(--iman-gold);
  stroke-width: 2;
}
.frame {
  stroke-opacity: 0.55;
}
.line {
  stroke: var(--iman-gold);
  stroke-opacity: 0.4;
  stroke-width: 2;
}
.piece polygon {
  fill: var(--iman-card);
  stroke: rgba(255, 255, 255, 0.16);
  stroke-width: 1.5;
}
.piece.done polygon {
  fill: var(--iman-emerald);
  stroke: var(--iman-gold);
}
.piece.chosen polygon {
  stroke: #fff;
  stroke-width: 3;
}
.piece text {
  font-family: 'Amiri', 'Noto Naskh Arabic', 'Traditional Arabic', 'Geeza Pro', serif;
  font-size: 19px;
  font-weight: 700;
  fill: #06100e;
}
.piece .small {
  font-size: 14px;
}
.piece .num {
  font-family: inherit;
  font-size: 20px;
  fill: var(--iman-text-soft);
}
.count {
  font-size: 30px;
  font-weight: 800;
  fill: var(--iman-gold);
}
.unit {
  font-size: 13px;
  fill: #fff;
}
button {
  position: absolute;
  width: 23%;
  height: 23%;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: none;
}
button:focus-visible {
  outline: 3px solid #fff;
}
.drop {
  transform-box: fill-box;
  transform-origin: center;
  animation: drop 0.6s 0.25s cubic-bezier(0.3, 1.5, 0.6, 1) backwards;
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
