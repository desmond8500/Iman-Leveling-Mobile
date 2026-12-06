<template>
  <ion-page>
    <ion-header>
      <ion-toolbar class="gba-toolbar">
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/rpg/start" text="" />
        </ion-buttons>
        <ion-title>Ton personnage</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="gba-content" :fullscreen="true">
      <div class="screen" @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)">
        <!-- Scène : le personnage sur sa plateforme d'herbe -->
        <div class="stage" :class="{ dim: step === 'intro' }" @pointerdown="onDown" @pointerup="onUp">
          <span class="sun" aria-hidden="true" />
          <span class="hill h1" aria-hidden="true" />
          <span class="hill h2" aria-hidden="true" />

          <div v-if="step === 'intro'" class="guide" aria-hidden="true">
            <span class="platform" />
            <VectorSprite :look="GUIDE_LOOK" :px="5" anim="idle" class="sprite" />
          </div>

          <div v-else class="hero">
            <button v-if="step === 'pick'" type="button" class="arrow left" aria-label="Personnage précédent" @click.stop="move(-1)">◀</button>
            <div class="podium" :key="current.id">
              <span class="platform" aria-hidden="true" />
              <CharacterSprite :id="current.id" :px="6" :anim="step === 'done' ? 'happy' : 'idle'" class="sprite" :label="current.label" />
            </div>
            <button v-if="step === 'pick'" type="button" class="arrow right" aria-label="Personnage suivant" @click.stop="move(1)">▶</button>
          </div>

          <span v-if="step !== 'intro'" class="tag gba-text">{{ step === 'pick' ? current.label : shownName }}</span>
          <span v-if="flash" class="flash" aria-hidden="true" />
        </div>

        <!-- Panneau d'action selon l'étape -->
        <section v-if="step === 'pick'" class="gba-box panel" aria-label="Choisir ton personnage">
          <ul class="roster" role="radiogroup" aria-label="Personnages">
            <li v-for="(a, i) in AVATARS" :key="a.id">
              <button
                type="button"
                class="slot"
                :class="{ on: index === i }"
                role="radio"
                :aria-checked="index === i"
                :aria-label="a.label"
                @click="index = i"
              >
                <CharacterSprite :id="a.id" portrait :size="40" />
              </button>
            </li>
          </ul>
          <button type="button" class="gba-option on ok" @click="goTo('name')">C'est moi !</button>
        </section>

        <section v-else-if="step === 'name'" class="gba-box panel" aria-label="Ton nom">
          <label class="gba-text name-label" for="player-name">Ton nom ?</label>
          <div class="slots" aria-hidden="true">
            <span v-for="n in PLAYER_NAME_MAX" :key="n" class="char gba-text">{{ nameChars[n - 1] ?? '' }}</span>
          </div>
          <input
            id="player-name"
            ref="nameInput"
            v-model="draft"
            class="name-input gba-text"
            type="text"
            autocomplete="nickname"
            autocapitalize="words"
            :maxlength="PLAYER_NAME_MAX * 2"
            :placeholder="current.label"
            @keydown.enter.prevent="goTo('confirm')"
          />
          <div class="row">
            <button type="button" class="gba-option" @click="goTo('pick')">Retour</button>
            <button type="button" class="gba-option on" @click="goTo('confirm')">OK</button>
          </div>
        </section>

        <section v-else-if="step === 'confirm'" class="gba-box panel yesno" aria-label="Confirmer">
          <button type="button" class="gba-option" :class="{ on: yes }" @pointerenter="yes = true" @focus="yes = true" @click="finish">Oui</button>
          <button type="button" class="gba-option" :class="{ on: !yes }" @pointerenter="yes = false" @focus="yes = false" @click="goTo('pick')">Non</button>
        </section>

        <GameDialog class="dialog" name="Guide" :text="line" :look="GUIDE_LOOK" @next="onNext" />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from '@ionic/vue';
import CharacterSprite from '@/components/CharacterSprite.vue';
import VectorSprite from '@/components/VectorSprite.vue';
import GameDialog from '@/components/game/GameDialog.vue';
import { avatarLook } from '@/data/sprites';
import { useAvatarStore } from '@/stores/avatar';
import { AVATARS, PLAYER_NAME_MAX, sanitizePlayerName } from '@/utils/avatar';

type Step = 'intro' | 'pick' | 'name' | 'confirm' | 'done';

/** Le guide qui accueille le joueur (même apparence que le personnage « Sage »). */
const GUIDE_LOOK = avatarLook('sage');
const INTRO = [
  "Salam aleykoum ! Bienvenue dans le monde d'Iman Leveling.",
  'Ici, chaque prière, chaque lecture et chaque invocation te fait gagner des Hasanat et monter de niveau.',
  "Mais d'abord, parle-moi un peu de toi… Qui es-tu ?",
];

const avatar = useAvatarStore();
const router = useRouter();
const route = useRoute();

const step = ref<Step>('intro');
const introAt = ref(0);
const index = ref(0);
const draft = ref('');
const yes = ref(true);
const flash = ref(false);
const nameInput = ref<HTMLInputElement | null>(null);

const current = computed(() => AVATARS[index.value] ?? AVATARS[0]);
const cleanName = computed(() => sanitizePlayerName(draft.value));
const shownName = computed(() => cleanName.value || current.value.label);
const nameChars = computed(() => Array.from(cleanName.value));

const line = computed(() => {
  switch (step.value) {
    case 'intro':
      return INTRO[introAt.value] ?? '';
    case 'pick':
      return 'Choisis ton personnage avec ◀ ▶, puis touche « C\'est moi ! ».';
    case 'name':
      return 'Très bien ! Et comment t\'appelles-tu ?';
    case 'confirm':
      return `Donc tu es ${shownName.value.toUpperCase()} ! C'est bien ça ?`;
    default:
      return `Parfait, ${shownName.value} ! Ton aventure commence. Qu'Allah te facilite le chemin.`;
  }
});

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Change d'étape avec un éclair blanc, comme une transition d'écran de vieille console. */
function goTo(next: Step) {
  if (!reduced()) {
    flash.value = false;
    void nextTick(() => (flash.value = true));
    window.setTimeout(() => (flash.value = false), 320);
  }
  step.value = next;
  if (next === 'confirm') yes.value = true;
  if (next === 'name') void nextTick(() => nameInput.value?.focus());
}

function onNext() {
  if (step.value === 'intro') {
    if (introAt.value < INTRO.length - 1) introAt.value += 1;
    else goTo('pick');
  } else if (step.value === 'done') {
    void router.replace('/tabs/rpg');
  }
}

function move(delta: number) {
  if (step.value !== 'pick') return;
  index.value = (index.value + delta + AVATARS.length) % AVATARS.length;
}

// Glisser vers la gauche ou la droite sur la scène change de personnage.
let downX: number | null = null;
function onDown(e: PointerEvent) {
  downX = e.clientX;
}
function onUp(e: PointerEvent) {
  if (downX === null) return;
  const dx = e.clientX - downX;
  downX = null;
  if (Math.abs(dx) > 40) move(dx < 0 ? 1 : -1);
}

function finish() {
  avatar.choose(current.value.id);
  avatar.rename(cleanName.value);
  goTo('done');
  window.setTimeout(() => {
    if (step.value === 'done') void router.replace('/tabs/rpg');
  }, 2600);
}

onMounted(async () => {
  if (!avatar.loaded) await avatar.load();
  index.value = Math.max(0, AVATARS.findIndex((a) => a.id === avatar.id));
  draft.value = avatar.name;
  // Déjà un personnage (on vient de « Changer de personnage ») : pas besoin de l'introduction.
  if (avatar.chosen || route.query.edit) step.value = 'pick';
});
</script>

<style scoped>
.screen {
  margin: 0 auto;
  max-width: 560px;
  min-height: 100%;
  padding: 12px 10px 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.stage {
  position: relative;
  height: 300px;
  border: 3px solid var(--gba-frame-dark);
  border-radius: 10px;
  overflow: hidden;
  background: linear-gradient(180deg, #78c8f8 0%, #b8e8f8 52%, #88d070 52%, #58a848 100%);
  box-shadow: inset 0 0 0 2px var(--gba-frame-light), 0 3px 0 rgba(0, 0, 0, 0.35);
  touch-action: pan-y;
  user-select: none;
}
.stage.dim {
  background: linear-gradient(180deg, #f8f0d0 0%, #f8f8e8 58%, #d8c8a0 58%, #c0a878 100%);
}
.sun {
  position: absolute;
  top: 18px;
  right: 26px;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #f8f0a0;
  box-shadow: 0 0 0 6px rgba(248, 240, 160, 0.4);
}
.dim .sun,
.dim .hill {
  display: none;
}
.hill {
  position: absolute;
  bottom: 48%;
  border-radius: 50% 50% 0 0;
  background: #68b860;
}
.hill.h1 {
  left: -10%;
  width: 60%;
  height: 50px;
}
.hill.h2 {
  right: -12%;
  width: 55%;
  height: 34px;
  background: #58a850;
}
.hero,
.guide {
  position: absolute;
  inset: 0 0 28px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 18px;
}
.podium {
  position: relative;
  display: grid;
  place-items: end center;
  animation: enter 0.25s steps(4) both;
}
.guide {
  justify-content: center;
}
.platform {
  position: absolute;
  bottom: -10px;
  left: 50%;
  width: 150px;
  height: 36px;
  transform: translateX(-50%);
  border-radius: 50%;
  background: radial-gradient(ellipse at 50% 40%, #a8e070 0%, #78c050 55%, #489030 100%);
  box-shadow: 0 4px 0 #306820;
}
.dim .platform {
  background: radial-gradient(ellipse at 50% 40%, #f0e0b0 0%, #d8c090 60%, #b89860 100%);
  box-shadow: 0 4px 0 #8a7040;
}
.sprite {
  position: relative;
  filter: drop-shadow(0 4px 0 rgba(0, 0, 0, 0.2));
}
.arrow {
  align-self: center;
  width: 40px;
  height: 40px;
  border: 3px solid var(--gba-frame-dark);
  border-radius: 8px;
  background: var(--gba-paper);
  color: var(--gba-ink);
  font-size: 16px;
  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.35);
}
.arrow:active {
  transform: translateY(2px);
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.35);
}
.tag {
  position: absolute;
  left: 50%;
  bottom: 6px;
  transform: translateX(-50%);
  padding: 2px 14px;
  border: 2px solid var(--gba-status-edge);
  border-radius: 6px;
  background: var(--gba-status);
  font-size: 14px;
  text-transform: uppercase;
  white-space: nowrap;
}
.flash {
  position: absolute;
  inset: 0;
  background: #ffffff;
  animation: flash 0.3s steps(3) forwards;
  pointer-events: none;
}
.panel {
  padding: 12px;
}
.roster {
  list-style: none;
  margin: 0 0 8px;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 6px;
}
.slot {
  width: 100%;
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  padding: 0;
  border: 2px solid #b0b0a8;
  border-radius: 6px;
  background: linear-gradient(180deg, #d8f0f8 0%, #d8f0f8 60%, #a8d890 60%);
  overflow: hidden;
}
.slot svg {
  width: 100%;
  height: 100%;
}
.slot.on {
  border-color: var(--gba-hp-low);
  box-shadow: 0 0 0 2px var(--gba-hp-low);
  animation: blink-border 0.8s steps(2) infinite;
}
.ok {
  justify-content: center;
  text-transform: uppercase;
}
.name-label {
  display: block;
  margin-bottom: 6px;
  font-size: 14px;
  text-transform: uppercase;
}
.slots {
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  gap: 3px;
  margin-bottom: 8px;
}
.char {
  height: 26px;
  border-bottom: 3px solid var(--gba-ink);
  font-size: 18px;
  text-align: center;
  line-height: 24px;
}
.name-input {
  width: 100%;
  padding: 8px 10px;
  border: 2px solid var(--gba-frame-mid);
  border-radius: 6px;
  background: #ffffff;
  font-size: 16px;
}
.name-input:focus {
  outline: 2px dashed var(--gba-frame-dark);
  outline-offset: 1px;
}
.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  margin-top: 6px;
}
.row .gba-option,
.yesno .gba-option {
  text-transform: uppercase;
}
.yesno {
  align-self: flex-end;
  width: 130px;
  padding: 8px 6px;
}
.dialog {
  min-height: 92px;
}
@keyframes flash {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}
@keyframes enter {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@keyframes blink-border {
  50% {
    border-color: var(--gba-hp-mid);
    box-shadow: 0 0 0 2px var(--gba-hp-mid);
  }
}
@media (prefers-reduced-motion: reduce) {
  .podium,
  .slot.on {
    animation: none;
  }
}
</style>
