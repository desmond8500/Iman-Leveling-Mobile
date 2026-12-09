<template>
  <template v-if="o && m">
    <!-- Le calque ne capte aucun toucher : on peut continuer à jouer dessous. -->
    <div v-if="onScreen && o.visible" class="mq-layer" aria-hidden="true">
      <img
        :src="m.url"
        alt=""
        :style="{
          objectFit: o.fit,
          opacity: o.mode === 'fondu' ? o.opacity : 1,
          clipPath: o.mode === 'rideau' ? `inset(0 ${100 - o.split}% 0 0)` : undefined,
        }"
      />
      <span v-if="o.mode === 'rideau'" class="mq-split" :style="{ left: `${o.split}%` }" />
    </div>

    <div class="mq-dock" :class="{ top: atTop, small: folded }" role="toolbar" aria-label="Calque de maquette">
      <button type="button" class="d-btn" :aria-label="folded ? 'Déplier les réglages du calque' : 'Replier'" @click="folded = !folded">
        <ion-icon :icon="layersOutline" aria-hidden="true" />
      </button>
      <template v-if="!folded">
        <template v-if="onScreen">
          <button type="button" class="d-btn" :aria-label="o.visible ? 'Masquer la maquette' : 'Afficher la maquette'" @click="store.updateOverlay({ visible: !o.visible })">
            <ion-icon :icon="o.visible ? eyeOutline : eyeOffOutline" aria-hidden="true" />
          </button>
          <button type="button" class="d-txt" title="Mode de comparaison" @click="store.updateOverlay({ mode: o.mode === 'fondu' ? 'rideau' : 'fondu' })">
            {{ o.mode === 'fondu' ? 'Fondu' : 'Rideau' }}
          </button>
          <input
            v-if="o.mode === 'fondu'"
            type="range"
            min="5"
            max="100"
            step="5"
            :value="Math.round(o.opacity * 100)"
            aria-label="Opacité de la maquette"
            @input="(e) => store.updateOverlay({ opacity: Number((e.target as HTMLInputElement).value) / 100 })"
          />
          <input
            v-else
            type="range"
            min="0"
            max="100"
            step="1"
            :value="o.split"
            aria-label="Position du rideau"
            @input="(e) => store.updateOverlay({ split: Number((e.target as HTMLInputElement).value) })"
          />
          <button type="button" class="d-txt" title="Cadrage de la maquette" @click="cycleFit">{{ fitLabel }}</button>
          <button v-if="many" type="button" class="d-btn" aria-label="Maquette suivante" @click="store.stepOverlay(1)">
            <ion-icon :icon="swapHorizontalOutline" aria-hidden="true" />
          </button>
        </template>
        <button v-else-if="target?.open" type="button" class="d-txt wide" @click="go">Aller à « {{ target.label }} »</button>
        <span v-else class="d-note">Ouvre « {{ target?.label }} » dans le jeu</span>
        <button type="button" class="d-btn" :aria-label="atTop ? 'Placer en bas' : 'Placer en haut'" @click="atTop = !atTop">
          <ion-icon :icon="atTop ? arrowDownOutline : arrowUpOutline" aria-hidden="true" />
        </button>
        <button type="button" class="d-btn" aria-label="Gérer les maquettes" @click="manage">
          <ion-icon :icon="gridOutline" aria-hidden="true" />
        </button>
        <button type="button" class="d-btn" aria-label="Fermer le calque" @click="store.stopOverlay()">
          <ion-icon :icon="closeOutline" aria-hidden="true" />
        </button>
      </template>
    </div>
  </template>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { IonIcon } from '@ionic/vue';
import {
  arrowDownOutline,
  arrowUpOutline,
  closeOutline,
  eyeOffOutline,
  eyeOutline,
  gridOutline,
  layersOutline,
  swapHorizontalOutline,
} from 'ionicons/icons';
import { PARCOURS_SCREENS, screenById } from '@/data/maquettes';
import { useMaquettesStore } from '@/stores/maquettes';
import { OVERLAY_FITS, screenForPath } from '@/utils/maquettes';

/**
 * Calque de comparaison : la maquette choisie est posée sur l'écran du jeu (en fondu ou en rideau),
 * seulement quand on est sur l'écran correspondant. Un petit dock règle le calque.
 */
const store = useMaquettesStore();
const route = useRoute();
const router = useRouter();
const folded = ref(false);
const atTop = ref(false);

const o = computed(() => store.overlay);
const m = computed(() => store.overlayMaquette);
const target = computed(() => (o.value ? screenById(o.value.screen) : null));
const onScreen = computed(() => !!o.value && screenForPath(route.path, PARCOURS_SCREENS)?.id === o.value.screen);
const many = computed(() => (o.value ? store.maquettes(o.value.screen).length > 1 : false));
const fitLabel = computed(() => OVERLAY_FITS.find((f) => f.v === o.value?.fit)?.label ?? '');

function cycleFit() {
  if (!o.value) return;
  const i = OVERLAY_FITS.findIndex((f) => f.v === o.value?.fit);
  store.updateOverlay({ fit: OVERLAY_FITS[(i + 1) % OVERLAY_FITS.length].v });
}
function go() {
  if (target.value?.open) void router.push(target.value.open);
}
function manage() {
  void router.push('/tabs/rpg/maquettes');
}

onMounted(() => void store.load());
</script>

<style scoped>
.mq-layer {
  position: fixed;
  inset: 0;
  z-index: 99990;
  pointer-events: none;
}
.mq-layer img {
  width: 100%;
  height: 100%;
}
.mq-split {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  margin-left: -1px;
  background: #ff2d75;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.7);
}
.mq-dock {
  position: fixed;
  left: 50%;
  bottom: calc(env(safe-area-inset-bottom) + 10px);
  z-index: 99991;
  display: flex;
  align-items: center;
  gap: 4px;
  max-width: calc(100vw - 16px);
  padding: 4px;
  border-radius: 999px;
  background: rgba(20, 28, 24, 0.88);
  color: #fff;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4);
  transform: translateX(-50%);
  font: 600 12px system-ui, Arial, sans-serif;
  overflow-x: auto;
}
.mq-dock.top {
  top: calc(env(safe-area-inset-top) + 10px);
  bottom: auto;
}
.mq-dock.small {
  left: auto;
  right: 10px;
  transform: none;
}
.d-btn,
.d-txt {
  flex: none;
  height: 32px;
  border: 0;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.12);
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.d-btn {
  display: inline-grid;
  place-items: center;
  width: 32px;
  font-size: 17px;
}
.d-txt {
  padding: 0 10px;
}
.d-txt.wide {
  background: #1f9a4a;
}
.d-note {
  padding: 0 8px;
  white-space: nowrap;
  opacity: 0.85;
}
.mq-dock input[type='range'] {
  width: clamp(70px, 22vw, 160px);
  accent-color: #ff2d75;
}
</style>
