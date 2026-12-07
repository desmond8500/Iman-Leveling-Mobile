<template>
  <ion-page>
    <ion-content class="hub-content game-screen" :fullscreen="true" :scroll-y="false">
      <div class="hub">
        <div class="frame" :class="{ talking: !!talkNode }">
          <!-- La ville : défile horizontalement sur téléphone, tient entière sur grand écran -->
          <div ref="viewport" class="viewport">
            <div ref="stageEl" class="stage">
              <!-- Fond du moment de la journée ; l'ancien reste dessous le temps du fondu -->
              <img v-if="prevBackground" :key="`prev-${prevBackground}`" class="city" :src="hubBackground(prevBackground)" alt="" />
              <img :key="background" class="city fade-in" :src="hubBackground(background)" alt="" decoding="async" />
              <svg class="layer" :viewBox="`0 0 ${HUB_W} ${HUB_H}`" role="group" aria-label="Ville du parcours">
                <defs>
                  <filter id="soft" x="-10%" y="-10%" width="120%" height="120%">
                    <feGaussianBlur stdDeviation="14" />
                  </filter>
                </defs>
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
                </g>

                <!-- Arbres et drapeaux qui ondulent dans le vent -->
                <CityAmbience layer="back" :background="hubBackground(background)" :night="background === 'nuit'" :lit="lit" :park="city.buildings.parc?.crowd" />

                <!-- Les passants : leur nombre suit l'heure (mosquée aux prières, parc le soir, rien la nuit) -->
                <g class="crowd" aria-hidden="true">
                  <g v-for="c in crowd" :key="c.key">
                    <ellipse v-if="!c.ownShadow" :cx="c.at.x" :cy="c.at.y" rx="24" ry="7" class="shadow" />
                    <CharacterSprite
                      :id="c.sprite"
                      anim="turned"
                      :facing="c.facing"
                      :phase="c.phase"
                      :px="CROWD_PX"
                      :x="c.at.x - 8 * CROWD_PX"
                      :y="c.at.y - 24.5 * CROWD_PX"
                    />
                  </g>
                </g>

                <!-- L'imam devant la mosquée -->
                <g
                  class="imam"
                  role="button"
                  tabindex="0"
                  :aria-label="`Parler à ${IMAM.name}`"
                  @click="talkToImam"
                  @keydown.enter.prevent="talkToImam"
                  @keydown.space.prevent="talkToImam"
                >
                  <rect :x="HUB_IMAM.x - 40" :y="HUB_IMAM.y - 125" width="80" height="132" class="hit" rx="18" />
                  <ellipse :cx="HUB_IMAM.x" :cy="HUB_IMAM.y" rx="24" ry="7" class="shadow" />
                  <CharacterSprite
                    :id="IMAM.id"
                    anim="turned"
                    :facing="pos.x < HUB_IMAM.x ? -1 : 1"
                    :px="IMAM_PX"
                    :x="HUB_IMAM.x - 8 * IMAM_PX"
                    :y="HUB_IMAM.y - 24.5 * IMAM_PX"
                  />
                  <g :transform="`translate(${HUB_IMAM.x + 30} ${HUB_IMAM.y - 132})`" class="badge" aria-hidden="true">
                    <g class="bob">
                      <image :href="uiArt('bulle-exclamation')" x="-24" y="-24" width="48" height="47" />
                    </g>
                  </g>
                </g>

                <!-- Le joueur -->
                <g class="player" aria-hidden="true">
                  <ellipse :cx="pos.x" :cy="pos.y" rx="28" ry="9" class="shadow" />
                  <CharacterSprite :id="avatar.id" :anim="walking ? 'walk' : 'idle'" :facing="facing" :heading="heading" :px="PX" :x="pos.x - 8 * PX" :y="pos.y - 24.5 * PX" />
                </g>

                <!-- La nuit, les bâtiments fermés ont leurs fenêtres éteintes -->
                <g v-if="dark" class="shades" aria-hidden="true">
                  <template v-for="b in HUB_BUILDINGS" :key="`shade-${b.id}`">
                    <rect v-if="b.shade && closed(b)" :x="b.shade.x" :y="b.shade.y" :width="b.shade.w" :height="b.shade.h" rx="30" class="shade" filter="url(#soft)" />
                  </template>
                </g>

                <!-- Étoiles, lune, lampadaires et fontaine -->
                <CityAmbience layer="front" :background="hubBackground(background)" :night="background === 'nuit'" :lit="lit" />

                <g v-for="b in HUB_BUILDINGS" :key="`badge-${b.id}`" class="sign-wrap">
                  <image :href="hubSign(b.id)" :x="b.sign.x - 95" :y="b.sign.y - 28" width="190" height="56" class="sign" />
                  <g v-if="closed(b)" :transform="`translate(${b.sign.x + 128} ${b.sign.y - 22})`" class="badge" aria-hidden="true">
                    <rect x="-44" y="-17" width="88" height="34" rx="17" class="b-closed" />
                    <text y="5" class="b-text closed-text">Fermé</text>
                  </g>
                  <g v-else :transform="`translate(${b.sign.x + 128} ${b.sign.y - 22})`" class="badge" aria-hidden="true">
                    <template v-if="stateOf(b) === 'open'">
                      <circle r="22" class="b-open" />
                      <text y="9" class="b-text">!</text>
                    </template>
                    <template v-else-if="stateOf(b) === 'cleared'">
                      <circle r="19" class="b-done" />
                      <text y="6" class="b-text small">✓</text>
                    </template>
                    <template v-else-if="stateOf(b) === 'locked'">
                      <circle r="19" class="b-lock" />
                      <text y="6" class="b-text small">🔒</text>
                    </template>
                  </g>
                </g>

                <!-- La maison familiale, au bout du parc : un tableau sur pied qui y mène -->
                <g
                  class="house-pin"
                  role="button"
                  tabindex="0"
                  aria-label="La maison familiale"
                  @click="goHome"
                  @keydown.enter.prevent="goHome"
                >
                  <defs>
                    <clipPath id="house-clip"><rect :x="HOUSE_PIN.x - 92" :y="HOUSE_PIN.y - 176" width="184" height="124" rx="14" /></clipPath>
                  </defs>
                  <rect :x="HOUSE_PIN.x - 6" :y="HOUSE_PIN.y - 56" width="12" height="56" rx="4" class="hp-post" />
                  <rect :x="HOUSE_PIN.x - 98" :y="HOUSE_PIN.y - 182" width="196" height="136" rx="18" class="hp-frame" />
                  <image
                    :href="houseBackground(background)"
                    :x="HOUSE_PIN.x - 92"
                    :y="HOUSE_PIN.y - 176"
                    width="184"
                    height="124"
                    preserveAspectRatio="xMidYMid slice"
                    clip-path="url(#house-clip)"
                  />
                  <rect :x="HOUSE_PIN.x - 62" :y="HOUSE_PIN.y - 70" width="124" height="34" rx="17" class="hp-label" />
                  <text :x="HOUSE_PIN.x" :y="HOUSE_PIN.y - 46" class="hp-text">Maison</text>
                </g>
              </svg>
            </div>
          </div>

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
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { chevronForward, close as closeIcon, enterOutline, footsteps, star } from 'ionicons/icons';
import CharacterSprite from '@/components/CharacterSprite.vue';
import CityAmbience from '@/components/game/CityAmbience.vue';
import GameDialogue from '@/components/game/GameDialogue.vue';
import type { DialogueChoice } from '@/utils/dialogue';
import GameTopBar from '@/components/game/GameTopBar.vue';
import LibraryPanel from '@/components/game/LibraryPanel.vue';
import { useWalker } from '@/composables/useWalker';
import {
  buildingOfPlace,
  HUB_BUILDINGS,
  HUB_CROWDS,
  HUB_FOCUS,
  HUB_H,
  HUB_IMAM,
  HUB_PLAZA,
  HUB_W,
  hubArt,
  hubBackground,
  hubPath,
  hubSign,
  sceneOf,
  type HubBackground,
  type HubBuilding,
} from '@/data/hub';
import { houseBackground } from '@/data/maison';
import { IMAM } from '@/data/npcs';
import { playSfx } from '@/services/sfx';
import { useAvatarStore } from '@/stores/avatar';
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
const PX = 4.5;
const IMAM_PX = 4.6;
const CROWD_PX = 4.2;
/** PNJ de la planche de la ville : leur ombre est déjà dessinée. */
const OWN_SHADOW = new Set(['passant-costume', 'passante-rose', 'garcon-bleu', 'passante-verte', 'vendeur']);
/** Vitesse de marche dans la ville, en pixels de l'image par seconde. */
const SPEED = 360;
const STATUS_TEXT: Record<PlaceStatus, string> = { open: 'En cours', cleared: 'Terminé', locked: 'Verrouillé' };

const store = useRpgStore();
const avatar = useAvatarStore();
const progress = useProgressStore();
const router = useRouter();
const route = useRoute();

const viewport = ref<HTMLElement | null>(null);
const stageEl = ref<HTMLElement | null>(null);
const panel = ref<Panel | null>(null);
const selectedId = ref('');
const shelf = ref('coran');
const talkNode = ref<TalkNode | null>(null);

const { pos, walking, facing, heading, walk, place: teleport } = useWalker(lastPos ?? HUB_PLAZA);

// --- L'heure de la ville ---
/** Pied du tableau de la maison, au bord gauche du parc. */
const HOUSE_PIN = { x: 1090, y: 785 };
const { city, background, clockText } = useCityClock();
/** Fond précédent, gardé sous le nouveau pendant le fondu. */
const prevBackground = ref<HubBackground | null>(null);
watch(background, (_now, before) => (prevBackground.value = before));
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
  await walk(hubPath(pos.value, door), SPEED);
  lastPos = { ...door };
  facing.value = 1;
  talkNode.value = 'root';
}

/** Bâtiments sans lieu du parcours : on y va et ça s'ouvre tout de suite. */
async function visit(b: HubBuilding) {
  if (b.talk) return talkToImam();
  if (walking.value) return;
  panel.value = null;
  await walk(hubPath(pos.value, b.door), SPEED);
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
  await walk(hubPath(pos.value, b.door), SPEED);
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
  follow(pos.value);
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
  aspect-ratio: 1672 / 941;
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
  font-size: 28px;
  font-weight: 900;
  text-anchor: middle;
}
.b-text.small {
  font-size: 20px;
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



/* Moments de la journée : fondu entre deux fonds, façades éteintes des bâtiments fermés */
.crowd,
.shades,
.sign {
  pointer-events: none;
}
.house-pin {
  cursor: pointer;
  filter: drop-shadow(0 6px 4px rgba(0, 0, 0, 0.35));
}
.hp-post {
  fill: #6b4a2a;
  stroke: #3b2814;
  stroke-width: 3;
}
.hp-frame {
  fill: #f7ecc8;
  stroke: #5b4521;
  stroke-width: 4;
}
.hp-label {
  fill: #1a5156;
  stroke: #e9f3ef;
  stroke-width: 3;
}
.hp-text {
  fill: #ffffff;
  font-size: 22px;
  font-weight: 900;
  text-anchor: middle;
}
.house-pin:active {
  transform-box: fill-box;
  transform-origin: 50% 100%;
  transform: scale(0.96);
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
.city.fade-in {
  animation: bg-in 1.5s ease both;
}
.shade {
  fill: #0b1438;
  opacity: 0.6;
  mix-blend-mode: multiply;
}
@keyframes bg-in {
  from {
    opacity: 0;
  }
}
.b-closed {
  fill: #3a4660;
  stroke: #ffffff;
  stroke-width: 3;
}
.b-text.closed-text {
  font-size: 19px;
}
.clock {
  margin-top: 3px;
  color: #8a7546;
  font-size: 11px;
  font-weight: 800;
}

/* L'imam : bulle « ! » au-dessus de lui */
.imam {
  cursor: pointer;
  outline: none;
}
.imam .hit {
  fill: transparent;
}
.imam:focus-visible .hit,
.imam:hover .hit {
  stroke: #ffd84a;
  stroke-width: 4;
  stroke-dasharray: 12 8;
}
.speech-mark {
  fill: #ffffff;
  stroke: #e0a714;
  stroke-width: 3;
  stroke-linejoin: round;
}
.b-text.dark {
  fill: #e0a000;
  font-size: 24px;
}
.imam .bob {
  animation: float 1.6s ease-in-out infinite;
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

@keyframes float {
  50% {
    transform: translateY(-4px);
  }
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
  .imam .bob,
  .sheet {
    animation: none;
  }
}
</style>
