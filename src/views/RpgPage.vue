<template>
  <ion-page>
    <ion-content class="hub-content game-screen" :fullscreen="true" :scroll-y="false">
      <div class="hub">
        <div class="frame">
          <!-- La ville : défile horizontalement sur téléphone, tient entière sur grand écran -->
          <div ref="viewport" class="viewport">
            <div ref="stageEl" class="stage">
              <img class="city" :src="cityBg" alt="" decoding="async" />
              <svg class="layer" :viewBox="`0 0 ${HUB_W} ${HUB_H}`" role="group" aria-label="Ville du parcours">
                <g v-for="b in HUB_BUILDINGS" :key="b.id" class="building" :class="[stateOf(b), { selected: selectedId === b.id }]">
                  <rect
                    :x="b.hit.x"
                    :y="b.hit.y"
                    :width="b.hit.w"
                    :height="b.hit.h"
                    rx="24"
                    class="hit"
                    role="button"
                    tabindex="0"
                    :aria-label="`${b.label} : ${stateLabel(b)}`"
                    @click="select(b.id)"
                    @keydown.enter.prevent="select(b.id)"
                    @keydown.space.prevent="select(b.id)"
                  />
                  <g :transform="`translate(${b.sign.x} ${b.sign.y})`" class="badge" aria-hidden="true">
                    <template v-if="stateOf(b) === 'open'">
                      <circle r="17" class="b-open" />
                      <text y="7" class="b-text">!</text>
                    </template>
                    <template v-else-if="stateOf(b) === 'cleared'">
                      <circle r="15" class="b-done" />
                      <text y="6" class="b-text small">✓</text>
                    </template>
                    <template v-else-if="stateOf(b) === 'locked'">
                      <circle r="15" class="b-lock" />
                      <text y="6" class="b-text small">🔒</text>
                    </template>
                  </g>
                </g>

                <!-- Le joueur -->
                <g class="player" aria-hidden="true">
                  <ellipse :cx="pos.x" :cy="pos.y" rx="22" ry="7" class="shadow" />
                  <CharacterSprite :id="avatar.id" :anim="walking ? 'walk' : 'idle'" :facing="facing" :px="PX" :x="pos.x - 8 * PX" :y="pos.y - 24.5 * PX" />
                </g>
              </svg>
            </div>
          </div>

          <GameTopBar class="hud-top" />

          <button type="button" class="quest" @click="focusQuest">
            <span class="q-mark" aria-hidden="true">!</span>
            <span class="q-text">
              <strong>Quête principale</strong>
              <span>{{ questText }}</span>
            </span>
            <ion-icon :icon="chevronForward" aria-hidden="true" />
          </button>

          <div class="level-box" aria-hidden="true">
            <span>Niveau actuel</span>
            <strong><ion-icon :icon="star" /> {{ progress.levelInfo.level }}</strong>
            <i class="lv-bar"><i :style="{ width: `${xpPct}%` }" /></i>
          </div>

          <!-- Fenêtres : bâtiment choisi, quêtes, leçons -->
          <section v-if="panel" class="sheet" :aria-label="sheetTitle">
            <header class="sheet-head">
              <h2>{{ sheetTitle }}</h2>
              <button type="button" class="sheet-close" aria-label="Fermer" @click="panel = null">
                <ion-icon :icon="closeIcon" />
              </button>
            </header>

            <template v-if="panel === 'building' && selected">
              <p v-if="selectedPlace" class="sub">{{ selectedPlace.emoji }} {{ selectedPlace.title }}</p>
              <p class="text">{{ selectedPlace ? selectedPlace.intro : selected.text }}</p>
              <p v-if="selectedPlace" class="meta">{{ stateLabel(selected) }}</p>
              <button v-if="stateOf(selected) !== 'locked'" type="button" class="go" :disabled="walking" @click="enter(selected)">
                <ion-icon :icon="walking ? footsteps : enterOutline" aria-hidden="true" />
                <span>{{ walking ? 'En route…' : goLabel(selected) }}</span>
              </button>
              <p v-else class="meta">Termine d’abord {{ lockReason }} pour ouvrir ce lieu.</p>
            </template>

            <template v-else-if="panel === 'quests'">
              <div class="bar" role="progressbar" :aria-valuenow="store.totals.done" aria-valuemin="0" :aria-valuemax="store.totals.total">
                <i :style="{ width: `${percent}%` }" />
              </div>
              <p class="meta">{{ store.totals.done }} / {{ store.totals.total }} rencontres réussies</p>
              <ul class="list">
                <li v-for="(p, i) in store.places" :key="p.id">
                  <button type="button" class="row" @click="selectPlace(p.id)">
                    <span class="row-icon">{{ p.emoji }}</span>
                    <span class="row-main">
                      <strong>{{ buildingOfPlace(p.id)?.label }} · {{ p.title }}</strong>
                      <small>{{ placeLabel(i) }}</small>
                    </span>
                    <span class="state" :class="store.statusOf(i)">{{ STATUS_TEXT[store.statusOf(i)] }}</span>
                  </button>
                </li>
              </ul>
              <p v-if="store.finished" class="win">Bravo, tu as terminé le parcours. Qu’Allah accepte ton effort !</p>
              <button v-if="store.totals.done > 0" type="button" class="link-btn" @click="confirmReset">Recommencer le parcours</button>
            </template>

            <template v-else-if="panel === 'learn'">
              <p v-if="!lessons.length" class="text">Réussis une rencontre pour débloquer sa leçon ici.</p>
              <ul v-else class="list">
                <li v-for="l in lessons" :key="l.id">
                  <router-link class="row" :to="`/tabs/rpg/lesson/${l.id}`">
                    <span class="row-icon">{{ l.emoji }}</span>
                    <span class="row-main">
                      <strong>{{ l.topic }}</strong>
                      <small>{{ l.place }} · {{ l.who }}</small>
                    </span>
                    <ion-icon :icon="chevronForward" aria-hidden="true" />
                  </router-link>
                </li>
              </ul>
            </template>
          </section>

          <nav class="dock" aria-label="Menu du jeu">
            <router-link to="/tabs/rpg/start" class="dock-btn"><ion-icon :icon="home" aria-hidden="true" /><span>Accueil</span></router-link>
            <router-link to="/tabs/rpg/character?edit=1" class="dock-btn"><ion-icon :icon="person" aria-hidden="true" /><span>Personnage</span></router-link>
            <button type="button" class="dock-btn" :class="{ on: panel === 'quests' }" @click="toggle('quests')">
              <ion-icon :icon="trophy" aria-hidden="true" /><span>Quêtes</span>
            </button>
            <button type="button" class="dock-btn" :class="{ on: panel === 'learn' }" @click="toggle('learn')">
              <ion-icon :icon="book" aria-hidden="true" /><span>Apprendre</span>
            </button>
          </nav>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script lang="ts">
import type { HubPoint } from '@/data/hub';
/** Dernière position du joueur dans la ville, gardée tant que l'app reste ouverte. */
let lastPos: HubPoint | null = null;
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { book, chevronForward, close as closeIcon, enterOutline, footsteps, home, person, star, trophy } from 'ionicons/icons';
import CharacterSprite from '@/components/CharacterSprite.vue';
import GameTopBar from '@/components/game/GameTopBar.vue';
import { useWalker } from '@/composables/useWalker';
import { buildingOfPlace, HUB_BUILDINGS, HUB_H, HUB_PLAZA, HUB_W, hubPath, type HubBuilding } from '@/data/hub';
import { playSfx } from '@/services/sfx';
import { useAvatarStore } from '@/stores/avatar';
import { useProgressStore } from '@/stores/progress';
import { useRpgStore } from '@/stores/rpg';
import { placeClearedCount, type PlaceStatus } from '@/utils/rpg';
import cityBg from '@/assets/hub-city.webp';

/** Hub central du parcours : la ville, ses bâtiments, la quête en cours et le menu du jeu. */
type Panel = 'building' | 'quests' | 'learn';
type BuildingState = PlaceStatus | 'link';
const PX = 3.3;
/** Vitesse de marche dans la ville, en pixels de l'image par seconde. */
const SPEED = 260;
const STATUS_TEXT: Record<PlaceStatus, string> = { open: 'En cours', cleared: 'Terminé', locked: 'Verrouillé' };

const store = useRpgStore();
const avatar = useAvatarStore();
const progress = useProgressStore();
const router = useRouter();

const viewport = ref<HTMLElement | null>(null);
const stageEl = ref<HTMLElement | null>(null);
const panel = ref<Panel | null>(null);
const selectedId = ref('');

const { pos, walking, facing, walk, place: teleport } = useWalker(lastPos ?? HUB_PLAZA);

const percent = computed(() => (store.totals.total ? Math.round((store.totals.done / store.totals.total) * 100) : 0));
const xpPct = computed(() => {
  const l = progress.levelInfo;
  return l.hasanatForNext ? Math.min(100, (l.hasanatIntoLevel / l.hasanatForNext) * 100) : 0;
});

const placeIndex = (id?: string) => store.places.findIndex((p) => p.id === id);
function stateOf(b: HubBuilding): BuildingState {
  if (!b.place) return 'link';
  return store.statusOf(placeIndex(b.place));
}
function placeLabel(i: number) {
  const p = store.places[i];
  if (!p) return '';
  if (store.statusOf(i) === 'locked') return 'verrouillé';
  return `${placeClearedCount(p, store.progress)} / ${p.encounters.length} rencontres`;
}
function stateLabel(b: HubBuilding) {
  return b.place ? placeLabel(placeIndex(b.place)) : 'ouvert';
}

const selected = computed(() => HUB_BUILDINGS.find((b) => b.id === selectedId.value));
const selectedPlace = computed(() => store.places.find((p) => p.id === selected.value?.place));
const lockReason = computed(() => {
  const i = placeIndex(selected.value?.place);
  const prev = store.places[i - 1];
  return prev ? `« ${prev.title} » (${buildingOfPlace(prev.id)?.label})` : 'le lieu précédent';
});
const goLabel = (b: HubBuilding) => (stateOf(b) === 'cleared' ? 'Revisiter' : b.place ? 'Y aller' : 'Entrer');

const questBuilding = computed(() => (store.current ? buildingOfPlace(store.current.id) : undefined));
const questText = computed(() => {
  if (store.finished) return 'Parcours terminé ! Tu peux revisiter chaque lieu.';
  if (!store.current || !questBuilding.value) return 'Explore la ville.';
  return `Va au ${questBuilding.value.label} : ${store.current.title.toLowerCase()}`;
});

const sheetTitle = computed(() => {
  if (panel.value === 'quests') return 'Quêtes';
  if (panel.value === 'learn') return 'Apprendre';
  return selected.value?.label ?? '';
});

/** Leçons des rencontres déjà réussies. */
const lessons = computed(() =>
  store.places.flatMap((p) =>
    p.encounters.filter((e) => store.cleared(e.id)).map((e) => ({ id: e.id, topic: e.topic, who: e.who, emoji: e.emoji, place: p.title })),
  ),
);

function select(id: string) {
  if (walking.value) return;
  selectedId.value = id;
  panel.value = 'building';
  playSfx('tap');
  const b = HUB_BUILDINGS.find((x) => x.id === id);
  if (b) follow(b.door, true);
}
function selectPlace(placeId: string) {
  const b = buildingOfPlace(placeId);
  if (b) select(b.id);
}
function focusQuest() {
  if (questBuilding.value) select(questBuilding.value.id);
  else toggle('quests');
}
function toggle(p: Panel) {
  panel.value = panel.value === p ? null : p;
  playSfx('tap');
}

/** Le joueur marche jusqu'à l'entrée, puis on entre dans le lieu ou la page. */
async function enter(b: HubBuilding) {
  if (walking.value) return;
  await walk(hubPath(pos.value, b.door), SPEED);
  lastPos = { ...b.door };
  if (b.place) void router.push(`/tabs/rpg/place/${b.place}`);
  else if (b.to) void router.push(b.to);
}

/** Sur téléphone, la ville défile pour garder un point (le joueur ou un bâtiment) au centre. */
function follow(p: HubPoint, smooth = false) {
  const vp = viewport.value;
  const st = stageEl.value;
  if (!vp || !st || vp.scrollWidth <= vp.clientWidth) return;
  const left = (p.x / HUB_W) * st.clientWidth - vp.clientWidth / 2;
  vp.scrollTo({ left: Math.max(0, left), behavior: smooth ? 'smooth' : 'auto' });
}
watch(pos, (p) => {
  if (walking.value) follow(p);
});

function confirmReset() {
  if (window.confirm('Effacer ta progression sur le parcours ?')) {
    store.reset();
    lastPos = null;
    teleport(HUB_PLAZA);
  }
}

onMounted(async () => {
  if (!avatar.loaded) await avatar.load();
  // Premier passage : on choisit d'abord son personnage.
  if (!avatar.chosen) {
    void router.replace('/tabs/rpg/character');
    return;
  }
  if (!store.loaded) await store.load();
  await nextTick();
  follow(pos.value);
});
</script>

<style scoped>
.hub-content {
  --background: #0f3a31;
}
.hub {
  height: 100%;
  font-family: 'Arial Rounded MT Bold', 'Nunito', system-ui, Arial, sans-serif;
  color: #10372a;
}
.frame {
  position: relative;
  height: 100%;
  overflow: hidden;
}
.viewport {
  position: absolute;
  inset: 0;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.viewport::-webkit-scrollbar {
  display: none;
}
.stage {
  position: relative;
  height: 100%;
  aspect-ratio: 1229 / 693;
}
.city,
.layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.city {
  display: block;
  object-fit: fill;
  user-select: none;
  -webkit-user-drag: none;
}

/* Bâtiments : zones invisibles, liseré doré au survol et sur le bâtiment choisi */
.hit {
  fill: transparent;
  stroke: transparent;
  stroke-width: 5;
  cursor: pointer;
  outline: none;
  transition: fill 0.2s;
}
.building:hover .hit,
.hit:focus-visible,
.building.selected .hit {
  fill: rgba(255, 230, 110, 0.14);
  stroke: #ffd84a;
  stroke-dasharray: 18 10;
}
.badge {
  pointer-events: none;
}
.b-open {
  fill: #f6b81e;
  stroke: #ffffff;
  stroke-width: 4;
  transform-box: fill-box;
  transform-origin: center;
  animation: beat 1.2s ease-in-out infinite;
}
.b-done {
  fill: #2f9a4a;
  stroke: #ffffff;
  stroke-width: 4;
}
.b-lock {
  fill: #6b7a80;
  stroke: #ffffff;
  stroke-width: 4;
}
.b-text {
  fill: #ffffff;
  font-size: 22px;
  font-weight: 900;
  text-anchor: middle;
}
.b-text.small {
  font-size: 16px;
}
.shadow {
  fill: rgba(0, 0, 0, 0.28);
}

/* HUD (téléphone) */
.hud-top {
  position: absolute;
  top: calc(env(safe-area-inset-top) + 8px);
  left: 8px;
  right: 8px;
  z-index: 2;
}
.quest {
  position: absolute;
  top: calc(env(safe-area-inset-top) + 82px);
  left: 8px;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: min(270px, calc(100% - 120px));
  padding: 8px 8px 8px 10px;
  border: 3px solid #e3d29a;
  border-radius: 14px;
  background: rgba(251, 246, 228, 0.97);
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.25);
  color: inherit;
  font: inherit;
  text-align: left;
}
.q-mark {
  flex: none;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #f6b81e;
  color: #ffffff;
  font-weight: 900;
}
.q-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  font-size: 12px;
  font-weight: 700;
  line-height: 1.25;
}
.q-text strong {
  font-size: 15px;
}
.level-box {
  display: none;
}

.dock {
  position: absolute;
  left: 50%;
  bottom: calc(env(safe-area-inset-bottom) + 10px);
  z-index: 3;
  display: flex;
  gap: 8px;
  transform: translateX(-50%);
}
.dock-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  width: 76px;
  height: 66px;
  border: 3px solid #ffffff;
  border-radius: 18px;
  background: linear-gradient(180deg, #2c8a62, #155a40);
  box-shadow: 0 4px 0 #0c3a28;
  color: #ffffff;
  font: inherit;
  font-size: 11px;
  font-weight: 800;
  text-decoration: none;
}
.dock-btn ion-icon {
  font-size: 28px;
  color: #ffd84a;
}
.dock-btn.on {
  background: linear-gradient(180deg, #f6c544, #d9940f);
}
.dock-btn.on ion-icon {
  color: #ffffff;
}
.dock-btn:active,
.quest:active,
.go:active {
  transform: translateY(3px);
}
.dock .dock-btn:active {
  transform: translateY(3px);
}

/* Fenêtre du bas */
.sheet {
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: calc(env(safe-area-inset-bottom) + 92px);
  z-index: 3;
  max-width: 460px;
  max-height: 55%;
  margin: 0 auto;
  padding: 12px 14px 14px;
  overflow-y: auto;
  border: 4px solid #1f8a4c;
  border-radius: 18px;
  background: #fbf6e4;
  box-shadow:
    0 5px 0 #146238,
    0 10px 24px rgba(0, 0, 0, 0.35);
  animation: rise 0.25s ease-out both;
}
.sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.sheet-head h2 {
  margin: 0;
  padding: 4px 16px;
  border-radius: 12px;
  background: linear-gradient(180deg, #34b062, #1d7f45);
  color: #ffffff;
  font-size: 20px;
}
.sheet-close {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 10px;
  background: #e5ecdf;
  color: #146238;
  font-size: 22px;
}
.sub {
  margin: 10px 0 0;
  font-size: 15px;
  font-weight: 900;
}
.text {
  margin: 8px 0 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
}
.meta {
  margin: 8px 0 0;
  color: #4c6a58;
  font-size: 13px;
  font-weight: 700;
}
.go {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: 52px;
  margin-top: 12px;
  border: 3px solid #ffffff;
  border-radius: 16px;
  background: linear-gradient(180deg, #3fc46e 0 50%, #22964f 50%);
  box-shadow:
    0 0 0 3px #17683c,
    0 5px 0 3px #0f4a2a;
  color: #ffffff;
  font: inherit;
  font-size: 19px;
  font-weight: 800;
}
.go:disabled {
  opacity: 0.75;
}
.go ion-icon {
  font-size: 24px;
}
.bar {
  display: block;
  height: 14px;
  margin-top: 12px;
  border-radius: 8px;
  background: #d9e4d2;
  overflow: hidden;
}
.bar i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #8ef06a, #2f9a4a);
}
.list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 10px 0 0;
  padding: 0;
  list-style: none;
}
.row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 8px 10px;
  border: 2px solid #ece4c8;
  border-radius: 12px;
  background: #ffffff;
  color: inherit;
  font: inherit;
  text-align: left;
  text-decoration: none;
}
.row-icon {
  font-size: 22px;
}
.row-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  font-size: 14px;
}
.row-main small {
  color: #5a6a60;
  font-size: 12px;
  font-weight: 700;
}
.state {
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 800;
  white-space: nowrap;
}
.state.open {
  background: #fde7a6;
  color: #8a5a00;
}
.state.cleared {
  background: #cdeec0;
  color: #1d6a35;
}
.state.locked {
  background: #e4e7e8;
  color: #5a6670;
}
.win {
  margin: 10px 0 0;
  color: #1d6a35;
  font-weight: 800;
}
.link-btn {
  margin-top: 10px;
  padding: 0;
  border: 0;
  background: none;
  color: #a33a2a;
  font: inherit;
  font-size: 13px;
  font-weight: 800;
  text-decoration: underline;
}

/* Grand écran en paysage : la ville entière, HUD posé dessus comme sur la maquette */
@media (min-width: 768px) and (orientation: landscape) {
  .hub {
    display: grid;
    place-items: center;
    container-type: size;
    background: radial-gradient(circle at 50% 40%, #1d5a44, #0b2a22);
  }
  .frame {
    width: min(100cqw, calc(100cqh * 1229 / 693));
    height: auto;
    aspect-ratio: 1229 / 693;
    border-radius: 14px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
  }
  .viewport {
    overflow: hidden;
  }
  .stage {
    width: 100%;
  }
  .hud-top {
    top: 1.6%;
    left: 1.2%;
    right: 1.2%;
  }
  .quest {
    top: 17.5%;
    left: 1.2%;
    max-width: 23%;
  }
  .level-box {
    position: absolute;
    top: 14%;
    right: 1.2%;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    width: 10.5%;
    padding: 8px 10px 10px;
    border: 3px solid rgba(255, 255, 255, 0.5);
    border-radius: 14px;
    background: rgba(13, 42, 54, 0.92);
    color: #ffffff;
    font-size: 13px;
    font-weight: 800;
  }
  .level-box strong {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 26px;
  }
  .level-box strong ion-icon {
    color: #ffc928;
  }
  .lv-bar {
    display: block;
    width: 100%;
    height: 10px;
    border-radius: 6px;
    background: #22343c;
    overflow: hidden;
  }
  .lv-bar i {
    display: block;
    height: 100%;
    background: linear-gradient(90deg, #8ef06a, #3fbf55);
  }
  .dock {
    bottom: 1.8%;
  }
  .sheet {
    left: auto;
    right: 1.2%;
    bottom: 3%;
    width: 32%;
    max-height: 66%;
  }
}

@keyframes beat {
  50% {
    transform: scale(1.18);
  }
}
@keyframes rise {
  from {
    transform: translateY(16px);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .b-open,
  .sheet {
    animation: none;
  }
}
</style>
