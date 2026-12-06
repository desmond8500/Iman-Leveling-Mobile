<template>
  <div class="dlg gba-box" role="group" :aria-label="`${name} dit`" @click="skip">
    <div class="face" aria-hidden="true">
      <CharacterSprite v-if="sprite" :id="sprite" portrait :size="54" />
      <VectorSprite v-else-if="look" :look="look" portrait :size="54" />
      <span v-else class="emoji">{{ emoji }}</span>
    </div>
    <div class="body">
      <strong class="who gba-text">{{ name }}</strong>
      <p class="sr">{{ text }}</p>
      <p class="line gba-text" aria-hidden="true">{{ shown }}</p>
    </div>
    <span v-if="finished" class="gba-next" aria-hidden="true" />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import CharacterSprite from '@/components/CharacterSprite.vue';
import VectorSprite from '@/components/VectorSprite.vue';
import type { Look } from '@/utils/sprite';
import { revealLength } from '@/utils/typewriter';
import { useGameSettingsStore } from '@/stores/gameSettings';

/**
 * Boîte de dialogue de l'écran de jeu, style console portable : portrait, nom, texte qui s'écrit.
 * Un toucher affiche tout le texte ; un second toucher émet `next` (passer à la réplique suivante).
 */
const props = withDefaults(defineProps<{ name: string; text: string; look?: Look; sprite?: string; emoji?: string; speed?: number }>(), {
  look: undefined,
  sprite: undefined,
  emoji: '✨',
  speed: undefined,
});
const game = useGameSettingsStore();
/** Vitesse d'écriture : celle demandée, sinon celle des réglages du jeu. */
const cps = computed(() => props.speed ?? game.textSpeed);

const emit = defineEmits<{ next: [] }>();

const count = ref(0);
let frame = 0;
const shown = computed(() => props.text.slice(0, count.value));
const finished = computed(() => count.value >= props.text.length);
const reduced = () => game.reducedMotion;

function start() {
  cancelAnimationFrame(frame);
  if (reduced()) {
    count.value = props.text.length;
    return;
  }
  count.value = 0;
  const t0 = performance.now();
  const step = (now: number) => {
    count.value = revealLength(now - t0, cps.value, props.text.length);
    if (count.value < props.text.length) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}

function skip() {
  if (finished.value) {
    emit('next');
    return;
  }
  cancelAnimationFrame(frame);
  count.value = props.text.length;
}

watch(() => props.text, start, { immediate: true });
onBeforeUnmount(() => cancelAnimationFrame(frame));
</script>

<style scoped>
.dlg {
  display: flex;
  gap: 10px;
  min-height: 100%;
  padding: 10px 14px 18px 10px;
  cursor: pointer;
}
.face {
  flex: none;
  width: 54px;
  height: 54px;
  border: 2px solid var(--gba-frame-dark);
  border-radius: 6px;
  overflow: hidden;
  display: grid;
  place-items: center;
  background: linear-gradient(180deg, #a8e0f8 0%, #a8e0f8 60%, #78c860 60%);
}
.face svg {
  display: block;
}
.emoji {
  font-size: 30px;
}
.body {
  min-width: 0;
}
.who {
  display: block;
  margin-bottom: 2px;
  color: var(--gba-frame-dark);
  font-size: 13px;
  text-transform: uppercase;
}
.line {
  margin: 0;
  font-size: 15px;
  line-height: 1.45;
  white-space: pre-wrap;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  margin: 0;
}
</style>
