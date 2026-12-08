<template>
  <ion-page>
    <ion-content class="home-content game-screen" :fullscreen="true" :scroll-y="false">
      <div class="home">
        <!-- Tout l'écran est dessiné par Phaser (src/game/home/HomeScene.ts) -->
        <HomeCanvas ref="canvasRef" class="canvas" :state="viewState" @action="onAction" @failed="failed = true" />

        <!-- Même menu pour le clavier et les lecteurs d'écran ; visible si le jeu ne peut pas s'afficher -->
        <nav class="menu" :class="{ 'sr-only': !failed }" aria-label="Menu du parcours">
          <h1>Iman Leveling</h1>
          <router-link class="btn primary" :to="startTo">{{ startLabel }}</router-link>
          <router-link class="btn" to="/tabs/rpg/settings">Paramètres</router-link>
          <router-link class="btn" to="/tabs/more">Quitter</router-link>
        </nav>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonPage, onIonViewDidEnter, onIonViewWillLeave } from '@ionic/vue';
import HomeCanvas from '@/components/game/HomeCanvas.vue';
import { safeArea } from '@/game/core/safeArea';
import type { HomeAction, HomeViewState } from '@/game/home/types';
import { playSfx } from '@/services/sfx';
import { useAvatarStore } from '@/stores/avatar';
import { useGameSettingsStore } from '@/stores/gameSettings';
import { useRpgStore } from '@/stores/rpg';

/** Page d'accueil du parcours : écran titre du jeu (Phaser), version paysage et portrait. */
const avatar = useAvatarStore();
const store = useRpgStore();
const gameSettings = useGameSettingsStore();
const router = useRouter();

const canvasRef = ref<InstanceType<typeof HomeCanvas> | null>(null);
const failed = ref(false);
const insets = ref(safeArea());

const startTo = computed(() => (avatar.chosen ? '/tabs/rpg/monde' : '/tabs/rpg/character'));
const startLabel = computed(() => (avatar.chosen && store.totals.done > 0 ? 'Continuer' : 'Commencer'));

const viewState = computed<HomeViewState>(() => ({
  still: gameSettings.reducedMotion,
  insets: insets.value,
}));

function onAction(a: HomeAction) {
  playSfx(a === 'start' ? 'select' : 'tap');
  if (a === 'start') void router.push(startTo.value);
  else if (a === 'settings') void router.push('/tabs/rpg/settings');
  else void router.push('/tabs/more');
}

onIonViewDidEnter(() => {
  insets.value = safeArea();
  canvasRef.value?.enter();
});
onIonViewWillLeave(() => canvasRef.value?.pause());

onMounted(async () => {
  await Promise.all([avatar.loaded ? null : avatar.load(), store.loaded ? null : store.load()]);
});
</script>

<style scoped>
.home-content {
  --background: #0f3a31;
}
.home {
  position: relative;
  height: 100%;
  font-family: 'Arial Rounded MT Bold', 'Nunito', system-ui, Arial, sans-serif;
}
.canvas {
  position: absolute;
  inset: 0;
}
/* Menu de secours (si Phaser ne peut pas s'afficher) */
.menu {
  position: absolute;
  inset: auto 16px calc(env(safe-area-inset-bottom) + 24px);
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
  color: #ffffff;
  text-align: center;
}
.menu h1 {
  margin: 0;
  font-size: 28px;
}
.menu p {
  margin: 0;
  font-size: 13px;
}
.btn {
  display: block;
  padding: 12px;
  border: 2px solid rgba(255, 255, 255, 0.85);
  border-radius: 14px;
  background: linear-gradient(180deg, #2d4f73, #1b3352);
  color: #ffffff;
  font-weight: 800;
  text-decoration: none;
}
.btn.primary {
  border-color: #8a5200;
  background: linear-gradient(180deg, #ffe46b, #f5a10f);
  color: #1b1405;
  font-size: 20px;
}
.sr-only {
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.sr-only:focus-within {
  width: auto;
  height: auto;
  overflow: visible;
  clip-path: none;
  padding: 10px;
  border-radius: 14px;
  background: rgba(11, 42, 34, 0.92);
  white-space: normal;
}
</style>
