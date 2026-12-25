<template>
  <div class="build">
    <button type="button" class="slot" :class="done ? (ok ? 'good' : 'bad') : ''" dir="rtl" lang="ar" :disabled="done || !placed.length" :aria-label="written ? `Mot en cours : ${written}. Toucher pour retirer la dernière lettre` : 'Aucune lettre posée'" @click="placed.pop()">
      <span v-if="written">{{ written }}</span>
      <span v-else class="ghost">…</span>
      <ion-icon v-if="placed.length && !done" :icon="backspaceOutline" aria-hidden="true" />
    </button>
    <div class="tiles" dir="rtl">
      <button v-for="(t, i) in tiles" :key="i" type="button" lang="ar" :disabled="done || placed.includes(i)" @click="place(i)">{{ t }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { IonIcon } from '@ionic/vue';
import { backspaceOutline } from 'ionicons/icons';
import { playSfx } from '@/services/sfx';

/** Pose les lettres une à une : la police les attache toute seule, comme à l'écrit. */
const props = defineProps<{ tiles: string[]; answer: string; done: boolean }>();
const emit = defineEmits<{ answer: [word: string] }>();
const placed = ref<number[]>([]);
const written = computed(() => placed.value.map((i) => props.tiles[i]).join(''));
const ok = computed(() => written.value === props.answer);

function place(i: number) {
  placed.value.push(i);
  if (written.value.length === props.answer.length) emit('answer', written.value);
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
  border: 3px dashed rgba(255, 255, 255, 0.28);
  border-radius: 24px;
  background: var(--iman-card);
  color: inherit;
  font-size: 58px;
  line-height: 1.5;
}
.slot.good {
  border: 3px solid #3ddc84;
}
.slot.bad {
  border: 3px solid #ff8a7a;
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
  box-shadow: 0 5px 0 rgba(0, 0, 0, 0.4);
  color: inherit;
  font-size: 32px;
  line-height: 1.2;
}
.tiles button:disabled {
  opacity: 0.25;
  box-shadow: none;
}
.tiles button:active:not(:disabled) {
  transform: translateY(4px);
}
</style>
