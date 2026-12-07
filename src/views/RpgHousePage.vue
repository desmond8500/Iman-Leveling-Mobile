<template>
  <ion-page>
    <ion-content class="house-content game-screen" :fullscreen="true" :scroll-y="false">
      <div class="house" :class="`moment-${moment}`">
        <img class="facade" :src="facade" alt="La maison familiale" />
        <div class="tint" aria-hidden="true" />

        <GameTopBar class="hud-top" />

        <router-link to="/tabs/rpg" class="back" aria-label="Retour à la Ville Lumière">
          <ion-icon :icon="mapOutline" aria-hidden="true" />
          <span>Ville</span>
        </router-link>

        <!-- Entrer : la famille t'attend à l'intérieur -->
        <button type="button" class="enter" @click="enter">
          <ion-icon :icon="enterOutline" aria-hidden="true" />
          <span>Entrer</span>
          <small v-if="left">{{ left }} à voir</small>
        </button>

        <p v-if="hint" class="hint" role="status">{{ hint }}</p>

        <!-- Famille : chaque personne, sa pièce et l'état de sa question -->
        <section v-if="panel === 'famille'" class="sheet" aria-label="Famille">
          <header class="sheet-head">
            <h2>Famille</h2>
            <button type="button" class="sheet-close" aria-label="Fermer" @click="panel = null">
              <ion-icon :icon="closeIcon" />
            </button>
          </header>
          <ul class="family">
            <li v-for="e in family" :key="e.id">
              <button type="button" class="member" :class="{ done: store.cleared(e.id) }" @click="talk(e.id)">
                <img v-if="roomOf(e.id)" class="room" :src="roomOf(e.id)" alt="" />
                <span class="face"><CharacterSprite :id="npcSprite(e.id)" portrait :size="44" /></span>
                <span class="who">
                  <strong>{{ e.who }}</strong>
                  <small>{{ ROOM_LABELS[ROOM_OF[e.id]] ?? '' }} · {{ e.topic }}</small>
                </span>
                <span class="state">{{ store.cleared(e.id) ? '✓' : '!' }}</span>
              </button>
            </li>
          </ul>
        </section>

        <div v-if="panel === 'etude'" class="float">
          <LibraryPanel @close="panel = null" />
        </div>

        <!-- Menu de la maison -->
        <nav class="menu" aria-label="Menu de la maison">
          <button
            v-for="m in MENU"
            :key="m.id"
            type="button"
            class="m-btn"
            :class="{ active: m.id === active }"
            :aria-current="m.id === 'accueil' ? 'page' : undefined"
            @click="pick(m.id)"
          >
            <ion-icon :icon="m.icon" aria-hidden="true" />
            <span>{{ m.label }}</span>
          </button>
        </nav>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import {
  bagHandleOutline,
  bedOutline,
  bookOutline,
  close as closeIcon,
  clipboardOutline,
  enterOutline,
  home,
  mapOutline,
  peopleOutline,
} from 'ionicons/icons';
import CharacterSprite from '@/components/CharacterSprite.vue';
import GameTopBar from '@/components/game/GameTopBar.vue';
import LibraryPanel from '@/components/game/LibraryPanel.vue';
import { useCityClock } from '@/composables/useCityClock';
import { houseFacade, ROOM_LABELS, ROOM_OF, roomOf } from '@/data/maison';
import { npcSprite } from '@/data/npcs';
import { playSfx } from '@/services/sfx';
import { useRpgStore } from '@/stores/rpg';

/** Devant la maison familiale : la façade, le menu de la maison et l'entrée. */
const store = useRpgStore();
const router = useRouter();
const { background: moment } = useCityClock();
const facade = houseFacade();

type MenuId = 'accueil' | 'chambre' | 'etude' | 'famille' | 'taches' | 'inventaire';
const MENU: { id: MenuId; label: string; icon: string }[] = [
  { id: 'accueil', label: 'Accueil', icon: home },
  { id: 'chambre', label: 'Chambre', icon: bedOutline },
  { id: 'etude', label: 'Étude', icon: bookOutline },
  { id: 'famille', label: 'Famille', icon: peopleOutline },
  { id: 'taches', label: 'Tâches', icon: clipboardOutline },
  { id: 'inventaire', label: 'Inventaire', icon: bagHandleOutline },
];
const panel = ref<'famille' | 'etude' | null>(null);
const active = computed<MenuId>(() => panel.value ?? 'accueil');

const house = computed(() => store.places.find((p) => p.id === 'maison'));
const family = computed(() => house.value?.encounters ?? []);
const left = computed(() => family.value.filter((e) => !store.cleared(e.id)).length);

const hint = ref('');
let hintTimer = 0;
function say(text: string) {
  hint.value = text;
  window.clearTimeout(hintTimer);
  hintTimer = window.setTimeout(() => (hint.value = ''), 3200);
}
onBeforeUnmount(() => window.clearTimeout(hintTimer));
onMounted(() => {
  if (!store.loaded) void store.load();
});

function pick(id: MenuId) {
  playSfx('tap');
  if (id === 'accueil') panel.value = null;
  else if (id === 'chambre') void router.push('/tabs/rpg/character?edit=1');
  else if (id === 'etude') panel.value = panel.value === 'etude' ? null : 'etude';
  else if (id === 'famille') panel.value = panel.value === 'famille' ? null : 'famille';
  else if (id === 'taches') void router.push('/tabs/home');
  else {
    playSfx('bad');
    say("L'inventaire arrivera dans une prochaine version, in cha Allah.");
  }
}
function enter() {
  playSfx('select');
  void router.push('/tabs/rpg/place/maison');
}
function talk(id: string) {
  playSfx('select');
  void router.push(`/tabs/rpg/q/${id}`);
}
</script>

<style scoped>
.house-content {
  --background: #1a5156;
}
.house {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  font-family: 'Arial Rounded MT Bold', 'Nunito', system-ui, Arial, sans-serif;
}
.facade {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 55%;
}
/* Lumière selon le moment de la journée (l'image est dessinée en plein jour) */
.tint {
  position: absolute;
  inset: 0;
  pointer-events: none;
  transition: background 1.2s ease;
}
.moment-aube .tint {
  background: linear-gradient(180deg, rgba(255, 140, 190, 0.28), rgba(255, 190, 140, 0.12));
  mix-blend-mode: multiply;
}
.moment-crepuscule .tint {
  background: linear-gradient(180deg, rgba(255, 120, 60, 0.35), rgba(160, 70, 120, 0.2));
  mix-blend-mode: multiply;
}
.moment-nuit .tint {
  background: linear-gradient(180deg, rgba(10, 20, 70, 0.72), rgba(20, 30, 80, 0.55));
  mix-blend-mode: multiply;
}
.hud-top {
  position: absolute;
  top: calc(env(safe-area-inset-top) + 8px);
  left: 8px;
  right: 8px;
  z-index: 3;
}
.back {
  position: absolute;
  top: calc(env(safe-area-inset-top) + 96px);
  left: 10px;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border: 2px solid #e9f3ef;
  border-radius: 999px;
  outline: 2px solid #0d3134;
  background: #1a5156;
  color: #ffffff;
  font-size: 14px;
  font-weight: 800;
  text-decoration: none;
}
.back ion-icon {
  font-size: 18px;
}
.enter {
  position: absolute;
  left: 50%;
  bottom: calc(env(safe-area-inset-bottom) + 118px);
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 22px;
  border: 3px solid #fff3c4;
  border-radius: 999px;
  outline: 3px solid #5b4521;
  background: linear-gradient(180deg, #ffd65a, #f0a81a);
  box-shadow: 0 5px 0 #8a5a12, 0 8px 12px rgba(0, 0, 0, 0.35);
  color: #3b2506;
  font: inherit;
  font-size: 20px;
  font-weight: 900;
  transform: translateX(-50%);
  animation: enter-pulse 2s ease-in-out infinite;
}
.enter ion-icon {
  font-size: 24px;
}
.enter small {
  padding: 2px 8px;
  border-radius: 999px;
  background: #1a5156;
  color: #ffffff;
  font-size: 12px;
}
.enter:active {
  transform: translateX(-50%) translateY(3px);
  box-shadow: 0 2px 0 #8a5a12;
}
@keyframes enter-pulse {
  0%,
  100% {
    filter: brightness(1);
  }
  50% {
    filter: brightness(1.12);
  }
}
:global(html.game-still) .enter {
  animation: none;
}

.menu {
  position: absolute;
  left: 50%;
  bottom: calc(env(safe-area-inset-bottom) + 12px);
  z-index: 3;
  display: flex;
  gap: 8px;
  max-width: calc(100% - 16px);
  transform: translateX(-50%);
}
.m-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  width: 92px;
  height: 84px;
  padding: 4px;
  border: 3px solid #e9f3ef;
  border-radius: 16px;
  outline: 2px solid #0d3134;
  background: linear-gradient(180deg, #23646a 0%, #1a5156 60%, #14454a 100%);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.2),
    0 4px 0 rgba(0, 0, 0, 0.35);
  color: #ffffff;
  font: inherit;
  font-size: 15px;
  font-weight: 900;
  text-shadow: 0 2px 0 rgba(0, 0, 0, 0.35);
}
.m-btn ion-icon {
  font-size: 34px;
}
.m-btn.active {
  border-color: #ffe27a;
  outline-color: #8a6414;
  background: linear-gradient(180deg, #2f9a4e 0%, #1f7a3d 60%, #17633a 100%);
}
.m-btn.active ion-icon {
  color: #ffc94a;
}
.m-btn:active {
  transform: translateY(3px);
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.35);
}

.hint {
  position: absolute;
  left: 50%;
  bottom: calc(env(safe-area-inset-bottom) + 180px);
  z-index: 4;
  max-width: min(420px, calc(100% - 24px));
  margin: 0;
  padding: 8px 14px;
  border: 2px solid #c9a95a;
  border-radius: 12px;
  background: #fff9e6;
  color: #2b2414;
  font-size: 14px;
  font-weight: 700;
  text-align: center;
  transform: translateX(-50%);
}

.sheet {
  position: absolute;
  top: calc(env(safe-area-inset-top) + 96px);
  right: 10px;
  bottom: calc(env(safe-area-inset-bottom) + 110px);
  z-index: 4;
  display: flex;
  flex-direction: column;
  width: min(380px, calc(100% - 20px));
  padding: 10px;
  border: 3px solid #c9a95a;
  border-radius: 16px;
  outline: 2px solid #5b4521;
  background: #fff9e6;
  color: #2b2414;
}
.sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}
.sheet-head h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 900;
}
.sheet-close {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 50%;
  background: #1a5156;
  color: #ffffff;
  font-size: 20px;
}
.family {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}
.member {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 64px;
  padding: 8px 10px;
  overflow: hidden;
  border: 2px solid #d9c38a;
  border-radius: 12px;
  background: #ffffff;
  color: inherit;
  font: inherit;
  text-align: left;
}
.room {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.28;
}
.face,
.who,
.state {
  position: relative;
}
.face {
  flex: none;
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border: 2px solid #ffffff;
  border-radius: 50%;
  outline: 2px solid #1a5156;
  background: #e9fbff;
  overflow: hidden;
}
.who {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  line-height: 1.25;
}
.who strong {
  font-size: 16px;
}
.who small {
  overflow: hidden;
  color: #5a4c2c;
  font-size: 12px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.state {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 2px solid #3b2a08;
  border-radius: 50%;
  background: #f4b712;
  font-weight: 900;
}
.member.done .state {
  border-color: #0f4d25;
  background: #3fbf55;
  color: #ffffff;
}
.float {
  position: absolute;
  left: 10px;
  right: 10px;
  top: calc(env(safe-area-inset-top) + 96px);
  bottom: calc(env(safe-area-inset-bottom) + 110px);
  z-index: 4;
  display: flex;
  flex-direction: column;
}

/* Téléphone étroit : menu sur toute la largeur */
@media (max-width: 640px) {
  .menu {
    gap: 4px;
  }
  .m-btn {
    width: calc((100vw - 40px) / 6);
    height: 68px;
    border-radius: 12px;
    font-size: 11px;
  }
  .m-btn ion-icon {
    font-size: 26px;
  }
  .enter {
    bottom: calc(env(safe-area-inset-bottom) + 100px);
    font-size: 18px;
  }
  .sheet,
  .float {
    bottom: calc(env(safe-area-inset-bottom) + 92px);
  }
}
/* Écran peu haut (téléphone à l'horizontale) */
@media (max-height: 560px) {
  .m-btn {
    width: 74px;
    height: 58px;
    font-size: 12px;
  }
  .m-btn ion-icon {
    font-size: 24px;
  }
  .enter {
    bottom: calc(env(safe-area-inset-bottom) + 80px);
    padding: 6px 16px;
    font-size: 16px;
  }
  .back {
    top: calc(env(safe-area-inset-top) + 66px);
  }
  .sheet,
  .float {
    top: calc(env(safe-area-inset-top) + 64px);
    bottom: calc(env(safe-area-inset-bottom) + 78px);
  }
}
</style>
