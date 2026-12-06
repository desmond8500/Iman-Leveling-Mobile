<template>
  <ion-page>
    <ion-content class="pick-content game-screen" :fullscreen="true">
      <div class="screen">
        <picture class="bg" aria-hidden="true">
          <source :media="WEB_MEDIA" :srcset="webBg" />
          <img :src="mobileBg" alt="" decoding="async" />
        </picture>

        <GameTopBar class="top" />

        <main class="board">
          <h1 class="banner">
            <ion-icon :icon="people" aria-hidden="true" />
            <span>Choix du Personnage</span>
          </h1>
          <p class="lead">Choisis ton personnage pour commencer ton aventure</p>

          <div class="layout">
            <ul class="cards" role="radiogroup" aria-label="Personnages" @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)">
              <li v-for="(a, i) in AVATARS" :key="a.id">
                <button
                  type="button"
                  class="card"
                  :class="{ on: index === i }"
                  role="radio"
                  :aria-checked="index === i"
                  :aria-label="a.label"
                  :tabindex="index === i ? 0 : -1"
                  :style="{ '--tint': a.color }"
                  @click="select(i)"
                >
                  <span v-if="index === i" class="badge"><ion-icon :icon="checkmarkCircle" aria-hidden="true" />Sélectionné</span>
                  <span class="skyline" aria-hidden="true" />
                  <span class="ground" aria-hidden="true" />
                  <CharacterSprite :id="a.id" :anim="index === i && cheer ? 'happy' : 'idle'" :px="5" :phase="i" class="sprite" />
                  <span class="plate">{{ a.label }}</span>
                </button>
              </li>
            </ul>

            <aside class="detail" :aria-label="`Présentation de ${current.label}`">
              <h2 class="detail-name">{{ current.label }}</h2>
              <div class="portrait" :key="current.id">
                <span class="rays" aria-hidden="true" />
                <CharacterSprite :id="current.id" portrait :size="132" />
              </div>
              <p class="bio">{{ bio.text }}</p>
              <label class="name-field">
                <span>Ton nom</span>
                <input
                  v-model="draft"
                  type="text"
                  autocomplete="nickname"
                  autocapitalize="words"
                  :maxlength="PLAYER_NAME_MAX * 2"
                  :placeholder="current.label"
                  @keydown.enter.prevent="start"
                />
              </label>
              <h3 class="traits-title">Qualités</h3>
              <ul class="traits">
                <li v-for="t in bio.traits" :key="t.label">
                  <span class="trait-icon"><ion-icon :icon="ICONS[t.icon]" aria-hidden="true" /></span>
                  <span>{{ t.label }}</span>
                </li>
              </ul>
            </aside>
          </div>
        </main>

        <footer class="footer">
          <p class="tip">
            <strong><ion-icon :icon="star" aria-hidden="true" /> Conseils :</strong>
            <span>Choisis le personnage qui te ressemble, tu pourras en changer à tout moment.</span>
          </p>
          <button type="button" class="back" @click="goBack">
            <ion-icon :icon="arrowBack" aria-hidden="true" />
            <span>Retour</span>
          </button>
          <button type="button" class="go" @click="start">
            <ion-icon :icon="play" aria-hidden="true" />
            <span>{{ avatar.chosen ? 'Valider' : 'Commencer l’aventure' }}</span>
          </button>
        </footer>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import {
  arrowBack,
  book,
  chatbubbles,
  checkmarkCircle,
  gift,
  heart,
  leaf,
  moon,
  people,
  play,
  school,
  star,
  time,
} from 'ionicons/icons';
import CharacterSprite from '@/components/CharacterSprite.vue';
import GameTopBar from '@/components/game/GameTopBar.vue';
import { CHARACTER_BIOS, type CharacterBio } from '@/data/characters';
import { buzz, playSfx } from '@/services/sfx';
import { useAvatarStore } from '@/stores/avatar';
import { AVATARS, PLAYER_NAME_MAX, sanitizePlayerName } from '@/utils/avatar';
import webBg from '@/assets/parcours-home-web.webp';
import mobileBg from '@/assets/parcours-home-mobile.webp';

/** Écran de choix du personnage : cartes des quatre héros, présentation, nom du joueur. */
const WEB_MEDIA = '(min-width: 768px) and (orientation: landscape)';
const ICONS: Record<CharacterBio['traits'][number]['icon'], string> = {
  book,
  heart,
  star,
  moon,
  gift,
  school,
  time,
  chat: chatbubbles,
  leaf,
};

const avatar = useAvatarStore();
const router = useRouter();

const index = ref(0);
const draft = ref('');
/** Petit saut de joie du personnage qu'on vient de choisir. */
const cheer = ref(false);
let cheerTimer = 0;

const current = computed(() => AVATARS[index.value] ?? AVATARS[0]);
const bio = computed(() => CHARACTER_BIOS[current.value.id] ?? CHARACTER_BIOS.ahmed);

function select(i: number) {
  if (i === index.value) return;
  index.value = i;
  playSfx('tap');
  cheer.value = true;
  window.clearTimeout(cheerTimer);
  cheerTimer = window.setTimeout(() => (cheer.value = false), 1200);
}

function move(delta: number) {
  select((index.value + delta + AVATARS.length) % AVATARS.length);
}

function goBack() {
  if (window.history.length > 1) router.back();
  else void router.replace('/tabs/rpg/start');
}

function start() {
  const wasChosen = avatar.chosen;
  avatar.choose(current.value.id);
  avatar.rename(sanitizePlayerName(draft.value));
  playSfx('select');
  buzz(30);
  void router.replace(wasChosen ? '/tabs/rpg/start' : '/tabs/rpg');
}

onMounted(async () => {
  if (!avatar.loaded) await avatar.load();
  index.value = Math.max(0, AVATARS.findIndex((a) => a.id === avatar.id));
  draft.value = avatar.name;
});
</script>

<style scoped>
.pick-content {
  --background: #0f3a31;
}
.screen {
  --ink: #10372a;
  --cream: #fbf6e4;
  --green: #1f8a4c;
  --green-dark: #146238;
  position: relative;
  box-sizing: border-box;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: calc(env(safe-area-inset-top) + 10px) 12px calc(env(safe-area-inset-bottom) + 14px);
  font-family: 'Arial Rounded MT Bold', 'Nunito', system-ui, Arial, sans-serif;
  color: var(--ink);
}
.bg,
.bg img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.bg img {
  object-fit: cover;
  filter: blur(2px) saturate(1.05);
  transform: scale(1.03);
}
.screen > :not(.bg) {
  position: relative;
  z-index: 1;
}

/* Grand panneau crème */
.board {
  margin-top: 26px;
  padding: 34px 12px 14px;
  border: 4px solid var(--green);
  border-radius: 22px;
  background: var(--cream);
  box-shadow:
    inset 0 0 0 3px #f2e4b2,
    0 6px 0 var(--green-dark),
    0 10px 24px rgba(0, 0, 0, 0.3);
}
.banner {
  position: absolute;
  left: 50%;
  top: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  padding: 8px 22px;
  border: 3px solid #0f5a33;
  border-radius: 16px;
  background: linear-gradient(180deg, #34b062, #1d7f45);
  box-shadow: 0 4px 0 #0f5a33;
  color: #ffffff;
  font-size: clamp(18px, 5vw, 30px);
  white-space: nowrap;
  transform: translate(-50%, -50%);
  text-shadow: 0 2px 0 rgba(0, 0, 0, 0.3);
}
.banner ion-icon {
  font-size: 1.3em;
}
.lead {
  margin: 0 0 12px;
  font-size: 14px;
  font-weight: 800;
  text-align: center;
}
.layout {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

/* Cartes des personnages */
.cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  width: 100%;
  height: 100%;
  min-height: 170px;
  padding: 22px 4px 8px;
  border: 3px solid #7fb6d9;
  border-radius: 14px;
  background: linear-gradient(180deg, #dff3ff, #b9e0f5 70%, #cdeaf8);
  box-shadow: 0 4px 0 #5a8db0;
  overflow: hidden;
  font: inherit;
  cursor: pointer;
  transition: transform 0.15s ease;
}
.card.on {
  border-color: #3cbf4a;
  background: linear-gradient(180deg, #e9ffd9, #b9ec9e 70%, #a8e08a);
  box-shadow:
    0 0 0 3px #fff36b,
    0 0 18px 4px rgba(255, 238, 90, 0.7),
    0 4px 0 #2a8a3a;
  transform: translateY(-3px);
}
.skyline {
  position: absolute;
  inset: 34% 0 24%;
  background:
    radial-gradient(ellipse 18% 30% at 20% 100%, rgba(30, 120, 140, 0.25) 98%, transparent),
    radial-gradient(ellipse 14% 40% at 55% 100%, rgba(30, 120, 140, 0.22) 98%, transparent),
    radial-gradient(ellipse 18% 26% at 85% 100%, rgba(30, 120, 140, 0.25) 98%, transparent);
}
.card.on .skyline {
  filter: hue-rotate(-60deg);
}
.ground {
  position: absolute;
  left: 12%;
  right: 12%;
  bottom: 38px;
  height: 16px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.6);
}
.card.on .ground {
  background: rgba(70, 190, 80, 0.55);
}
.sprite {
  position: relative;
  width: 72%;
  height: auto;
  max-height: 120px;
}
.plate {
  position: relative;
  margin-top: 6px;
  padding: 4px 10px;
  max-width: 100%;
  box-sizing: border-box;
  border-radius: 10px;
  background: linear-gradient(180deg, #2c8a52, #1a6b3c);
  color: #ffffff;
  font-size: 13px;
  font-weight: 800;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.badge {
  position: absolute;
  left: 50%;
  top: 4px;
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 2px 8px 2px 3px;
  border: 2px solid #ffffff;
  border-radius: 999px;
  background: linear-gradient(180deg, #34b062, #1d7f45);
  color: #ffffff;
  font-size: 10px;
  font-weight: 800;
  transform: translateX(-50%);
  white-space: nowrap;
  z-index: 1;
}
.badge ion-icon {
  font-size: 14px;
}

/* Fiche du personnage sélectionné */
.detail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 10px;
  border: 3px solid var(--green);
  border-radius: 16px;
  background: linear-gradient(180deg, #c9f0b4, #e7f7da 45%, var(--cream));
}
.detail-name {
  margin: 0;
  padding: 4px 26px;
  border-radius: 12px;
  background: linear-gradient(180deg, #2c8a52, #1a6b3c);
  color: #ffffff;
  font-size: 24px;
}
.portrait {
  position: relative;
  display: grid;
  place-items: center;
  width: 140px;
  height: 132px;
  animation: pop 0.35s cubic-bezier(0.3, 1.6, 0.5, 1) both;
}
.rays {
  position: absolute;
  inset: -10px;
  border-radius: 50%;
  background: repeating-conic-gradient(rgba(255, 255, 255, 0.6) 0 10deg, transparent 10deg 20deg);
  mask: radial-gradient(circle, #000 35%, transparent 70%);
  animation: spin 18s linear infinite;
}
.portrait > :not(.rays) {
  position: relative;
}
.bio {
  margin: 0;
  padding: 8px 12px;
  border-radius: 12px;
  background: #ffffff;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.35;
  text-align: center;
}
.name-field {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  font-size: 13px;
  font-weight: 800;
}
.name-field input {
  flex: 1;
  min-width: 0;
  padding: 8px 12px;
  border: 2px solid #9cc79a;
  border-radius: 10px;
  background: #ffffff;
  color: var(--ink);
  font: inherit;
}
.name-field input:focus {
  border-color: var(--green);
  outline: none;
}
.traits-title {
  margin: 2px 0 0;
  padding: 3px 18px;
  border-radius: 10px;
  background: linear-gradient(180deg, #2c8a52, #1a6b3c);
  color: #ffffff;
  font-size: 13px;
}
.traits {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}
.traits li {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 800;
  text-align: center;
}
.trait-icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 3px solid #1d7f45;
  border-radius: 50%;
  background: radial-gradient(circle at 40% 35%, #8be88f, #2f9a4a);
  color: #fff6c2;
  font-size: 22px;
  box-shadow: 0 2px 0 #146238;
}

/* Pied de page : conseil, retour, valider */
.footer {
  display: grid;
  grid-template-columns: auto 1fr;
  grid-template-areas:
    'tip tip'
    'back go';
  gap: 10px;
  align-items: center;
}
.tip {
  grid-area: tip;
  margin: 0;
  padding: 8px 14px;
  border: 3px solid #e3d29a;
  border-radius: 14px;
  background: var(--cream);
  font-size: 12px;
  font-weight: 700;
}
.tip strong {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--green-dark);
  font-size: 14px;
}
.tip strong ion-icon {
  color: #f2b51e;
}
.back {
  grid-area: back;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 70px;
  height: 70px;
  border: 3px solid #ffffff;
  border-radius: 50%;
  background: linear-gradient(180deg, #2c9a5a, #17683c);
  box-shadow: 0 4px 0 #0f4a2a;
  color: #ffffff;
  font: inherit;
  font-size: 12px;
  font-weight: 800;
}
.back ion-icon {
  font-size: 26px;
}
.go {
  grid-area: go;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 64px;
  padding: 0 18px;
  border: 3px solid #ffffff;
  border-radius: 18px;
  background: linear-gradient(180deg, #3fc46e 0 50%, #22964f 50%);
  box-shadow:
    0 0 0 3px #17683c,
    0 6px 0 3px #0f4a2a;
  color: #ffffff;
  font: inherit;
  font-size: clamp(16px, 4.5vw, 24px);
  font-weight: 800;
  text-shadow: 0 2px 0 rgba(0, 0, 0, 0.3);
}
.go ion-icon {
  font-size: 1.4em;
}
.card:active,
.back:active,
.go:active {
  transform: translateY(3px);
}

/* Écrans larges : cartes et fiche côte à côte, comme la maquette */
@media (min-width: 900px) {
  .screen {
    padding: 14px 22px 18px;
    gap: 14px;
  }
  .board {
    width: min(100%, 1180px);
    margin: 30px auto 0;
    padding: 42px 20px 20px;
  }
  .lead {
    font-size: 18px;
  }
  .layout {
    flex-direction: row;
    align-items: stretch;
  }
  .cards {
    flex: 1;
    gap: 14px;
  }
  .card {
    min-height: 330px;
    padding-top: 40px;
  }
  .sprite {
    max-height: 230px;
  }
  .plate {
    padding: 6px 22px;
    font-size: 20px;
  }
  .badge {
    top: 6px;
    padding: 4px 14px 4px 4px;
    font-size: 14px;
  }
  .badge ion-icon {
    font-size: 22px;
  }
  .ground {
    bottom: 56px;
    height: 24px;
  }
  .detail {
    flex: 0 0 320px;
  }
  .footer {
    width: min(100%, 1180px);
    margin: 0 auto;
    grid-template-columns: 1fr auto minmax(300px, 360px);
    grid-template-areas: 'tip back go';
  }
  .tip {
    font-size: 14px;
  }
}

@keyframes pop {
  from {
    transform: scale(0.8);
    opacity: 0;
  }
}
@keyframes spin {
  to {
    transform: rotate(1turn);
  }
}
@media (prefers-reduced-motion: reduce) {
  .portrait,
  .rays {
    animation: none;
  }
}
</style>
