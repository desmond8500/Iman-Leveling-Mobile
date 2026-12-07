<template>
  <ion-page>
    <ion-content class="cfg-content game-screen" :fullscreen="true">
      <div class="screen">
        <picture class="bg" aria-hidden="true">
          <source :media="WEB_MEDIA" :srcset="webBg" />
          <img :src="mobileBg" alt="" decoding="async" />
        </picture>

        <GameTopBar class="top" />

        <main class="panel">
          <h1 class="banner">
            <ion-icon :icon="settingsSharp" aria-hidden="true" />
            <span>Paramètres</span>
          </h1>
          <button type="button" class="close" aria-label="Fermer sans enregistrer" @click="close">
            <img :src="uiArt('icone-fermer')" alt="" />
          </button>

          <div class="body">
            <nav class="tabs" role="tablist" aria-label="Catégories">
              <button
                v-for="t in TABS"
                :key="t.id"
                type="button"
                role="tab"
                class="tab"
                :class="{ on: tab === t.id }"
                :aria-selected="tab === t.id"
                @click="tab = t.id"
              >
                <img class="tab-icon" :src="uiArt(t.art)" alt="" />
                <span>{{ t.label }}</span>
              </button>
            </nav>

            <section class="rows" role="tabpanel" :aria-label="TABS.find((t) => t.id === tab)?.label">
              <template v-if="tab === 'general'">
                <div class="row">
                  <ion-icon :icon="globeOutline" class="row-icon" aria-hidden="true" />
                  <span class="row-label">Langue</span>
                  <span class="lang"><span class="flag" aria-hidden="true" />Français</span>
                </div>
                <label class="row">
                  <ion-icon :icon="notificationsOutline" class="row-icon" aria-hidden="true" />
                  <span class="row-label">
                    Notifications
                    <small>{{ canNotify ? 'Rappels de prière de l’application' : 'Disponible sur téléphone' }}</small>
                  </span>
                  <input v-model="notif" type="checkbox" class="switch" :disabled="!canNotify" />
                </label>
                <label class="row">
                  <ion-icon :icon="expandOutline" class="row-icon" aria-hidden="true" />
                  <span class="row-label">Mode plein écran</span>
                  <input v-model="draft.fullscreen" type="checkbox" class="switch" />
                </label>
              </template>

              <template v-else-if="tab === 'audio'">
                <div class="row">
                  <ion-icon :icon="volumeHighOutline" class="row-icon" aria-hidden="true" />
                  <span class="row-label">Effets sonores</span>
                  <input
                    v-model.number="draft.sfx"
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    class="slider"
                    :style="{ '--v': `${draft.sfx}%` }"
                    aria-label="Volume des effets sonores"
                    @change="playSfx('good', draft.sfx)"
                  />
                  <button type="button" class="mini" :aria-label="draft.sfx ? 'Couper le son' : 'Remettre le son'" @click="toggleMute">
                    <ion-icon :icon="draft.sfx ? volumeMediumOutline : volumeMuteOutline" />
                  </button>
                </div>
                <label class="row">
                  <ion-icon :icon="phonePortraitOutline" class="row-icon" aria-hidden="true" />
                  <span class="row-label">Vibrations</span>
                  <input v-model="draft.vibration" type="checkbox" class="switch" />
                </label>
                <p class="note">Il n’y a pas de musique dans le jeu, seulement de courts effets sonores.</p>
              </template>

              <template v-else-if="tab === 'graphics'">
                <label class="row">
                  <ion-icon :icon="sparklesOutline" class="row-icon" aria-hidden="true" />
                  <span class="row-label">
                    Animations
                    <small v-if="draft.animations !== 'off'">Suit aussi le réglage de l’appareil</small>
                  </span>
                  <input v-model="animOn" type="checkbox" class="switch" />
                </label>
                <label class="row">
                  <ion-icon :icon="timeOutline" class="row-icon" aria-hidden="true" />
                  <span class="row-label">
                    Ville à l’heure réelle
                    <small>Nuit, horaires d’ouverture et foule suivent ton heure</small>
                  </span>
                  <input v-model="draft.realtimeWorld" type="checkbox" class="switch" />
                </label>
              </template>

              <template v-else>
                <div class="row">
                  <ion-icon :icon="chatboxEllipsesOutline" class="row-icon" aria-hidden="true" />
                  <span class="row-label">Vitesse du texte</span>
                  <span class="seg" role="radiogroup" aria-label="Vitesse du texte">
                    <button
                      v-for="s in SPEEDS"
                      :key="s.v"
                      type="button"
                      role="radio"
                      :aria-checked="draft.textSpeed === s.v"
                      :class="{ on: draft.textSpeed === s.v }"
                      @click="draft.textSpeed = s.v"
                    >
                      {{ s.label }}
                    </button>
                  </span>
                </div>
                <div class="row">
                  <ion-icon :icon="walkOutline" class="row-icon" aria-hidden="true" />
                  <span class="row-label">Vitesse de marche</span>
                  <span class="seg" role="radiogroup" aria-label="Vitesse de marche">
                    <button
                      v-for="s in SPEEDS"
                      :key="s.v"
                      type="button"
                      role="radio"
                      :aria-checked="draft.walkSpeed === s.v"
                      :class="{ on: draft.walkSpeed === s.v }"
                      @click="draft.walkSpeed = s.v"
                    >
                      {{ s.label }}
                    </button>
                  </span>
                </div>
              </template>
            </section>
          </div>

          <p v-if="message" class="message" role="status">{{ message }}</p>

          <div class="actions">
            <button type="button" class="btn light" @click="reset">
              <ion-icon :icon="refreshOutline" aria-hidden="true" />
              <span>Réinitialiser</span>
            </button>
            <button type="button" class="btn green" @click="applyAll">
              <img class="btn-icon" :src="uiArt('icone-valider')" alt="" />
              <span>Appliquer</span>
            </button>
          </div>
        </main>

        <nav class="dock" aria-label="Navigation du jeu">
          <router-link to="/tabs/rpg" class="dock-btn"><ion-icon :icon="location" aria-hidden="true" /><span>Carte</span></router-link>
          <router-link to="/tabs/rpg/character?edit=1" class="dock-btn"><ion-icon :icon="person" aria-hidden="true" /><span>Personnage</span></router-link>
          <router-link to="/tabs/rpg/start" class="dock-btn"><ion-icon :icon="home" aria-hidden="true" /><span>Accueil</span></router-link>
        </nav>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import {
  chatboxEllipsesOutline,
  expandOutline,
  globeOutline,
  home,
  location,
  notificationsOutline,
  person,
  phonePortraitOutline,
  refreshOutline,
  settingsSharp,
  sparklesOutline,
  timeOutline,
  volumeHighOutline,
  volumeMediumOutline,
  volumeMuteOutline,
  walkOutline,
} from 'ionicons/icons';
import GameTopBar from '@/components/game/GameTopBar.vue';
import { uiArt } from '@/data/ui';
import { notificationsSupported, requestNotificationPermission } from '@/services/notifications';
import { playSfx } from '@/services/sfx';
import { useGameSettingsStore } from '@/stores/gameSettings';
import { useSettingsStore } from '@/stores/settings';
import { defaultGameSettings, type GameSettings } from '@/utils/gameSettings';
import webBg from '@/assets/parcours-home-web.webp';
import mobileBg from '@/assets/parcours-home-mobile.webp';

/** Paramètres du jeu du parcours. Les changements ne s'appliquent qu'avec « Appliquer ». */
type Tab = 'general' | 'audio' | 'graphics' | 'controls';
const WEB_MEDIA = '(min-width: 768px) and (orientation: landscape)';
const TABS: Array<{ id: Tab; label: string; art: string }> = [
  { id: 'general', label: 'Général', art: 'icone-reglages' },
  { id: 'audio', label: 'Audio', art: 'icone-son' },
  { id: 'graphics', label: 'Graphismes', art: 'icone-plein-ecran' },
  { id: 'controls', label: 'Contrôles', art: 'bouton-jouer' },
];
const SPEEDS: Array<{ v: 1 | 2 | 3; label: string }> = [
  { v: 1, label: 'Lente' },
  { v: 2, label: 'Normale' },
  { v: 3, label: 'Rapide' },
];

const game = useGameSettingsStore();
const settings = useSettingsStore();
const router = useRouter();
const canNotify = notificationsSupported();

const tab = ref<Tab>('general');
const draft = ref<GameSettings>(defaultGameSettings());
const notif = ref(false);
const message = ref('');
let lastSfx = 70;

const animOn = computed({
  get: () => draft.value.animations !== 'off',
  set: (on: boolean) => (draft.value.animations = on ? 'auto' : 'off'),
});

function toggleMute() {
  if (draft.value.sfx) {
    lastSfx = draft.value.sfx;
    draft.value.sfx = 0;
  } else {
    draft.value.sfx = lastSfx || 70;
    playSfx('good', draft.value.sfx);
  }
}

function reset() {
  draft.value = defaultGameSettings();
  message.value = 'Réglages par défaut remis. Touche « Appliquer » pour les garder.';
}

function close() {
  if (window.history.length > 1) router.back();
  else void router.replace('/tabs/rpg/start');
}

async function applyAll() {
  await game.save({ ...draft.value });
  if (canNotify && notif.value !== settings.notifications.enabled) {
    if (notif.value && !(await requestNotificationPermission())) {
      notif.value = false;
      message.value = 'Autorise les notifications dans les réglages du téléphone pour activer les rappels.';
      return;
    }
    await settings.setNotifications({ ...settings.notifications, enabled: notif.value });
  }
  playSfx('select');
  close();
}

onMounted(async () => {
  await Promise.all([game.loaded ? null : game.load(), settings.loaded ? null : settings.load()]);
  draft.value = { ...game.data };
  notif.value = settings.notifications.enabled;
});
</script>

<style scoped>
.cfg-content {
  --background: #0f3a31;
}
.screen {
  --ink: #10372a;
  --cream: #fbf6e4;
  --green: #1f8a4c;
  --green-dark: #146238;
  position: relative;
  box-sizing: border-box;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: calc(env(safe-area-inset-top) + 10px) 12px calc(env(safe-area-inset-bottom) + 12px);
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
  filter: blur(2px);
  transform: scale(1.03);
}
.screen > :not(.bg) {
  position: relative;
  z-index: 1;
}

.panel {
  flex: 0 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  width: min(100%, 860px);
  box-sizing: border-box;
  margin: 30px auto 0;
  padding: 40px 14px 16px;
  border: 5px solid var(--green);
  border-radius: 24px;
  background: var(--cream);
  box-shadow:
    inset 0 0 0 3px #efe3bb,
    0 6px 0 var(--green-dark),
    0 12px 28px rgba(0, 0, 0, 0.35);
}
.banner {
  position: absolute;
  left: 50%;
  top: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0;
  padding: 8px 28px;
  border: 3px solid #0f5a33;
  border-radius: 18px;
  background: linear-gradient(180deg, #34b062, #1d7f45);
  box-shadow: 0 4px 0 #0f5a33;
  color: #ffffff;
  font-size: clamp(22px, 6vw, 38px);
  transform: translate(-50%, -55%);
  text-shadow: 0 2px 0 rgba(0, 0, 0, 0.3);
  white-space: nowrap;
}
.banner ion-icon {
  font-size: 1.2em;
}
.close img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.tab-icon {
  width: 30px;
  height: 30px;
  object-fit: contain;
  flex: none;
}
.btn-icon {
  width: 28px;
  height: 28px;
  object-fit: contain;
}
.close {
  position: absolute;
  right: -10px;
  top: -14px;
  display: grid;
  place-items: center;
  width: 50px;
  height: 50px;
  padding: 0;
  border: 0;
  background: none;
  filter: drop-shadow(0 3px 2px rgba(0, 0, 0, 0.35));
}

.body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.tabs {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}
.tab {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 8px 4px;
  border: 2px solid #d8d8d0;
  border-radius: 12px;
  background: linear-gradient(180deg, #ffffff, #e9e9e4);
  box-shadow: 0 3px 0 #c4c4bc;
  color: var(--green-dark);
  font: inherit;
  font-size: 12px;
  font-weight: 800;
}
.tab ion-icon {
  font-size: 22px;
}
.tab.on {
  border-color: #146238;
  background: linear-gradient(180deg, #2fa45a, #1a7a42);
  box-shadow: 0 3px 0 #0f4a2a;
  color: #ffffff;
}

.rows {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
  overflow-y: auto;
}
.row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 52px;
  padding: 6px 12px;
  border: 2px solid #ece4c8;
  border-radius: 14px;
  background: #ffffff;
  font-size: 16px;
  font-weight: 800;
}
.row-icon {
  flex: none;
  color: var(--green-dark);
  font-size: 24px;
}
.row-label {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.row-label small {
  color: #6a7a70;
  font-size: 11px;
  font-weight: 700;
}
.lang {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px 6px 6px;
  border: 2px solid #e2ddd0;
  border-radius: 999px;
  background: #f6f5f0;
}
.flag {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: linear-gradient(90deg, #1f4fbf 0 33%, #ffffff 33% 66%, #e23b3b 66%);
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.15);
}

/* Interrupteur vert */
.switch {
  appearance: none;
  flex: none;
  position: relative;
  width: 64px;
  height: 34px;
  margin: 0;
  border-radius: 999px;
  background: #c9cfc9;
  box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.2);
  cursor: pointer;
  transition: background 0.2s;
}
.switch::after {
  content: '';
  position: absolute;
  left: 4px;
  top: 4px;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 2px 3px rgba(0, 0, 0, 0.3);
  transition: transform 0.2s;
}
.switch:checked {
  background: linear-gradient(180deg, #2fa45a, #1a7a42);
}
.switch:checked::after {
  transform: translateX(30px);
}
.switch:disabled {
  opacity: 0.5;
}
.switch:focus-visible,
.slider:focus-visible {
  outline: 3px solid #f6c544;
  outline-offset: 2px;
}

/* Curseur de volume */
.slider {
  appearance: none;
  flex: 0 1 220px;
  min-width: 90px;
  height: 10px;
  border-radius: 999px;
  background: linear-gradient(90deg, #1d7f45 var(--v), #d9ddd6 var(--v));
}
.slider::-webkit-slider-thumb {
  appearance: none;
  width: 28px;
  height: 28px;
  border: 3px solid #ffffff;
  border-radius: 50%;
  background: #1d7f45;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.35);
}
.slider::-moz-range-thumb {
  width: 24px;
  height: 24px;
  border: 3px solid #ffffff;
  border-radius: 50%;
  background: #1d7f45;
}
.mini {
  flex: none;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: #8a948e;
  font-size: 24px;
}

.seg {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 4px;
}
.seg button {
  padding: 6px 10px;
  border: 2px solid #d8d8d0;
  border-radius: 10px;
  background: #f6f5f0;
  color: var(--green-dark);
  font: inherit;
  font-size: 13px;
  font-weight: 800;
}
.seg button.on {
  border-color: #146238;
  background: #1d7f45;
  color: #ffffff;
}
.note,
.message {
  margin: 0;
  color: #5a6a60;
  font-size: 12px;
  font-weight: 700;
}
.message {
  margin-top: 10px;
  color: var(--green-dark);
  text-align: center;
}

.actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 14px;
}
.btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 54px;
  border-radius: 16px;
  font: inherit;
  font-size: 18px;
  font-weight: 800;
}
.btn ion-icon {
  font-size: 26px;
}
.btn.light {
  border: 3px solid #c9d2dc;
  background: linear-gradient(180deg, #ffffff, #dfe6ee);
  box-shadow: 0 4px 0 #a9b4c0;
  color: #2a3a4a;
}
.btn.green {
  border: 3px solid #0f5a33;
  background: linear-gradient(180deg, #34b062, #1d7f45);
  box-shadow: 0 4px 0 #0f4a2a;
  color: #ffffff;
}
.btn:active,
.tab:active,
.close:active,
.dock-btn:active {
  transform: translateY(3px);
}

/* Raccourcis du bas */
.dock {
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-top: auto;
}
.dock-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  width: 88px;
  height: 72px;
  border: 3px solid #ffffff;
  border-radius: 18px;
  background: linear-gradient(180deg, #2c8a62, #155a40);
  box-shadow: 0 4px 0 #0c3a28;
  color: #ffffff;
  font-size: 12px;
  font-weight: 800;
  text-decoration: none;
}
.dock-btn ion-icon {
  font-size: 30px;
  color: #ffd84a;
}

/* Écrans peu hauts : tout tient sans défiler ; les raccourcis du bas laissent la place au panneau */
@media (max-height: 760px) {
  .screen {
    gap: 8px;
  }
  .panel {
    margin-top: 26px;
    padding: 34px 14px 12px !important;
  }
  .banner {
    padding: 4px 20px;
    font-size: clamp(20px, 4.2vh, 30px);
  }
  .close {
    width: 40px;
    height: 40px;
    font-size: 24px;
  }
  .tab {
    padding: 6px 12px !important;
    font-size: 15px !important;
  }
  .tab ion-icon {
    font-size: 22px !important;
  }
  .tabs {
    gap: 6px !important;
  }
  .row {
    min-height: 42px;
    padding: 4px 12px;
    font-size: 15px !important;
  }
  .switch {
    width: 54px;
    height: 30px;
  }
  .switch::after {
    width: 22px;
    height: 22px;
  }
  .switch:checked::after {
    transform: translateX(24px);
  }
  .flag {
    width: 24px;
    height: 24px;
  }
  .actions {
    margin-top: 10px !important;
  }
  .btn {
    min-height: 42px;
    font-size: 16px;
  }
  .dock {
    display: none;
  }
}
@media (max-height: 480px) {
  .row small,
  .note {
    display: none;
  }
  .rows {
    gap: 5px;
  }
  .row {
    min-height: 36px;
  }
}

/* Écrans larges : onglets à gauche, réglages à droite, comme la maquette */
@media (min-width: 720px) {
  .panel {
    padding: 52px 26px 22px;
  }
  .body {
    flex-direction: row;
    gap: 20px;
  }
  .tabs {
    flex: 0 0 210px;
    grid-template-columns: 1fr;
    align-content: start;
    gap: 10px;
  }
  .tab {
    flex-direction: row;
    justify-content: flex-start;
    gap: 12px;
    padding: 12px 16px;
    font-size: 19px;
  }
  .tab ion-icon {
    font-size: 30px;
  }
  .rows {
    flex: 1;
  }
  .row {
    font-size: 19px;
  }
  .actions {
    width: min(100%, 600px);
    margin: 20px auto 0;
  }
  .dock {
    justify-content: flex-start;
  }
}
</style>
