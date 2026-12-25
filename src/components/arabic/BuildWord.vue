<template>
  <div class="build">
    <button type="button" class="slot" :class="[done ? (ok ? 'good' : 'bad') : '', { words }]" dir="rtl" lang="ar" :disabled="done || !placed.length" :aria-label="written ? `En cours : ${written}. Toucher pour retirer ${words ? 'le dernier mot' : 'la dernière lettre'}` : words ? 'Aucun mot posé' : 'Aucune lettre posée'" @click="placed.pop()">
      <span v-if="written">{{ written }}</span>
      <span v-else class="ghost">…</span>
      <ion-icon v-if="placed.length && !done" :icon="backspaceOutline" aria-hidden="true" />
    </button>
    <div class="tiles" :class="{ words }" dir="rtl">
      <button v-for="(t, i) in tiles" :key="i" type="button" lang="ar" :disabled="done || placed.includes(i)" @click="place(i)">{{ t }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { IonIcon } from '@ionic/vue';
import { backspaceOutline } from 'ionicons/icons';
import { playSfx } from '@/services/sfx';

/** Pose les lettres une à une (la police les attache toute seule), ou les mots d'une phrase (`words`). */
const props = defineProps<{ tiles: string[]; answer: string; done: boolean; words?: boolean }>();
const emit = defineEmits<{ answer: [word: string] }>();
const placed = ref<number[]>([]);
const written = computed(() => placed.value.map((i) => props.tiles[i]).join(props.words ? ' ' : ''));
const ok = computed(() => written.value === props.answer);

function place(i: number) {
  placed.value.push(i);
  const full = props.words ? placed.value.length === props.answer.split(' ').length : written.value.length === props.answer.length;
  if (full) emit('answer', written.value);
  else playSfx('tap');
}
</script>

<style scoped>
.build {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
}
.slot {
  position: relative;
  width: 100%;
  min-height: 118px;
  border: 2px dashed rgba(242, 201, 76, 0.45);
  border-radius: 22px;
  background: var(--iman-card);
  color: var(--iman-gold);
  font-size: 58px;
  line-height: 1.5;
}
.slot.words {
  padding: 6px 14px 10px;
  font-size: 34px;
  line-height: 1.7;
}
.slot.good {
  border: 2px solid var(--iman-emerald);
}
.slot.bad {
  border: 2px solid #ff8a7a;
}
.ghost {
  opacity: 0.3;
}
.slot ion-icon {
  position: absolute;
  left: 14px;
  bottom: 12px;
  font-size: 24px;
  color: var(--iman-text-soft);
}
.tiles {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
}
.tiles button {
  width: 60px;
  height: 62px;
  border: 2px solid rgba(255, 255, 255, 0.14);
  border-radius: 16px;
  background: var(--iman-card-done);
  color: inherit;
  font-size: 32px;
  line-height: 1.2;
}
.tiles.words button {
  width: auto;
  min-width: 60px;
  height: 58px;
  padding: 0 14px 4px;
  font-size: 26px;
}
.tiles button:disabled {
  opacity: 0.25;
}
.tiles button:active:not(:disabled) {
  transform: scale(0.95);
}
</style>
