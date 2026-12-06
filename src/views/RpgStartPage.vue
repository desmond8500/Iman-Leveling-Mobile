<template>
  <ion-page>
    <ion-content class="home-content" :fullscreen="true" :scroll-y="false">
      <div class="home">
        <div class="stage">
          <!-- Fond : image entière en paysage (web), recadrage sur la mosquée en portrait (mobile) -->
          <picture class="bg">
            <source :media="WEB_MEDIA" :srcset="webBg" />
            <img :src="mobileBg" alt="" decoding="async" />
          </picture>

          <!-- Carte du joueur -->
          <router-link class="player" :to="avatar.chosen ? '/tabs/rpg/character?edit=1' : '/tabs/rpg/character'" aria-label="Ton personnage">
            <span class="face"><VectorSprite :look="avatarLook(avatar.id)" portrait :size="56" /></span>
            <span class="info">
              <strong class="name">{{ avatar.chosen ? avatar.displayName : 'Iman Leveling' }}</strong>
              <span class="lvl">Niv. {{ level.level }}</span>
              <span class="bar"><span :style="{ width: `${xpPct}%` }" /></span>
              <span class="xp"><b>EXP</b> {{ fmt(level.hasanatIntoLevel) }} / {{ fmt(level.hasanatForNext) }}</span>
            </span>
          </router-link>

          <!-- Compteurs -->
          <div class="wallet">
            <span class="chip" title="Hasanat gagnées">
              <i class="coin" aria-hidden="true" />
              <span>{{ fmt(progress.totalHasanat) }}</span>
            </span>
            <span class="chip" title="Lieux terminés">
              <i class="gem" aria-hidden="true" />
              <span>{{ clearedPlaces }}/{{ store.places.length }}</span>
            </span>
            <router-link class="gear" to="/tabs/settings" aria-label="Paramètres">
              <ion-icon :icon="settingsSharp" />
            </router-link>
          </div>

          <!-- Logo (déjà présent dans l'image en version web) -->
          <h1 class="logo"><img :src="logoUrl" alt="Iman Leveling" width="720" height="489" decoding="async" /></h1>

          <!-- Menu -->
          <nav class="menu" aria-label="Menu du parcours">
            <router-link class="btn primary" :to="avatar.chosen ? '/tabs/rpg' : '/tabs/rpg/character'">
              <ion-icon :icon="playSharp" aria-hidden="true" />
              <span>{{ startLabel }}</span>
            </router-link>
            <div class="row">
              <router-link class="btn" to="/tabs/settings">
                <ion-icon :icon="settingsSharp" aria-hidden="true" />
                <span>Paramètres</span>
              </router-link>
              <router-link class="btn" to="/tabs/more">
                <ion-icon :icon="exitOutline" aria-hidden="true" />
                <span>Quitter</span>
              </router-link>
            </div>
          </nav>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { exitOutline, playSharp, settingsSharp } from 'ionicons/icons';
import VectorSprite from '@/components/VectorSprite.vue';
import { avatarLook } from '@/data/sprites';
import { useAvatarStore } from '@/stores/avatar';
import { useProgressStore } from '@/stores/progress';
import { useRpgStore } from '@/stores/rpg';
import { isPlaceCleared } from '@/utils/rpg';
import logoUrl from '@/assets/parcours-logo.webp';
import webBg from '@/assets/parcours-home-web.webp';
import mobileBg from '@/assets/parcours-home-mobile.webp';

/** Page d'accueil du parcours : version web (paysage) et version mobile (portrait). */
const WEB_MEDIA = '(min-width: 768px) and (orientation: landscape)';

const avatar = useAvatarStore();
const progress = useProgressStore();
const store = useRpgStore();

const level = computed(() => progress.levelInfo);
const xpPct = computed(() => (level.value.hasanatForNext ? Math.min(100, (level.value.hasanatIntoLevel / level.value.hasanatForNext) * 100) : 0));
const clearedPlaces = computed(() => store.places.filter((p) => isPlaceCleared(p, store.progress)).length);
const startLabel = computed(() => (avatar.chosen && store.totals.done > 0 ? 'Continuer' : 'Commencer'));

const nf = new Intl.NumberFormat('fr-FR');
const fmt = (n: number) => nf.format(Math.floor(n));

onMounted(async () => {
  await Promise.all([avatar.loaded ? null : avatar.load(), store.loaded ? null : store.load()]);
});
</script>

<style scoped>
.home-content {
  --background: #0f3a31;
}
.home {
  --ink: #10231c;
  --panel: #134a37;
  --gold: #f6c544;
  height: 100%;
  font-family: 'Arial Rounded MT Bold', 'Nunito', system-ui, Arial, sans-serif;
}
a {
  text-decoration: none;
}

/* ---------- Version mobile (portrait) ---------- */
.stage {
  position: relative;
  box-sizing: border-box;
  height: 100%;
  display: grid;
  grid-template-columns: 1fr auto;
  grid-template-rows: auto auto 1fr auto;
  grid-template-areas:
    'player wallet'
    'logo logo'
    '. .'
    'menu menu';
  gap: 10px;
  padding: calc(env(safe-area-inset-top) + 12px) 14px calc(env(safe-area-inset-bottom) + 20px);
  overflow: hidden;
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
  object-position: 50% 40%;
}
/* Voile en bas pour la lisibilité des boutons */
.stage::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: 42%;
  background: linear-gradient(180deg, transparent, rgba(8, 30, 22, 0.7));
  pointer-events: none;
}
.stage > :not(.bg) {
  position: relative;
  z-index: 1;
}

.player {
  grid-area: player;
  align-self: start;
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  max-width: 220px;
  padding: 6px 12px 6px 6px;
  border: 2px solid var(--gold);
  border-radius: 14px;
  background: linear-gradient(180deg, #1c6a4b, var(--panel));
  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.35);
  color: #ffffff;
}
.face {
  flex: none;
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border: 2px solid #ffffff;
  border-radius: 50%;
  background: #cfeefa;
  overflow: hidden;
}
.face :deep(svg),
.face :deep(canvas) {
  width: 100%;
  height: 100%;
}
.info {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
  line-height: 1.15;
}
.name {
  overflow: hidden;
  font-size: 13px;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}
.lvl {
  font-size: 13px;
  font-weight: 800;
}
.bar {
  display: block;
  height: 6px;
  margin: 3px 0 2px;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.35);
  overflow: hidden;
}
.bar span {
  display: block;
  height: 100%;
  border-radius: 6px;
  background: linear-gradient(90deg, #7be35a, #3fbf55);
}
.xp {
  font-size: 10px;
  white-space: nowrap;
}
.xp b {
  color: #8be88f;
}

.wallet {
  grid-area: wallet;
  align-self: start;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}
.chip {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 86px;
  padding: 3px 10px 3px 3px;
  border: 2px solid rgba(255, 255, 255, 0.25);
  border-radius: 999px;
  background: rgba(11, 34, 46, 0.88);
  color: #ffffff;
  font-size: 13px;
  font-weight: 800;
}
.coin,
.gem {
  flex: none;
  width: 22px;
  height: 22px;
}
.coin {
  border: 2px solid #b97a10;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 35%, #fff2a8, #ffc928 45%, #e59a12);
}
.gem {
  background: linear-gradient(135deg, #e6fbff, #5fd0ff 45%, #1d7fd6);
  clip-path: polygon(50% 100%, 0 38%, 22% 8%, 78% 8%, 100% 38%);
}
.gear {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: rgba(11, 34, 46, 0.88);
  color: #ffffff;
  font-size: 22px;
}

.logo {
  grid-area: logo;
  justify-self: center;
  width: min(88%, 360px);
  margin: 4px 0 0;
  animation: drop 0.5s cubic-bezier(0.3, 1.6, 0.5, 1) both;
}
.logo img {
  display: block;
  width: 100%;
  height: auto;
  filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.35));
}

.menu {
  grid-area: menu;
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: min(100%, 380px);
  justify-self: center;
}
.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 48px;
  padding: 0 12px;
  border: 2px solid rgba(255, 255, 255, 0.85);
  border-radius: 14px;
  background: linear-gradient(180deg, #2d4f73, #1b3352);
  box-shadow: 0 4px 0 #0c1c30;
  color: #ffffff;
  font-size: 16px;
  font-weight: 800;
}
.btn ion-icon {
  font-size: 20px;
}
.btn.primary {
  min-height: 62px;
  border: 3px solid #8a5200;
  border-radius: 999px;
  background: linear-gradient(180deg, #ffe46b 0 45%, #ffbf1f 55%, #f5a10f);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.7),
    0 5px 0 #8a5200;
  color: #1b1405;
  font-size: 24px;
  animation: pulse 2s ease-in-out infinite;
}
.btn.primary ion-icon {
  font-size: 26px;
}
.btn:active {
  transform: translateY(3px);
  box-shadow: none;
}

/* ---------- Version web (paysage) : l'image entière, éléments posés sur ceux du décor ---------- */
@media (min-width: 768px) and (orientation: landscape) {
  .home {
    display: grid;
    place-items: center;
    container-type: size;
    background: radial-gradient(circle at 50% 40%, #1d5a44, #0b2a22);
  }
  .stage {
    display: block;
    width: min(100cqw, calc(100cqh * 1229 / 693));
    height: auto;
    aspect-ratio: 1229 / 693;
    padding: 0;
    border-radius: 1.2cqw;
    box-shadow: 0 1cqw 3cqw rgba(0, 0, 0, 0.45);
    container-type: inline-size;
  }
  .stage::after,
  .logo {
    display: none;
  }
  .stage > :not(.bg) {
    position: absolute;
  }
  .bg img {
    object-fit: fill;
  }

  .player {
    left: 1.7%;
    top: 2%;
    width: 26.2%;
    height: 15.6%;
    max-width: none;
    gap: 1.2cqw;
    padding: 0.6cqw 1.4cqw 0.6cqw 0.6cqw;
    border-width: 0.2cqw;
    border-radius: 1.4cqw;
  }
  .face {
    width: 8.4cqw;
    height: 8.4cqw;
    border-width: 0.25cqw;
  }
  .name {
    font-size: 1.55cqw;
  }
  .lvl {
    font-size: 1.55cqw;
  }
  .bar {
    height: 0.7cqw;
    margin: 0.4cqw 0 0.3cqw;
  }
  .xp {
    font-size: 1.1cqw;
  }

  .wallet {
    left: 69.6%;
    top: 2.1%;
    width: 30%;
    height: 7.2%;
    flex-direction: row;
    align-items: stretch;
    gap: 0.4cqw;
  }
  .chip {
    flex: 1.3;
    min-width: 0;
    gap: 0.8cqw;
    padding: 0.3cqw 1cqw 0.3cqw 0.3cqw;
    border-width: 0.15cqw;
    background: #0d2a36;
    font-size: 1.6cqw;
  }
  .chip + .chip {
    flex: 1;
  }
  .coin,
  .gem {
    width: 2.8cqw;
    height: 2.8cqw;
    border-width: 0.18cqw;
  }
  .gear {
    flex: none;
    width: 4.3cqw;
    height: auto;
    border: 0.15cqw solid rgba(255, 255, 255, 0.25);
    background: #0d2a36;
    font-size: 2.8cqw;
  }

  .menu {
    left: 34.2%;
    top: 64%;
    width: 31.6%;
    height: 22.4%;
    display: grid;
    grid-template-rows: 53.6fr 11.8fr 34.6fr;
    gap: 0;
  }
  .menu .primary {
    grid-row: 1;
  }
  .row {
    grid-row: 3;
    gap: 1.4cqw;
  }
  .btn {
    min-height: 0;
    gap: 0.8cqw;
    border-width: 0.18cqw;
    border-radius: 1.4cqw;
    box-shadow: 0 0.35cqw 0 #0c1c30;
    font-size: 1.55cqw;
  }
  .btn ion-icon {
    font-size: 2cqw;
  }
  .btn.primary {
    margin: 0 0.6cqw;
    border-width: 0.25cqw;
    box-shadow:
      inset 0 0.2cqw 0 rgba(255, 255, 255, 0.7),
      0 0.45cqw 0 #8a5200;
    font-size: 3cqw;
  }
  .btn.primary ion-icon {
    font-size: 3.2cqw;
  }
}

@keyframes drop {
  from {
    transform: translateY(-30px) scale(0.9);
    opacity: 0;
  }
}
@keyframes pulse {
  50% {
    transform: scale(1.03);
  }
}
@media (prefers-reduced-motion: reduce) {
  .logo,
  .btn.primary {
    animation: none;
  }
}
</style>
