<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button default-href="/tabs/names" text="Noms" /></ion-buttons>
        <ion-title>Apprendre les noms</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="iman-content" :fullscreen="true">
      <div class="wrap learn">
        <p class="total"><strong>{{ store.count }}</strong> {{ store.count > 1 ? 'noms appris' : 'nom appris' }} sur {{ NAMES.length }}</p>

        <div class="tabs" role="group" aria-label="Choisir une mosaïque">
          <button v-for="m in MOSAICS" :key="m" type="button" :class="{ on: m === shown, done: mosaicDone(store.data, m) }" :aria-pressed="m === shown" :aria-label="`Mosaïque ${m}, ${stateOf(m)}`" @click="show(m)">
            <svg viewBox="0 0 44 44" aria-hidden="true">
              <polygon :points="starPoints(22, 22, 20)" />
              <text x="22" y="27.5" text-anchor="middle">{{ m }}</text>
            </svg>
          </button>
        </div>

        <NamesMosaic :mosaic="shown" interactive :selected="selected?.n" @select="(n) => (selectedN = n)" />

        <router-link v-if="selected" class="card picked" :to="`/tabs/names/${selected.n}`">
          <span class="text">
            <strong>{{ selected.translit }}</strong>
            <span>{{ selected.french }}</span>
          </span>
          <span class="arabic" dir="rtl" lang="ar">{{ selected.arabic }}</span>
          <ion-icon :icon="chevronForward" aria-hidden="true" />
        </router-link>
        <p v-else class="hint">Touche une pièce pour voir le nom et son sens.</p>

        <button v-if="mosaicOpen(store.data, shown)" type="button" class="cta" @click="router.push(`/noms/${shown}`)">{{ action }}</button>
        <p v-else class="hint">Cette mosaïque s'ouvre quand la mosaïque {{ shown - 1 }} est complète. Ses noms se lisent déjà dans la liste.</p>

        <button v-if="store.count >= 4" type="button" class="card review" @click="router.push('/noms/reviser')">
          <span class="text">
            <strong>Réviser</strong>
            <span>{{ Math.min(REVIEW_SIZE, store.count) }} noms déjà appris, les plus fragiles d'abord</span>
          </span>
          <ion-icon :icon="chevronForward" aria-hidden="true" />
        </button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonIcon, IonPage, IonTitle, IonToolbar } from '@ionic/vue';
import { chevronForward } from 'ionicons/icons';
import { starPoints } from '@/components/arabic/star';
import NamesMosaic from '@/components/NamesMosaic.vue';
import { NAMES, nameByNumber } from '@/data/names';
import { useNamesStore } from '@/stores/names';
import { MOSAICS, REVIEW_SIZE, isPlaced, mosaicDone, mosaicNames, mosaicOpen } from '@/utils/namesQuiz';

const store = useNamesStore();
const router = useRouter();

const shown = ref(1);
const selectedN = ref<number | null>(null);
const selected = computed(() => (selectedN.value ? nameByNumber(selectedN.value) : undefined));

function show(m: number) {
  shown.value = m;
  selectedN.value = null;
}
const stateOf = (m: number) => (mosaicDone(store.data, m) ? 'complète' : mosaicOpen(store.data, m) ? 'en cours' : 'pas encore ouverte');
const action = computed(() => {
  if (mosaicDone(store.data, shown.value)) return 'Revoir ces 9 noms';
  return mosaicNames(shown.value).some((x) => isPlaced(store.data, x.n)) ? 'Continuer' : 'Commencer';
});

onMounted(async () => {
  await store.load();
  show(store.current ?? 1);
});
// Une mosaïque terminée laisse la place à la suivante.
watch(() => store.current, (m) => show(m ?? MOSAICS));
</script>

<style scoped>
.learn {
  max-width: 560px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.learn p {
  margin: 0;
}
.total {
  text-align: center;
  color: var(--iman-text-soft);
}
.total strong {
  color: var(--iman-gold);
}
.tabs {
  display: grid;
  grid-template-columns: repeat(11, minmax(0, 1fr));
  gap: 0;
}
.tabs button {
  min-height: 44px;
  padding: 0;
  background: none;
}
.tabs svg {
  display: block;
  width: 100%;
}
.tabs polygon {
  fill: var(--iman-card);
  stroke: rgba(255, 255, 255, 0.18);
  stroke-width: 1.5;
}
.tabs text {
  font-size: 17px;
  font-weight: 700;
  fill: var(--iman-text-soft);
}
.tabs .done polygon {
  fill: var(--iman-emerald);
}
.tabs .done text {
  fill: #06100e;
}
.tabs .on polygon {
  stroke: var(--iman-gold);
  stroke-width: 3.5;
}
.card {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 64px;
  box-sizing: border-box;
  padding: 10px 14px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  background: var(--iman-card);
  color: inherit;
  font-size: 15px;
  text-align: left;
  text-decoration: none;
}
.picked {
  border-color: var(--iman-gold);
}
.text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.text span {
  font-size: 13px;
  color: var(--iman-text-soft);
}
.arabic {
  font-family: 'Amiri', 'Noto Naskh Arabic', 'Traditional Arabic', 'Geeza Pro', serif;
  font-size: 24px;
  color: var(--iman-gold);
}
.card ion-icon {
  flex: none;
  color: var(--iman-gold);
}
.hint {
  min-height: 40px;
  text-align: center;
  font-size: 14px;
  line-height: 1.45;
  color: var(--iman-text-soft);
}
.cta {
  min-height: 54px;
  border-radius: 16px;
  background: var(--iman-gold);
  color: #06100e;
  font-size: 17px;
  font-weight: 700;
}
</style>
