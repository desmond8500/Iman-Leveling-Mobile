<template>
  <ion-page>
    <ion-content class="iman-content" :fullscreen="true" :scroll-y="false">
      <div class="screen">
        <header class="top">
          <button type="button" class="icon" aria-label="Fermer" @click="leave"><ion-icon :icon="close" aria-hidden="true" /></button>
          <svg class="marks" :viewBox="`0 0 ${items.length * 26} 28`" role="img" :aria-label="`${doneCount} invocations faites sur ${items.length}`">
            <polygon v-for="(d, i) in items" :key="d.id" :class="{ done: isDone(d.id), here: i === index && !over }" :points="starPoints(13 + i * 26, 14, 11)" />
          </svg>
        </header>

        <!-- Fin -->
        <main v-if="over" class="over" role="status">
          <Confetti v-if="doneCount === items.length && gained" />
          <svg class="medal" viewBox="0 0 200 200" aria-hidden="true">
            <polygon :points="starPoints(100, 100, 96)" />
            <text x="100" y="116" text-anchor="middle">{{ doneCount }} / {{ items.length }}</text>
          </svg>
          <h1>{{ doneCount === items.length ? `Invocations du ${label} terminées` : 'Pause' }}</h1>
          <p>{{ doneCount === items.length ? 'Qu’Allah les accepte.' : `Il en reste ${items.length - doneCount}. Tu peux les reprendre quand tu veux.` }}</p>
          <p v-if="gained" class="gain">+{{ gained }} Hasanat</p>
          <button type="button" class="cta" @click="leave">Terminer</button>
          <button v-if="doneCount < items.length" type="button" class="link" @click="resume">Reprendre les invocations restantes</button>
        </main>

        <template v-else>
          <main ref="reader" :key="dhikr.id" class="reader" tabindex="0" :aria-label="dhikr.title">
            <h1>{{ dhikr.title }}</h1>
            <p class="arabic" dir="rtl" lang="ar">{{ dhikr.arabic }}</p>
            <p class="phonetic">{{ dhikr.phonetic }}</p>
            <p>{{ dhikr.french }}</p>
            <section v-if="dhikr.reward" class="reward">
              <strong>Mérite</strong>
              <p>{{ dhikr.reward.text }}</p>
              <small>{{ dhikr.reward.source }}</small>
            </section>
            <p class="source">{{ dhikr.source }}</p>
          </main>

          <footer class="pad">
            <button type="button" class="icon" aria-label="Invocation précédente" :disabled="index === 0" @click="go(index - 1)"><ion-icon :icon="chevronBack" aria-hidden="true" /></button>
            <!-- Toute la largeur du bas compte : pas besoin de viser. -->
            <button type="button" class="count" :aria-label="`Compter une récitation, ${count} sur ${dhikr.count}`" @click="tap">
              <BeadRing :count="count" :target="dhikr.count" :full="count >= dhikr.count" />
              <span>{{ count >= dhikr.count ? 'C’est fait' : isDone(dhikr.id) ? 'Déjà faite aujourd’hui' : 'Touche pour compter' }}</span>
            </button>
            <button type="button" class="icon" :aria-label="index === items.length - 1 ? 'Terminer' : 'Invocation suivante'" @click="go(index + 1)"><ion-icon :icon="chevronForward" aria-hidden="true" /></button>
          </footer>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonIcon, IonPage } from '@ionic/vue';
import { chevronBack, chevronForward, close } from 'ionicons/icons';
import { starPoints } from '@/components/arabic/star';
import BeadRing from '@/components/BeadRing.vue';
import Confetti from '@/components/Confetti.vue';
import { adhkarFor, adhkarKey } from '@/data/adhkar';
import { VIBRATE, vibrate } from '@/services/vibrate';
import { useProgressStore } from '@/stores/progress';
import type { Period } from '@/types';

/** Invocations du matin ou du soir, une par une. Le compte et les coches sont ceux de la liste. */
const props = defineProps<{ period: Period }>();
const store = useProgressStore();
const router = useRouter();
const items = adhkarFor(props.period);
const label = props.period === 'morning' ? 'matin' : 'soir';

const index = ref(0);
const over = ref(false);
const gained = ref(0);
/** Relecture d'une invocation déjà cochée : comptée ici seulement, sans rien changer à la journée. */
const again = ref<Record<string, number>>({});
const reread = ref(new Set<string>());

const dhikr = computed(() => items[index.value]);
const isDone = (id: string) => store.isDhikrDone(props.period, id);
const doneCount = computed(() => items.filter((d) => isDone(d.id)).length);
const count = computed(() => {
  const { id, count: target } = dhikr.value;
  return Math.min(target, reread.value.has(id) ? (again.value[id] ?? 0) : store.countOf(adhkarKey(props.period, id)));
});

let timer: ReturnType<typeof setTimeout> | undefined;

function show(i: number) {
  clearTimeout(timer);
  index.value = i;
  if (isDone(items[i].id)) {
    reread.value.add(items[i].id);
    again.value[items[i].id] = 0;
  }
}

function go(i: number) {
  if (i < 0) return;
  clearTimeout(timer);
  if (i >= items.length) over.value = true;
  else show(i);
}

async function tap() {
  const { id, count: target } = dhikr.value;
  if (count.value >= target) return go(index.value + 1);
  if (reread.value.has(id)) again.value[id] = (again.value[id] ?? 0) + 1;
  else {
    const key = adhkarKey(props.period, id);
    const saving = store.bumpCount(key, 1, target, key);
    void saving.then((r) => (gained.value += Math.max(0, r.hasanatDelta))).catch(() => undefined);
  }
  if (count.value < target) return vibrate(VIBRATE.count);
  const last = index.value === items.length - 1;
  vibrate(last ? VIBRATE.end : VIBRATE.step);
  // Un court instant pour voir l'anneau complet, puis la suivante.
  timer = setTimeout(() => go(index.value + 1), 900);
}

/** Première invocation pas encore faite, sinon la première. */
const firstLeft = () => Math.max(0, items.findIndex((d) => !isDone(d.id)));
function resume() {
  over.value = false;
  show(firstLeft());
}
const leave = () => {
  if (window.history.state?.back) router.back();
  else void router.replace('/tabs/adhkar');
};

onMounted(async () => {
  if (!store.loaded) await store.load();
  show(firstLeft());
});
onBeforeUnmount(() => clearTimeout(timer));
</script>

<style scoped>
.screen {
  box-sizing: border-box;
  height: 100%;
  max-width: 620px;
  margin: 0 auto;
  padding: calc(env(safe-area-inset-top) + 10px) 16px calc(env(safe-area-inset-bottom) + 8px);
  display: flex;
  flex-direction: column;
}
.top {
  flex: none;
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: -10px;
}
.icon {
  flex: none;
  width: 48px;
  height: 48px;
  background: none;
  color: var(--iman-text-soft);
  font-size: 28px;
}
.icon:disabled {
  opacity: 0.25;
}
.marks {
  flex: 1;
  min-width: 0;
  max-height: 28px;
}
.marks polygon {
  fill: var(--iman-card);
  stroke: rgba(255, 255, 255, 0.2);
}
.marks .done {
  fill: var(--iman-gold);
  stroke: var(--iman-gold);
}
.marks .here {
  stroke: #fff;
  stroke-width: 2.5;
}
.reader {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin: 8px 0;
  padding: 18px;
  border: 1px solid rgba(242, 201, 76, 0.3);
  border-radius: 22px;
  background: var(--iman-card);
  line-height: 1.5;
  animation: appear 0.22s ease-out;
}
.reader:focus {
  outline: none;
}
.reader p {
  margin: 0;
}
h1 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  text-align: center;
}
.arabic {
  font-family: 'Amiri', 'Noto Naskh Arabic', 'Traditional Arabic', 'Geeza Pro', serif;
  font-size: 28px;
  line-height: 2;
  text-align: center;
  color: var(--iman-gold);
}
.phonetic {
  font-style: italic;
  color: var(--iman-text-soft);
}
.reward {
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(0, 0, 0, 0.18);
  font-size: 14px;
}
.reward small,
.source {
  font-size: 12px;
  color: var(--iman-text-soft);
}
.pad {
  flex: none;
  display: flex;
  align-items: center;
  margin: 0 -12px;
}
.count {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 6px 0;
  border-radius: 24px;
  background: none;
  color: var(--iman-text-soft);
  font-size: 13px;
  touch-action: manipulation;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.count:focus-visible {
  outline: 2px solid var(--iman-gold);
}
.count svg {
  width: min(190px, 27vh);
}
.over {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  text-align: center;
}
.over h1 {
  font-size: 24px;
}
.over p {
  margin: 0;
  color: var(--iman-text-soft);
}
.over .gain {
  font-size: 20px;
  font-weight: 700;
  color: var(--iman-gold);
}
.medal {
  width: 200px;
}
.medal polygon {
  fill: var(--iman-card);
  stroke: var(--iman-gold);
  stroke-width: 3;
}
.medal text {
  font-size: 40px;
  font-weight: 800;
  fill: var(--iman-gold);
}
.cta {
  width: 100%;
  min-height: 54px;
  margin-top: 16px;
  border-radius: 16px;
  background: var(--iman-gold);
  color: #06100e;
  font-size: 17px;
  font-weight: 700;
}
.link {
  min-height: 44px;
  background: none;
  color: var(--iman-gold);
  font-size: 15px;
}
@keyframes appear {
  from {
    opacity: 0;
    transform: translateX(24px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .reader {
    animation: none;
  }
}
</style>
