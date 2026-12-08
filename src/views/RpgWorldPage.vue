<template>
  <ion-page>
    <ion-content class="world-content game-screen" :fullscreen="true" :scroll-y="false">
      <div class="world">
        <div class="frame">
          <!-- La carte, dessinée par Phaser : glisser pour la parcourir, toucher un lieu pour y aller -->
          <WorldCanvas ref="canvasRef" class="viewport" :state="viewState" @place="onPlace" />
          <!-- Mêmes lieux pour le clavier et les lecteurs d'écran -->
          <nav class="sr-only" aria-label="Lieux du monde">
            <button v-for="p in WORLD_PLACES" :key="p.id" type="button" @click="onPlace(p.id)">
              {{ p.name }} : {{ isOpen(p) ? p.sub : 'bientôt' }}
            </button>
          </nav>

          <GameTopBar class="hud-top" />
          <h1 class="title"><span>Le Monde d’IMAN LEVELING</span></h1>

          <p v-if="hint" class="hint" role="status">{{ hint }}</p>

          <div v-if="libraryOpen" class="float">
            <LibraryPanel @close="libraryOpen = false" />
          </div>

          <nav class="dock" aria-label="Menu du monde">
            <router-link to="/tabs/rpg" class="dock-btn">
              <img :src="worldArt('ico-maison')" alt="" /><span>Ville</span>
            </router-link>
            <router-link to="/tabs/rpg?panel=quetes" class="dock-btn">
              <img :src="worldArt('ico-parchemin')" alt="" /><span>Quêtes</span>
            </router-link>
            <button type="button" class="dock-btn" :class="{ on: libraryOpen }" @click="libraryOpen = !libraryOpen">
              <img :src="worldArt('ico-livre')" alt="" /><span>Bibliothèque</span>
            </button>
            <router-link to="/tabs/rpg/start" class="dock-btn">
              <img :src="worldArt('ico-etoile')" alt="" /><span>Accueil</span>
            </router-link>
          </nav>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonPage, onIonViewDidEnter, onIonViewWillLeave } from '@ionic/vue';
import WorldCanvas from '@/components/game/WorldCanvas.vue';
import { spriteSet } from '@/data/characters';
import type { WorldViewState } from '@/game/world/types';
import { useRpgStore } from '@/stores/rpg';
import GameTopBar from '@/components/game/GameTopBar.vue';
import LibraryPanel from '@/components/game/LibraryPanel.vue';
import { WORLD_PLACES, worldArt, type WorldPlace } from '@/data/world';
import { playSfx } from '@/services/sfx';
import { useAvatarStore } from '@/stores/avatar';
import { useGameSettingsStore } from '@/stores/gameSettings';
import { cityState, hourOf } from '@/utils/cityTime';

/** La carte du monde : la Ville Lumière et les régions qui s'ouvriront ensuite. */
const avatar = useAvatarStore();
const game = useGameSettingsStore();
const router = useRouter();

const store = useRpgStore();
const canvasRef = ref<InstanceType<typeof WorldCanvas> | null>(null);
const libraryOpen = ref(false);
const picked = ref('');
const hint = ref('');
let hintTimer = 0;

const now = ref(new Date());
const timer = window.setInterval(() => (now.value = new Date()), 60_000);
onBeforeUnmount(() => {
  window.clearInterval(timer);
  window.clearTimeout(hintTimer);
});
const city = computed(() => cityState(game.data.realtimeWorld ? hourOf(now.value) : 11));

const isOpen = (p: WorldPlace) => Boolean(p.to || p.panel);

/** Lieu du monde de chaque étape du parcours ; tout commence à la maison. */
const WORLD_OF_PLACE: Record<string, string> = { maison: 'maison', ecole: 'universite', travail: 'marche' };
const quest = computed(() => {
  if (store.totals.done === 0 || !store.current) return 'maison';
  if (store.finished) return 'ville';
  return WORLD_OF_PLACE[store.current.id] ?? 'ville';
});

const viewState = computed<WorldViewState>(() => ({
  open: WORLD_PLACES.filter(isOpen).map((p) => p.id),
  quest: quest.value,
  picked: picked.value,
  portrait: spriteSet(avatar.id).portrait,
  tint: { color: city.value.tint.color, opacity: city.value.tint.opacity },
  still: game.reducedMotion,
}));

function onPlace(id: string) {
  const p = WORLD_PLACES.find((x) => x.id === id);
  if (p) go(p);
}

onIonViewWillLeave(() => canvasRef.value?.pause());
onIonViewDidEnter(() => canvasRef.value?.enter());

function go(p: WorldPlace) {
  picked.value = p.id;
  if (p.panel === 'library') {
    playSfx('select');
    libraryOpen.value = true;
  } else if (p.to) {
    playSfx('select');
    void router.push(p.to);
  } else {
    playSfx('bad');
    hint.value = `${p.name} (${p.sub.toLowerCase()}) ouvrira dans une prochaine version, in cha Allah.`;
    window.clearTimeout(hintTimer);
    hintTimer = window.setTimeout(() => (hint.value = ''), 3500);
  }
}

onMounted(async () => {
  if (!avatar.loaded) await avatar.load();
  if (!store.loaded) await store.load();
});
</script>

<style scoped>
.world-content {
  --background: #1d6fd0;
}
.world {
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
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.sr-only:focus-within {
  top: 70px;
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
.hud-top {
  position: absolute;
  top: calc(env(safe-area-inset-top) + 8px);
  left: 8px;
  right: 8px;
  z-index: 3;
}
.title {
  display: none;
}
.hint {
  position: absolute;
  left: 50%;
  bottom: calc(env(safe-area-inset-bottom) + 96px);
  z-index: 3;
  width: min(90%, 420px);
  margin: 0;
  padding: 10px 14px;
  border: 3px solid #e3d29a;
  border-radius: 14px;
  background: #fbf6e4;
  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.25);
  font-size: 13px;
  font-weight: 800;
  text-align: center;
  transform: translateX(-50%);
}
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
.dock {
  position: absolute;
  left: 50%;
  bottom: calc(env(safe-area-inset-bottom) + 10px);
  z-index: 3;
  display: flex;
  gap: 6px;
  transform: translateX(-50%);
}
.dock-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  width: 82px;
  height: 70px;
  border: 3px solid #e9c55a;
  border-radius: 18px;
  background: linear-gradient(180deg, #fffaf0, #efe6cf);
  box-shadow:
    0 0 0 2px #17683c,
    0 4px 0 2px #0f4a2a;
  color: #10372a;
  font: inherit;
  font-size: 11px;
  font-weight: 800;
  text-decoration: none;
}
.dock-btn img {
  width: 38px;
  height: 38px;
  object-fit: contain;
}
.dock-btn.on {
  background: linear-gradient(180deg, #fff3b0, #ffd86a);
}
.dock-btn:active {
  transform: translateY(3px);
}

/* Grand écran en paysage : toute la carte ; tout ce qui est posé dessus suit sa largeur
   (1cqw = 1 % de la carte affichée), pour garder les proportions de la maquette sur tout écran */
@media (min-width: 768px) and (orientation: landscape) {
  .world {
    display: grid;
    place-items: center;
    container-type: size;
    background: #1d6fd0;
  }
  .frame {
    width: min(100cqw, calc(100cqh * 1672 / 941));
    height: auto;
    aspect-ratio: 1672 / 941;
    container-type: inline-size;
  }
  .viewport {
    overflow: hidden;
  }
  .stage {
    width: 100%;
  }
  .hud-top {
    top: 1.4%;
    left: 1%;
    right: 1%;
  }
  .title {
    position: absolute;
    left: 50%;
    top: 1.6%;
    z-index: 2;
    display: block;
    margin: 0;
    padding: 0.5cqw 2.4cqw;
    border: max(2px, 0.25cqw) solid #e9c55a;
    border-radius: 1cqw;
    background: linear-gradient(180deg, #1f7a48, #10503a);
    box-shadow: 0 0.3cqw 0 #0b3a28;
    color: #ffffff;
    font-size: clamp(13px, 1.9cqw, 32px);
    font-weight: 900;
    transform: translateX(-50%);
    white-space: nowrap;
    text-shadow: 0 2px 0 rgba(0, 0, 0, 0.35);
  }
  .tag {
    gap: 0.4cqw;
    padding: 0.2cqw 0.8cqw 0.2cqw 0.2cqw;
    border-width: max(2px, 0.18cqw);
    box-shadow: 0 0.2cqw 0 rgba(0, 0, 0, 0.35);
  }
  .tag.right {
    padding: 0.2cqw 0.2cqw 0.2cqw 0.8cqw;
  }
  .tag.main {
    padding: 0.3cqw 1.2cqw 0.3cqw 0.3cqw;
    border-width: max(2px, 0.25cqw);
  }
  .pin {
    width: clamp(18px, 2.1cqw, 44px);
    height: clamp(18px, 2.1cqw, 44px);
  }
  .tag.main .pin {
    width: clamp(24px, 2.9cqw, 58px);
    height: clamp(24px, 2.9cqw, 58px);
  }
  .tag-text strong {
    font-size: clamp(9px, 0.95cqw, 17px);
  }
  .tag.main .tag-text strong {
    font-size: clamp(12px, 1.45cqw, 24px);
  }
  .tag-text small {
    font-size: clamp(8px, 0.7cqw, 12px);
  }
  .lock {
    font-size: clamp(8px, 0.75cqw, 13px);
  }
  .me-face {
    width: clamp(30px, 3.3cqw, 56px);
    height: clamp(30px, 3.3cqw, 56px);
    border-width: max(2px, 0.2cqw);
  }
  .me-face :deep(svg) {
    width: 100%;
    height: 100%;
  }
  .dock {
    bottom: 1.8%;
    gap: 0.9cqw;
  }
  .dock-btn {
    flex-direction: row;
    gap: 0.5cqw;
    width: auto;
    height: clamp(34px, 3.9cqw, 58px);
    padding: 0 1.3cqw 0 0.7cqw;
    border-width: max(2px, 0.2cqw);
    border-radius: 1.3cqw;
    font-size: clamp(11px, 1.15cqw, 18px);
    white-space: nowrap;
  }
  .dock-btn img {
    width: clamp(22px, 2.7cqw, 44px);
    height: clamp(22px, 2.7cqw, 44px);
  }
  .hint {
    bottom: 11%;
  }
  .float {
    top: 14%;
    bottom: 13%;
    max-width: 62%;
  }
}

/* Écran large mais peu haut (téléphone tenu à l'horizontale) : le titre laisse la place à la barre du haut */
@media (min-width: 768px) and (orientation: landscape) and (max-height: 560px) {
  .title {
    display: none;
  }
}

@keyframes bob {
  50% {
    transform: translate(-50%, calc(-100% - 5px));
  }
}
@media (prefers-reduced-motion: reduce) {
  .me {
    animation: none;
  }
}
</style>
