<template>
  <ion-page>
    <ion-header>
      <ion-toolbar class="gba-toolbar">
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/rpg/start" text="" />
        </ion-buttons>
        <ion-title>Parcours</ion-title>
        <ion-buttons slot="end">
          <ion-button router-link="/tabs/rpg/settings" aria-label="Paramètres du jeu">
            <ion-icon slot="icon-only" :icon="settingsSharp" />
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="gba-content game-screen" :fullscreen="true">
      <div class="wrap">
        <div class="world">
          <svg viewBox="0 0 100 100" role="group" aria-label="Carte du parcours">
            <defs>
              <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#58a0f0" />
                <stop offset="1" stop-color="#3070c8" />
              </linearGradient>
              <linearGradient id="land" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#90d878" />
                <stop offset="1" stop-color="#58a848" />
              </linearGradient>
              <radialGradient id="glow">
                <stop offset="0" stop-color="#ffe08a" stop-opacity="0.8" />
                <stop offset="1" stop-color="#ffe08a" stop-opacity="0" />
              </radialGradient>
            </defs>
            <rect width="100" height="100" fill="url(#sea)" />
            <g class="waves" aria-hidden="true">
              <path d="M6 14 q4 -2 8 0 t8 0" />
              <path d="M70 90 q4 -2 8 0 t8 0" />
              <path d="M80 10 q4 -2 8 0 t8 0" />
            </g>
            <path d="M4 78 C6 56 12 46 26 40 C34 24 56 12 72 22 C88 30 96 46 94 64 C92 84 70 92 48 90 C26 94 8 92 4 78 Z" fill="url(#land)" stroke="#f0e0a0" stroke-width="1.6" />
            <g aria-hidden="true">
              <path d="M62 46 L68 36 L72 41 L76 34 L84 46 Z" fill="#8e93a8" stroke="#2b1b17" stroke-width="0.5" stroke-linejoin="round" />
              <path d="M68 36 L66.5 39 L69.5 39 Z M76 34 L74 37.5 L78 37.5 Z" fill="#f4f6ff" />
              <g v-for="d in MAP_DECOR" :key="d.id" :transform="`translate(${d.x} ${d.y}) scale(${d.s})`">
                <VectorShapes :shapes="d.shapes" />
              </g>
            </g>
            <g class="cloud c1" aria-hidden="true"><ellipse cx="10" cy="20" rx="6" ry="2.6" /><ellipse cx="14" cy="18.6" rx="4" ry="2.6" /></g>
            <g class="cloud c2" aria-hidden="true"><ellipse cx="62" cy="10" rx="7" ry="2.8" /><ellipse cx="66" cy="8.4" rx="4.4" ry="2.8" /></g>

            <polyline :points="routePoints" class="route" />

            <g
              v-for="(place, i) in store.places"
              :key="place.id"
              class="node"
              :class="[store.statusOf(i), { selected: selectedId === place.id }]"
              role="button"
              tabindex="0"
              :aria-label="`${place.title} : ${statusLabel(i)}`"
              @click="select(place.id)"
              @keydown.enter.prevent="select(place.id)"
              @keydown.space.prevent="select(place.id)"
            >
              <circle :cx="place.map.x" :cy="place.map.y - 3" r="11" class="hit" />
              <circle v-if="store.statusOf(i) === 'open'" :cx="place.map.x" :cy="place.map.y" r="13" fill="url(#glow)" class="pulse" />
              <ellipse :cx="place.map.x" :cy="place.map.y + 4" rx="11" ry="3.6" class="disc" />
              <g :transform="`translate(${place.map.x} ${place.map.y + 4}) scale(${iconScale(place.id)})`" class="building">
                <VectorShapes :shapes="placeIcon(place.id)" />
              </g>
              <g v-if="store.statusOf(i) === 'cleared'">
                <circle :cx="place.map.x + 9" :cy="place.map.y - 9" r="3" class="ok" />
                <text :x="place.map.x + 9" :y="place.map.y - 7.6" class="badge">✓</text>
              </g>
              <text v-else-if="store.statusOf(i) === 'locked'" :x="place.map.x + 9" :y="place.map.y - 7" class="badge">🔒</text>
              <text :x="place.map.x" :y="place.map.y + 12" class="label">{{ place.title }}</text>
            </g>

            <!-- Ton avatar : il marche d'un lieu à l'autre -->
            <g class="avatar" :class="{ walking }" :transform="`translate(${pos.x} ${pos.y - 10})`" aria-hidden="true">
              <ellipse cx="0" cy="10" rx="4" ry="1.6" class="shadow" />
              <CharacterSprite :id="avatar.id" :anim="walking ? 'walk' : 'idle'" :facing="facing" :px="0.6" :x="-4.8" y="-5" />
            </g>
          </svg>

          <!-- HUD -->
          <div class="overlay">
            <GameHud class="hud-card" />
            <div class="hud">
              <div class="ring" :style="{ '--p': percent }" role="progressbar" aria-label="Parcours accompli" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100">
                <span>{{ percent }}%</span>
              </div>
            </div>
          </div>
        </div>

        <FftWindow title="Destination">
          <template v-if="selected">
            <h2 class="place-title">{{ selected.emoji }} {{ selected.title }}</h2>
            <p class="intro">{{ selected.intro }}</p>
            <p class="meta">{{ statusLabel(selectedIndex) }}</p>
            <button v-if="selectedStatus !== 'locked'" type="button" class="gba-option on go" :disabled="walking" @click="enter">
              {{ walking ? 'En route…' : selectedStatus === 'cleared' ? 'Revisiter' : 'Y aller' }}
            </button>
            <p v-else class="meta">Termine le lieu précédent pour l'ouvrir.</p>
          </template>
        </FftWindow>

        <FftWindow title="Joueur">
          <div class="card">
            <div class="card-face">
              <CharacterSprite :id="avatar.id" anim="idle" :px="3" aria-hidden="true" />
            </div>
            <dl class="card-info gba-text">
              <div><dt>Nom</dt><dd>{{ avatar.displayName }}</dd></div>
              <div><dt>Perso</dt><dd>{{ avatar.label }}</dd></div>
              <div><dt>Lieux</dt><dd>{{ clearedPlaces }} / {{ store.places.length }}</dd></div>
            </dl>
          </div>
          <router-link class="gba-option" to="/tabs/rpg/character?edit=1">Changer de personnage</router-link>
        </FftWindow>

        <FftWindow title="Progression">
          <div class="bar gba-bar" role="progressbar" :aria-valuenow="store.totals.done" aria-valuemin="0" :aria-valuemax="store.totals.total">
            <span :style="{ width: percent + '%' }" />
          </div>
          <p class="meta">{{ store.totals.done }} / {{ store.totals.total }} rencontres réussies</p>
          <p v-if="store.finished" class="win-text">Bravo, tu as terminé le parcours. Qu'Allah accepte ton effort !</p>
          <p class="meta how">Réponds juste pour avancer. Une mauvaise réponse te renvoie vers une leçon, puis tu retentes.</p>
          <button v-if="store.totals.done > 0" type="button" class="gba-option reset" @click="confirmReset">Recommencer le parcours</button>
        </FftWindow>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonPage, IonTitle, IonToolbar } from '@ionic/vue';
import { settingsSharp } from 'ionicons/icons';
import FftWindow from '@/components/FftWindow.vue';
import VectorShapes from '@/components/VectorShapes.vue';
import CharacterSprite from '@/components/CharacterSprite.vue';
import GameHud from '@/components/game/GameHud.vue';
import { useWalker } from '@/composables/useWalker';
import { useAvatarStore } from '@/stores/avatar';
import { useRpgStore } from '@/stores/rpg';
import { isPlaceCleared, placeClearedCount } from '@/utils/rpg';
import { bush, mosque, palm, pine, placeIcon, tree } from '@/utils/vectorScene';

/** Décor vectoriel de l'île (positions dans le repère 100 × 100 de la carte). */
const MAP_DECOR = [
  { id: 'pin1', x: 30, y: 60, s: 0.13, shapes: pine() },
  { id: 'pin2', x: 34, y: 56, s: 0.11, shapes: pine() },
  { id: 'arbre1', x: 10, y: 84, s: 0.12, shapes: tree() },
  { id: 'arbre2', x: 46, y: 52, s: 0.1, shapes: tree('#5aa64a') },
  { id: 'buisson', x: 60, y: 86, s: 0.12, shapes: bush() },
  { id: 'mosquee', x: 40, y: 80, s: 0.1, shapes: mosque() },
  { id: 'palmier1', x: 76, y: 86, s: 0.13, shapes: palm() },
  { id: 'palmier2', x: 66, y: 76, s: 0.11, shapes: palm() },
  { id: 'arbre3', x: 38, y: 34, s: 0.1, shapes: tree() },
];
/** Bâtiments de la carte : environ 16 unités de large. */
const iconScale = (id: string) => (id === 'ecole' ? 0.07 : id === 'travail' ? 0.08 : 0.1);

const store = useRpgStore();
const avatar = useAvatarStore();
const router = useRouter();
const selectedId = ref<string>('');
/** Indice du lieu où se trouve l'avatar. */
const atIndex = ref(0);

const start = store.places[0]?.map ?? { x: 50, y: 50 };
const { pos, walking, facing, walk, place: teleport } = useWalker({ x: start.x, y: start.y });

const routePoints = computed(() => store.places.map((p) => `${p.map.x},${p.map.y}`).join(' '));
const clearedPlaces = computed(() => store.places.filter((p) => isPlaceCleared(p, store.progress)).length);
const percent = computed(() => (store.totals.total ? Math.round((store.totals.done / store.totals.total) * 100) : 0));

const selectedIndex = computed(() => Math.max(0, store.places.findIndex((p) => p.id === selectedId.value)));
const selected = computed(() => store.places[selectedIndex.value]);
const selectedStatus = computed(() => store.statusOf(selectedIndex.value));

function statusLabel(i: number) {
  const place = store.places[i];
  if (!place) return '';
  const status = store.statusOf(i);
  if (status === 'locked') return 'verrouillé';
  const n = placeClearedCount(place, store.progress);
  return `${status === 'cleared' ? 'terminé' : 'ouvert'} · ${n} / ${place.encounters.length} rencontres`;
}

const select = (id: string) => {
  if (!walking.value) selectedId.value = id;
};

/** L'avatar suit la route (lieu par lieu) jusqu'à la destination, puis on entre. */
async function enter() {
  const target = selectedIndex.value;
  if (walking.value || !selected.value) return;
  const from = atIndex.value;
  const step = from <= target ? 1 : -1;
  const points: { x: number; y: number }[] = [];
  for (let i = from; i !== target + step; i += step) points.push({ x: store.places[i].map.x, y: store.places[i].map.y });
  await walk(points, 28);
  atIndex.value = target;
  void router.push(`/tabs/rpg/place/${selected.value.id}`);
}

function confirmReset() {
  if (window.confirm('Effacer ta progression sur le parcours ?')) store.reset();
}

function syncAvatar() {
  const i = Math.max(0, store.places.findIndex((p) => p.id === store.current?.id));
  atIndex.value = i;
  const p = store.places[i]?.map;
  if (p) teleport({ x: p.x, y: p.y });
}

// La destination affichée suit la progression ; l'avatar rejoint le lieu en cours.
watch(
  () => store.current?.id,
  (id) => {
    if (id) selectedId.value = id;
    if (!walking.value) syncAvatar();
  },
);

onMounted(async () => {
  if (!avatar.loaded) await avatar.load();
  // Premier passage : on choisit d'abord son personnage.
  if (!avatar.chosen) {
    void router.replace('/tabs/rpg/character');
    return;
  }
  if (!store.loaded) await store.load();
  selectedId.value = store.current?.id ?? store.places[0]?.id ?? '';
  syncAvatar();
});
</script>

<style scoped>
.wrap {
  margin: 0 auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 22px;
}
.world {
  position: relative;
  border: 3px solid var(--gba-frame-dark);
  border-radius: 10px;
  overflow: hidden;
  box-shadow: inset 0 0 0 2px var(--gba-frame-light), 0 3px 0 rgba(0, 0, 0, 0.35);
}
svg {
  display: block;
  width: 100%;
  height: auto;
}
.waves path {
  fill: none;
  stroke: rgba(255, 255, 255, 0.22);
  stroke-width: 0.5;
  animation: drift 6s ease-in-out infinite alternate;
}
.cloud {
  fill: #ffffff;
  opacity: 0.6;
  animation: cloud 28s linear infinite;
}
.cloud.c2 {
  animation-duration: 38s;
  animation-delay: -14s;
}
/* Route en terre battue, avec des pointillés qui avancent */
.route {
  fill: none;
  stroke: #f0e0a0;
  stroke-width: 2.4;
  stroke-dasharray: 2.5 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
  filter: drop-shadow(0.4px 0.6px 0 #a08850);
  animation: flow 1.2s steps(6) infinite;
}
.node {
  cursor: pointer;
  outline: none;
}
.node .hit {
  fill: transparent;
}
.node .disc {
  fill: rgba(40, 70, 40, 0.35);
  stroke: #f8f8f0;
  stroke-width: 0.6;
}
.node.open .disc {
  stroke: #f8d048;
  stroke-width: 1;
}
.node.cleared .disc {
  fill: rgba(232, 88, 56, 0.35);
  stroke: #f8f8f0;
}
.node.locked .building {
  filter: grayscale(0.85) brightness(0.8);
}
.node.locked {
  opacity: 0.75;
}
.node.selected .disc,
.node:focus-visible .disc {
  stroke: #ffffff;
  stroke-width: 1.2;
}
.node .ok {
  fill: #e85838;
  stroke: #fff;
  stroke-width: 0.6;
}
.pulse {
  transform-box: fill-box;
  transform-origin: center;
  animation: pulse 1.8s ease-in-out infinite;
}
.badge {
  font-size: 4px;
  font-weight: 800;
  text-anchor: middle;
  fill: #fff;
}
.label {
  font-family: var(--gba-font);
  font-size: 4.4px;
  font-weight: 700;
  text-anchor: middle;
  fill: #fff;
  paint-order: stroke;
  stroke: #303830;
  stroke-width: 1.2px;
}
.avatar {
  pointer-events: none;
}
.shadow {
  fill: rgba(0, 0, 0, 0.35);
}
.overlay {
  position: absolute;
  top: 8px;
  left: 8px;
  right: 8px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}
.hud-card {
  width: min(230px, 66%);
}
.hud {
  display: flex;
  align-items: center;
  padding: 3px;
  border: 2px solid var(--gba-status-edge);
  border-radius: 50%;
  background: var(--gba-status);
  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.35);
}
.ring {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: conic-gradient(var(--gba-hp-high-dark) calc(var(--p) * 1%), #d0d0c0 0);
  position: relative;
}
.ring::before {
  content: '';
  position: absolute;
  inset: 4px;
  border-radius: 50%;
  background: var(--gba-status);
}
.ring span {
  position: relative;
  font-family: var(--gba-font);
  font-size: 10px;
  font-weight: 900;
  color: var(--gba-ink);
}
.place-title {
  margin: 0 0 6px;
  font-size: 17px;
}
.intro {
  margin: 0 0 8px;
  line-height: 1.5;
  font-size: 14px;
  color: var(--gba-ink);
}
.meta {
  margin: 0 0 8px;
  font-size: 12px;
  color: #686870;
}
.go {
  justify-content: center;
  margin-top: 4px;
  border: 2px solid var(--gba-frame-mid);
  font-size: 16px;
  text-transform: uppercase;
}
/* Barre de progression comme une jauge de vie */
.gba-bar {
  height: 10px;
  padding: 2px;
  border-radius: 6px;
  background: var(--gba-plate);
}
.gba-bar span {
  display: block;
  height: 100%;
  border-radius: 3px;
  background: linear-gradient(180deg, var(--gba-hp-high) 50%, var(--gba-hp-high-dark) 50%);
  transition: width 0.6s steps(12);
}
.gba-bar + .meta {
  margin-top: 8px;
}
.win-text {
  color: var(--gba-hp-low-dark);
  font-weight: 700;
}
.how {
  line-height: 1.5;
}
.reset {
  font-size: 13px;
}
/* Carte du joueur */
.card {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 6px;
}
.card-face {
  flex: none;
  display: grid;
  place-items: end center;
  width: 72px;
  height: 92px;
  border: 2px solid var(--gba-status-edge);
  border-radius: 8px;
  background: linear-gradient(180deg, #a8e0f8 0%, #a8e0f8 70%, #78c860 70%);
  overflow: hidden;
}
.card-info {
  flex: 1;
  margin: 0;
  font-size: 14px;
}
.card-info div {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 3px 0;
  border-bottom: 2px dotted #c8c8c0;
}
.card-info dt {
  color: var(--gba-frame-dark);
  text-transform: uppercase;
}
.card-info dd {
  margin: 0;
  text-align: right;
  text-transform: uppercase;
}
@keyframes flow {
  to {
    stroke-dashoffset: -9;
  }
}
@keyframes pulse {
  0%,
  100% {
    transform: scale(0.85);
    opacity: 0.6;
  }
  50% {
    transform: scale(1.15);
    opacity: 1;
  }
}
@keyframes drift {
  to {
    transform: translateX(3px);
  }
}
@keyframes cloud {
  from {
    transform: translateX(-20px);
  }
  to {
    transform: translateX(120px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .route,
  .pulse,
  .waves path,
  .cloud {
    animation: none;
  }
}
</style>
