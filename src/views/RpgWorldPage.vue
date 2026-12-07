<template>
  <ion-page>
    <ion-content class="world-content game-screen" :fullscreen="true" :scroll-y="false">
      <div class="world">
        <div class="frame">
          <div ref="viewport" class="viewport">
            <div ref="stageEl" class="stage">
              <img class="map" :src="worldArt('monde')" alt="" decoding="async" />
              <!-- Lumière de l'heure, comme dans la ville -->
              <div class="tint" :style="{ background: city.tint.color, opacity: city.tint.opacity }" aria-hidden="true" />

              <button
                v-for="p in WORLD_PLACES"
                :key="p.id"
                type="button"
                class="area"
                :class="{ open: isOpen(p), picked: picked === p.id }"
                :style="box(p.area)"
                :aria-label="isOpen(p) ? `${p.name} : ${p.sub}` : `${p.name} : bientôt`"
                @click="go(p)"
              />

              <!-- Toi, au cœur de la Ville Lumière -->
              <div class="me" :style="at(WORLD_ME)" aria-hidden="true">
                <span class="me-face"><CharacterSprite :id="avatar.id" portrait :size="52" /></span>
                <span class="me-tip" />
              </div>

              <button
                v-for="p in WORLD_PLACES"
                :key="`tag-${p.id}`"
                type="button"
                class="tag"
                :class="{ open: isOpen(p), main: p.id === 'ville', right: p.tag.right }"
                :style="at(p.tag)"
                tabindex="-1"
                aria-hidden="true"
                @click="go(p)"
              >
                <img class="pin" :src="worldArt(`pin-${p.pin}`)" alt="" />
                <span class="tag-text">
                  <strong>{{ p.name }}</strong>
                  <small v-if="isOpen(p)">{{ p.sub }}</small>
                </span>
                <span v-if="!isOpen(p)" class="lock">🔒</span>
              </button>
            </div>
          </div>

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
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonPage } from '@ionic/vue';
import CharacterSprite from '@/components/CharacterSprite.vue';
import GameTopBar from '@/components/game/GameTopBar.vue';
import LibraryPanel from '@/components/game/LibraryPanel.vue';
import { WORLD_H, WORLD_ME, WORLD_PLACES, WORLD_W, worldArt, type WorldPlace } from '@/data/world';
import { playSfx } from '@/services/sfx';
import { useAvatarStore } from '@/stores/avatar';
import { useGameSettingsStore } from '@/stores/gameSettings';
import { cityState, hourOf } from '@/utils/cityTime';

/** La carte du monde : la Ville Lumière et les régions qui s'ouvriront ensuite. */
const avatar = useAvatarStore();
const game = useGameSettingsStore();
const router = useRouter();

const viewport = ref<HTMLElement | null>(null);
const stageEl = ref<HTMLElement | null>(null);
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

const pct = (v: number, of: number) => `${(v / of) * 100}%`;
const box = (a: WorldPlace['area']) => ({ left: pct(a.x, WORLD_W), top: pct(a.y, WORLD_H), width: pct(a.w, WORLD_W), height: pct(a.h, WORLD_H) });
const at = (p: { x: number; y: number }) => ({ left: pct(p.x, WORLD_W), top: pct(p.y, WORLD_H) });
const isOpen = (p: WorldPlace) => Boolean(p.to || p.panel);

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

/** Sur téléphone, la carte défile ; on commence centré sur la Ville Lumière. */
onMounted(async () => {
  if (!avatar.loaded) await avatar.load();
  await nextTick();
  const vp = viewport.value;
  const st = stageEl.value;
  if (vp && st && vp.scrollWidth > vp.clientWidth) vp.scrollLeft = (WORLD_ME.x / WORLD_W) * st.clientWidth - vp.clientWidth / 2;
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
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
}
.viewport::-webkit-scrollbar {
  display: none;
}
.stage {
  position: relative;
  height: 100%;
  aspect-ratio: 1672 / 941;
}
.map,
.tint {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.map {
  display: block;
  user-select: none;
  -webkit-user-drag: none;
}
.tint {
  mix-blend-mode: multiply;
  pointer-events: none;
  transition: opacity 1.5s ease;
}

.area {
  position: absolute;
  padding: 0;
  border: 0;
  border-radius: 24px;
  background: transparent;
  cursor: pointer;
}
.area:hover,
.area:focus-visible,
.area.picked {
  outline: 3px dashed #ffd84a;
  outline-offset: -3px;
  background: rgba(255, 230, 110, 0.12);
}

/* Étiquettes : épingle + nom, comme sur la maquette */
.tag {
  position: absolute;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 3px 12px 3px 3px;
  border: 3px solid #e9c55a;
  border-radius: 999px;
  background: linear-gradient(180deg, #1f7a48, #12573a);
  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.35);
  color: #ffffff;
  font: inherit;
  text-align: left;
  transform: translateY(-50%);
  white-space: nowrap;
  cursor: pointer;
}
.tag.right {
  flex-direction: row-reverse;
  padding: 3px 3px 3px 12px;
  text-align: right;
  transform: translate(-100%, -50%);
}
.tag.right .tag-text {
  align-items: flex-end;
}
.tag:not(.open) {
  filter: saturate(0.55) brightness(0.92);
}
.tag.main {
  padding: 5px 18px 5px 5px;
  border-width: 4px;
}
.pin {
  width: 34px;
  height: 34px;
  object-fit: contain;
}
.tag.main .pin {
  width: 44px;
  height: 44px;
}
.tag-text {
  display: flex;
  flex-direction: column;
  line-height: 1.1;
}
.tag-text strong {
  font-size: 12px;
}
.tag.main .tag-text strong {
  font-size: 18px;
}
.tag-text small {
  color: #d9f2c6;
  font-size: 10px;
  font-weight: 700;
}
.lock {
  font-size: 12px;
}

/* Le joueur sur la carte */
.me {
  position: absolute;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  transform: translate(-50%, -100%);
  pointer-events: none;
  animation: bob 1.6s ease-in-out infinite;
}
.me-face {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border: 3px solid #ffd84a;
  border-radius: 50%;
  background: radial-gradient(circle at 50% 35%, #e9fbff, #a6dcef);
  overflow: hidden;
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.35);
}
.me-tip {
  width: 0;
  height: 0;
  border-left: 8px solid transparent;
  border-right: 8px solid transparent;
  border-top: 10px solid #ffd84a;
}

/* HUD */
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
