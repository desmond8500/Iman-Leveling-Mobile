<template>
  <div class="pairs">
    <div v-for="side in SIDES" :key="side" class="col">
      <button
        v-for="p in side === 'ar' ? pairs : right"
        :key="p.id"
        type="button"
        :lang="side === 'ar' ? 'ar' : undefined"
        :dir="side === 'ar' ? 'rtl' : undefined"
        :class="[side, { on: held?.side === side && held.id === p.id, ok: matched.includes(p.id), bad: wrong.includes(`${side}${p.id}`) }]"
        :aria-pressed="held?.side === side && held.id === p.id"
        :disabled="matched.includes(p.id)"
        @click="touch(side, p.id)"
      >
        {{ side === 'ar' ? p.ar : p.fr }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import type { Pair } from '@/game/arabic/quiz';
import { buzz, playSfx } from '@/services/sfx';

/** Relier chaque mot arabe à son sens. Une seule erreur est tolérée. */
type Side = 'ar' | 'fr';
const SIDES: readonly Side[] = ['ar', 'fr'];
const props = defineProps<{ pairs: Pair[]; order: number[] }>();
const emit = defineEmits<{ answer: [result: 'ok' | 'ko']; say: [text: string] }>();

const right = props.order.map((i) => props.pairs[i]);
const held = ref<{ side: Side; id: string } | null>(null);
const matched = ref<string[]>([]);
const wrong = ref<string[]>([]);
let errors = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

function touch(side: Side, id: string) {
  if (side === 'ar') emit('say', props.pairs.find((p) => p.id === id)?.ar ?? '');
  const first = held.value;
  if (!first || first.side === side) {
    held.value = { side, id };
    playSfx('tap');
    return;
  }
  held.value = null;
  if (first.id === id) {
    matched.value.push(id);
    playSfx('good');
    buzz(15);
    if (matched.value.length === props.pairs.length) emit('answer', errors > 1 ? 'ko' : 'ok');
    return;
  }
  errors++;
  playSfx('bad');
  buzz([30, 40, 30]);
  wrong.value = [`${first.side}${first.id}`, `${side}${id}`];
  clearTimeout(timer);
  timer = setTimeout(() => (wrong.value = []), 500);
}
onBeforeUnmount(() => clearTimeout(timer));
</script>

<style scoped>
.pairs {
  width: 100%;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.col {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
button {
  min-height: 68px;
  padding: 4px 8px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 18px;
  background: var(--iman-card);
  color: #fff;
  font-size: 17px;
  font-weight: 700;
}
button.ar {
  font-size: 27px;
  font-weight: 500;
  color: var(--iman-gold);
}
button.on {
  border: 2px solid var(--iman-gold);
}
button.ok {
  border-color: var(--iman-gold);
  background: var(--iman-emerald);
  color: #06100e;
}
button.bad {
  border-color: #ff8a7a;
  background: #6d2a26;
}
@media (max-height: 700px) {
  button {
    min-height: 54px;
  }
}
</style>
