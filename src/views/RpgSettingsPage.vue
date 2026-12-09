<template>
  <ion-page>
    <ion-content class="cfg-content game-screen" :fullscreen="true" :scroll-y="false">
      <div class="screen">
        <img class="bg" :src="selectBg" alt="" aria-hidden="true" decoding="async" />
        <img class="logo" :src="logoUrl" alt="Iman Leveling" />
        <button type="button" class="close" aria-label="Fermer sans enregistrer" @click="close">
          <img :src="uiArt('icone-fermer')" alt="" />
        </button>

        <main class="panel">
          <h1 class="banner">
            <span class="spark" aria-hidden="true">◆</span>
            <ion-icon :icon="settingsSharp" aria-hidden="true" />
            <span>Paramètres</span>
            <span class="spark" aria-hidden="true">◆</span>
          </h1>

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
                @click="pickTab(t.id)"
              >
                <ion-icon :icon="t.icon" aria-hidden="true" />
                <span>{{ t.label }}</span>
              </button>
            </nav>

            <section class="pane" role="tabpanel" :aria-label="current.label">
              <h2 class="pane-head">
                <ion-icon :icon="current.icon" aria-hidden="true" />
                <span>{{ current.label }}</span>
              </h2>

              <div class="rows">
                <!-- Son -->
                <template v-if="show('sound')">
                  <div class="row">
                    <ion-icon :icon="volumeHigh" class="row-icon" aria-hidden="true" />
                    <span class="row-label">Effets sonores</span>
                    <input v-model="soundOn" type="checkbox" class="switch" aria-label="Effets sonores" />
                    <input
                      v-model.number="draft.sfx"
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      class="slider"
                      :disabled="!soundOn"
                      :style="{ '--v': `${draft.sfx}%` }"
                      aria-label="Volume des effets sonores"
                      @change="playSfx('good', draft.sfx)"
                    />
                  </div>
                  <label class="row">
                    <ion-icon :icon="phonePortraitOutline" class="row-icon" aria-hidden="true" />
                    <span class="row-label">Vibrations</span>
                    <input v-model="draft.vibration" type="checkbox" class="switch" />
                  </label>
                </template>

                <!-- Affichage -->
                <template v-if="show('display')">
                  <div class="row">
                    <ion-icon :icon="desktopOutline" class="row-icon" aria-hidden="true" />
                    <span class="row-label">Mode d’affichage</span>
                    <span class="seg" role="radiogroup" aria-label="Mode d’affichage">
                      <button
                        v-for="o in DISPLAY"
                        :key="o.v"
                        type="button"
                        role="radio"
                        :aria-checked="draft.display === o.v"
                        :class="{ on: draft.display === o.v }"
                        @click="draft.display = o.v"
                      >
                        <ion-icon :icon="o.icon" aria-hidden="true" />
                        <span>{{ o.label }}</span>
                      </button>
                    </span>
                  </div>
                  <div class="row">
                    <ion-icon :icon="imageOutline" class="row-icon" aria-hidden="true" />
                    <span class="row-label">
                      Qualité graphique
                      <small>{{ QUALITY.find((q) => q.v === draft.animations)?.hint }}</small>
                    </span>
                    <span class="seg" role="radiogroup" aria-label="Qualité graphique">
                      <button
                        v-for="q in QUALITY"
                        :key="q.v"
                        type="button"
                        role="radio"
                        :aria-checked="draft.animations === q.v"
                        :class="{ on: draft.animations === q.v }"
                        @click="draft.animations = q.v"
                      >
                        <ion-icon v-if="draft.animations === q.v" :icon="star" aria-hidden="true" />
                        <span>{{ q.label }}</span>
                      </button>
                    </span>
                  </div>
                </template>

                <template v-if="tab === 'general' || tab === 'display'">
                  <div class="row">
                    <ion-icon :icon="layersOutline" class="row-icon" aria-hidden="true" />
                    <span class="row-label">
                      Maquettes du parcours
                      <small>Statut de chaque écran, images de référence, calque de comparaison</small>
                    </span>
                    <router-link class="pill" to="/tabs/rpg/maquettes">Ouvrir</router-link>
                  </div>
                </template>

                <template v-if="tab === 'display'">
                  <label class="row">
                    <ion-icon :icon="timeOutline" class="row-icon" aria-hidden="true" />
                    <span class="row-label">
                      Ville à l’heure réelle
                      <small>Nuit, horaires d’ouverture et foule suivent ton heure</small>
                    </span>
                    <input v-model="draft.realtimeWorld" type="checkbox" class="switch" />
                  </label>
                </template>

                <!-- Rappels et astuces (Général) -->
                <template v-if="tab === 'general'">
                  <label class="row">
                    <ion-icon :icon="notificationsOutline" class="row-icon" aria-hidden="true" />
                    <span class="row-label">
                      Notifications
                      <small v-if="!canNotify">Disponible sur téléphone</small>
                    </span>
                    <input v-model="notif" type="checkbox" class="switch" :disabled="!canNotify" />
                  </label>
                  <label class="row">
                    <ion-icon :icon="helpCircleOutline" class="row-icon" aria-hidden="true" />
                    <span class="row-label">Astuces et guide</span>
                    <input v-model="draft.tips" type="checkbox" class="switch" />
                  </label>
                </template>

                <p v-if="tab === 'audio'" class="note">Le jeu n’a pas de musique de fond, seulement de courts effets sonores.</p>

                <!-- Contrôles -->
                <template v-if="tab === 'controls'">
                  <div v-for="c in CONTROLS" :key="c.key" class="row">
                    <ion-icon :icon="c.icon" class="row-icon" aria-hidden="true" />
                    <span class="row-label">{{ c.label }}</span>
                    <span class="seg" role="radiogroup" :aria-label="c.label">
                      <button
                        v-for="s in SPEEDS"
                        :key="s.v"
                        type="button"
                        role="radio"
                        :aria-checked="draft[c.key] === s.v"
                        :class="{ on: draft[c.key] === s.v }"
                        @click="draft[c.key] = s.v"
                      >
                        {{ s.label }}
                      </button>
                    </span>
                  </div>
                </template>

                <!-- Compte -->
                <template v-if="tab === 'account'">
                  <label class="row">
                    <ion-icon :icon="personOutline" class="row-icon" aria-hidden="true" />
                    <span class="row-label">Ton nom</span>
                    <input v-model="name" class="text" type="text" :maxlength="PLAYER_NAME_MAX * 2" :placeholder="avatar.label" />
                  </label>
                  <div class="row">
                    <span class="row-face" aria-hidden="true"><CharacterSprite :id="avatar.id" portrait :size="34" /></span>
                    <span class="row-label">Personnage : {{ avatar.label }}</span>
                    <router-link class="pill" to="/tabs/rpg/character?edit=1">Changer</router-link>
                  </div>
                  <div class="row">
                    <ion-icon :icon="cloudOutline" class="row-icon" aria-hidden="true" />
                    <span class="row-label">
                      Compte en ligne
                      <small>{{ settings.user ? `Connecté : ${settings.user.name}` : 'Non connecté' }}</small>
                    </span>
                    <router-link class="pill" to="/tabs/settings">Gérer</router-link>
                  </div>
                </template>

                <!-- Sauvegarde -->
                <template v-if="tab === 'save'">
                  <div class="row">
                    <ion-icon :icon="phonePortraitOutline" class="row-icon" aria-hidden="true" />
                    <span class="row-label">
                      Sur cet appareil
                      <small>Ta progression est enregistrée automatiquement.</small>
                    </span>
                    <ion-icon :icon="checkmarkCircle" class="ok" aria-hidden="true" />
                  </div>
                  <div class="row">
                    <ion-icon :icon="cloudUploadOutline" class="row-icon" aria-hidden="true" />
                    <span class="row-label">
                      Sauvegarde en ligne
                      <small>{{ syncText }}</small>
                    </span>
                    <button v-if="settings.isLinked" type="button" class="pill" :disabled="syncing" @click="sync">
                      {{ syncing ? '…' : 'Synchroniser' }}
                    </button>
                    <router-link v-else class="pill" to="/tabs/settings">Se connecter</router-link>
                  </div>
                  <div class="row">
                    <ion-icon :icon="refreshOutline" class="row-icon" aria-hidden="true" />
                    <span class="row-label">
                      Recommencer le parcours
                      <small>Efface les rencontres réussies, pas tes prières ni tes hasanat.</small>
                    </span>
                    <button type="button" class="pill danger" @click="resetRun">Recommencer</button>
                  </div>
                </template>

                <!-- Langue -->
                <template v-if="tab === 'language'">
                  <div v-for="l in LANGS" :key="l.id" class="row" :class="{ dim: !l.ready }">
                    <span class="flag" :class="l.id" aria-hidden="true" />
                    <span class="row-label">{{ l.label }}</span>
                    <ion-icon v-if="l.ready" :icon="checkmarkCircle" class="ok" aria-label="Langue actuelle" />
                    <small v-else class="soon">Bientôt</small>
                  </div>
                </template>

                <!-- À propos -->
                <template v-if="tab === 'about'">
                  <div class="about">
                    <img :src="logoUrl" alt="" />
                    <p><strong>Iman Leveling</strong> · version {{ APP_VERSION }}</p>
                    <p>
                      Un jeu pour accompagner ta pratique : prières, Coran, invocations et bonnes actions te font gagner des hasanat et
                      monter de niveau. Tes données restent sur ton appareil, sauf si tu actives la sauvegarde en ligne.
                    </p>
                  </div>
                </template>
              </div>
            </section>
          </div>

          <p v-if="message" class="message" role="status">{{ message }}</p>

          <div class="actions">
            <button type="button" class="btn light" @click="reset">
              <ion-icon :icon="refreshOutline" aria-hidden="true" />
              <span>Réinitialiser</span>
            </button>
            <button type="button" class="btn green" @click="saveAll">
              <ion-icon :icon="saveOutline" aria-hidden="true" />
              <span>Enregistrer</span>
            </button>
          </div>
        </main>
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
  checkmarkCircle,
  cloudOutline,
  cloudUpload,
  cloudUploadOutline,
  desktop,
  desktopOutline,
  expandOutline,
  gameController,
  globe,
  helpCircleOutline,
  imageOutline,
  informationCircle,
  layersOutline,
  notificationsOutline,
  person,
  personOutline,
  phonePortraitOutline,
  refreshOutline,
  saveOutline,
  scanOutline,
  settingsSharp,
  sparklesOutline,
  star,
  timeOutline,
  volumeHigh,
  walkOutline,
} from 'ionicons/icons';
import CharacterSprite from '@/components/CharacterSprite.vue';
import { uiArt } from '@/data/ui';
import { notificationsSupported, requestNotificationPermission } from '@/services/notifications';
import { playSfx } from '@/services/sfx';
import { useAvatarStore } from '@/stores/avatar';
import { useGameSettingsStore } from '@/stores/gameSettings';
import { useRpgStore } from '@/stores/rpg';
import { useSettingsStore } from '@/stores/settings';
import { PLAYER_NAME_MAX } from '@/utils/avatar';
import { defaultGameSettings, type AnimationMode, type DisplayMode, type GameSettings } from '@/utils/gameSettings';
import { APP_VERSION } from '@/utils/version';
import logoUrl from '@/assets/parcours-logo.webp';
import selectBg from '@/assets/select-bg.webp';

/** Paramètres du jeu du parcours. Les changements ne comptent qu'avec « Enregistrer ». */
type Tab = 'general' | 'audio' | 'display' | 'controls' | 'account' | 'save' | 'language' | 'about';
const TABS: Array<{ id: Tab; label: string; icon: string }> = [
  { id: 'general', label: 'Général', icon: settingsSharp },
  { id: 'audio', label: 'Audio', icon: volumeHigh },
  { id: 'display', label: 'Affichage', icon: desktop },
  { id: 'controls', label: 'Contrôles', icon: gameController },
  { id: 'account', label: 'Compte', icon: person },
  { id: 'save', label: 'Sauvegarde', icon: cloudUpload },
  { id: 'language', label: 'Langue', icon: globe },
  { id: 'about', label: 'À propos', icon: informationCircle },
];
const DISPLAY: Array<{ v: DisplayMode; label: string; icon: string }> = [
  { v: 'fullscreen', label: 'Plein écran', icon: scanOutline },
  { v: 'window', label: 'Fenêtré', icon: expandOutline },
  { v: 'auto', label: 'Auto', icon: sparklesOutline },
];
/** La qualité règle les animations du jeu. */
const QUALITY: Array<{ v: AnimationMode; label: string; hint: string }> = [
  { v: 'off', label: 'Basse', hint: 'Sans animations, plus économe' },
  { v: 'auto', label: 'Moyenne', hint: 'Suit le réglage de l’appareil' },
  { v: 'on', label: 'Haute', hint: 'Toutes les animations' },
];
const SPEEDS: Array<{ v: 1 | 2 | 3; label: string }> = [
  { v: 1, label: 'Lente' },
  { v: 2, label: 'Normale' },
  { v: 3, label: 'Rapide' },
];
const CONTROLS: Array<{ key: 'textSpeed' | 'walkSpeed'; label: string; icon: string }> = [
  { key: 'textSpeed', label: 'Vitesse du texte', icon: chatboxEllipsesOutline },
  { key: 'walkSpeed', label: 'Vitesse de marche', icon: walkOutline },
];
const LANGS = [
  { id: 'fr', label: 'Français', ready: true },
  { id: 'ar', label: 'العربية', ready: false },
  { id: 'en', label: 'English', ready: false },
];

const game = useGameSettingsStore();
const settings = useSettingsStore();
const avatar = useAvatarStore();
const rpg = useRpgStore();
const router = useRouter();
const canNotify = notificationsSupported();

const tab = ref<Tab>('general');
const draft = ref<GameSettings>(defaultGameSettings());
const notif = ref(false);
const name = ref('');
const message = ref('');
const syncing = ref(false);
let lastSfx = 70;

const current = computed(() => TABS.find((t) => t.id === tab.value) ?? TABS[0]);
/** Le Général reprend l'essentiel : son et affichage. */
const show = (part: 'sound' | 'display') =>
  tab.value === 'general' || (part === 'sound' && tab.value === 'audio') || (part === 'display' && tab.value === 'display');

const soundOn = computed({
  get: () => draft.value.sfx > 0,
  set: (on: boolean) => {
    if (on) {
      draft.value.sfx = lastSfx || 70;
      playSfx('good', draft.value.sfx);
    } else {
      lastSfx = draft.value.sfx || lastSfx;
      draft.value.sfx = 0;
    }
  },
});

const syncText = computed(() => {
  if (!settings.isLinked) return 'Connecte-toi pour retrouver ta progression sur un autre appareil.';
  if (!settings.lastSync) return 'Jamais synchronisée.';
  return `Dernière synchronisation : ${new Date(settings.lastSync).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}`;
});

function pickTab(t: Tab) {
  tab.value = t;
  message.value = '';
  playSfx('tap');
}

function reset() {
  draft.value = defaultGameSettings();
  message.value = 'Réglages du jeu par défaut remis. Touche « Enregistrer » pour les garder.';
}

function close() {
  if (window.history.length > 1) router.back();
  else void router.replace('/tabs/rpg/start');
}

async function sync() {
  syncing.value = true;
  const ok = await settings.syncNow().catch(() => false);
  syncing.value = false;
  message.value = ok ? 'Progression synchronisée.' : 'La synchronisation n’a pas abouti. Réessaie plus tard.';
}

function resetRun() {
  if (!window.confirm('Recommencer le parcours ? Les rencontres réussies seront effacées.')) return;
  rpg.reset();
  message.value = 'Le parcours a été remis à zéro.';
}

async function saveAll() {
  await game.save({ ...draft.value });
  if (name.value !== avatar.name) avatar.rename(name.value);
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
  await Promise.all([
    game.loaded ? null : game.load(),
    settings.loaded ? null : settings.load(),
    avatar.loaded ? null : avatar.load(),
    rpg.loaded ? null : rpg.load(),
  ]);
  draft.value = { ...game.data };
  lastSfx = draft.value.sfx || 70;
  notif.value = settings.notifications.enabled;
  name.value = avatar.name;
});
</script>

<style scoped>
.cfg-content {
  --background: #2f8fd8;
}
.screen {
  --ink: #1d2e26;
  --cream: #fbf5e6;
  --green: #1f9a4a;
  position: relative;
  box-sizing: border-box;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: calc(env(safe-area-inset-top) + 8px) 10px calc(env(safe-area-inset-bottom) + 10px);
  overflow: hidden;
  font-family: 'Arial Rounded MT Bold', 'Nunito', system-ui, Arial, sans-serif;
  color: var(--ink);
}
.bg {
  position: absolute;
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
.screen > .logo {
  position: absolute;
  left: 10px;
  top: calc(env(safe-area-inset-top) + 4px);
  z-index: 2;
  width: clamp(70px, 12vh, 170px);
  filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.35));
}
.screen > .close {
  position: absolute;
  right: 10px;
  top: calc(env(safe-area-inset-top) + 8px);
  z-index: 3;
  width: clamp(40px, 7vh, 58px);
  height: clamp(40px, 7vh, 58px);
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: none;
  filter: drop-shadow(0 3px 3px rgba(0, 0, 0, 0.35));
}
.close img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

/* Panneau crème */
.panel {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  width: min(100%, 1180px);
  box-sizing: border-box;
  margin: clamp(46px, 9vh, 84px) auto 0;
  padding: clamp(30px, 5vh, 44px) clamp(10px, 1.6vw, 22px) clamp(10px, 1.6vh, 16px);
  border: 5px solid #7fd35a;
  border-radius: 26px;
  background: var(--cream);
  box-shadow:
    inset 0 0 0 3px #efe2b8,
    0 6px 0 #4f9a35,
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
  padding: 6px 26px;
  border: 4px solid #e9c55a;
  border-radius: 18px;
  background: linear-gradient(180deg, #1f7a48, #10503a);
  box-shadow: 0 5px 0 #0b3a28;
  color: #ffffff;
  font-size: clamp(20px, 5vh, 40px);
  font-weight: 900;
  white-space: nowrap;
  transform: translate(-50%, -58%);
  text-shadow: 0 2px 0 rgba(0, 0, 0, 0.35);
}
.spark {
  color: #ffd84a;
  font-size: 0.6em;
}

.body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* Onglets */
.tabs {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
  flex: none;
}
.tabs::-webkit-scrollbar {
  display: none;
}
.tab {
  flex: none;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 14px;
  border: 2px solid #ddd6c4;
  border-radius: 12px;
  background: linear-gradient(180deg, #ffffff, #eee9dc);
  box-shadow: 0 3px 0 #c9c1ac;
  color: var(--ink);
  font: inherit;
  font-size: 14px;
  font-weight: 800;
  white-space: nowrap;
}
.tab ion-icon {
  font-size: 22px;
}
.tab.on {
  border-color: #b5ff6b;
  background: linear-gradient(180deg, #2fb35a, #168a3f);
  box-shadow:
    0 0 0 2px #8ee05a,
    0 3px 0 #0f5f2c;
  color: #ffffff;
}

/* Contenu de l'onglet */
.pane {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  border: 2px solid #e4dcc6;
  border-radius: 18px;
  background: #f7f1e1;
  overflow: hidden;
}
.pane-head {
  flex: none;
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  padding: 6px 18px;
  background: linear-gradient(90deg, #1f7a48, #2c9a5a 60%, rgba(44, 154, 90, 0));
  color: #ffffff;
  font-size: clamp(18px, 3.4vh, 28px);
  font-weight: 900;
}
.rows {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 2px 14px 8px;
}
.row {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: clamp(40px, 7vh, 58px);
  border-bottom: 1px solid #e6dfcb;
  font-size: clamp(14px, 2.6vh, 19px);
  font-weight: 800;
}
.row.dim {
  opacity: 0.55;
}
.row-icon {
  flex: none;
  font-size: clamp(22px, 4vh, 30px);
  color: #2b3a33;
}
.row-face {
  flex: none;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #cfeefa;
  overflow: hidden;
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
.ok {
  flex: none;
  color: #1f9a4a;
  font-size: 26px;
}
.soon {
  color: #8a8f88;
  font-size: 12px;
  font-weight: 800;
}

/* Interrupteur vert */
.switch {
  appearance: none;
  flex: none;
  position: relative;
  width: 62px;
  height: 32px;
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
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 2px 3px rgba(0, 0, 0, 0.3);
  transition: transform 0.2s;
}
.switch:checked {
  background: linear-gradient(180deg, #2fb35a, #168a3f);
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
  flex: 0 1 260px;
  min-width: 80px;
  height: 12px;
  border-radius: 999px;
  background: linear-gradient(90deg, #1f9a4a var(--v), #d9ddd6 var(--v));
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.25);
}
.slider:disabled {
  opacity: 0.45;
}
.slider::-webkit-slider-thumb {
  appearance: none;
  width: 30px;
  height: 30px;
  border: 3px solid #ffffff;
  border-radius: 50%;
  background: #f4f4f0;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.4);
}
.slider::-moz-range-thumb {
  width: 26px;
  height: 26px;
  border: 3px solid #ffffff;
  border-radius: 50%;
  background: #f4f4f0;
}

/* Choix en segments */
.seg {
  flex: 0 1 auto;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}
.seg button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 70px;
  padding: 6px 12px;
  border: 2px solid #ddd6c4;
  border-radius: 12px;
  background: linear-gradient(180deg, #ffffff, #eee9dc);
  color: var(--ink);
  font: inherit;
  font-size: clamp(12px, 2.2vh, 16px);
  font-weight: 800;
}
.seg button ion-icon {
  font-size: 1.2em;
}
.seg button.on {
  border-color: #b5ff6b;
  background: linear-gradient(180deg, #2fb35a, #168a3f);
  box-shadow: 0 0 0 2px #8ee05a;
  color: #ffffff;
}
.text {
  flex: 0 1 220px;
  min-width: 0;
  padding: 7px 12px;
  border: 2px solid #cfc7b2;
  border-radius: 10px;
  background: #ffffff;
  color: var(--ink);
  font: inherit;
  font-size: 15px;
}
.pill {
  flex: none;
  padding: 7px 16px;
  border: 2px solid #0f5f2c;
  border-radius: 999px;
  background: linear-gradient(180deg, #2fb35a, #168a3f);
  color: #ffffff;
  font: inherit;
  font-size: 14px;
  font-weight: 800;
  text-decoration: none;
}
.pill.danger {
  border-color: #8a2a20;
  background: linear-gradient(180deg, #e2584a, #b8392c);
}
.pill:disabled {
  opacity: 0.6;
}
.flag {
  flex: none;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.15);
}
.flag.fr {
  background: linear-gradient(90deg, #1f4fbf 0 33%, #ffffff 33% 66%, #e23b3b 66%);
}
.flag.ar {
  background: linear-gradient(180deg, #1f9a4a 0 33%, #ffffff 33% 66%, #1d1d1d 66%);
}
.flag.en {
  background: radial-gradient(circle, #c8102e 0 22%, transparent 23%), linear-gradient(180deg, #012169, #012169);
}
.note,
.message {
  margin: 8px 0 0;
  color: #5a6a60;
  font-size: 12px;
  font-weight: 700;
}
.message {
  flex: none;
  color: #146238;
  text-align: center;
}
.about {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 12px 6px;
  text-align: center;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.45;
}
.about img {
  width: 140px;
}
.about p {
  margin: 0;
}

/* Boutons du bas */
.actions {
  flex: none;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: clamp(8px, 1.6vh, 16px);
}
.btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: clamp(42px, 7.5vh, 62px);
  padding: 0 clamp(16px, 3vw, 40px);
  border-radius: 20px;
  font: inherit;
  font-size: clamp(15px, 3vh, 24px);
  font-weight: 900;
}
.btn ion-icon {
  font-size: 1.3em;
}
.btn.light {
  border: 3px solid #ddd6c4;
  background: linear-gradient(180deg, #ffffff, #ece6d6);
  box-shadow: 0 4px 0 #c4bba4;
  color: var(--ink);
}
.btn.green {
  border: 3px solid #ffffff;
  background: linear-gradient(180deg, #3fc46e 0 50%, #1f9a4a 50%);
  box-shadow:
    0 0 0 3px #17683c,
    0 5px 0 3px #0f4a2a;
  color: #ffffff;
  text-shadow: 0 2px 0 rgba(0, 0, 0, 0.3);
}
.btn:active,
.tab:active,
.seg button:active,
.close:active {
  transform: translateY(3px);
}

/* Écrans larges : onglets en colonne à gauche, comme la maquette */
@media (min-width: 760px) {
  .body {
    flex-direction: row;
    gap: clamp(12px, 1.6vw, 22px);
  }
  .tabs {
    flex: 0 0 clamp(190px, 22vw, 290px);
    flex-direction: column;
    gap: clamp(5px, 1vh, 10px);
    overflow-x: visible;
    overflow-y: auto;
  }
  .tab {
    gap: 14px;
    padding: clamp(4px, 1vh, 10px) 18px;
    font-size: clamp(14px, 2.9vh, 22px);
  }
  .tab ion-icon {
    font-size: clamp(20px, 4vh, 32px);
  }
}
/* Téléphone en portrait : tailles fixes, réglages sur deux lignes quand il le faut */
@media (max-width: 759px) {
  .screen > .logo {
    display: none;
  }
  .screen > .close {
    width: 42px;
    height: 42px;
  }
  .panel {
    margin-top: 40px;
    padding: 30px 10px 10px;
  }
  .banner {
    gap: 8px;
    padding: 5px 18px;
    font-size: 22px;
  }
  .tab {
    padding: 6px 12px;
    font-size: 13px;
  }
  .tab ion-icon {
    font-size: 18px;
  }
  .pane-head {
    padding: 5px 14px;
    font-size: 18px;
  }
  .rows {
    padding: 2px 10px 8px;
  }
  .row {
    flex-wrap: wrap;
    gap: 6px 10px;
    min-height: 48px;
    padding: 6px 0;
    font-size: 15px;
  }
  .row-icon {
    font-size: 22px;
  }
  .row-label {
    flex: 1 1 140px;
  }
  .seg,
  .slider {
    flex: 1 1 100%;
  }
  .seg {
    justify-content: stretch;
  }
  .seg button {
    flex: 1;
    min-width: 0;
    padding: 6px 8px;
    font-size: 13px;
  }
  .btn {
    flex: 1;
    min-height: 48px;
    padding: 0 10px;
    font-size: 16px;
  }
}
/* Écran très peu haut : sous-titres masqués */
@media (max-height: 480px) {
  .row-label small,
  .note {
    display: none;
  }
}
</style>
