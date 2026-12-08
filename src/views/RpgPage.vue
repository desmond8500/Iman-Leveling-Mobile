<template>
  <ion-page>
    <ion-content class="hub-content game-screen" :fullscreen="true" :scroll-y="false">
      <div class="hub">
        <div class="frame" :class="{ talking: !!talkNode }">
          <!-- La ville, dessinée par Phaser : glisser pour la parcourir, toucher un lieu pour y aller -->
          <CityCanvas
            ref="cityRef"
            class="viewport"
            :state="cityState"
            :start="startPos"
            @building="select"
            @imam="talkToImam"
            @house="goHome"
          />
          <!-- Mêmes lieux pour le clavier et les lecteurs d'écran (le canevas n'est pas lisible) -->
          <nav class="sr-only" aria-label="Lieux de la ville du parcours">
            <button v-for="b in HUB_BUILDINGS" :key="b.id" type="button" @click="select(b.id)">{{ b.label }} : {{ stateLabel(b) }}</button>
            <button type="button" @click="talkToImam">Parler à {{ IMAM.name }}</button>
            <button type="button" @click="goHome">La maison familiale</button>
          </nav>

          <GameTopBar class="hud-top" />

          <button type="button" class="quest" @click="focusQuest">
            <span class="q-text">
              <span class="q-head"><span class="q-mark" aria-hidden="true">!</span><strong>Quête principale</strong></span>
              <span class="q-goal">{{ questText }}</span>
              <small class="clock">{{ clockText }}</small>
            </span>
            <ion-icon :icon="chevronForward" aria-hidden="true" />
          </button>

          <div class="level-box" aria-hidden="true">
            <span>Niveau actuel</span>
            <strong><ion-icon :icon="star" /> {{ progress.levelInfo.level }}</strong>
            <i class="lv-bar"><i :style="{ width: `${xpPct}%` }" /></i>
          </div>

          <!-- Fenêtres : bâtiment choisi, quêtes, leçons -->
          <section v-if="panel === 'building' || panel === 'quests'" class="sheet" :aria-label="sheetTitle">
            <header class="sheet-head">
              <h2>{{ sheetTitle }}</h2>
              <button type="button" class="sheet-close" aria-label="Fermer" @click="panel = null">
                <ion-icon :icon="closeIcon" />
              </button>
            </header>

            <template v-if="panel === 'building' && selected && closed(selected)">
              <p v-if="selectedPlace" class="sub">{{ selectedPlace.emoji }} {{ selectedPlace.title }}</p>
              <p class="text">🌙 {{ closedText(selected) }}</p>
              <p class="meta">Tu peux couper la ville à l’heure réelle dans les paramètres du jeu (Graphismes).</p>
            </template>

            <template v-else-if="panel === 'building' && selected">
              <p v-if="selectedPlace" class="sub">{{ selectedPlace.emoji }} {{ selectedPlace.title }}</p>
              <img v-if="selectedPlace?.id === 'maison'" class="sheet-pic" :src="houseBackground(background)" alt="La maison familiale" />
              <p class="text">{{ selectedPlace ? selectedPlace.intro : selected.text }}</p>
              <p v-if="selectedPlace" class="meta">{{ stateLabel(selected) }}</p>
              <button v-if="stateOf(selected) !== 'locked'" type="button" class="go" :disabled="walking" @click="enter(selected)">
                <ion-icon :icon="walking ? footsteps : enterOutline" aria-hidden="true" />
                <span>{{ walking ? 'En route…' : goLabel(selected) }}</span>
              </button>
              <p v-else class="meta">Termine d’abord {{ lockReason }} pour ouvrir ce lieu.</p>
            </template>

            <template v-else-if="panel === 'quests'">
              <!-- Cartes de menu de la planche : chacune mène à une vraie partie du jeu -->
              <ul class="tiles">
                <li>
                  <button type="button" class="tile" aria-label="Quête principale" @click="focusQuest">
                    <img :src="uiArt('carte-quete-principale')" alt="" />
                  </button>
                </li>
                <li>
                  <router-link class="tile" to="/tabs/home" aria-label="Activité quotidienne : prières et pratiques du jour">
                    <img :src="uiArt('carte-activite-quotidienne')" alt="" />
                  </router-link>
                </li>
                <li>
                  <button type="button" class="tile" aria-label="Apprentissage : la bibliothèque" @click="openLibrary('coran')">
                    <img :src="uiArt('carte-apprentissage')" alt="" />
                  </button>
                </li>
                <li>
                  <router-link class="tile" to="/tabs/rpg/character?edit=1" aria-label="Profil : ton personnage">
                    <img :src="uiArt('carte-profil')" alt="" />
                  </router-link>
                </li>
              </ul>
              <h3 class="prog-title"><img :src="uiArt('carte-progression')" alt="" /> Progression</h3>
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

          </section>

          <div v-if="panel === 'library'" class="float">
            <LibraryPanel :initial="shelf" @close="panel = null" />
          </div>

          <nav class="dock" aria-label="Menu du jeu">
            <router-link to="/tabs/rpg/monde" class="dock-btn art" aria-label="Carte du monde">
              <img :src="hubArt('bouton-carte')" alt="" />
            </router-link>
            <router-link to="/tabs/rpg/character?edit=1" class="dock-btn perso" aria-label="Personnage">
              <span class="perso-face"><CharacterSprite :id="avatar.id" portrait :size="44" /></span>
              <span class="perso-label">Personnage</span>
            </router-link>
            <button type="button" class="dock-btn art" :class="{ on: panel === 'quests' }" aria-label="Quêtes" @click="toggle('quests')">
              <img :src="hubArt('bouton-quetes')" alt="" />
            </button>
            <button type="button" class="dock-btn art" :class="{ on: panel === 'library' }" aria-label="Apprendre" @click="openLibrary('coran')">
              <img :src="hubArt('bouton-apprendre')" alt="" />
            </button>
          </nav>

          <GameDialogue
            v-if="talkNode"
            :name="IMAM.name"
            :sprite="IMAM.id"
            :player="avatar.id"
            :text="talkView.text"
            :choices="talkView.choices"
            :mood="talkView.mood"
            :background="sceneOf('mosquee', background)"
            world-behind
            @choose="onTalk"
          />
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
import { useRoute, useRouter } from 'vue-router';
import { IonContent, IonIcon, IonPage, onIonViewDidEnter, onIonViewWillLeave } from '@ionic/vue';
import { chevronForward, close as closeIcon, enterOutline, footsteps, star } from 'ionicons/icons';
import CharacterSprite from '@/components/CharacterSprite.vue';
import CityCanvas from '@/components/game/CityCanvas.vue';
import type { BuildingLook, CityViewState } from '@/game/city/types';
import GameDialogue from '@/components/game/GameDialogue.vue';
import type { DialogueChoice } from '@/utils/dialogue';
import GameTopBar from '@/components/game/GameTopBar.vue';
import LibraryPanel from '@/components/game/LibraryPanel.vue';
import {
  buildingOfPlace,
  HUB_BUILDINGS,
  HUB_CROWDS,
  HUB_FOCUS,
  HUB_PLAZA,
  hubArt,
  hubPath,
  sceneOf,
  type HubPoint,
  type HubBuilding,
} from '@/data/hub';
import { houseBackground } from '@/data/maison';
import { IMAM } from '@/data/npcs';
import { playSfx } from '@/services/sfx';
import { useAvatarStore } from '@/stores/avatar';
import { useGameSettingsStore } from '@/stores/gameSettings';
import { formatHour, type Crowd } from '@/utils/cityTime';
import { useCityClock } from '@/composables/useCityClock';
import { uiArt } from '@/data/ui';
import { useProgressStore } from '@/stores/progress';
import { useRpgStore } from '@/stores/rpg';
import { placeClearedCount, type PlaceStatus } from '@/utils/rpg';

/** Hub central du parcours : la ville, ses bâtiments, la quête en cours et le menu du jeu. */
type Panel = 'building' | 'quests' | 'library';
type TalkNode = 'root' | 'learn' | 'mission' | 'bye';
type BuildingState = PlaceStatus | 'link';
/** PNJ de la planche de la ville : leur ombre est déjà dessinée. */
const OWN_SHADOW = new Set(['passant-costume', 'passante-rose', 'garcon-bleu', 'passante-verte', 'vendeur']);
/** Vitesse de marche dans la ville, en pixels de l'image par seconde. */
const SPEED = 360;
const STATUS_TEXT: Record<PlaceStatus, string> = { open: 'En cours', cleared: 'Terminé', locked: 'Verrouillé' };

const store = useRpgStore();
const avatar = useAvatarStore();
const progress = useProgressStore();
const gameSettings = useGameSettingsStore();
const router = useRouter();
const route = useRoute();

const cityRef = ref<InstanceType<typeof CityCanvas> | null>(null);
const panel = ref<Panel | null>(null);
const selectedId = ref('');
const shelf = ref('coran');
const talkNode = ref<TalkNode | null>(null);

// --- Le joueur (dessiné et déplacé par la scène Phaser) ---
const startPos: HubPoint = { ...(lastPos ?? HUB_PLAZA) };
const walking = ref(false);
/** Position actuelle du joueur dans la ville. */
const here = (): HubPoint => cityRef.value?.pos() ?? lastPos ?? HUB_PLAZA;
async function walk(points: HubPoint[], speed: number) {
  walking.value = true;
  try {
    await (cityRef.value?.walk(points, speed) ?? Promise.resolve());
  } finally {
    walking.value = false;
  }
}
function teleport(p: HubPoint) {
  cityRef.value?.place(p);
}

// --- L'heure de la ville ---
const { city, background, clockText } = useCityClock();
const dark = computed(() => city.value.period === 'night' || city.value.period === 'evening');
/** Lampadaires allumés : au crépuscule et la nuit. */
const lit = computed(() => background.value === 'nuit' || background.value === 'crepuscule');


const SIZE: Record<Crowd, number> = { empty: 0, few: 2, full: 99 };
/** Passants visibles maintenant. */
const crowd = computed(() =>
  Object.entries(HUB_CROWDS).flatMap(([where, people]) => {
    const level = where === 'rue' ? city.value.street : (city.value.buildings[where]?.crowd ?? 'empty');
    const n = where === 'rue' && level !== 'empty' ? people.length : SIZE[level];
    return people.slice(0, n).map((p, i) => ({
      key: `${where}-${i}`,
      at: p.at,
      sprite: p.sprite,
      ownShadow: OWN_SHADOW.has(p.sprite),
      phase: i,
      facing: (where === 'parc' || where === 'rue' ? (i % 2 ? 1 : -1) : p.at.x < (HUB_FOCUS[where] ?? 607) ? 1 : -1) as 1 | -1,
    }));
  }),
);

const closed = (b: HubBuilding) => city.value.buildings[b.id]?.open === false;
function closedText(b: HubBuilding) {
  const t = city.value.buildings[b.id];
  const when = t?.opens !== undefined ? ` Ouvert de ${formatHour(t.opens)} à ${formatHour(t.closes ?? 0)}.` : '';
  return `${b.label} : fermé pour le moment, il n'y a personne.${when}`;
}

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
/** Tant que rien n'est commencé, la première quête est d'aller saluer l'imam. */
const meetImam = computed(() => store.totals.done === 0);
const questText = computed(() => {
  if (meetImam.value) return `Parle à l'${IMAM.name} devant la mosquée.`;
  if (store.finished) return 'Parcours terminé ! Tu peux revisiter chaque lieu.';
  if (!store.current || !questBuilding.value) return 'Explore la ville.';
  const b = questBuilding.value;
  const shut = closed(b) ? ` (fermé, ouvre à ${formatHour(city.value.buildings[b.id]?.opens ?? 0)})` : '';
  return `Va au ${b.label}${shut} : ${store.current.title.toLowerCase()}`;
});

const sheetTitle = computed(() => (panel.value === 'quests' ? 'Quêtes' : (selected.value?.label ?? '')));

/** Ce que dit l'imam selon l'étape de la discussion. */
const talkView = computed<{ text: string; choices: DialogueChoice[]; mood: 'neutral' | 'happy' }>(() => {
  const name = avatar.displayName;
  switch (talkNode.value) {
    case 'learn':
      return {
        text: "Que souhaites-tu apprendre aujourd'hui, mon jeune ?",
        mood: 'neutral',
        choices: [
          { id: 'lib:coran', label: "Le Coran, parole d'Allah" },
          { id: 'lib:hadiths', label: 'Les paroles du Prophète ﷺ' },
          { id: 'lib:actions', label: 'Les bonnes actions' },
          { id: 'root', label: 'Merci, je reviendrai plus tard', muted: true },
        ],
      };
    case 'mission': {
      if (store.finished) {
        return {
          text: "Macha'Allah, tu as accompli toutes les missions de la ville ! Révise tes leçons à la bibliothèque.",
          mood: 'happy',
          choices: [
            { id: 'lib:actions', label: 'Voir mes leçons' },
            { id: 'root', label: 'Merci, imam', muted: true },
          ],
        };
      }
      const b = questBuilding.value;
      const p = store.current;
      if (b && p && closed(b)) {
        return {
          text: `Ta mission t'attend au ${b.label}, mais il est fermé à cette heure-ci. Reviens à partir de ${formatHour(city.value.buildings[b.id]?.opens ?? 0)}, in cha Allah.`,
          mood: 'neutral',
          choices: [{ id: 'root', label: "D'accord" }],
        };
      }
      return {
        text: b && p ? `Ta mission : va au ${b.label}. ${p.intro}` : 'Explore la ville, je te confierai bientôt une mission.',
        mood: 'neutral',
        choices: [
          { id: 'go', label: "J'y vais !" },
          { id: 'root', label: 'Plus tard', muted: true },
        ],
      };
    }
    case 'bye':
      return {
        text: "Qu'Allah te protège. Reviens me voir quand tu veux !",
        mood: 'happy',
        choices: [{ id: 'close', label: 'Wa aleykoum salam !' }],
      };
    default:
      return {
        text: `Que la paix soit sur toi, ${name} ! Que puis-je faire pour toi aujourd'hui ?`,
        mood: 'neutral',
        choices: [
          { id: 'learn', label: "Apprendre sur l'Islam" },
          { id: 'mission', label: 'Recevoir une mission' },
          { id: 'pray', label: 'Suivre mes prières' },
          { id: 'bye', label: 'Prendre congé', muted: true },
        ],
      };
  }
});

function onTalk(id: string) {
  if (id.startsWith('lib:')) {
    talkNode.value = null;
    openLibrary(id.slice(4));
  } else if (id === 'go') {
    talkNode.value = null;
    const b = questBuilding.value;
    if (b) void enter(b);
  } else if (id === 'pray') {
    talkNode.value = null;
    void router.push('/tabs/prayer');
  } else if (id === 'close') {
    talkNode.value = null;
  } else {
    talkNode.value = id as TalkNode;
  }
}

function openLibrary(id: string) {
  shelf.value = id;
  panel.value = 'library';
  playSfx('tap');
}

/** Le joueur rejoint l'imam devant la mosquée, puis la discussion s'ouvre. */
async function talkToImam() {
  if (walking.value || talkNode.value) return;
  panel.value = null;
  const door = HUB_BUILDINGS.find((b) => b.talk === 'imam')?.door ?? HUB_PLAZA;
  await walk(hubPath(here(), door), SPEED);
  lastPos = { ...door };
  talkNode.value = 'root';
}

/** Bâtiments sans lieu du parcours : on y va et ça s'ouvre tout de suite. */
async function visit(b: HubBuilding) {
  if (b.talk) return talkToImam();
  if (walking.value) return;
  panel.value = null;
  await walk(hubPath(here(), b.door), SPEED);
  lastPos = { ...b.door };
  if (b.panel === 'library') openLibrary('coran');
  else if (b.to) void router.push(b.to);
}

function select(id: string) {
  if (walking.value || talkNode.value) return;
  const b = HUB_BUILDINGS.find((x) => x.id === id);
  if (!b) return;
  selectedId.value = id;
  playSfx('tap');
  follow(b.door, true);
  if (!b.place && !closed(b)) {
    void visit(b);
    return;
  }
  panel.value = 'building';
}
function selectPlace(placeId: string) {
  const b = buildingOfPlace(placeId);
  if (b) select(b.id);
}
function focusQuest() {
  if (meetImam.value) void talkToImam();
  else if (questBuilding.value) select(questBuilding.value.id);
  else toggle('quests');
}
function toggle(p: Panel) {
  panel.value = panel.value === p ? null : p;
  playSfx('tap');
}

/** Le joueur marche jusqu'à l'entrée, puis on entre dans le lieu ou la page. */
async function enter(b: HubBuilding) {
  if (walking.value) return;
  await walk(hubPath(here(), b.door), SPEED);
  lastPos = { ...b.door };
  if (b.place === 'maison') void router.push('/tabs/rpg/maison/plan');
  else if (b.place) void router.push(`/tabs/rpg/place/${b.place}`);
  else if (b.to) void router.push(b.to);
}
/** Le tableau de la maison : le joueur y marche puis arrive devant la maison. */
async function goHome() {
  const b = HUB_BUILDINGS.find((x) => x.place === 'maison');
  playSfx('select');
  if (b) await enter(b);
  else void router.push('/tabs/rpg/maison/plan');
}

/** Sur téléphone, la ville défile pour garder un point (un bâtiment) au centre. */
function follow(p: HubPoint, smooth = false) {
  cityRef.value?.focus(p, smooth);
}

/** État de la ville transmis à la scène Phaser. */
const cityState = computed<CityViewState>(() => ({
  background: background.value,
  night: background.value === 'nuit',
  lit: lit.value,
  dark: dark.value,
  park: city.value.buildings.parc?.crowd ?? 'empty',
  buildings: Object.fromEntries(HUB_BUILDINGS.map((b): [string, BuildingLook] => [b.id, closed(b) ? 'closed' : stateOf(b)])),
  selectedId: panel.value === 'building' ? selectedId.value : '',
  crowd: crowd.value,
  avatarId: avatar.id,
  still: gameSettings.reducedMotion,
  walkFactor: gameSettings.walkFactor,
}));

// Le jeu s'arrête quand on quitte l'écran (batterie), et reprend au retour.
onIonViewWillLeave(() => cityRef.value?.pause());
onIonViewDidEnter(() => cityRef.value?.resume());

/** Depuis la carte du monde : « ?b=universite » choisit un bâtiment, « ?panel=quetes » ouvre les quêtes. */
function openFromQuery() {
  const b = String(route.query.b ?? '');
  if (b && HUB_BUILDINGS.some((x) => x.id === b)) select(b);
  else if (route.query.panel === 'quetes') panel.value = 'quests';
}
watch(() => [route.query.b, route.query.panel], () => {
  if (route.name === 'rpg') openFromQuery();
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
  openFromQuery();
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
}
/* Visible seulement pour le clavier et les lecteurs d'écran */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.sr-only:focus-within {
  top: calc(env(safe-area-inset-top) + 8px);
  left: 8px;
  right: 8px;
  z-index: 10;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  width: auto;
  height: auto;
  padding: 8px;
  overflow: visible;
  clip-path: none;
  border-radius: 12px;
  background: rgba(11, 42, 34, 0.9);
  white-space: normal;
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
  top: calc(env(safe-area-inset-top) + 92px);
  left: 8px;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: min(290px, calc(100% - 120px));
  padding: 8px 10px 9px 10px;
  border: 3px solid #c9a95a;
  border-radius: 14px;
  outline: 2px solid #5b4521;
  background: linear-gradient(180deg, #fff9e6, #f7ecc8);
  box-shadow:
    inset 0 -3px 0 rgba(201, 169, 90, 0.35),
    0 4px 0 rgba(0, 0, 0, 0.3);
  color: #2b2414;
  font: inherit;
  text-align: left;
}
.quest > ion-icon {
  flex: none;
  font-size: 24px;
  color: #6d6553;
}
.q-head {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 4px;
}
.q-mark {
  flex: none;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border: 2px solid #3b2a08;
  border-radius: 50%;
  background: radial-gradient(circle at 40% 30%, #ffe27a, #f4b712);
  color: #2b1d02;
  font-size: 16px;
  font-weight: 900;
  line-height: 1;
}
.q-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.3;
}
.q-text strong {
  font-size: 17px;
  font-weight: 900;
}
.q-goal {
  padding-left: 2px;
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
  display: block;
  width: 72px;
  height: 72px;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  text-decoration: none;
  filter: drop-shadow(0 4px 3px rgba(0, 0, 0, 0.35));
}
.dock-btn.art img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}
/* Bouton Personnage : même style que ceux de la planche, avec le portrait du héros */
.dock-btn.perso {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  box-sizing: border-box;
  width: 64px;
  height: 64px;
  margin: 4px;
  padding: 5px 2px 6px;
  border: 2px solid #8fd3b8;
  border-radius: 24%;
  background: linear-gradient(180deg, #2a7a62 0%, #1b5e4b 55%, #144a3b 100%);
  box-shadow:
    0 0 0 2px #0b3328,
    inset 0 2px 0 rgba(255, 255, 255, 0.25);
}
.perso-face {
  display: grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: radial-gradient(circle at 50% 35%, #e9fbff, #a6dcef);
  overflow: hidden;
}
.perso-face :deep(svg) {
  width: 100%;
  height: 100%;
}
.perso-label {
  line-height: 1;
  color: #ffffff;
  font-size: 11px;
  font-weight: 900;
  letter-spacing: -0.2px;
  -webkit-text-stroke: 0.6px #0b2f25;
  text-shadow: 0 1px 0 #0b2f25;
  white-space: nowrap;
}
.dock-btn.on {
  filter: drop-shadow(0 0 6px #ffd84a) drop-shadow(0 4px 3px rgba(0, 0, 0, 0.35));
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
.tiles {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
  margin: 10px 0 0;
  padding: 0;
  list-style: none;
}
.tile {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  background: none;
  filter: drop-shadow(0 3px 2px rgba(0, 0, 0, 0.25));
}
.tile img {
  display: block;
  width: 100%;
  height: auto;
}
.tile:active {
  transform: translateY(2px);
}
.prog-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 12px 0 0;
  font-size: 15px;
}
.prog-title img {
  width: 34px;
  height: auto;
  border-radius: 6px;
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



.sheet-pic {
  display: block;
  width: 100%;
  max-height: 160px;
  margin: 4px 0 8px;
  border: 3px solid #c9a95a;
  border-radius: 12px;
  object-fit: cover;
}
.clock {
  margin-top: 3px;
  color: #8a7546;
  font-size: 11px;
  font-weight: 800;
}

/* Fenêtres posées sur la ville : carte du monde, bibliothèque */
.float {
  position: absolute;
  left: 10px;
  right: 10px;
  top: calc(env(safe-area-inset-top) + 76px);
  bottom: calc(env(safe-area-inset-bottom) + 90px);
  z-index: 4;
  display: flex;
  flex-direction: column;
  justify-content: center;
  max-width: 640px;
  margin: 0 auto;
  pointer-events: none;
}
.float > * {
  pointer-events: auto;
  max-height: 100%;
}

/* Pendant une discussion, seul le haut de l'écran reste visible par-dessus la scène */
.hud-top {
  z-index: 6;
}
.frame.talking .quest,
.frame.talking .dock,
.frame.talking .sheet,
.frame.talking .float,
.frame.talking .level-box {
  display: none;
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
    width: min(100cqw, calc(100cqh * 1672 / 941));
    height: auto;
    aspect-ratio: 1672 / 941;
    container-type: inline-size;
    border-radius: 14px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
  }
  .hud-top {
    top: 1.6%;
    left: 1.2%;
    right: 1.2%;
  }
  .quest {
    top: 17.5%;
    left: 1.2%;
    max-width: 27%;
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
    gap: 0.8cqw;
  }
  .dock-btn {
    width: clamp(56px, 6.6cqw, 104px);
    height: clamp(56px, 6.6cqw, 104px);
  }
  .dock-btn.perso {
    width: clamp(50px, 5.9cqw, 92px);
    height: clamp(50px, 5.9cqw, 92px);
    margin: clamp(3px, 0.35cqw, 6px);
  }
  .perso-label {
    font-size: clamp(9px, 1cqw, 15px);
  }
  .perso-face {
    width: clamp(26px, 3cqw, 48px);
    height: clamp(26px, 3cqw, 48px);
  }
  .q-text {
    font-size: clamp(10px, 1cqw, 14px);
  }
  .q-text strong {
    font-size: clamp(12px, 1.25cqw, 18px);
  }
  .sheet {
    left: auto;
    right: 1.2%;
    bottom: 3%;
    width: 32%;
    max-height: 66%;
  }
  .float {
    top: 16%;
    bottom: 17%;
    max-width: 62%;
  }
}

@keyframes rise {
  from {
    transform: translateY(16px);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .sheet {
    animation: none;
  }
}
</style>
