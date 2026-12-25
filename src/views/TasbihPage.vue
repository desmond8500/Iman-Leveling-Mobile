<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/tabs/more" text="" />
        </ion-buttons>
        <ion-title>Chapelet</ion-title>
        <ion-buttons slot="end">
          <ion-button aria-label="Annuler la dernière récitation" @click="undo"><ion-icon slot="icon-only" :icon="arrowUndoOutline" /></ion-button>
          <ion-button aria-label="Remettre à zéro" @click="askReset"><ion-icon slot="icon-only" :icon="refreshOutline" /></ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="iman-content" :fullscreen="true">
      <div class="wrap">
        <div class="chips" role="group" aria-label="Modèle de chapelet">
          <button v-for="p in TASBIH_PRESETS" :key="p.id" type="button" class="chip" :class="{ active: p.id === store.preset.id }" :aria-pressed="p.id === store.preset.id" @click="choose(p.id)">
            {{ p.title }}
          </button>
        </div>

        <!-- Toute cette zone compte : pas besoin de viser. -->
        <button type="button" class="tap" aria-label="Compter une récitation" @click="onTap">
          <span class="phrase" :class="{ long: shown.arabic.length > 60 }">
            <span v-if="shown.arabic" class="arabic" dir="rtl" lang="ar">{{ shown.arabic }}</span>
            <span class="translit">{{ shown.translit }}</span>
            <span class="french">{{ shown.french }}</span>
          </span>

          <svg class="ring" :class="{ full: finished }" viewBox="0 0 320 320" aria-hidden="true">
            <template v-if="ring.total > 1">
              <template v-for="(b, i) in positions" :key="i">
                <polygon v-if="ring.total <= 40" :class="['bead', { lit: i < ring.lit, last: i === ring.lit - 1 }]" :points="starPoints(b.x, b.y, 12)" />
                <circle v-else :class="['bead', { lit: i < ring.lit, last: i === ring.lit - 1 }]" :cx="b.x" :cy="b.y" r="3.8" />
              </template>
            </template>
            <polygon class="core" :points="starPoints(160, 160, 112)" />
            <text class="count" x="160" y="176" text-anchor="middle">{{ shown.count }}</text>
            <text v-if="shown.target !== null" class="target" x="160" y="204" text-anchor="middle">sur {{ shown.target }}</text>
          </svg>

          <span v-if="store.preset.steps.length > 1" class="steps">
            <svg v-for="(s, i) in store.preset.steps" :key="i" viewBox="0 0 24 24" :class="{ done: i < shown.step, current: i === shown.step }"><polygon :points="starPoints(12, 12, 10)" /></svg>
          </span>
          <span class="help">{{ finished === 'round' ? 'Série terminée' : 'Touche n’importe où pour compter' }}</span>
          <span class="totals">
            <span><b>{{ store.state.rounds }}</b>{{ store.state.rounds > 1 ? 'séries' : 'série' }}</span>
            <span><b>{{ store.todayCount }}</b>aujourd’hui</span>
            <span><b>{{ store.weekCount }}</b>sur 7 jours</span>
          </span>
        </button>
        <p class="sr" role="status">{{ announce }}</p>

        <section v-if="store.preset.reward" class="reward">
          <strong>Mérite</strong>
          <p>{{ store.preset.reward.text }}</p>
          <small>{{ store.preset.reward.source }}</small>
        </section>
        <p v-if="store.preset.source" class="note">{{ store.preset.source }}</p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { alertController, IonBackButton, IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonPage, IonTitle, IonToolbar, onIonViewWillEnter } from '@ionic/vue';
import { arrowUndoOutline, refreshOutline } from 'ionicons/icons';
import { starPoints } from '@/components/arabic/star';
import { useTasbihStore } from '@/stores/tasbih';
import { beads, TASBIH_PRESETS, type TasbihStep, type TapEvent } from '@/utils/tasbih';

const store = useTasbihStore();

/** Étape qui vient de finir : montrée complète un instant, avant de passer à la suivante. */
const held = ref<(TasbihStep & { index: number; event: TapEvent }) | null>(null);
const announce = ref('');
let timer: ReturnType<typeof setTimeout> | undefined;

const finished = computed(() => held.value?.event ?? null);
const shown = computed(() =>
  held.value ? { ...held.value, count: held.value.target ?? 0, step: held.value.index } : { ...store.step, count: store.state.count, step: store.state.step },
);
const ring = computed(() => beads(shown.value.count, shown.value.target));
const positions = computed(() =>
  Array.from({ length: ring.value.total }, (_, i) => {
    const a = (i * 2 * Math.PI) / ring.value.total;
    return { x: 160 + 144 * Math.sin(a), y: 160 - 144 * Math.cos(a) };
  }),
);

function vibrate(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Pas de vibreur : sans importance.
  }
}

function release() {
  clearTimeout(timer);
  held.value = null;
}

function onTap() {
  release();
  const before = { ...store.step, index: store.state.step };
  const event = store.tap();
  vibrate(event === 'round' ? [90, 70, 90, 70, 160] : event === 'step' ? [70, 50, 70] : 18);
  if (!event) return;
  held.value = { ...before, event };
  announce.value = event === 'round' ? 'Série terminée' : store.step.translit;
  timer = setTimeout(release, 900);
}

function undo() {
  release();
  store.undo();
}
function choose(id: string) {
  release();
  if (id !== store.preset.id) store.selectPreset(id);
}

async function askReset() {
  release();
  if (!store.progress && !store.state.rounds) return;
  const alert = await alertController.create({
    header: 'Remettre à zéro ?',
    message: 'La série en cours recommence. Le total du jour est conservé.',
    buttons: [
      { text: 'Annuler', role: 'cancel' },
      { text: 'Remettre à zéro', handler: () => store.reset() },
    ],
  });
  await alert.present();
}

onIonViewWillEnter(() => void store.load());
onBeforeUnmount(release);
</script>

<style scoped>
.wrap {
  min-height: 100%;
  padding: 12px 16px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.chips {
  flex: none;
  display: flex;
  gap: 8px;
  margin: 0 -16px;
  padding: 0 16px 4px;
  overflow-x: auto;
  scrollbar-width: none;
}
.chip {
  flex: none;
  min-height: 40px;
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: 14px;
  background: var(--iman-card);
  color: var(--iman-text-soft);
  font-size: 14px;
}
.chip.active {
  border-color: var(--iman-gold);
  color: #fff;
  font-weight: 700;
}
.tap {
  flex: 1 0 auto;
  /* Même hauteur pour toutes les formules : elle remplit l'écran, le mérite se lit en défilant. */
  min-height: calc(100vh - 230px - env(safe-area-inset-top) - env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 8px 0;
  border-radius: 24px;
  background: none;
  color: inherit;
  font: inherit;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.tap:focus-visible {
  outline: 2px solid var(--iman-gold);
}
.phrase {
  min-height: 118px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  text-align: center;
}
.arabic {
  font-family: 'Amiri', 'Noto Naskh Arabic', 'Traditional Arabic', 'Geeza Pro', serif;
  font-size: 34px;
  line-height: 1.7;
  color: var(--iman-gold);
}
.long .arabic {
  font-size: 23px;
}
.translit {
  font-size: 18px;
  font-weight: 700;
}
.long .translit {
  font-size: 14px;
}
.french {
  font-size: 14px;
  color: var(--iman-text-soft);
}
.ring {
  width: min(78vw, 340px, 46vh);
  overflow: visible;
}
.bead {
  fill: var(--iman-card);
  stroke: rgba(255, 255, 255, 0.2);
}
.bead.lit {
  fill: var(--iman-gold);
  stroke: var(--iman-gold);
}
.bead.last {
  transform-box: fill-box;
  transform-origin: center;
  animation: light 0.25s ease-out;
}
.full .bead.lit {
  fill: var(--iman-emerald);
}
.core {
  fill: var(--iman-card);
  stroke: var(--iman-gold);
  stroke-width: 2.5;
}
.count {
  font-size: 66px;
  font-weight: 800;
  fill: #fff;
}
.target {
  font-size: 17px;
  fill: var(--iman-text-soft);
}
.tap:active .core {
  fill: var(--iman-card-done);
}
.steps {
  display: flex;
  gap: 8px;
}
.steps svg {
  width: 22px;
  height: 22px;
}
.steps polygon {
  fill: var(--iman-card);
  stroke: rgba(255, 255, 255, 0.25);
}
.steps .done polygon {
  fill: var(--iman-gold);
  stroke: var(--iman-gold);
}
.steps .current polygon {
  stroke: var(--iman-gold);
  stroke-width: 2;
}
.help,
.note {
  margin: 0;
  font-size: 13px;
  text-align: center;
  color: var(--iman-text-soft);
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: 0;
  overflow: hidden;
  clip-path: inset(50%);
}
.totals {
  width: 100%;
  display: flex;
  gap: 10px;
}
.totals > span {
  flex: 1;
  display: flex;
  flex-direction: column;
  font-size: 13px;
  color: var(--iman-text-soft);
  padding: 10px 4px;
  border-radius: 16px;
  background: var(--iman-card);
  text-align: center;
}
.totals b {
  font-size: 19px;
  color: #fff;
}
.reward {
  padding: 12px 14px;
  border: 1px solid rgba(242, 201, 76, 0.3);
  border-radius: 16px;
  background: var(--iman-card);
  font-size: 14px;
  line-height: 1.45;
}
.reward p {
  margin: 4px 0;
}
.reward small {
  color: var(--iman-gold);
  font-size: 12px;
}
@keyframes light {
  from {
    transform: scale(1.9);
  }
}
@media (prefers-reduced-motion: reduce) {
  .bead.last {
    animation: none;
  }
}
</style>
