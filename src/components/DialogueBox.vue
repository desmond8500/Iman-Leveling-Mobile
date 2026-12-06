<template>
  <div class="scene" :class="terrain" @click="skip">
    <!-- Le décor du lieu, assombri, derrière la conversation -->
    <svg v-if="backdrop" class="backdrop" :viewBox="SCENE_VIEWBOX" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <VectorShapes :shapes="backdrop.ground" />
      <g v-for="p in backdrop.props" :key="p.id" :transform="`translate(${p.x} ${p.y}) scale(${p.s})`"><VectorShapes :shapes="p.shapes" /></g>
    </svg>

    <!-- Grand portrait de la personne qui parle, qui dépasse sur le côté -->
    <div class="portrait" aria-hidden="true">
      <span class="glow" />
      <VectorSprite v-if="look" class="sprite" :look="look" :px="8" />
      <span v-else class="face">{{ portrait }}</span>
    </div>

    <div class="box gba-box" role="group" :aria-label="`${name} dit`">
      <span class="plate gba-text">{{ name }}</span>
      <p class="sr">{{ text }}</p>
      <p class="line gba-text" aria-hidden="true">{{ shown }}</p>
      <span v-if="finished" class="gba-next" aria-hidden="true" />
    </div>

    <div v-if="finished" class="after"><slot /></div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import VectorShapes from '@/components/VectorShapes.vue';
import VectorSprite from '@/components/VectorSprite.vue';
import type { Look } from '@/utils/sprite';
import type { Terrain } from '@/utils/rpg';
import { buildScene, SCENE_VIEWBOX } from '@/utils/vectorScene';
import { revealLength } from '@/utils/typewriter';

const props = withDefaults(defineProps<{ name: string; text: string; portrait: string; look?: Look; terrain?: Terrain; placeId?: string; speed?: number }>(), {
  look: undefined,
  terrain: 'grass',
  placeId: undefined,
  speed: 55,
});
const emit = defineEmits<{ finished: [] }>();

/** Décor du lieu en fond (sans les personnages). */
const backdrop = computed(() => (props.placeId ? buildScene(props.placeId, 0, props.terrain) : null));

const count = ref(0);
let frame = 0;
const shown = computed(() => props.text.slice(0, count.value));
const finished = computed(() => count.value >= props.text.length);

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function start() {
  cancelAnimationFrame(frame);
  if (reduced()) {
    count.value = props.text.length;
    return;
  }
  count.value = 0;
  const t0 = performance.now();
  const step = (now: number) => {
    count.value = revealLength(now - t0, props.speed, props.text.length);
    if (count.value < props.text.length) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}

/** Un toucher sur la scène affiche tout le texte d'un coup. */
function skip() {
  if (!finished.value) {
    cancelAnimationFrame(frame);
    count.value = props.text.length;
  }
}

watch(() => props.text, start, { immediate: true });
watch(finished, (f) => f && emit('finished'));
onBeforeUnmount(() => cancelAnimationFrame(frame));
</script>

<style scoped>
.scene {
  position: relative;
  min-height: calc(100dvh - 130px);
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 14px;
  padding: 16px 12px 24px;
  overflow: hidden;
  background: linear-gradient(180deg, #78c8f8 0%, #b8e8f8 50%, #88d070 50%, #58a848 100%);
}
.scene.stone {
  background: linear-gradient(180deg, #a8b0c8 0%, #d0d8e8 50%, #a0a0a8 50%, #787880 100%);
}
.scene.sand {
  background: linear-gradient(180deg, #f8c878 0%, #f8e0a8 50%, #e0c080 50%, #c0a060 100%);
}
/* Décor du lieu en fond, net et un peu adouci */
.backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  filter: brightness(0.92) saturate(1.05);
}
.portrait,
.box,
.after {
  z-index: 1;
}
/* Grand portrait de la personne qui parle, posé sur une plateforme d'herbe */
.portrait {
  position: relative;
  align-self: flex-end;
  width: 200px;
  height: 240px;
  margin-bottom: -30px;
  display: grid;
  place-items: end center;
  pointer-events: none;
  animation: slide 0.35s steps(5) both;
}
.glow {
  position: absolute;
  left: 50%;
  bottom: 22px;
  width: 170px;
  height: 40px;
  transform: translateX(-50%);
  border-radius: 50%;
  background: radial-gradient(ellipse at 50% 40%, #a8e070 0%, #78c050 55%, #489030 100%);
  box-shadow: 0 4px 0 #306820;
}
.sprite {
  position: relative;
  margin-bottom: 30px;
  filter: drop-shadow(0 4px 0 rgba(0, 0, 0, 0.25));
}
.face {
  position: relative;
  margin-bottom: 30px;
  font-size: 150px;
  line-height: 1;
}
.box {
  z-index: 2;
  padding: 24px 18px 22px;
  min-height: 108px;
}
.plate {
  position: absolute;
  top: -16px;
  left: 18px;
  padding: 2px 16px;
  border: 3px solid var(--gba-frame-dark);
  border-radius: 6px;
  background: var(--gba-frame-mid);
  color: #ffffff;
  text-shadow: 1px 1px 0 var(--gba-frame-dark);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  font-size: 13px;
}
.line {
  margin: 0;
  font-size: 17px;
  line-height: 1.55;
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
.after {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 8px;
  animation: slide 0.25s steps(4) both;
}
@keyframes slide {
  from {
    opacity: 0;
    transform: translateX(30px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .portrait,
  .after {
    animation: none;
  }
}
</style>
