<template>
  <ion-page>
    <ion-content class="pick-content game-screen" :fullscreen="true">
      <div class="screen">
        <img class="bg" :src="selectBg" alt="" aria-hidden="true" decoding="async" />
        <img class="logo" :src="logoUrl" alt="Iman Leveling" />

        <main class="board">
          <h1 class="banner">
            <span class="spark" aria-hidden="true">◆</span>
            <span>Choisis ton personnage</span>
            <span class="spark" aria-hidden="true">◆</span>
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
                  :style="theme(a.id)"
                  @click="select(i)"
                >
                  <span v-if="index === i" class="badge"><ion-icon :icon="checkmarkCircle" aria-hidden="true" />Sélectionné</span>
                  <span class="ground" aria-hidden="true" />
                  <img class="hero" :class="{ cheer: index === i && cheer }" :src="characterCard(a.id)" alt="" />
                  <span class="plate">{{ a.label }}</span>
                </button>
              </li>
            </ul>

            <aside class="detail" :style="theme(current.id)" :aria-label="`Présentation de ${current.label}`">
              <h2 class="detail-name">{{ current.label }}</h2>
              <div :key="current.id" class="portrait">
                <span class="rays" aria-hidden="true" />
                <CharacterSprite :id="current.id" portrait :size="150" />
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
              <div class="skills">
                <h3>Compétences initiales</h3>
                <ul>
                  <li v-for="t in bio.traits" :key="t.label">
                    <span class="skill-icon"><ion-icon :icon="ICONS[t.icon]" aria-hidden="true" /></span>
                    <span>{{ t.label }}</span>
                  </li>
                </ul>
              </div>
            </aside>
          </div>

          <footer class="footer">
            <p v-if="game.data.tips" class="tip">
              <span class="bulb" aria-hidden="true">💡</span>
              <span>
                <strong>Conseil :</strong>
                Chaque personnage a ses propres forces. Choisis celui qui te ressemble le plus !
              </span>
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
        </main>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { arrowBack, book, chatbubbles, checkmarkCircle, gift, heart, leaf, moon, people, play, school, star, time } from 'ionicons/icons';
import CharacterSprite from '@/components/CharacterSprite.vue';
import { CARD_THEMES, CHARACTER_BIOS, characterCard, type CharacterBio } from '@/data/characters';
import { buzz, playSfx } from '@/services/sfx';
import { useAvatarStore } from '@/stores/avatar';
import { useGameSettingsStore } from '@/stores/gameSettings';
import { AVATARS, PLAYER_NAME_MAX, sanitizePlayerName } from '@/utils/avatar';
import logoUrl from '@/assets/parcours-logo.webp';
import selectBg from '@/assets/select-bg.webp';

/** Écran de choix du personnage : cartes des quatre héros, présentation, nom du joueur. */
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
  people,
};

const avatar = useAvatarStore();
const game = useGameSettingsStore();
const router = useRouter();

const index = ref(0);
const draft = ref('');
/** Petit saut de joie du personnage qu'on vient de choisir. */
const cheer = ref(false);
let cheerTimer = 0;

const current = computed(() => AVATARS[index.value] ?? AVATARS[0]);
const bio = computed(() => CHARACTER_BIOS[current.value.id] ?? CHARACTER_BIOS.ahmed);
const theme = (id: string) => {
  const t = CARD_THEMES[id] ?? CARD_THEMES.ahmed;
  return { '--light': t.light, '--dark': t.dark, '--plate': t.plate };
};

function select(i: number) {
  if (i === index.value) return;
  index.value = i;
  playSfx('tap');
  cheer.value = true;
  window.clearTimeout(cheerTimer);
  cheerTimer = window.setTimeout(() => (cheer.value = false), 900);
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
  --background: #2f8fd8;
}
.screen {
  --ink: #10372a;
  --cream: #fbf6e6;
  --green: #1f8a4c;
  --green-dark: #146238;
  position: relative;
  box-sizing: border-box;
  min-height: 100%;
  padding: calc(env(safe-area-inset-top) + 8px) 10px calc(env(safe-area-inset-bottom) + 14px);
  font-family: 'Arial Rounded MT Bold', 'Nunito', system-ui, Arial, sans-serif;
  color: var(--ink);
}
.bg {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 30%;
}
.screen > :not(.bg) {
  position: relative;
  z-index: 1;
}
.logo {
  display: block;
  width: min(46%, 190px);
  margin: 0 auto -4px;
  filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.35));
}

/* Grand panneau crème */
.board {
  margin-top: 24px;
  padding: 34px 12px 14px;
  border: 4px solid #8fd06a;
  border-radius: 24px;
  background: var(--cream);
  box-shadow:
    inset 0 0 0 3px #f0e4bc,
    0 6px 0 #5fa041,
    0 12px 28px rgba(0, 0, 0, 0.3);
}
.banner {
  position: absolute;
  left: 50%;
  top: 0;
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 0;
  padding: 8px 26px;
  border: 4px solid #e9c55a;
  border-radius: 18px;
  background: linear-gradient(180deg, #1f7a48, #10503a);
  box-shadow: 0 5px 0 #0b3a28;
  color: #ffffff;
  font-size: clamp(18px, 5.2vw, 38px);
  font-weight: 900;
  white-space: nowrap;
  transform: translate(-50%, -55%);
  text-shadow: 0 2px 0 rgba(0, 0, 0, 0.35);
}
.spark {
  color: #ffd84a;
  font-size: 0.7em;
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

/* Cartes colorées des héros */
.cards {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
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
  min-height: 210px;
  padding: 26px 6px 8px;
  border: 3px solid rgba(255, 255, 255, 0.85);
  border-radius: 18px;
  background: radial-gradient(circle at 50% 35%, var(--light), var(--dark) 85%);
  box-shadow:
    inset 0 0 0 2px rgba(0, 0, 0, 0.12),
    0 4px 0 rgba(0, 0, 0, 0.25);
  overflow: hidden;
  font: inherit;
  cursor: pointer;
  transition: transform 0.15s ease;
}
.card.on {
  border-color: #ffffff;
  box-shadow:
    0 0 0 4px #b5ff6b,
    0 0 22px 6px rgba(160, 255, 90, 0.75),
    0 4px 0 rgba(0, 0, 0, 0.25);
  transform: translateY(-3px);
}
.ground {
  position: absolute;
  left: 18%;
  right: 18%;
  bottom: 48px;
  height: 16px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.18);
}
.hero {
  position: relative;
  width: auto;
  height: 150px;
  max-width: 100%;
  object-fit: contain;
  filter: drop-shadow(0 4px 2px rgba(0, 0, 0, 0.2));
}
.hero.cheer {
  animation: hop 0.45s ease-in-out 2;
}
.plate {
  position: relative;
  width: 86%;
  margin-top: 6px;
  padding: 4px 8px;
  border: 2px solid rgba(255, 255, 255, 0.75);
  border-radius: 999px;
  background: var(--plate);
  color: #ffffff;
  font-size: 16px;
  font-weight: 900;
  text-align: center;
  text-shadow: 0 2px 0 rgba(0, 0, 0, 0.35);
}
.badge {
  position: absolute;
  left: 50%;
  top: 4px;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 10px 2px 3px;
  border: 2px solid #ffffff;
  border-radius: 999px;
  background: linear-gradient(180deg, #34b062, #17703b);
  color: #ffffff;
  font-size: 11px;
  font-weight: 800;
  transform: translateX(-50%);
  white-space: nowrap;
}
.badge ion-icon {
  font-size: 16px;
}

/* Fiche du héros choisi */
.detail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 10px;
  border: 4px solid var(--green);
  border-radius: 18px;
  background: linear-gradient(180deg, #9be27a, #d9f3c4 40%, var(--cream));
}
.detail-name {
  margin: 0;
  padding: 4px 30px;
  border: 3px solid #e9c55a;
  border-radius: 14px;
  background: linear-gradient(180deg, #1f7a48, #10503a);
  color: #ffffff;
  font-size: 26px;
  font-weight: 900;
}
.portrait {
  position: relative;
  display: grid;
  place-items: center;
  width: 160px;
  height: 150px;
  animation: pop 0.35s cubic-bezier(0.3, 1.6, 0.5, 1) both;
}
.rays {
  position: absolute;
  inset: -14px;
  border-radius: 50%;
  background: repeating-conic-gradient(rgba(255, 255, 210, 0.75) 0 10deg, transparent 10deg 20deg);
  mask: radial-gradient(circle, #000 30%, transparent 70%);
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
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.08);
  font-size: 14px;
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
  padding: 7px 12px;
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
.skills {
  width: 100%;
  padding: 0 6px 8px;
  border: 2px solid #cfe9c0;
  border-radius: 14px;
  background: #ffffff;
  text-align: center;
}
.skills h3 {
  display: inline-block;
  margin: -12px 0 8px;
  padding: 3px 16px;
  border-radius: 10px;
  background: linear-gradient(180deg, #2c8a52, #17683c);
  color: #ffffff;
  font-size: 13px;
}
.skills ul {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin: 0;
  padding: 0;
  list-style: none;
}
.skills li {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 800;
}
.skills li + li {
  border-left: 1px solid #e2eadc;
}
.skill-icon {
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border: 3px solid #1d7f45;
  border-radius: 50%;
  background: radial-gradient(circle at 40% 35%, #b5ef8f, #3fa64e);
  color: #fff3b0;
  font-size: 22px;
  box-shadow: 0 2px 0 #146238;
}

/* Pied de page : conseil, retour, commencer */
.footer {
  display: grid;
  grid-template-columns: auto 1fr;
  grid-template-areas:
    'tip tip'
    'back go';
  gap: 10px;
  align-items: center;
  margin-top: 14px;
}
.tip {
  grid-area: tip;
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  padding: 8px 12px;
  border: 2px solid #e3d29a;
  border-radius: 14px;
  background: #fffdf5;
  font-size: 12px;
  font-weight: 700;
}
.bulb {
  font-size: 26px;
}
.tip strong {
  display: block;
  color: #2f9a2a;
  font-size: 15px;
}
.back {
  grid-area: back;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 74px;
  height: 64px;
  border: 3px solid #ffffff;
  border-radius: 22px;
  background: linear-gradient(180deg, #2c9a5a, #17683c);
  box-shadow:
    0 0 0 3px #17683c,
    0 5px 0 3px #0f4a2a;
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
  border-radius: 20px;
  background: linear-gradient(180deg, #3fc46e 0 50%, #22964f 50%);
  box-shadow:
    0 0 0 3px #17683c,
    0 6px 0 3px #0f4a2a;
  color: #ffffff;
  font: inherit;
  font-size: clamp(16px, 4.5vw, 26px);
  font-weight: 900;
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

/* Écrans larges : comme la maquette (logo à gauche, cartes en ligne, fiche à droite) */
@media (min-width: 900px) {
  .screen {
    padding: 14px 24px 20px;
  }
  .screen > .logo {
    position: absolute;
    left: 3%;
    top: 10px;
    z-index: 2;
    width: 210px;
    margin: 0;
  }
  .board {
    width: min(100%, 1240px);
    margin: 96px auto 0;
    padding: 48px 22px 18px;
  }
  .lead {
    font-size: 20px;
  }
  .layout {
    flex-direction: row;
    align-items: stretch;
  }
  .cards {
    flex: 1;
    grid-template-columns: repeat(4, 1fr);
    gap: 14px;
  }
  .card {
    min-height: 380px;
    padding-top: 46px;
  }
  .hero {
    height: 270px;
  }
  .ground {
    bottom: 64px;
    height: 24px;
  }
  .plate {
    padding: 6px 10px;
    font-size: 24px;
  }
  .badge {
    top: 8px;
    padding: 4px 14px 4px 4px;
    font-size: 15px;
  }
  .badge ion-icon {
    font-size: 22px;
  }
  .detail {
    flex: 0 0 340px;
  }
  .footer {
    grid-template-columns: 1fr auto minmax(320px, 400px);
    grid-template-areas: 'tip back go';
    margin-top: 18px;
  }
  .tip {
    font-size: 15px;
  }
  .tip strong {
    font-size: 18px;
  }
  .back {
    width: 130px;
    height: 70px;
  }
}

/* Grand écran peu haut : tout tient à l'écran (cartes, fiche et boutons suivent la hauteur) */
@media (min-width: 900px) and (max-height: 860px) {
  .screen {
    padding-top: 8px;
    padding-bottom: 10px;
  }
  .screen > .logo {
    left: 1.5%;
    top: 2px;
    width: clamp(78px, 13vh, 190px);
  }
  .board {
    margin-top: clamp(34px, 7vh, 80px);
    padding: 34px 18px 10px;
  }
  .banner {
    padding: 4px 22px;
    font-size: clamp(20px, 4.4vh, 34px);
  }
  .lead {
    margin-bottom: 6px;
    font-size: clamp(13px, 2.4vh, 18px);
  }
  .card {
    min-height: clamp(170px, 38vh, 380px);
    padding-top: 34px;
  }
  .hero {
    height: clamp(100px, 26vh, 260px);
  }
  .ground {
    bottom: 54px;
  }
  .plate {
    padding: 3px 8px;
    font-size: clamp(16px, 3vh, 22px);
  }
  .badge {
    font-size: 12px;
  }
  .detail {
    gap: 5px;
    padding: 8px;
  }
  .detail-name {
    padding: 2px 22px;
    font-size: clamp(18px, 3.4vh, 24px);
  }
  .portrait {
    width: clamp(70px, 14vh, 150px);
    height: clamp(70px, 14vh, 150px);
  }
  .portrait :deep(svg) {
    width: 100%;
    height: 100%;
  }
  .bio {
    padding: 5px 10px;
    font-size: 12px;
  }
  .name-field input {
    padding: 4px 10px;
  }
  .skills li {
    font-size: 10px;
  }
  .skill-icon {
    width: clamp(30px, 6vh, 46px);
    height: clamp(30px, 6vh, 46px);
    font-size: clamp(16px, 3vh, 22px);
  }
  .footer {
    margin-top: 8px;
  }
  .tip {
    padding: 6px 12px;
    font-size: 13px;
  }
  .back {
    height: 50px;
  }
  .go {
    min-height: 50px;
    font-size: clamp(18px, 3.4vh, 24px);
  }
}

@keyframes hop {
  50% {
    transform: translateY(-10px);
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
  .rays,
  .hero.cheer {
    animation: none;
  }
}
</style>
