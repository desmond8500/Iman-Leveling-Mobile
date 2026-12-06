<template>
  <section class="world" role="dialog" aria-label="Carte du monde">
    <header class="w-head">
      <button type="button" class="back" aria-label="Fermer la carte" @click="emit('close')"><ion-icon :icon="arrowBack" /></button>
      <h2>Carte du Monde</h2>
      <router-link class="home" to="/tabs/rpg/start" aria-label="Écran d'accueil du parcours"><ion-icon :icon="home" /></router-link>
    </header>
    <div class="map">
      <img :src="mapArt" alt="" decoding="async" />
      <button
        v-for="r in WORLD_REGIONS"
        :key="r.id"
        type="button"
        class="region"
        :class="{ open: r.open }"
        :style="area(r)"
        :aria-label="r.open ? `${r.name} : tu es ici` : `${r.name} : bientôt`"
        @click="pick(r)"
      >
        <span v-if="r.open" class="here"><ion-icon :icon="location" aria-hidden="true" /> Tu es ici</span>
        <span v-else class="soon"><ion-icon :icon="lockClosed" aria-hidden="true" /> Bientôt</span>
      </button>
    </div>
    <p class="hint" role="status">{{ hint }}</p>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { IonIcon } from '@ionic/vue';
import { arrowBack, home, location, lockClosed } from 'ionicons/icons';
import { WORLD_REGIONS, type WorldRegion } from '@/data/library';
import { playSfx } from '@/services/sfx';
import mapArt from '@/assets/world-map.webp';

/** Carte du monde : la Ville Lumière (le hub) est ouverte, les autres régions viendront ensuite. */
const emit = defineEmits<{ close: [] }>();
const hint = ref('Tu explores la Ville Lumière. Les autres régions s’ouvriront dans une prochaine version.');

const area = (r: WorldRegion) => ({
  left: `${(r.area.x / 951) * 100}%`,
  top: `${(r.area.y / 435) * 100}%`,
  width: `${(r.area.w / 951) * 100}%`,
  height: `${(r.area.h / 435) * 100}%`,
});

function pick(r: WorldRegion) {
  if (r.open) {
    playSfx('select');
    emit('close');
    return;
  }
  playSfx('bad');
  hint.value = `${r.name} n’est pas encore ouverte. Termine d’abord la Ville Lumière !`;
}
</script>

<style scoped>
.world {
  display: flex;
  flex-direction: column;
  border: 4px solid #1f8a4c;
  border-radius: 20px;
  background: #fbf8ee;
  box-shadow:
    0 6px 0 #146238,
    0 12px 28px rgba(0, 0, 0, 0.4);
  overflow: hidden;
  font-family: 'Arial Rounded MT Bold', 'Nunito', system-ui, Arial, sans-serif;
  color: #10372a;
  animation: rise 0.25s ease-out both;
}
.w-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
  background: linear-gradient(180deg, #1d8a50, #11643a);
  color: #ffffff;
}
.w-head h2 {
  flex: 1;
  margin: 0;
  font-size: 20px;
}
.back,
.home {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 3px solid #ffffff;
  border-radius: 50%;
  background: #ffffff;
  color: #145a36;
  font-size: 24px;
}
.home {
  border-radius: 12px;
  background: #2fa45a;
  color: #ffffff;
  border-color: rgba(255, 255, 255, 0.6);
}
.map {
  position: relative;
  aspect-ratio: 951 / 435;
}
.map img {
  display: block;
  width: 100%;
  height: 100%;
}
.region {
  position: absolute;
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  padding: 6px;
  border: 0;
  border-radius: 14px;
  background: transparent;
  font: inherit;
}
.region:not(.open) {
  background: rgba(20, 30, 40, 0.28);
}
.region:focus-visible {
  outline: 3px solid #ffd84a;
}
.here,
.soon {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
}
.here {
  background: #f6b81e;
  color: #3a2600;
  animation: bob 1.4s ease-in-out infinite;
}
.soon {
  background: rgba(255, 255, 255, 0.92);
  color: #4a5a62;
}
.hint {
  margin: 0;
  padding: 10px 14px;
  font-size: 13px;
  font-weight: 700;
}
@keyframes bob {
  50% {
    transform: translateY(-3px);
  }
}
@keyframes rise {
  from {
    transform: translateY(16px);
    opacity: 0;
  }
}
</style>
