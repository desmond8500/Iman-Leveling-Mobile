<template>
  <ion-page>
    <ion-content class="plan-content game-screen" :fullscreen="true" :scroll-y="false">
      <div class="plan">
        <!-- La maison vue de dessus (Phaser) : flèches, manette ou clic pour se déplacer -->
        <HouseCanvas
          ref="canvasRef"
          :state="viewState"
          :start="startPos"
          @exit="leave"
          @talk="onTalk"
          @say="onSay"
          @moved="onMoved"
        />

        <GameTopBar class="hud-top" />
        <h1 class="floor"><span aria-hidden="true">🏠</span> {{ floorName }}</h1>

        <p v-if="showHelp" class="help" role="note" @click="hideHelp">
          Flèches, manette ou clic pour te déplacer · Espace, Entrée ou A pour parler
          <span class="help-x" aria-hidden="true">✕</span>
        </p>

        <nav class="nav">
          <router-link to="/tabs/rpg/monde" class="nav-btn" aria-label="Sortir sur la carte du monde">
            <ion-icon :icon="mapOutline" aria-hidden="true" /><span>Monde</span>
          </router-link>
        </nav>

        <!-- Les membres de la famille, pour le clavier et les lecteurs d'écran -->
        <nav class="sr-only" aria-label="Parler à la famille">
          <button v-for="m in members" :key="m.id" type="button" @click="onTalk(m.id)">
            Parler à {{ m.who }} : {{ m.topic }}{{ store.cleared(m.id) ? ' (réussi)' : '' }}
          </button>
        </nav>

        <GameDialogue
          v-if="talk"
          :name="talk.name"
          :sprite="talk.sprite"
          :player="avatar.id"
          :text="talk.text"
          :choices="talk.choices"
          :mood="talk.mood"
          world-behind
          @choose="onChoose"
        />
      </div>
    </ion-content>
  </ion-page>
</template>

<script lang="ts">
import type { HousePosition } from '@/game/house/types';
/** Dernière position dans la maison, gardée tant que l'app reste ouverte (au début : devant la porte). */
let lastPos: HousePosition = { floor: 'rdc', x: 23, y: 23, face: 'up' };
</script>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonIcon, IonPage, onIonViewDidEnter, onIonViewWillLeave } from '@ionic/vue';
import { mapOutline } from 'ionicons/icons';
import GameDialogue from '@/components/game/GameDialogue.vue';
import GameTopBar from '@/components/game/GameTopBar.vue';
import HouseCanvas from '@/components/game/HouseCanvas.vue';
import { useCityClock } from '@/composables/useCityClock';
import { npcSprite } from '@/data/npcs';
import type { HouseViewState } from '@/game/house/types';
import { playSfx } from '@/services/sfx';
import { useAvatarStore } from '@/stores/avatar';
import { useGameSettingsStore } from '@/stores/gameSettings';
import { useRpgStore } from '@/stores/rpg';
import type { DialogueChoice } from '@/utils/dialogue';

/**
 * La maison familiale (rez-de-chaussée et étage), vue de dessus comme un RPG de poche : on y
 * promène son héros et on parle à la famille ; chaque personne pose sa question du parcours.
 */
const store = useRpgStore();
const avatar = useAvatarStore();
const gameSettings = useGameSettingsStore();
const router = useRouter();
const { city } = useCityClock();

const canvasRef = ref<InstanceType<typeof HouseCanvas> | null>(null);
const startPos: HousePosition = { ...lastPos };
const floor = ref(lastPos.floor);
const floorName = computed(() => (floor.value === 'r1' ? 'Maison – Étage (R+1)' : 'Maison – Rez-de-chaussée'));

const HELP_KEY = 'iman.house.help.seen';
const showHelp = ref(typeof localStorage === 'undefined' || localStorage.getItem(HELP_KEY) !== '1');
function hideHelp() {
  showHelp.value = false;
  try {
    localStorage.setItem(HELP_KEY, '1');
  } catch {
    /* stockage indisponible */
  }
}

const house = computed(() => store.places.find((p) => p.id === 'maison'));
const members = computed(() => house.value?.encounters ?? []);

interface Talk {
  id: string;
  name: string;
  sprite: string;
  text: string;
  choices: DialogueChoice[];
  mood: 'neutral' | 'happy';
}
const talk = ref<Talk | null>(null);

const viewState = computed<HouseViewState>(() => ({
  avatarId: avatar.id,
  cleared: members.value.filter((m) => store.cleared(m.id)).map((m) => m.id),
  tint: { color: city.value.tint.color, opacity: city.value.tint.opacity * 0.6 },
  still: gameSettings.reducedMotion,
  walkFactor: gameSettings.walkFactor,
  frozen: !!talk.value,
}));

/** Portraits des dialogues pour les habitants sans rencontre. */
const SAY_SPRITE: Record<string, string> = { tante: 'violette' };

function onTalk(id: string) {
  const m = members.value.find((x) => x.id === id);
  if (!m) return;
  playSfx('select');
  const done = store.cleared(id);
  talk.value = {
    id,
    name: m.who,
    sprite: npcSprite(id),
    mood: done ? 'happy' : 'neutral',
    text: done
      ? `Macha'Allah, tu as bien répondu sur « ${m.topic.toLowerCase()} ». Tu veux revoir la leçon ?`
      : `Assalamou aleykoum ! J'ai une question pour toi sur « ${m.topic.toLowerCase()} ».`,
    choices: done
      ? [
          { id: 'go', label: 'Revoir la leçon' },
          { id: 'close', label: 'Merci, à plus tard', muted: true },
        ]
      : [
          { id: 'go', label: 'Je réponds !' },
          { id: 'close', label: 'Plus tard', muted: true },
        ],
  };
}

function onSay(text: string, sprite: string) {
  playSfx('tap');
  talk.value = { id: '', name: 'Tante', sprite: SAY_SPRITE[sprite] ?? 'violette', mood: 'happy', text, choices: [{ id: 'close', label: 'Wa aleykoum salam !' }] };
}

function onChoose(choice: string) {
  const t = talk.value;
  talk.value = null;
  if (choice === 'go' && t?.id) void router.push(`/tabs/rpg/q/${t.id}`);
}

function onMoved(pos: HousePosition) {
  lastPos = { ...pos };
  floor.value = pos.floor;
}

/** Sortie par la porte d'entrée : retour sur la carte du monde. */
function leave() {
  playSfx('tap');
  void router.push('/tabs/rpg/monde');
}

onIonViewDidEnter(() => canvasRef.value?.enter());
onIonViewWillLeave(() => canvasRef.value?.pause());

onMounted(() => {
  if (!store.loaded) void store.load();
  if (!avatar.loaded) void avatar.load();
});
</script>

<style scoped>
.plan-content {
  --background: #2d6b35;
}
.plan {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  font-family: 'Arial Rounded MT Bold', 'Nunito', system-ui, Arial, sans-serif;
}
.hud-top {
  position: absolute;
  top: calc(env(safe-area-inset-top) + 8px);
  left: 8px;
  right: 8px;
  z-index: 3;
  pointer-events: none;
}
.hud-top :deep(a) {
  pointer-events: auto;
}
.nav {
  position: absolute;
  left: 10px;
  bottom: calc(env(safe-area-inset-bottom) + 10px);
  z-index: 3;
  display: flex;
  gap: 8px;
}
.nav-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: 2px solid #e9f3ef;
  border-radius: 999px;
  outline: 2px solid #0d3134;
  background: #1a5156;
  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.35);
  color: #ffffff;
  font-size: 14px;
  font-weight: 800;
  text-decoration: none;
}
.nav-btn ion-icon {
  font-size: 18px;
}
.card {
  position: absolute;
  right: 10px;
  bottom: calc(env(safe-area-inset-bottom) + 10px);
  z-index: 4;
  width: min(320px, calc(100% - 20px));
  padding: 12px 14px;
  border: 3px solid #c9a95a;
  border-radius: 16px;
  outline: 2px solid #5b4521;
  background: linear-gradient(180deg, #fff9e6, #f7ecc8);
  box-shadow: 0 5px 0 rgba(0, 0, 0, 0.3);
  color: #2b2414;
}
.card h2 {
  margin: 0 36px 8px 0;
  font-size: 19px;
  font-weight: 900;
}
.card-close {
  position: absolute;
  top: 8px;
  right: 8px;
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 0;
  border-radius: 50%;
  background: #1a5156;
  color: #ffffff;
  font-size: 18px;
}
.who {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.who strong {
  display: block;
  font-size: 16px;
}
.who small {
  color: #5a4c2c;
  font-size: 13px;
  font-weight: 700;
}
.face {
  flex: none;
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border: 3px solid #ffffff;
  border-radius: 50%;
  outline: 2px solid #1a5156;
  background: #e9fbff;
  overflow: hidden;
}
.text {
  margin: 0 0 6px;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.4;
}
.go {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  margin-top: 6px;
  padding: 9px 14px;
  border: 3px solid #fff3c4;
  border-radius: 999px;
  outline: 2px solid #5b4521;
  background: linear-gradient(180deg, #ffd65a, #f0a81a);
  box-shadow: 0 4px 0 #8a5a12;
  color: #3b2506;
  font: inherit;
  font-size: 17px;
  font-weight: 900;
}
.go:active {
  transform: translateY(3px);
  box-shadow: 0 1px 0 #8a5a12;
}
@media (max-height: 560px) {
  .card {
    padding: 8px 10px;
  }
  .card h2 {
    font-size: 16px;
  }
  .nav-btn {
    padding: 6px 10px;
    font-size: 12px;
  }
}
.floor {
  position: absolute;
  top: calc(env(safe-area-inset-top) + 84px);
  left: 50%;
  z-index: 3;
  margin: 0;
  padding: 6px 16px;
  border: 2px solid #e9c55a;
  border-radius: 999px;
  background: linear-gradient(180deg, #1f7a48, #10503a);
  box-shadow: 0 3px 0 #0b3a28;
  color: #ffffff;
  font-size: 15px;
  font-weight: 900;
  white-space: nowrap;
  transform: translateX(-50%);
  pointer-events: none;
}
.help {
  position: absolute;
  left: 50%;
  bottom: calc(env(safe-area-inset-bottom) + 64px);
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: calc(100% - 24px);
  margin: 0;
  padding: 8px 14px;
  border-radius: 12px;
  background: rgba(11, 42, 34, 0.88);
  color: #ffffff;
  font-size: 13px;
  font-weight: 800;
  text-align: center;
  transform: translateX(-50%);
  cursor: pointer;
}
.help-x {
  opacity: 0.7;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.sr-only:focus-within {
  top: 130px;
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
  background: rgba(11, 42, 34, 0.92);
  white-space: normal;
}
</style>
