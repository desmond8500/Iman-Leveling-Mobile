<template>
  <div class="dlg" :class="{ 'world-behind': worldBehind }" role="dialog" :aria-label="`Discussion avec ${name}`">
    <img v-if="background" class="dlg-bg" :src="background" alt="" decoding="async" />

    <!-- Les personnages : le PNJ face à toi, toi de dos au premier plan -->
    <div class="actors" aria-hidden="true">
      <CharacterSprite :id="sprite" :px="10" class="npc" :anim="!finished ? 'talk' : mood === 'happy' ? 'happy' : 'idle'" />
      <CharacterSprite v-if="player" :id="player" anim="back" :px="14" class="me" />
    </div>

    <div class="talk">
      <section class="speech" @click="skip">
        <span class="portrait" aria-hidden="true"><CharacterSprite :id="sprite" portrait :size="140" :mood="mood === 'happy' ? 'heureux' : finished ? undefined : 'sourire'" /></span>
        <span class="name-tag">{{ name }}</span>
        <p class="sr">{{ text }}</p>
        <p class="line" aria-hidden="true">{{ shown }}<span v-if="!finished" class="caret">▌</span></p>
        <slot name="extra" />
      </section>

      <ul class="choices" :class="{ waiting: !finished }" role="list">
        <li v-for="(c, i) in choices" :key="c.id">
          <button
            type="button"
            class="choice"
            :class="{ on: active === i, muted: c.muted }"
            @pointerenter="active = i"
            @focus="active = i"
            @click="choose(c.id)"
          >
            <span class="cursor" aria-hidden="true">▶</span>
            <span>{{ c.label }}</span>
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import CharacterSprite from '@/components/CharacterSprite.vue';
import { playSfx } from '@/services/sfx';
import { useGameSettingsStore } from '@/stores/gameSettings';
import type { DialogueChoice } from '@/utils/dialogue';
import { revealLength } from '@/utils/typewriter';

/**
 * Discussion avec un PNJ, façon jeu de rôle.
 * Téléphone : scène avec le PNJ, le joueur de dos, une bulle et les réponses en dessous.
 * Grand écran : boîte en bas avec le portrait, réponses à droite ; avec `worldBehind`,
 * le décor et les personnages restent ceux de la page derrière (le hub).
 */
const props = withDefaults(
  defineProps<{
    name: string;
    /** Identifiant du personnage qui parle (PNJ ou joueur). */
    sprite: string;
    text: string;
    choices: DialogueChoice[];
    /** Personnage du joueur, vu de dos au premier plan. */
    player?: string;
    background?: string;
    worldBehind?: boolean;
    mood?: 'neutral' | 'happy';
  }>(),
  { player: undefined, background: undefined, worldBehind: false, mood: 'neutral' },
);
const emit = defineEmits<{ choose: [id: string] }>();

const game = useGameSettingsStore();
const active = ref(0);
const count = ref(0);
let frame = 0;
const shown = computed(() => props.text.slice(0, count.value));
const finished = computed(() => count.value >= props.text.length);

function start() {
  cancelAnimationFrame(frame);
  active.value = 0;
  if (game.reducedMotion) {
    count.value = props.text.length;
    return;
  }
  count.value = 0;
  const t0 = performance.now();
  const step = (now: number) => {
    count.value = revealLength(now - t0, game.textSpeed, props.text.length);
    if (count.value < props.text.length) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}

/** Toucher la bulle affiche tout le texte d'un coup. */
function skip() {
  cancelAnimationFrame(frame);
  count.value = props.text.length;
}

function choose(id: string) {
  // Un premier toucher pendant que le texte s'écrit le termine, sans répondre trop vite.
  if (!finished.value) {
    skip();
    return;
  }
  playSfx('tap');
  emit('choose', id);
}

watch(() => props.text, start, { immediate: true });
onBeforeUnmount(() => cancelAnimationFrame(frame));
</script>

<style scoped>
.dlg {
  --ink: #10372a;
  --cream: #fbf8ee;
  position: absolute;
  inset: 0;
  z-index: 5;
  overflow: hidden;
  font-family: 'Arial Rounded MT Bold', 'Nunito', system-ui, Arial, sans-serif;
  color: var(--ink);
}
.dlg-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 60%;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}

/* ---------- Téléphone : la scène (image 1) ---------- */
.actors {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.npc {
  position: absolute;
  left: 50%;
  bottom: 30%;
  width: auto;
  height: min(40%, 330px);
  transform: translateX(-30%);
  filter: drop-shadow(0 10px 6px rgba(0, 0, 0, 0.25));
}
.me {
  position: absolute;
  left: -6%;
  bottom: -12%;
  width: auto;
  height: min(52%, 460px);
  filter: drop-shadow(0 8px 10px rgba(0, 0, 0, 0.3));
}
.talk {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: calc(env(safe-area-inset-top) + 86px) 12px calc(env(safe-area-inset-bottom) + 14px);
  pointer-events: none;
}
.talk > * {
  pointer-events: auto;
}
.speech {
  position: relative;
  margin: 18px 0 0 auto;
  width: min(100%, 440px);
  box-sizing: border-box;
  padding: 22px 16px 14px;
  border: 3px solid #e4ddc4;
  border-radius: 18px;
  background: var(--cream);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.25);
  cursor: pointer;
}
/* Pointe de la bulle, vers le PNJ */
.speech::after {
  content: '';
  position: absolute;
  left: 30%;
  bottom: -14px;
  width: 24px;
  height: 24px;
  border-right: 3px solid #e4ddc4;
  border-bottom: 3px solid #e4ddc4;
  background: var(--cream);
  transform: rotate(45deg);
}
.portrait {
  display: none;
}
.name-tag {
  position: absolute;
  left: 18px;
  top: -18px;
  padding: 5px 18px;
  border: 2px solid #ffffff;
  border-radius: 12px 12px 4px 4px;
  background: linear-gradient(180deg, #2c9a5a, #17683c);
  box-shadow: 0 3px 0 #0f4a2a;
  color: #ffffff;
  font-size: 17px;
  font-weight: 800;
  white-space: nowrap;
}
.line {
  margin: 0;
  min-height: 3.6em;
  font-size: 16px;
  font-weight: 800;
  line-height: 1.4;
  white-space: pre-line;
}
.caret {
  margin-left: 2px;
  animation: blink 0.8s steps(1) infinite;
}
.choices {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0 0 0 auto;
  padding: 0;
  width: min(78%, 420px);
  list-style: none;
  transition: opacity 0.2s;
}
.choices.waiting {
  opacity: 0.75;
}
.choice {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 48px;
  padding: 8px 14px;
  border: 2px solid #dcd6c4;
  border-radius: 14px;
  background: linear-gradient(180deg, #ffffff, #efece2);
  box-shadow: 0 3px 0 #b9b39f;
  color: var(--ink);
  font: inherit;
  font-size: 15px;
  font-weight: 800;
  text-align: left;
}
.choice .cursor {
  color: #b7b7b7;
  font-size: 13px;
}
.choice.on {
  border-color: #2f9a4a;
  background: linear-gradient(180deg, #e4f9d2, #bfeaa0);
  box-shadow:
    0 0 0 2px #dff7cc,
    0 3px 0 #3f8a4a;
}
.choice.on .cursor {
  color: #17683c;
}
.choice:active {
  border-color: #146238;
  background: linear-gradient(180deg, #3fc46e, #1f9a4a);
  color: #ffffff;
}
.choice:active .cursor {
  color: #ffffff;
}
.choice.muted:not(.on) {
  color: #4a5a52;
}
.choice:active {
  transform: translateY(3px);
  box-shadow: none;
}

/* ---------- Grand écran (image 5) : boîte en bas, réponses à droite ---------- */
@media (min-width: 900px) and (orientation: landscape) {
  .world-behind .dlg-bg,
  .world-behind .actors {
    display: none;
  }
  .npc {
    left: 50%;
    bottom: 30%;
    height: 42%;
    transform: none;
  }
  .me {
    left: 30%;
    bottom: 24%;
    height: 40%;
  }
  .talk {
    flex-direction: row;
    align-items: flex-end;
    justify-content: center;
    gap: 14px;
    padding: 0 2% 2.2%;
  }
  .speech {
    flex: 0 1 640px;
    margin: 0;
    display: grid;
    grid-template-columns: 150px 1fr;
    grid-template-rows: auto 1fr;
    column-gap: 18px;
    min-height: 190px;
    padding: 18px 22px 18px 18px;
    border: 4px solid #1f8a4c;
    background: var(--cream);
    box-shadow:
      inset 0 0 0 3px #efe3bb,
      0 6px 0 #146238,
      0 10px 24px rgba(0, 0, 0, 0.35);
  }
  .speech::after {
    display: none;
  }
  .portrait {
    grid-row: 1 / span 2;
    display: grid;
    place-items: end center;
    width: 150px;
    height: 150px;
    border: 4px solid #1f8a4c;
    border-radius: 14px;
    background: linear-gradient(180deg, #2f9a5a, #145a36);
    overflow: hidden;
  }
  .name-tag {
    position: static;
    justify-self: start;
    margin: -38px 0 10px;
    padding: 6px 24px;
    font-size: 22px;
  }
  .line {
    font-size: 19px;
  }
  .choices {
    flex: 0 0 290px;
    width: auto;
    margin: 0;
    gap: 6px;
    padding: 10px;
    border: 4px solid #1f8a4c;
    border-radius: 16px;
    background: var(--cream);
    box-shadow:
      0 6px 0 #146238,
      0 10px 24px rgba(0, 0, 0, 0.35);
  }
  .choice {
    min-height: 40px;
    border-radius: 10px;
    box-shadow: none;
  }
  .choice .cursor {
    color: #3a4a42;
  }
  .choice.on {
    border-color: #2f9a4a;
    background: linear-gradient(180deg, #e4f9d2, #bfeaa0);
    box-shadow: none;
  }
  .choice.on .cursor {
    color: #17683c;
  }
}

@keyframes blink {
  50% {
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .caret {
    animation: none;
  }
}
</style>
