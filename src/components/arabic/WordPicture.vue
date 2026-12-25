<template>
  <span class="picture" role="img" :aria-label="label">
    <ion-icon v-if="'icon' in picture" :icon="ICONS[picture.icon]" aria-hidden="true" />
    <b v-else-if="'text' in picture" aria-hidden="true">{{ picture.text }}</b>
    <i v-else :style="{ background: picture.color }" aria-hidden="true" />
  </span>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { bed, book, bulb, cafe, compass, egg, fish, home, key, nutrition, water } from 'ionicons/icons';
import type { Picture, PictureIcon } from '@/data/arabicWords';

/** Image dorée d'un mot : icône, chiffre ou pastille de couleur. */
defineProps<{ picture: Picture; label: string }>();
const ICONS: Record<PictureIcon, string> = { bed, book, bulb, cafe, compass, egg, fish, home, key, nutrition, water };
</script>

<style scoped>
.picture {
  display: grid;
  place-items: center;
  min-height: 1em;
  color: var(--iman-gold);
  font-size: 76px;
  line-height: 1;
}
b {
  font-weight: 800;
}
i {
  width: 0.95em;
  height: 0.95em;
  border: 3px solid var(--iman-gold);
  border-radius: 50%;
}
</style>
