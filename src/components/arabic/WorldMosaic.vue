<template>
  <div class="mosaic">
    <svg viewBox="0 0 358 358" :role="interactive ? undefined : 'img'" :aria-hidden="interactive || undefined" :aria-label="interactive ? undefined : `Mosaïque : ${placed} pièces sur ${pieces.length}`">
      <polygon class="frame" :points="starPoints(C, C, 176, pieces.length, 0.77)" />
      <line v-for="p in pieces" :key="`l${p.id}`" class="line" v-bind="p.line" />
      <polygon v-if="chosen" class="ring" :points="starPoints(chosen.x, chosen.y, 46, tips)" />
      <g v-for="p in pieces" :key="p.id" :class="['piece', p.state, { drop: p.id === dropped }]">
        <polygon :points="starPoints(p.x, p.y, 38, tips)" />
        <text v-if="p.glyph" :x="p.x" :y="p.y + 8" :class="{ word: p.wide }" text-anchor="middle" lang="ar">{{ p.glyph }}</text>
        <path v-else :transform="`translate(${p.x} ${p.y})`" d="M-10-11h20v7a10 10 0 0 1-20 0zM0 6v6M-7 13h14" />
      </g>
      <polygon class="core" :points="starPoints(C, C, 66, tips, undefined, Math.PI / tips)" />
      <text class="count" :x="C" :y="C + 4" text-anchor="middle">{{ placed }} / {{ pieces.length }}</text>
      <text class="unit" :x="C" :y="C + 24" text-anchor="middle">{{ placed > 1 ? 'pièces posées' : 'pièce posée' }}</text>
    </svg>
    <template v-if="interactive">
      <button
        v-for="p in pieces"
        :key="`b${p.id}`"
        type="button"
        :style="{ left: `${(p.x / 358) * 100}%`, top: `${(p.y / 358) * 100}%` }"
        :aria-label="`${p.title}, ${LABELS[p.state]}`"
        :aria-pressed="p.id === selected"
        @click="emit('select', p.id)"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { lessonsOf } from '@/data/arabic';
import { bare } from '@/data/arabicSpelling';
import { isUnlocked, worldDone } from '@/game/arabic/progress';
import { cardOf } from '@/game/arabic/quiz';
import { useArabicStore } from '@/stores/arabic';
import { starPoints, tipsOf } from './star';

/** La mosaïque d'un monde : une pièce par leçon, posée quand la leçon est réussie. */
const props = defineProps<{ world: number; interactive?: boolean; selected?: string; /** Pièce qui vient d'être posée. */ dropped?: string }>();
const emit = defineEmits<{ select: [id: string] }>();
const store = useArabicStore();

type State = 'done' | 'current' | 'open' | 'locked';
const LABELS: Record<State, string> = { done: 'pièce posée', current: 'pièce suivante', open: 'à jouer', locked: 'verrouillée' };
const C = 179;
const tips = computed(() => tipsOf(props.world));

const pieces = computed(() => {
  const list = lessonsOf(props.world);
  return list.map((l, i) => {
    const a = (i * 2 * Math.PI) / list.length;
    const b = a + Math.PI / list.length;
    const state: State =
      store.data.stars[l.id] || worldDone(store.data, props.world) ? 'done' : l.id === store.current?.id ? 'current' : isUnlocked(store.data, l.id) ? 'open' : 'locked';
    return {
      id: l.id,
      title: l.title,
      state,
      glyph: l.boss ? '' : l.glyph ?? cardOf(l.items[l.world === 1 ? 1 : 0])?.glyph,
      wide: !l.boss && bare(l.glyph ?? cardOf(l.items[0])?.glyph ?? '').length > 2 && l.world > 1,
      x: C + 131 * Math.sin(a),
      y: C - 131 * Math.cos(a),
      line: { x1: C + 66 * Math.sin(b), y1: C - 66 * Math.cos(b), x2: C + 130 * Math.sin(b), y2: C - 130 * Math.cos(b) },
    };
  });
});
const placed = computed(() => pieces.value.filter((p) => p.state === 'done').length);
const chosen = computed(() => (props.interactive ? pieces.value.find((p) => p.id === props.selected) : undefined));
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
.frame {
  fill: var(--iman-bg-top);
  stroke: var(--iman-gold);
  stroke-opacity: 0.55;
  stroke-width: 2;
}
.line {
  stroke: var(--iman-gold);
  stroke-opacity: 0.4;
  stroke-width: 2;
}
.ring {
  fill: none;
  stroke: #fff;
  stroke-width: 2;
}
.piece polygon {
  fill: var(--iman-card);
  stroke: rgba(255, 255, 255, 0.16);
  stroke-width: 1.5;
}
.piece text {
  font-size: 27px;
  fill: var(--iman-text-soft);
}
.piece .word {
  font-size: 20px;
}
.piece path {
  fill: none;
  stroke: var(--iman-text-soft);
  stroke-width: 2.4;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.piece.open polygon {
  stroke: var(--iman-gold);
}
.piece.done polygon {
  fill: var(--iman-emerald);
  stroke: var(--iman-gold);
}
.piece.current polygon {
  fill: var(--iman-gold);
  stroke: var(--iman-gold);
}
.piece.done text,
.piece.current text {
  fill: #06100e;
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
  font-size: 32px;
  font-weight: 800;
  fill: var(--iman-gold);
}
.unit {
  font-size: 13px;
  fill: #fff;
}
button {
  position: absolute;
  width: 21%;
  height: 21%;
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
    transform: scale(2.4) rotate(45deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .drop {
    animation: none;
  }
}
</style>
