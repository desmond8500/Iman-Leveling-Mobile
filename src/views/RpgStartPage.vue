<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <ion-toolbar class="cel-toolbar">
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/more" text="" />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="cel-content" :fullscreen="true" :scroll-y="true">
      <div class="title-screen">
        <!-- Décor en cel-shading : aplats, une seule ombre franche par forme, contours épais -->
        <svg class="scene" viewBox="0 0 360 640" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <defs>
            <clipPath id="cel-sun"><circle cx="292" cy="226" r="34" /></clipPath>
            <clipPath id="cel-mountains"><path :d="MOUNTAINS" /></clipPath>
            <clipPath id="cel-dome"><path d="M213 322 A27 27 0 0 1 267 322 Z" /></clipPath>
          </defs>

          <!-- Ciel en trois bandes nettes -->
          <rect width="360" height="210" fill="#4fb3ff" />
          <rect y="210" width="360" height="90" fill="#7fd0ff" />
          <rect y="300" width="360" height="120" fill="#b8eaff" />

          <!-- Soleil : aplat, ombre en croissant, reflet -->
          <g class="sun">
            <circle cx="292" cy="226" r="34" fill="#ffd84a" />
            <circle cx="305" cy="239" r="34" fill="#ffae2e" clip-path="url(#cel-sun)" />
            <ellipse cx="279" cy="211" rx="9" ry="5" fill="#fff6c2" transform="rotate(-30 279 211)" />
            <circle cx="292" cy="226" r="34" class="ink-line" />
          </g>

          <!-- Nuages : contour extérieur seul, ombre plate en bas -->
          <g v-for="c in CLOUDS" :key="c.id" :transform="`translate(${c.x} ${c.y}) scale(${c.s})`">
            <g class="cloud" :class="c.id">
              <path :d="CLOUD" class="ink-fill" />
              <path :d="CLOUD" fill="#ffffff" />
              <path d="M8 34 H96 Q104 34 104 40 H0 Q0 34 8 34 Z" fill="#cfe3f5" />
            </g>
          </g>

          <!-- Montagnes lointaines : face éclairée et face à l'ombre -->
          <path :d="MOUNTAINS" fill="#8fa0ea" class="ink-line" />
          <g clip-path="url(#cel-mountains)">
            <path d="M70 232 L112 340 L130 302 Z M190 212 L236 340 L268 312 Z M318 252 L346 340 L380 340 Z" fill="#6c7ccc" />
            <path d="M70 232 L58 250 L70 246 L80 254 Z M190 212 L176 236 L190 230 L204 238 Z" fill="#ffffff" />
          </g>

          <!-- Colline du fond -->
          <path d="M-10 392 Q90 318 190 366 Q280 408 380 356 V640 H-10 Z" fill="#6fd06a" class="ink-line" />
          <path d="M-10 432 Q90 362 190 404 Q280 444 380 394 V640 H-10 Z" fill="#4fb35a" />

          <!-- Mosquée, destination du parcours -->
          <g class="mosque">
            <rect x="284" y="270" width="14" height="92" fill="#fff4d6" class="ink-line" />
            <rect x="291" y="270" width="7" height="92" fill="#e6cf9e" />
            <path d="M282 270 L291 248 L300 270 Z" fill="#39c19a" class="ink-line" />
            <rect x="204" y="322" width="72" height="42" fill="#fff4d6" class="ink-line" />
            <rect x="250" y="322" width="26" height="42" fill="#e6cf9e" />
            <rect x="204" y="322" width="72" height="42" class="ink-line" />
            <path d="M213 322 A27 27 0 0 1 267 322 Z" fill="#39c19a" />
            <path d="M246 290 A27 27 0 0 1 267 322 H244 Z" fill="#1f9c7a" clip-path="url(#cel-dome)" />
            <ellipse cx="228" cy="308" rx="5" ry="3" fill="#a6f0d8" transform="rotate(-40 228 308)" />
            <path d="M213 322 A27 27 0 0 1 267 322 Z" class="ink-line" />
            <path d="M240 295 V282" class="ink-stroke" />
            <path d="M246 276 A7 7 0 1 1 240 268 A5 5 0 1 0 246 276 Z" fill="#ffd84a" class="ink-line thin" />
            <path d="M232 364 V346 A8 8 0 0 1 248 346 V364 Z" fill="#1b1f3a" />
          </g>

          <!-- Arbres -->
          <g v-for="t in TREES" :key="t.id" :transform="`translate(${t.x} ${t.y}) scale(${t.s})`">
            <rect x="-5" y="0" width="10" height="26" fill="#a0603a" class="ink-line" />
            <circle cx="0" cy="-8" r="22" fill="#3fbf55" class="ink-line" />
            <path d="M8 -28 A22 22 0 0 1 8 12 A26 26 0 0 0 8 -28 Z M-4 14 A22 22 0 0 0 22 -2 A24 24 0 0 1 -4 14 Z" fill="#279a43" />
            <ellipse cx="-9" cy="-18" rx="6" ry="4" fill="#8be88f" transform="rotate(-30 -9 -18)" />
          </g>

          <!-- Colline de devant et chemin qui mène à la mosquée -->
          <path d="M-10 472 Q120 400 230 458 Q300 494 380 448 V640 H-10 Z" fill="#86e27e" class="ink-line" />
          <path d="M-10 528 Q120 456 230 514 Q300 550 380 504 V640 H-10 Z" fill="#62c86a" />
          <path :d="ROUTE" class="road-ink" />
          <path :d="ROUTE" class="road" />
          <path :d="ROUTE" class="road-shade" />

          <!-- Étincelles -->
          <g v-for="s in SPARKS" :key="s.id" :transform="`translate(${s.x} ${s.y})`">
            <path class="spark ink-line thin" :style="{ animationDelay: s.delay }" d="M0 -9 L2.5 -2.5 L9 0 L2.5 2.5 L0 9 L-2.5 2.5 L-9 0 L-2.5 -2.5 Z" fill="#ffffff" />
          </g>
        </svg>

        <!-- Logo -->
        <header class="logo-block">
          <h1 class="logo" aria-label="Iman Leveling">
            <span v-for="w in LOGO" :key="w.id" class="word" :class="w.id" aria-hidden="true">
              <span class="outline">{{ w.text }}</span>
              <span class="fill">{{ w.text }}</span>
            </span>
          </h1>
          <p class="ribbon"><span>Le Parcours</span></p>
        </header>

        <!-- Héros au premier plan -->
        <div class="hero" aria-hidden="true">
          <span class="hero-shadow" />
          <VectorSprite :look="avatarLook(avatar.id)" :px="5" anim="idle" class="hero-sprite" />
        </div>

        <!-- Menu principal -->
        <nav class="menu" aria-label="Menu du parcours">
          <section v-if="avatar.chosen" class="card" aria-label="Ta progression">
            <div class="face"><VectorSprite :look="avatarLook(avatar.id)" portrait :size="44" /></div>
            <div class="card-text">
              <strong>{{ avatar.displayName }}</strong>
              <span>Niveau {{ progress.levelInfo.level }} · {{ clearedPlaces }}/{{ store.places.length }} lieux</span>
              <span v-if="store.finished" class="next">Parcours terminé, bravo !</span>
              <span v-else-if="store.current" class="next">Prochaine étape : {{ store.current.title }}</span>
            </div>
            <span class="pct">{{ percent }}%</span>
          </section>

          <router-link class="cel-btn primary" :to="avatar.chosen ? '/tabs/rpg' : '/tabs/rpg/character'">
            {{ avatar.chosen ? (store.totals.done > 0 ? 'Continuer' : 'Commencer') : 'Nouvelle partie' }}
          </router-link>
          <router-link v-if="avatar.chosen" class="cel-btn" to="/tabs/rpg/character?edit=1">Personnage</router-link>
          <p class="hint">Réponds juste pour avancer de lieu en lieu.</p>
        </nav>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonPage, IonToolbar } from '@ionic/vue';
import VectorSprite from '@/components/VectorSprite.vue';
import { avatarLook } from '@/data/sprites';
import { useAvatarStore } from '@/stores/avatar';
import { useProgressStore } from '@/stores/progress';
import { useRpgStore } from '@/stores/rpg';
import { isPlaceCleared } from '@/utils/rpg';

/** Écran titre du parcours, dessiné en cel-shading (aplats, ombres franches, contours épais). */
const LOGO = [
  { id: 'l1', text: 'Iman' },
  { id: 'l2', text: 'Leveling' },
];
const MOUNTAINS = 'M-10 340 L70 232 L130 302 L190 212 L268 312 L318 252 L380 340 Z';
const CLOUD = 'M10 40 Q-4 40 2 28 Q6 18 20 20 Q24 4 44 6 Q58 -4 72 8 Q90 4 94 20 Q108 22 104 36 Q102 40 94 40 Z';
const ROUTE = 'M150 660 C130 600 236 580 214 534 C196 496 262 476 252 420 C248 396 244 380 240 366';
const CLOUDS = [
  { id: 'c1', x: 24, y: 70, s: 0.9 },
  { id: 'c2', x: 150, y: 150, s: 0.7 },
  { id: 'c3', x: 110, y: 246, s: 0.55 },
];
const TREES = [
  { id: 't1', x: 60, y: 392, s: 0.9 },
  { id: 't2', x: 110, y: 372, s: 0.7 },
  { id: 't3', x: 330, y: 380, s: 0.8 },
  { id: 't4', x: 34, y: 470, s: 1.1 },
];
const SPARKS = [
  { id: 's1', x: 60, y: 230, delay: '0s' },
  { id: 's2', x: 318, y: 200, delay: '0.6s' },
  { id: 's3', x: 200, y: 260, delay: '1.2s' },
  { id: 's4', x: 300, y: 420, delay: '0.3s' },
];

const avatar = useAvatarStore();
const progress = useProgressStore();
const store = useRpgStore();

const clearedPlaces = computed(() => store.places.filter((p) => isPlaceCleared(p, store.progress)).length);
const percent = computed(() => (store.totals.total ? Math.round((store.totals.done / store.totals.total) * 100) : 0));

onMounted(async () => {
  await Promise.all([avatar.loaded ? null : avatar.load(), store.loaded ? null : store.load()]);
});
</script>

<style scoped>
.cel-toolbar {
  --background: #4fb3ff;
  --color: #1b1f3a;
  --border-width: 0;
}
.cel-content {
  --background: #4fb3ff;
}
.title-screen {
  --ink: #1b1f3a;
  position: relative;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 18px 28px;
  overflow: hidden;
  font-family: 'Arial Black', 'Arial Rounded MT Bold', 'Helvetica Neue', Arial, sans-serif;
}
.scene {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.ink-line {
  stroke: var(--ink);
  stroke-width: 3;
  stroke-linejoin: round;
}
.ink-line:not([fill]) {
  fill: none;
}
.ink-line.thin {
  stroke-width: 2;
}
.ink-fill {
  fill: var(--ink);
  stroke: var(--ink);
  stroke-width: 6;
  stroke-linejoin: round;
}
.ink-stroke {
  stroke: var(--ink);
  stroke-width: 3;
  stroke-linecap: round;
}
.road-ink,
.road,
.road-shade {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.road-ink {
  stroke: var(--ink);
  stroke-width: 30;
}
.road {
  stroke: #f3d49a;
  stroke-width: 24;
}
.road-shade {
  stroke: #d9ad66;
  stroke-width: 6;
  transform: translate(5px, 4px);
}
.cloud {
  animation: drift 9s steps(6) infinite alternate;
}
.cloud.c2 {
  animation-duration: 12s;
}
.cloud.c3 {
  animation-duration: 7s;
}
.spark {
  transform-box: fill-box;
  transform-origin: center;
  animation: twinkle 1.8s steps(3) infinite;
}

/* Logo : lettres épaisses, contour noir, aplats de couleur en bandes nettes */
.logo-block {
  position: relative;
  margin-top: 18px;
  text-align: center;
  animation: drop 0.5s cubic-bezier(0.3, 1.6, 0.5, 1) both;
}
.logo {
  margin: 0;
  display: flex;
  flex-direction: column;
  line-height: 0.92;
  text-transform: uppercase;
  filter: drop-shadow(0 6px 0 var(--ink));
}
/* Deux couches : le contour épais derrière, les aplats de couleur par-dessus */
.word {
  position: relative;
  display: block;
  font-family: system-ui, 'Arial Black', Roboto, sans-serif;
  font-weight: 900;
  letter-spacing: 0.04em;
}
.outline {
  display: block;
  color: var(--ink);
  -webkit-text-stroke: 10px var(--ink);
}
.fill {
  position: absolute;
  inset: 0;
  color: transparent;
  background-clip: text;
  -webkit-background-clip: text;
}
.l1 {
  font-size: 60px;
}
.l1 .fill {
  background-image: linear-gradient(180deg, #fff6c2 0 34%, #ffd84a 34% 66%, #ffae2e 66%);
}
.l2 {
  font-size: 42px;
}
.l2 .fill {
  background-image: linear-gradient(180deg, #d7fff1 0 34%, #39c19a 34% 66%, #1f9c7a 66%);
}
.ribbon {
  position: relative;
  display: inline-block;
  margin: 12px 0 0;
  transform: rotate(-3deg);
}
.ribbon span {
  display: block;
  padding: 6px 26px;
  border: 3px solid var(--ink);
  background: linear-gradient(180deg, #ff6b5b 0 55%, #e0443a 55%);
  box-shadow: 0 5px 0 var(--ink);
  clip-path: polygon(0 0, 100% 0, 94% 50%, 100% 100%, 0 100%, 6% 50%);
  color: #ffffff;
  font-size: 16px;
  font-weight: 900;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  text-shadow: 2px 2px 0 var(--ink);
}

/* Héros : contour noir obtenu par des ombres franches dans les quatre directions */
.hero {
  position: relative;
  margin-top: auto;
  padding-top: 24px;
  display: grid;
  place-items: end center;
}
.hero-sprite {
  position: relative;
  filter: drop-shadow(2px 0 0 #1b1f3a) drop-shadow(-2px 0 0 #1b1f3a) drop-shadow(0 2px 0 #1b1f3a) drop-shadow(0 -2px 0 #1b1f3a);
  animation: bob 1.2s steps(2) infinite;
}
.hero-shadow {
  position: absolute;
  bottom: -6px;
  width: 70px;
  height: 14px;
  border-radius: 50%;
  background: rgba(27, 31, 58, 0.35);
}

/* Menu */
.menu {
  position: relative;
  width: 100%;
  max-width: 380px;
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px 8px 8px;
  border: 3px solid var(--ink);
  border-radius: 14px;
  background: linear-gradient(180deg, #ffffff 0 60%, #e8eefc 60%);
  box-shadow: 0 5px 0 var(--ink);
  color: var(--ink);
}
.face {
  flex: none;
  width: 44px;
  height: 44px;
  border: 3px solid var(--ink);
  border-radius: 10px;
  overflow: hidden;
  background: linear-gradient(180deg, #7fd0ff 0 60%, #86e27e 60%);
}
.face svg {
  display: block;
}
.card-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  font-size: 12px;
  font-weight: 700;
}
.card-text strong {
  font-family: 'Arial Black', Arial, sans-serif;
  font-size: 15px;
  text-transform: uppercase;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.next {
  color: #1f9c7a;
}
.pct {
  flex: none;
  padding: 4px 8px;
  border: 3px solid var(--ink);
  border-radius: 10px;
  background: linear-gradient(180deg, #fff6c2 0 45%, #ffd84a 45%);
  font-size: 14px;
}
.cel-btn {
  display: block;
  padding: 13px 16px;
  border: 3px solid var(--ink);
  border-radius: 16px;
  background: linear-gradient(180deg, #ffffff 0 50%, #e2e8f8 50%);
  box-shadow: 0 6px 0 var(--ink);
  color: var(--ink);
  font-size: 18px;
  letter-spacing: 0.06em;
  text-align: center;
  text-decoration: none;
  text-transform: uppercase;
  transition: transform 0.06s, box-shadow 0.06s;
}
.cel-btn.primary {
  background: linear-gradient(180deg, #fff6c2 0 18%, #ffd84a 18% 60%, #ffae2e 60%);
  font-size: 22px;
  animation: pulse 1.4s steps(2) infinite;
}
.cel-btn:active {
  transform: translateY(5px);
  box-shadow: 0 1px 0 var(--ink);
}
.cel-btn:focus-visible {
  outline: 3px dashed #ffffff;
  outline-offset: 3px;
}
.hint {
  margin: 0;
  color: #ffffff;
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  font-size: 13px;
  font-weight: 800;
  text-align: center;
  text-shadow: 2px 2px 0 var(--ink), -1px -1px 0 var(--ink), 1px -1px 0 var(--ink), -1px 1px 0 var(--ink);
}

@keyframes drift {
  to {
    transform: translateX(18px);
  }
}
@keyframes twinkle {
  0%,
  100% {
    opacity: 0;
    transform: scale(0.4);
  }
  50% {
    opacity: 1;
    transform: scale(1);
  }
}
@keyframes drop {
  from {
    opacity: 0;
    transform: translateY(-40px) scale(0.9);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes bob {
  50% {
    transform: translateY(-3px);
  }
}
@keyframes pulse {
  50% {
    transform: scale(1.03);
  }
}
@media (prefers-reduced-motion: reduce) {
  .cloud,
  .spark,
  .logo-block,
  .hero-sprite,
  .cel-btn.primary {
    animation: none;
  }
}
</style>
